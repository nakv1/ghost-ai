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
    defaultLimitHint: '~100-1000 вопр./день (беспл.)',
    models: [
      'openai/gpt-oss-120b',
      'qwen/qwen3-32b',
      'openai/gpt-oss-20b',
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'meta-llama/llama-4-scout-17b-16e-instruct'
    ],
    modelInfo: {
      'openai/gpt-oss-120b': { short: 'Для выступления (~0.7с)', role: 'Выступление', speed: '~0.7с', limitHint: '~100-1000 вопр./день', desc: 'Умная и чёткая на русском' },
      'qwen/qwen3-32b': { short: 'Русский и код (~0.6с)', role: 'Русский / код', speed: '~0.6с', limitHint: '~1000 вопр./день', desc: 'Сильна в теории и коде' },
      'openai/gpt-oss-20b': { short: 'Баланс (~0.4с)', role: 'Баланс', speed: '~0.4с', limitHint: '~100 вопр./день', desc: 'Быстрая на каждый день' },
      'llama-3.3-70b-versatile': { short: 'Универсал (~0.5с)', role: 'Универсал', speed: '~0.5с', limitHint: '~1000 вопр./день', desc: 'Надёжный запасной вариант' },
      'llama-3.1-8b-instant': { short: 'Для тестов (~0.3с)', role: 'Тесты', speed: '~0.3с', limitHint: '~14 400 вопр./день', desc: 'Огромный лимит, простая' },
      'meta-llama/llama-4-scout-17b-16e-instruct': { short: 'Скрины F9 (~0.6с)', role: 'Скрины F9', speed: '~0.6с', limitHint: '~1000 вопр./день', desc: 'Понимает слайды и фото' }
    },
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
    defaultLimitHint: '~250-1500 вопр./день (беспл.)',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    modelInfo: {
      'gemini-2.5-flash': { short: 'Выступление и F9 (~1.0с)', role: 'Выступление / F9', speed: '~1.0с', limitHint: '~250-500 вопр./день', desc: 'Быстрая, видит экран и файлы' },
      'gemini-2.5-pro': { short: 'Сложные темы (~2.0с)', role: 'Сложные темы', speed: '~2.0с', limitHint: '~50-100 вопр./день', desc: 'Максимальная глубина ответа' },
      'gemini-2.0-flash': { short: 'Для тестов (~0.7с)', role: 'Тесты / запас', speed: '~0.7с', limitHint: '~1500 вопр./день', desc: 'Большой бесплатный лимит' }
    },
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
    defaultLimitHint: '~1M ток./день (~500+ вопр.)',
    models: ['llama-3.3-70b', 'qwen-3-32b', 'llama3.1-8b'],
    modelInfo: {
      'llama-3.3-70b': { short: 'Для выступления (~0.2с)', role: 'Выступление', speed: '~0.2с', limitHint: '~500+ вопр./день', desc: 'Мгновенный ответ (1M ток.)' },
      'qwen-3-32b': { short: 'Русский и код (~0.2с)', role: 'Русский / код', speed: '~0.2с', limitHint: '~500+ вопр./день', desc: 'Сверхбыстрая на русском' },
      'llama3.1-8b': { short: 'Для тестов (~0.15с)', role: 'Тесты', speed: '~0.15с', limitHint: '~1000+ вопр./день', desc: 'Лёгкая, для прогона' }
    },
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
    defaultLimitHint: '~50 вопр./день (:free) или баланс',
    models: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemini-2.0-flash-exp:free',
      'deepseek/deepseek-chat-v3-0324:free',
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet'
    ],
    modelInfo: {
      'meta-llama/llama-3.3-70b-instruct:free': { short: 'Бесплатно (~1.2с)', role: 'Выступление', speed: '~1.2с', limitHint: '~50 вопр./день (:free)', desc: 'Бесплатная 70B без карты' },
      'google/gemini-2.0-flash-exp:free': { short: 'Скрины F9 (:free)', role: 'Скрины F9', speed: '~1.0с', limitHint: '~50 вопр./день (:free)', desc: 'Видит слайды и код' },
      'deepseek/deepseek-chat-v3-0324:free': { short: 'Русский / код (:free)', role: 'Русский / код', speed: '~1.8с', limitHint: '~50 вопр./день (:free)', desc: 'Сильна в теории и коде' },
      'openai/gpt-4o-mini': { short: 'Баланс (~0.9с)', role: 'Баланс', speed: '~0.9с', limitHint: 'По балансу (~$0.15/1M)', desc: 'Стабильно без очередей' },
      'anthropic/claude-3.5-sonnet': { short: 'Топ-качество (~1.8с)', role: 'Сложные темы', speed: '~1.8с', limitHint: 'По балансу', desc: 'Очень точные ответы' }
    },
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
    defaultLimitHint: '~500 вопр./день (беспл.)',
    models: ['mistral-small-latest', 'mistral-large-latest', 'pixtral-12b-2409'],
    modelInfo: {
      'mistral-small-latest': { short: 'Быстрая (~0.8с)', role: 'Тесты / баланс', speed: '~0.8с', limitHint: '~500 вопр./день', desc: 'Хороший русский, бесплатно' },
      'mistral-large-latest': { short: 'Для выступления (~1.4с)', role: 'Выступление', speed: '~1.4с', limitHint: '~500 вопр./день', desc: 'Глубокие ответы на русском' },
      'pixtral-12b-2409': { short: 'Скрины F9 (~1.0с)', role: 'Скрины F9', speed: '~1.0с', limitHint: '~500 вопр./день', desc: 'Понимает изображения' }
    },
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
    defaultLimitHint: 'По балансу в ₽ (без VPN)',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
    modelInfo: {
      'gpt-4o-mini': { short: 'Дешёвая (~0.9с)', role: 'Тесты / F9', speed: '~0.9с', limitHint: '~3-5 ₽ / 100 вопр.', desc: 'Оптимум цена/качество' },
      'gpt-4.1-mini': { short: 'Для выступления (~0.9с)', role: 'Выступление', speed: '~0.9с', limitHint: '~10 ₽ / 100 вопр.', desc: 'Новее и точнее 4o-mini' },
      'gpt-4o': { short: 'Топ-качество (~1.5с)', role: 'Сложные темы', speed: '~1.5с', limitHint: '~40 ₽ / 100 вопр.', desc: 'Максимум точности и F9' }
    },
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
    defaultLimitHint: 'По балансу в ₽ (без VPN)',
    models: [
      'openai/gpt-4o-mini',
      'google/gemini-2.5-flash',
      'anthropic/claude-3.7-sonnet',
      'deepseek/deepseek-chat'
    ],
    modelInfo: {
      'openai/gpt-4o-mini': { short: 'Дешёвая (~0.9с)', role: 'Тесты / F9', speed: '~0.9с', limitHint: '~5 ₽ / 100 вопр.', desc: 'Быстрая и недорогая' },
      'google/gemini-2.5-flash': { short: 'Баланс (~1.0с)', role: 'Выступление', speed: '~1.0с', limitHint: '~6 ₽ / 100 вопр.', desc: 'Быстрая, видит экран' },
      'anthropic/claude-3.7-sonnet': { short: 'Топ-качество (~1.8с)', role: 'Сложные темы', speed: '~1.8с', limitHint: 'По балансу', desc: 'Очень сильные ответы' },
      'deepseek/deepseek-chat': { short: 'Русский / код (~1.3с)', role: 'Русский / код', speed: '~1.3с', limitHint: '~4 ₽ / 100 вопр.', desc: 'Отлична для кода и теории' }
    },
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
    defaultLimitHint: 'По балансу API (отдельно от Plus)',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
    modelInfo: {
      'gpt-4o-mini': { short: 'Дешёвая (~0.8с)', role: 'Тесты / F9', speed: '~0.8с', limitHint: 'По балансу (~$0.15/1M)', desc: 'Быстрая и экономичная' },
      'gpt-4.1-mini': { short: 'Для выступления (~0.9с)', role: 'Выступление', speed: '~0.9с', limitHint: 'По балансу (~$0.40/1M)', desc: 'Точная и быстрая' },
      'gpt-4o': { short: 'Топ-качество (~1.4с)', role: 'Сложные темы', speed: '~1.4с', limitHint: 'По балансу (~$2.50/1M)', desc: 'Максимум качества' }
    },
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
    defaultLimitHint: 'По балансу (дёшево)',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    modelInfo: {
      'deepseek-chat': { short: 'Для выступления (~1.2с)', role: 'Выступление', speed: '~1.2с', limitHint: 'По балансу (~$0.27/1M)', desc: 'Отлично знает русский и код' },
      'deepseek-reasoner': { short: 'Думающая (~3-5с)', role: 'Сложные задачи', speed: '~3-5с', limitHint: 'По балансу', desc: 'Для трудных задач, медленнее' }
    },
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
    defaultLimitHint: 'Безлимит (на твоём ПК)',
    models: ['qwen2.5:7b', 'llama3.1:8b', 'gemma2:9b'],
    modelInfo: {
      'qwen2.5:7b': { short: 'Русский и код (оффлайн)', role: 'Выступление', speed: 'От ПК', limitHint: 'Безлимит (локально)', desc: 'Лучший локальный русский' },
      'llama3.1:8b': { short: 'Универсал (оффлайн)', role: 'Баланс', speed: 'От ПК', limitHint: 'Безлимит (локально)', desc: 'Быстрая оффлайн-модель' },
      'gemma2:9b': { short: 'Теория (оффлайн)', role: 'Теория', speed: 'От ПК', limitHint: 'Безлимит (локально)', desc: 'Хорошо объясняет понятия' }
    },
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
    defaultLimitHint: 'Лимиты твоего сервера',
    models: [],
    modelInfo: {},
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

function getModelInfo(providerId, modelId) {
  const meta = getProviderMeta(providerId);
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

function formatModelOptionLabel(providerId, modelId) {
  const id = String(modelId || '').trim();
  if (!id) return '';
  const cleanName = id.replace(/^[^/]+\//, '');
  const info = getModelInfo(providerId, id);
  return info.short ? `${cleanName} - ${info.short}` : cleanName;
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
  instruction += '\nЕсли вопрос касается общей теории или другой темы (включая фонетическую запись терминов вроде «модели оси» = «модели OSI») и не связан с загруженными файлами - НЕ пиши «в материалах нет информации», сразу отвечай по сути из общих знаний.';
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
    if (l.includes('allam')) return 5;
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

function isRetryableModelError(err) {
  if (!err) return false;
  const st = Number(err.status) || 0;
  const msg = String(err.message || '');
  return (
    st === 404 ||
    st === 429 ||
    st === 503 ||
    /model_not_found|does not exist|rate_limit|rate limit|quota|too many requests|overloaded|capacity/i.test(msg)
  );
}

function isRateLimitError(err) {
  if (!err) return false;
  const st = Number(err.status) || 0;
  const msg = String(err.message || '');
  return st === 429 || /rate_limit|rate limit|quota|too many requests/i.test(msg);
}

function sortFallbackCandidates(models) {
  // Исключаем узкоязычные модели (вроде allam-2-7b), если есть обычные рабочие модели
  const nonSpecialty = models.filter((m) => !/allam/i.test(String(m || '')));
  const pool = nonSpecialty.length ? nonSpecialty : models;

  // Для резервного переключения сначала пробуем лёгкие и средние модели, чтобы не сжигать токены самой тяжёлой (120b)
  const weight = (id) => {
    const l = String(id || '').toLowerCase();
    if (/allam/.test(l)) return 999;
    if (/vision|scout|maverick|pixtral/.test(l)) return 90;
    if (/instant|mini|flash-lite|nano|(?:^|[-_:.])(?:3b|7b|8b|9b)\b/.test(l)) return 10;
    if (/gpt-oss-20b|flash\b|small/.test(l)) return 20;
    if (/(?:^|[-_:.])(?:27b|32b)\b/.test(l)) return 30;
    if (/(?:^|[-_:.])70b\b/.test(l)) return 40;
    if (/(?:^|[-_:.])120b\b|\bpro\b|large|sonnet|reasoner/.test(l)) return 60;
    return 35;
  };
  return [...pool].sort((a, b) => weight(a) - weight(b) || a.localeCompare(b));
}

async function askWithText({ text, config, history = [], relevantContext = '', onChunk }) {
  const start = Date.now();
  let providerId = config.hudProvider || 'groq';
  let model = resolveModel(config, providerId, false);
  const systemText = buildSystemInstruction(config, relevantContext);
  const allowAutoFailover = config.hudAutoFailover !== false;

  const runWith = async (pid, chosenModel) => {
    const pMeta = getProviderMeta(pid);
    const pKey = resolveApiKey(config, pid);
    if (pMeta.type === 'gemini') {
      return streamGemini({
        apiKey: pKey,
        model: chosenModel,
        systemText,
        history,
        userParts: [{ text }],
        onChunk: (_d, acc) => onChunk(acc)
      });
    }
    const baseUrl = resolveBaseUrl(config, pid);
    return streamOpenAICompatible({
      providerId: pid,
      baseUrl,
      apiKey: pKey,
      model: chosenModel,
      systemText,
      history,
      userContent: text,
      onChunk: (_d, acc) => onChunk(acc)
    });
  };

  let out = { text: '', rateLimits: null };
  let autoSwitchedModel = '';
  let autoSwitchedProvider = '';
  let autoSwitchReason = '';

  try {
    out = await runWith(providerId, model);
  } catch (err) {
    if (!allowAutoFailover || !isRetryableModelError(err)) {
      if (isRateLimitError(err)) {
        throw new Error(`Лимит запросов/токенов для ${model.replace(/^[^/]+\//, '')} исчерпан (429). Выбери другую модель или включи автопереключение в ⚙ -> HUD / API.`);
      }
      if (Number(err.status) === 404 || /model_not_found|does not exist/i.test(String(err.message || ''))) {
        throw new Error(`Модель ${model.replace(/^[^/]+\//, '')} недоступна на текущем ключе (404). Нажми «↻ Загрузить модели» в ⚙ -> HUD / API.`);
      }
      throw err;
    }
    const reason = isRateLimitError(err) ? 'rate-limit' : 'not-found';
    let recovered = false;

    // 1. Сначала пробуем до 3 запасных моделей у того же провайдера (от лёгких к тяжёлым!)
    const liveModels = await fetchAvailableModels(config, providerId).catch(() => []);
    const basePool = liveModels.length ? liveModels : (getProviderMeta(providerId).models || []);
    const candidates = sortFallbackCandidates(
      Array.from(new Set(basePool)).filter((m) => m && m !== model)
    );

    for (const altModel of candidates.slice(0, 3)) {
      try {
        out = await runWith(providerId, altModel);
        model = altModel;
        autoSwitchedModel = altModel;
        autoSwitchReason = reason;
        recovered = true;
        break;
      } catch (altErr) {
        if (!isRetryableModelError(altErr)) throw altErr;
      }
    }

    // 2. Если у провайдера кончились лимиты на всех моделях - автоматически пробуем другой настроенный провайдер с ключом
    if (!recovered) {
      const backupProviders = ['groq', 'gemini', 'cerebras', 'openrouter', 'mistral', 'proxyapi', 'vsegpt', 'openai', 'deepseek']
        .filter((pid) => pid !== providerId && Boolean(resolveApiKey(config, pid)));

      for (const bPid of backupProviders) {
        const bModel = resolveModel(config, bPid, false);
        try {
          out = await runWith(bPid, bModel);
          providerId = bPid;
          model = bModel;
          autoSwitchedProvider = bPid;
          autoSwitchedModel = bModel;
          autoSwitchReason = reason;
          recovered = true;
          break;
        } catch {
          // Пробуем следующий запасной провайдер
        }
      }
    }

    if (!recovered) throw err;
  }

  return {
    question: text,
    answer: out.text,
    rateLimits: out.rateLimits,
    model,
    provider: providerId,
    autoSwitchedModel,
    autoSwitchedProvider,
    autoSwitchReason,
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
  getModelInfo,
  formatModelOptionLabel,
  sortFallbackCandidates,
  extractRateLimitHeaders,
  isRetryableModelError,
  isRateLimitError,
  fetchAvailableModels,
  askWithText,
  askWithScreenshot,
  testHudConnection
};
