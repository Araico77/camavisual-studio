export type WorkspaceMode = 'live' | 'studio';

export type AspectRatio = '16:9' | '4:3' | '9:16' | '3:4' | '1:1';

export type ResolutionScale = 0.5 | 0.75 | 1;

export type GpuTier = 'GPU Bajo' | 'GPU Medio' | 'GPU Alto';

export type GeneratorCategory =
  | 'Geometría y Líneas'
  | 'Fractales'
  | 'Audio y Ondas'
  | 'Atmósfera y Orgánico'
  | 'Cámaras, Media y Custom'
  | 'ikasNOVA'
  | 'starwars';

export type GeneratorId =
  // Geometría y Líneas (12)
  | 'parallelLines'
  | 'moireLines'
  | 'geoTessellation'
  | 'bauhausArcs'
  | 'bricks3d'
  | 'radialBeams'
  | 'polygon'
  | 'glowGrid'
  | 'laserGrid'
  | 'cyberRings'
  | 'mandala'
  | 'lissajous'
  // Fractales (2)
  | 'fractalKifs'
  | 'fractalJulia'
  // Audio y Ondas (6)
  | 'spectrum'
  | 'waveform'
  | 'ripples'
  | 'lightning'
  | 'neonSnake'
  | 'tunnel'
  // Atmósfera y Orgánico (21)
  | 'floresta'
  | 'floresta2'
  | 'koiFish'
  | 'waterBubbles'
  | 'botanicalVine'
  | 'ferrofluid'
  | 'reaction'
  | 'curlFlow'
  | 'dunesMesh'
  | 'beads3d'
  | 'droplet'
  | 'fog'
  | 'caustics'
  | 'bokeh'
  | 'aurora'
  | 'plasma'
  | 'metaballs'
  | 'celestial'
  | 'starfield'
  | 'terrain'
  | 'background'
  // Cámaras, Media y Custom (8)
  | 'audienceCam'
  | 'webcam'
  | 'screenCapture'
  | 'adjustment'
  | 'image'
  | 'video'
  | 'text'
  | 'custom'
  // ikasNOVA (10)
  | 'ikasPentagonos'
  | 'ikasDiagonales'
  | 'ikasOndasEmision'
  | 'ikasCintaOnda'
  | 'ikasEcualizador'
  | 'ikasTecladoSintetizador'
  | 'ikasDialSintonizador'
  | 'ikasRejillaMicrofono'
  | 'ikasSurcosVinilo'
  | 'ikasRejillaFrecuencia'
  // starwars (16)
  | 'swHiperespacio'
  | 'swCampoEstrellas'
  | 'swDisparosLaser'
  | 'swImpactoBlaster'
  | 'swRejillaLaser'
  | 'swPanelesPared'
  | 'swPasilloEstelar'
  | 'swFranjasPeligro'
  | 'swModulosTecnicos'
  | 'swEscudoEnergia'
  | 'swBatallaEspacial'
  | 'swReactorCentral'
  | 'swHologramaTactico'
  | 'swTunelHiperespacio'
  | 'swEstructuraHexagonal'
  | 'swTerminalDatos'
  // starwars dinámicas (20)
  | 'swSaltoHiperespacio'
  | 'swEstrellasWarp'
  | 'swLaserCruzado'
  | 'swTurbolaser'
  | 'swImpactoEnergia'
  | 'swExplosionAnillo'
  | 'swMotoresImpulso'
  | 'swEscudoOndulante'
  | 'swReactorPulso'
  | 'swRayoTractor'
  | 'swDynBatallaEspacial'
  | 'swAsteroides'
  | 'swRadarSweep'
  | 'swHologramaGlitch'
  | 'swPanelesLuz'
  | 'swHangarLuces'
  | 'swReticulaObjetivo'
  | 'swAlarmaEstroboscopica'
  | 'swCanonIonico'
  | 'swTunelWarp';

export type PostFxId =
  | 'shapeMask'
  | 'kaleidoscope'
  | 'glitch'
  | 'hueShift'
  | 'pixelate'
  | 'mirror'
  | 'vignetteGlow'
  | 'flagWave'
  | 'trails'
  | 'filmLook'
  | 'bloom'
  | 'colorGrade'
  | 'radialBlur'
  | 'chromaKey'
  | 'strobe'
  | 'fisheye'
  | 'twist'
  | 'thermal'
  | 'sobelGlow'
  | 'halftone'
  | 'vhs'
  | 'invertThreshold';

export type BlendMode =
  | 'normal'
  | 'add'
  | 'screen'
  | 'multiply'
  | 'difference'
  | 'overlay'
  | 'softLight'
  | 'hardLight'
  | 'lighten'
  | 'darken'
  | 'exclusion'
  | 'colorDodge';

export type TransitionType =
  | 'crossfade'
  | 'fadeBlack'
  | 'cut'
  | 'wipeLeft'
  | 'wipeRight'
  | 'wipeUp'
  | 'zoom'
  | 'iris'
  | 'glitch'
  | 'pixelDissolve'
  | 'lumaWipe'
  | 'radialWipe';

export type ModulationSource =
  | 'none'
  | 'volume'
  | 'bass'
  | 'mid'
  | 'treble'
  | 'beat'
  | 'lfoSine'
  | 'lfoSaw'
  | 'lfoPulse'
  | 'midiCC'
  | 'handX'
  | 'handY'
  | 'handPinch';

export interface ModulationConfig {
  source: ModulationSource;
  depth: number; // -1..1
  smooth: number; // 0..0.98
  lfoSpeed: number; // 0.1..8
  midiCC?: number; // 0..127
}

export interface LayerTransform {
  x: number; // -1..1
  y: number; // -1..1
  layerScale: number; // 0.1..3
  contentScale: number; // 0.1..3
  rotation: number; // -180..180 deg
}

export interface LayerPerspective {
  tiltX: number; // -45..45
  tiltY: number; // -45..45
  depth: number; // 0..1
  opacity: number; // 0..1
}

export interface TextLayerConfig {
  content: string;
  fontFamily: string;
  fontSize: number; // 16..240
  align: 'left' | 'center' | 'right';
  bold: boolean;
  italic: boolean;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  customFontName?: string;
}

export interface PostFxInstance {
  id: string;
  type: PostFxId;
  enabled: boolean;
  amount: number; // 0..1
  paramA: number; // 0..1
  paramB: number; // 0..1
}

export interface Layer {
  id: string;
  name: string;
  generator: GeneratorId;
  visible: boolean;
  audioEnabled: boolean;
  blendMode: BlendMode;
  params: {
    speed: number; // 0..3
    scale: number; // 0.2..4
    density: number; // 0.1..2
    intensity: number; // 0..2
    distortion: number; // 0..2
    colorShift: number; // 0..1
  };
  modulations: Record<string, ModulationConfig>;
  palette: string[];
  dynamicColor: boolean;
  transform: LayerTransform;
  perspective: LayerPerspective;
  fx: PostFxInstance[];
  textConfig?: TextLayerConfig;
  customGlsl?: string;
  mediaUrl?: string;
  videoUrl?: string;
  mediaName?: string;
  audiencePeerId?: string;
}

export interface SceneBackground {
  mode: 'solid' | 'linear' | 'radial';
  color1: string;
  color2: string;
}

export interface GlobalImpact {
  bloom: number; // 0..1
  flash: number; // 0..1
  punch: number; // 0..1
}

export interface Scene {
  id: string;
  name: string;
  audioEnabled: boolean;
  autoAdvanceSec: number; // 0 = off
  transitionSec: number;
  transitionType: TransitionType;
  background: SceneBackground;
  impact: GlobalImpact;
  layers: Layer[];
}

export interface Show {
  version: 2;
  name: string;
  activeSceneId: string;
  transitionSec: number;
  masterOpacity: number; // 0..1
  blackout: boolean;
  lfoBpm: number;
  audioReactivity: number; // 0..1
  audioSmooth: number; // 0..1
  aspectRatio: AspectRatio;
  palette: [string, string, string, string];
  scenes: Scene[];
}

export type StudioTrackType = 'scene' | 'video' | 'audio' | 'lyrics';

export interface StudioTrack {
  id: string;
  name: string;
  type: StudioTrackType;
  muted: boolean;
  locked: boolean;
}

export interface StudioClip {
  id: string;
  trackId: string;
  type: StudioTrackType;
  name: string;
  startSec: number;
  durationSec: number;
  offsetSec: number;
  sceneId?: string;
  transitionIn?: TransitionType;
  transitionDurationSec?: number;
  mediaId?: string;
  mediaUrl?: string;
  text?: string;
  color?: string;
}

export type StudioSectionType = 'Intro' | 'Verso' | 'Estribillo' | 'Puente' | 'Drop' | 'Outro';

export interface StudioSection {
  id: string;
  label: StudioSectionType;
  startSec: number;
  color: string;
}

export type AutomationCurveKey = 'intensity' | 'speed' | 'reactivity';

export interface AutomationPoint {
  timeSec: number;
  value: number; // 0..1
}

export interface StudioState {
  tracks: StudioTrack[];
  clips: StudioClip[];
  snapPoints: number[];
  durationSec: number;
  sections: StudioSection[];
  automation: Record<AutomationCurveKey, AutomationPoint[]>;
  audioRefMediaId?: string;
}

export type SongStatus = 'Borrador' | 'Lista para Directo';

export interface MediaRef {
  id: string;
  songId: string;
  kind: 'audio' | 'video' | 'image';
  name: string;
  durationSec: number;
  peaks?: number[];
}

export interface MediaBlobRecord extends MediaRef {
  url?: string;
  blob: Blob;
}

export interface SongDocument {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  aspectRatio: AspectRatio;
  status: SongStatus;
  palette: [string, string, string, string];
  notes: string;
  show: Show;
  studio: StudioState;
  mediaRefs: MediaRef[];
  updatedAt: number;
}

export interface AudioMetrics {
  volume: number;
  bass: number;
  mid: number;
  treble: number;
  beat: number;
  bins: Uint8Array;
  waveform: Uint8Array;
  source: 'none' | 'demo' | 'mic' | 'file' | 'studio';
}

export interface HandMetrics {
  detected: boolean;
  gesture: 'None' | 'Open_Palm' | 'Closed_Fist' | 'Victory' | string;
  x: number; // 0..1
  y: number; // 0..1
  pinch: number; // 0..1
}

export interface GestureConfig {
  enabled: boolean;
  paused: boolean;
  source: 'webcam' | 'audience';
  scope: 'scene' | 'layer';
  victoryNextScene: boolean;
}

export interface AudiencePeer {
  peerId: string;
  label: string;
  status: 'pending' | 'available' | 'live';
  stream?: MediaStream;
  connectedAt: number;
}

export interface ExportSettings {
  resolution: '720P' | '1080P' | '4K';
  mode: 'frame' | 'realtime';
  durationSec: number;
  autoDuration: boolean;
  fps: 30 | 60;
}

export interface GeneratorMeta {
  id: GeneratorId;
  label: string;
  category: GeneratorCategory;
  gpu: GpuTier;
  description: string;
  defaultParams: Layer['params'];
}

export interface PostFxMeta {
  id: PostFxId;
  label: string;
  paramALabel: string;
  paramBLabel: string;
}

export interface StageSyncMessage {
  type: 'STATE_SYNC' | 'AUDIO_TICK' | 'PING' | 'PONG' | 'STAGE_READY';
  show?: Show;
  liveSceneId?: string;
  prevSceneId?: string | null;
  transitionProgress?: number;
  transitionType?: TransitionType;
  resolutionScale?: ResolutionScale;
  audio?: {
    volume: number;
    bass: number;
    mid: number;
    treble: number;
    beat: number;
  };
  hand?: HandMetrics;
  midi?: Record<number, number>;
  timestamp: number;
}
