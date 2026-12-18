// Умный фильтр вопросов и отсев фоновых разговоров (русский + английский)
(function (root) {
  const FILLER_PHRASES = new Set([
    'да', 'нет', 'ага', 'угу', 'ну', 'так', 'ладно', 'хорошо', 'понятно',
    'спасибо', 'пожалуйста', 'секунду', 'минутку', 'давайте', 'дальше',
    'следующий слайд', 'можно дальше', 'всё понятно', 'все понятно', 'окей', 'ок',
    'добрый день', 'здравствуйте', 'привет', 'алло', 'слышно', 'да слышно'
  ]);

  // Используем Unicode-границы (?<![\p{L}\p{N}]) ... (?![\p{L}\p{N}]), т.к. \b в JS не работает с кириллицей
  const wordRx = (alts) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${alts})(?![\\p{L}\\p{N}])`, 'iu');

  const STRONG_QUESTION_PATTERNS = [
    wordRx('что|чего|чему|чем|чём'),
    wordRx('как|какой|какая|какое|какие|каким|каких|какую|каковы'),
    wordRx('почему|зачем|отчего|из-за чего'),
    wordRx('где|куда|откуда|когда|сколько|кто|кому|кого|чей|чья'),
    wordRx('отличается|отличаются|разница|различие|различия|сравни|сравните'),
    wordRx('объясни|объясните|поясни|поясните|расскажи|расскажите'),
    wordRx('уточни|уточните|покажи|покажите|назови|назовите|приведи|приведите'),
    wordRx('подскажи|подскажите|скажи|скажите|опиши|опишите'),
    wordRx('можно ли|нужно ли|стоит ли|есть ли|будет ли|работает ли|используется ли|влияет ли|правда ли'),
    wordRx('а если|в чём|в чем|для чего|каким образом|за счёт чего|за счет чего|на основе чего'),
    wordRx('what|why|how|where|when|which|explain|compare|difference|could you|can you'),
    /\?/
  ];

  const CONTINUATION_LEAD = /^(?:а|и|но|или|то есть|в смысле|например|ещё|еще|про|по|для|при)(?![\p{L}\p{N}])/iu;
  const TOPIC_HINT_RX = new RegExp('(?<![\\p{L}\\p{N}])(?:вы|ваш|ваша|вашем|проект|модел\\p{L}*|систем\\p{L}*|данн\\p{L}*|алгоритм\\p{L}*|метод\\p{L}*|код\\p{L}*|функц\\p{L}*)', 'iu');

  class QuestionDetector {
    constructor() {
      this.recentFinal = '';
      this.recentTime = 0;
      this.lastSentNormalized = '';
      this.lastSentTime = 0;
    }

    normalize(text) {
      return String(text || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s?]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    isFiller(norm) {
      if (!norm) return true;
      if (FILLER_PHRASES.has(norm)) return true;
      const words = norm.split(' ').filter(Boolean);
      if (words.every((w) => FILLER_PHRASES.has(w))) return true;
      if (words.length < 3 && !norm.includes('?')) return true;
      if (norm.length < 13) return true;
      return false;
    }

    scoreQuestion(text) {
      const norm = this.normalize(text);
      if (this.isFiller(norm)) {
        return { isQuestion: false, score: 0, reason: 'short-or-filler' };
      }

      let score = 0;
      for (const rx of STRONG_QUESTION_PATTERNS) {
        if (rx.test(norm)) score += 1;
      }

      const words = norm.split(' ');
      if (words.length >= 5 && score >= 1) score += 1;
      if (words.length >= 8 && TOPIC_HINT_RX.test(norm) && score >= 1) {
        score += 1;
      }

      return {
        isQuestion: score >= 1,
        score,
        reason: score >= 1 ? 'question-detected' : 'background-speech'
      };
    }

    evaluateFinal(rawText, avgRms, noiseGateRms) {
      const clean = String(rawText || '').trim();
      const norm = this.normalize(clean);
      const now = Date.now();

      if (!clean) {
        return { action: 'ignore', text: clean, reason: 'empty' };
      }

      // Отсев тихих разговоров на фоне
      if (typeof noiseGateRms === 'number' && noiseGateRms > 0 && typeof avgRms === 'number' && avgRms > 0) {
        if (avgRms < noiseGateRms) {
          return { action: 'background', text: clean, reason: 'too-quiet' };
        }
      }

      // Склейка, если преподаватель сделал короткую паузу посередине вопроса
      let candidate = clean;
      if (
        this.recentFinal &&
        now - this.recentTime < 2800 &&
        (CONTINUATION_LEAD.test(norm) || this.recentFinal.split(/\s+/).length <= 4)
      ) {
        candidate = `${this.recentFinal} ${clean}`.trim();
      }

      const candNorm = this.normalize(candidate);
      if (this.isFiller(candNorm)) {
        const normWords = norm.split(' ').filter(Boolean);
        const allFillers = normWords.every((w) => FILLER_PHRASES.has(w));
        if (!FILLER_PHRASES.has(norm) && !allFillers && norm.length >= 6) {
          this.recentFinal = clean;
          this.recentTime = now;
        }
        return { action: 'ignore', text: clean, reason: 'filler' };
      }

      this.recentFinal = clean;
      this.recentTime = now;

      const evalRes = this.scoreQuestion(candidate);
      if (!evalRes.isQuestion) {
        return { action: 'heard', text: candidate, reason: evalRes.reason };
      }

      // Анти-дубль в пределах 6 секунд
      if (candNorm === this.lastSentNormalized && now - this.lastSentTime < 6000) {
        return { action: 'ignore', text: candidate, reason: 'duplicate' };
      }

      this.lastSentNormalized = candNorm;
      this.lastSentTime = now;
      this.recentFinal = '';

      const formatted = /[?!.]$/.test(candidate) ? candidate : `${candidate}?`;
      return { action: 'question', text: formatted, score: evalRes.score };
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { QuestionDetector };
  } else {
    root.GhostQuestionDetector = QuestionDetector;
  }
})(typeof window !== 'undefined' ? window : globalThis);
