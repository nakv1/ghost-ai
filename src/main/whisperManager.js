const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { app } = require('electron');

const MODEL_LABELS = {
  'ggml-base-q5_1.bin': 'Whisper Base (0.6с)',
  'ggml-small-q5_1.bin': 'Whisper Small (точнее)',
  'ggml-large-v3-turbo-q5_0.bin': 'Whisper v3 Turbo q5',
  'ggml-large-v3-turbo.bin': 'Whisper v3 Turbo Full'
};

const WHISPER_HALLUCINATIONS = [
  'субтитры сделал',
  'субтитры подогнал',
  'субтитры создавал',
  'редактор субтитров',
  'корректор',
  'продолжение следует',
  'подписывайтесь на канал',
  'спасибо за просмотр',
  'благодарю за внимание',
  'thank you for watching',
  'thanks for watching',
  'amara.org',
  'dimatorzok'
];

function cleanWhisperText(raw) {
  let text = String(raw || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const lower = text.toLowerCase();
  if (lower.length < 3) return '';
  for (const h of WHISPER_HALLUCINATIONS) {
    if (lower.includes(h)) return '';
  }
  if (/^[.,!?\-–—\s]+$/.test(text)) return '';
  return text;
}

class WhisperManager {
  constructor(options = {}) {
    this.port = options.port || 8178;
    this.proc = null;
    this.currentModelFile = '';
    this.status = 'stopped';
    this.lastError = '';
    this.startPromise = null;
    this.onStatusChange = () => {};
  }

  getBinDir() {
    if (app.isPackaged) {
      const resBin = path.join(process.resourcesPath, 'bin', 'whisper', 'Release');
      if (fs.existsSync(resBin)) return resBin;
    }
    return path.join(__dirname, '../../bin/whisper/Release');
  }

  getServerExePath() {
    return path.join(this.getBinDir(), 'whisper-server.exe');
  }

  getModelsDir() {
    if (app.isPackaged) {
      const resModels = path.join(process.resourcesPath, 'models');
      if (fs.existsSync(resModels)) return resModels;
    }
    return path.join(__dirname, '../../models');
  }

  getUserModelsDir() {
    try {
      return path.join(app.getPath('userData'), 'models');
    } catch {
      return this.getModelsDir();
    }
  }

  listModels() {
    const dirs = [this.getModelsDir(), this.getUserModelsDir()];
    const seen = new Set();
    const list = [];
    for (const dir of dirs) {
      if (!dir || !fs.existsSync(dir)) continue;
      const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.bin'));
      for (const file of files) {
        if (seen.has(file)) continue;
        const full = path.join(dir, file);
        const stat = fs.statSync(full);
        const sizeMB = Math.round(stat.size / (1024 * 1024));
        if (sizeMB < 15) continue;
        seen.add(file);
        list.push({
          id: file,
          label: MODEL_LABELS[file] || file.replace(/^ggml-|\.bin$/g, ''),
          sizeMB,
          path: full
        });
      }
    }
    list.sort((a, b) => a.sizeMB - b.sizeMB);
    return list;
  }

  async downloadSmallModel(onProgress) {
    const modelFile = 'ggml-small-q5_1.bin';
    if (this.listModels().some((m) => m.id === modelFile)) {
      return { ok: true, alreadyExists: true, state: this.getState() };
    }

    const url = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin';
    const targetDir = this.getUserModelsDir();
    fs.mkdirSync(targetDir, { recursive: true });
    const destPath = path.join(targetDir, modelFile);
    const partPath = `${destPath}.part`;

    const res = await fetch(url, {
      headers: { 'User-Agent': 'GhostAI/1.0' }
    });
    if (!res.ok || !res.body) {
      throw new Error(`Ошибка загрузки модели (${res.status})`);
    }

    const totalBytes = Number(res.headers.get('content-length')) || 190000000;
    let downloaded = 0;
    const out = fs.createWriteStream(partPath);
    const reader = res.body.getReader();

    try {
      let lastEmit = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        downloaded += value.byteLength;
        if (!out.write(Buffer.from(value))) {
          await new Promise((r) => out.once('drain', r));
        }
        const now = Date.now();
        if (now - lastEmit >= 120) {
          lastEmit = now;
          if (onProgress) {
            onProgress({
              percent: Math.min(99, Math.round((downloaded / totalBytes) * 100)),
              downloadedMB: Number((downloaded / (1024 * 1024)).toFixed(1)),
              totalMB: Number((totalBytes / (1024 * 1024)).toFixed(1))
            });
          }
        }
      }
      await new Promise((resolve, reject) => {
        out.end((err) => (err ? reject(err) : resolve()));
      });
    } catch (err) {
      try { out.destroy(); } catch {}
      try { fs.unlinkSync(partPath); } catch {}
      throw err;
    }

    if (downloaded < 50 * 1024 * 1024) {
      try { fs.unlinkSync(partPath); } catch {}
      throw new Error('Файл модели скачался не полностью - попробуй ещё раз.');
    }

    try { if (fs.existsSync(destPath)) fs.unlinkSync(destPath); } catch {}
    fs.renameSync(partPath, destPath);

    if (onProgress) {
      onProgress({
        percent: 100,
        downloadedMB: Number((downloaded / (1024 * 1024)).toFixed(1)),
        totalMB: Number((downloaded / (1024 * 1024)).toFixed(1))
      });
    }

    return { ok: true, alreadyExists: false, state: this.getState() };
  }

  setStatus(status, extra = '') {
    this.status = status;
    this.lastError = status === 'error' ? extra : '';
    this.onStatusChange({
      status: this.status,
      modelFile: this.currentModelFile,
      error: this.lastError
    });
  }

  getState() {
    return {
      status: this.status,
      modelFile: this.currentModelFile,
      error: this.lastError,
      models: this.listModels()
    };
  }

  async stop() {
    this.startPromise = null;
    if (this.proc) {
      const p = this.proc;
      this.proc = null;
      try { p.kill('SIGTERM'); } catch {}
      await new Promise((r) => setTimeout(r, 200));
      try { if (!p.killed) p.kill('SIGKILL'); } catch {}
    }
    this.currentModelFile = '';
    this.setStatus('stopped');
  }

  async ensureStarted(modelFile) {
    const models = this.listModels();
    if (!models.length) {
      this.setStatus('error', 'В папке models/ не найдено моделей Whisper (.bin)');
      throw new Error(this.lastError);
    }

    const chosen = models.find((m) => m.id === modelFile) ||
      models.find((m) => m.id === 'ggml-base-q5_1.bin') ||
      models[0];

    if (this.proc && this.status === 'ready' && this.currentModelFile === chosen.id) {
      return chosen;
    }
    if (this.startPromise && this.currentModelFile === chosen.id) {
      return this.startPromise;
    }

    await this.stop();

    const exe = this.getServerExePath();
    if (!fs.existsSync(exe)) {
      this.setStatus('error', 'Не найден whisper-server.exe');
      throw new Error(this.lastError);
    }

    this.currentModelFile = chosen.id;
    this.setStatus('starting');

    const cpuCount = os.cpus().length || 4;
    const threads = Math.max(4, Math.min(8, Math.floor(cpuCount * 0.7)));

    // 100% универсальные аргументы - никакой привязки к конкретной теме
    const args = [
      '--host', '127.0.0.1',
      '--port', String(this.port),
      '--model', chosen.path,
      '--threads', String(threads),
      '--best-of', '1',
      '--beam-size', '1',
      '--language', 'ru',
      '--no-timestamps',
      '--suppress-nst',
      '--no-fallback',
      '--flash-attn'
    ];

    this.startPromise = new Promise((resolve, reject) => {
      let stderrTail = '';
      const child = spawn(exe, args, {
        cwd: this.getBinDir(),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });
      this.proc = child;

      child.stderr.on('data', (chunk) => {
        stderrTail = (stderrTail + chunk.toString('utf8')).slice(-600);
      });

      child.on('exit', (code) => {
        if (this.proc === child) {
          this.proc = null;
          if (this.status === 'starting') {
            this.setStatus('error', `whisper-server код ${code}: ${stderrTail.slice(-180)}`);
            reject(new Error(this.lastError));
          } else if (this.status === 'ready') {
            this.setStatus('stopped');
          }
        }
      });

      child.on('error', (err) => {
        this.setStatus('error', `Ошибка запуска whisper-server: ${err.message}`);
        reject(err);
      });

      const deadline = Date.now() + 20000;
      const poll = async () => {
        if (this.proc !== child) return;
        try {
          const res = await fetch(`http://127.0.0.1:${this.port}/health`);
          if (res.ok) {
            this.setStatus('ready');
            resolve(chosen);
            return;
          }
        } catch {}
        if (Date.now() > deadline) {
          this.setStatus('error', 'Таймаут запуска модели Whisper');
          reject(new Error(this.lastError));
          return;
        }
        setTimeout(poll, 150);
      };
      setTimeout(poll, 150);
    });

    try {
      return await this.startPromise;
    } finally {
      this.startPromise = null;
    }
  }

  async transcribeWav(wavBuffer, { modelFile, groqApiKey, openaiApiKey, customVocabulary = '' }) {
    const start = Date.now();
    const vocabPrompt = String(customVocabulary || '').trim().slice(0, 350);

    if (modelFile === 'groq-whisper' || modelFile === 'groq-whisper-v3' || modelFile === 'openai-whisper') {
      const isGroq = modelFile === 'groq-whisper' || modelFile === 'groq-whisper-v3';
      const key = (isGroq ? groqApiKey : openaiApiKey || '').trim();
      if (!key) {
        throw new Error(
          isGroq
            ? 'Для Groq Whisper вставь бесплатный Groq ключ в Настройках (⚙).'
            : 'Для OpenAI Whisper вставь OpenAI API ключ в Настройках (⚙).'
        );
      }

      const url = isGroq
        ? 'https://api.groq.com/openai/v1/audio/transcriptions'
        : 'https://api.openai.com/v1/audio/transcriptions';

      const callCloudStt = async (targetModelId) => {
        const form = new FormData();
        form.append('file', new Blob([wavBuffer], { type: 'audio/wav' }), 'audio.wav');
        const cloudModel =
          targetModelId === 'groq-whisper-v3'
            ? 'whisper-large-v3'
            : isGroq
              ? 'whisper-large-v3-turbo'
              : 'whisper-1';
        form.append('model', cloudModel);
        form.append('temperature', '0');
        // Не ставим жёсткое language='ru' для облачного Whisper v3, чтобы латинские аббревиатуры (SHA-256, AES, HTTP) не превращались в кириллицу (СХ-256)
        const hint = vocabPrompt
          ? `Русская речь с техническими терминами: ${vocabPrompt}`
          : 'Русская речь с возможными английскими терминами и аббревиатурами (например, API, HTTP, SHA-256, JSON, SQL).';
        form.append('prompt', hint);

        const res = await fetch(url, {
          method: 'POST',
          headers: { Authorization: `Bearer ${key}` },
          body: form
        });
        if (!res.ok) {
          const err = await res.text().catch(() => '');
          const e = new Error(`Cloud STT (${res.status}): ${err.slice(0, 160)}`);
          e.status = res.status;
          throw e;
        }
        const data = await res.json();
        const pick = (n) => res.headers.get(n) || '';
        const rl = {
          remainingRequests: pick('x-ratelimit-remaining-requests'),
          limitRequests: pick('x-ratelimit-limit-requests'),
          resetRequests: pick('x-ratelimit-reset-requests'),
          remainingAudioSec: pick('x-ratelimit-remaining-audio-seconds'),
          limitAudioSec: pick('x-ratelimit-limit-audio-seconds')
        };
        const hasRl = Object.values(rl).some((v) => v !== '');
        return {
          text: cleanWhisperText(data.text || ''),
          latencyMs: Date.now() - start,
          modelId: targetModelId,
          rateLimits: hasRl ? rl : null
        };
      };

      try {
        return await callCloudStt(modelFile);
      } catch (err) {
        // При 429 (кончился лимит Groq Whisper) сначала пробуем вторую модель Groq (у v3 и v3-turbo раздельные квоты), а потом оффлайн Whisper Base!
        if (isGroq && (err.status === 429 || /rate_limit|429/i.test(err.message || ''))) {
          const altId = modelFile === 'groq-whisper' ? 'groq-whisper-v3' : 'groq-whisper';
          try {
            const altRes = await callCloudStt(altId);
            return { ...altRes, fallbackUsed: altId };
          } catch {
            // Оба облачных Groq на лимите -> бесшовно переходим на встроенный оффлайн Whisper Base!
            if (this.listModels().length) {
              const localRes = await this.transcribeWav(wavBuffer, {
                modelFile: 'ggml-base-q5_1.bin',
                groqApiKey,
                openaiApiKey,
                customVocabulary
              });
              return { ...localRes, fallbackUsed: localRes.modelId };
            }
          }
        }
        throw err;
      }
    }

    const chosen = await this.ensureStarted(modelFile);
    const form = new FormData();
    form.append('file', new Blob([wavBuffer], { type: 'audio/wav' }), 'audio.wav');
    form.append('temperature', '0.0');
    form.append('response_format', 'json');
    if (vocabPrompt) {
      form.append('prompt', vocabPrompt);
    }

    const res = await fetch(`http://127.0.0.1:${this.port}/inference`, {
      method: 'POST',
      body: form
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`whisper-server (${res.status}): ${errText.slice(0, 160)}`);
    }
    const data = await res.json();
    return {
      text: cleanWhisperText(data.text || ''),
      latencyMs: Date.now() - start,
      modelId: chosen.id
    };
  }
}

module.exports = {
  WhisperManager,
  cleanWhisperText
};
