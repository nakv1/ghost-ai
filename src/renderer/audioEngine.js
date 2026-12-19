// Чистый аудио-движок без перегруза:
// - Режим "Клавиша" (F8 / Num*): старт -> запись -> стоп -> мгновенная отправка; F10 / Num- -> отмена
// - Режим "Авто": ловит фразы по паузе; при выключении аккуратно дорабатывает текущую фразу
// - Опциональный потоковый режим "Deepgram Live" (WebSocket, живой онлайн-набор слов прямо в строке!)

function downsampleFloat32(input, inputRate, targetRate) {
  if (inputRate === targetRate) return input;
  const ratio = inputRate / targetRate;
  const newLen = Math.round(input.length / ratio);
  const result = new Float32Array(newLen);
  let offsetResult = 0;
  let offsetInput = 0;
  while (offsetResult < result.length) {
    const nextOffsetInput = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetInput; i < nextOffsetInput && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetInput = nextOffsetInput;
  }
  return result;
}

function floatToPcm16(samples) {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

function trimSilenceBothEnds(samples, sampleRate, threshold = 0.006) {
  const frameSize = Math.floor(sampleRate * 0.04);
  let startIdx = 0;
  let endIdx = samples.length;

  for (let i = 0; i < samples.length; i += frameSize) {
    let sum = 0;
    const end = Math.min(i + frameSize, samples.length);
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    if (Math.sqrt(sum / Math.max(1, end - i)) >= threshold) {
      startIdx = Math.max(0, i - Math.floor(sampleRate * 0.18));
      break;
    }
  }

  for (let i = samples.length - frameSize; i > startIdx; i -= frameSize) {
    let sum = 0;
    const end = Math.min(i + frameSize, samples.length);
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    if (Math.sqrt(sum / Math.max(1, end - i)) >= threshold) {
      endIdx = Math.min(samples.length, end + Math.floor(sampleRate * 0.16));
      break;
    }
  }

  return samples.subarray(startIdx, Math.max(startIdx + 1, endIdx));
}

function normalizeSoftVoice(samples, enabled = true) {
  if (!enabled || !samples || !samples.length) return samples;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  // Громкий голос (> 0.35) не трогаем вообще; тихий голос (0.005..0.35) мягко поднимаем до 0.65 (макс x5.5) без усиления шума толпы
  if (peak < 0.005 || peak >= 0.35) return samples;
  const gain = Math.min(5.5, 0.65 / peak);
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = Math.max(-0.98, Math.min(0.98, samples[i] * gain));
  }
  return out;
}

function encodeWav16kMono(samples, sampleRate = 16000) {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

class GhostAudioEngine {
  constructor({ onLevel, onStateChange, onAudioReady, onLiveInterim, onLiveFinal, onError }) {
    this.onLevel = onLevel || (() => {});
    this.onStateChange = onStateChange || (() => {});
    this.onAudioReady = onAudioReady || (() => {});
    this.onLiveInterim = onLiveInterim || (() => {});
    this.onLiveFinal = onLiveFinal || (() => {});
    this.onError = onError || (() => {});

    this.targetRate = 16000;
    this.preRollSamples = Math.floor(this.targetRate * 0.45);
    this.preRollRing = new Float32Array(this.preRollSamples);
    this.preRollPos = 0;
    this.preRollFilled = 0;

    this.sourceMode = 'mic';
    this.listenMode = 'hotkey'; // 'hotkey' | 'auto'
    this.sttEngine = 'ggml-base-q5_1.bin'; // или 'deepgram-live'
    this.deepgramApiKey = '';
    this.micDeviceId = 'default';
    this.micAgc = false;
    this.whisperBoost = true;
    this.noiseGateRms = 0.015;
    this.vadSilenceMs = 1050;

    this.isStreamOpen = false;
    this.audioCtx = null;
    this.processorNode = null;
    this.silentGain = null;
    this.rawStreams = [];

    // Запись по клавише
    this.isRecording = false;
    this.recChunks = [];
    this.recStartMs = 0;
    this.recTimer = null;

    // Авто-режим + адаптивный уровень шума комнаты
    this.autoRunning = false;
    this.autoSpeaking = false;
    this.voicePendingSince = 0;
    this.speechStartMs = 0;
    this.lastVoiceMs = 0;
    this.autoChunks = [];
    this.autoPeakRms = 0;
    this.rmsHistory = [];
    this.noiseFloorRms = 0;
    this.activeStartThresh = 0.015;

    // Deepgram Live WebSocket
    this.dgSocket = null;
    this.dgFinalBuffer = '';
    this.dgInterim = '';
    this.dgStartMs = 0;
  }

  isDeepgramMode() {
    return this.sttEngine === 'deepgram-live';
  }

  pushPreRoll(samples) {
    for (let i = 0; i < samples.length; i++) {
      this.preRollRing[this.preRollPos] = samples[i];
      this.preRollPos = (this.preRollPos + 1) % this.preRollSamples;
    }
    this.preRollFilled = Math.min(this.preRollSamples, this.preRollFilled + samples.length);
  }

  readPreRoll() {
    if (this.preRollFilled < 200) return null;
    const out = new Float32Array(this.preRollFilled);
    const start = (this.preRollPos - this.preRollFilled + this.preRollSamples) % this.preRollSamples;
    const first = Math.min(this.preRollFilled, this.preRollSamples - start);
    out.set(this.preRollRing.subarray(start, start + first), 0);
    if (first < this.preRollFilled) {
      out.set(this.preRollRing.subarray(0, this.preRollFilled - first), first);
    }
    return out;
  }

  concatChunks(chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Float32Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }

  async acquireStreams() {
    const streams = [];
    if (this.sourceMode === 'mic' || this.sourceMode === 'both') {
      // В режиме Клавиша (ручной старт/стоп по F8) используем нативный голосовой тракт Chromium (как микрофон в ChatGPT: AGC + шумодав),
      // чтобы уверенно ловить даже сверхтихий шёпот и ближний голос на фоне шума!
      // В режиме Авто держим AGC выключенным (если не включён в ⚙), чтобы не подтягивать чужие голоса в паузах.
      const useAutoGain = this.listenMode === 'hotkey' || Boolean(this.micAgc);
      try {
        const audioConstraints = {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: useAutoGain,
          channelCount: 1
        };
        if (this.micDeviceId && this.micDeviceId !== 'default') {
          audioConstraints.deviceId = { exact: this.micDeviceId };
        }
        const mic = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
        streams.push(mic);
        this.rawStreams.push(mic);
      } catch (err) {
        if (this.micDeviceId && this.micDeviceId !== 'default') {
          try {
            const fallbackMic = await navigator.mediaDevices.getUserMedia({
              audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: useAutoGain, channelCount: 1 },
              video: false
            });
            streams.push(fallbackMic);
            this.rawStreams.push(fallbackMic);
          } catch (err2) {
            if (this.sourceMode === 'mic') throw new Error('Нет доступа к микрофону: ' + (err2.message || err2));
          }
        } else if (this.sourceMode === 'mic') {
          throw new Error('Нет доступа к микрофону: ' + (err.message || err));
        }
      }
    }

    if (this.sourceMode === 'system' || this.sourceMode === 'both') {
      try {
        const disp = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        disp.getVideoTracks().forEach((t) => t.stop());
        const aTracks = disp.getAudioTracks();
        if (!aTracks.length) throw new Error('Системный звук звонка не найден.');
        const sys = new MediaStream(aTracks);
        streams.push(sys);
        this.rawStreams.push(disp);
        this.rawStreams.push(sys);
      } catch (err) {
        if (this.sourceMode === 'system') throw new Error('Не удалось захватить системный звук: ' + (err.message || err));
      }
    }

    if (!streams.length) throw new Error('Не удалось подключить источник звука.');
    return streams;
  }

  openDeepgramSocket(mode) {
    return new Promise((resolve, reject) => {
      const key = (this.deepgramApiKey || '').trim();
      if (!key) {
        reject(new Error('Для Deepgram Live (онлайн-поток слов) вставь бесплатный Deepgram API ключ в ⚙ (console.deepgram.com, $200 бесплатно).'));
        return;
      }
      const url = 'wss://api.deepgram.com/v1/listen?model=nova-2&language=multi&smart_format=true&interim_results=true&punctuate=true&endpointing=650&encoding=linear16&sample_rate=16000';
      const ws = new WebSocket(url, ['token', key]);
      this.dgSocket = ws;
      this.dgFinalBuffer = '';
      this.dgInterim = '';
      this.dgStartMs = Date.now();

      const timer = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          try { ws.close(); } catch {}
          reject(new Error('Таймаут подключения к Deepgram Live'));
        }
      }, 6000);

      ws.onopen = () => {
        clearTimeout(timer);
        resolve(ws);
      };

      ws.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Ошибка подключения к Deepgram Live (проверь ключ или интернет)'));
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          const alt = msg?.channel?.alternatives?.[0];
          if (!alt) return;
          const chunkText = (alt.transcript || '').trim();
          if (!chunkText) return;

          if (msg.is_final) {
            this.dgFinalBuffer = (this.dgFinalBuffer + ' ' + chunkText).trim();
            this.dgInterim = '';
            this.onLiveInterim(this.dgFinalBuffer);

            // В режиме Авто отправляем фразу сразу как Deepgram увидел конец высказывания (speech_final)
            if (mode === 'auto' && msg.speech_final && this.dgFinalBuffer.length >= 4) {
              const phrase = this.dgFinalBuffer;
              this.dgFinalBuffer = '';
              this.onLiveFinal({ text: phrase, mode: 'auto', latencyMs: 250 });
            }
          } else {
            this.dgInterim = chunkText;
            this.onLiveInterim((this.dgFinalBuffer + ' ' + chunkText).trim());
          }
        } catch {}
      };
    });
  }

  closeDeepgramSocket() {
    if (this.dgSocket) {
      const ws = this.dgSocket;
      this.dgSocket = null;
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'CloseStream' }));
        }
        ws.close();
      } catch {}
    }
  }

  async openStream() {
    if (this.isStreamOpen && this.audioCtx && this.audioCtx.state !== 'closed') {
      if (this.audioCtx.state === 'suspended') await this.audioCtx.resume();
      return true;
    }

    await this.closeStream();
    const streams = await this.acquireStreams();

    try {
      this.audioCtx = new AudioContext({ sampleRate: this.targetRate });
    } catch {
      this.audioCtx = new AudioContext();
    }
    if (this.audioCtx.state === 'suspended') await this.audioCtx.resume();

    const actualRate = this.audioCtx.sampleRate;
    const highpass = this.audioCtx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 80;
    highpass.Q.value = 0.7;

    this.processorNode = this.audioCtx.createScriptProcessor(4096, 1, 1);
    this.silentGain = this.audioCtx.createGain();
    this.silentGain.gain.value = 0;

    for (const st of streams) {
      const src = this.audioCtx.createMediaStreamSource(st);
      src.connect(highpass);
    }
    highpass.connect(this.processorNode);
    this.processorNode.connect(this.silentGain);
    this.silentGain.connect(this.audioCtx.destination);

    this.preRollPos = 0;
    this.preRollFilled = 0;

    this.processorNode.onaudioprocess = (ev) => {
      if (!this.isStreamOpen) return;
      const raw = ev.inputBuffer.getChannelData(0);
      const pcm16k = downsampleFloat32(raw, actualRate, this.targetRate);

      let sumSq = 0;
      for (let i = 0; i < pcm16k.length; i++) sumSq += pcm16k[i] * pcm16k[i];
      const rms = Math.sqrt(sumSq / pcm16k.length);

      if (this.autoRunning && this.listenMode === 'auto' && !(this.dgSocket && this.dgSocket.readyState === WebSocket.OPEN)) {
        this.processAutoVad(pcm16k, rms);
        this.onLevel(rms, this.activeStartThresh);
        return;
      }

      this.onLevel(rms, this.noiseGateRms);

      // Потоковая отправка в Deepgram Live WebSocket
      if (this.dgSocket && this.dgSocket.readyState === WebSocket.OPEN) {
        const pcm16 = floatToPcm16(pcm16k);
        try {
          this.dgSocket.send(pcm16.buffer);
        } catch {}
        return;
      }

      if (this.isRecording) {
        this.recChunks.push(new Float32Array(pcm16k));
        if (Date.now() - this.recStartMs >= 45000) {
          this.stopHotkeyRecording(true);
        }
        return;
      }
    };

    this.isStreamOpen = true;
    return true;
  }

  async closeStream() {
    clearInterval(this.recTimer);
    this.closeDeepgramSocket();
    this.isStreamOpen = false;
    this.isRecording = false;
    this.autoRunning = false;
    this.autoSpeaking = false;
    this.recChunks = [];
    this.autoChunks = [];
    this.rmsHistory = [];
    this.noiseFloorRms = 0;
    this.activeStartThresh = this.noiseGateRms;

    if (this.processorNode) {
      try {
        this.processorNode.onaudioprocess = null;
        this.processorNode.disconnect();
      } catch {}
      this.processorNode = null;
    }
    if (this.silentGain) {
      try { this.silentGain.disconnect(); } catch {}
      this.silentGain = null;
    }
    for (const st of this.rawStreams) {
      try { st.getTracks().forEach((t) => t.stop()); } catch {}
    }
    this.rawStreams = [];
    if (this.audioCtx) {
      try { await this.audioCtx.close(); } catch {}
      this.audioCtx = null;
    }
    this.onLevel(0);
  }

  // Режим 1: Клавиша (F8 / Num*)
  async toggleHotkeyRecording() {
    if (this.isRecording) {
      return this.stopHotkeyRecording(true);
    }

    try {
      if (this.isDeepgramMode()) {
        await this.openDeepgramSocket('hotkey');
      }
      await this.openStream();
      this.isRecording = true;
      this.recChunks = [];
      this.recStartMs = Date.now();
      this.onStateChange('recording', 0);

      clearInterval(this.recTimer);
      this.recTimer = setInterval(() => {
        if (this.isRecording) {
          this.onStateChange('recording', (Date.now() - this.recStartMs) / 1000);
        }
      }, 150);
      return true;
    } catch (err) {
      await this.closeStream();
      this.onStateChange('idle');
      this.onError(err.message || String(err));
      return false;
    }
  }

  async stopHotkeyRecording(deliver = true) {
    clearInterval(this.recTimer);
    if (!this.isRecording) return false;
    this.isRecording = false;

    if (this.isDeepgramMode()) {
      // Даём Deepgram 220мс доприслать последнее слово перед закрытием
      if (deliver && this.dgSocket && this.dgSocket.readyState === WebSocket.OPEN) {
        try { this.dgSocket.send(JSON.stringify({ type: 'Finalize' })); } catch {}
        await new Promise((r) => setTimeout(r, 220));
      }
      const liveText = (this.dgFinalBuffer + ' ' + this.dgInterim).trim();
      this.dgFinalBuffer = '';
      this.dgInterim = '';
      await this.closeStream();
      this.onStateChange('idle');
      if (deliver && liveText) {
        this.onLiveFinal({ text: liveText, mode: 'hotkey', latencyMs: 250 });
        return true;
      }
      return false;
    }

    const chunks = this.recChunks.slice();
    this.recChunks = [];

    if (!this.autoRunning) {
      await this.closeStream();
      this.onStateChange('idle');
    } else {
      this.onStateChange('auto-listening');
    }

    if (!deliver || !chunks.length) return false;

    const samples = this.concatChunks(chunks);
    // В ручном режиме Клавиша НЕ выкидываем сверхтихий шёпот: мягкая подрезка краёв 0.0005, а если запись короче - шлём как есть!
    let trimmed = trimSilenceBothEnds(samples, this.targetRate, 0.0005);
    if (trimmed.length < this.targetRate * 0.3) {
      if (samples.length < this.targetRate * 0.35) return false;
      trimmed = samples;
    }

    // При нативном Chromium AGC сохраняем чистое соотношение сигнал/шум (как в ChatGPT), усиливая лишь совсем тихие куски
    const prepared = normalizeSoftVoice(trimmed, this.whisperBoost);
    const wav = encodeWav16kMono(prepared, this.targetRate);
    this.onAudioReady({
      wavBytes: wav,
      mode: 'hotkey',
      durationSec: trimmed.length / this.targetRate,
      peakRms: 1
    });
    return true;
  }

  // Режим 2: Авто (при выключении по F8 аккуратно дорабатывает текущую фразу, не теряя её!)
  async toggleAutoListening() {
    if (this.autoRunning) {
      let pendingWav = null;
      let pendingPeak = 1;
      let pendingLive = '';

      if (this.isDeepgramMode()) {
        pendingLive = (this.dgFinalBuffer + ' ' + this.dgInterim).trim();
        this.dgFinalBuffer = '';
        this.dgInterim = '';
      } else if (this.autoSpeaking && this.autoChunks.length) {
        const samples = this.concatChunks(this.autoChunks);
        const trimmed = trimSilenceBothEnds(samples, this.targetRate, 0.0015);
        if (trimmed.length >= this.targetRate * 0.4) {
          const prepared = normalizeSoftVoice(trimmed, this.whisperBoost);
          pendingWav = encodeWav16kMono(prepared, this.targetRate);
          pendingPeak = this.autoPeakRms || 1;
        }
      }

      await this.closeStream();
      this.onStateChange('idle');

      // Дорабатываем то, что успели записать до нажатия стоп!
      if (pendingLive) {
        this.onLiveFinal({ text: pendingLive, mode: 'hotkey', latencyMs: 250 });
      } else if (pendingWav) {
        this.onAudioReady({ wavBytes: pendingWav, mode: 'hotkey', durationSec: 1, peakRms: pendingPeak });
      }
      return false;
    }

    try {
      if (this.isDeepgramMode()) {
        await this.openDeepgramSocket('auto');
      }
      await this.openStream();
      this.autoRunning = true;
      this.autoSpeaking = false;
      this.autoChunks = [];
      this.voicePendingSince = 0;
      this.rmsHistory = [];
      this.noiseFloorRms = 0;
      this.activeStartThresh = Math.max(0.008, this.noiseGateRms);
      this.onStateChange('auto-listening');
      return true;
    } catch (err) {
      await this.closeStream();
      this.onStateChange('idle');
      this.onError(err.message || String(err));
      return false;
    }
  }

  // Мгновенная тихая отмена (F10 / Num-) без отправки!
  async cancelAll() {
    this.dgFinalBuffer = '';
    this.dgInterim = '';
    const wasActive = this.isRecording || this.autoRunning || this.isStreamOpen;
    await this.closeStream();
    this.onStateChange('idle');
    return wasActive;
  }

  updateAdaptiveThresholds(rms, now) {
    this.rmsHistory.push({ t: now, rms });
    const cutoff = now - 3600;
    while (this.rmsHistory.length > 1 && this.rmsHistory[0].t < cutoff) {
      this.rmsHistory.shift();
    }
    if (this.rmsHistory.length > 140) {
      this.rmsHistory.splice(0, this.rmsHistory.length - 140);
    }

    const sorted = this.rmsHistory.map((x) => x.rms).sort((a, b) => a - b);
    // Ограничиваем потолок оценки фона 0.035, чтобы мгновенная громкая речь сразу после старта не задрала порог
    const p20 = Math.min(0.035, sorted[Math.floor(sorted.length * 0.2)] || 0);
    if (this.rmsHistory.length <= 5) {
      if (rms < 0.04) this.noiseFloorRms = p20;
    } else if (!this.autoSpeaking) {
      // В паузе быстро подстраиваемся под реальный фон комнаты (гул толпы / тишина)
      const alpha = p20 > this.noiseFloorRms ? 0.28 : 0.22;
      this.noiseFloorRms = this.noiseFloorRms + alpha * (p20 - this.noiseFloorRms);
    } else if (p20 > this.noiseFloorRms) {
      // Во время записи поднимаем фон очень плавно, чтобы громкая речь не задрала порог для следующей фразы
      this.noiseFloorRms = this.noiseFloorRms + 0.04 * (p20 - this.noiseFloorRms);
    }

    const baseGate = Math.max(0.008, this.noiseGateRms);
    // Чистая проверенная формула v1.1.2: в тихой комнате держит baseGate (1.5%), в шумной аудитории сам поднимается выше гула толпы
    const startThresh = Math.max(baseGate, this.noiseFloorRms * 1.95 + 0.005);
    const continueThresh = Math.max(baseGate * 0.65, this.noiseFloorRms * 1.38 + 0.0025);
    this.activeStartThresh = startThresh;
    return { startThresh, continueThresh };
  }

  processAutoVad(pcm16k, rms) {
    const now = Date.now();
    const { startThresh, continueThresh } = this.updateAdaptiveThresholds(rms, now);

    if (!this.autoSpeaking) {
      this.pushPreRoll(pcm16k);
      if (rms >= startThresh) {
        if (!this.voicePendingSince) this.voicePendingSince = now;
        if (now - this.voicePendingSince >= 180) {
          this.autoSpeaking = true;
          this.speechStartMs = now;
          this.lastVoiceMs = now;
          this.autoPeakRms = rms;
          const pre = this.readPreRoll();
          this.autoChunks = pre ? [pre, new Float32Array(pcm16k)] : [new Float32Array(pcm16k)];
          this.onStateChange('auto-speaking');
        }
      } else {
        this.voicePendingSince = 0;
      }
    } else {
      this.autoChunks.push(new Float32Array(pcm16k));
      if (rms > this.autoPeakRms) this.autoPeakRms = rms;
      if (rms >= continueThresh) this.lastVoiceMs = now;

      const speechLen = now - this.speechStartMs;
      const silenceLen = now - this.lastVoiceMs;

      // Анти-залипание на монотонном шуме: если > 5 сек нет выраженного пика речи выше фона - тихо сбрасываем
      if (speechLen >= 5000 && this.autoPeakRms < startThresh * 1.32 && silenceLen >= 350) {
        this.autoSpeaking = false;
        this.autoChunks = [];
        this.voicePendingSince = 0;
        this.onStateChange('auto-listening');
        return;
      }

      // Быстрая короткая речь (< 4.5с) отправляется сразу по паузе; длинная медленная речь (>= 4.5с) получает запас +450мс на передышку
      const effectiveSilenceMs = speechLen >= 4500
        ? Math.min(2400, this.vadSilenceMs + 450)
        : this.vadSilenceMs;

      if (silenceLen >= effectiveSilenceMs || speechLen >= 28000) {
        const samples = this.concatChunks(this.autoChunks);
        const peak = this.autoPeakRms;
        this.autoSpeaking = false;
        this.autoChunks = [];
        this.voicePendingSince = 0;
        this.onStateChange('auto-listening');

        const trimThresh = Math.max(0.004, Math.min(0.025, continueThresh * 0.85));
        const trimmed = trimSilenceBothEnds(samples, this.targetRate, trimThresh);
        if (trimmed.length >= this.targetRate * 0.5) {
          const prepared = normalizeSoftVoice(trimmed, this.whisperBoost);
          const wav = encodeWav16kMono(prepared, this.targetRate);
          this.onAudioReady({
            wavBytes: wav,
            mode: 'auto',
            durationSec: trimmed.length / this.targetRate,
            peakRms: peak
          });
        }
      }
    }
  }

  async setSourceMode(mode) {
    if (this.sourceMode === mode) return;
    const wasAuto = this.autoRunning;
    this.sourceMode = mode;
    if (this.isStreamOpen) {
      await this.closeStream();
      this.onStateChange('idle');
      if (wasAuto) await this.toggleAutoListening();
    }
  }

  async setListenMode(mode) {
    if (this.listenMode === mode) return;
    this.listenMode = mode;
    if (this.isStreamOpen) {
      await this.closeStream();
      this.onStateChange('idle');
    }
  }
}

window.GhostAudioEngine = GhostAudioEngine;
