export type AudioInputMode =
  | 'none'
  | 'demo'
  | 'mic'
  | 'line'
  | 'file'
  | 'video'
  | 'system'
  | 'studio';

export type AudioAnalysisState = 'idle' | 'running' | 'paused' | 'blocked' | 'error';

export type AudioReactionSource =
  | 'subBass'
  | 'bass'
  | 'lowMid'
  | 'mid'
  | 'highMid'
  | 'treble'
  | 'air'
  | 'rms'
  | 'peak'
  | 'beat'
  | 'kick'
  | 'snare'
  | 'hihat'
  | 'onset'
  | 'bpm'
  | 'energy'
  | 'centroid'
  | 'tonal'
  | 'lfo'
  | 'envelope'
  | 'macro';

export type AudioReactionTargetCategory =
  | 'Transformación'
  | 'Apariencia'
  | 'Animación'
  | 'WebGL';

export type AudioReactionTarget =
  // Transformación (10)
  | 'posX'
  | 'posY'
  | 'scale'
  | 'scaleX'
  | 'scaleY'
  | 'rotation'
  | 'skewX'
  | 'skewY'
  | 'perspective'
  | 'cornerDeform'
  // Apariencia (12)
  | 'opacity'
  | 'brightness'
  | 'contrast'
  | 'saturation'
  | 'hue'
  | 'colorMix'
  | 'glow'
  | 'blur'
  | 'blendMix'
  | 'wireframe'
  | 'lineThickness'
  | 'emission'
  // Animación (10)
  | 'speed'
  | 'phase'
  | 'amplitude'
  | 'frequency'
  | 'zoom'
  | 'displacement'
  | 'drift'
  | 'orbit'
  | 'shake'
  | 'pulse'
  // WebGL (10)
  | 'distortion'
  | 'uvOffset'
  | 'noise'
  | 'particles'
  | 'density'
  | 'particleSize'
  | 'force'
  | 'turbulence'
  | 'refraction'
  | 'dispersion';

export type AudioCurveType = 'linear' | 'exponential' | 'logarithmic' | 'smoothstep' | 'step';

export type BpmDivision = '1/1' | '1/2' | '1/4' | '1/8' | '1/16';

export type AudioCombineMode = 'add' | 'multiply' | 'max' | 'replace';

export interface AudioReactionRule {
  id: string;
  enabled: boolean;
  source: AudioReactionSource;
  target: AudioReactionTarget;
  intensity: number; // 0..1 (0..100%)
  min: number; // 0..1
  max: number; // 0..1
  threshold: number; // 0..1
  sensitivity: number; // 0.1..3
  attack: number; // 0.01..1
  release: number; // 0.01..1
  curve: AudioCurveType;
  invert: boolean;
  multiplier: number; // 0.1..4
  smoothing: number; // 0..0.95
  bpmSync: boolean;
  bpmDivision: BpmDivision;
  combineMode: AudioCombineMode;
}

export interface LayerAudioReactivity {
  enabled: boolean; // ALWAYS false by default ("No reacciona")
  reactions: AudioReactionRule[]; // Max 4 simultaneous reactions
}

export interface AudioReactivityPreset {
  id: string;
  name: string;
  description: string;
  builtin?: boolean;
  reactions: Omit<AudioReactionRule, 'id'>[];
  createdAt?: number;
}

export interface AudioBands7 {
  subBass: number; // 20–60 Hz
  bass: number; // 60–250 Hz
  lowMid: number; // 250–500 Hz
  mid: number; // 500–2000 Hz
  highMid: number; // 2000–4000 Hz
  treble: number; // 4000–8000 Hz
  air: number; // 8000–16000 Hz
}

export interface GlobalAudioReactivityConfig {
  masterEnabled: boolean; // Interruptor maestro "Audio Reactivity ON/OFF"
  paused: boolean;
  fftSize: 2048 | 4096;
  deviceId: string;
  globalSensitivity: number; // 0.2..3
  globalIntensity: number; // 0..1
  gain: number; // 0.2..3
  threshold: number; // 0..0.5
  noiseFloor: number; // 0..0.25
  attack: number; // 0.05..1
  release: number; // 0.05..1
  curve: AudioCurveType;
  normalize: boolean;
  autoBpm: boolean;
  macroValue: number; // 0..1 user macro
  manualEnvelope: number; // 0..1 manual trigger envelope
  // Accessibility & Safety (Phase 12)
  flashLimit: number; // 0.2..1 max delta per frame
  maxIntensityCap: number; // 0.2..1
  reducedMotion: boolean;
}

export interface AudioInputDeviceInfo {
  deviceId: string;
  label: string;
}

export interface AudioSourceMeta {
  id: AudioReactionSource;
  label: string;
  group: 'Bandas' | 'Dinámica' | 'Ritmo' | 'Espectro' | 'Control';
  tooltip: string;
}

export interface AudioTargetMeta {
  id: AudioReactionTarget;
  label: string;
  category: AudioReactionTargetCategory;
  tooltip: string;
}
