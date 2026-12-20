const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

let PDFParseClass = null;
try {
  const mod = require('pdf-parse');
  PDFParseClass = mod.PDFParse || (typeof mod === 'function' ? mod : null);
} catch {
  PDFParseClass = null;
}

const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.svn', '.hg', 'dist', 'build', 'out',
  '__pycache__', '.venv', 'venv', 'env', 'target', 'bin', 'obj',
  '.next', '.nuxt', '.cache', 'vendor', '.idea', '.vscode', 'coverage'
]);

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.rst', '.tex', '.csv', '.tsv',
  '.py', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.c', '.h', '.cpp', '.hpp', '.cc', '.cs', '.java', '.kt',
  '.go', '.rs', '.rb', '.php', '.swift', '.dart', '.lua', '.r',
  '.sql', '.sh', '.ps1', '.bat',
  '.json', '.yaml', '.yml', '.toml', '.ini', '.xml', '.html', '.css', '.scss'
]);

const DOC_EXTENSIONS = new Set(['.pptx', '.docx', '.pdf']);

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractXmlTagText(xml, paraCloseRx, textTagRx) {
  const paragraphs = xml.split(paraCloseRx);
  const lines = [];
  for (const para of paragraphs) {
    const matches = para.match(textTagRx);
    if (!matches) continue;
    const line = matches
      .map((tag) => decodeXmlEntities(tag.replace(/<[^>]+>/g, '')))
      .join('')
      .trim();
    if (line) lines.push(line);
  }
  return lines.join('\n');
}

function extractSlideNum(name) {
  const m = name.match(/(\d+)\.xml$/i);
  return m ? parseInt(m[1], 10) : 0;
}

function parsePptx(filePath) {
  const zip = new AdmZip(filePath);
  const entries = zip.getEntries();

  const slides = entries
    .filter((e) => /^ppt\/slides\/slide\d+\.xml$/i.test(e.entryName))
    .sort((a, b) => extractSlideNum(a.entryName) - extractSlideNum(b.entryName));

  const notesMap = new Map();
  for (const e of entries) {
    if (/^ppt\/notesSlides\/notesSlide\d+\.xml$/i.test(e.entryName)) {
      const n = extractSlideNum(e.entryName);
      const t = extractXmlTagText(e.getData().toString('utf-8'), /<\/a:p>/i, /<a:t[^>]*>[\s\S]*?<\/a:t>/gi);
      if (t) notesMap.set(n, t);
    }
  }

  const chunks = [];
  for (const s of slides) {
    const num = extractSlideNum(s.entryName);
    const body = extractXmlTagText(s.getData().toString('utf-8'), /<\/a:p>/i, /<a:t[^>]*>[\s\S]*?<\/a:t>/gi);
    const notes = notesMap.get(num);
    let text = `Слайд ${num}:\n${body || '(без текста)'}`;
    if (notes) text += `\n[Заметки]: ${notes}`;
    chunks.push({ source: `${path.basename(filePath)} (Слайд ${num})`, text });
  }
  return { slideCount: slides.length, chunks };
}

function parseDocx(filePath) {
  const zip = new AdmZip(filePath);
  const entry = zip.getEntry('word/document.xml');
  if (!entry) return '';
  return extractXmlTagText(entry.getData().toString('utf-8'), /<\/w:p>/i, /<w:t[^>]*>[\s\S]*?<\/w:t>/gi);
}

async function parsePdf(filePath) {
  if (!PDFParseClass) {
    throw new Error('Модуль чтения PDF не установлен.');
  }
  const buf = fs.readFileSync(filePath);
  if (PDFParseClass.prototype && typeof PDFParseClass.prototype.getText === 'function') {
    const parser = new PDFParseClass({ data: buf });
    try {
      const res = await parser.getText();
      return (res && res.text) ? res.text.trim() : '';
    } finally {
      try { await parser.destroy(); } catch {}
    }
  }
  const res = await PDFParseClass(buf);
  return (res && res.text) ? res.text.trim() : '';
}

function splitTextIntoChunks(source, text, chunkSize = 1150, overlap = 120) {
  const clean = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) {
    return [{ source, text: clean }];
  }

  const out = [];
  let pos = 0;
  let part = 1;
  while (pos < clean.length) {
    let end = Math.min(clean.length, pos + chunkSize);
    if (end < clean.length) {
      const nl = clean.lastIndexOf('\n', end);
      if (nl > pos + chunkSize * 0.55) end = nl;
    }
    const piece = clean.slice(pos, end).trim();
    if (piece) {
      out.push({ source: `${source} [ч.${part}]`, text: piece });
      part++;
    }
    if (end >= clean.length) break;
    pos = Math.max(pos + 1, end - overlap);
  }
  return out;
}

const STOP_WORDS = new Set([
  'что', 'как', 'это', 'где', 'для', 'или', 'про', 'при', 'над', 'под', 'без', 'между',
  'какой', 'какая', 'какое', 'какие', 'почему', 'зачем', 'когда', 'сколько', 'откуда',
  'можно', 'нужно', 'надо', 'есть', 'было', 'будет', 'если', 'тоже', 'только', 'очень',
  'расскажи', 'объясни', 'скажи', 'покажи', 'подробнее', 'проще', 'кратко', 'пример',
  'приведи', 'пожалуйста', 'вообще', 'чем', 'отличается', 'разница', 'такое', 'значит',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'how', 'why', 'are', 'was'
]);

const PROJECT_META_RX = /(проект|репозитор|в\s+код|тво[еёй]\w*\s+код|файл|модул|слайд|презентац|реализ|архитектур|структур|у\s+тебя|у\s+нас|сделан|написан|скрипт|тестирован|бенчмарк|запуска|демо|документац)/i;

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function getScanBucket(relPath) {
  const lower = String(relPath || '').toLowerCase().replace(/\\/g, '/');
  if (/(^|\/)(readme[^/]*|docs?\/)|\.(pptx|docx|pdf)$/i.test(lower)) return 0;
  if (/(^|\/)(tests?|__tests__|specs?|scripts?|benchmarks?|examples?)\//i.test(lower)) return 2;
  return 1;
}

function buildCompactStructureMap(filesList, label, maxLen = 640) {
  if (!Array.isArray(filesList) || !filesList.length) return '';
  if (filesList.length <= 24) {
    return `Структура материалов (${label}, ${filesList.length} ф.): ${filesList.join(', ')}`;
  }

  const rootFiles = [];
  const dirGroups = new Map();

  for (const raw of filesList) {
    const p = String(raw || '').replace(/\\/g, '/');
    const parts = p.split('/');
    if (parts.length === 1) {
      rootFiles.push(p);
      continue;
    }
    // Группируем по папке глубиной до 3 уровней (всегда без имени самого файла)
    const dirDepth = Math.min(parts.length - 1, 3);
    const dirKey = parts.slice(0, dirDepth).join('/');
    const fileName = parts[parts.length - 1];
    if (!dirGroups.has(dirKey)) dirGroups.set(dirKey, []);
    dirGroups.get(dirKey).push(fileName);
  }

  const sortedDirs = Array.from(dirGroups.entries()).sort((a, b) => {
    const ba = getScanBucket(a[0] + '/x');
    const bb = getScanBucket(b[0] + '/x');
    return ba - bb || b[1].length - a[1].length || a[0].localeCompare(b[0]);
  });

  const segments = [];
  if (rootFiles.length) {
    const shownRoot = rootFiles.slice(0, 8).join(', ');
    const moreRoot = rootFiles.length > 8 ? ` +${rootFiles.length - 8}` : '';
    segments.push(`корень: ${shownRoot}${moreRoot}`);
  }

  let totalLen = `Карта проекта (${label}, ${filesList.length} ф.): `.length + (segments[0] ? segments[0].length : 0);
  for (const [dir, names] of sortedDirs) {
    const cleanNames = names.filter((n) => n !== '__init__.py' && n !== '__main__.py');
    const sample = (cleanNames.length ? cleanNames : names).slice(0, 4).join(', ');
    const more = names.length > 4 ? ', ...' : '';
    const part = `${dir}/ (${names.length} ф.: ${sample}${more})`;
    if (totalLen + part.length + 3 > maxLen) {
      const compactPart = `${dir}/ (${names.length} ф.)`;
      if (totalLen + compactPart.length + 3 > maxLen) break;
      segments.push(compactPart);
      totalLen += compactPart.length + 3;
    } else {
      segments.push(part);
      totalLen += part.length + 3;
    }
  }

  return `Карта проекта (${label}, ${filesList.length} ф.): ${segments.join(' | ')}`;
}

async function parseSingleFile(filePath, relLabel) {
  const ext = path.extname(filePath).toLowerCase();
  const label = relLabel || path.basename(filePath);

  if (ext === '.pptx') {
    const res = parsePptx(filePath);
    return { chunks: res.chunks, slideCount: res.slideCount };
  }
  if (ext === '.docx') {
    const text = parseDocx(filePath);
    return { chunks: splitTextIntoChunks(label, text), slideCount: 0 };
  }
  if (ext === '.pdf') {
    const text = await parsePdf(filePath);
    return { chunks: splitTextIntoChunks(label, text), slideCount: 0 };
  }
  if (TEXT_EXTENSIONS.has(ext) || path.basename(filePath).toLowerCase().startsWith('readme')) {
    const stat = fs.statSync(filePath);
    if (stat.size > 450 * 1024) return { chunks: [], slideCount: 0 };
    const text = fs.readFileSync(filePath, 'utf-8');
    // Пропускаем бинарники с нулевыми байтами
    if (text.includes('\u0000')) return { chunks: [], slideCount: 0 };
    return { chunks: splitTextIntoChunks(label, text), slideCount: 0 };
  }
  return { chunks: [], slideCount: 0 };
}

function walkDirectory(rootDir, maxFiles = 500) {
  const candidates = [];
  const MAX_COLLECT = 2000;
  function visit(dir, depth) {
    if (candidates.length >= MAX_COLLECT || depth > 9) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const ent of entries) {
      if (candidates.length >= MAX_COLLECT) break;
      if (ent.name.startsWith('.') && ent.name !== '.env.example') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!IGNORED_DIRS.has(ent.name)) visit(full, depth + 1);
      } else if (ent.isFile()) {
        const ext = path.extname(ent.name).toLowerCase();
        if (ent.name.endsWith('.min.js') || ent.name.endsWith('.min.css') || ent.name.endsWith('.lock')) continue;
        if (DOC_EXTENSIONS.has(ext) || TEXT_EXTENSIONS.has(ext) || ent.name.toLowerCase().startsWith('readme')) {
          const rel = path.relative(rootDir, full).replace(/\\/g, '/');
          candidates.push({ full, rel, bucket: getScanBucket(rel), depth });
        }
      }
    }
  }
  visit(rootDir, 0);

  // Сначала документация и презентации, затем рабочий код (src), затем тесты и скрипты
  candidates.sort((a, b) => a.bucket - b.bucket || a.depth - b.depth || a.rel.localeCompare(b.rel));
  return candidates.slice(0, maxFiles).map((c) => c.full);
}

class ProjectIndex {
  constructor(storagePath) {
    this.storagePath = storagePath;
    this.meta = { label: '', fileCount: 0, slideCount: 0, chunkCount: 0, totalChars: 0, filesList: [] };
    this.chunks = [];
    this.load();
  }

  load() {
    try {
      if (this.storagePath && fs.existsSync(this.storagePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf-8'));
        this.meta = parsed.meta || this.meta;
        this.chunks = Array.isArray(parsed.chunks) ? parsed.chunks : [];
      }
    } catch (err) {
      console.warn('[ProjectIndex] Load warning:', err.message);
    }
  }

  save() {
    try {
      if (!this.storagePath) return;
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      fs.writeFileSync(this.storagePath, JSON.stringify({ meta: this.meta, chunks: this.chunks }), 'utf-8');
    } catch (err) {
      console.warn('[ProjectIndex] Save warning:', err.message);
    }
  }

  clear() {
    this.meta = { label: '', fileCount: 0, slideCount: 0, chunkCount: 0, totalChars: 0, filesList: [] };
    this.chunks = [];
    try {
      if (this.storagePath && fs.existsSync(this.storagePath)) fs.unlinkSync(this.storagePath);
    } catch {}
    return this.meta;
  }

  getSummary() {
    return this.meta;
  }

  // Универсальное извлечение ключевых технических терминов/аббревиатур из любых загруженных файлов (без хардкода!)
  extractKeyTerms(limit = 22) {
    if (!this.chunks.length) return '';
    const counts = new Map();
    // Ищем латинские аббревиатуры, CamelCase, термины с цифрами/дефисами (SHA-256, OAuth2, PyTorch, SQLite и т.п.)
    const termRx = /\b(?:[A-Z]{2,}[A-Za-z0-9_-]{0,14}|[A-Z][a-z]+[A-Z][A-Za-z0-9_-]{1,18}|[A-Za-z]{2,12}-\d{1,5})\b/g;
    const stopWords = new Set(['HTTP', 'HTTPS', 'HTML', 'TRUE', 'FALSE', 'NULL', 'NONE', 'CONST', 'CLASS', 'RETURN', 'IMPORT', 'EXPORT', 'DEFAULT', 'README', 'TODO', 'NOTE', 'UTF', 'JSON']);

    for (const chunk of this.chunks.slice(0, 80)) {
      const matches = chunk.text.match(termRx);
      if (!matches) continue;
      for (const raw of matches) {
        const term = raw.replace(/[-_]+$/, '');
        if (term.length < 2 || term.length > 22) continue;
        if (stopWords.has(term.toUpperCase())) continue;
        counts.set(term, (counts.get(term) || 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([t]) => t)
      .join(', ');
  }

  async indexPaths(paths, customLabel = '') {
    const allChunks = [];
    const filesList = [];
    let slideCount = 0;
    let totalChars = 0;
    const MAX_TOTAL_CHARS = 5 * 1024 * 1024; // 5 МБ чистого текста (на лимиты API не влияет - индекс локальный)

    for (const target of paths) {
      const stat = fs.statSync(target);
      if (stat.isDirectory()) {
        const files = walkDirectory(target);
        for (const f of files) {
          if (totalChars >= MAX_TOTAL_CHARS) break;
          const rel = path.relative(target, f).replace(/\\/g, '/');
          try {
            const parsed = await parseSingleFile(f, rel);
            if (parsed.chunks.length) {
              filesList.push(rel);
              slideCount += parsed.slideCount;
              for (const ch of parsed.chunks) {
                if (totalChars >= MAX_TOTAL_CHARS) break;
                allChunks.push(ch);
                totalChars += ch.text.length;
              }
            }
          } catch {}
        }
      } else if (stat.isFile()) {
        const name = path.basename(target);
        const parsed = await parseSingleFile(target, name);
        if (parsed.chunks.length) {
          filesList.push(name);
          slideCount += parsed.slideCount;
          for (const ch of parsed.chunks) {
            if (totalChars >= MAX_TOTAL_CHARS) break;
            allChunks.push(ch);
            totalChars += ch.text.length;
          }
        }
      }
    }

    const label =
      customLabel ||
      (paths.length === 1 ? path.basename(paths[0]) : `${filesList.length} файл(ов)`);

    this.chunks = allChunks;
    this.meta = {
      label,
      fileCount: filesList.length,
      slideCount,
      chunkCount: allChunks.length,
      totalChars,
      filesList: filesList.slice(0, 500)
    };
    this.save();
    return this.meta;
  }

  searchRelevant(query, maxChars = 6500) {
    if (!this.chunks.length) return '';

    const rawQuery = String(query || '').trim();
    const isMetaQuestion = PROJECT_META_RX.test(rawQuery);
    const asksTests = /(тест|бенчмарк|проверк|скрипт|vector|sts|pytest|unittest)/i.test(rawQuery);
    const qTokens = Array.from(new Set(tokenize(rawQuery)));

    const scored = this.chunks.map((chunk, idx) => {
      const haystack = (chunk.source + ' ' + chunk.text).toLowerCase();
      const srcLower = chunk.source.toLowerCase();
      const chunkWords = new Set(haystack.replace(/[^\p{L}\p{N}_-]+/gu, ' ').split(/\s+/));
      const srcWords = new Set(srcLower.replace(/[^\p{L}\p{N}_-]+/gu, ' ').split(/\s+/));
      let score = 0;
      let matchedTokens = 0;

      for (const tok of qTokens) {
        if (tok.length < 2) continue;
        // Для коротких слов (<= 4 символа, например osi / tcp / aes / gcm) требуем точное слово, чтобы "osi" не совпало с "position"!
        let hit = false;
        let hitSrc = false;
        if (tok.length <= 4) {
          hit = chunkWords.has(tok);
          hitSrc = srcWords.has(tok);
        } else {
          const stem = tok.slice(0, tok.length - 1);
          hit = haystack.includes(stem);
          hitSrc = srcLower.includes(stem);
        }

        if (hit) {
          matchedTokens++;
          const isTech = /[a-z0-9_-]{3,}/i.test(tok);
          score += isTech ? 4 : (tok.length >= 4 ? 3 : 1.5);
          if (hitSrc) score += 5;
        }
      }

      if (score > 0 || isMetaQuestion) {
        const bucket = getScanBucket(chunk.source);
        if (/readme|слайд 1\b|слайд 2\b/i.test(chunk.source)) {
          score += isMetaQuestion ? 3 : 0.8;
        }
        // Рабочий исходный код приоритетнее тестов/скриптов, если вопрос не про сами тесты
        if (bucket === 1) score += 1.2;
        if (bucket === 2 && !asksTests) score = Math.max(0.5, score - 1.5);
      }

      return { chunk, score, matchedTokens, idx };
    });

    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    const best = scored[0];

    // Общий вопрос не по проекту (нет значимых совпадений и нет слов про проект/код/слайды) - НЕ тратим токены впустую!
    const minScore = qTokens.length >= 3 ? 4.5 : 1;
    if (!isMetaQuestion && (!best || best.score < minScore)) {
      return '';
    }

    if (this.meta.totalChars <= maxChars) {
      return this.chunks.map((c) => `[${c.source}]\n${c.text}`).join('\n\n');
    }

    const parts = [];
    const structureLine = buildCompactStructureMap(this.meta.filesList, this.meta.label);
    if (structureLine) parts.push(structureLine);

    let used = parts.join('\n').length;
    const baseCandidates = scored.filter((item) => item.score > 0);
    const sourcePool = baseCandidates.length ? baseCandidates : scored.slice(0, 6);

    // Не более 2 фрагментов из одного и того же файла, чтобы в контекст попадали и код, и документация
    const perFileCount = new Map();
    const finalPick = [];
    for (const item of sourcePool) {
      const baseFile = String(item.chunk.source || '').replace(/\s*\[ч\.\d+\]$/, '');
      const cnt = perFileCount.get(baseFile) || 0;
      if (cnt >= 2) continue;
      perFileCount.set(baseFile, cnt + 1);
      finalPick.push(item);
      if (finalPick.length >= 7) break;
    }

    for (const item of finalPick) {
      const block = `[${item.chunk.source}]\n${item.chunk.text}`;
      if (used + block.length > maxChars && parts.length > 1) break;
      parts.push(block);
      used += block.length + 2;
    }

    return parts.join('\n\n');
  }
}

module.exports = {
  ProjectIndex,
  parseSingleFile,
  buildCompactStructureMap
};
