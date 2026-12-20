const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  screen,
  desktopCapturer,
  session,
  dialog,
  clipboard,
  nativeImage,
  Tray,
  Menu,
  shell,
  webContents
} = require('electron');

const { loadConfig, saveConfig, HOTKEY_PRESETS, resolveActiveHotkeys } = require('./configStore');
const { ProjectIndex } = require('./projectIndex');
const { HUD_PROVIDERS, fetchAvailableModels, askWithText, askWithScreenshot, testHudConnection } = require('./aiService');
const { WhisperManager } = require('./whisperManager');
const { cleanTranscript } = require('./speechCleaner');
const { GITHUB_REPO, REPO_URL, cleanupOldUpdateFiles, checkForUpdates, downloadAndInstallUpdate } = require('./updater');

let mainWindow = null;
let mirrorWindow = null;
let tray = null;
let config = null;
let projectIndex = null;
let isClickThrough = false;
let mirrorState = { active: false, mode: 'off', displayLabel: '' };
let isQuitting = false;

const rateLimitsState = {
  hud: { provider: '', model: '', sessionRequests: 0, updatedAt: 0, headers: null },
  stt: { engine: '', sessionRequests: 0, updatedAt: 0, headers: null }
};

function updateRateLimits(bucket, patch) {
  rateLimitsState[bucket] = {
    ...rateLimitsState[bucket],
    ...patch,
    sessionRequests: (rateLimitsState[bucket].sessionRequests || 0) + (patch.inc ? 1 : 0),
    updatedAt: Date.now()
  };
  delete rateLimitsState[bucket].inc;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('limits:updated', rateLimitsState);
  }
}

const isSmokeTest = process.argv.includes('--smoke-test');
const hasCustomUserData = process.argv.some((a) => a.startsWith('--user-data-dir'));
const isDevMode = (!app.isPackaged || process.argv.includes('--dev')) && !process.argv.includes('--prod');

// Убираем шумные WebRTC/STUN сообщения Chromium из консоли
app.commandLine.appendSwitch('log-level', '3');

// Изолируем профиль и замок запуска для версии разработки (DEV), чтобы она работала рядом с установленной без конфликтов
if (isDevMode && !hasCustomUserData) {
  app.setPath('userData', path.join(app.getPath('appData'), 'ghost-ai-dev'));
}

// Один раз переносим самый полный старый вход в ChatGPT Plus / Gemini Pro (Local State + Partitions/ghostgpt_web) до старта Chromium
function migrateWebSessionBeforeReady() {
  if (isSmokeTest || hasCustomUserData) return;
  try {
    const targetDir = app.getPath('userData');
    const marker = path.join(targetDir, '.migrated_web_session_v2');
    if (fs.existsSync(marker)) return;

    const appDataDir = app.getPath('appData');
    const targetCookies = path.join(targetDir, 'Partitions', 'ghostgpt_web', 'Network', 'Cookies');
    const targetSize = fs.existsSync(targetCookies) ? fs.statSync(targetCookies).size : 0;

    const candidates = [
      path.join(appDataDir, 'ghostgpt'),
      path.join(appDataDir, 'ghost-ai')
    ].filter((dir) => dir !== targetDir);

    let bestSrc = null;
    let bestSize = targetSize;
    for (const dir of candidates) {
      const cookiesFile = path.join(dir, 'Partitions', 'ghostgpt_web', 'Network', 'Cookies');
      const localState = path.join(dir, 'Local State');
      if (fs.existsSync(cookiesFile) && fs.existsSync(localState)) {
        const size = fs.statSync(cookiesFile).size;
        if (size > bestSize) {
          bestSize = size;
          bestSrc = dir;
        }
      }
    }

    if (bestSrc) {
      fs.mkdirSync(path.join(targetDir, 'Partitions'), { recursive: true });
      fs.copyFileSync(path.join(bestSrc, 'Local State'), path.join(targetDir, 'Local State'));
      fs.cpSync(
        path.join(bestSrc, 'Partitions', 'ghostgpt_web'),
        path.join(targetDir, 'Partitions', 'ghostgpt_web'),
        { recursive: true, force: true }
      );
    }

    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(marker, bestSrc || 'none', 'utf-8');
  } catch (err) {
    console.warn('[SessionMigrate] Warning:', err.message);
  }
}

migrateWebSessionBeforeReady();

const whisperManager = new WhisperManager({ port: isDevMode ? 8179 : 8178 });

const gotLock = isSmokeTest ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

function getCleanChromeUserAgent() {
  const defaultUA = session.defaultSession.getUserAgent();
  return defaultUA
    .replace(/\s*Electron\/[\d.]+/g, '')
    .replace(/\s*ghostgpt\/[\d.]+/gi, '');
}

function getIconPath() {
  const pngPath = path.join(__dirname, '../../build/icon.png');
  if (fs.existsSync(pngPath)) return pngPath;
  return null;
}

function createTrayIcon() {
  const iconPath = getIconPath();
  let img;
  if (iconPath) {
    img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  } else {
    img = nativeImage.createFromDataURL(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWElEQVQ4T2NkoBAwUqifYdQAhtEwYGRk/M/IyMjAyMj4n5GR8T8DIyPjfwZGxv8MjIz/GRgZ/zMwMv5nYGT8z8DI+J+BkfE/AyPjfwZGxv8MjIz/GQYCAwAANi4h8Q4K1qUAAAAASUVORK5CYII='
    );
  }
  tray = new Tray(img);
  tray.setToolTip(isDevMode ? 'Ghost AI [DEV] - Разработка' : 'Ghost AI - Скрытый суфлёр');
  updateTrayMenu();

  tray.on('click', () => toggleMainVisibility());
}

function updateTrayMenu() {
  if (!tray) return;
  const visible = mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible();
  const menu = Menu.buildFromTemplate([
    {
      label: visible ? 'Скрыть Ghost AI (Ctrl+Shift+H)' : 'Показать Ghost AI (Ctrl+Shift+H)',
      click: () => toggleMainVisibility()
    },
    {
      label: mirrorState.active ? 'Выключить зеркало проектора' : 'Зеркало на проектор (Ctrl+Shift+P)',
      click: () => toggleProjectorMirror({ allowPreviewFallback: true })
    },
    {
      label: isClickThrough ? 'Вернуть клики в окно (Ctrl+Shift+M)' : 'Клики сквозь окно (Ctrl+Shift+M)',
      click: () => setClickThrough(!isClickThrough)
    },
    { type: 'separator' },
    {
      label: 'Выход',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
}

function toggleMainVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.focus();
  }
  updateTrayMenu();
}

function setClickThrough(enabled) {
  isClickThrough = Boolean(enabled);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setIgnoreMouseEvents(isClickThrough, { forward: true });
    mainWindow.webContents.send('window:click-through-changed', isClickThrough);
  }
  updateTrayMenu();
  return isClickThrough;
}

function broadcastMirrorState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('projector:state-changed', mirrorState);
  }
  updateTrayMenu();
}

async function getPrimaryScreenSource() {
  const primary = screen.getPrimaryDisplay();
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: 1, height: 1 }
  });
  return (
    sources.find((s) => String(s.display_id) === String(primary.id)) ||
    sources[0] ||
    null
  );
}

function getDisplaysSummary() {
  const primary = screen.getPrimaryDisplay();
  const all = screen.getAllDisplays();
  const external = all.filter((d) => d.id !== primary.id);
  return {
    total: all.length,
    hasExternal: external.length > 0,
    primary: {
      id: primary.id,
      width: primary.size.width,
      height: primary.size.height
    },
    external: external.map((d, idx) => ({
      id: d.id,
      label: d.label || `Проектор / Экран ${idx + 2}`,
      width: d.size.width,
      height: d.size.height,
      bounds: d.bounds
    }))
  };
}

async function tryExtendDisplaysForProjector() {
  try {
    const child = spawn('DisplaySwitch.exe', ['/extend'], {
      windowsHide: true,
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
  } catch {
    return getDisplaysSummary();
  }

  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const info = getDisplaysSummary();
    if (info.hasExternal) return info;
  }
  return getDisplaysSummary();
}

async function toggleProjectorMirror(options = {}) {
  const { forcePreview = false, allowPreviewFallback = false, autoExtend = true } = options;

  if (mirrorWindow && !mirrorWindow.isDestroyed()) {
    mirrorWindow.close();
    mirrorWindow = null;
    mirrorState = { active: false, mode: 'off', displayLabel: '' };
    broadcastMirrorState();
    return mirrorState;
  }

  let info = getDisplaysSummary();
  if (!info.hasExternal && !forcePreview && autoExtend) {
    info = await tryExtendDisplaysForProjector();
  }
  const hasExt = info.hasExternal && !forcePreview;

  if (!hasExt && !forcePreview && !allowPreviewFallback) {
    return {
      active: false,
      mode: 'no-external',
      displayLabel: '',
      message: 'Второй экран не найден. Проверь кабель HDMI или нажми Win+P -> «Расширить».'
    };
  }

  // Страхуем невидимость: при запуске зеркала всегда включаем WDA_EXCLUDEFROMCAPTURE
  if (mainWindow && !mainWindow.isDestroyed()) {
    config = saveConfig({ stealthEnabled: true });
    mainWindow.setContentProtection(true);
    mainWindow.webContents.send('window:stealth-changed', true);
  }

  const isPreview = !hasExt;
  const targetExt = hasExt ? info.external[0] : null;

  const winOpts = isPreview
    ? {
        width: 820,
        height: 490,
        title: 'Ghost AI - Предпросмотр проектора (Ghost AI здесь невидим)',
        frame: true,
        autoHideMenuBar: true,
        backgroundColor: '#05070c',
        webPreferences: {
          preload: path.join(__dirname, 'mirrorPreload.js'),
          contextIsolation: true,
          nodeIntegration: false
        }
      }
    : {
        x: targetExt.bounds.x,
        y: targetExt.bounds.y,
        width: targetExt.bounds.width,
        height: targetExt.bounds.height,
        show: false,
        frame: false,
        fullscreen: false,
        enableLargerThanScreen: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        movable: false,
        resizable: false,
        backgroundColor: '#000000',
        webPreferences: {
          preload: path.join(__dirname, 'mirrorPreload.js'),
          contextIsolation: true,
          nodeIntegration: false
        }
      };

  mirrorWindow = new BrowserWindow(winOpts);
  mirrorWindow.setContentProtection(isPreview);

  if (!isPreview) {
    const fitToExternal = () => {
      if (!mirrorWindow || mirrorWindow.isDestroyed()) return;
      const cur = getDisplaysSummary();
      const ext = cur.external.find((d) => d.id === targetExt.id) || cur.external[0] || targetExt;
      mirrorWindow.setAlwaysOnTop(true, 'screen-saver');
      mirrorWindow.setBounds(ext.bounds);
    };
    mirrorWindow.once('ready-to-show', () => {
      fitToExternal();
      mirrorWindow.showInactive();
      fitToExternal();
      setTimeout(fitToExternal, 180);
      setTimeout(fitToExternal, 600);
    });
    const onMetrics = () => fitToExternal();
    screen.on('display-metrics-changed', onMetrics);
    mirrorWindow.once('closed', () => {
      screen.removeListener('display-metrics-changed', onMetrics);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setResizable(true);
      }
    });
    if (mainWindow && !mainWindow.isDestroyed()) {
      // Пока включён проектор, фиксируем границы окна, чтобы курсор не превращался в стрелки ресайза у краёв
      mainWindow.setResizable(false);
    }
  }

  mirrorWindow.loadFile(path.join(__dirname, '../renderer/mirror.html'), {
    query: {
      mode: isPreview ? 'preview' : 'projector',
      hideCursor: config && config.mirrorHideCursor ? '1' : '0'
    }
  });

  mirrorWindow.on('closed', () => {
    mirrorWindow = null;
    mirrorState = { active: false, mode: 'off', displayLabel: '' };
    broadcastMirrorState();
  });

  mirrorState = {
    active: true,
    mode: isPreview ? 'preview' : 'projector',
    displayLabel: isPreview ? 'Тест' : targetExt.label
  };
  broadcastMirrorState();
  return mirrorState;
}

function setupSessions() {
  const cleanUA = getCleanChromeUserAgent();
  const webSession = session.fromPartition('persist:ghostgpt_web');
  webSession.setUserAgent(cleanUA);

  const allowPerms = (_wc, permission, callback) => {
    const allowed = ['media', 'audioCapture', 'display-capture', 'clipboard-read', 'clipboard-sanitized-write'];
    callback(allowed.includes(permission));
  };
  session.defaultSession.setPermissionRequestHandler(allowPerms);
  webSession.setPermissionRequestHandler(allowPerms);

  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const source = await getPrimaryScreenSource();
      if (!source) {
        callback({});
        return;
      }
      let isMirror = !request.audioRequested;
      try {
        if (request.frame && typeof webContents.fromFrame === 'function') {
          const senderWc = webContents.fromFrame(request.frame);
          const senderWin = senderWc ? BrowserWindow.fromWebContents(senderWc) : null;
          if (mirrorWindow && !mirrorWindow.isDestroyed() && senderWin && senderWin.id === mirrorWindow.id) {
            isMirror = true;
          }
        }
      } catch {
        // Опираемся на request.audioRequested
      }

      if (isMirror) {
        callback({ video: source });
      } else {
        callback({ video: source, audio: 'loopback' });
      }
    } catch (err) {
      console.error('[DisplayMedia] Error:', err);
      callback({});
    }
  });
}

// Быстрая и надёжная вставка и отправка в ChatGPT Plus / Gemini Pro (~160 мс)
async function submitPromptToWebContents(wc, text, provider, autoSubmit) {
  const isOpenAI = provider === 'chatgpt';

  // Шаг 1: Находим видимый редактор, его координаты и проверяем, пустой ли он
  const editorInfo = await wc.executeJavaScript(`
    (function() {
      const isOpenAI = ${JSON.stringify(isOpenAI)};
      const selectors = isOpenAI
        ? [
            '#prompt-textarea',
            'div.ProseMirror[contenteditable="true"]',
            'div[contenteditable="true"][id*="prompt"]',
            'textarea[name="prompt-textarea"]',
            'div[contenteditable="true"][role="textbox"]',
            'div[contenteditable="true"]'
          ]
        : [
            '.ql-editor[contenteditable="true"]',
            'rich-textarea div[contenteditable="true"]',
            'div[contenteditable="true"][role="textbox"]',
            'div[contenteditable="true"]',
            'textarea'
          ];

      for (const sel of selectors) {
        const els = Array.from(document.querySelectorAll(sel));
        for (const el of els) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 40 && rect.height > 14 && rect.bottom > 0 && rect.top < window.innerHeight) {
            const cur = ((el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') ? (el.value || '') : (el.innerText || '')).trim();
            return {
              found: true,
              selector: sel,
              hasText: cur.length > 0,
              x: Math.round(rect.left + Math.min(rect.width * 0.4, 80)),
              y: Math.round(rect.top + rect.height / 2)
            };
          }
        }
      }
      return { found: false };
    })();
  `);

  if (!editorInfo || !editorInfo.found) {
    return { ok: false, reason: 'NO_EDITOR' };
  }

  // Шаг 2: Реальный клик мыши в редактор
  wc.focus();
  wc.sendInputEvent({ type: 'mouseDown', x: editorInfo.x, y: editorInfo.y, button: 'left', clickCount: 1 });
  wc.sendInputEvent({ type: 'mouseUp', x: editorInfo.x, y: editorInfo.y, button: 'left', clickCount: 1 });
  await new Promise((r) => setTimeout(r, 35));

  // Чистим старый текст только если он там реально есть
  if (editorInfo.hasText) {
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'A', modifiers: ['control'] });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'A', modifiers: ['control'] });
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Backspace' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Backspace' });
    await new Promise((r) => setTimeout(r, 30));
  }

  // Шаг 3: Быстрая нативная вставка через insertText (без порчи буфера)
  await wc.insertText(String(text));
  await new Promise((r) => setTimeout(r, 65));

  const checkInserted = async () =>
    wc.executeJavaScript(`
      (function() {
        const el = document.querySelector(${JSON.stringify(editorInfo.selector)});
        if (!el) return '';
        return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') ? (el.value || '') : (el.innerText || el.textContent || '');
      })();
    `);

  let currentVal = (await checkInserted()).trim();

  // Фолбэк через clipboard + paste только если insertText не сработал
  if (currentVal.length < 2) {
    const prevClip = clipboard.readText();
    clipboard.writeText(String(text));
    wc.focus();
    wc.paste();
    await new Promise((r) => setTimeout(r, 95));
    try { clipboard.writeText(prevClip); } catch {}
    currentVal = (await checkInserted()).trim();
  }

  if (currentVal.length < 2) {
    return { ok: false, reason: 'INSERT_FAILED' };
  }

  if (!autoSubmit) {
    return { ok: true, submitted: false };
  }

  // Шаг 4: Умное ожидание активной кнопки отправки (до 520 мс шагами по 40 мс - убирает зависшие черновики!)
  const tryClickSend = async () =>
    wc.executeJavaScript(`
      (function() {
        const isOpenAI = ${JSON.stringify(isOpenAI)};
        const btnSelectors = isOpenAI
          ? [
              'button[data-testid="send-button"]',
              'button#composer-submit-button',
              'button[aria-label*="Send"]',
              'button[aria-label*="Отправить"]'
            ]
          : [
              'button.send-button',
              'button[aria-label*="Send"]',
              'button[aria-label*="Отправить"]',
              'button[mattooltip*="Отправить"]'
            ];

        for (const sel of btnSelectors) {
          const btn = document.querySelector(sel);
          if (btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
            const rect = btn.getBoundingClientRect();
            if (rect.width > 10 && rect.height > 10) {
              btn.click();
              return { clicked: true, x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
            }
          }
        }
        return { clicked: false };
      })();
    `);

  let clickRes = { clicked: false };
  for (let i = 0; i < 13; i++) {
    clickRes = await tryClickSend();
    if (clickRes.clicked) break;
    await new Promise((r) => setTimeout(r, 40));
  }

  if (!clickRes.clicked) {
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
    wc.sendInputEvent({ type: 'char', keyCode: '\r' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
  }

  await new Promise((r) => setTimeout(r, 150));
  let afterVal = (await checkInserted()).trim();

  if (afterVal.length >= 2 && clickRes.clicked) {
    wc.sendInputEvent({ type: 'mouseDown', x: clickRes.x, y: clickRes.y, button: 'left', clickCount: 1 });
    wc.sendInputEvent({ type: 'mouseUp', x: clickRes.x, y: clickRes.y, button: 'left', clickCount: 1 });
    await new Promise((r) => setTimeout(r, 140));
    afterVal = (await checkInserted()).trim();
  }

  return {
    ok: true,
    submitted: afterVal.length < 2
  };
}

function createMainWindow() {
  const primary = screen.getPrimaryDisplay();
  const { workArea } = primary;

  const width = Math.max(460, Math.min(config.windowBounds.width || 580, workArea.width - 32));
  const height = Math.max(520, Math.min(config.windowBounds.height || 720, workArea.height - 32));
  const x = workArea.x + workArea.width - width - 20;
  const y = workArea.y + Math.max(24, Math.floor((workArea.height - height) / 2));

  mainWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    minWidth: 440,
    minHeight: 480,
    frame: false,
    transparent: false,
    backgroundColor: '#12141a',
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: true,
    resizable: true,
    icon: getIconPath() || undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      backgroundThrottling: false
    }
  });

  mainWindow.setContentProtection(config.stealthEnabled !== false);
  mainWindow.setOpacity(Math.max(0.3, Math.min(1.0, Number(config.opacity) || 0.94)));
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  if (isSmokeTest) {
    const errors = [];
    mainWindow.webContents.on('console-message', (details) => {
      if (details.level === 'error') errors.push(details.message);
    });
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        // Ждём старта whisper-server с быстрой моделью или выбранной моделью (до 18 сек)
        let checks = null;
        for (let i = 0; i < 36; i++) {
          await new Promise((r) => setTimeout(r, 500));
          checks = await mainWindow.webContents.executeJavaScript(`({
            hasAPI: typeof window.ghostAPI === 'object',
            hasAudioEngine: typeof window.GhostAudioEngine === 'function',
            hasDetector: typeof window.GhostQuestionDetector === 'function',
            title: document.title,
            stealthText: document.getElementById('stealth-text')?.textContent || '',
            modelOptions: document.getElementById('sel-whisper-model')?.options?.length || 0,
            whisperStatus: document.getElementById('stt-status')?.textContent || ''
          })`);
          if (checks.whisperStatus.toLowerCase().includes('готов') || checks.whisperStatus.includes('Ошибка')) {
            break;
          }
        }
        if (process.argv.includes('--click-hud')) {
          await mainWindow.webContents.executeJavaScript(`document.getElementById('tab-hud')?.click();`);
          await new Promise((r) => setTimeout(r, 200));
        }
        if (process.argv.includes('--click-top-bar')) {
          await mainWindow.webContents.executeJavaScript(`document.getElementById('btn-layout')?.click();`);
          await new Promise((r) => setTimeout(r, 250));
        }
        const stabArg = process.argv.find((a) => a.startsWith('--click-settings-tab='));
        if (stabArg) {
          const stabId = stabArg.slice('--click-settings-tab='.length);
          await mainWindow.webContents.executeJavaScript(`
            document.getElementById('btn-settings')?.click();
          `);
          await new Promise((r) => setTimeout(r, 250));
          await mainWindow.webContents.executeJavaScript(`
            document.querySelector('.stab-btn[data-stab="${stabId}"]')?.click();
          `);
          await new Promise((r) => setTimeout(r, 200));
        }
        const snapArg = process.argv.find((a) => a.startsWith('--snap='));
        if (process.argv.includes('--test-mirror')) {
          await toggleProjectorMirror({ forcePreview: true, autoExtend: false });
          let mCheck = null;
          for (let j = 0; j < 20; j++) {
            await new Promise((r) => setTimeout(r, 250));
            if (mirrorWindow && !mirrorWindow.isDestroyed()) {
              mCheck = await mirrorWindow.webContents.executeJavaScript(`({
                videoWidth: document.getElementById('mirror-video')?.videoWidth || 0,
                videoHeight: document.getElementById('mirror-video')?.videoHeight || 0,
                statusDisplay: getComputedStyle(document.getElementById('status')).display,
                statusText: document.getElementById('status')?.textContent || ''
              })`);
              if (mCheck.videoWidth > 0) break;
            }
          }
          checks.mirror = mCheck;
          if (snapArg && mirrorWindow && !mirrorWindow.isDestroyed()) {
            const snapPath = snapArg.slice('--snap='.length);
            const img = await mirrorWindow.webContents.capturePage();
            fs.writeFileSync(snapPath, img.toPNG());
          }
          if (mirrorWindow && !mirrorWindow.isDestroyed()) mirrorWindow.close();
        } else if (snapArg) {
          const snapPath = snapArg.slice('--snap='.length);
          const img = await mainWindow.webContents.capturePage();
          fs.writeFileSync(snapPath, img.toPNG());
        }
        console.log('SMOKE_TEST_RESULT:', JSON.stringify({ checks, errors }));
        await whisperManager.stop();
        isQuitting = true;
        const ok = errors.length === 0 && checks.hasAPI && checks.hasAudioEngine && checks.modelOptions >= 3 && checks.whisperStatus.toLowerCase().includes('готов');
        app.exit(ok ? 0 : 1);
      } catch (err) {
        console.error('SMOKE_TEST_ERROR:', err);
        await whisperManager.stop();
        isQuitting = true;
        app.exit(1);
      }
    });
  }

  mainWindow.on('resized', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const [w, h] = mainWindow.getSize();
    config = saveConfig({ windowBounds: { width: w, height: h } });
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
      updateTrayMenu();
    }
  });
}

function adjustWindowOpacity(delta) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const cur = Number(config.opacity) || 0.94;
  const next = Math.round(Math.max(0.3, Math.min(1.0, cur + delta)) * 100) / 100;
  config = saveConfig({ opacity: next });
  mainWindow.setOpacity(next);
  mainWindow.webContents.send('window:opacity-changed', next);
}

function nudgeWindow(dx, dy) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const [x, y] = mainWindow.getPosition();
  mainWindow.setPosition(x + dx, y + dy);
}

function applyWindowLayout(mode) {
  if (!mainWindow || mainWindow.isDestroyed()) return mode;
  const primary = screen.getPrimaryDisplay();
  const { workArea } = primary;

  if (mode === 'top-bar') {
    const w = Math.min(780, workArea.width - 40);
    const h = 260;
    const x = workArea.x + Math.round((workArea.width - w) / 2);
    const y = workArea.y + 10;
    mainWindow.setMinimumSize(420, 210);
    mainWindow.setBounds({ x, y, width: w, height: h }, true);
  } else {
    const w = Math.max(460, Math.min(config.windowBounds.width || 580, workArea.width - 32));
    const h = Math.max(520, Math.min(config.windowBounds.height || 720, workArea.height - 32));
    const x = workArea.x + workArea.width - w - 20;
    const y = workArea.y + Math.max(24, Math.floor((workArea.height - h) / 2));
    mainWindow.setMinimumSize(440, 480);
    mainWindow.setBounds({ x, y, width: w, height: h }, true);
  }
  return mode;
}

function registerGlobalShortcuts() {
  globalShortcut.unregisterAll();

  const preset = resolveActiveHotkeys(config);
  let recordKeyOk = false;

  const reg = (accel, fn) => {
    try {
      return globalShortcut.register(accel, fn);
    } catch (err) {
      console.warn(`[Shortcuts] Failed to register ${accel}:`, err.message);
      return false;
    }
  };

  recordKeyOk = reg(preset.record, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('hotkey:action', 'primary-listen');
    }
  });

  reg(preset.sendOrScreen, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('hotkey:action', 'send-or-screen');
    }
  });

  reg(preset.cancelOrClear, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('hotkey:action', 'cancel-or-clear');
    }
  });

  // Аварийные и оконные клавиши (не мешают работе)
  reg('CommandOrControl+Shift+S', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.webContents.send('hotkey:action', 'capture-screen');
    }
  });
  reg('CommandOrControl+Shift+H', () => toggleMainVisibility());
  reg('CommandOrControl+Shift+M', () => setClickThrough(!isClickThrough));
  reg('CommandOrControl+Shift+P', () => toggleProjectorMirror({ allowPreviewFallback: true }));

  // Движение окна с клавиатуры (без мышки!) и быстрая прозрачность
  reg('CommandOrControl+Shift+Up', () => nudgeWindow(0, -45));
  reg('CommandOrControl+Shift+Down', () => nudgeWindow(0, 45));
  reg('CommandOrControl+Shift+Left', () => nudgeWindow(-55, 0));
  reg('CommandOrControl+Shift+Right', () => nudgeWindow(55, 0));
  reg('CommandOrControl+Shift+[', () => adjustWindowOpacity(-0.1));
  reg('CommandOrControl+Shift+]', () => adjustWindowOpacity(0.1));

  return { preset, recordKeyOk };
}

function setupIPC() {
  ipcMain.handle('config:get', () => config);
  ipcMain.handle('hotkeys:presets', () => HOTKEY_PRESETS);
  ipcMain.handle('hotkeys:suspend', (_e, paused) => {
    if (paused) {
      globalShortcut.unregisterAll();
    } else {
      registerGlobalShortcuts();
    }
    return true;
  });

  ipcMain.handle('config:save', (_e, partial) => {
    const prevPreset = config.hotkeyPreset;
    config = saveConfig(partial);
    if (typeof partial.stealthEnabled === 'boolean' && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setContentProtection(partial.stealthEnabled);
    }
    if (typeof partial.opacity === 'number' && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setOpacity(Math.max(0.3, Math.min(1.0, partial.opacity)));
    }
    if (partial.hotkeyPreset !== undefined || partial.customHotkeys !== undefined) {
      const reg = registerGlobalShortcuts();
      return { ...config, _hotkeyRegistered: reg.recordKeyOk };
    }
    return config;
  });

  ipcMain.handle('window:toggle-layout', () => {
    const nextMode = config.layoutMode === 'top-bar' ? 'side' : 'top-bar';
    config = saveConfig({ layoutMode: nextMode });
    applyWindowLayout(nextMode);
    return nextMode;
  });

  ipcMain.handle('window:set-stealth', (_e, enabled) => {
    config = saveConfig({ stealthEnabled: Boolean(enabled) });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setContentProtection(config.stealthEnabled);
    }
    return config.stealthEnabled;
  });

  ipcMain.handle('window:set-opacity', (_e, value) => {
    const clamped = Math.max(0.3, Math.min(1.0, Number(value) || 0.94));
    config = saveConfig({ opacity: clamped });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setOpacity(clamped);
    }
    return clamped;
  });

  ipcMain.handle('window:set-click-through', (_e, enabled) => setClickThrough(enabled));

  ipcMain.handle('window:minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
      updateTrayMenu();
    }
  });

  ipcMain.handle('window:hide', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
      updateTrayMenu();
    }
  });

  ipcMain.handle('window:close', async () => {
    isQuitting = true;
    await whisperManager.stop();
    if (mirrorWindow && !mirrorWindow.isDestroyed()) mirrorWindow.close();
    app.quit();
  });

  // Локальный Whisper (3 модели + Groq)
  whisperManager.onStatusChange = (st) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('whisper:status', {
        ...st,
        models: whisperManager.listModels()
      });
    }
  };

  ipcMain.handle('whisper:state', () => whisperManager.getState());

  const CLOUD_STT_IDS = new Set(['groq-whisper', 'groq-whisper-v3', 'openai-whisper', 'deepgram-live']);

  ipcMain.handle('whisper:select-model', async (_e, modelId) => {
    config = saveConfig({ whisperModel: modelId });
    if (CLOUD_STT_IDS.has(modelId)) {
      await whisperManager.stop();
      return { status: 'ready', modelFile: modelId, models: whisperManager.listModels() };
    }
    await whisperManager.ensureStarted(modelId);
    return whisperManager.getState();
  });

  ipcMain.handle('whisper:download-small', async () => {
    const res = await whisperManager.downloadSmallModel((progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('whisper:download-progress', progress);
      }
    });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('whisper:status', whisperManager.getState());
    }
    return res;
  });

  const getCombinedVocabulary = () => {
    const userVocab = (config.customVocabulary || '').trim();
    const autoTerms = (projectIndex && config.contextEnabled !== false) ? projectIndex.extractKeyTerms(20) : '';
    return [userVocab, autoTerms].filter(Boolean).join(', ');
  };

  ipcMain.handle('whisper:transcribe', async (_e, wavUint8) => {
    const buf = Buffer.from(wavUint8);
    const vocab = getCombinedVocabulary();
    const stt = await whisperManager.transcribeWav(buf, {
      modelFile: config.whisperModel,
      groqApiKey: config.groqApiKey,
      openaiApiKey: config.openaiApiKey,
      customVocabulary: vocab
    });

    updateRateLimits('stt', {
      engine: stt.modelId || config.whisperModel,
      headers: stt.rateLimits || rateLimitsState.stt.headers,
      inc: true
    });

    if (!stt.text) {
      return { text: '', rawText: '', latencyMs: stt.latencyMs, modelId: stt.modelId, cleanedBy: 'none' };
    }

    const cleaned = await cleanTranscript(stt.text, {
      aiCleanup: config.aiCleanup !== false,
      groqApiKey: config.groqApiKey,
      geminiApiKey: config.geminiApiKey,
      openaiApiKey: config.openaiApiKey,
      customVocabulary: vocab
    });

    return {
      text: cleaned.text,
      rawText: stt.text,
      latencyMs: stt.latencyMs + cleaned.cleanMs,
      sttMs: stt.latencyMs,
      cleanMs: cleaned.cleanMs,
      cleanedBy: cleaned.cleanedBy,
      modelId: stt.modelId,
      fallbackUsed: stt.fallbackUsed || ''
    };
  });

  ipcMain.handle('speech:clean', async (_e, rawText) => {
    return cleanTranscript(rawText, {
      aiCleanup: config.aiCleanup !== false,
      groqApiKey: config.groqApiKey,
      geminiApiKey: config.geminiApiKey,
      openaiApiKey: config.openaiApiKey,
      customVocabulary: getCombinedVocabulary()
    });
  });

  // Надёжная вставка и отправка в ChatGPT Plus / Gemini Pro
  ipcMain.handle('webview:submit-prompt', async (_e, { webContentsId, text, provider, autoSubmit }) => {
    const wc = webContents.fromId(Number(webContentsId));
    if (!wc || wc.isDestroyed()) {
      return { ok: false, reason: 'NO_WEBVIEW' };
    }
    try {
      return await submitPromptToWebContents(wc, text, provider, autoSubmit !== false);
    } catch (err) {
      return { ok: false, reason: 'ERROR', error: err.message || String(err) };
    }
  });

  // Проектор и экраны
  ipcMain.handle('projector:displays', () => getDisplaysSummary());
  ipcMain.handle('projector:state', () => mirrorState);
  ipcMain.handle('projector:toggle-mirror', (_e, opts) => toggleProjectorMirror(opts || {}));
  ipcMain.handle('mirror:close-self', () => {
    if (mirrorWindow && !mirrorWindow.isDestroyed()) mirrorWindow.close();
  });
  ipcMain.handle('mirror:primary-source-id', async () => {
    const src = await getPrimaryScreenSource();
    return src ? src.id : null;
  });

  // Универсальный индексатор файлов и папок проекта для HUD
  ipcMain.handle('context:summary', () => projectIndex.getSummary());

  ipcMain.handle('context:pick-files', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Выберите файлы для контекста HUD (.pptx, .docx, .pdf, .txt, код)',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Документы и презентации', extensions: ['pptx', 'docx', 'pdf', 'txt', 'md'] },
        { name: 'Исходный код и текст', extensions: ['py', 'js', 'ts', 'tsx', 'cpp', 'c', 'h', 'cs', 'java', 'go', 'rs', 'sql', 'json', 'yaml', 'yml', 'html', 'css', 'tex'] },
        { name: 'Все файлы', extensions: ['*'] }
      ]
    });
    if (result.canceled || !result.filePaths.length) return { canceled: true };
    const summary = await projectIndex.indexPaths(result.filePaths);
    config = saveConfig({ contextEnabled: true });
    return { canceled: false, summary, contextEnabled: true };
  });

  ipcMain.handle('context:pick-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Выберите папку проекта для индексации в HUD',
      properties: ['openDirectory']
    });
    if (result.canceled || !result.filePaths.length) return { canceled: true };
    const summary = await projectIndex.indexPaths(result.filePaths);
    config = saveConfig({ contextEnabled: true });
    return { canceled: false, summary, contextEnabled: true };
  });

  ipcMain.handle('context:clear', () => {
    return projectIndex.clear();
  });

  // Скрытый скриншот экрана (без GhostGPT)
  ipcMain.handle('screen:capture', async () => {
    const primary = screen.getPrimaryDisplay();
    const scale = primary.scaleFactor || 1;
    const width = Math.min(1600, Math.round(primary.size.width * Math.min(scale, 1.25)));
    const height = Math.round((width * primary.size.height) / primary.size.width);

    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width, height }
    });

    const source =
      sources.find((s) => String(s.display_id) === String(primary.id)) || sources[0];
    if (!source) throw new Error('Не удалось захватить экран.');

    const jpegBuffer = source.thumbnail.toJPEG(82);
    return jpegBuffer.toString('base64');
  });

  ipcMain.handle('clipboard:copy-image', (_e, base64Jpeg) => {
    const buf = Buffer.from(base64Jpeg, 'base64');
    const img = nativeImage.createFromBuffer(buf);
    clipboard.writeImage(img);
    return true;
  });

  // Универсальный HUD (все провайдеры + GET /models + проверка подключения + лимиты)
  ipcMain.handle('hud:providers', () => HUD_PROVIDERS);
  ipcMain.handle('limits:get', () => rateLimitsState);

  ipcMain.handle('hud:fetch-models', async (_e, { providerId, overrideConfig }) => {
    const cfg = overrideConfig ? { ...config, ...overrideConfig } : config;
    return fetchAvailableModels(cfg, providerId);
  });

  ipcMain.handle('hud:test-connection', async (_e, overrideConfig) => {
    const testCfg = overrideConfig ? { ...config, ...overrideConfig } : config;
    const res = await testHudConnection(testCfg);
    updateRateLimits('hud', {
      provider: res.provider || testCfg.hudProvider,
      model: res.model,
      headers: res.rateLimits || rateLimitsState.hud.headers,
      inc: true
    });
    return res;
  });

  ipcMain.handle('ai:ask-text', async (_e, { requestId, text, history, contextQuery }) => {
    const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
    let searchQuery = '';
    if (contextQuery) {
      searchQuery = String(contextQuery).trim();
    } else {
      const t = String(text || '').trim();
      const isShortFollowup =
        t.length < 42 &&
        recentHistory.length > 0 &&
        /^(?:а\s+|и\s+|но\s+|то\s+есть|почему|зачем|как\s+это|как\s+оно|как\s+он|в\s+нём|там\b|подробнее|проще|пример)/i.test(t);
      searchQuery = isShortFollowup
        ? `${recentHistory.slice(-1).map((h) => h.question || '').join(' ')} ${t}`.trim()
        : t;
    }
    const relevantContext =
      projectIndex && config.contextEnabled !== false
        ? projectIndex.searchRelevant(searchQuery, 6500)
        : '';
    const res = await askWithText({
      text,
      config,
      history: recentHistory,
      relevantContext,
      onChunk: (accumulated) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('ai:stream', { requestId, type: 'chunk', text: accumulated });
        }
      }
    });
    // При 404 (модель недоступна на ключе) запоминаем рабочую замену; при временном лимите 429 НЕ затираем выбор пользователя навсегда!
    if ((res.autoSwitchedModel || res.autoSwitchedProvider) && res.autoSwitchReason === 'not-found') {
      const patch = {};
      if (res.autoSwitchedProvider) patch.hudProvider = res.autoSwitchedProvider;
      if (res.autoSwitchedModel) patch.hudModels = { [res.provider]: res.autoSwitchedModel };
      config = saveConfig(patch);
    }
    updateRateLimits('hud', {
      provider: res.provider,
      model: res.model,
      headers: res.rateLimits || rateLimitsState.hud.headers,
      inc: true
    });
    return res;
  });

  ipcMain.handle('ai:ask-screen', async (_e, { requestId, imageBase64, prompt, history }) => {
    const relevantContext =
      projectIndex && config.contextEnabled !== false
        ? projectIndex.searchRelevant(prompt || 'слайд схема архитектура', 4000)
        : '';
    const res = await askWithScreenshot({
      imageBase64,
      prompt,
      config,
      history: Array.isArray(history) ? history.slice(-6) : [],
      relevantContext,
      onChunk: (accumulated) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('ai:stream', { requestId, type: 'chunk', text: accumulated });
        }
      }
    });
    updateRateLimits('hud', {
      provider: res.provider,
      model: res.model,
      headers: res.rateLimits || rateLimitsState.hud.headers,
      inc: true
    });
    return res;
  });

  ipcMain.handle('shell:open-external', (_e, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      return shell.openExternal(url);
    }
    return false;
  });

  // Автообновление через GitHub Releases (nakv1/ghost-ai)
  let lastUpdateCheck = null;
  ipcMain.handle('updater:get-info', () => ({
    version: app.getVersion(),
    repo: GITHUB_REPO,
    repoUrl: REPO_URL,
    isPackaged: app.isPackaged,
    isDevMode,
    userDataDir: app.getPath('userData'),
    lastCheck: lastUpdateCheck
  }));

  ipcMain.handle('updater:check', async () => {
    const res = await checkForUpdates(app.getVersion());
    lastUpdateCheck = res;
    return res;
  });

  ipcMain.handle('updater:install', async (_e, asset) => {
    const res = await downloadAndInstallUpdate(
      asset,
      (progress) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('updater:progress', progress);
        }
      },
      async () => {
        // Гасим whisper-server ДО запуска установщика, чтобы ни один файл не был занят
        await whisperManager.stop().catch(() => {});
      }
    );
    if (res.ok) {
      setTimeout(() => {
        isQuitting = true;
        app.quit();
      }, 200);
    }
    return res;
  });
}

app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      const popup = new BrowserWindow({
        width: 520,
        height: 660,
        alwaysOnTop: true,
        autoHideMenuBar: true,
        webPreferences: {
          partition: 'persist:ghostgpt_web',
          contextIsolation: true,
          nodeIntegration: false
        }
      });
      popup.setContentProtection(config ? config.stealthEnabled !== false : true);
      popup.loadURL(url);
      return { action: 'deny' };
    });
  }
});

app.on('second-instance', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  config = loadConfig();
  projectIndex = new ProjectIndex(path.join(app.getPath('userData'), 'ghostgpt-project-index.json'));
  setupSessions();
  setupIPC();
  createMainWindow();
  createTrayIcon();
  registerGlobalShortcuts();

  // Прогреваем выбранную модель Whisper сразу в фоне, чтобы первый вопрос ответил мгновенно!
  const cloudStt = new Set(['groq-whisper', 'groq-whisper-v3', 'openai-whisper', 'deepgram-live']);
  if (!cloudStt.has(config.whisperModel)) {
    whisperManager.ensureStarted(config.whisperModel).catch((err) => {
      console.error('[Whisper startup]', err.message);
    });
  }

  const notifyDisplays = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('projector:state-changed', {
        ...mirrorState,
        displays: getDisplaysSummary()
      });
    }
  };
  screen.on('display-added', notifyDisplays);
  screen.on('display-removed', notifyDisplays);

  // Тихая очистка старых скачанных инсталляторов из Temp + фоновая проверка обновлений на GitHub
  if (!isSmokeTest) {
    setTimeout(() => {
      cleanupOldUpdateFiles();
    }, 3000);

    setTimeout(async () => {
      try {
        const info = await checkForUpdates(app.getVersion());
        if (info && info.hasUpdate && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('updater:available', info);
        }
      } catch {
        // Нет интернета - тихо пропускаем
      }
    }, 4000);
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  whisperManager.stop();
});
