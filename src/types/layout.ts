import type {
  AspectRatio,
  AudioMetrics,
  BlendMode,
  ExternalCameraConfig,
  FxPreset,
  GeneratorId,
  Layer,
  PostFxId,
  ResolutionScale,
  Scene,
  Show,
  StudioState,
} from './visuals';

export type DockPanelId =
  | 'medios'
  | 'capas'
  | 'escenas'
  | 'efectos'
  | 'inspector'
  | 'timeline'
  | 'stage'
  | 'output'
  | 'cameras'
  | 'audio'
  | 'historial'
  | 'propiedades3d';

export type DockZone = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'floating' | 'window';

export type WorkspacePresetId =
  | 'edicion'
  | 'stage'
  | 'directo'
  | 'capas'
  | 'efectos'
  | 'color'
  | 'audio'
  | '3d'
  | 'compacto'
  | 'personalizado';

export type ViewerMode = 'dual' | 'preview' | 'stage' | 'split';

export type InspectorTabId =
  | 'transformar'
  | 'apariencia'
  | 'efectos'
  | 'audio'
  | 'animacion'
  | '3d'
  | 'mezcla'
  | 'avanzado';

export type LeftRailTabId =
  | 'medios'
  | 'capas'
  | 'escenas'
  | 'efectos'
  | 'cameras'
  | 'textos'
  | 'formas'
  | '3d'
  | 'favoritos';

export interface FloatingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowBounds {
  screenX: number;
  screenY: number;
  width: number;
  height: number;
  monitorSignature: string;
}

export interface DockPanelState {
  id: DockPanelId;
  title: string;
  zone: DockZone;
  visible: boolean;
  pinned: boolean;
  maximized: boolean;
  order: number;
  floatingRect: FloatingRect;
  windowBounds?: WindowBounds;
}

export interface WorkspaceLayout {
  id: WorkspacePresetId;
  name: string;
  description: string;
  isCustom?: boolean;
  leftWidth: number;
  rightWidth: number;
  bottomHeight: number;
  viewerMode: ViewerMode;
  activeLeftTab: LeftRailTabId;
  activeRightTab: InspectorTabId;
  activeBottomTab: 'capas' | 'timeline' | 'audio' | 'colaFx' | 'historial';
  panels: Record<DockPanelId, DockPanelState>;
}

export interface SavedCustomWorkspace {
  id: string;
  name: string;
  basePreset: WorkspacePresetId;
  updatedAt: number;
  layout: WorkspaceLayout;
}

export interface UserPreferences {
  expertMode: boolean;
  compactMode: boolean;
  showSafeAreas: boolean;
  showGrid: boolean;
  showGuides: boolean;
  showRuler: boolean;
  snapEnabled: boolean;
  viewerZoom: number; // 0 = fit, or 0.5..2
  onboardingDismissed: boolean;
  recentGenerators: GeneratorId[];
  recentFx: PostFxId[];
  favoritePanels: DockPanelId[];
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  kind: 'show' | 'layout';
}

export interface DockStateSnapshot {
  timestamp: number;
  show: Show;
  studio: StudioState;
  editingSceneId: string;
  liveSceneId: string;
  selectedLayerId: string | null;
  selectedLayerIds: string[];
  activeWorkspaceId: WorkspacePresetId;
  activeInspectorTab: InspectorTabId;
  favoriteFx: PostFxId[];
  fxPresets: FxPreset[];
  favorites: GeneratorId[];
  resolutionScale: ResolutionScale;
  fps: number;
  audioSource: AudioMetrics['source'];
  vuLevel: number;
  webcamActive: boolean;
  screenActive: boolean;
  externalCameras: ExternalCameraConfig[];
  audienceCount: number;
  history: HistoryEntry[];
  studioPlaying: boolean;
  studioPlayhead: number;
  loopPlayback: boolean;
  playbackSpeed: number;
}

export type DockRemoteAction =
  | { type: 'SELECT_SCENE'; sceneId: string }
  | { type: 'LAUNCH_SCENE_LIVE'; sceneId: string }
  | { type: 'ADD_SCENE' }
  | { type: 'SELECT_LAYER'; layerId: string | null }
  | { type: 'UPDATE_LAYER'; layerId: string; patch: Partial<Layer> }
  | { type: 'TOGGLE_LAYER_VISIBLE'; layerId: string }
  | { type: 'TOGGLE_LAYER_LOCK'; layerId: string }
  | { type: 'DUPLICATE_LAYER'; layerId: string }
  | { type: 'DELETE_LAYER'; layerId: string }
  | { type: 'SET_LAYER_BLEND'; layerId: string; blendMode: BlendMode }
  | { type: 'ADD_FX'; layerId: string; fxType: PostFxId }
  | { type: 'REMOVE_FX'; layerId: string; fxId: string }
  | { type: 'TOGGLE_FAVORITE_FX'; fxType: PostFxId }
  | { type: 'SAVE_FX_PRESET'; preset: FxPreset }
  | { type: 'DELETE_FX_PRESET'; presetId: string }
  | { type: 'ADD_GENERATOR'; generator: GeneratorId }
  | { type: 'TOGGLE_BLACKOUT' }
  | { type: 'SET_MASTER_OPACITY'; value: number }
  | { type: 'SET_BPM'; bpm: number }
  | { type: 'TAP_TEMPO' }
  | { type: 'TOGGLE_DEMO_BEAT' }
  | { type: 'TOGGLE_MIC' }
  | { type: 'SET_AUDIO_REACTIVITY'; value: number }
  | { type: 'SET_AUDIO_SMOOTH'; value: number }
  | { type: 'TOGGLE_WEBCAM' }
  | { type: 'TOGGLE_SCREEN' }
  | { type: 'OPEN_AUDIENCE_MODAL' }
  | { type: 'SET_ASPECT_RATIO'; aspectRatio: AspectRatio }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SET_PLAYHEAD'; sec: number }
  | { type: 'TOGGLE_LOOP' }
  | { type: 'SET_PLAYBACK_SPEED'; speed: number }
  | { type: 'UPDATE_SCENE'; sceneId: string; patch: Partial<Scene> };

export type DockSyncMessage =
  | { type: 'PING'; panelId?: DockPanelId; timestamp: number }
  | { type: 'PONG'; panelId?: DockPanelId; timestamp: number }
  | { type: 'REQUEST_SNAPSHOT'; panelId: DockPanelId; timestamp: number }
  | { type: 'STATE_SNAPSHOT'; snapshot: DockStateSnapshot }
  | { type: 'ACTION_DISPATCH'; action: DockRemoteAction; sourcePanel: DockPanelId }
  | { type: 'PANEL_OPENED'; panelId: DockPanelId; bounds: WindowBounds }
  | { type: 'PANEL_CLOSED'; panelId: DockPanelId }
  | { type: 'PANEL_DOCK_BACK'; panelId: DockPanelId }
  | { type: 'PANEL_BOUNDS_UPDATE'; panelId: DockPanelId; bounds: WindowBounds }
  | { type: 'STAGE_FRAME'; dataUrl: string; width: number; height: number; timestamp: number }
  | { type: 'PREVIEW_FRAME'; dataUrl: string; width: number; height: number; timestamp: number };
