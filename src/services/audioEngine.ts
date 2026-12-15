import type { AudioMetrics } from '../types/visuals';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private bins = new Uint8Array(128);
  private waveform = new Uint8Array(128).fill(128);
  private sourceMode: AudioMetrics['source'] = 'none';

  private demoTimer: number | null = null;
  private demoBpm = 124;
  private demoStep = 0;

  private micStream: MediaStream | null = null;
  private micNode: MediaStreamAudioSourceNode | null = null;

  private fileAudioEl: HTMLAudioElement | null = null;
  private fileSourceNode: MediaElementAudioSourceNode | null = null;
  private fileObjectUrl: string | null = null;

  private prevBass = 0;
  private smoothVol = 0;
  private smoothBass = 0;
  private smoothMid = 0;
  private smoothTreble = 0;
  private beatDecay = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.75;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getSourceMode(): AudioMetrics['source'] {
    return this.sourceMode;
  }

  public setBpm(bpm: number): void {
    this.demoBpm = Math.max(40, Math.min(240, bpm));
    if (this.sourceMode === 'demo') {
      this.restartDemoScheduler();
    }
  }

  public stopAll(): void {
    if (this.demoTimer !== null) {
      window.clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    if (this.micNode) {
      this.micNode.disconnect();
      this.micNode = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.fileAudioEl) {
      this.fileAudioEl.pause();
    }
    this.sourceMode = 'none';
  }

  public toggleDemoBeat(bpm: number): boolean {
    if (this.sourceMode === 'demo') {
      this.stopAll();
      return false;
    }
    this.stopAll();
    this.demoBpm = bpm;
    this.ensureContext();
    this.sourceMode = 'demo';
    this.demoStep = 0;
    this.triggerDemoBeatStep();
    this.restartDemoScheduler();
    return true;
  }

  private restartDemoScheduler(): void {
    if (this.demoTimer !== null) {
      window.clearInterval(this.demoTimer);
    }
    const stepMs = (60 / Math.max(40, this.demoBpm) / 2) * 1000; // eighth notes
    this.demoTimer = window.setInterval(() => this.triggerDemoBeatStep(), stepMs);
  }

  private triggerDemoBeatStep(): void {
    if (!this.ctx || !this.analyser) return;
    const now = this.ctx.currentTime;
    const step = this.demoStep % 8;
    this.demoStep += 1;

    // Kick on quarter notes (0, 2, 4, 6)
    if (step % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Hi-hat on off-beats
    if (step % 2 === 1) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(6200, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    // Bass synth pulse on steps 0, 3, 6
    if (step === 0 || step === 3 || step === 6) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const freqs = [55, 65.4, 73.4];
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freqs[step % 3] ?? 55, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  public async toggleMicrophone(): Promise<boolean> {
    if (this.sourceMode === 'mic') {
      this.stopAll();
      return false;
    }
    this.stopAll();
    const ctx = this.ensureContext();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      this.micNode = ctx.createMediaStreamSource(stream);
      if (this.analyser) {
        this.micNode.connect(this.analyser);
      }
      this.sourceMode = 'mic';
      return true;
    } catch {
      this.stopAll();
      throw new Error('No se pudo acceder al micrófono. Comprueba los permisos del navegador.');
    }
  }

  public async playAudioFile(file: File): Promise<{ durationSec: number; peaks: number[] }> {
    this.stopAll();
    const ctx = this.ensureContext();
    const arrayBuf = await file.arrayBuffer();
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    } catch {
      throw new Error('No se pudo decodificar el archivo de audio. Usa un MP3 o WAV válido.');
    }

    const peaks = extractWaveformPeaks(decoded, 160);

    if (this.fileObjectUrl) URL.revokeObjectURL(this.fileObjectUrl);
    this.fileObjectUrl = URL.createObjectURL(file);

    if (!this.fileAudioEl) {
      this.fileAudioEl = new Audio();
      this.fileAudioEl.crossOrigin = 'anonymous';
      this.fileAudioEl.loop = true;
      this.fileSourceNode = ctx.createMediaElementSource(this.fileAudioEl);
      if (this.analyser) {
        this.fileSourceNode.connect(this.analyser);
      }
      this.fileSourceNode.connect(ctx.destination);
    }

    this.fileAudioEl.src = this.fileObjectUrl;
    await this.fileAudioEl.play();
    this.sourceMode = 'file';
    return { durationSec: decoded.duration, peaks };
  }

  public async decodeAudioForStudio(file: File): Promise<{ durationSec: number; peaks: number[] }> {
    const ctx = this.ensureContext();
    try {
      const arrayBuf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      return {
        durationSec: decoded.duration,
        peaks: extractWaveformPeaks(decoded, 160),
      };
    } catch {
      throw new Error('No se pudo decodificar el archivo de audio para Estudio.');
    }
  }

  public sample(smoothing: number): AudioMetrics {
    const sm = Math.max(0, Math.min(0.96, smoothing));
    if (this.analyser && this.sourceMode !== 'none') {
      this.analyser.smoothingTimeConstant = sm;
      this.analyser.getByteFrequencyData(this.bins);
      this.analyser.getByteTimeDomainData(this.waveform);

      let bassSum = 0;
      let midSum = 0;
      let trebleSum = 0;
      for (let i = 0; i < 12; i++) bassSum += this.bins[i] ?? 0;
      for (let i = 12; i < 52; i++) midSum += this.bins[i] ?? 0;
      for (let i = 52; i < 128; i++) trebleSum += this.bins[i] ?? 0;

      const rawBass = bassSum / (12 * 255);
      const rawMid = midSum / (40 * 255);
      const rawTreble = trebleSum / (76 * 255);
      const rawVol = rawBass * 0.45 + rawMid * 0.35 + rawTreble * 0.2;

      const k = 1 - sm * 0.7;
      this.smoothVol += (rawVol - this.smoothVol) * k;
      this.smoothBass += (rawBass - this.smoothBass) * k;
      this.smoothMid += (rawMid - this.smoothMid) * k;
      this.smoothTreble += (rawTreble - this.smoothTreble) * k;

      if (rawBass - this.prevBass > 0.14 && rawBass > 0.25) {
        this.beatDecay = 1;
      } else {
        this.beatDecay = Math.max(0, this.beatDecay * 0.88);
      }
      this.prevBass = rawBass;
    } else {
      this.bins.fill(0);
      this.waveform.fill(128);
      this.smoothVol *= 0.85;
      this.smoothBass *= 0.85;
      this.smoothMid *= 0.85;
      this.smoothTreble *= 0.85;
      this.beatDecay *= 0.85;
    }

    return {
      volume: this.smoothVol,
      bass: this.smoothBass,
      mid: this.smoothMid,
      treble: this.smoothTreble,
      beat: this.beatDecay,
      bins: this.bins,
      waveform: this.waveform,
      source: this.sourceMode,
    };
  }

  public dispose(): void {
    this.stopAll();
    if (this.fileObjectUrl) {
      URL.revokeObjectURL(this.fileObjectUrl);
      this.fileObjectUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export function extractWaveformPeaks(buffer: AudioBuffer, bars: number): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / bars));
  const peaks: number[] = [];
  for (let i = 0; i < bars; i++) {
    let maxVal = 0;
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    for (let j = start; j < end; j += Math.max(1, Math.floor(blockSize / 64))) {
      const v = Math.abs(channel[j] ?? 0);
      if (v > maxVal) maxVal = v;
    }
    peaks.push(Number(maxVal.toFixed(3)));
  }
  return peaks;
}
