(() => {
  const api = window.ghostAPI;

  // Элементы интерфейса
  const appShell = document.getElementById('app-shell');
  const btnStealth = document.getElementById('btn-stealth');
  const stealthText = document.getElementById('stealth-text');
  const tabChatgpt = document.getElementById('tab-chatgpt');
  const tabGemini = document.getElementById('tab-gemini');
  const tabHud = document.getElementById('tab-hud');
  const btnLayout = document.getElementById('btn-layout');
  const btnMirror = document.getElementById('btn-mirror');
  const btnSettings = document.getElementById('btn-settings');
  const btnMin = document.getElementById('btn-min');
  const btnClose = document.getElementById('btn-close');

  const paneChatgpt = document.getElementById('pane-chatgpt');
  const paneGemini = document.getElementById('pane-gemini');
  const paneHud = document.getElementById('pane-hud');
  const webviewChatgpt = document.getElementById('webview-chatgpt');
  const webviewGemini = document.getElementById('webview-gemini');

  const hudStatus = document.getElementById('hud-status');
  const selHudQuickModel = document.getElementById('sel-hud-quick-model');
  const hudBody = document.getElementById('hud-body');
  const hudFollowupBar = document.getElementById('hud-followup-bar');
  const hudFollowupButtons = Array.from(document.querySelectorAll('.hud-followup-btn'));
  const hudCtxBar = document.getElementById('hud-ctx-bar');
  const btnHudCtxToggle = document.getElementById('btn-hud-ctx-toggle');
  const btnHudCtxClear = document.getElementById('btn-hud-ctx-clear');
  const btnHudFolder = document.getElementById('btn-hud-folder');
  const btnHudFiles = document.getElementById('btn-hud-files');
  const btnHudNew = document.getElementById('btn-hud-new');
  const btnHistPrev = document.getElementById('btn-hist-prev');
  const btnHistNext = document.getElementById('btn-hist-next');
  const histCounter = document.getElementById('hist-counter');
  const btnCopyHud = document.getElementById('btn-copy-hud');

  const btnRecord = document.getElementById('btn-record');
  const btnRecordText = document.getElementById('btn-record-text');
  const micLevelBar = document.getElementById('mic-level-bar');
  const subtitleInput = document.getElementById('subtitle-input');
  const btnSend = document.getElementById('btn-send');

  const selAudioSrc = document.getElementById('sel-audio-src');
  const selListenMode = document.getElementById('sel-listen-mode');
  const selWhisperModel = document.getElementById('sel-whisper-model');
  const btnConcise = document.getElementById('btn-concise');
  const btnScreen = document.getElementById('btn-screen');
  const btnReloadWeb = document.getElementById('btn-reload-web');
  const sttStatus = document.getElementById('stt-status');

  // Настройки
  const settingsDrawer = document.getElementById('settings-drawer');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const selHotkeyPreset = document.getElementById('sel-hotkey-preset');
  const btnResetHotkeys = document.getElementById('btn-reset-hotkeys');
  const btnBindRecord = document.getElementById('btn-bind-record');
  const btnBindSend = document.getElementById('btn-bind-send');
  const btnBindCancel = document.getElementById('btn-bind-cancel');
  const hkBindButtons = [btnBindRecord, btnBindSend, btnBindCancel];
  const selMicDevice = document.getElementById('sel-mic-device');
  const btnRefreshMics = document.getElementById('btn-refresh-mics');
  const chkWhisperBoost = document.getElementById('chk-whisper-boost');
  const chkAiCleanup = document.getElementById('chk-ai-cleanup');
  const chkMicAgc = document.getElementById('chk-mic-agc');
  const limitsHudBox = document.getElementById('limits-hud-box');
  const limitsSttBox = document.getElementById('limits-stt-box');
  const stabButtons = Array.from(document.querySelectorAll('.stab-btn'));
  const stabPanes = Array.from(document.querySelectorAll('.stab-pane'));
  const hudSetupGuide = document.getElementById('hud-setup-guide');
  const btnDownloadSmall = document.getElementById('btn-download-small');
  const smallDownloadStatus = document.getElementById('small-download-status');
  const smallDownloadTrack = document.getElementById('small-download-track');
  const smallDownloadBar = document.getElementById('small-download-bar');
  const settingsUpdateDot = document.getElementById('settings-update-dot');
  const tabUpdateDot = document.getElementById('tab-update-dot');
  const appVersionLabel = document.getElementById('app-version-label');
  const updateBadge = document.getElementById('update-badge');
  const updateStatusBox = document.getElementById('update-status-box');
  const updateNotesBox = document.getElementById('update-notes-box');
  const updateProgressTrack = document.getElementById('update-progress-track');
  const updateProgressBar = document.getElementById('update-progress-bar');
  const btnCheckUpdates = document.getElementById('btn-check-updates');
  const btnInstallUpdate = document.getElementById('btn-install-update');
  const btnOpenRelease = document.getElementById('btn-open-release');
  const inpCustomVocab = document.getElementById('inp-custom-vocab');
  const hkRecordLabel = document.getElementById('hk-record-label');
  const hkSendLabel = document.getElementById('hk-send-label');
  const hkCancelLabel = document.getElementById('hk-cancel-label');
  const inpGroqKey = document.getElementById('inp-groq-key');
  const inpDeepgramKey = document.getElementById('inp-deepgram-key');
  const inpNoiseGate = document.getElementById('inp-noise-gate');
  const noiseGateVal = document.getElementById('noise-gate-val');
  const settingsMeterFill = document.getElementById('settings-meter-fill');
  const settingsGateLine = document.getElementById('settings-gate-line');
  const inpVadSilence = document.getElementById('inp-vad-silence');
  const vadSilenceVal = document.getElementById('vad-silence-val');
  const displaysInfo = document.getElementById('displays-info');
  const btnMirrorReal = document.getElementById('btn-mirror-real');
  const btnMirrorPreview = document.getElementById('btn-mirror-preview');
  const chkMirrorHideCursor = document.getElementById('chk-mirror-hide-cursor');
  const inpOpacity = document.getElementById('inp-opacity');
  const opacityVal = document.getElementById('opacity-val');

  // Универсальный блок HUD в настройках
  const selHudProvider = document.getElementById('sel-hud-provider');
  const selHudModel = document.getElementById('sel-hud-model');
  const inpHudModel = document.getElementById('inp-hud-model');
  const btnFetchModels = document.getElementById('btn-fetch-models');
  const hudModelGuideBody = document.getElementById('hud-model-guide-body');
  const fieldHudKey = document.getElementById('field-hud-key');
  const lblHudKey = document.getElementById('lbl-hud-key');
  const btnHudKeyLink = document.getElementById('btn-hud-key-link');
  const inpHudKey = document.getElementById('inp-hud-key');
  const fieldHudUrl = document.getElementById('field-hud-url');
  const inpHudUrl = document.getElementById('inp-hud-url');
  const btnTestHud = document.getElementById('btn-test-hud');
  const hudTestResult = document.getElementById('hud-test-result');
  const chkHudAutoFailover = document.getElementById('chk-hud-auto-failover');

  const settingsContextInfo = document.getElementById('settings-context-info');
  const btnSettingsLoadFolder = document.getElementById('btn-settings-load-folder');
  const btnSettingsLoadFiles = document.getElementById('btn-settings-load-files');
  const btnSettingsClearCtx = document.getElementById('btn-settings-clear-ctx');
  const inpSystemPrompt = document.getElementById('inp-system-prompt');
  const toastEl = document.getElementById('toast');
  const appTooltip = document.getElementById('app-tooltip');

  // Состояние
  let config = null;
  let hotkeyPresets = {};
  let hudProviders = {};
  let contextSummary = { label: '', fileCount: 0, slideCount: 0, chunkCount: 0, totalChars: 0 };
  let draftHudKeys = {};
  let draftHudModels = {};
  let draftCustomHotkeys = { record: 'F8', sendOrScreen: 'F9', cancelOrClear: 'F10' };
  let activeBindSlot = null;
  let activeDraftProvider = 'groq';
  let cachedProviderModels = {};
  let pendingUpdateInfo = null;
  let smallDownloading = false;

  let chatgptLoaded = false;
  let geminiLoaded = false;
  let toastTimer = null;
  let tooltipTimer = null;
  const webviewCursorCssKey = { chatgpt: null, gemini: null };
  let activeRequestId = 0;
  let hudBusy = false;
  let sttBusy = false;
  const sttQueue = [];
  let autoStitchBuffer = '';
  let autoStitchTimer = null;
  let autoStitchLatencyMs = 0;
  let autoStitchPeak = 1;
  const hudHistory = [];
  let hudHistIdx = -1;

  const detector = new window.GhostQuestionDetector();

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

  function getActivePreset() {
    const id = (config && config.hotkeyPreset) || 'f-keys';
    if (id === 'custom' && config && config.customHotkeys) {
      const rec = config.customHotkeys.record || 'F8';
      const send = config.customHotkeys.sendOrScreen || 'F9';
      const cancel = config.customHotkeys.cancelOrClear || 'F10';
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
    return hotkeyPresets[id] || { recordLabel: 'F8', sendLabel: 'F9', cancelLabel: 'F10' };
  }

  function setHotkeyCaptureSlot(slot) {
    const prev = activeBindSlot;
    activeBindSlot = slot || null;
    if (Boolean(prev) !== Boolean(activeBindSlot)) {
      api.suspendHotkeys(Boolean(activeBindSlot)).catch(() => {});
    }
    syncHotkeyBindButtons();
  }

  function syncHotkeyBindButtons() {
    btnBindRecord.textContent = activeBindSlot === 'record' ? 'Нажми...' : formatHotkeyLabel(draftCustomHotkeys.record);
    btnBindSend.textContent = activeBindSlot === 'sendOrScreen' ? 'Нажми...' : formatHotkeyLabel(draftCustomHotkeys.sendOrScreen);
    btnBindCancel.textContent = activeBindSlot === 'cancelOrClear' ? 'Нажми...' : formatHotkeyLabel(draftCustomHotkeys.cancelOrClear);
    hkBindButtons.forEach((b) => b.classList.toggle('capturing', b.dataset.bind === activeBindSlot));
  }

  function keyEventToElectronAccelerator(e) {
    const code = e.code || '';
    if (['ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(code)) {
      return null;
    }

    const mods = [];
    if (e.ctrlKey) mods.push('CommandOrControl');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');

    let key = '';
    const numMap = {
      NumpadMultiply: 'nummult',
      NumpadAdd: 'numadd',
      NumpadSubtract: 'numsub',
      NumpadDivide: 'numdiv',
      NumpadDecimal: 'numdec'
    };

    if (/^F([1-9]|1[0-2])$/.test(code)) {
      key = code;
    } else if (numMap[code]) {
      key = numMap[code];
    } else if (/^Numpad([0-9])$/.test(code)) {
      key = 'num' + code.slice(6);
    } else if (['Insert', 'Pause', 'ScrollLock', 'Home', 'End', 'PageUp', 'PageDown'].includes(code)) {
      key = code;
    } else if (code === 'Space') {
      if (!mods.length) return 'INVALID_BARE';
      key = 'Space';
    } else if (/^Key([A-Z])$/.test(code)) {
      if (!mods.length) return 'INVALID_BARE';
      key = code.slice(3);
    } else if (/^Digit([0-9])$/.test(code)) {
      if (!mods.length) return 'INVALID_BARE';
      key = code.slice(5);
    } else {
      return 'INVALID_BARE';
    }

    return [...mods, key].join('+');
  }

  function getClientModelInfo(providerId, modelId) {
    const meta = hudProviders[providerId] || hudProviders.groq || {};
    const id = String(modelId || '').trim();
    const exact = meta.modelInfo && meta.modelInfo[id];
    if (exact) return exact;

    const lower = id.toLowerCase();
    const limitHint = meta.defaultLimitHint || 'По тарифу провайдера';
    if (/allam/.test(lower)) {
      return { short: 'Арабский / англ.', role: 'Арабский / англ.', speed: '~0.4с', limitHint, desc: 'Спец. модель (слабая на русском)' };
    }
    if (/vision|scout|maverick|pixtral/.test(lower)) {
      return { short: 'Скрины F9', role: 'Скрины F9', speed: '~0.8с', limitHint, desc: 'Поддерживает изображения' };
    }
    if (/instant|mini|flash-lite|nano|(?:^|[-_:.])(?:3b|7b|8b|9b)\b/.test(lower)) {
      return { short: 'Для тестов (~0.4с)', role: 'Тесты / быстро', speed: '~0.4с', limitHint, desc: 'Быстрый ответ' };
    }
    if (/(?:^|[-_:.])(?:27b|32b)\b/.test(lower)) {
      return { short: 'Русский и код (~0.6с)', role: 'Выступление / код', speed: '~0.6с', limitHint, desc: 'Сильная и быстрая модель' };
    }
    if (/(?:^|[-_:.])(?:70b|120b)\b|\bpro\b|large|sonnet|4o\b|reasoner/.test(lower)) {
      return { short: 'Умная (~0.9с)', role: 'Выступление', speed: '~0.9с', limitHint, desc: 'Высокое качество' };
    }
    return { short: '', role: 'Универсал', speed: '~0.7с', limitHint, desc: '' };
  }

  function formatClientModelLabel(providerId, modelId) {
    const id = String(modelId || '').trim();
    if (!id) return '';
    const cleanName = id.replace(/^[^/]+\//, '');
    const info = getClientModelInfo(providerId, id);
    return info.short ? `${cleanName} - ${info.short}` : cleanName;
  }

  function populateQuickHudModelSelect(liveList = null) {
    if (!selHudQuickModel || !config) return;
    const pid = config.hudProvider || 'groq';
    const meta = hudProviders[pid] || { models: [], defaultModel: '' };
    const current = (config.hudModels && config.hudModels[pid]) || meta.defaultModel || '';
    if (Array.isArray(liveList) && liveList.length) {
      cachedProviderModels[pid] = liveList;
    }
    const { available, hasLive } = getProviderModelsSplit(pid, hasLiveCheck(pid) ? '' : current);
    const merged = hasLive ? available : Array.from(new Set([current, ...available].filter(Boolean)));
    selHudQuickModel.innerHTML = '';
    for (const m of merged) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = formatClientModelLabel(pid, m);
      selHudQuickModel.appendChild(opt);
    }
    const activeVal = merged.includes(current) ? current : (merged[0] || '');
    if (activeVal) {
      selHudQuickModel.value = activeVal;
      selHudQuickModel.dataset.tip = `Модель HUD: ${formatClientModelLabel(pid, activeVal)}`;
    }
  }

  function showToast(msg, ms = 2500) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderMarkdown(md) {
    const safe = escapeHtml(md);
    const lines = safe.split(/\r?\n/);
    let html = '';
    let inList = false;

    const inline = (t) =>
      t
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {
        if (inList) { html += '</ul>'; inList = false; }
        continue;
      }
      const m = line.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
      if (m) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${inline(m[1])}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<p>${inline(line)}</p>`;
      }
    }
    if (inList) html += '</ul>';
    return html || '<p style="color:var(--text-muted)">Пустой ответ.</p>';
  }

  function hasActiveHudKey() {
    const pid = config.hudProvider || 'groq';
    const meta = hudProviders[pid];
    if (meta && meta.noKeyRequired) return true;
    const keys = config.hudApiKeys || {};
    if (pid === 'groq') return Boolean((keys.groq || config.groqApiKey || '').trim());
    if (pid === 'gemini') return Boolean((keys.gemini || config.geminiApiKey || '').trim());
    if (pid === 'openai') return Boolean((keys.openai || config.openaiApiKey || '').trim());
    return Boolean((keys[pid] || '').trim());
  }

  function renderHudEmpty() {
    const pid = config.hudProvider || 'groq';
    const meta = hudProviders[pid] || { label: pid };
    const p = getActivePreset();
    const ready = hasActiveHudKey();
    const ctxActive = config.contextEnabled !== false;
    const ctxLine = contextSummary.fileCount
      ? (ctxActive
        ? `<div>Материалы активны: <strong>${escapeHtml(contextSummary.label)}</strong> (${contextSummary.fileCount} файл., ${contextSummary.chunkCount} фрагм.) - кликни по плашке выше, чтобы выключить или убрать.</div>`
        : `<div>Материалы на паузе: <strong>${escapeHtml(contextSummary.label)}</strong> - HUD отвечает без привязки к ним (кликни выше, чтобы включить обратно).</div>`)
      : '<div>При желании загрузи <strong>+ Папку</strong> или <strong>+ Файлы</strong> (.pptx, .docx, .pdf, код) сверху - HUD сам найдёт нужные куски под каждый вопрос.</div>';

    hudStatus.className = 'hud-status-text';
    hudStatus.textContent = `HUD - ${meta.id ? meta.id.toUpperCase() : pid}`;
    if (hudFollowupBar) hudFollowupBar.classList.remove('visible');

    if (ready) {
      hudBody.innerHTML = `
        <div class="empty-hud">
          <div><strong>HUD готов к работе</strong> (${escapeHtml(meta.label)})</div>
          <div><strong>${escapeHtml(p.recordLabel)}</strong> - запись вопроса · <strong>${escapeHtml(p.sendLabel)}</strong> - отправить / скрин · <strong>${escapeHtml(p.cancelLabel)}</strong> - отмена / очистить.</div>
          ${ctxLine}
        </div>`;
    } else {
      hudBody.innerHTML = `
        <div class="empty-hud">
          <div><strong>Режим HUD</strong> - сверхбыстрые ответы (~0.4 - 1.5с) без веб-интерфейса.</div>
          <div>Сейчас выбран: <strong>${escapeHtml(meta.label)}</strong>, но API-ключ ещё не вставлен.</div>
          <div style="margin:2px 0;">
            <button type="button" id="btn-empty-setup-api" class="btn-primary">Настроить бесплатный API за 1 минуту</button>
          </div>
          ${ctxLine}
        </div>`;
      const setupBtn = document.getElementById('btn-empty-setup-api');
      if (setupBtn) {
        setupBtn.addEventListener('click', () => {
          openSettings('hud');
        });
      }
    }
  }

  function updateHudHistoryUI() {
    histCounter.textContent = hudHistory.length ? `${hudHistIdx + 1}/${hudHistory.length}` : '0/0';
    btnHistPrev.disabled = hudHistIdx <= 0;
    btnHistNext.disabled = hudHistIdx >= hudHistory.length - 1;
  }

  function showHudHistoryItem(idx) {
    if (idx < 0 || idx >= hudHistory.length) return;
    hudHistIdx = idx;
    const item = hudHistory[hudHistIdx];
    hudStatus.className = 'hud-status-text';
    const secStr = item.latencyMs ? `${(item.latencyMs / 1000).toFixed(1)}с` : '';
    const provStr = item.provider ? ` · ${item.provider}` : '';
    hudStatus.textContent = `Ответ ${secStr}${provStr}`.trim();
    hudBody.innerHTML = `<p style="color:var(--text-muted); font-size:12px; margin-bottom:10px;">Вопрос: ${escapeHtml(item.question)}</p>${renderMarkdown(item.answer)}`;
    if (hudFollowupBar) hudFollowupBar.classList.toggle('visible', hudHistory.length > 0 && !hudBusy);
    updateHudHistoryUI();
  }

  function applyOpacity(val) {
    const c = Math.max(0.3, Math.min(1.0, Number(val) || 0.94));
    inpOpacity.value = Math.round(c * 100);
    opacityVal.textContent = `${Math.round(c * 100)}%`;
  }

  function hideTooltip() {
    clearTimeout(tooltipTimer);
    tooltipTimer = null;
    if (appTooltip) appTooltip.classList.remove('show');
  }

  function showTooltipFor(el) {
    if (!appTooltip || !el) return;
    const text = el.dataset.tip;
    if (!text) return;
    appTooltip.textContent = text;
    appTooltip.classList.add('show');

    const shellRect = appShell.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const tipRect = appTooltip.getBoundingClientRect();

    let left = elRect.left - shellRect.left + (elRect.width - tipRect.width) / 2;
    left = Math.max(8, Math.min(shellRect.width - tipRect.width - 8, left));

    let top = elRect.bottom - shellRect.top + 6;
    if (top + tipRect.height > shellRect.height - 8) {
      top = Math.max(8, elRect.top - shellRect.top - tipRect.height - 6);
    }
    appTooltip.style.left = `${Math.round(left)}px`;
    appTooltip.style.top = `${Math.round(top)}px`;
  }

  async function applyWebviewCursorStealth(wv, name, enabled) {
    if (!wv) return;
    try {
      if (webviewCursorCssKey[name]) {
        await wv.removeInsertedCSS(webviewCursorCssKey[name]).catch(() => {});
        webviewCursorCssKey[name] = null;
      }
      if (enabled) {
        webviewCursorCssKey[name] = await wv.insertCSS('* { cursor: default !important; }');
      }
    } catch {
      // WebView ещё не загружен
    }
  }

  function syncStealthUI() {
    const on = config.stealthEnabled !== false;
    btnStealth.classList.toggle('off', !on);
    stealthText.textContent = on ? 'Скрыто' : 'Видно!';
    appShell.classList.toggle('stealth-cursor', on);
    applyWebviewCursorStealth(webviewChatgpt, 'chatgpt', on);
    applyWebviewCursorStealth(webviewGemini, 'gemini', on);
  }

  function syncLayoutUI() {
    const isTop = config.layoutMode === 'top-bar';
    appShell.classList.toggle('top-bar-mode', isTop);
    btnLayout.classList.toggle('mirror-on', isTop);
    btnLayout.dataset.tip = isTop
      ? 'Вернуть обычное окно'
      : 'Переключить в компактную верхнюю полоску под камерой';
  }

  function switchSettingsTab(tabId) {
    stabButtons.forEach((b) => b.classList.toggle('active', b.dataset.stab === tabId));
    stabPanes.forEach((p) => p.classList.toggle('active', p.id === `stab-${tabId}`));
  }

  function buildLimitBarHtml(label, remRaw, limRaw, unit = '', resetStr = '') {
    const rem = Number(remRaw);
    const lim = Number(limRaw);
    if (!Number.isFinite(rem) || !Number.isFinite(lim) || lim <= 0) return '';
    const pct = Math.max(0, Math.min(100, Math.round((rem / lim) * 100)));
    const barCls = pct <= 15 ? 'low' : pct <= 40 ? 'warn' : '';
    const resetNote = resetStr ? ` · сброс через ${escapeHtml(resetStr)}` : '';
    return `
      <div class="limit-row">
        <div class="limit-row-head">
          <span>Осталось ${escapeHtml(label)}${resetNote}</span>
          <strong>${rem.toLocaleString('ru-RU')} из ${lim.toLocaleString('ru-RU')}${unit ? ' ' + escapeHtml(unit) : ''} (${pct}%)</strong>
        </div>
        <div class="limit-track">
          <div class="limit-bar ${barCls}" style="width:${pct}%"></div>
        </div>
      </div>`;
  }

  function renderRateLimits(data) {
    if (!data) return;

    const hud = data.hud || {};
    const h = hud.headers || null;
    if (h) {
      const bars = [
        buildLimitBarHtml('запросов', h.remainingRequests, h.limitRequests, '', h.resetRequests),
        buildLimitBarHtml('токенов', h.remainingTokens, h.limitTokens, '', h.resetTokens)
      ].filter(Boolean);
      const remReq = Number(h.remainingRequests);
      const limReq = Number(h.limitRequests);
      const lowWarn = Number.isFinite(remReq) && Number.isFinite(limReq) && limReq > 0 && (remReq / limReq) <= 0.15
        ? '<div class="limit-tip">Лимит этой модели почти закончился - при 0 Ghost AI сам переключит её на запасную, либо выбери другую модель прямо в шапке HUD.</div>'
        : '';
      const head = `<div style="margin-bottom:6px;">Провайдер: <strong>${escapeHtml(hud.provider || config?.hudProvider || 'HUD')}</strong>${hud.model ? ` · <code>${escapeHtml(hud.model)}</code>` : ''} · сделано за сессию: <strong>${hud.sessionRequests || 0}</strong></div>`;
      limitsHudBox.innerHTML = head + (bars.length ? bars.join('') : '<div>Заголовки лимитов получены, ограничений не достигнуто.</div>') + lowWarn;
    } else if (hud.sessionRequests > 0) {
      limitsHudBox.innerHTML = `<div>Провайдер: <strong>${escapeHtml(hud.provider || config?.hudProvider || 'HUD')}</strong>${hud.model ? ` · <code>${escapeHtml(hud.model)}</code>` : ''}</div><div>Запросов за эту сессию: <strong>${hud.sessionRequests}</strong>. Этот провайдер не присылает остаток в ответах API - полную статистику смотри в кабинете ниже.</div>`;
    }

    const stt = data.stt || {};
    const sh = stt.headers || null;
    const isLocalStt = stt.engine && !['groq-whisper', 'groq-whisper-v3', 'openai-whisper', 'deepgram-live'].includes(stt.engine);
    if (isLocalStt) {
      limitsSttBox.innerHTML = `<div>Активен локальный движок <strong>${escapeHtml(stt.engine)}</strong> - работает на твоём ПК, <strong>без лимитов</strong> (за сессию: ${stt.sessionRequests || 0}).</div>`;
    } else if (sh) {
      const bars = [
        buildLimitBarHtml('запросов аудио', sh.remainingRequests, sh.limitRequests, '', sh.resetRequests),
        buildLimitBarHtml('секунд аудио', sh.remainingAudioSec, sh.limitAudioSec, 'сек')
      ].filter(Boolean);
      const head = `<div style="margin-bottom:6px;">Движок: <strong>${escapeHtml(stt.engine || config?.whisperModel || 'STT')}</strong> · сделано за сессию: <strong>${stt.sessionRequests || 0}</strong></div>`;
      limitsSttBox.innerHTML = head + (bars.length ? bars.join('') : '<div>Лимиты активны, ограничений не достигнуто.</div>');
    } else if (stt.sessionRequests > 0) {
      limitsSttBox.innerHTML = `<div>Движок: <strong>${escapeHtml(stt.engine || config?.whisperModel || 'STT')}</strong> · распознаваний за сессию: <strong>${stt.sessionRequests}</strong>.</div>`;
    }
  }

  function syncContextUI() {
    const enabled = !config || config.contextEnabled !== false;
    if (contextSummary && contextSummary.fileCount > 0) {
      const shortLabel = contextSummary.slideCount
        ? `${contextSummary.label} (${contextSummary.slideCount} сл.)`
        : `${contextSummary.label} (${contextSummary.fileCount} ф.)`;
      btnHudFolder.classList.toggle('toggle-on', enabled);
      btnHudFolder.dataset.tip = `Загружено: ${shortLabel} · ${contextSummary.chunkCount} фрагментов`;
      hudCtxBar.classList.add('visible');
      btnHudCtxToggle.classList.toggle('paused', !enabled);
      btnHudCtxToggle.textContent = enabled
        ? `Материалы: ${shortLabel} - вкл`
        : `Материалы: ${shortLabel} - выкл (клик - вкл)`;
      settingsContextInfo.textContent = `Загружено: ${contextSummary.label} - ${contextSummary.fileCount} файл., ${contextSummary.chunkCount} фрагм. (${Math.round(contextSummary.totalChars / 1024)} КБ, ${enabled ? 'активно' : 'на паузе'}).`;
    } else {
      btnHudFolder.classList.remove('toggle-on');
      btnHudFolder.dataset.tip = 'Загрузить папку любого проекта (код, презентации, PDF, Word)';
      hudCtxBar.classList.remove('visible');
      settingsContextInfo.textContent = 'Материалы не загружены.';
    }
    if (config && config.activeTab === 'hud' && !hudHistory.length) {
      renderHudEmpty();
    }
  }

  function syncMirrorUI(state) {
    if (state && state.active) {
      btnMirror.classList.add('mirror-on');
      btnMirror.textContent = state.mode === 'preview' ? 'Зеркало: тест' : 'Проектор: ON';
    } else {
      btnMirror.classList.remove('mirror-on');
      btnMirror.textContent = 'Проектор';
    }
  }

  function syncNoiseGateUI() {
    const val = Math.round((config.noiseGateRms || 0.015) * 1000);
    inpNoiseGate.value = val;
    noiseGateVal.textContent = `${(val / 10).toFixed(1)}%`;
    settingsGateLine.style.left = `${Math.min(98, Math.round((val / 1000) * 650))}%`;
  }

  function syncRecordButtonIdle() {
    const p = getActivePreset();
    hkRecordLabel.textContent = p.recordLabel;
    hkSendLabel.textContent = p.sendLabel;
    hkCancelLabel.textContent = p.cancelLabel;

    btnRecord.classList.remove('listening', 'recording');
    if ((config.listenMode || 'hotkey') === 'auto') {
      btnRecordText.textContent = `Авто (${p.recordLabel})`;
      subtitleInput.placeholder = `${p.recordLabel} авто · ${p.sendLabel} отправить/скрин · ${p.cancelLabel} очистить`;
    } else {
      btnRecordText.textContent = `Запись (${p.recordLabel})`;
      subtitleInput.placeholder = `${p.recordLabel} запись · ${p.sendLabel} отправить/скрин · ${p.cancelLabel} отмена`;
    }
  }

  function populateWhisperModels(state) {
    const models = state?.models || [];
    selWhisperModel.innerHTML = '';

    for (const m of models) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      selWhisperModel.appendChild(opt);
    }

    const groqOpt = document.createElement('option');
    groqOpt.value = 'groq-whisper';
    groqOpt.textContent = 'Groq Cloud (0.3с)';
    selWhisperModel.appendChild(groqOpt);

    const groqV3Opt = document.createElement('option');
    groqV3Opt.value = 'groq-whisper-v3';
    groqV3Opt.textContent = 'Groq v3 Full (в шуме)';
    selWhisperModel.appendChild(groqV3Opt);

    const dgOpt = document.createElement('option');
    dgOpt.value = 'deepgram-live';
    dgOpt.textContent = 'Deepgram Live (поток)';
    selWhisperModel.appendChild(dgOpt);

    const oaiOpt = document.createElement('option');
    oaiOpt.value = 'openai-whisper';
    oaiOpt.textContent = 'OpenAI STT';
    selWhisperModel.appendChild(oaiOpt);

    const activeId = config.whisperModel || state?.modelFile || (models[0]?.id || 'groq-whisper');
    if (Array.from(selWhisperModel.options).some((o) => o.value === activeId)) {
      selWhisperModel.value = activeId;
    }

    updateWhisperStatusBadge(state);
    syncSmallModelButton(models);
  }

  function syncSmallModelButton(models) {
    if (!btnDownloadSmall) return;
    const hasSmall = Array.isArray(models) && models.some((m) => m.id === 'ggml-small-q5_1.bin');
    if (hasSmall) {
      btnDownloadSmall.textContent = 'Whisper Small установлена';
      btnDownloadSmall.disabled = true;
      if (!smallDownloading) smallDownloadStatus.textContent = 'Готова к работе без интернета';
    } else if (!smallDownloading) {
      btnDownloadSmall.textContent = 'Докачать Whisper Small (181 МБ)';
      btnDownloadSmall.disabled = false;
      smallDownloadStatus.textContent = '';
    }
  }

  function updateWhisperStatusBadge(state) {
    sttStatus.classList.remove('warn-clickable');
    sttStatus.dataset.tip = '';
    const wm = config ? config.whisperModel : '';
    if (wm === 'groq-whisper' || wm === 'groq-whisper-v3') {
      if (!(config.groqApiKey || config.hudApiKeys?.groq || '').trim()) {
        sttStatus.textContent = 'Нет ключа Groq';
        sttStatus.classList.add('warn-clickable');
        sttStatus.dataset.tip = 'Нажми, чтобы вставить бесплатный Groq API Key';
        return;
      }
      sttStatus.textContent = 'Groq готов';
      return;
    }
    if (wm === 'deepgram-live') {
      if (!(config.deepgramApiKey || '').trim()) {
        sttStatus.textContent = 'Нет ключа Deepgram';
        sttStatus.classList.add('warn-clickable');
        sttStatus.dataset.tip = 'Нажми, чтобы вставить Deepgram API Key';
        return;
      }
      sttStatus.textContent = 'Deepgram готов';
      return;
    }
    if (wm === 'openai-whisper') {
      if (!(config.openaiApiKey || config.hudApiKeys?.openai || '').trim()) {
        sttStatus.textContent = 'Нет ключа OpenAI';
        sttStatus.classList.add('warn-clickable');
        sttStatus.dataset.tip = 'Нажми, чтобы вставить OpenAI API Key';
        return;
      }
      sttStatus.textContent = 'OpenAI готов';
      return;
    }
    if (!state) return;
    if (state.status === 'starting') sttStatus.textContent = 'Загрузка...';
    else if (state.status === 'ready') sttStatus.textContent = 'Готов';
    else if (state.status === 'error') {
      sttStatus.textContent = 'Ошибка';
      if (state.error) showToast(state.error, 3800);
    } else sttStatus.textContent = 'Пауза';
  }

  function hasLiveCheck(providerId) {
    return Array.isArray(cachedProviderModels[providerId]) && cachedProviderModels[providerId].length > 0;
  }

  function getProviderModelsSplit(providerId, extraModel = '') {
    const meta = hudProviders[providerId] || hudProviders.groq || {};
    const live = Array.isArray(cachedProviderModels[providerId]) ? cachedProviderModels[providerId] : [];
    const preset = Array.isArray(meta.models) ? meta.models : [];
    if (live.length > 0) {
      const liveSet = new Set(live);
      const unavailable = preset.filter((m) => !liveSet.has(m));
      return { available: Array.from(liveSet), unavailable, hasLive: true };
    }
    const available = Array.from(new Set([...(extraModel ? [extraModel] : []), ...preset].filter(Boolean)));
    return { available, unavailable: [], hasLive: false };
  }

  function providerHasConfiguredKey(pid, keysOverride = null) {
    const meta = hudProviders[pid];
    if (!meta) return false;
    if (meta.noKeyRequired) return true;
    const keys = keysOverride || (config && config.hudApiKeys) || {};
    if (pid === 'groq') return Boolean((keys.groq || (config && config.groqApiKey) || '').trim());
    if (pid === 'gemini') return Boolean((keys.gemini || (config && config.geminiApiKey) || '').trim());
    if (pid === 'openai') return Boolean((keys.openai || (config && config.openaiApiKey) || '').trim());
    return Boolean((keys[pid] || '').trim());
  }

  function populateHotkeyPresetsSelect() {
    selHotkeyPreset.innerHTML = '';
    for (const p of Object.values(hotkeyPresets)) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      selHotkeyPreset.appendChild(opt);
    }
    const customOpt = document.createElement('option');
    customOpt.value = 'custom';
    customOpt.textContent = 'Свои клавиши (выбраны вручную ниже)';
    selHotkeyPreset.appendChild(customOpt);
  }

  function populateHudProvidersSelect(keysOverride = null) {
    const prevVal = selHudProvider.value;
    selHudProvider.innerHTML = '';
    for (const meta of Object.values(hudProviders)) {
      const opt = document.createElement('option');
      opt.value = meta.id;
      const connected = providerHasConfiguredKey(meta.id, keysOverride);
      opt.textContent = connected ? `✓ ${meta.label}` : meta.label;
      selHudProvider.appendChild(opt);
    }
    if (prevVal && Array.from(selHudProvider.options).some((o) => o.value === prevVal)) {
      selHudProvider.value = prevVal;
    }
  }

  function populateSettingsHudModelSelect(providerId, selectedModel) {
    if (!selHudModel) return;
    const chosen = String(selectedModel || '').trim();
    const { available, unavailable, hasLive } = getProviderModelsSplit(providerId, chosen);

    selHudModel.innerHTML = '';

    if (hasLive && unavailable.length > 0) {
      const grpOk = document.createElement('optgroup');
      grpOk.label = `Доступно на этом ключе (${available.length})`;
      for (const m of available) {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = formatClientModelLabel(providerId, m);
        grpOk.appendChild(opt);
      }
      selHudModel.appendChild(grpOk);

      const grpOff = document.createElement('optgroup');
      grpOff.label = 'Недоступно на этом ключе (отключено провайдером)';
      for (const m of unavailable) {
        const opt = document.createElement('option');
        opt.value = m;
        opt.disabled = true;
        opt.textContent = `${m.replace(/^[^/]+\//, '')} - Недоступно на тарифе`;
        grpOff.appendChild(opt);
      }
      selHudModel.appendChild(grpOff);
    } else {
      for (const m of available) {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = formatClientModelLabel(providerId, m);
        selHudModel.appendChild(opt);
      }
    }

    const manualOpt = document.createElement('option');
    manualOpt.value = '__custom__';
    manualOpt.textContent = 'Вписать свою модель вручную...';
    selHudModel.appendChild(manualOpt);

    if (providerId === 'custom' && !available.length) {
      selHudModel.value = '__custom__';
      inpHudModel.style.display = 'block';
    } else if (chosen && available.includes(chosen)) {
      selHudModel.value = chosen;
      inpHudModel.style.display = 'none';
    } else if (available.length) {
      selHudModel.value = available[0];
      inpHudModel.value = available[0];
      draftHudModels[providerId] = available[0];
      inpHudModel.style.display = 'none';
    } else {
      selHudModel.value = '__custom__';
      inpHudModel.style.display = 'block';
    }
  }

  function renderHudModelGuide(providerId) {
    if (!hudModelGuideBody) return;
    const meta = hudProviders[providerId] || hudProviders.groq;
    if (!meta) return;

    const current = (inpHudModel.value || '').trim();
    const { available, unavailable, hasLive } = getProviderModelsSplit(providerId, current);

    if (!available.length && !unavailable.length) {
      hudModelGuideBody.innerHTML = `
        <div class="model-guide-note">
          Впиши название модели своего сервера или нажми «↻ Загрузить модели» выше.
        </div>
      `;
      return;
    }

    const buildRow = (m, isAvailable) => {
      const info = getClientModelInfo(providerId, m);
      const cleanName = m.replace(/^[^/]+\//, '');
      const isSelected = isAvailable && m === current;
      if (!isAvailable) {
        return `
          <tr class="model-guide-row unavailable">
            <td>
              <span class="mg-name">${escapeHtml(cleanName)}</span>
              <span class="mg-desc">Отключена провайдером на этом тарифе или убрана из API</span>
            </td>
            <td><span class="mg-role unavail">Недоступно</span></td>
            <td class="mg-speed">-</td>
            <td class="mg-limit">Нет доступа на ключе</td>
          </tr>
        `;
      }
      return `
        <tr class="model-guide-row${isSelected ? ' selected' : ''}" data-model="${escapeHtml(m)}">
          <td>
            <span class="mg-name">${escapeHtml(cleanName)}</span>
            ${info.desc ? `<span class="mg-desc">${escapeHtml(info.desc)}</span>` : ''}
          </td>
          <td><span class="mg-role">${escapeHtml(info.role)}</span></td>
          <td class="mg-speed">${escapeHtml(info.speed)}</td>
          <td class="mg-limit">${escapeHtml(info.limitHint)}</td>
        </tr>
      `;
    };

    const rowsHtml = [
      ...available.map((m) => buildRow(m, true)),
      ...unavailable.map((m) => buildRow(m, false))
    ].join('');

    const unavailNote = (hasLive && unavailable.length)
      ? `<div class="model-guide-note">Серые модели провайдер отключил на твоём текущем тарифе/ключе (либо убрал из API) - их нельзя выбрать, чтобы не было ошибок.</div>`
      : '';

    hudModelGuideBody.innerHTML = `
      <table class="model-guide-table">
        <thead>
          <tr>
            <th>Модель (клик - выбрать)</th>
            <th>Для чего</th>
            <th>Скорость</th>
            <th>Лимит (ориентир)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${unavailNote}
      <div class="model-guide-note">
        Совет: для тестов бери лёгкую модель из доступных, на выступление - более умную. Бесплатный запас на случай лимитов: <strong>Cerebras</strong> (~0.2с, ~500+ вопр./день) или <strong>Gemini 2.5 Flash</strong>.
      </div>
      <div class="model-guide-note">
        Цифры лимитов ориентировочные (зависят от тарифа провайдера). Точный остаток запросов всегда виден во вкладке <strong>Лимиты</strong>.
      </div>
    `;

    hudModelGuideBody.querySelectorAll('.model-guide-row:not(.unavailable)').forEach((row) => {
      row.addEventListener('click', () => {
        const picked = row.dataset.model;
        if (!picked) return;
        inpHudModel.value = picked;
        draftHudModels[providerId] = picked;
        populateSettingsHudModelSelect(providerId, picked);
        renderHudModelGuide(providerId);
        showToast(`Выбрана: ${formatClientModelLabel(providerId, picked)} (нажми «Сохранить»)`, 2200);
      });
    });
  }

  function syncHudProviderFields(providerId) {
    const meta = hudProviders[providerId] || hudProviders.groq;
    if (!meta) return;

    activeDraftProvider = providerId;
    const chosenModel = draftHudModels[providerId] || meta.defaultModel || '';
    inpHudModel.value = chosenModel;
    inpHudModel.placeholder = meta.defaultModel || 'Имя модели';
    populateSettingsHudModelSelect(providerId, chosenModel);
    renderHudModelGuide(providerId);

    fieldHudKey.style.display = meta.noKeyRequired ? 'none' : 'flex';
    lblHudKey.textContent = meta.usesGroqKey
      ? 'Groq API Key (синхронизирован с ключом выше)'
      : `API ключ (${meta.id})`;
    inpHudKey.placeholder = meta.keyHint || 'API ключ...';
    inpHudKey.value = meta.usesGroqKey
      ? (inpGroqKey.value.trim() || draftHudKeys.groq || '')
      : (draftHudKeys[providerId] || '');

    if (meta.keyUrl) {
      btnHudKeyLink.style.display = 'inline';
      btnHudKeyLink.dataset.url = meta.keyUrl;
    } else {
      btnHudKeyLink.style.display = 'none';
    }

    if (hudSetupGuide) {
      const steps = Array.isArray(meta.setupSteps) && meta.setupSteps.length
        ? meta.setupSteps
        : ['Получи API-ключ у провайдера, вставь его ниже и нажми «Проверить подключение».'];
      const quickBtn = meta.keyUrl
        ? `<button type="button" class="link-btn guide-key-link" data-url="${escapeHtml(meta.keyUrl)}">Открыть сайт ключа ↗</button>`
        : '';
      hudSetupGuide.innerHTML = `
        <div class="setup-guide-head">
          <span>Как подключить за 3 шага:</span>
          ${quickBtn}
        </div>
        <ol>${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
      `;
      const gl = hudSetupGuide.querySelector('.guide-key-link');
      if (gl) gl.addEventListener('click', () => api.openExternal(gl.dataset.url));
    }

    const showUrl = providerId === 'ollama' || providerId === 'custom';
    fieldHudUrl.style.display = showUrl ? 'flex' : 'none';
    if (showUrl && !inpHudUrl.value) inpHudUrl.value = meta.baseUrl || '';
    hudTestResult.textContent = '';
  }

  function getActiveWebview() {
    if (config.activeTab === 'chatgpt') return webviewChatgpt;
    if (config.activeTab === 'gemini') return webviewGemini;
    return null;
  }

  async function switchTab(tab) {
    config = await api.saveConfig({ activeTab: tab });
    tabChatgpt.classList.toggle('active', tab === 'chatgpt');
    tabGemini.classList.toggle('active', tab === 'gemini');
    tabHud.classList.toggle('active', tab === 'hud');

    paneChatgpt.classList.toggle('active', tab === 'chatgpt');
    paneGemini.classList.toggle('active', tab === 'gemini');
    paneHud.classList.toggle('active', tab === 'hud');

    btnReloadWeb.style.display = tab === 'hud' ? 'none' : 'inline-flex';

    if (tab === 'chatgpt' && !chatgptLoaded) {
      chatgptLoaded = true;
      webviewChatgpt.src = 'https://chatgpt.com';
    } else if (tab === 'gemini' && !geminiLoaded) {
      geminiLoaded = true;
      webviewGemini.src = 'https://gemini.google.com/app';
    } else if (tab === 'hud' && !hudHistory.length) {
      renderHudEmpty();
    }
  }

  function buildOutgoingPrompt(question) {
    const clean = String(question || '').trim();
    if (!clean) return '';
    if (config.conciseWrapper === false) return clean;
    return `Ответь максимально кратко и по сути в 3-4 тезисах для быстрого устного ответа (если выше в чате загружены материалы или файлы - опирайся на них): ${clean}`;
  }

  async function dispatchQuestion(rawQuestion, metaLabel = '', opts = {}) {
    const clean = String(rawQuestion || '').trim();
    if (!clean) return false;
    const displayLabel = String(opts.displayQuestion || clean).trim();

    const wv = getActiveWebview();
    if (wv) {
      const outgoing = buildOutgoingPrompt(clean);
      let wcId = null;
      try {
        wv.focus();
        wcId = wv.getWebContentsId();
      } catch {}

      if (!wcId) {
        showToast('Дождись загрузки страницы чата');
        return false;
      }

      const res = await api.submitToWebview({
        webContentsId: wcId,
        text: outgoing,
        provider: config.activeTab,
        autoSubmit: true
      });

      if (res && res.ok) {
        sttStatus.textContent = res.submitted
          ? (metaLabel ? `В чате (${metaLabel})` : 'В чате')
          : 'Вставлено';
        return true;
      }

      if (res && res.reason === 'NO_EDITOR') {
        showToast('Поле ввода не найдено - сначала войди в аккаунт выше', 3400);
      } else {
        showToast('Не удалось отправить - текст оставлен в строке снизу', 3400);
      }
      return false;
    }

    // Вкладка HUD
    if (hudBusy) return false;
    hudBusy = true;
    if (hudFollowupBar) hudFollowupBar.classList.remove('visible');
    const reqId = ++activeRequestId;
    hudStatus.className = 'hud-status-text thinking';
    hudStatus.textContent = 'Генерирую тезисы...';
    hudBody.innerHTML = `<p style="color:var(--text-muted); font-size:12px;">Вопрос: ${escapeHtml(displayLabel)}</p><p style="color:var(--text-dim);">Думаю...</p>`;

    try {
      const res = await api.askText({
        requestId: reqId,
        text: clean,
        history: Array.isArray(opts.overrideHistory) ? opts.overrideHistory : hudHistory.slice(-6),
        contextQuery: opts.contextQuery || ''
      });
      if (res.autoSwitchedModel || res.autoSwitchedProvider) {
        if (res.autoSwitchReason === 'not-found') {
          config = await api.getConfig();
          populateQuickHudModelSelect();
        }
        const reasonPrefix = res.autoSwitchReason === 'rate-limit'
          ? 'Кончился лимит -> временно ответил через '
          : 'Модель недоступна на ключе -> переключил на ';
        const cleanModel = (res.autoSwitchedModel || res.model || '').replace(/^[^/]+\//, '');
        const label = res.autoSwitchedProvider
          ? `${res.autoSwitchedProvider} / ${cleanModel}`
          : cleanModel;
        showToast(`${reasonPrefix}${label}`, 4000);
      }
      hudHistory.push({
        question: displayLabel,
        answer: res.answer,
        latencyMs: res.latencyMs,
        provider: res.provider,
        model: res.model
      });
      hudBusy = false;
      showHudHistoryItem(hudHistory.length - 1);
      sttStatus.textContent = metaLabel ? `HUD (${metaLabel})` : 'Готов';
      return true;
    } catch (err) {
      hudStatus.className = 'hud-status-text error';
      hudStatus.textContent = 'Ошибка API';
      hudBody.innerHTML = `<p style="color:#fca5a5">${escapeHtml(err.message || err)}</p>`;
      sttStatus.textContent = 'Ошибка API';
      return false;
    } finally {
      hudBusy = false;
    }
  }

  api.onAIStream((ev) => {
    if (ev.requestId !== activeRequestId) return;
    if (ev.type === 'chunk') {
      hudBody.innerHTML = renderMarkdown(ev.text);
      hudBody.scrollTop = hudBody.scrollHeight;
    }
  });

  function clearAutoStitch() {
    clearTimeout(autoStitchTimer);
    autoStitchTimer = null;
    autoStitchBuffer = '';
    autoStitchLatencyMs = 0;
    autoStitchPeak = 1;
  }

  async function flushAutoStitch() {
    clearTimeout(autoStitchTimer);
    autoStitchTimer = null;
    const text = autoStitchBuffer.trim();
    const lat = autoStitchLatencyMs || 300;
    const peak = autoStitchPeak || 1;
    autoStitchBuffer = '';
    autoStitchLatencyMs = 0;
    autoStitchPeak = 1;
    if (!text) return;

    const sec = (lat / 1000).toFixed(1);
    const evalRes = detector.evaluateFinal(text, peak, 0);
    if (evalRes.action !== 'question') {
      sttStatus.textContent = `Не вопрос (${sec}с)`;
      return;
    }
    subtitleInput.value = evalRes.text;
    const sent = await dispatchQuestion(evalRes.text, `${sec}с`);
    if (sent) subtitleInput.value = '';
  }

  // Общая обработка готового текста (от Whisper или Deepgram Live)
  async function handleFinalRecognizedText(text, { mode, latencyMs, peakRms = 1 }) {
    const sec = ((latencyMs || 300) / 1000).toFixed(1);
    const clean = (text || '').trim();
    if (!clean) {
      if (mode === 'auto' && autoStitchBuffer && !sttQueue.length) {
        await flushAutoStitch();
        return;
      }
      sttStatus.textContent = `Тишина (${sec}с)`;
      if (mode === 'hotkey') showToast('Речь не распознана - проверь микрофон', 2200);
      return;
    }

    if (mode === 'auto') {
      const combined = (autoStitchBuffer ? `${autoStitchBuffer} ${clean}` : clean).trim();
      autoStitchBuffer = combined;
      autoStitchLatencyMs = latencyMs || 300;
      autoStitchPeak = Math.max(autoStitchPeak, peakRms || 1);

      const isCompleteQuestion = /[?!]\s*$/.test(combined) && combined.length >= 8;

      // Если вопрос уже закончен (есть «?») и очередь пуста - отправляем МГНОВЕННО, не ждём конца фонового шума!
      if (isCompleteQuestion && sttQueue.length === 0) {
        await flushAutoStitch();
        return;
      }

      // Склеиваем только если в очереди уже лежит следующий кусок или фраза оборвалась без «?» пока человек говорит
      if (sttQueue.length > 0 || (audioEngine.autoSpeaking && !isCompleteQuestion)) {
        subtitleInput.value = combined;
        sttStatus.textContent = 'Склеиваю вопрос...';
        clearTimeout(autoStitchTimer);
        autoStitchTimer = setTimeout(() => {
          // Жёсткий таймаут: никогда не подвешиваем вопрос навечно даже при шуме
          if (autoStitchBuffer) {
            flushAutoStitch();
          }
        }, 2200);
        return;
      }

      await flushAutoStitch();
      return;
    }

    // Режим Клавиша: если был хвост от Авто, присоединяем к нему
    const finalText = autoStitchBuffer ? `${autoStitchBuffer} ${clean}`.trim() : clean;
    clearAutoStitch();
    subtitleInput.value = finalText;
    const sent = await dispatchQuestion(finalText, `${sec}с`);
    if (sent) subtitleInput.value = '';
  }

  async function drainSttQueue() {
    if (sttBusy) return;
    const next = sttQueue.shift();
    if (!next) return;
    sttBusy = true;
    sttStatus.textContent = sttQueue.length ? 'Распознаю (очередь)...' : 'Распознаю...';

    try {
      const res = await api.whisperTranscribe(next.wavBytes);
      if (res && res.fallbackUsed) {
        showToast(`Лимит голоса исчерпан -> переключил на ${res.fallbackUsed}`, 3400);
      }
      await handleFinalRecognizedText(res.text, { mode: next.mode, latencyMs: res.latencyMs, peakRms: next.peakRms });
    } catch (err) {
      sttStatus.textContent = 'Ошибка STT';
      showToast(err.message || String(err), 3800);
    } finally {
      sttBusy = false;
      if (sttQueue.length > 0) {
        drainSttQueue();
      } else if (sttStatus.textContent.startsWith('Распознаю')) {
        sttStatus.textContent = 'Готов';
      }
    }
  }

  async function handleAudioReady(payload) {
    if (sttQueue.length >= 3) sttQueue.shift();
    sttQueue.push(payload);
    drainSttQueue();
  }

  async function handleLiveFinal({ text, mode, latencyMs }) {
    if (sttBusy) return;
    sttBusy = true;
    sttStatus.textContent = 'Очищаю...';
    try {
      const cleaned = await api.cleanSpeechText(text);
      const totalMs = (latencyMs || 250) + (cleaned.cleanMs || 0);
      await handleFinalRecognizedText(cleaned.text, { mode, latencyMs: totalMs, peakRms: 1 });
    } catch {
      await handleFinalRecognizedText(text, { mode, latencyMs, peakRms: 1 });
    } finally {
      sttBusy = false;
      if (sttStatus.textContent === 'Очищаю...') sttStatus.textContent = 'Готов';
    }
  }

  const audioEngine = new window.GhostAudioEngine({
    onLevel: (rms, adaptedThresh) => {
      const pct = Math.min(100, Math.round(rms * 650));
      micLevelBar.style.width = `${pct}%`;
      if (settingsDrawer.classList.contains('open')) {
        settingsMeterFill.style.width = `${pct}%`;
        if (typeof adaptedThresh === 'number' && adaptedThresh > 0) {
          settingsGateLine.style.left = `${Math.min(98, Math.round(adaptedThresh * 650))}%`;
        }
      }
    },
    onStateChange: (state, elapsedSec) => {
      btnRecord.classList.remove('listening', 'recording');
      if (state === 'recording') {
        btnRecord.classList.add('recording');
        btnRecordText.textContent = `Стоп ${(elapsedSec || 0).toFixed(1)}с`;
        sttStatus.textContent = audioEngine.isDeepgramMode() ? 'Live поток...' : 'Пишу вопрос...';
      } else if (state === 'auto-speaking') {
        btnRecord.classList.add('listening');
        btnRecordText.textContent = 'Слышу...';
        sttStatus.textContent = 'Запись фразы...';
      } else if (state === 'auto-listening') {
        btnRecord.classList.add('listening');
        btnRecordText.textContent = 'Авто ВКЛ';
        if (!sttBusy) sttStatus.textContent = 'Жду вопрос...';
      } else {
        syncRecordButtonIdle();
      }
    },
    onAudioReady: (payload) => handleAudioReady(payload),
    onLiveInterim: (liveText) => {
      // Онлайн-набор слов прямо в строке ввода!
      subtitleInput.value = liveText;
    },
    onLiveFinal: (payload) => handleLiveFinal(payload),
    onError: (msg) => showToast(msg, 3600)
  });

  async function triggerPrimaryAction() {
    if ((config.listenMode || 'hotkey') === 'auto') {
      await audioEngine.toggleAutoListening();
    } else {
      await audioEngine.toggleHotkeyRecording();
    }
  }

  async function triggerSendOrScreen() {
    const text = subtitleInput.value.trim();
    if (text) {
      const ok = await dispatchQuestion(text, 'Клавиша');
      if (ok) subtitleInput.value = '';
    } else {
      await handleCaptureScreen();
    }
  }

  async function triggerCancelOrClear() {
    sttQueue.length = 0;
    clearAutoStitch();
    const wasActive = await audioEngine.cancelAll();
    const hadText = Boolean(subtitleInput.value.trim());
    subtitleInput.value = '';
    sttBusy = false;
    sttStatus.textContent = 'Готов';
    if (wasActive || hadText) {
      showToast('Отменено и очищено', 1600);
    }
  }

  async function handleCaptureScreen() {
    try {
      const base64 = await api.captureScreen();
      if (config.activeTab !== 'hud') {
        await api.copyImageToClipboard(base64);
        showToast('Скрытый скрин в буфере - нажми Ctrl+V в чате', 3000);
        const wv = getActiveWebview();
        if (wv) wv.focus();
        return;
      }

      if (hudBusy) return;
      hudBusy = true;
      const reqId = ++activeRequestId;
      hudStatus.className = 'hud-status-text thinking';
      hudStatus.textContent = 'Разбираю экран...';
      hudBody.innerHTML = '<p style="color:var(--text-dim);">Анализирую текущий экран...</p>';

      const res = await api.askScreen({
        requestId: reqId,
        imageBase64: base64,
        prompt: subtitleInput.value.trim(),
        history: hudHistory.slice(-4)
      });
      subtitleInput.value = '';
      hudHistory.push({
        question: 'Анализ экрана',
        answer: res.answer,
        latencyMs: res.latencyMs,
        provider: res.provider,
        model: res.model
      });
      showHudHistoryItem(hudHistory.length - 1);
    } catch (err) {
      hudStatus.className = 'hud-status-text error';
      hudStatus.textContent = 'Ошибка Vision';
      hudBody.innerHTML = `<p style="color:#fca5a5">${escapeHtml(err.message || err)}</p>`;
    } finally {
      hudBusy = false;
    }
  }

  async function refreshDisplaysInfo() {
    const info = await api.getDisplaysInfo();
    if (info.hasExternal) {
      const ext = info.external[0];
      displaysInfo.innerHTML = `Найден второй экран: <strong>${escapeHtml(ext.label)}</strong> (${ext.width}x${ext.height}).`;
    } else {
      displaysInfo.innerHTML = `Подключён 1 экран (${info.primary.width}x${info.primary.height}). Подключи проектор через <strong>Win+P -> Расширить</strong>, либо нажми «Тест невидимости».`;
    }
  }

  async function loadContextFolder() {
    try {
      showToast('Индексирую папку...', 1800);
      const res = await api.pickContextFolder();
      if (!res.canceled && res.summary) {
        contextSummary = res.summary;
        config.contextEnabled = true;
        syncContextUI();
        showToast(`Проиндексировано: ${res.summary.label} (${res.summary.fileCount} файл.)`);
      }
    } catch (err) {
      showToast(err.message || 'Ошибка чтения папки', 3600);
    }
  }

  async function loadContextFiles() {
    try {
      const res = await api.pickContextFiles();
      if (!res.canceled && res.summary) {
        contextSummary = res.summary;
        config.contextEnabled = true;
        syncContextUI();
        showToast(`Загружено: ${res.summary.label} (${res.summary.fileCount} файл.)`);
      }
    } catch (err) {
      showToast(err.message || 'Ошибка загрузки файлов', 3600);
    }
  }

  async function loadMicDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const mics = devices.filter((d) => d.kind === 'audioinput');
      const currentId = config.micDeviceId || 'default';
      selMicDevice.innerHTML = '<option value="default">Системный по умолчанию</option>';
      mics.forEach((m, idx) => {
        if (!m.deviceId || m.deviceId === 'default' || m.deviceId === 'communications') return;
        const opt = document.createElement('option');
        opt.value = m.deviceId;
        opt.textContent = m.label || `Микрофон ${idx + 1}`;
        selMicDevice.appendChild(opt);
      });
      if (Array.from(selMicDevice.options).some((o) => o.value === currentId)) {
        selMicDevice.value = currentId;
      } else {
        selMicDevice.value = 'default';
      }
    } catch {
      selMicDevice.innerHTML = '<option value="default">Системный по умолчанию</option>';
    }
  }

  function renderUpdateInfo(info) {
    if (!info) return;
    pendingUpdateInfo = info;
    if (info.currentVersion) {
      appVersionLabel.textContent = `Ghost AI v${info.currentVersion}`;
    }

    if (info.hasUpdate) {
      settingsUpdateDot.classList.add('show');
      tabUpdateDot.classList.add('show');
      if (updateBadge) {
        updateBadge.textContent = `Доступна v${info.latestVersion}`;
        updateBadge.classList.add('has-update');
      }
      const sizeMb = info.asset && info.asset.size ? ` (${(info.asset.size / (1024 * 1024)).toFixed(0)} МБ)` : '';
      updateStatusBox.innerHTML = `Вышла новая версия <strong>v${escapeHtml(info.latestVersion)}</strong>${sizeMb}. После тихой установки программа сама перезапустится.`;
      if (info.notes) {
        updateNotesBox.style.display = 'block';
        updateNotesBox.textContent = info.notes;
      } else {
        updateNotesBox.style.display = 'none';
      }
      btnInstallUpdate.style.display = info.asset ? 'inline-flex' : 'none';
      btnOpenRelease.style.display = info.releaseUrl ? 'inline-flex' : 'none';
      btnOpenRelease.dataset.url = info.releaseUrl || '';
    } else if (info.noReleasesYet) {
      settingsUpdateDot.classList.remove('show');
      tabUpdateDot.classList.remove('show');
      if (updateBadge) {
        updateBadge.textContent = 'Актуальная';
        updateBadge.classList.remove('has-update');
      }
      updateStatusBox.textContent = `Установлена актуальная версия v${info.currentVersion}. Релизы на GitHub ещё не опубликованы.`;
      updateNotesBox.style.display = 'none';
      btnInstallUpdate.style.display = 'none';
      btnOpenRelease.style.display = 'none';
    } else {
      settingsUpdateDot.classList.remove('show');
      tabUpdateDot.classList.remove('show');
      if (updateBadge) {
        updateBadge.textContent = 'Актуальная';
        updateBadge.classList.remove('has-update');
      }
      updateStatusBox.textContent = `У тебя установлена последняя версия Ghost AI (v${info.currentVersion}).`;
      updateNotesBox.style.display = 'none';
      btnInstallUpdate.style.display = 'none';
      btnOpenRelease.style.display = 'none';
    }
  }

  async function openSettings(initialTab = null) {
    if (initialTab) switchSettingsTab(initialTab);
    activeBindSlot = null;
    const presetId = config.hotkeyPreset || 'f-keys';
    selHotkeyPreset.value = presetId;
    if (presetId === 'custom' && config.customHotkeys) {
      draftCustomHotkeys = { ...config.customHotkeys };
    } else {
      const p = hotkeyPresets[presetId] || hotkeyPresets['f-keys'];
      draftCustomHotkeys = {
        record: p?.record || 'F8',
        sendOrScreen: p?.sendOrScreen || 'F9',
        cancelOrClear: p?.cancelOrClear || 'F10'
      };
    }
    syncHotkeyBindButtons();
    chkWhisperBoost.checked = config.whisperBoost !== false;
    chkAiCleanup.checked = config.aiCleanup !== false;
    chkMicAgc.checked = Boolean(config.micAgc);
    if (chkMirrorHideCursor) chkMirrorHideCursor.checked = Boolean(config.mirrorHideCursor);
    inpCustomVocab.value = config.customVocabulary || '';
    inpGroqKey.value = config.groqApiKey || '';
    inpDeepgramKey.value = config.deepgramApiKey || '';
    inpSystemPrompt.value = config.systemPrompt || '';
    inpVadSilence.value = config.vadSilenceMs || 1050;
    vadSilenceVal.textContent = `${(inpVadSilence.value / 1000).toFixed(2)} сек`;

    draftHudKeys = { ...(config.hudApiKeys || {}) };
    if (config.groqApiKey && !draftHudKeys.groq) draftHudKeys.groq = config.groqApiKey;
    if (config.geminiApiKey && !draftHudKeys.gemini) draftHudKeys.gemini = config.geminiApiKey;
    if (config.openaiApiKey && !draftHudKeys.openai) draftHudKeys.openai = config.openaiApiKey;
    draftHudModels = { ...(config.hudModels || {}) };
    if (chkHudAutoFailover) chkHudAutoFailover.checked = config.hudAutoFailover !== false;

    const activeProv = config.hudProvider || 'groq';
    populateHudProvidersSelect(draftHudKeys);
    selHudProvider.value = activeProv;
    inpHudUrl.value = config.hudCustomUrl || '';
    syncHudProviderFields(activeProv);

    applyOpacity(config.opacity);
    syncNoiseGateUI();
    syncContextUI();
    settingsDrawer.classList.add('open');

    // Обновляем список микрофонов, экраны и лимиты сразу в фоне, не задерживая открытие окна
    loadMicDevices().catch(() => {});
    refreshDisplaysInfo().catch(() => {});
    api.getRateLimits().then(renderRateLimits).catch(() => {});
  }

  function flushCurrentDraftProvider() {
    if (!activeDraftProvider) return;
    draftHudModels[activeDraftProvider] = inpHudModel.value.trim();
    if (!hudProviders[activeDraftProvider]?.noKeyRequired) {
      draftHudKeys[activeDraftProvider] = inpHudKey.value.trim();
      if (activeDraftProvider === 'groq') inpGroqKey.value = inpHudKey.value.trim();
    }
  }

  // Обработчики
  btnMin.addEventListener('click', () => api.minimizeWindow());
  btnClose.addEventListener('click', () => api.closeApp());
  btnSettings.addEventListener('click', () => openSettings());
  btnCloseSettings.addEventListener('click', () => {
    setHotkeyCaptureSlot(null);
    settingsDrawer.classList.remove('open');
  });
  stabButtons.forEach((b) => {
    b.addEventListener('click', () => switchSettingsTab(b.dataset.stab));
  });

  btnLayout.addEventListener('click', async () => {
    const mode = await api.toggleLayoutMode();
    config.layoutMode = mode;
    syncLayoutUI();
    showToast(mode === 'top-bar' ? 'Режим верхней полоски (Ctrl+Shift+Стрелки - подвинуть)' : 'Обычный размер окна');
  });

  btnStealth.addEventListener('click', async () => {
    const next = !(config.stealthEnabled !== false);
    const actual = await api.setStealth(next);
    config.stealthEnabled = actual;
    syncStealthUI();
    showToast(actual ? 'Окно скрыто от проектора и захвата' : 'Внимание: окно видно на захвате');
  });

  tabChatgpt.addEventListener('click', () => switchTab('chatgpt'));
  tabGemini.addEventListener('click', () => switchTab('gemini'));
  tabHud.addEventListener('click', () => switchTab('hud'));

  btnRecord.addEventListener('click', () => triggerPrimaryAction());

  const submitManualText = async () => {
    const text = subtitleInput.value.trim();
    if (!text) {
      showToast(`Нажми ${getActivePreset().recordLabel} для записи или введи текст`);
      return;
    }
    const ok = await dispatchQuestion(text, 'Вручную');
    if (ok) subtitleInput.value = '';
  };

  btnSend.addEventListener('click', () => submitManualText());
  subtitleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitManualText();
    } else if (e.key === 'Escape') {
      triggerCancelOrClear();
    }
  });

  selAudioSrc.addEventListener('change', async () => {
    const src = selAudioSrc.value;
    config = await api.saveConfig({ audioSource: src });
    await audioEngine.setSourceMode(src);
    const names = { mic: 'Микрофон', system: 'Звонок (собеседник)', both: 'Микрофон + Звонок' };
    showToast(`Источник: ${names[src]}`);
  });

  selListenMode.addEventListener('change', async () => {
    const mode = selListenMode.value;
    config = await api.saveConfig({ listenMode: mode });
    await audioEngine.setListenMode(mode);
    syncRecordButtonIdle();
    showToast(mode === 'auto' ? 'Режим Авто (лучше с источником «Звонок»)' : `Режим по клавише ${getActivePreset().recordLabel}`);
  });

  selWhisperModel.addEventListener('change', async () => {
    const modelId = selWhisperModel.value;
    audioEngine.sttEngine = modelId;
    sttStatus.textContent = 'Загрузка...';
    try {
      const st = await api.whisperSelectModel(modelId);
      config = await api.getConfig();
      updateWhisperStatusBadge(st);
      showToast(`Голос: ${selWhisperModel.options[selWhisperModel.selectedIndex]?.text}`);
    } catch (err) {
      sttStatus.textContent = 'Ошибка';
      showToast(err.message || String(err), 3800);
    }
  });

  btnConcise.addEventListener('click', async () => {
    const next = !(config.conciseWrapper !== false);
    config = await api.saveConfig({ conciseWrapper: next });
    btnConcise.classList.toggle('toggle-on', next);
    showToast(next ? 'Просим отвечать кратко в 3-4 тезисах' : 'Отправляется чистый текст вопроса');
  });

  btnScreen.addEventListener('click', () => handleCaptureScreen());
  btnReloadWeb.addEventListener('click', () => {
    const wv = getActiveWebview();
    if (wv) wv.reload();
  });

  btnMirror.addEventListener('click', async () => {
    const res = await api.toggleMirror({ allowPreviewFallback: false });
    if (res.mode === 'no-external') {
      showToast('Проектор не найден (Win+P -> Расширить). Тест есть в ⚙', 3600);
      return;
    }
    syncMirrorUI(res);
  });

  btnMirrorReal.addEventListener('click', async () => {
    const res = await api.toggleMirror({ allowPreviewFallback: false });
    if (res.mode === 'no-external') { showToast(res.message, 3800); return; }
    syncMirrorUI(res);
    settingsDrawer.classList.remove('open');
  });

  btnMirrorPreview.addEventListener('click', async () => {
    const res = await api.toggleMirror({ forcePreview: true });
    syncMirrorUI(res);
    settingsDrawer.classList.remove('open');
    if (res.active) showToast('Открыт тест проектора - Ghost AI там невидим', 3600);
  });

  btnHudFolder.addEventListener('click', () => loadContextFolder());
  btnHudFiles.addEventListener('click', () => loadContextFiles());
  btnSettingsLoadFolder.addEventListener('click', () => loadContextFolder());
  btnSettingsLoadFiles.addEventListener('click', () => loadContextFiles());

  btnHudCtxToggle.addEventListener('click', async () => {
    const next = !(config.contextEnabled !== false);
    config = await api.saveConfig({ contextEnabled: next });
    syncContextUI();
    showToast(next ? 'Материалы включены для ответов HUD' : 'Материалы на паузе - HUD отвечает без них');
  });

  btnHudCtxClear.addEventListener('click', async () => {
    contextSummary = await api.clearContext();
    syncContextUI();
    showToast('Материалы убраны');
  });

  btnHudNew.addEventListener('click', () => {
    hudHistory.length = 0;
    hudHistIdx = -1;
    updateHudHistoryUI();
    renderHudEmpty();
    showToast('Диалог HUD очищен');
  });

  btnSettingsClearCtx.addEventListener('click', async () => {
    contextSummary = await api.clearContext();
    syncContextUI();
    showToast('Материалы очищены');
  });

  btnHistPrev.addEventListener('click', () => showHudHistoryItem(hudHistIdx - 1));
  btnHistNext.addEventListener('click', () => showHudHistoryItem(hudHistIdx + 1));
  btnCopyHud.addEventListener('click', async () => {
    if (hudHistIdx >= 0 && hudHistory[hudHistIdx]) {
      await navigator.clipboard.writeText(hudHistory[hudHistIdx].answer);
      showToast('Скопировано');
    }
  });

  const FOLLOWUP_PROMPTS = {
    simpler: 'Объясни этот ответ максимально простыми словами за 2-3 коротких предложения, как для устного ответа.',
    deeper: 'Раскрой этот ответ подробнее: ключевые детали, механизмы и нюансы из кода/теории в 4-5 чётких пунктах.',
    example: 'Приведи 1-2 коротких и понятных примера из практики к этому ответу.'
  };

  hudFollowupButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (hudBusy || !hudHistory.length) return;
      const target = hudHistory[hudHistIdx] || hudHistory[hudHistory.length - 1];
      if (!target) return;
      const mode = btn.dataset.followup;
      const prompt = FOLLOWUP_PROMPTS[mode];
      if (!prompt) return;
      const actionName = btn.textContent.trim();
      const baseQ = String(target.question || '').replace(/^(?:Проще|Подробнее|Пример):\s*/i, '');
      const shortQ = baseQ.length > 75 ? `${baseQ.slice(0, 72)}...` : baseQ;
      dispatchQuestion(prompt, actionName, {
        displayQuestion: `${actionName}: ${shortQ}`,
        overrideHistory: [{ question: baseQ, answer: target.answer }],
        contextQuery: baseQ
      });
    });
  });

  sttStatus.addEventListener('click', () => {
    if (sttStatus.classList.contains('warn-clickable')) {
      openSettings('voice');
    }
  });

  selHudProvider.addEventListener('change', () => {
    flushCurrentDraftProvider();
    syncHudProviderFields(selHudProvider.value);
  });

  selHudModel.addEventListener('change', () => {
    const val = selHudModel.value;
    if (val === '__custom__') {
      inpHudModel.style.display = 'block';
      inpHudModel.focus();
      inpHudModel.select();
      return;
    }
    inpHudModel.style.display = 'none';
    inpHudModel.value = val;
    if (activeDraftProvider) {
      draftHudModels[activeDraftProvider] = val;
      renderHudModelGuide(activeDraftProvider);
    }
  });

  inpHudModel.addEventListener('input', () => {
    if (activeDraftProvider) {
      draftHudModels[activeDraftProvider] = inpHudModel.value.trim();
      renderHudModelGuide(activeDraftProvider);
    }
  });

  inpGroqKey.addEventListener('input', () => {
    draftHudKeys.groq = inpGroqKey.value.trim();
    if (activeDraftProvider === 'groq') inpHudKey.value = inpGroqKey.value.trim();
    populateHudProvidersSelect(draftHudKeys);
  });

  inpHudKey.addEventListener('input', () => {
    if (activeDraftProvider) {
      draftHudKeys[activeDraftProvider] = inpHudKey.value.trim();
      if (activeDraftProvider === 'groq') inpGroqKey.value = inpHudKey.value.trim();
      populateHudProvidersSelect(draftHudKeys);
    }
  });

  btnHudKeyLink.addEventListener('click', () => {
    if (btnHudKeyLink.dataset.url) api.openExternal(btnHudKeyLink.dataset.url);
  });

  // Живая загрузка доступных моделей с API провайдера (GET /models)
  btnFetchModels.addEventListener('click', async () => {
    flushCurrentDraftProvider();
    hudTestResult.style.color = 'var(--text-muted)';
    hudTestResult.textContent = 'Загрузка списка моделей...';
    try {
      const list = await api.fetchHudModels({
        providerId: selHudProvider.value,
        overrideConfig: {
          hudProvider: selHudProvider.value,
          hudApiKeys: draftHudKeys,
          hudCustomUrl: inpHudUrl.value.trim(),
          groqApiKey: inpGroqKey.value.trim()
        }
      });
      cachedProviderModels[selHudProvider.value] = list;
      if (list.length && !list.includes(inpHudModel.value.trim())) {
        inpHudModel.value = list[0];
        draftHudModels[selHudProvider.value] = list[0];
      }
      populateSettingsHudModelSelect(selHudProvider.value, inpHudModel.value.trim());
      renderHudModelGuide(selHudProvider.value);
      if (selHudProvider.value === (config.hudProvider || 'groq')) {
        populateQuickHudModelSelect(list);
      }
      hudTestResult.style.color = '#86efac';
      hudTestResult.textContent = `Загружено моделей: ${list.length} (выбрана ${inpHudModel.value})`;
    } catch (err) {
      hudTestResult.style.color = '#fca5a5';
      hudTestResult.textContent = (err.message || 'Ошибка загрузки').slice(0, 80);
    }
  });

  btnTestHud.addEventListener('click', async () => {
    flushCurrentDraftProvider();
    hudTestResult.style.color = 'var(--text-muted)';
    hudTestResult.textContent = 'Проверка...';
    try {
      const res = await api.testHudConnection({
        hudProvider: selHudProvider.value,
        hudApiKeys: draftHudKeys,
        hudModels: draftHudModels,
        hudCustomUrl: inpHudUrl.value.trim(),
        groqApiKey: inpGroqKey.value.trim()
      });
      if (res.model && res.model !== inpHudModel.value.trim()) {
        inpHudModel.value = res.model;
        draftHudModels[selHudProvider.value] = res.model;
        populateSettingsHudModelSelect(selHudProvider.value, res.model);
        renderHudModelGuide(selHudProvider.value);
      }
      hudTestResult.style.color = '#86efac';
      hudTestResult.textContent = `OK (${(res.latencyMs / 1000).toFixed(2)}с · ${res.model})`;
    } catch (err) {
      hudTestResult.style.color = '#fca5a5';
      hudTestResult.textContent = (err.message || 'Ошибка').slice(0, 80);
    }
  });

  inpOpacity.addEventListener('input', () => {
    const v = Number(inpOpacity.value) / 100;
    applyOpacity(v);
    api.setOpacity(v);
  });

  inpNoiseGate.addEventListener('input', () => {
    const val = Number(inpNoiseGate.value);
    config.noiseGateRms = val / 1000;
    audioEngine.noiseGateRms = config.noiseGateRms;
    noiseGateVal.textContent = `${(val / 10).toFixed(1)}%`;
    settingsGateLine.style.left = `${Math.min(98, Math.round((val / 1000) * 650))}%`;
  });

  inpVadSilence.addEventListener('input', () => {
    vadSilenceVal.textContent = `${(Number(inpVadSilence.value) / 1000).toFixed(2)} сек`;
  });

  btnRefreshMics.addEventListener('click', async () => {
    await loadMicDevices();
    showToast('Список микрофонов обновлён');
  });

  selHotkeyPreset.addEventListener('change', () => {
    setHotkeyCaptureSlot(null);
    const id = selHotkeyPreset.value;
    if (id !== 'custom' && hotkeyPresets[id]) {
      draftCustomHotkeys = {
        record: hotkeyPresets[id].record,
        sendOrScreen: hotkeyPresets[id].sendOrScreen,
        cancelOrClear: hotkeyPresets[id].cancelOrClear
      };
    }
    syncHotkeyBindButtons();
  });

  btnResetHotkeys.addEventListener('click', () => {
    setHotkeyCaptureSlot(null);
    selHotkeyPreset.value = 'f-keys';
    draftCustomHotkeys = { record: 'F8', sendOrScreen: 'F9', cancelOrClear: 'F10' };
    syncHotkeyBindButtons();
    showToast('Сброшено на F8 / F9 / F10 (нажми «Сохранить»)');
  });

  hkBindButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setHotkeyCaptureSlot(activeBindSlot === btn.dataset.bind ? null : btn.dataset.bind);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (!activeBindSlot || !settingsDrawer.classList.contains('open')) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code === 'Escape') {
      setHotkeyCaptureSlot(null);
      return;
    }
    const accel = keyEventToElectronAccelerator(e);
    if (!accel) return; // Нажат только модификатор Ctrl/Alt/Shift - ждём саму клавишу
    if (accel === 'INVALID_BARE') {
      showToast('Выбери F1-F12, NumPad, Insert или комбинацию с Ctrl/Alt', 2400);
      return;
    }
    draftCustomHotkeys[activeBindSlot] = accel;
    selHotkeyPreset.value = 'custom';
    setHotkeyCaptureSlot(null);
  }, true);

  selHudQuickModel.addEventListener('change', async () => {
    const pid = config.hudProvider || 'groq';
    const nextModel = selHudQuickModel.value;
    if (!nextModel) return;
    config = await api.saveConfig({ hudModels: { [pid]: nextModel } });
    selHudQuickModel.dataset.tip = `Модель HUD: ${formatClientModelLabel(pid, nextModel)}`;
    showToast(`Модель HUD: ${formatClientModelLabel(pid, nextModel)}`, 2000);
  });

  btnDownloadSmall.addEventListener('click', async () => {
    if (smallDownloading) return;
    smallDownloading = true;
    btnDownloadSmall.disabled = true;
    smallDownloadTrack.style.display = 'block';
    smallDownloadBar.style.width = '2%';
    smallDownloadStatus.textContent = 'Подключаюсь к серверу моделей...';
    try {
      const res = await api.whisperDownloadSmall();
      if (res && res.state) {
        populateWhisperModels(res.state);
      }
      smallDownloadStatus.textContent = 'Whisper Small скачана и готова!';
      showToast('Оффлайн-модель Whisper Small установлена');
    } catch (err) {
      smallDownloadStatus.textContent = (err.message || 'Ошибка загрузки').slice(0, 80);
      btnDownloadSmall.disabled = false;
    } finally {
      smallDownloading = false;
    }
  });

  btnCheckUpdates.addEventListener('click', async () => {
    btnCheckUpdates.disabled = true;
    updateStatusBox.textContent = 'Проверяю релизы на github.com/nakv1/ghost-ai...';
    try {
      const info = await api.checkForUpdates();
      renderUpdateInfo(info);
    } catch (err) {
      updateStatusBox.textContent = `Ошибка проверки: ${err.message || err}`;
    } finally {
      btnCheckUpdates.disabled = false;
    }
  });

  btnInstallUpdate.addEventListener('click', async () => {
    if (!pendingUpdateInfo || !pendingUpdateInfo.asset) return;
    btnInstallUpdate.disabled = true;
    btnCheckUpdates.disabled = true;
    updateProgressTrack.style.display = 'block';
    updateProgressBar.style.width = '2%';
    updateStatusBox.textContent = `Скачиваю ${pendingUpdateInfo.asset.name}...`;
    try {
      await api.installUpdate(pendingUpdateInfo.asset);
      updateStatusBox.textContent = 'Запускаю установку новой версии...';
    } catch (err) {
      updateStatusBox.textContent = `Не удалось обновить: ${err.message || err}`;
      btnInstallUpdate.disabled = false;
      btnCheckUpdates.disabled = false;
    }
  });

  btnOpenRelease.addEventListener('click', () => {
    if (btnOpenRelease.dataset.url) api.openExternal(btnOpenRelease.dataset.url);
  });

  btnSaveSettings.addEventListener('click', async () => {
    setHotkeyCaptureSlot(null);
    flushCurrentDraftProvider();
    const prevMic = config.micDeviceId;
    const prevAgc = config.micAgc;

    const saved = await api.saveConfig({
      hotkeyPreset: selHotkeyPreset.value,
      customHotkeys: draftCustomHotkeys,
      micDeviceId: selMicDevice.value,
      whisperBoost: chkWhisperBoost.checked,
      aiCleanup: chkAiCleanup.checked,
      micAgc: chkMicAgc.checked,
      mirrorHideCursor: chkMirrorHideCursor ? chkMirrorHideCursor.checked : false,
      customVocabulary: inpCustomVocab.value.trim(),
      groqApiKey: inpGroqKey.value.trim(),
      deepgramApiKey: inpDeepgramKey.value.trim(),
      hudProvider: selHudProvider.value,
      hudAutoFailover: chkHudAutoFailover ? chkHudAutoFailover.checked : true,
      hudApiKeys: draftHudKeys,
      hudModels: draftHudModels,
      hudCustomUrl: inpHudUrl.value.trim(),
      opacity: Number(inpOpacity.value) / 100,
      noiseGateRms: Number(inpNoiseGate.value) / 1000,
      vadSilenceMs: Number(inpVadSilence.value),
      systemPrompt: inpSystemPrompt.value.trim()
    });
    config = saved;
    audioEngine.micDeviceId = config.micDeviceId || 'default';
    audioEngine.whisperBoost = config.whisperBoost !== false;
    audioEngine.micAgc = Boolean(config.micAgc);
    audioEngine.deepgramApiKey = config.deepgramApiKey || '';
    audioEngine.noiseGateRms = config.noiseGateRms;
    audioEngine.vadSilenceMs = config.vadSilenceMs;

    if ((prevMic !== config.micDeviceId || prevAgc !== config.micAgc) && audioEngine.isStreamOpen) {
      const wasAuto = audioEngine.autoRunning;
      await audioEngine.closeStream();
      if (wasAuto) await audioEngine.toggleAutoListening();
    }

    syncRecordButtonIdle();
    populateHudProvidersSelect();
    populateQuickHudModelSelect();
    updateWhisperStatusBadge({ status: 'ready' });
    if (config.activeTab === 'hud' && !hudHistory.length) {
      renderHudEmpty();
    }
    settingsDrawer.classList.remove('open');

    const p = getActivePreset();
    if (saved._hotkeyRegistered === false) {
      showToast(`Клавиша ${p.recordLabel} занята другой программой - выбери другой набор`, 3600);
    } else {
      showToast(`Сохранено (${p.recordLabel} / ${p.sendLabel} / ${p.cancelLabel})`);
    }
  });

  document.querySelectorAll('.link-btn[data-url], .ext-link[data-url]').forEach((b) => {
    b.addEventListener('click', () => api.openExternal(b.dataset.url));
  });

  // Защищённые внутренние подсказки (вместо системных title, чтобы не всплывали на проекторе)
  appShell.addEventListener('mouseover', (e) => {
    const target = e.target.closest('[data-tip]');
    if (!target) {
      hideTooltip();
      return;
    }
    clearTimeout(tooltipTimer);
    tooltipTimer = setTimeout(() => showTooltipFor(target), 360);
  });
  appShell.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-tip]')) {
      hideTooltip();
    }
  });
  appShell.addEventListener('mousedown', hideTooltip);
  window.addEventListener('blur', hideTooltip);

  // Фиксируем стрелочный курсор и внутри ChatGPT / Gemini, когда включено Скрыто
  webviewChatgpt.addEventListener('dom-ready', () => {
    applyWebviewCursorStealth(webviewChatgpt, 'chatgpt', !config || config.stealthEnabled !== false);
  });
  webviewGemini.addEventListener('dom-ready', () => {
    applyWebviewCursorStealth(webviewGemini, 'gemini', !config || config.stealthEnabled !== false);
  });

  // События от Main Process
  api.onHotkey((action) => {
    if (action === 'primary-listen') {
      triggerPrimaryAction();
    } else if (action === 'send-or-screen') {
      triggerSendOrScreen();
    } else if (action === 'cancel-or-clear') {
      triggerCancelOrClear();
    } else if (action === 'capture-screen') {
      handleCaptureScreen();
    }
  });

  api.onWhisperStatus((state) => {
    if (selWhisperModel.options.length <= 1 && state.models?.length) {
      populateWhisperModels(state);
    } else {
      updateWhisperStatusBadge(state);
    }
  });

  api.onMirrorStateChanged((state) => {
    syncMirrorUI(state);
    if (settingsDrawer.classList.contains('open')) refreshDisplaysInfo();
  });

  api.onClickThroughChanged((enabled) => {
    appShell.classList.toggle('click-through', enabled);
    showToast(enabled ? 'Клики сквозь окно (Ctrl+Shift+M вернуть)' : 'Управление окном возвращено');
  });

  api.onLimitsUpdated((data) => {
    renderRateLimits(data);
  });

  api.onOpacityChanged((val) => {
    if (config) config.opacity = val;
    applyOpacity(val);
    showToast(`Прозрачность: ${Math.round(val * 100)}%`, 1400);
  });

  api.onStealthChanged((enabled) => {
    if (config) config.stealthEnabled = Boolean(enabled);
    syncStealthUI();
  });

  api.onWhisperDownloadProgress((p) => {
    if (!p) return;
    smallDownloadTrack.style.display = 'block';
    smallDownloadBar.style.width = `${p.percent || 0}%`;
    smallDownloadStatus.textContent = `Загрузка: ${p.downloadedMB} / ${p.totalMB} МБ (${p.percent}%)`;
  });

  api.onUpdateAvailable((info) => {
    renderUpdateInfo(info);
    showToast(`Доступно обновление Ghost AI v${info.latestVersion} (открой ⚙ -> Версия)`, 4000);
  });

  api.onUpdateProgress((p) => {
    if (!p) return;
    updateProgressTrack.style.display = 'block';
    updateProgressBar.style.width = `${p.percent || 0}%`;
    if (p.stage === 'installing') {
      updateStatusBox.textContent = 'Установка обновления... Ghost AI перезапустится автоматически.';
    } else {
      updateStatusBox.textContent = `Загрузка обновления: ${p.downloadedMB} / ${p.totalMB} МБ (${p.percent}%)`;
    }
  });

  // Старт
  async function init() {
    config = await api.getConfig();
    hotkeyPresets = await api.getHotkeyPresets();
    hudProviders = await api.getHudProviders();
    contextSummary = await api.getContextSummary();

    populateHotkeyPresetsSelect();
    populateHudProvidersSelect();
    applyOpacity(config.opacity);
    syncStealthUI();
    syncLayoutUI();
    syncContextUI();
    syncNoiseGateUI();
    btnConcise.classList.toggle('toggle-on', config.conciseWrapper !== false);

    selAudioSrc.value = config.audioSource || 'mic';
    selListenMode.value = config.listenMode || 'hotkey';
    audioEngine.sourceMode = config.audioSource || 'mic';
    audioEngine.listenMode = config.listenMode || 'hotkey';
    audioEngine.sttEngine = config.whisperModel || 'ggml-base-q5_1.bin';
    audioEngine.deepgramApiKey = config.deepgramApiKey || '';
    audioEngine.micDeviceId = config.micDeviceId || 'default';
    audioEngine.whisperBoost = config.whisperBoost !== false;
    audioEngine.micAgc = Boolean(config.micAgc);
    audioEngine.noiseGateRms = config.noiseGateRms || 0.015;
    audioEngine.vadSilenceMs = config.vadSilenceMs || 1050;
    syncRecordButtonIdle();

    const wState = await api.whisperGetState();
    populateWhisperModels(wState);

    const mState = await api.getMirrorState();
    syncMirrorUI(mState);

    const limits = await api.getRateLimits();
    renderRateLimits(limits);

    const appInfo = await api.getAppInfo();
    if (appInfo && appInfo.version) {
      appVersionLabel.textContent = `Ghost AI v${appInfo.version}`;
    }
    if (appInfo && appInfo.lastCheck) {
      renderUpdateInfo(appInfo.lastCheck);
    }

    populateQuickHudModelSelect();
    await switchTab(config.activeTab || 'chatgpt');

    // Тихо подтягиваем реальный список моделей активного HUD-провайдера в фоне для быстрого селектора в шапке HUD
    if (hasActiveHudKey()) {
      api.fetchHudModels({ providerId: config.hudProvider || 'groq' })
        .then((list) => populateQuickHudModelSelect(list))
        .catch(() => {});
    }
  }

  init();
})();
