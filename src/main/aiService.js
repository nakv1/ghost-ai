// Универсальный API-слой для вкладки HUD:
// Поддержка всех бесплатных, российских (без VPN), прямых и локальных OpenAI-совместимых провайдеров + Gemini

const HUD_PROVIDERS = {
  groq: {
    id: 'groq',
    label: 'Groq Cloud (Бесплатно, ~0.4с)',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    modelsUrl: 'https://api.groq.com/openai/v1/models',
    defaultModel: 'openai/gpt-oss-20b',
    visionModel: 'meta-llama/llama-4-scout-17b-16e-instruct',
    models: [
      'openai/gpt-oss-20b',
      'openai/gpt-oss-120b',
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'meta-llama/llama-4-scout-17b-16e-instruct'
    ],
    keyUrl: 'https://console.groq.com/keys',
    keyHint: 'gsk_... (используется твой же ключ Groq!)',
    setupSteps: [
      'Нажми «Получить ключ ↗» -> войди через Google -> нажми Create API Key.',
      'Скопируй ключ (начинается на gsk_...) и вставь в поле ниже - он сразу заработает и для HUD, и для быстрого голоса 0.3с.',
      'Нажми «↻ Загрузить модели» -> «Проверить подключение» -> «Сохранить».'
    ],
    usesGroqKey: true,
    type: 'openai-compat'
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini AI Studio (Бесплатно)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    visionModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'AIzaSy...',
    setupSteps: [
      'Нажми «Получить ключ ↗» -> войди в Google аккаунт -> Create API Key.',
      'Скопируй ключ (AIzaSy...) и вставь ниже (в РФ может потребоваться VPN).',
      'Нажми «↻ Загрузить модели» -> «Проверить подключение» -> «Сохранить».'
    ],
    type: 'gemini'
  },
  cerebras: {
    id: 'cerebras',
    label: 'Cerebras (Бесплатно, сверхбыстрый ~0.2с)',
    baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b',
    models: ['llama-3.3-70b', 'llama3.1-8b', 'qwen-3-32b'],
    keyUrl: 'https://cloud.cerebras.ai',
    keyHint: 'csk-...',
    setupSteps: [
      'Открой cloud.cerebras.ai -> войди -> раздел API Keys -> создай бесплатный ключ.',
      'Вставь ключ (csk-...) в поле ниже.',
      'Нажми «↻ Загрузить модели» -> «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter (Есть :free модели + все топ ИИ)',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    visionModel: 'google/gemini-2.0-flash-exp:free',
    models: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemini-2.0-flash-exp:free',
      'deepseek/deepseek-chat-v3-0324:free',
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet'
    ],
    keyUrl: 'https://openrouter.ai/keys',
    keyHint: 'sk-or-v1-...',
    setupSteps: [
      'Открой openrouter.ai/keys -> войди -> Create Key (для моделей с :free деньги не нужны).',
      'Вставь ключ (sk-or-v1-...) ниже и оставь модель с окончанием :free.',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  mistral: {
    id: 'mistral',
    label: 'Mistral AI (Бесплатный тариф, хорошо знает русский)',
    baseUrl: 'https://api.mistral.ai/v1/chat/completions',
    defaultModel: 'mistral-small-latest',
    visionModel: 'pixtral-12b-2409',
    models: ['mistral-small-latest', 'mistral-large-latest', 'pixtral-12b-2409'],
    keyUrl: 'https://console.mistral.ai/api-keys',
    keyHint: 'Ключ Mistral...',
    setupSteps: [
      'Открой console.mistral.ai -> выбери бесплатный тариф Experiment -> создай API Key.',
      'Вставь ключ в поле ниже.',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  proxyapi: {
    id: 'proxyapi',
    label: 'ProxyAPI (РФ без VPN - GPT / Claude / Gemini)',
    baseUrl: 'https://api.proxyapi.ru/openai/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    visionModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    keyUrl: 'https://proxyapi.ru',
    keyHint: 'sk-...',
    setupSteps: [
      'Открой proxyapi.ru (работает в РФ без VPN, оплата в рублях) -> создай ключ в кабинете.',
      'Вставь ключ (sk-...) в поле ниже и выбери модель (например, gpt-4o-mini).',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  vsegpt: {
    id: 'vsegpt',
    label: 'VseGPT (РФ без VPN - все модели)',
    baseUrl: 'https://api.vsegpt.ru/v1/chat/completions',
    defaultModel: 'openai/gpt-4o-mini',
    visionModel: 'openai/gpt-4o-mini',
    models: [
      'openai/gpt-4o-mini',
      'google/gemini-2.5-flash',
      'anthropic/claude-3.7-sonnet',
      'deepseek/deepseek-chat'
    ],
    keyUrl: 'https://vsegpt.ru',
    keyHint: 'sk-or-vv-...',
    setupSteps: [
      'Открой vsegpt.ru (работает в РФ без VPN) -> раздел API-ключи -> создай ключ.',
      'Вставь ключ (sk-or-vv-...) в поле ниже.',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  openai: {
    id: 'openai',
    label: 'OpenAI (прямой ключ)',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    visionModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'sk-...',
    setupSteps: [
      'Открой platform.openai.com/api-keys -> Create new secret key (API оплачивается отдельно от Plus).',
      'Вставь ключ (sk-...) в поле ниже.',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek API',
    baseUrl: 'https://api.deepseek.com/chat/completions',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyHint: 'sk-...',
    setupSteps: [
      'Открой platform.deepseek.com/api_keys -> Create new API key.',
      'Вставь ключ (sk-...) в поле ниже.',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama (Локально на ПК, без интернета и ключей)',
    baseUrl: 'http://127.0.0.1:11434/v1/chat/completions',
    defaultModel: 'qwen2.5:7b',
    models: ['qwen2.5:7b', 'llama3.1:8b', 'gemma2:9b'],
    keyUrl: 'https://ollama.com',
    keyHint: 'Ключ не нужен',
    setupSteps: [
      'Установи Ollama с ollama.com и скачай модель командой: ollama run qwen2.5:7b',
      'API-ключ не нужен - просто оставь адрес http://127.0.0.1:11434/v1/chat/completions.',
      'Нажми «↻ Загрузить модели» -> «Проверить подключение» -> «Сохранить».'
    ],
    noKeyRequired: true,
    type: 'openai-compat'
  },
  custom: {
    id: 'custom',
    label: 'Свой OpenAI-совместимый API (любой URL)',
    baseUrl: '',
    defaultModel: 'gpt-4o-mini',
    models: [],
    keyUrl: '',
    keyHint: 'API ключ (если требуется)',
    setupSteps: [
      'Впиши адрес своего OpenAI-совместимого сервера (например, LM Studio или корпоративный прокси).',
      'Укажи имя модели и ключ (если сервер его требует).',
      'Нажми «Проверить подключение» -> «Сохранить».'
    ],
    type: 'openai-compat'
  }
};

function getProviderMeta(providerId) {
  return HUD_PROVIDERS[providerId] || HUD_PROVIDERS.groq;
}

function resolveApiKey(config, providerId) {
  const keys = config.hudApiKeys || {};
  if (providerId === 'groq') return (keys.groq || config.groqApiKey || '').trim();
  if (providerId === 'gemini') return (keys.gemini || config.geminiApiKey || '').trim();
  if (providerId === 'openai') return (keys.openai || config.openaiApiKey || '').trim();
  return (keys[providerId] || '').trim();
}

function resolveModel(config, providerId, forVision = false) {
  const meta = getProviderMeta(providerId);
  const customModels = config.hudModels || {};
  const chosen = (customModels[providerId] || '').trim() || meta.defaultModel;
  if (forVision && meta.visionModel) {
    // Если текущая модель провайдера текстовая (например llama-3.3-70b на Groq), автоматически используем его Vision-модель
    if (providerId === 'groq' && !chosen.includes('llama-4')) {
      return meta.visionModel;
    }
    if (providerId === 'openrouter' && chosen.includes('deepseek')) {
      return meta.visionModel;
    }
  }
  return chosen;
}

function resolveBaseUrl(config, providerId) {
  const meta = getProviderMeta(providerId);
  if (providerId === 'custom' || providerId === 'ollama') {
    const customUrl = (config.hudCustomUrl || '').trim();
    if (customUrl) {
      if (customUrl.endsWith('/chat/completions')) return customUrl;
      return customUrl.replace(/\/+$/, '') + '/chat/completions';
    }
  }
  return meta.baseUrl;
}

function extractRateLimitHeaders(headers) {
  if (!headers || typeof headers.get !== 'function') return null;
  const pick = (name) => headers.get(name) || '';
  const data = {
    remainingRequests: pick('x-ratelimit-remaining-requests'),
    limitRequests: pick('x-ratelimit-limit-requests'),
    resetRequests: pick('x-ratelimit-reset-requests'),
    remainingTokens: pick('x-ratelimit-remaining-tokens'),
    limitTokens: pick('x-ratelimit-limit-tokens'),
    resetTokens: pick('x-ratelimit-reset-tokens'),
    remainingAudioSec: pick('x-ratelimit-remaining-audio-seconds'),
    limitAudioSec: pick('x-ratelimit-limit-audio-seconds')
  };
  const hasAny = Object.values(data).some((v) => v !== '');
  return hasAny ? data : null;
}

function buildSystemInstruction(config, relevantContext) {
  let instruction = (config.systemPrompt || '').trim();
  if (relevantContext && relevantContext.trim()) {
    instruction += `\n\n--- РЕЛЕВАНТНЫЕ МАТЕРИАЛЫ ИЗ ЗАГРУЖЕННЫХ ФАЙЛОВ ---\n${relevantContext.trim()}\n--- КОНЕЦ МАТЕРИАЛОВ ---`;
  }
  return instruction;
}

async function parseSSEStream(response, onData) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        onData(JSON.parse(payload));
      } catch {
        // Игнорируем неполные чанки
      }
    }
  }
}

async function streamGemini({ apiKey, model, systemText, history, userParts, onChunk }) {
  if (!apiKey) {
    throw new Error('Не указан ключ Google Gemini AI Studio. Открой ⚙ -> HUD и вставь ключ (либо выбери Groq, если его ключ уже есть).');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

  const contents = [];
  for (const turn of history || []) {
    if (turn.question) contents.push({ role: 'user', parts: [{ text: turn.question }] });
    if (turn.answer) contents.push({ role: 'model', parts: [{ text: turn.answer }] });
  }
  contents.push({ role: 'user', parts: userParts });

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents,
      generationConfig: { temperature: 0.35, maxOutputTokens: 750 }
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Gemini (${res.status}): ${errText.slice(0, 220)}`);
    err.status = res.status;
    throw err;
  }

  let fullText = '';
  await parseSSEStream(res, (json) => {
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (text) {
      fullText += text;
      onChunk(text, fullText);
    }
  });
  return { text: fullText, rateLimits: extractRateLimitHeaders(res.headers) };
}

async function streamOpenAICompatible({ providerId, baseUrl, apiKey, model, systemText, history, userContent, onChunk }) {
  const meta = getProviderMeta(providerId);
  if (!meta.noKeyRequired && !apiKey) {
    throw new Error(`Не указан API ключ для ${meta.label}. Открой ⚙ -> Вкладка HUD и вставь ключ (или выбери Groq / Ollama).`);
  }
  if (!baseUrl) {
    throw new Error('Не указан URL API-сервера в настройках (⚙).');
  }

  const messages = [{ role: 'system', content: systemText }];
  for (const turn of history || []) {
    if (turn.question) messages.push({ role: 'user', content: turn.question });
    if (turn.answer) messages.push({ role: 'assistant', content: turn.answer });
  }
  messages.push({ role: 'user', content: userContent });

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = 'https://ghostgpt.local';
    headers['X-Title'] = 'GhostGPT';
  }

  const res = await fetch(baseUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 0.35,
      max_tokens: 750,
      messages
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`${meta.id} (${res.status}): ${errText.slice(0, 240)}`);
    err.status = res.status;
    throw err;
  }

  let fullText = '';
  await parseSSEStream(res, (json) => {
    const delta = json?.choices?.[0]?.delta?.content || '';
    if (delta) {
      fullText += delta;
      onChunk(delta, fullText);
    }
  });
  return { text: fullText, rateLimits: extractRateLimitHeaders(res.headers) };
}

async function fetchAvailableModels(config, providerId) {
  const pid = providerId || config.hudProvider || 'groq';
  const meta = getProviderMeta(pid);
  const apiKey = resolveApiKey(config, pid);

  if (meta.type === 'gemini') {
    if (!apiKey) return meta.models || [];
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) throw new Error(`Gemini models (${res.status})`);
    const data = await res.json();
    const list = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((id) => /gemini/i.test(id) && !/embedding|aqa/i.test(id));
    return list.length ? list : meta.models;
  }

  const baseUrl = resolveBaseUrl(config, pid);
  if (!baseUrl) return meta.models || [];
  const modelsUrl = meta.modelsUrl || baseUrl.replace(/\/chat\/completions\/?$/i, '/models');

  const headers = {};
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const res = await fetch(modelsUrl, { headers });
  if (!res.ok) throw new Error(`${pid} models (${res.status})`);
  const data = await res.json();
  const rawList = Array.isArray(data.data) ? data.data : (Array.isArray(data.models) ? data.models : []);
  const filtered = rawList
    .map((m) => m.id || m.name || '')
    .filter((id) => id && !/whisper|tts|guard|safeguard|embed|moderation|audio|orpheus|playai|dall-e|image/i.test(id));

  // Приоритетные быстрые модели ставим в начало списка
  const score = (id) => {
    const l = id.toLowerCase();
    if (l.includes('gpt-oss-120b') || l.includes('gpt-oss-20b')) return 100;
    if (l.includes('llama-3.3-70b') || l.includes('llama-4')) return 95;
    if (l.includes('qwen') || l.includes('deepseek')) return 90;
    if (l.includes('gpt-4o') || l.includes('gpt-4.1') || l.includes('claude')) return 88;
    if (l.includes('llama-3.1-8b') || l.includes('mistral')) return 80;
    if (l.includes(':free')) return 85;
    return 50;
  };
  filtered.sort((a, b) => score(b) - score(a) || a.localeCompare(b));
  return filtered.length ? filtered.slice(0, 60) : (meta.models || []);
}

async function askWithText({ text, config, history = [], relevantContext = '', onChunk }) {
  const start = Date.now();
  const providerId = config.hudProvider || 'groq';
  const meta = getProviderMeta(providerId);
  const apiKey = resolveApiKey(config, providerId);
  let model = resolveModel(config, providerId, false);
  const systemText = buildSystemInstruction(config, relevantContext);

  const runOnce = async (chosenModel) => {
    if (meta.type === 'gemini') {
      return streamGemini({
        apiKey,
        model: chosenModel,
        systemText,
        history,
        userParts: [{ text }],
        onChunk: (_d, acc) => onChunk(acc)
      });
    }
    const baseUrl = resolveBaseUrl(config, providerId);
    return streamOpenAICompatible({
      providerId,
      baseUrl,
      apiKey,
      model: chosenModel,
      systemText,
      history,
      userContent: text,
      onChunk: (_d, acc) => onChunk(acc)
    });
  };

  let out = { text: '', rateLimits: null };
  let autoSwitchedModel = '';

  try {
    out = await runOnce(model);
  } catch (err) {
    if (err.status === 404 || /model_not_found|does not exist/i.test(err.message || '')) {
      const liveModels = await fetchAvailableModels(config, providerId).catch(() => []);
      const replacement = liveModels.find((m) => m !== model);
      if (replacement) {
        model = replacement;
        autoSwitchedModel = replacement;
        out = await runOnce(model);
      } else {
        throw err;
      }
    } else {
      throw err;
    }
  }

  return {
    question: text,
    answer: out.text,
    rateLimits: out.rateLimits,
    model,
    provider: providerId,
    autoSwitchedModel,
    latencyMs: Date.now() - start
  };
}

async function askWithScreenshot({ imageBase64, prompt, config, history = [], relevantContext = '', onChunk }) {
  const start = Date.now();
  const providerId = config.hudProvider || 'groq';
  const meta = getProviderMeta(providerId);
  const apiKey = resolveApiKey(config, providerId);
  const model = resolveModel(config, providerId, true);
  const systemText = buildSystemInstruction(config, relevantContext);

  const userPrompt =
    (prompt || '').trim() ||
    'Посмотри на экран (слайд, таблицу, код или задачу). Кратко объясни суть и дай 3-4 чётких тезиса для уверенного ответа.';

  let out = { text: '', rateLimits: null };
  if (meta.type === 'gemini') {
    out = await streamGemini({
      apiKey,
      model,
      systemText,
      history,
      userParts: [
        { text: userPrompt },
        { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } }
      ],
      onChunk: (_d, acc) => onChunk(acc)
    });
  } else {
    const baseUrl = resolveBaseUrl(config, providerId);
    out = await streamOpenAICompatible({
      providerId,
      baseUrl,
      apiKey,
      model,
      systemText,
      history,
      userContent: [
        { type: 'text', text: userPrompt },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}`, detail: 'high' } }
      ],
      onChunk: (_d, acc) => onChunk(acc)
    });
  }

  return {
    question: 'Анализ экрана',
    answer: out.text,
    rateLimits: out.rateLimits,
    model,
    provider: providerId,
    latencyMs: Date.now() - start
  };
}

async function testHudConnection(config) {
  const start = Date.now();
  const res = await askWithText({
    text: 'Ответь одним словом: OK',
    config,
    history: [],
    relevantContext: '',
    onChunk: () => {}
  });
  return {
    ok: true,
    latencyMs: Date.now() - start,
    model: res.model,
    provider: res.provider,
    rateLimits: res.rateLimits,
    reply: (res.answer || '').trim().slice(0, 40)
  };
}

module.exports = {
  HUD_PROVIDERS,
  getProviderMeta,
  extractRateLimitHeaders,
  fetchAvailableModels,
  askWithText,
  askWithScreenshot,
  testHudConnection
};
