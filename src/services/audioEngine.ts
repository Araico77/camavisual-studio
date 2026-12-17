import type { AudioMetrics } from '../types/visuals';
import type {
  AudioAnalysisState,
  AudioBands7,
  AudioCurveType,
  AudioInputDeviceInfo,
  AudioInputMode,
  GlobalAudioReactivityConfig,
} from '../types/audioReactivity';
import { DEFAULT_GLOBAL_AUDIO_CONFIG } from '../data/audioReactivityPresets';

function applyCurveValue(v: number, curve: AudioCurveType): number {
  const x = Math.max(0, Math.min(1, v));
  switch (curve) {
    case 'exponential':
      return x * x;
    case 'logarithmic':
      return Math.sqrt(x);
    case 'smoothstep':
      return x * x * (3 - 2 * x);
    case 'step':
      return x >= 0.5 ? 1 : 0;
    default:
      return x;
  }
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private fftSize: 2048 | 4096 = 2048;

  private fullFreq = new Uint8Array(1024);
  private fullTime = new Uint8Array(2048).fill(128);
  private bins = new Uint8Array(128);
  private waveform = new Uint8Array(128).fill(128);

  private sourceMode: AudioInputMode = 'none';
  private analysisState: AudioAnalysisState = 'idle';
  private lastError: string | null = null;
  private activeDeviceId = '';

  private demoTimer: number | null = null;
  private demoBpm = 124;
  private demoStep = 0;

  private activeStream: MediaStream | null = null;
  private streamSourceNode: MediaStreamAudioSourceNode | null = null;

  private fileAudioEl: HTMLAudioElement | null = null;
  private fileSourceNode: MediaElementAudioSourceNode | null = null;
  private fileObjectUrl: string | null = null;

  private connectedVideoEl: HTMLVideoElement | null = null;
  private videoSourceMap = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();

  private globalConfig: GlobalAudioReactivityConfig = { ...DEFAULT_GLOBAL_AUDIO_CONFIG };

  // Smoothed 7-band & spectral state
  private bands: AudioBands7 = {
    subBass: 0,
    bass: 0,
    lowMid: 0,
    mid: 0,
    highMid: 0,
    treble: 0,
    air: 0,
  };
  private smoothRms = 0;
  private smoothPeak = 0;
  private smoothEnergy = 0;
  private smoothCentroid = 0;
  private smoothTonal = 0;

  // Rhythm & onset state
  private prevBass = 0;
  private prevMid = 0;
  private prevTreble = 0;
  private prevSpectrum = new Float32Array(128);
  private beatDecay = 0;
  private kickDecay = 0;
  private snareDecay = 0;
  private hihatDecay = 0;
  private onsetDecay = 0;
  private manualEnvDecay = 0;

  // Auto-normalization & auto-BPM tracker
  private rollingPeak = 0.35;
  private beatTimestamps: number[] = [];
  private detectedBpm = 124;
  private lastBeatAt = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = this.fftSize;
      this.analyser.smoothingTimeConstant = 0.65;
      this.resizeBuffers(this.fftSize);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        this.analysisState = 'blocked';
      });
    }
    return this.ctx;
  }

  private resizeBuffers(fftSize: 2048 | 4096): void {
    this.fftSize = fftSize;
    if (this.analyser && this.analyser.fftSize !== fftSize) {
      this.analyser.fftSize = fftSize;
    }
    const binCount = fftSize / 2;
    if (this.fullFreq.length !== binCount) {
      this.fullFreq = new Uint8Array(binCount);
    }
    if (this.fullTime.length !== fftSize) {
      this.fullTime = new Uint8Array(fftSize).fill(128);
    }
  }

  public setGlobalConfig(patch: Partial<GlobalAudioReactivityConfig>): void {
    this.globalConfig = { ...this.globalConfig, ...patch };
    if (patch.fftSize && patch.fftSize !== this.fftSize) {
      this.resizeBuffers(patch.fftSize);
    }
    if (patch.paused !== undefined && this.sourceMode !== 'none') {
      this.analysisState = patch.paused ? 'paused' : 'running';
    }
  }

  public getGlobalConfig(): GlobalAudioReactivityConfig {
    return this.globalConfig;
  }

  public triggerManualEnvelope(strength = 1): void {
    this.manualEnvDecay = Math.max(this.manualEnvDecay, Math.min(1, strength));
  }

  public resetAnalysis(): void {
    this.bands = { subBass: 0, bass: 0, lowMid: 0, mid: 0, highMid: 0, treble: 0, air: 0 };
    this.smoothRms = 0;
    this.smoothPeak = 0;
    this.smoothEnergy = 0;
    this.smoothCentroid = 0;
    this.smoothTonal = 0;
    this.beatDecay = 0;
    this.kickDecay = 0;
    this.snareDecay = 0;
    this.hihatDecay = 0;
    this.onsetDecay = 0;
    this.manualEnvDecay = 0;
    this.rollingPeak = 0.35;
    this.beatTimestamps = [];
    this.prevSpectrum.fill(0);
    this.lastError = null;
  }

  public async resumeAudioContext(): Promise<boolean> {
    if (!this.ctx) this.ensureContext();
    if (!this.ctx) return false;
    try {
      await this.ctx.resume();
      if (this.ctx.state === 'running') {
        this.analysisState = this.sourceMode === 'none' ? 'idle' : this.globalConfig.paused ? 'paused' : 'running';
        this.lastError = null;
        return true;
      }
    } catch {
      this.analysisState = 'blocked';
    }
    return false;
  }

  public isContextBlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'suspended' && this.sourceMode !== 'none');
  }

  public getSourceMode(): AudioInputMode {
    return this.sourceMode;
  }

  public getAnalysisState(): AudioAnalysisState {
    return this.analysisState;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public getDetectedBpm(): number {
    return this.detectedBpm;
  }

  public async enumerateAudioInputs(): Promise<AudioInputDeviceInfo[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Entrada de audio ${idx + 1}`,
        }));
    } catch {
      return [];
    }
  }

  public setBpm(bpm: number): void {
    this.demoBpm = Math.max(40, Math.min(240, bpm));
    if (!this.globalConfig.autoBpm) {
      this.detectedBpm = this.demoBpm;
    }
    if (this.sourceMode === 'demo') {
      this.restartDemoScheduler();
    }
  }

  public stopAll(): void {
    if (this.demoTimer !== null) {
      window.clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    if (this.streamSourceNode) {
      try {
        this.streamSourceNode.disconnect();
      } catch {
        // Ignore
      }
      this.streamSourceNode = null;
    }
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((t) => t.stop());
      this.activeStream = null;
    }
    if (this.fileAudioEl) {
      this.fileAudioEl.pause();
    }
    this.connectedVideoEl = null;
    this.sourceMode = 'none';
    this.analysisState = 'idle';
  }

  public toggleDemoBeat(bpm: number): boolean {
    if (this.sourceMode === 'demo') {
      this.stopAll();
      return false;
    }
    this.stopAll();
    this.demoBpm = bpm;
    this.detectedBpm = bpm;
    const ctx = this.ensureContext();
    this.sourceMode = 'demo';
    this.analysisState = ctx.state === 'suspended' ? 'blocked' : 'running';
    this.lastError = null;
    this.demoStep = 0;
    this.triggerDemoBeatStep();
    this.restartDemoScheduler();
    return true;
  }

  private restartDemoScheduler(): void {
    if (this.demoTimer !== null) {
      window.clearInterval(this.demoTimer);
    }
    const stepMs = (60 / Math.max(40, this.demoBpm) / 2) * 1000;
    this.demoTimer = window.setInterval(() => this.triggerDemoBeatStep(), stepMs);
  }

  private triggerDemoBeatStep(): void {
    if (!this.ctx || !this.analyser || this.globalConfig.paused) return;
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
      gain.gain.setValueAtTime(0.68, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Snare on beats 2 & 4 (steps 2, 6)
    if (step === 2 || step === 6) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1150, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // Hi-hat on off-beats
    if (step % 2 === 1) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(6800, now);
      gain.gain.setValueAtTime(0.11, now);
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
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  public async toggleMicrophone(deviceId?: string, asLineIn = false): Promise<boolean> {
    const targetMode: AudioInputMode = asLineIn ? 'line' : 'mic';
    if (this.sourceMode === targetMode && (!deviceId || deviceId === this.activeDeviceId)) {
      this.stopAll();
      return false;
    }
    this.stopAll();
    const ctx = this.ensureContext();
    try {
      const audioConstraint: MediaTrackConstraints | boolean = deviceId
        ? {
            deviceId: { exact: deviceId },
            echoCancellation: !asLineIn,
            noiseSuppression: !asLineIn,
            autoGainControl: !asLineIn,
          }
        : asLineIn
          ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
          : true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
      this.activeStream = stream;
      this.activeDeviceId = deviceId ?? '';
      this.streamSourceNode = ctx.createMediaStreamSource(stream);
      if (this.analyser) {
        this.streamSourceNode.connect(this.analyser);
      }
      this.sourceMode = targetMode;
      this.analysisState = ctx.state === 'suspended' ? 'blocked' : 'running';
      this.lastError = null;
      return true;
    } catch {
      this.stopAll();
      this.analysisState = 'error';
      this.lastError = asLineIn
        ? 'No se pudo conectar la entrada de línea.'
        : 'No se pudo acceder al micrófono. Comprueba los permisos del navegador.';
      throw new Error(this.lastError);
    }
  }

  public async toggleSystemAudio(): Promise<boolean> {
    if (this.sourceMode === 'system') {
      this.stopAll();
      return false;
    }
    this.stopAll();
    const ctx = this.ensureContext();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach((t) => t.stop());
        throw new Error('No se compartió pista de audio. Marca "Compartir audio" en el diálogo del navegador.');
      }
      // Stop unused video track to keep GPU free while keeping audio stream alive
      stream.getVideoTracks().forEach((vt) => vt.stop());
      this.activeStream = stream;
      audioTracks[0]?.addEventListener('ended', () => {
        if (this.sourceMode === 'system') this.stopAll();
      });
      this.streamSourceNode = ctx.createMediaStreamSource(stream);
      if (this.analyser) {
        this.streamSourceNode.connect(this.analyser);
      }
      this.sourceMode = 'system';
      this.analysisState = ctx.state === 'suspended' ? 'blocked' : 'running';
      this.lastError = null;
      return true;
    } catch (err) {
      this.stopAll();
      this.analysisState = 'error';
      this.lastError =
        err instanceof Error
          ? err.message
          : 'No se pudo capturar el audio del sistema o pestaña.';
      throw new Error(this.lastError);
    }
  }

  public connectVideoElement(video: HTMLVideoElement | null): boolean {
    if (!video) {
      if (this.sourceMode === 'video') this.stopAll();
      return false;
    }
    this.stopAll();
    const ctx = this.ensureContext();
    try {
      let node = this.videoSourceMap.get(video);
      if (!node) {
        node = ctx.createMediaElementSource(video);
        this.videoSourceMap.set(video, node);
      }
      if (this.analyser) {
        node.connect(this.analyser);
      }
      node.connect(ctx.destination);
      video.muted = false;
      this.connectedVideoEl = video;
      this.sourceMode = 'video';
      this.analysisState = ctx.state === 'suspended' ? 'blocked' : 'running';
      this.lastError = null;
      return true;
    } catch {
      this.analysisState = 'error';
      this.lastError = 'No se pudo enlazar el audio del vídeo activo.';
      return false;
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
      this.analysisState = 'error';
      this.lastError = 'No se pudo decodificar el archivo de audio. Usa un MP3 o WAV válido.';
      throw new Error(this.lastError);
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
    this.analysisState = ctx.state === 'suspended' ? 'blocked' : 'running';
    this.lastError = null;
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

  private sampleBand(minHz: number, maxHz: number, sampleRate: number): number {
    const binHz = sampleRate / this.fftSize;
    const start = Math.max(0, Math.floor(minHz / binHz));
    const end = Math.min(this.fullFreq.length - 1, Math.max(start + 1, Math.ceil(maxHz / binHz)));
    let sum = 0;
    for (let i = start; i <= end; i++) {
      sum += this.fullFreq[i] ?? 0;
    }
    return sum / (Math.max(1, end - start + 1) * 255);
  }

  private conditionSignal(raw: number, prev: number): number {
    const cfg = this.globalConfig;
    let val = Math.max(0, raw - cfg.noiseFloor) * cfg.gain * cfg.globalSensitivity;
    if (cfg.normalize && this.rollingPeak > 0.12) {
      val = val / Math.max(0.25, this.rollingPeak);
    }
    if (val < cfg.threshold) val = 0;
    else if (cfg.threshold > 0) val = (val - cfg.threshold) / Math.max(0.05, 1 - cfg.threshold);
    val = applyCurveValue(val, cfg.curve);
    const rate = val > prev ? Math.max(0.05, cfg.attack) : Math.max(0.02, cfg.release);
    return Math.max(0, Math.min(1, prev + (val - prev) * rate));
  }

  public sample(smoothing: number): AudioMetrics {
    const cfg = this.globalConfig;
    const sm = Math.max(0, Math.min(0.95, smoothing));
    const nowMs = performance.now();

    // Decay manual envelope smoothly even when paused/idle
    const manualEnv = Math.max(cfg.manualEnvelope, this.manualEnvDecay);
    this.manualEnvDecay = Math.max(0, this.manualEnvDecay * 0.88);

    const active =
      this.analyser !== null &&
      this.sourceMode !== 'none' &&
      !cfg.paused &&
      (!this.ctx || this.ctx.state === 'running');

    if (this.ctx && this.ctx.state === 'suspended' && this.sourceMode !== 'none') {
      this.analysisState = 'blocked';
    } else if (this.sourceMode !== 'none') {
      this.analysisState = cfg.paused ? 'paused' : 'running';
    } else {
      this.analysisState = 'idle';
    }

    let clipping = false;

    if (active && this.analyser && this.ctx) {
      this.analyser.smoothingTimeConstant = sm;
      this.analyser.getByteFrequencyData(this.fullFreq);
      this.analyser.getByteTimeDomainData(this.fullTime);

      // Downsample to 128-bin legacy buffers for WebGL audio texture & lightweight UI
      const freqStep = Math.max(1, Math.floor(this.fullFreq.length / 128));
      const timeStep = Math.max(1, Math.floor(this.fullTime.length / 128));
      let flux = 0;
      for (let i = 0; i < 128; i++) {
        const fVal = this.fullFreq[i * freqStep] ?? 0;
        this.bins[i] = fVal;
        this.waveform[i] = this.fullTime[i * timeStep] ?? 128;
        const normF = fVal / 255;
        const diff = normF - (this.prevSpectrum[i] ?? 0);
        if (diff > 0) flux += diff;
        this.prevSpectrum[i] = normF;
      }

      // Compute RMS & Peak from time-domain samples
      let sumSq = 0;
      let rawPeak = 0;
      for (let i = 0; i < this.fullTime.length; i += 2) {
        const s = ((this.fullTime[i] ?? 128) - 128) / 128;
        const absS = Math.abs(s);
        if (absS > rawPeak) rawPeak = absS;
        sumSq += s * s;
      }
      const rawRms = Math.min(1, Math.sqrt(sumSq / (this.fullTime.length / 2)) * 1.8);
      clipping = rawPeak >= 0.97;

      const sr = this.ctx.sampleRate || 44100;
      const rSub = this.sampleBand(20, 60, sr);
      const rBass = this.sampleBand(60, 250, sr);
      const rLowMid = this.sampleBand(250, 500, sr);
      const rMid = this.sampleBand(500, 2000, sr);
      const rHighMid = this.sampleBand(2000, 4000, sr);
      const rTreble = this.sampleBand(4000, 8000, sr);
      const rAir = this.sampleBand(8000, 16000, sr);

      const maxBand = Math.max(rSub, rBass, rLowMid, rMid, rHighMid, rTreble, rAir, rawRms);
      this.rollingPeak = Math.max(maxBand, this.rollingPeak * 0.994, 0.18);

      this.bands.subBass = this.conditionSignal(rSub, this.bands.subBass);
      this.bands.bass = this.conditionSignal(rBass, this.bands.bass);
      this.bands.lowMid = this.conditionSignal(rLowMid, this.bands.lowMid);
      this.bands.mid = this.conditionSignal(rMid, this.bands.mid);
      this.bands.highMid = this.conditionSignal(rHighMid, this.bands.highMid);
      this.bands.treble = this.conditionSignal(rTreble, this.bands.treble);
      this.bands.air = this.conditionSignal(rAir, this.bands.air);

      const rawEnergy =
        (rSub + rBass + rLowMid + rMid + rHighMid + rTreble + rAir) / 7;
      this.smoothRms = this.conditionSignal(rawRms, this.smoothRms);
      this.smoothPeak = this.conditionSignal(rawPeak, this.smoothPeak);
      this.smoothEnergy = this.conditionSignal(rawEnergy, this.smoothEnergy);

      // Spectral centroid & tonal brightness
      let weightedFreq = 0;
      let totalMag = 0;
      const binHz = sr / this.fftSize;
      for (let i = 1; i < Math.min(this.fullFreq.length, 512); i++) {
        const mag = (this.fullFreq[i] ?? 0) / 255;
        weightedFreq += mag * (i * binHz);
        totalMag += mag;
      }
      const centroidHz = totalMag > 0.001 ? weightedFreq / totalMag : 0;
      const rawCentroid = Math.min(1, centroidHz / 6500);
      const rawTonal = Math.min(1, (rHighMid + rTreble + rAir) / Math.max(0.15, rSub + rBass + rMid));
      this.smoothCentroid += (rawCentroid - this.smoothCentroid) * 0.25;
      this.smoothTonal += (rawTonal - this.smoothTonal) * 0.25;

      // Kick / Snare / Hi-Hat / Onset / Beat detectors
      const bassDelta = rBass + rSub * 0.6 - this.prevBass;
      const midDelta = rMid + rHighMid * 0.7 - this.prevMid;
      const trebleDelta = rTreble + rAir * 0.8 - this.prevTreble;

      if (bassDelta > 0.11 && rBass > 0.22) {
        this.kickDecay = 1;
        this.beatDecay = 1;
        // Track beat intervals for Auto-BPM
        if (nowMs - this.lastBeatAt > 260) {
          this.lastBeatAt = nowMs;
          this.beatTimestamps.push(nowMs);
          if (this.beatTimestamps.length > 10) this.beatTimestamps.shift();
          if (this.beatTimestamps.length >= 4 && cfg.autoBpm) {
            let avgDiff = 0;
            let count = 0;
            for (let i = 1; i < this.beatTimestamps.length; i++) {
              const d = this.beatTimestamps[i]! - this.beatTimestamps[i - 1]!;
              if (d >= 260 && d <= 1500) {
                avgDiff += d;
                count += 1;
              }
            }
            if (count >= 2) {
              const est = Math.round(60000 / (avgDiff / count));
              if (est >= 55 && est <= 210) {
                this.detectedBpm = est;
              }
            }
          }
        }
      } else {
        this.kickDecay = Math.max(0, this.kickDecay * 0.84);
        this.beatDecay = Math.max(0, this.beatDecay * 0.87);
      }

      if (midDelta > 0.1 && rMid > 0.18) {
        this.snareDecay = 1;
      } else {
        this.snareDecay = Math.max(0, this.snareDecay * 0.82);
      }

      if (trebleDelta > 0.08 && rTreble > 0.14) {
        this.hihatDecay = 1;
      } else {
        this.hihatDecay = Math.max(0, this.hihatDecay * 0.78);
      }

      const normFlux = Math.min(1, flux / 6.5);
      if (normFlux > 0.16) {
        this.onsetDecay = Math.min(1, Math.max(this.onsetDecay, normFlux * 1.4));
      } else {
        this.onsetDecay = Math.max(0, this.onsetDecay * 0.83);
      }

      this.prevBass = rBass + rSub * 0.6;
      this.prevMid = rMid + rHighMid * 0.7;
      this.prevTreble = rTreble + rAir * 0.8;
    } else {
      // Paused or silent: gracefully decay to zero with zero wasted FFT work
      this.bins.fill(0);
      this.waveform.fill(128);
      this.bands.subBass *= 0.84;
      this.bands.bass *= 0.84;
      this.bands.lowMid *= 0.84;
      this.bands.mid *= 0.84;
      this.bands.highMid *= 0.84;
      this.bands.treble *= 0.84;
      this.bands.air *= 0.84;
      this.smoothRms *= 0.84;
      this.smoothPeak *= 0.84;
      this.smoothEnergy *= 0.84;
      this.smoothCentroid *= 0.88;
      this.smoothTonal *= 0.88;
      this.beatDecay *= 0.84;
      this.kickDecay *= 0.84;
      this.snareDecay *= 0.84;
      this.hihatDecay *= 0.84;
      this.onsetDecay *= 0.84;
    }

    const activeBpm = cfg.autoBpm && this.sourceMode !== 'demo' ? this.detectedBpm : this.demoBpm;
    const bpmPhase = ((nowMs / 1000) * (activeBpm / 60)) % 1;

    return {
      volume: this.smoothRms,
      bass: this.bands.bass,
      mid: this.bands.mid,
      treble: this.bands.treble,
      beat: this.beatDecay,
      bins: this.bins,
      waveform: this.waveform,
      source: this.sourceMode,
      // Extended 7-band & VJ metrics
      bands: { ...this.bands },
      rms: this.smoothRms,
      peak: this.smoothPeak,
      energy: this.smoothEnergy,
      centroid: this.smoothCentroid,
      tonal: this.smoothTonal,
      kick: this.kickDecay,
      snare: this.snareDecay,
      hihat: this.hihatDecay,
      onset: this.onsetDecay,
      bpmPhase,
      detectedBpm: this.detectedBpm,
      clipping,
      analysisState: this.analysisState,
      manualEnvelope: manualEnv,
      macroValue: cfg.macroValue,
    };
  }

  public getConnectedVideoElement(): HTMLVideoElement | null {
    return this.connectedVideoEl;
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
