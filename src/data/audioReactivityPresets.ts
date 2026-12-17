import type {
  AudioCombineMode,
  AudioCurveType,
  AudioReactionRule,
  AudioReactionSource,
  AudioReactionTarget,
  AudioReactivityPreset,
  AudioSourceMeta,
  AudioTargetMeta,
  BpmDivision,
  GlobalAudioReactivityConfig,
  LayerAudioReactivity,
} from '../types/audioReactivity';

export const MAX_REACTIONS_PER_LAYER = 4;

export const AUDIO_SOURCE_LIST: AudioSourceMeta[] = [
  { id: 'subBass', label: 'Subgraves (20–60 Hz)', group: 'Bandas', tooltip: 'Energía subgrave profunda (bombos sub y sintes bajos).' },
  { id: 'bass', label: 'Graves (60–250 Hz)', group: 'Bandas', tooltip: 'Cuerpo de bombo y bajo eléctrico.' },
  { id: 'lowMid', label: 'Medios-bajos (250–500 Hz)', group: 'Bandas', tooltip: 'Calidez de caja, guitarras y acordes graves.' },
  { id: 'mid', label: 'Medios (500–2.000 Hz)', group: 'Bandas', tooltip: 'Voces, sintetizadores principales y melodías.' },
  { id: 'highMid', label: 'Medios-altos (2–4 kHz)', group: 'Bandas', tooltip: 'Presencia vocal, ataque de caja y leads.' },
  { id: 'treble', label: 'Agudos (4–8 kHz)', group: 'Bandas', tooltip: 'Platillos, hi-hats y brillo armónico.' },
  { id: 'air', label: 'Aire (8–16 kHz)', group: 'Bandas', tooltip: 'Brillo superior, shimmer y aire espacial.' },
  { id: 'rms', label: 'Volumen RMS', group: 'Dinámica', tooltip: 'Nivel de sonoridad media real de la señal.' },
  { id: 'peak', label: 'Pico', group: 'Dinámica', tooltip: 'Amplitud instantánea máxima de la forma de onda.' },
  { id: 'beat', label: 'Beat', group: 'Ritmo', tooltip: 'Pulso rítmico principal detectado en tiempo real.' },
  { id: 'kick', label: 'Kick', group: 'Ritmo', tooltip: 'Transitorio de bombo en subgraves/graves.' },
  { id: 'snare', label: 'Snare', group: 'Ritmo', tooltip: 'Impacto de caja en medios y agudos.' },
  { id: 'hihat', label: 'Hi-hat', group: 'Ritmo', tooltip: 'Chasquido rápido de charles en altas frecuencias.' },
  { id: 'onset', label: 'Onset (Ataque)', group: 'Ritmo', tooltip: 'Flujo espectral positivo ante cualquier golpe o nota nueva.' },
  { id: 'bpm', label: 'BPM (Reloj)', group: 'Ritmo', tooltip: 'Onda sincronizada exactamente al tempo BPM.' },
  { id: 'energy', label: 'Energía total', group: 'Espectro', tooltip: 'Suma normalizada de energía en todo el espectro FFT.' },
  { id: 'centroid', label: 'Centroide espectral', group: 'Espectro', tooltip: 'Centro de gravedad frecuencial (grave = 0, agudo = 1).' },
  { id: 'tonal', label: 'Tono / Brillo tonal', group: 'Espectro', tooltip: 'Relación de brillo tonal y armónicos altos frente a graves.' },
  { id: 'lfo', label: 'LFO interno', group: 'Control', tooltip: 'Oscilador sinusoidal interno sincronizable al BPM.' },
  { id: 'envelope', label: 'Envelope manual', group: 'Control', tooltip: 'Disparo manual desde la consola global o botón Probar.' },
  { id: 'macro', label: 'Macro de usuario', group: 'Control', tooltip: 'Control macro global asignable a múltiples capas.' },
];

export const AUDIO_TARGET_LIST: AudioTargetMeta[] = [
  // Transformación (10)
  { id: 'posX', label: 'Posición X', category: 'Transformación', tooltip: 'Desplaza la capa horizontalmente.' },
  { id: 'posY', label: 'Posición Y', category: 'Transformación', tooltip: 'Desplaza la capa verticalmente.' },
  { id: 'scale', label: 'Escala global', category: 'Transformación', tooltip: 'Escala uniformemente la capa.' },
  { id: 'scaleX', label: 'Escala X', category: 'Transformación', tooltip: 'Estira o comprime el ancho.' },
  { id: 'scaleY', label: 'Escala Y', category: 'Transformación', tooltip: 'Estira o comprime el alto.' },
  { id: 'rotation', label: 'Rotación', category: 'Transformación', tooltip: 'Rota la capa en grados.' },
  { id: 'skewX', label: 'Skew X', category: 'Transformación', tooltip: 'Inclina horizontalmente la capa.' },
  { id: 'skewY', label: 'Skew Y', category: 'Transformación', tooltip: 'Inclina verticalmente la capa.' },
  { id: 'perspective', label: 'Perspectiva', category: 'Transformación', tooltip: 'Modula inclinación y profundidad 3D.' },
  { id: 'cornerDeform', label: 'Deformación esquinas', category: 'Transformación', tooltip: 'Deforma dinámicamente el marco de la capa.' },
  // Apariencia (12)
  { id: 'opacity', label: 'Opacidad', category: 'Apariencia', tooltip: 'Controla transparencia/visibilidad de la capa.' },
  { id: 'brightness', label: 'Brillo', category: 'Apariencia', tooltip: 'Incrementa la luminosidad general.' },
  { id: 'contrast', label: 'Contraste', category: 'Apariencia', tooltip: 'Modula el contraste visual.' },
  { id: 'saturation', label: 'Saturación', category: 'Apariencia', tooltip: 'Realza la intensidad cromática.' },
  { id: 'hue', label: 'Tono (Hue)', category: 'Apariencia', tooltip: 'Desplaza el matiz cromático.' },
  { id: 'colorMix', label: 'Color / Mezcla degradado', category: 'Apariencia', tooltip: 'Mezcla entre Color A y Color B.' },
  { id: 'glow', label: 'Glow / Halo', category: 'Apariencia', tooltip: 'Intensifica el resplandor y halo exterior.' },
  { id: 'blur', label: 'Desenfoque', category: 'Apariencia', tooltip: 'Suaviza o desenfoca la capa con el audio.' },
  { id: 'blendMix', label: 'Mezcla de capa', category: 'Apariencia', tooltip: 'Modula el peso de fusión sobre el fondo.' },
  { id: 'wireframe', label: 'Wireframe / Malla', category: 'Apariencia', tooltip: 'Activa o intensifica la malla en capas 3D/Ciencia Ficción.' },
  { id: 'lineThickness', label: 'Grosor de líneas / Borde', category: 'Apariencia', tooltip: 'Modula el grosor de aristas, polígonos o borde SDF.' },
  { id: 'emission', label: 'Intensidad de emisión', category: 'Apariencia', tooltip: 'Impulsa la potencia lumínica del shader.' },
  // Animación (10)
  { id: 'speed', label: 'Velocidad', category: 'Animación', tooltip: 'Acelera o desacelera la animación del shader.' },
  { id: 'phase', label: 'Fase', category: 'Animación', tooltip: 'Desplaza la fase temporal y cromática.' },
  { id: 'amplitude', label: 'Amplitud', category: 'Animación', tooltip: 'Aumenta la amplitud de ondas y polígonos.' },
  { id: 'frequency', label: 'Frecuencia', category: 'Animación', tooltip: 'Incrementa la frecuencia de oscilación.' },
  { id: 'zoom', label: 'Zoom', category: 'Animación', tooltip: 'Acerca o aleja el contenido de la capa.' },
  { id: 'displacement', label: 'Desplazamiento', category: 'Animación', tooltip: 'Empuja el contenido en eje X/Y.' },
  { id: 'drift', label: 'Deriva', category: 'Animación', tooltip: 'Añade flotación orgánica continua.' },
  { id: 'orbit', label: 'Órbita', category: 'Animación', tooltip: 'Genera movimiento orbital circular.' },
  { id: 'shake', label: 'Shake (Sacudida)', category: 'Animación', tooltip: 'Sacude la capa con golpes y onsets.' },
  { id: 'pulse', label: 'Pulso', category: 'Animación', tooltip: 'Pulso combinado de escala y brillo.' },
  // WebGL (10)
  { id: 'distortion', label: 'Distorsión', category: 'WebGL', tooltip: 'Aumenta la distorsión geométrica del shader.' },
  { id: 'uvOffset', label: 'Desplazamiento UV', category: 'WebGL', tooltip: 'Desplaza coordenadas UV del generador.' },
  { id: 'noise', label: 'Ruido', category: 'WebGL', tooltip: 'Modula ruido y granulado procedural.' },
  { id: 'particles', label: 'Partículas', category: 'WebGL', tooltip: 'Incrementa energía y cantidad de partículas.' },
  { id: 'density', label: 'Densidad', category: 'WebGL', tooltip: 'Modula la densidad geométrica del shader.' },
  { id: 'particleSize', label: 'Tamaño de partícula', category: 'WebGL', tooltip: 'Escala el grosor de elementos/partículas.' },
  { id: 'force', label: 'Fuerza', category: 'WebGL', tooltip: 'Fuerza de viento/campo en bandera y simulaciones.' },
  { id: 'turbulence', label: 'Turbulencia', category: 'WebGL', tooltip: 'Turbulencia dinámica en shaders y tela 3D.' },
  { id: 'refraction', label: 'Refracción', category: 'WebGL', tooltip: 'Intensifica curvatura óptica y lente.' },
  { id: 'dispersion', label: 'Dispersión', category: 'WebGL', tooltip: 'Modula dispersión cromática y desfase.' },
];

export const AUDIO_CURVE_OPTIONS: { id: AudioCurveType; label: string }[] = [
  { id: 'linear', label: 'Lineal' },
  { id: 'exponential', label: 'Exponencial (Punch)' },
  { id: 'logarithmic', label: 'Logarítmica (Suave)' },
  { id: 'smoothstep', label: 'Curva S (Smoothstep)' },
  { id: 'step', label: 'Escalón (Gate)' },
];

export const BPM_DIVISIONS: BpmDivision[] = ['1/1', '1/2', '1/4', '1/8', '1/16'];

export const COMBINE_MODE_OPTIONS: { id: AudioCombineMode; label: string }[] = [
  { id: 'add', label: 'Sumar' },
  { id: 'multiply', label: 'Multiplicar' },
  { id: 'max', label: 'Máximo' },
  { id: 'replace', label: 'Reemplazar' },
];

export const DEFAULT_GLOBAL_AUDIO_CONFIG: GlobalAudioReactivityConfig = {
  masterEnabled: true,
  paused: false,
  fftSize: 2048,
  deviceId: '',
  globalSensitivity: 1.0,
  globalIntensity: 1.0,
  gain: 1.0,
  threshold: 0.04,
  noiseFloor: 0.02,
  attack: 0.45,
  release: 0.18,
  curve: 'linear',
  normalize: true,
  autoBpm: true,
  macroValue: 0.5,
  manualEnvelope: 0,
  flashLimit: 0.85,
  maxIntensityCap: 1.0,
  reducedMotion: false,
};

export function createDefaultLayerAudioReactivity(): LayerAudioReactivity {
  return {
    enabled: false, // STRICT RULE: No layer reacts by default until user enables it
    reactions: [],
  };
}

export function createAudioReactionRule(
  partial: Partial<AudioReactionRule> = {},
): AudioReactionRule {
  return {
    id: `ar_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    enabled: true,
    source: 'bass',
    target: 'scale',
    intensity: 0.65,
    min: 0,
    max: 1,
    threshold: 0.08,
    sensitivity: 1.0,
    attack: 0.55,
    release: 0.22,
    curve: 'exponential',
    invert: false,
    multiplier: 1.0,
    smoothing: 0.25,
    bpmSync: false,
    bpmDivision: '1/4',
    combineMode: 'add',
    ...partial,
  };
}

const baseRule = (
  source: AudioReactionSource,
  target: AudioReactionTarget,
  overrides: Partial<Omit<AudioReactionRule, 'id'>> = {},
): Omit<AudioReactionRule, 'id'> => ({
  enabled: true,
  source,
  target,
  intensity: 0.65,
  min: 0,
  max: 1,
  threshold: 0.08,
  sensitivity: 1.0,
  attack: 0.55,
  release: 0.22,
  curve: 'exponential',
  invert: false,
  multiplier: 1.0,
  smoothing: 0.25,
  bpmSync: false,
  bpmDivision: '1/4',
  combineMode: 'add',
  ...overrides,
});

export const BUILTIN_AUDIO_PRESETS: AudioReactivityPreset[] = [
  {
    id: 'preset_pulso_graves',
    name: 'Pulso de graves',
    description: 'Escala y emisión suaves guiadas por graves (60–250 Hz).',
    builtin: true,
    reactions: [
      baseRule('bass', 'scale', { intensity: 0.55, attack: 0.6, release: 0.2, curve: 'exponential' }),
      baseRule('subBass', 'emission', { intensity: 0.45, attack: 0.5, release: 0.25, curve: 'smoothstep' }),
    ],
  },
  {
    id: 'preset_latido_kick',
    name: 'Latido de kick',
    description: 'Impulso limpio en escala y zoom ante cada golpe de bombo.',
    builtin: true,
    reactions: [
      baseRule('kick', 'pulse', { intensity: 0.72, threshold: 0.14, attack: 0.85, release: 0.18, curve: 'exponential' }),
    ],
  },
  {
    id: 'preset_destello_snare',
    name: 'Destello de snare',
    description: 'Brillo y glow controlados disparados por la caja.',
    builtin: true,
    reactions: [
      baseRule('snare', 'brightness', { intensity: 0.6, threshold: 0.16, attack: 0.8, release: 0.2, curve: 'exponential' }),
      baseRule('snare', 'glow', { intensity: 0.55, threshold: 0.16, attack: 0.75, release: 0.22 }),
    ],
  },
  {
    id: 'preset_chispa_hihat',
    name: 'Chispa de hi-hat',
    description: 'Dispersión y densidad ágiles con platillos y agudos.',
    builtin: true,
    reactions: [
      baseRule('hihat', 'dispersion', { intensity: 0.55, threshold: 0.12, attack: 0.85, release: 0.28 }),
      baseRule('air', 'density', { intensity: 0.4, threshold: 0.1, smoothing: 0.3 }),
    ],
  },
  {
    id: 'preset_respiracion_rms',
    name: 'Respiración RMS',
    description: 'Respiración orgánica en escala y opacidad siguiendo el volumen RMS.',
    builtin: true,
    reactions: [
      baseRule('rms', 'scale', { intensity: 0.42, attack: 0.22, release: 0.14, smoothing: 0.55, curve: 'smoothstep' }),
      baseRule('rms', 'opacity', { intensity: 0.45, min: 0.35, max: 1, attack: 0.2, release: 0.15, smoothing: 0.5, combineMode: 'replace' }),
    ],
  },
  {
    id: 'preset_zoom_beat',
    name: 'Zoom por beat',
    description: 'Zoom rítmico sincronizado al beat y cuantizado a 1/4.',
    builtin: true,
    reactions: [
      baseRule('beat', 'zoom', { intensity: 0.62, bpmSync: true, bpmDivision: '1/4', attack: 0.8, release: 0.2 }),
    ],
  },
  {
    id: 'preset_rotacion_bpm',
    name: 'Rotación por BPM',
    description: 'Giro continuo cuantizado al reloj BPM (1/2 compás).',
    builtin: true,
    reactions: [
      baseRule('bpm', 'rotation', { intensity: 0.5, bpmSync: true, bpmDivision: '1/2', curve: 'linear', smoothing: 0.35 }),
    ],
  },
  {
    id: 'preset_shake_onset',
    name: 'Shake por onset',
    description: 'Sacudida reactiva y distorsión breve ante ataques fuertes.',
    builtin: true,
    reactions: [
      baseRule('onset', 'shake', { intensity: 0.55, threshold: 0.18, attack: 0.9, release: 0.24, curve: 'exponential' }),
      baseRule('onset', 'distortion', { intensity: 0.35, threshold: 0.2, attack: 0.8, release: 0.25 }),
    ],
  },
  {
    id: 'preset_color_tono',
    name: 'Color por tono',
    description: 'Cambia el tono y la mezcla de degradado según el brillo tonal.',
    builtin: true,
    reactions: [
      baseRule('tonal', 'hue', { intensity: 0.7, smoothing: 0.45, curve: 'linear' }),
      baseRule('centroid', 'colorMix', { intensity: 0.75, smoothing: 0.4, curve: 'smoothstep', combineMode: 'replace' }),
    ],
  },
  {
    id: 'preset_glow_energia',
    name: 'Glow por energía',
    description: 'Resplandor, saturación y velocidad guiados por la energía total.',
    builtin: true,
    reactions: [
      baseRule('energy', 'glow', { intensity: 0.7, smoothing: 0.35, curve: 'smoothstep' }),
      baseRule('energy', 'speed', { intensity: 0.5, smoothing: 0.45, curve: 'linear' }),
    ],
  },
];
