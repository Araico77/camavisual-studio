import type { AudioMetrics, Layer } from '../types/visuals';
import type {
  AudioCombineMode,
  AudioCurveType,
  AudioReactionRule,
  AudioReactionSource,
  AudioReactionTarget,
  BpmDivision,
  GlobalAudioReactivityConfig,
} from '../types/audioReactivity';
import { DEFAULT_GLOBAL_AUDIO_CONFIG } from '../data/audioReactivityPresets';

const DIVISION_MULT: Record<BpmDivision, number> = {
  '1/1': 0.25,
  '1/2': 0.5,
  '1/4': 1,
  '1/8': 2,
  '1/16': 4,
};

function applyCurve(v: number, curve: AudioCurveType): number {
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

export function readAudioSourceValue(
  source: AudioReactionSource,
  audio: AudioMetrics,
  timeSec: number,
  bpm: number,
  division: BpmDivision = '1/4',
): number {
  const b = audio.bands;
  const beatsPerSec = Math.max(40, bpm) / 60;
  const divMult = DIVISION_MULT[division] ?? 1;

  switch (source) {
    case 'subBass':
      return b?.subBass ?? audio.bass;
    case 'bass':
      return b?.bass ?? audio.bass;
    case 'lowMid':
      return b?.lowMid ?? audio.mid;
    case 'mid':
      return b?.mid ?? audio.mid;
    case 'highMid':
      return b?.highMid ?? audio.mid;
    case 'treble':
      return b?.treble ?? audio.treble;
    case 'air':
      return b?.air ?? audio.treble;
    case 'rms':
      return audio.rms ?? audio.volume;
    case 'peak':
      return audio.peak ?? audio.volume;
    case 'beat':
      return audio.beat;
    case 'kick':
      return audio.kick ?? audio.beat;
    case 'snare':
      return audio.snare ?? 0;
    case 'hihat':
      return audio.hihat ?? 0;
    case 'onset':
      return audio.onset ?? audio.beat;
    case 'bpm': {
      const phase = (timeSec * beatsPerSec * divMult) % 1;
      return Math.pow(1 - phase, 2);
    }
    case 'energy':
      return audio.energy ?? audio.volume;
    case 'centroid':
      return audio.centroid ?? 0;
    case 'tonal':
      return audio.tonal ?? 0;
    case 'lfo':
      return 0.5 + 0.5 * Math.sin(timeSec * beatsPerSec * divMult * Math.PI * 2);
    case 'envelope':
      return audio.manualEnvelope ?? 0;
    case 'macro':
      return audio.macroValue ?? 0.5;
    default:
      return 0;
  }
}

function combineValue(base: number, mod: number, mode: AudioCombineMode): number {
  switch (mode) {
    case 'multiply':
      return base * (1 + mod);
    case 'max':
      return Math.max(base, mod);
    case 'replace':
      return mod;
    case 'add':
    default:
      return base + mod;
  }
}

export interface EvaluatedLayerAudioMod {
  active: boolean;
  // Transform deltas/values
  posX: number;
  posY: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  skewX: number;
  skewY: number;
  perspective: number;
  cornerDeform: number;
  // Appearance
  opacity: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  colorMix: number;
  glow: number;
  blur: number;
  blendMix: number;
  wireframe: number;
  lineThickness: number;
  emission: number;
  // Animation & WebGL
  speed: number;
  phase: number;
  amplitude: number;
  frequency: number;
  zoom: number;
  displacement: number;
  drift: number;
  orbit: number;
  shake: number;
  pulse: number;
  distortion: number;
  uvOffset: number;
  noise: number;
  particles: number;
  density: number;
  particleSize: number;
  force: number;
  turbulence: number;
  refraction: number;
  dispersion: number;
}

const NEUTRAL_MOD: EvaluatedLayerAudioMod = {
  active: false,
  posX: 0,
  posY: 0,
  scale: 0,
  scaleX: 0,
  scaleY: 0,
  rotation: 0,
  skewX: 0,
  skewY: 0,
  perspective: 0,
  cornerDeform: 0,
  opacity: 0,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  colorMix: 0,
  glow: 0,
  blur: 0,
  blendMix: 0,
  wireframe: 0,
  lineThickness: 0,
  emission: 0,
  speed: 0,
  phase: 0,
  amplitude: 0,
  frequency: 0,
  zoom: 0,
  displacement: 0,
  drift: 0,
  orbit: 0,
  shake: 0,
  pulse: 0,
  distortion: 0,
  uvOffset: 0,
  noise: 0,
  particles: 0,
  density: 0,
  particleSize: 0,
  force: 0,
  turbulence: 0,
  refraction: 0,
  dispersion: 0,
};

/**
 * Stateful lightweight evaluator maintaining per-reaction attack/release envelopes & live meters
 * without mutating React state at 60fps.
 */
export class AudioReactivityEvaluator {
  private envState = new Map<string, number>();
  private testPulseMap = new Map<string, number>();
  private liveReactionLevels = new Map<string, number>();

  public triggerTestPulse(reactionId: string): void {
    this.testPulseMap.set(reactionId, 1.0);
  }

  public getLiveReactionLevel(reactionId: string): number {
    return this.liveReactionLevels.get(reactionId) ?? 0;
  }

  public evaluateRule(
    rule: AudioReactionRule,
    audio: AudioMetrics,
    globalCfg: GlobalAudioReactivityConfig,
    timeSec: number,
    bpm: number,
  ): number {
    const testPulse = this.testPulseMap.get(rule.id) ?? 0;
    if (testPulse > 0.005) {
      this.testPulseMap.set(rule.id, testPulse * 0.88);
    } else if (testPulse > 0) {
      this.testPulseMap.delete(rule.id);
    }

    if (!rule.enabled) {
      this.liveReactionLevels.set(rule.id, 0);
      return 0;
    }

    const hasSignal =
      audio.source !== 'none' ||
      rule.source === 'lfo' ||
      rule.source === 'bpm' ||
      rule.source === 'macro' ||
      rule.source === 'envelope' ||
      testPulse > 0.01;

    if (!hasSignal || (globalCfg.paused && testPulse <= 0.01)) {
      const prev = this.envState.get(rule.id) ?? 0;
      const decayed = prev * 0.85;
      this.envState.set(rule.id, decayed < 0.001 ? 0 : decayed);
      this.liveReactionLevels.set(rule.id, decayed);
      return decayed;
    }

    let raw = readAudioSourceValue(rule.source, audio, timeSec, bpm, rule.bpmDivision);
    if (testPulse > raw) raw = testPulse;

    // Optional BPM quantization gate
    if (rule.bpmSync && rule.source !== 'bpm' && rule.source !== 'lfo') {
      const beatsPerSec = Math.max(40, bpm) / 60;
      const divMult = DIVISION_MULT[rule.bpmDivision] ?? 1;
      const phase = (timeSec * beatsPerSec * divMult) % 1;
      const gate = Math.pow(1 - phase, 1.5);
      raw = raw * (0.35 + 0.65 * gate);
    }

    // Threshold & sensitivity
    raw = Math.max(0, raw - rule.threshold) * rule.sensitivity;
    if (rule.threshold > 0 && rule.threshold < 0.95) {
      raw = raw / (1 - rule.threshold);
    }
    raw = Math.max(0, Math.min(1, raw));

    // Curve & invert
    let shaped = applyCurve(raw, rule.curve);
    if (rule.invert) shaped = 1 - shaped;

    // Attack / Release + smoothing
    const prev = this.envState.get(rule.id) ?? 0;
    const baseRate = shaped > prev ? rule.attack : rule.release;
    const smoothFactor = 1 - Math.max(0, Math.min(0.95, rule.smoothing)) * 0.85;
    const alpha = Math.max(0.02, Math.min(1, baseRate * smoothFactor));
    let next = prev + (shaped - prev) * alpha;

    // Accessibility flash-rate limiter
    const maxDelta = globalCfg.reducedMotion
      ? Math.min(0.12, globalCfg.flashLimit * 0.35)
      : Math.max(0.08, globalCfg.flashLimit);
    if (Math.abs(next - prev) > maxDelta) {
      next = prev + Math.sign(next - prev) * maxDelta;
    }

    this.envState.set(rule.id, next);

    // Map into [min, max], apply intensity, multiplier, global caps & reduced motion
    const ranged = rule.min + next * (rule.max - rule.min);
    const motionScale = globalCfg.reducedMotion ? 0.35 : 1.0;
    const effIntensity = Math.min(
      globalCfg.maxIntensityCap,
      rule.intensity * globalCfg.globalIntensity * motionScale,
    );
    const out = Math.max(0, Math.min(2.5, ranged * effIntensity * rule.multiplier));
    this.liveReactionLevels.set(rule.id, Math.min(1, out));
    return out;
  }

  public evaluateLayer(
    layer: Layer,
    audio: AudioMetrics,
    globalCfg: GlobalAudioReactivityConfig = DEFAULT_GLOBAL_AUDIO_CONFIG,
    timeSec: number,
    bpm: number,
  ): EvaluatedLayerAudioMod {
    const ar = layer.audioReactivity;
    if (!globalCfg.masterEnabled || !ar || !ar.enabled || ar.reactions.length === 0) {
      return NEUTRAL_MOD;
    }

    const out: EvaluatedLayerAudioMod = { ...NEUTRAL_MOD, active: true };
    let anyActive = false;

    for (const rule of ar.reactions.slice(0, 4)) {
      if (!rule.enabled) {
        this.liveReactionLevels.set(rule.id, 0);
        continue;
      }
      anyActive = true;
      const v = this.evaluateRule(rule, audio, globalCfg, timeSec, bpm);
      const key = rule.target as AudioReactionTarget;
      out[key] = combineValue(out[key], v, rule.combineMode);
    }

    out.active = anyActive;
    return out;
  }
}

export const sharedAudioReactivityEvaluator = new AudioReactivityEvaluator();
