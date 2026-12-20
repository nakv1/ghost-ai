// 3-е звено голосового конвейера (как в Wispr Flow / умной диктовке):
// За ~0.15с чистит сырую расшифровку от слов-паразитов, оговорок, фоновых реплик,
// исправляет транслитерацию аббревиатур (типа СХ-256 -> SHA-256) и ставит знаки препинания.

const CLEANER_SYSTEM_PROMPT = `Ты - точный редактор расшифровки речи с микрофона.
В исходном тексте могут быть опечатки распознавания, слова-паразиты ("ну", "типа", "короче", "вот", "эээ"), повторы, кашель, случайные обрывки посторонних разговоров на фоне и ошибочная кириллическая запись английских терминов/аббревиатур (например "СХ-256"/"СХА-256" -> "SHA-256", "АЕС" -> "AES", "джейсон" -> "JSON", "питон" -> "Python").
Твоя задача:
1. Выдели и оставь только основную осмысленную фразу или вопрос.
2. Убери слова-паразиты, оговорки, повторы и явно посторонние реплики с фона.
3. Исправь фонетические опечатки и верни общепринятое написание латинских аббревиатур и терминов по смыслу.
4. Правильно расставь заглавные буквы, запятые, точки и знак вопроса (если это вопрос).
5. Верни ТОЛЬКО очищенный текст - без кавычек, без пояснений и НЕ отвечай на сам вопрос.
6. Если во всём тексте нет осмысленной речи (только мусор/шум) - верни строго одно слово: EMPTY`;

// Кэш рабочей быстрой модели Groq, чтобы не упираться в 404 при смене каталога моделей
let cachedGroqFastModel = '';

function localBasicClean(rawText) {
  let text = String(rawText || '').trim();
  if (!text) return '';

  text = text
    .replace(/^(?:ээ+|мм+|аа+|ну+|типа|короче|значит|так)\s*,?\s+/iu, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';
  text = text.charAt(0).toUpperCase() + text.slice(1);

  if (!/[.?!]$/.test(text)) {
    const looksLikeQuestion = /(?<![\p{L}\p{N}])(?:что|чё|че|как|почему|зачем|где|когда|сколько|кто|какой|какая|какие|чем|отличается|объясни|объясните|расскажи|расскажите|можно ли|есть ли|what|why|how|where|when|explain)(?![\p{L}\p{N}])/iu.test(text);
    text += looksLikeQuestion ? '?' : '.';
  }
  return text;
}

async function fetchWithTimeout(url, options, timeoutMs = 2800) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function resolveGroqFastModel(apiKey, forceRefresh = false) {
  if (cachedGroqFastModel && !forceRefresh) return cachedGroqFastModel;
  try {
    const res = await fetchWithTimeout('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` }
    }, 2500);
    if (res.ok) {
      const data = await res.json();
      const ids = (data.data || [])
        .map((m) => m.id)
        .filter((id) => id && !/whisper|tts|guard|safeguard|embed|orpheus|playai|allam/i.test(id));
      // Предпочитаем самую быструю компактную текстовую модель
      const preferred = [
        'llama-3.1-8b-instant',
        'qwen/qwen3.8-27b',
        'qwen/qwen3-32b',
        'llama-3.3-70b-versatile',
        'openai/gpt-oss-20b'
      ];
      for (const p of preferred) {
        if (ids.includes(p)) {
          cachedGroqFastModel = p;
          return p;
        }
      }
      if (ids.length) {
        cachedGroqFastModel = ids[0];
        return ids[0];
      }
    }
  } catch {}
  return 'llama-3.1-8b-instant';
}

async function cleanWithOpenAICompatible({ endpoint, apiKey, model, rawText, customVocabulary }) {
  let sys = CLEANER_SYSTEM_PROMPT;
  if (customVocabulary && customVocabulary.trim()) {
    sys += `\nКлючевые термины текущего контекста (учитывай при исправлении опечаток): ${customVocabulary.trim().slice(0, 450)}`;
  }

  const body = {
    model,
    temperature: 0.0,
    max_tokens: 450,
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: rawText }
    ]
  };
  if (/gpt-oss/i.test(model)) {
    body.reasoning_effort = 'low';
  }

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  }, 3200);

  if (!res.ok) {
    const err = new Error(`Cleaner HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return (data?.choices?.[0]?.message?.content || '').trim();
}

async function cleanWithGemini({ apiKey, rawText, customVocabulary }) {
  let sys = CLEANER_SYSTEM_PROMPT;
  if (customVocabulary && customVocabulary.trim()) {
    sys += `\nКлючевые термины текущего контекста: ${customVocabulary.trim().slice(0, 450)}`;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents: [{ role: 'user', parts: [{ text: rawText }] }],
      generationConfig: { temperature: 0.0, maxOutputTokens: 220 }
    })
  }, 2800);

  if (!res.ok) {
    throw new Error(`Gemini Cleaner HTTP ${res.status}`);
  }
  const data = await res.json();
  return (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

async function cleanTranscript(rawText, { aiCleanup = true, groqApiKey = '', geminiApiKey = '', openaiApiKey = '', customVocabulary = '' } = {}) {
  const cleanRaw = String(rawText || '').trim();
  if (!cleanRaw) {
    return { text: '', rawText: '', cleanedBy: 'none', cleanMs: 0 };
  }

  if (!aiCleanup) {
    return { text: cleanRaw, rawText: cleanRaw, cleanedBy: 'off', cleanMs: 0 };
  }

  const start = Date.now();
  const groq = groqApiKey.trim();
  const gemini = geminiApiKey.trim();
  const openai = openaiApiKey.trim();

  try {
    let result = '';
    let provider = 'local';

    if (groq) {
      const model = await resolveGroqFastModel(groq, false);
      try {
        result = await cleanWithOpenAICompatible({
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: groq,
          model,
          rawText: cleanRaw,
          customVocabulary
        });
      } catch (err) {
        if (err.status === 404 || err.status === 400) {
          const freshModel = await resolveGroqFastModel(groq, true);
          result = await cleanWithOpenAICompatible({
            endpoint: 'https://api.groq.com/openai/v1/chat/completions',
            apiKey: groq,
            model: freshModel,
            rawText: cleanRaw,
            customVocabulary
          });
        } else {
          throw err;
        }
      }
      provider = 'groq';
    } else if (gemini) {
      result = await cleanWithGemini({ apiKey: gemini, rawText: cleanRaw, customVocabulary });
      provider = 'gemini';
    } else if (openai) {
      result = await cleanWithOpenAICompatible({
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: openai,
        model: 'gpt-4o-mini',
        rawText: cleanRaw,
        customVocabulary
      });
      provider = 'openai';
    } else {
      return {
        text: localBasicClean(cleanRaw),
        rawText: cleanRaw,
        cleanedBy: 'local',
        cleanMs: Date.now() - start
      };
    }

    const stripped = result.replace(/^["«]|["»]$/g, '').trim();
    // Пустой ответ API (например, reasoning-модель не уложилась в токены) НИКОГДА не должен стирать живой вопрос пользователя!
    if (!stripped) {
      return { text: localBasicClean(cleanRaw), rawText: cleanRaw, cleanedBy: 'fallback-empty', cleanMs: Date.now() - start };
    }
    if (stripped.toUpperCase() === 'EMPTY') {
      // Длинный осмысленный вопрос (>= 24 символов) не выбрасываем как шум даже при ложном EMPTY
      if (cleanRaw.length >= 24) {
        return { text: localBasicClean(cleanRaw), rawText: cleanRaw, cleanedBy: 'fallback-keep', cleanMs: Date.now() - start };
      }
      return { text: '', rawText: cleanRaw, cleanedBy: provider, cleanMs: Date.now() - start };
    }

    if (stripped.length > cleanRaw.length * 2.5 + 80) {
      return { text: localBasicClean(cleanRaw), rawText: cleanRaw, cleanedBy: 'fallback', cleanMs: Date.now() - start };
    }

    return {
      text: stripped,
      rawText: cleanRaw,
      cleanedBy: provider,
      cleanMs: Date.now() - start
    };
  } catch (err) {
    console.warn('[SpeechCleaner] Fallback to local clean:', err.message);
    return {
      text: localBasicClean(cleanRaw),
      rawText: cleanRaw,
      cleanedBy: 'fallback',
      cleanMs: Date.now() - start
    };
  }
}

module.exports = {
  cleanTranscript,
  localBasicClean
};
