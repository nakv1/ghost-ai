const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..');

function loadBrowserScript(relPath, extraGlobals = {}) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const sandbox = {
    window: {},
    Float32Array,
    Int16Array,
    ArrayBuffer,
    DataView,
    Math,
    console,
    clearInterval,
    setInterval,
    clearTimeout,
    setTimeout,
    ...extraGlobals
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox;
}

function makeToneChunk(len, amp) {
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    // 220 Гц + лёгкая гармоника (имитация речи / фона с точным RMS ≈ amp)
    out[i] = amp * Math.SQRT2 * Math.sin((2 * Math.PI * 220 * i) / 16000);
  }
  return out;
}

function calcRms(arr) {
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i] * arr[i];
  return Math.sqrt(s / Math.max(1, arr.length));
}

function feedEngine(eng, setTime, startMs, chunksSpec) {
  let now = startMs;
  const chunkLen = 1365; // ~85 мс при 16 кГц (как ScriptProcessor 4096 @ 48 кГц)
  const stepMs = Math.round((chunkLen / 16000) * 1000);
  for (const seg of chunksSpec) {
    const count = Math.max(1, Math.round(seg.ms / stepMs));
    for (let k = 0; k < count; k++) {
      setTime(now);
      const amp = typeof seg.rms === 'function' ? seg.rms(k) : seg.rms;
      const chunk = makeToneChunk(chunkLen, amp);
      eng.processAutoVad(chunk, calcRms(chunk));
      now += stepMs;
    }
  }
  return now;
}

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`  [OK] ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

console.log('=== Ghost AI Automated Test Suite ===\n');

// 1. Ручной режим Клавиша не выбрасывает сверхтихий шёпот (0.002 RMS)
test('1. Режим Клавиша сохраняет сверхтихий шёпот (не обрезает как тишину)', () => {
  const sb = loadBrowserScript('src/renderer/audioEngine.js');
  const whisper = makeToneChunk(16000 * 1.2, 0.002); // 1.2с очень тихого шёпота
  const trimmed = sb.trimSilenceBothEnds(whisper, 16000, 0.0005);
  assert(trimmed.length >= 16000 * 0.9, `Шёпот не должен обрезаться, осталось ${trimmed.length} сэмплов`);
});

// 2. Мягкое усиление тихого голоса в Авто/Клавише (до 5.5x, без раздувания шума толпы)
test('2. Мягкое усиление тихого голоса (0.04 -> ~0.31) без усиления шума до 12x', () => {
  const sb = loadBrowserScript('src/renderer/audioEngine.js');
  const soft = makeToneChunk(16000, 0.04); // peak ~0.056
  const boosted = sb.normalizeSoftVoice(soft, true);
  const ratio = calcRms(boosted) / calcRms(soft);
  assert(ratio >= 4.5 && ratio <= 5.6, `Усиление должно быть мягким (до 5.5x), получено ${ratio.toFixed(2)}x`);
});

// 3. Громкая речь (0.35+) и тихий фон (< 0.005) остаются нетронутыми
test('3. Громкая речь (0.35+) и тихий фон (0.002) не искажаются', () => {
  const sb = loadBrowserScript('src/renderer/audioEngine.js');
  const loud = makeToneChunk(16000, 0.35);
  const quietNoise = makeToneChunk(16000, 0.002);
  assert.strictEqual(sb.normalizeSoftVoice(loud, true), loud, 'Громкую речь нельзя трогать');
  assert.strictEqual(sb.normalizeSoftVoice(quietNoise, true), quietNoise, 'Тихий фон нельзя усиливать');
});

// 4. Режим Авто использует чистый пол 1.5% в тишине и не дёргается на лёгком фоне (0.005)
test('4. Режим Авто не срабатывает на лёгком фоне (0.005) и ловит спокойную речь (0.04)', () => {
  let now = 10000;
  const sb = loadBrowserScript('src/renderer/audioEngine.js', { Date: { now: () => now } });
  const emitted = [];
  const eng = new sb.window.GhostAudioEngine({ onAudioReady: (p) => emitted.push(p) });
  eng.autoRunning = true;
  eng.listenMode = 'auto';
  eng.noiseGateRms = 0.015;
  eng.vadSilenceMs = 1050;

  feedEngine(eng, (t) => { now = t; }, 10000, [
    { ms: 2000, rms: 0.005 },
    { ms: 1600, rms: 0.04 },
    { ms: 1500, rms: 0.005 }
  ]);

  assert.strictEqual(emitted.length, 1, `Должен пойматься ровно 1 вопрос, получено ${emitted.length}`);
  assert.strictEqual(eng.autoSpeaking, false);
});

// 5. Быстрый короткий вопрос сразу после F8 (без задержки на прогрев фона)
test('5. Быстрый короткий вопрос (2с) сразу после старта Авто', () => {
  let now = 10000;
  const sb = loadBrowserScript('src/renderer/audioEngine.js', { Date: { now: () => now } });
  const emitted = [];
  const eng = new sb.window.GhostAudioEngine({ onAudioReady: (p) => emitted.push(p) });
  eng.autoRunning = true;
  eng.listenMode = 'auto';
  eng.vadSilenceMs = 1050;

  feedEngine(eng, (t) => { now = t; }, 10000, [
    { ms: 2000, rms: 0.14 },   // мгновенная громкая речь с 0-й секунды
    { ms: 1200, rms: 0.001 }   // пауза 1.2с
  ]);

  assert.strictEqual(emitted.length, 1, `Мгновенный вопрос должен отправиться сразу, получено ${emitted.length}`);
});

// 6. Длинный медленный вопрос (6с) с передышкой 1.25с не режется пополам
test('6. Длинный медленный вопрос (6с) с паузой 1.25с уходит целиком', () => {
  let now = 10000;
  const sb = loadBrowserScript('src/renderer/audioEngine.js', { Date: { now: () => now } });
  const emitted = [];
  const eng = new sb.window.GhostAudioEngine({ onAudioReady: (p) => emitted.push(p) });
  eng.autoRunning = true;
  eng.listenMode = 'auto';
  eng.vadSilenceMs = 1050;

  let t = feedEngine(eng, (x) => { now = x; }, 10000, [
    { ms: 500, rms: 0.0015 },
    { ms: 5500, rms: 0.12 },   // 5.5 сек речи
    { ms: 1250, rms: 0.0015 }  // пауза 1.25с (должна пережить благодаря +450мс!)
  ]);
  assert.strictEqual(emitted.length, 0, 'На передышке 1.25с длинный вопрос НЕ должен резаться');

  feedEngine(eng, (x) => { now = x; }, t, [
    { ms: 1800, rms: 0.11 },   // договаривает конец вопроса
    { ms: 1700, rms: 0.0015 }  // финал
  ]);
  assert.strictEqual(emitted.length, 1, 'После финала должен уйти 1 цельный вопрос');
});

// 7. Шумная аудитория (гул толпы 0.011-0.014) + обычный голос (0.075)
test('7. Шумная аудитория (гул толпы 0.011-0.014) + 2 вопроса обычным голосом', () => {
  let now = 10000;
  const sb = loadBrowserScript('src/renderer/audioEngine.js', { Date: { now: () => now } });
  const emitted = [];
  const eng = new sb.window.GhostAudioEngine({ onAudioReady: (p) => emitted.push(p) });
  eng.autoRunning = true;
  eng.listenMode = 'auto';
  eng.noiseGateRms = 0.015;
  eng.vadSilenceMs = 1050;

  const crowdRms = (k) => 0.010 + (k % 5) * 0.001; // 0.010..0.014 постоянно!
  feedEngine(eng, (t) => { now = t; }, 10000, [
    { ms: 3000, rms: crowdRms }, // толпа 3с -> игнор
    { ms: 2000, rms: 0.075 },    // 1-й вопрос обычным голосом
    { ms: 4000, rms: crowdRms }, // толпа 4с -> 1-й вопрос закрыт, тишина от голоса
    { ms: 2200, rms: 0.068 },    // 2-й вопрос
    { ms: 5000, rms: crowdRms }  // толпа 5с -> 2-й вопрос закрыт, 0 залипаний
  ]);

  assert.strictEqual(emitted.length, 2, `В шумной аудитории должно пойматься ровно 2 вопроса, получено ${emitted.length}`);
  assert.strictEqual(eng.autoSpeaking, false, 'На шуме толпы кнопка не должна залипать');
});

// 8. Анти-залипание на монотонном гуле/кондиционере (0.022 без пиков речи)
test('8. Анти-залипание на внезапном монотонном гуле (0.022 без пиков речи)', () => {
  let now = 10000;
  const sb = loadBrowserScript('src/renderer/audioEngine.js', { Date: { now: () => now } });
  const emitted = [];
  const eng = new sb.window.GhostAudioEngine({ onAudioReady: (p) => emitted.push(p) });
  eng.autoRunning = true;
  eng.listenMode = 'auto';
  eng.noiseGateRms = 0.015;

  feedEngine(eng, (t) => { now = t; }, 10000, [
    { ms: 800, rms: 0.002 },
    { ms: 7000, rms: 0.022 }, // ровный монотонный гул проектора/вентилятора
    { ms: 1000, rms: 0.022 }
  ]);

  assert.strictEqual(emitted.length, 0, 'Монотонный гул не должен отправляться как речь');
  assert.strictEqual(eng.autoSpeaking, false, 'Анти-залипание должно сбросить запись');
});

// 9. Детектор вопросов (кириллица, английские термины, мусор, анти-дубль)
test('9. Детектор вопросов (кириллица, SHA-256, отсев паразитов, анти-дубль)', () => {
  const sb = loadBrowserScript('src/renderer/questionDetector.js');
  const det = new sb.window.GhostQuestionDetector();
  const q1 = det.evaluateFinal('Что такое SHA-256 и зачем он нужен?', 0.08, 0);
  assert.strictEqual(q1.action, 'question', 'Явный вопрос должен пройти');
  const dup = det.evaluateFinal('Что такое SHA-256 и зачем он нужен?', 0.08, 0);
  assert.notStrictEqual(dup.action, 'question', 'Повтор того же вопроса должен отсекаться');
  const junk = det.evaluateFinal('ну эээ короче типа да', 0.08, 0);
  assert.notStrictEqual(junk.action, 'question', 'Паразиты без смысла должны отсекаться');
});

// 10. Парсер лимитов API (Groq headers + пустые headers)
test('10. Парсер лимитов API (x-ratelimit-*)', () => {
  const { extractRateLimitHeaders } = require(path.join(ROOT, 'src/main/aiService.js'));
  const headers = new Map([
    ['x-ratelimit-remaining-requests', '990'],
    ['x-ratelimit-limit-requests', '1000'],
    ['x-ratelimit-reset-requests', '1m12s'],
    ['x-ratelimit-remaining-tokens', '7500'],
    ['x-ratelimit-limit-tokens', '8000']
  ]);
  const parsed = extractRateLimitHeaders(headers);
  assert.strictEqual(parsed.remainingRequests, '990');
  assert.strictEqual(parsed.limitTokens, '8000');
  assert.strictEqual(extractRateLimitHeaders(new Map()), null);
});

// 11. Автообновлятор (SemVer, выбор Setup.exe, скрипт перезапуска и очистка Temp)
test('11. Автообновлятор (SemVer, Setup.exe, перезапуск, очистка Temp)', () => {
  const mockTemp = path.join(ROOT, '.tmp_unit_test_updates');
  fs.rmSync(mockTemp, { recursive: true, force: true });
  const upDir = path.join(mockTemp, 'ghost-ai-updates');
  fs.mkdirSync(upDir, { recursive: true });
  fs.writeFileSync(path.join(upDir, 'GhostAI-Setup-1.1.1.exe'), 'test');

  const origLoad = Module._load;
  Module._load = function (req) {
    if (req === 'electron') {
      return {
        app: { getPath: () => mockTemp, getVersion: () => '1.1.2', isPackaged: true },
        shell: { openPath: async () => '' }
      };
    }
    return origLoad.apply(this, arguments);
  };
  try {
    const updater = require(path.join(ROOT, 'src/main/updater.js'));
    assert.strictEqual(updater.compareVersions('1.1.2', '1.1.1'), 1);
    assert.strictEqual(updater.compareVersions('v1.2.0', '1.1.9'), 1);
    assert.strictEqual(updater.compareVersions('1.1.2', '1.1.2'), 0);
    const chosen = updater.pickInstallerAsset([
      { name: 'GhostAI-Portable.exe', browser_download_url: 'https://x/p.exe' },
      { name: 'GhostAI-Setup-1.1.2.exe', browser_download_url: 'https://x/s.exe' }
    ]);
    assert.strictEqual(chosen.name, 'GhostAI-Setup-1.1.2.exe');
    const cmd = updater.buildRelaunchCmdContent('C:\\Temp\\Setup.exe', 'C:\\App\\Ghost AI.exe');
    assert(cmd.includes('start "" /wait "C:\\Temp\\Setup.exe" /S'));
    assert(cmd.includes('start "" "C:\\App\\Ghost AI.exe"'));
    const cleaned = updater.cleanupOldUpdateFiles();
    assert.strictEqual(cleaned.cleaned, 1);
  } finally {
    Module._load = origLoad;
    fs.rmSync(mockTemp, { recursive: true, force: true });
  }
});

// 12. Определение ошибок лимита (429 / 404 / 503 -> автопереключение, 401 -> не перебирать)
test('12. Определение ошибок лимита и доступности моделей для автопереключения HUD', () => {
  const { isRetryableModelError, isRateLimitError } = require(path.join(ROOT, 'src/main/aiService.js'));
  assert.strictEqual(isRateLimitError({ status: 429, message: 'rate_limit_exceeded' }), true);
  assert.strictEqual(isRetryableModelError({ status: 429, message: 'Too Many Requests' }), true);
  assert.strictEqual(isRetryableModelError({ status: 404, message: 'model_not_found' }), true);
  assert.strictEqual(isRetryableModelError({ status: 401, message: 'Invalid API key' }), false);
});

// 13. Свои хоткеи и форматирование меток (presets + custom)
test('13. Свои хоткеи, пресеты и форматирование меток клавиш', () => {
  const origLoad = Module._load;
  Module._load = function (req) {
    if (req === 'electron') return { app: { getPath: () => ROOT } };
    return origLoad.apply(this, arguments);
  };
  try {
    const { resolveActiveHotkeys, formatHotkeyLabel } = require(path.join(ROOT, 'src/main/configStore.js'));
    assert.strictEqual(formatHotkeyLabel('CommandOrControl+Space'), 'Ctrl+Space');
    assert.strictEqual(formatHotkeyLabel('nummult'), 'Num *');
    const custom = resolveActiveHotkeys({
      hotkeyPreset: 'custom',
      customHotkeys: { record: 'F2', sendOrScreen: 'Alt+Q', cancelOrClear: 'Insert' }
    });
    assert.strictEqual(custom.record, 'F2');
    assert.strictEqual(custom.sendLabel, 'Alt+Q');
    assert.strictEqual(custom.cancelLabel, 'Insert');
    const def = resolveActiveHotkeys({ hotkeyPreset: 'f-keys' });
    assert.strictEqual(def.recordLabel, 'F8');
  } finally {
    Module._load = origLoad;
  }
});

// 14. Каталог моделей HUD: человекочитаемые подписи, роли, лимиты и fallback для новых моделей
test('14. Каталог моделей HUD: подписи, роли, ориентиры лимитов и fallback', () => {
  const { HUD_PROVIDERS, getModelInfo, formatModelOptionLabel } = require(path.join(ROOT, 'src/main/aiService.js'));
  assert(HUD_PROVIDERS.groq.models.includes('openai/gpt-oss-120b'), 'Groq должен включать gpt-oss-120b');
  assert(HUD_PROVIDERS.groq.models.includes('qwen/qwen3-32b'), 'Groq должен включать qwen3-32b');
  const label120 = formatModelOptionLabel('groq', 'openai/gpt-oss-120b');
  assert(label120.includes('gpt-oss-120b') && label120.includes('Для выступления'), `Неверная подпись: ${label120}`);
  const info8b = getModelInfo('groq', 'llama-3.1-8b-instant');
  assert.strictEqual(info8b.role, 'Тесты');
  assert(info8b.limitHint.includes('14 400'), 'Для 8b должен быть ориентир большого лимита');
  const infoCerebras = getModelInfo('cerebras', 'llama-3.3-70b');
  assert(infoCerebras.speed.includes('0.2'), 'У Cerebras должна быть скорость ~0.2с');
  const infoOllama = getModelInfo('ollama', 'qwen2.5:7b');
  assert(infoOllama.limitHint.includes('Безлимит'), 'У Ollama должен быть безлимит');
  const fallbackFast = getModelInfo('groq', 'vendor/custom-8b-fast');
  assert.strictEqual(fallbackFast.short, 'Для тестов (~0.4с)', 'Fallback для неизвестной 8b-модели должен работать');
  const fallback27b = getModelInfo('groq', 'qwen/qwen3.8-27b');
  assert.strictEqual(fallback27b.role, 'Выступление / код', '27b не должна попадать в 7b (быструю для тестов)');
  assert(!label120.includes('—'), 'В подписях интерфейса не должно быть длинного тире');
});

// 15. Порядок резервных моделей при автопереключении (от лёгкой к тяжёлой, не прыгать сразу на 120b)
test('15. Порядок резерва при лимитах HUD (сначала лёгкие/средние, не сразу 120b)', () => {
  const { sortFallbackCandidates } = require(path.join(ROOT, 'src/main/aiService.js'));
  const ordered = sortFallbackCandidates([
    'openai/gpt-oss-120b',
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-20b',
    'llama-3.1-8b-instant'
  ]);
  assert.strictEqual(ordered[0], 'llama-3.1-8b-instant', 'Первой должна быть самая лёгкая 8b');
  assert.strictEqual(ordered[1], 'openai/gpt-oss-20b', 'Второй - сбалансированная 20b');
  assert.strictEqual(ordered[2], 'qwen/qwen3.8-27b', 'Третьей - 27b');
  assert(ordered.indexOf('openai/gpt-oss-120b') > ordered.indexOf('openai/gpt-oss-20b'), '120b не должна идти раньше 20b');
});

// 16. Исключение арабской allam-2-7b из авто-резерва и честная подпись
test('16. Спецмодель allam-2-7b исключена из авто-резерва и честно подписана', () => {
  const { sortFallbackCandidates, getModelInfo } = require(path.join(ROOT, 'src/main/aiService.js'));
  const ordered = sortFallbackCandidates(['allam-2-7b', 'openai/gpt-oss-20b', 'openai/gpt-oss-120b']);
  assert(!ordered.includes('allam-2-7b'), 'allam-2-7b не должна попадать в авто-резерв при наличии обычных моделей');
  assert.strictEqual(ordered[0], 'openai/gpt-oss-20b');
  const info = getModelInfo('groq', 'allam-2-7b');
  assert(info.short.includes('Арабский'), `Ожидалась честная подпись для allam, получено: ${info.short}`);
});

// 17. Универсальный ProjectIndex: карта папок на 120 файлах, поиск по проекту и экономия токенов на общих вопросах
test('17. ProjectIndex: компактная карта на 120 файлах и 0 лишних токенов на общем вопросе', () => {
  const { ProjectIndex, buildCompactStructureMap } = require(path.join(ROOT, 'src/main/projectIndex.js'));
  const bigFiles = ['README.md', 'slides.pptx'];
  for (let i = 1; i <= 50; i++) bigFiles.push(`src/core/mod_${i}.py`);
  for (let i = 1; i <= 68; i++) bigFiles.push(`tests/test_${i}.py`);
  const mapStr = buildCompactStructureMap(bigFiles, 'BigApp');
  assert(mapStr.length <= 680, `Карта папок слишком длинная: ${mapStr.length}`);
  assert(mapStr.includes('src/core/'), 'Карта должна показывать папку src/core/');

  const idx = new ProjectIndex(null);
  idx.meta = { label: 'DemoProj', fileCount: 2, slideCount: 0, chunkCount: 2, totalChars: 9000, filesList: ['README.md', 'src/engine.py'] };
  idx.chunks = [
    { source: 'README.md', text: 'DemoProj - система расчёта маршрутов и кэширования графов.' },
    { source: 'src/engine.py', text: 'def compute_shortest_path(graph, start): uses Dijkstra heap queue.' }
  ];
  const hit = idx.searchRelevant('Как в коде работает compute_shortest_path?');
  assert(hit.includes('Dijkstra'), 'Поиск по проекту должен найти нужный кусок кода');
  const general = idx.searchRelevant('Какие уровни существуют в модели OSI?');
  assert.strictEqual(general, '', 'На общий вопрос не по проекту не должны тратиться токены контекста');
});

// 18. SpeechCleaner не стирает живой вопрос при пустом ответе reasoning-модели
test('18. SpeechCleaner сохраняет вопрос, если API-редактор вернул пустой content', () => {
  const { localBasicClean } = require(path.join(ROOT, 'src/main/speechCleaner.js'));
  const cleaned = localBasicClean('ну как в коде реализована схема Encrypt-then-MAC');
  assert(cleaned.includes('Encrypt-then-MAC') && cleaned.endsWith('?'), `Локальная очистка сломана: ${cleaned}`);
  const src = fs.readFileSync(path.join(ROOT, 'src/main/speechCleaner.js'), 'utf-8');
  assert(src.includes('fallback-empty'), 'Должен быть fallback при пустом content от reasoning-модели');
  assert(!src.includes("if (!stripped || stripped.toUpperCase() === 'EMPTY')"), 'Пустой content не должен сбрасывать текст в пустую строку');
});

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
console.log(`\nИтого: ${passed}/${results.length} тестов пройдено (ошибок: ${failed})`);
process.exit(failed === 0 ? 0 : 1);
