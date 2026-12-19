const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ghostAPI', {
  // Настройки и пресеты клавиш
  getConfig: () => ipcRenderer.invoke('config:get'),
  saveConfig: (partial) => ipcRenderer.invoke('config:save', partial),
  getHotkeyPresets: () => ipcRenderer.invoke('hotkeys:presets'),
  suspendHotkeys: (paused) => ipcRenderer.invoke('hotkeys:suspend', paused),

  // Окно, раскладка и защита от захвата
  setStealth: (enabled) => ipcRenderer.invoke('window:set-stealth', enabled),
  setOpacity: (value) => ipcRenderer.invoke('window:set-opacity', value),
  setClickThrough: (enabled) => ipcRenderer.invoke('window:set-click-through', enabled),
  toggleLayoutMode: () => ipcRenderer.invoke('window:toggle-layout'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  hideWindow: () => ipcRenderer.invoke('window:hide'),
  closeApp: () => ipcRenderer.invoke('window:close'),

  // Движок речи (Whisper / Groq / Deepgram + ИИ-редактор + докачка Small)
  whisperGetState: () => ipcRenderer.invoke('whisper:state'),
  whisperSelectModel: (modelId) => ipcRenderer.invoke('whisper:select-model', modelId),
  whisperDownloadSmall: () => ipcRenderer.invoke('whisper:download-small'),
  whisperTranscribe: (wavArrayBuffer) => ipcRenderer.invoke('whisper:transcribe', wavArrayBuffer),
  cleanSpeechText: (rawText) => ipcRenderer.invoke('speech:clean', rawText),

  // Надёжная вставка и отправка вопроса в ChatGPT Plus / Gemini Pro
  submitToWebview: (payload) => ipcRenderer.invoke('webview:submit-prompt', payload),

  // Проектор и зеркало
  getDisplaysInfo: () => ipcRenderer.invoke('projector:displays'),
  toggleMirror: (options) => ipcRenderer.invoke('projector:toggle-mirror', options),
  getMirrorState: () => ipcRenderer.invoke('projector:state'),

  // Универсальный индексатор файлов и папок проекта для HUD
  getContextSummary: () => ipcRenderer.invoke('context:summary'),
  pickContextFiles: () => ipcRenderer.invoke('context:pick-files'),
  pickContextFolder: () => ipcRenderer.invoke('context:pick-folder'),
  clearContext: () => ipcRenderer.invoke('context:clear'),

  // Скрытый скриншот экрана (без GhostGPT)
  captureScreen: () => ipcRenderer.invoke('screen:capture'),
  copyImageToClipboard: (base64Jpeg) => ipcRenderer.invoke('clipboard:copy-image', base64Jpeg),

  // Универсальный HUD (все провайдеры + живой список GET /models + проверка + память диалога + лимиты)
  getHudProviders: () => ipcRenderer.invoke('hud:providers'),
  fetchHudModels: (payload) => ipcRenderer.invoke('hud:fetch-models', payload),
  testHudConnection: (overrideConfig) => ipcRenderer.invoke('hud:test-connection', overrideConfig),
  getRateLimits: () => ipcRenderer.invoke('limits:get'),
  askText: (payload) => ipcRenderer.invoke('ai:ask-text', payload),
  askScreen: (payload) => ipcRenderer.invoke('ai:ask-screen', payload),

  // Ссылки и автообновление (GitHub Releases)
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),
  getAppInfo: () => ipcRenderer.invoke('updater:get-info'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  installUpdate: (asset) => ipcRenderer.invoke('updater:install', asset),

  // События от главного процесса
  onHotkey: (callback) => {
    const handler = (_event, action) => callback(action);
    ipcRenderer.on('hotkey:action', handler);
    return () => ipcRenderer.removeListener('hotkey:action', handler);
  },
  onAIStream: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('ai:stream', handler);
    return () => ipcRenderer.removeListener('ai:stream', handler);
  },
  onWhisperStatus: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('whisper:status', handler);
    return () => ipcRenderer.removeListener('whisper:status', handler);
  },
  onMirrorStateChanged: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('projector:state-changed', handler);
    return () => ipcRenderer.removeListener('projector:state-changed', handler);
  },
  onClickThroughChanged: (callback) => {
    const handler = (_event, enabled) => callback(enabled);
    ipcRenderer.on('window:click-through-changed', handler);
    return () => ipcRenderer.removeListener('window:click-through-changed', handler);
  },
  onLimitsUpdated: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('limits:updated', handler);
    return () => ipcRenderer.removeListener('limits:updated', handler);
  },
  onOpacityChanged: (callback) => {
    const handler = (_event, value) => callback(value);
    ipcRenderer.on('window:opacity-changed', handler);
    return () => ipcRenderer.removeListener('window:opacity-changed', handler);
  },
  onStealthChanged: (callback) => {
    const handler = (_event, enabled) => callback(enabled);
    ipcRenderer.on('window:stealth-changed', handler);
    return () => ipcRenderer.removeListener('window:stealth-changed', handler);
  },
  onWhisperDownloadProgress: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('whisper:download-progress', handler);
    return () => ipcRenderer.removeListener('whisper:download-progress', handler);
  },
  onUpdateAvailable: (callback) => {
    const handler = (_event, info) => callback(info);
    ipcRenderer.on('updater:available', handler);
    return () => ipcRenderer.removeListener('updater:available', handler);
  },
  onUpdateProgress: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('updater:progress', handler);
    return () => ipcRenderer.removeListener('updater:progress', handler);
  }
});
