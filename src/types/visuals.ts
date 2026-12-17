import type {
  AudioAnalysisState,
  AudioBands7,
  AudioInputMode,
  LayerAudioReactivity,
} from './audioReactivity';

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
  | 'starwars'
  | 'Muse'
  | '60s & 70s'
  | 'Meteorología'
  | 'Focos'
  | 'Ciencia Ficción';

export type GeneratorId =
  // Geometría y Líneas (12)
  | 'parallelLines'
  | 'moireLines'
  | 'geoTessellation'
  | 'bauhausArcs'
  | 'bricks3d'
  | 'radialBeams'
  | 'polygon'
  | 'object3d'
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
  | 'swTunelWarp'
  // External standalone WebGL packs (Muse 35, 60s & 70s 35, ikasNOVA 35, Meteorología 40, Focos 42, Ciencia Ficción 42)
  | `muse_${string}`
  | `retro_${string}`
  | `ikas35_${string}`
  | `meteo_${string}`
  | `foco_${string}`
  | `scifi_${string}`;

export type FxCategory =
  | 'Básicos'
  | 'Luz'
  | 'Cámara'
  | 'Color'
  | 'Retro'
  | 'Glitch'
  | 'Distorsión'
  | 'Partículas'
  | 'Naturaleza'
  | 'Texturas'
  | 'Transiciones'
  | 'Desenfoque'
  | 'Movimiento'
  | 'Superposiciones'
  | 'Tiempo'
  | 'Estilizados'
  | 'Reactivos al audio';

export type PostFxId =
  // Legacy 22 Post-FX (100% backward compatible)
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
  | 'invertThreshold'
  // 1. Básicos
  | 'fx_brillo'
  | 'fx_contraste'
  | 'fx_saturacion'
  | 'fx_exposicion'
  | 'fx_opacidad'
  | 'fx_mezcla_capas'
  // 2. Luz
  | 'fx_light_leak'
  | 'fx_lens_flare'
  | 'fx_halation'
  | 'fx_destello'
  | 'fx_rayos_luz'
  | 'fx_parpadeo_suave'
  // 3. Cámara
  | 'fx_shake'
  | 'fx_zoom_lento'
  | 'fx_dolly'
  | 'fx_encuadre'
  | 'fx_handheld'
  // 4. Color
  | 'fx_duotono'
  | 'fx_triada'
  | 'fx_lut_simulada'
  | 'fx_temperatura'
  | 'fx_tinte'
  | 'fx_blanco_negro'
  | 'fx_posterizacion'
  // 5. Retro
  | 'fx_super8'
  | 'fx_scanlines'
  | 'fx_aberracion_cromatica'
  | 'fx_saltos_fotograma'
  | 'fx_papel_viejo'
  // 6. Glitch
  | 'fx_rgb_split'
  | 'fx_bloqueo_digital'
  | 'fx_corrupcion_datos'
  | 'fx_desplazamiento_h'
  | 'fx_pixel_sorting'
  | 'fx_ruido_digital'
  // 7. Distorsión
  | 'fx_ondas'
  | 'fx_bulge'
  | 'fx_displacement'
  // 8. Partículas
  | 'fx_part_polvo'
  | 'fx_part_chispas'
  | 'fx_part_confeti'
  | 'fx_part_bokeh'
  | 'fx_part_brasas'
  | 'fx_part_nieve'
  | 'fx_part_lluvia'
  // 9. Naturaleza
  | 'fx_nat_humo'
  | 'fx_nat_niebla'
  | 'fx_nat_nubes'
  | 'fx_nat_fuego'
  | 'fx_nat_agua'
  | 'fx_nat_hojas'
  | 'fx_nat_arena'
  // 10. Texturas
  | 'fx_tex_papel'
  | 'fx_tex_yeso'
  | 'fx_tex_metal'
  | 'fx_tex_cristal'
  | 'fx_tex_tela'
  | 'fx_tex_ruido_organico'
  // 11. Transiciones
  | 'fx_tr_fundido'
  | 'fx_tr_barrido'
  | 'fx_tr_zoom'
  | 'fx_tr_glitch'
  | 'fx_tr_light_leak'
  | 'fx_tr_cortinilla'
  | 'fx_tr_flash'
  // 12. Desenfoque
  | 'fx_blur_gaussian'
  | 'fx_blur_motion'
  | 'fx_blur_tilt_shift'
  | 'fx_blur_bokeh'
  // 13. Movimiento
  | 'fx_mov_zoom_pulse'
  | 'fx_mov_rotacion'
  | 'fx_mov_oscilacion'
  | 'fx_mov_deriva'
  | 'fx_mov_orbita'
  | 'fx_mov_rebote'
  // 14. Superposiciones
  | 'fx_ov_film_grain'
  | 'fx_ov_dust'
  | 'fx_ov_scratches'
  | 'fx_ov_light_leaks'
  | 'fx_ov_vignette'
  | 'fx_ov_bokeh'
  | 'fx_ov_lens_dirt'
  // 15. Tiempo
  | 'fx_time_slow_motion'
  | 'fx_time_speed_ramp'
  | 'fx_time_freeze_frame'
  | 'fx_time_reverse'
  | 'fx_time_loop'
  | 'fx_time_stutter'
  // 16. Estilizados
  | 'fx_sty_cartoon'
  | 'fx_sty_sketch'
  | 'fx_sty_ascii'
  | 'fx_sty_neon'
  | 'fx_sty_watercolor'
  | 'fx_sty_pixel_art'
  // 17. Reactivos al audio
  | 'fx_aud_pulse_graves'
  | 'fx_aud_onda_frecuencia'
  | 'fx_aud_destello_beat'
  | 'fx_aud_escala_amplitud'
  | 'fx_aud_color_energia';

export interface FlagFxConfig {
  windStrength: number; // 0..2
  windDirection: number; // -180..180 deg (0 = left pinned, blowing right)
  speed: number; // 0.1..4
  turbulence: number; // 0..1
  stiffness: number; // 0..1
  amplitude: number; // 0..1
  frequency: number; // 0.5..4
  damping: number; // 0..1
  folds: number; // 1..8
}

export interface FxPreset {
  id: string;
  name: string;
  fx: Omit<PostFxInstance, 'id'>[];
  createdAt: number;
}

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

export interface QuadPoint {
  x: number; // normalized [0..1] across canvas width
  y: number; // normalized [0..1] across canvas height (0 = top, 1 = bottom)
}

export type QuadCorners = [QuadPoint, QuadPoint, QuadPoint, QuadPoint]; // TL, TR, BR, BL

export interface LayerTransform {
  x: number; // -1..1
  y: number; // -1..1
  layerScale: number; // 0.1..3
  contentScale: number; // 0.1..3
  rotation: number; // -180..180 deg
  width?: number; // normalized 0.1..3 (default 1)
  height?: number; // normalized 0.1..3 (default 1)
  skewX?: number; // -60..60 deg
  skewY?: number; // -60..60 deg
  lockAspect?: boolean;
  showMeshGrid?: boolean;
  quad?: QuadCorners; // Free 4-corner homography deformation
}

export type PolygonMotionMode = 'static' | 'oscillate' | 'orbit' | 'drift' | 'path';

export interface PolygonConfig {
  sides: number; // 3..64
  radius: number; // 0.08..0.95
  fillColor: string;
  strokeColor: string;
  strokeWidth: number; // 0..32
  opacity: number; // 0..1
  rotation: number; // deg
  rotationSpeed: number; // deg/s (0..180)
  rotationDir: 1 | -1;
  motion: PolygonMotionMode;
  amplitude: number; // 0..0.45
  frequency: number; // 0.1..5
  seed: number;
}

export type Object3DShape =
  | 'cube'
  | 'sphere'
  | 'torus'
  | 'octahedron'
  | 'icosahedron'
  | 'pyramid'
  | 'cylinder';

export type Object3DViewMode =
  | 'solid'
  | 'solidEdges'
  | 'wireframe'
  | 'hardEdges'
  | 'translucentWire'
  | 'xray';

export interface Object3DConfig {
  shape: Object3DShape;
  viewMode: Object3DViewMode;
  meshColor: string;
  faceColor: string;
  edgeThickness: number; // 0.5..6
  meshOpacity: number; // 0..1
  faceOpacity: number; // 0..1
  showFaces: boolean;
  showVertices: boolean;
  edgeAngleThreshold: number; // 1..89 deg
  subdivisions: number; // 1..5
  rotSpeedX: number; // -3..3
  rotSpeedY: number; // -3..3
  rotSpeedZ: number; // -3..3
}

export type ExternalCameraStatus = 'idle' | 'requesting' | 'active' | 'disconnected' | 'error';

export interface ExternalCameraConfig {
  id: string;
  name: string;
  deviceId: string;
  deviceLabel?: string;
  status: ExternalCameraStatus;
  errorMessage?: string;
  activeInPublic?: boolean;
  createdAt: number;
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
  speed?: number; // 0.1..4 (default 1)
  blendMode?: BlendMode; // default 'normal'
  flagConfig?: FlagFxConfig;
}

export type ColorMode =
  | 'original'
  | 'solido'
  | 'degradadoLineal'
  | 'degradadoRadial'
  | 'tinte';

export type LayerGeometryKind =
  | 'rectangular'
  | 'cuadrada'
  | 'circular'
  | 'lineal'
  | 'puntual'
  | 'organica';

export interface LayerBorderConfig {
  soportado: boolean;
  activo: boolean;
  grosor: number; // 0..40 px
  color: string; // HEX
  brillo: number; // 0..1 (0..100%)
  radio: number; // 0..60 px
  suavizado: number; // 0..10 px
  opacidad: number; // 0..1 (0..100%)
}

export interface LayerApariencia {
  modoColor: ColorMode;
  colorA: string;
  colorB: string;
  anguloDegradado: number; // 0..360 deg
  mezclaDegradado: number; // 0..1 (0..100%)
  intensidadColor: number; // 0..2 (0..200%)
  geometria: LayerGeometryKind;
  borde: LayerBorderConfig;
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
  polygonConfig?: PolygonConfig;
  object3dConfig?: Object3DConfig;
  apariencia?: LayerApariencia;
  audioReactivity?: LayerAudioReactivity;
  customGlsl?: string;
  mediaUrl?: string;
  videoUrl?: string;
  mediaName?: string;
  previewUrl?: string;
  thumbnailUrl?: string;
  previewStatus?: 'loading' | 'ready' | 'error' | 'empty' | 'unsupported';
  previewError?: string;
  mediaFit?: 'contain' | 'cover';
  mediaNaturalWidth?: number;
  mediaNaturalHeight?: number;
  audiencePeerId?: string;
  cameraId?: string;
  locked?: boolean;
  groupId?: string;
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
  source: AudioInputMode;
  bands?: AudioBands7;
  rms?: number;
  peak?: number;
  energy?: number;
  centroid?: number;
  tonal?: number;
  kick?: number;
  snare?: number;
  hihat?: number;
  onset?: number;
  bpmPhase?: number;
  detectedBpm?: number;
  clipping?: boolean;
  analysisState?: AudioAnalysisState;
  manualEnvelope?: number;
  macroValue?: number;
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
  apariencia?: LayerApariencia;
}

export interface PostFxMeta {
  id: PostFxId;
  label: string;
  category: FxCategory;
  kind: string;
  shaderGroup: 'core' | 'ext' | 'flag';
  shaderIndex: number;
  paramALabel: string;
  paramBLabel: string;
  defaultAmount?: number;
  defaultSpeed?: number;
  defaultBlendMode?: BlendMode;
  description?: string;
}

export interface StageSyncMessage {
  type: 'STATE_SYNC' | 'AUDIO_TICK' | 'PING' | 'PONG' | 'STAGE_READY' | 'MEDIA_FRAME';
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
  mediaKey?: string;
  mediaFrame?: ImageBitmap | string;
  timestamp: number;
}
