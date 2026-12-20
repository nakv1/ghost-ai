const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULT_SYSTEM_PROMPT = `Ты - быстрый скрытый суфлёр.
Отвечай на русском языке кратко и по делу:
- 3-4 коротких тезиса списком с **жирными ключевыми словами**, чтобы прочитать глазами за 2 секунды и уверенно ответить своими словами.
- Без приветствий, вступлений и лишней воды.
- Учитывай историю предыдущих вопросов в этом диалоге: если новый вопрос короткий или уточняющий, отвечай в контексте текущей темы.
- Если загружены материалы или файлы - опирайся на них, иначе отвечай по сути вопроса.`;

const HOTKEY_PRESETS = {
  'f-keys': {
    id: 'f-keys',
    label: 'F8 / F9 / F10 (рекомендуется - не мешает другим программам)',
    record: 'F8',
    sendOrScreen: 'F9',
    cancelOrClear: 'F10',
    recordLabel: 'F8',
    sendLabel: 'F9',
    cancelLabel: 'F10'
  },
  numpad: {
    id: 'numpad',
    label: 'Num * / Num + / Num - (цифровой блок справа под один палец)',
    record: 'nummult',
    sendOrScreen: 'numadd',
    cancelOrClear: 'numsub',
    recordLabel: 'Num *',
    sendLabel: 'Num +',
    cancelLabel: 'Num -'
  },
  f467: {
    id: 'f467',
    label: 'F4 / F6 / F7 (если F8-F10 заняты)',
    record: 'F4',
    sendOrScreen: 'F6',
    cancelOrClear: 'F7',
    recordLabel: 'F4',
    sendLabel: 'F6',
    cancelLabel: 'F7'
  },
  alt: {
    id: 'alt',
    label: 'Alt+Space / Alt+S / Alt+C (компактные ноутбуки без F-ряда)',
    record: 'Alt+Space',
    sendOrScreen: 'Alt+S',
    cancelOrClear: 'Alt+C',
    recordLabel: 'Alt+Space',
    sendLabel: 'Alt+S',
    cancelLabel: 'Alt+C'
  }
};

function formatHotkeyLabel(accel) {
  return String(accel || '')
    .replace(/CommandOrControl/g, 'Ctrl')
    .replace(/nummult/gi, 'Num *')
    .replace(/numadd/gi, 'Num +')
    .replace(/numsub/gi, 'Num -')
    .replace(/numdiv/gi, 'Num /')
    .replace(/numdec/gi, 'Num .')
    .replace(/num(\d)/gi, 'Num $1');
}

function resolveActiveHotkeys(cfg) {
  const presetId = (cfg && cfg.hotkeyPreset) || 'f-keys';
  if (presetId === 'custom' && cfg && cfg.customHotkeys) {
    const rec = (cfg.customHotkeys.record || 'F8').trim() || 'F8';
    const send = (cfg.customHotkeys.sendOrScreen || 'F9').trim() || 'F9';
    const cancel = (cfg.customHotkeys.cancelOrClear || 'F10').trim() || 'F10';
    return {
      id: 'custom',
      record: rec,
      sendOrScreen: send,
      cancelOrClear: cancel,
      recordLabel: formatHotkeyLabel(rec),
      sendLabel: formatHotkeyLabel(send),
      cancelLabel: formatHotkeyLabel(cancel)
    };
  }
  return HOTKEY_PRESETS[presetId] || HOTKEY_PRESETS['f-keys'];
}

const DEFAULT_CONFIG = {
  configVersion: 3,
  activeTab: 'chatgpt',
  hudProvider: 'groq',
  hudAutoFailover: true,
  hudApiKeys: {},
  hudModels: {},
  hudCustomUrl: '',
  geminiApiKey: '',
  openaiApiKey: '',
  groqApiKey: '',
  deepgramApiKey: '',
  whisperModel: 'ggml-base-q5_1.bin',
  hotkeyPreset: 'f-keys',
  customHotkeys: {
    record: 'F8',
    sendOrScreen: 'F9',
    cancelOrClear: 'F10'
  },
  listenMode: 'hotkey',
  audioSource: 'mic',
  micDeviceId: 'default',
  micAgc: false,
  whisperBoost: true, // Мягкая нормализация тихого голоса и шёпота без искажений
  aiCleanup: true,
  customVocabulary: '',
  layoutMode: 'side', // 'side' | 'top-bar'
  stealthEnabled: true,
  mirrorHideCursor: false,
  opacity: 0.94,
  conciseWrapper: true,
  contextEnabled: true,
  noiseGateRms: 0.015,
  vadSilenceMs: 1050,
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  windowBounds: {
    width: 580,
    height: 720
  }
};

function getConfigPath() {
  return path.join(app.getPath('userData'), 'ghostgpt-config.json');
}

function migrateLegacyConfigIfNeeded() {
  try {
    const target = getConfigPath();
    if (fs.existsSync(target)) return;
    const candidates = [
      path.join(app.getPath('appData'), 'ghost-ai', 'ghostgpt-config.json'),
      path.join(app.getPath('appData'), 'ghostgpt', 'ghostgpt-config.json')
    ];
    for (const src of candidates) {
      if (src !== target && fs.existsSync(src)) {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(src, target);
        return;
      }
    }
  } catch {
    // Игнорируем, если нет старого конфига
  }
}

function loadConfig() {
  migrateLegacyConfigIfNeeded();
  try {
    const filePath = getConfigPath();
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      const merged = {
        ...DEFAULT_CONFIG,
        ...parsed,
        hudApiKeys: { ...(parsed.hudApiKeys || {}) },
        hudModels: { ...(parsed.hudModels || {}) },
        customHotkeys: {
          ...DEFAULT_CONFIG.customHotkeys,
          ...(parsed.customHotkeys || {})
        },
        windowBounds: {
          ...DEFAULT_CONFIG.windowBounds,
          ...(parsed.windowBounds || {})
        }
      };

      if (!parsed.configVersion || parsed.configVersion < 3) {
        merged.configVersion = 3;
        if (merged.groqApiKey && !merged.geminiApiKey && merged.hudProvider === 'gemini') {
          merged.hudProvider = 'groq';
        }
        if (merged.geminiApiKey && !merged.hudApiKeys.gemini) merged.hudApiKeys.gemini = merged.geminiApiKey;
        if (merged.openaiApiKey && !merged.hudApiKeys.openai) merged.hudApiKeys.openai = merged.openaiApiKey;
        if (merged.groqApiKey && !merged.hudApiKeys.groq) merged.hudApiKeys.groq = merged.groqApiKey;
        try {
          fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf-8');
        } catch {}
      }

      if (merged.hotkeyPreset !== 'custom' && !HOTKEY_PRESETS[merged.hotkeyPreset]) {
        merged.hotkeyPreset = 'f-keys';
      }
      return merged;
    }
  } catch (err) {
    console.error('[ConfigStore] Failed to load config:', err.message);
  }
  return { ...DEFAULT_CONFIG };
}

function saveConfig(partial) {
  const current = loadConfig();
  const next = {
    ...current,
    ...partial,
    configVersion: 3,
    hudApiKeys: {
      ...(current.hudApiKeys || {}),
      ...(partial.hudApiKeys || {})
    },
    hudModels: {
      ...(current.hudModels || {}),
      ...(partial.hudModels || {})
    },
    customHotkeys: {
      ...(current.customHotkeys || DEFAULT_CONFIG.customHotkeys),
      ...(partial.customHotkeys || {})
    },
    windowBounds: {
      ...current.windowBounds,
      ...(partial.windowBounds || {})
    }
  };

  if (partial.groqApiKey !== undefined) next.hudApiKeys.groq = partial.groqApiKey;
  if (partial.hudApiKeys && partial.hudApiKeys.groq !== undefined) next.groqApiKey = partial.hudApiKeys.groq;
  if (partial.hudApiKeys && partial.hudApiKeys.gemini !== undefined) next.geminiApiKey = partial.hudApiKeys.gemini;
  if (partial.hudApiKeys && partial.hudApiKeys.openai !== undefined) next.openaiApiKey = partial.hudApiKeys.openai;

  try {
    const filePath = getConfigPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(next, null, 2), 'utf-8');
  } catch (err) {
    console.error('[ConfigStore] Failed to save config:', err.message);
  }
  return next;
}

module.exports = {
  DEFAULT_CONFIG,
  DEFAULT_SYSTEM_PROMPT,
  HOTKEY_PRESETS,
  formatHotkeyLabel,
  resolveActiveHotkeys,
  loadConfig,
  saveConfig
};
