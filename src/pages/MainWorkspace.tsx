import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers, ListMusic, Monitor, Sliders, Sparkles, X } from 'lucide-react';
import type {
  AspectRatio,
  AudiencePeer,
  AudioMetrics,
  BlendMode,
  ExportSettings,
  ExternalCameraConfig,
  FxPreset,
  GeneratorId,
  GestureConfig,
  HandMetrics,
  Layer,
  LayerApariencia,
  LayerTransform,
  MediaBlobRecord,
  PostFxId,
  ResolutionScale,
  Scene,
  Show,
  SongDocument,
  StudioState,
  TransitionType,
  WorkspaceMode,
} from '../types/visuals';
import type {
  DockPanelId,
  DockRemoteAction,
  DockZone,
  FloatingRect,
  HistoryEntry,
  InspectorTabId,
  LeftRailTabId,
  SavedCustomWorkspace,
  UserPreferences,
  WorkspaceLayout,
  WorkspacePresetId,
} from '../types/layout';
import type {
  AudioInputDeviceInfo,
  AudioReactivityPreset,
  GlobalAudioReactivityConfig,
} from '../types/audioReactivity';
import { GENERATOR_MAP } from '../data/catalogs';
import { normalizeApariencia } from '../utils/apariencia';
import {
  ALL_PANEL_IDS,
  PANEL_REGISTRY,
  WORKSPACE_PRESETS,
  cloneWorkspaceLayout,
  mergeWithPresetDefaults,
  validateWorkspaceLayout,
} from '../data/workspaces';
import {
  createDefaultShow,
  createDefaultSong,
  createDefaultStudioState,
  createId,
  createLayer,
  createPostFx,
} from '../data/defaultShow';
import {
  deleteSong,
  loadActiveSongId,
  loadAllSongs,
  loadCustomAudioPresets,
  loadCustomWorkspaces,
  loadExternalCameras,
  loadFavoriteFx,
  loadFavoriteLayers,
  loadFxPresets,
  loadGlobalAudioConfig,
  loadLastSelection,
  loadMediaBlobsForSong,
  loadShowFromLocal,
  loadStudioFromLocal,
  loadUserPreferences,
  loadWorkspaceLayout,
  loadWorkspaceMode,
  requestPersistentStorage,
  saveActiveSongId,
  saveCustomAudioPresets,
  saveCustomWorkspaces,
  saveExternalCameras,
  saveFavoriteFx,
  saveFavoriteLayers,
  saveFxPresets,
  saveGlobalAudioConfig,
  saveLastSelection,
  saveMediaBlob,
  saveShowToLocal,
  saveSong,
  saveStudioToLocal,
  saveUserPreferences,
  saveWorkspaceLayout,
  saveWorkspaceMode,
} from '../services/storage';
import { AudioEngine } from '../services/audioEngine';
import { MidiEngine } from '../services/midiEngine';
import { MediaSourceManager, type VideoInputDeviceInfo } from '../services/mediaSources';
import { StageSyncBus } from '../services/stageSync';
import { DockSyncBus, openDetachedPanelWindow } from '../services/dockSync';
import { GestureEngine } from '../services/gestureEngine';
import { AudienceHostSession, type SignalingStatus } from '../services/audienceRtc';
import { exportCanvasVideo } from '../services/videoExporter';
import { WebGLCompositor } from '../engine/webglCompositor';
import { fetchDemoShow2 } from '../utils/demoShow2Loader';
import { assetUrl } from '../utils/assetUrl';
import {
  createPreviewForFile,
  revokeUploadedAssetUrls,
  type UploadedLayerAsset,
} from '../utils/filePreview';
import {
  downloadJsonFile,
  validateLayerJson,
  validateShowJson,
  validateSongBackupJson,
} from '../utils/formatters';
import { LayerEditorDrawer } from '../components/LayerEditorDrawer';
import { StudioTopBar } from '../components/studio/StudioTopBar';
import { CentralViewer } from '../components/studio/CentralViewer';
import { LeftDockPanels } from '../components/studio/LeftDockPanels';
import { DockedInspectorPanel } from '../components/studio/DockedInspectorPanel';
import { BottomDockPanel } from '../components/studio/BottomDockPanel';
import { StatusBar } from '../components/studio/StatusBar';
import { DockPanelFrame } from '../components/dock/DockPanelFrame';
import { DockDropOverlay } from '../components/dock/DockDropOverlay';
import { CommandPaletteModal } from '../components/studio/CommandPaletteModal';
import { ContextMenu, type ContextMenuState } from '../components/studio/ContextMenu';
import { HelpModal, SettingsModal } from '../components/studio/HelpAndSettingsModals';
import { Object3DInspectorSection } from '../components/inspector/Object3DInspectorSection';
import { AddLayerModal } from '../components/modals/AddLayerModal';
import { SetlistModal } from '../components/modals/SetlistModal';
import { ExportVideoModal } from '../components/modals/ExportVideoModal';
import { AudienceCamModal } from '../components/modals/AudienceCamModal';
import { GesturesPopover } from '../components/modals/GesturesPopover';

const EMPTY_AUDIO: AudioMetrics = {
  volume: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  beat: 0,
  bins: new Uint8Array(128),
  waveform: new Uint8Array(128).fill(128),
  source: 'none',
};

const EMPTY_HAND: HandMetrics = {
  detected: false,
  gesture: 'None',
  x: 0.5,
  y: 0.5,
  pinch: 0,
};

export function MainWorkspace() {
  const [mode, setMode] = useState<WorkspaceMode>(() => loadWorkspaceMode());
  const [show, setShow] = useState<Show>(() => loadShowFromLocal());
  const [studio, setStudio] = useState<StudioState>(() => loadStudioFromLocal());
  const [favorites, setFavorites] = useState<GeneratorId[]>(() => loadFavoriteLayers());
  const [favoriteFx, setFavoriteFx] = useState<PostFxId[]>(() => loadFavoriteFx());
  const [fxPresets, setFxPresets] = useState<FxPreset[]>(() => loadFxPresets());
  const [uploadedAssets, setUploadedAssets] = useState<UploadedLayerAsset[]>([]);
  const uploadedAssetsRef = useRef<UploadedLayerAsset[]>([]);
  uploadedAssetsRef.current = uploadedAssets;
  const sceneMediaUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      uploadedAssetsRef.current.forEach((asset) => revokeUploadedAssetUrls(asset));
      sceneMediaUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already revoked URLs
        }
      });
      sceneMediaUrlsRef.current = [];
    };
  }, []);

  // Undo / Redo stacks for Show
  const [undoStack, setUndoStack] = useState<Show[]>([]);
  const [redoStack, setRedoStack] = useState<Show[]>([]);

  // Song Library & Setlist (IndexedDB)
  const [songs, setSongs] = useState<SongDocument[]>([]);
  const [activeSongId, setActiveSongId] = useState<string>('');
  const [mediaBlobs, setMediaBlobs] = useState<MediaBlobRecord[]>([]);

  // Live scene state & transitions
  const initialSelection = useMemo(() => loadLastSelection(), []);
  const [editingSceneId, setEditingSceneId] = useState<string>(() => {
    const saved = initialSelection.editingSceneId;
    return saved && show.scenes.some((s) => s.id === saved) ? saved : show.activeSceneId;
  });
  const [liveSceneId, setLiveSceneId] = useState<string>(() => show.activeSceneId);
  const [prevLiveSceneId, setPrevLiveSceneId] = useState<string | null>(null);
  const [transitionProgress, setTransitionProgress] = useState<number>(1);
  const [activeTransitionType, setActiveTransitionType] = useState<TransitionType>('crossfade');
  const [autoLive, setAutoLive] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);

  // Layer selection, Multi-select, Clipboard, Editor Drawer & Pro Tools
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    () => initialSelection.selectedLayerId ?? show.scenes[0]?.layers[0]?.id ?? null,
  );
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [clipboardLayer, setClipboardLayer] = useState<Layer | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'params' | 'transform' | 'fx'>('params');
  const [shaderErrors, setShaderErrors] = useState<Record<string, string | null>>({});
  const [spacePanning, setSpacePanning] = useState<boolean>(false);

  // Restructured Workspaces, OBS Docking & User Preferences
  const [layout, setLayout] = useState<WorkspaceLayout>(() => loadWorkspaceLayout());
  const [layoutUndoStack, setLayoutUndoStack] = useState<WorkspaceLayout[]>([]);
  const [layoutRedoStack, setLayoutRedoStack] = useState<WorkspaceLayout[]>([]);
  const [customWorkspaces, setCustomWorkspaces] = useState<SavedCustomWorkspace[]>(() =>
    loadCustomWorkspaces(),
  );
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const [history, setHistory] = useState<HistoryEntry[]>([
    { id: 'init', label: 'Sesión iniciada en Wow! Studio', timestamp: Date.now(), kind: 'show' },
  ]);
  const [draggingPanelId, setDraggingPanelId] = useState<DockPanelId | null>(null);
  const [floatingOrder, setFloatingOrder] = useState<DockPanelId[]>([]);
  const [detachedPanelIds, setDetachedPanelIds] = useState<DockPanelId[]>([]);
  const detachedWindowsRef = useRef<Map<DockPanelId, Window>>(new Map());
  const dockBusRef = useRef<DockSyncBus | null>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  // Usability overlays & telemetry
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [pointerCoords, setPointerCoords] = useState<{ x: number; y: number } | null>(null);
  const [loopPlayback, setLoopPlayback] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [mobileSection, setMobileSection] = useState<'visor' | 'recursos' | 'inspector' | 'capas'>('visor');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  // Fullscreen Stage container ref & state (Block 1)
  const stageMonitorRootRef = useRef<HTMLDivElement | null>(null);
  const [stageFullscreen, setStageFullscreen] = useState<boolean>(false);
  const stagePopupConnectedRef = useRef<boolean>(false);

  // External Multi-Camera Manager state (Block 2)
  const [externalCameras, setExternalCameras] = useState<ExternalCameraConfig[]>(() =>
    loadExternalCameras(),
  );
  const [availableVideoDevices, setAvailableVideoDevices] = useState<VideoInputDeviceInfo[]>([]);

  // Studio Playback
  const [studioPlayhead, setStudioPlayhead] = useState<number>(0);
  const [studioPlaying, setStudioPlaying] = useState<boolean>(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  // UI & Modals
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [fps, setFps] = useState<number>(60);
  const [resolutionScale, setResolutionScale] = useState<ResolutionScale>(1);
  const [midiCount, setMidiCount] = useState<number>(0);
  const [learningParamKey, setLearningParamKey] = useState<string | null>(null);
  const [demo2Loading, setDemo2Loading] = useState<boolean>(false);
  const [addLayerOpen, setAddLayerOpen] = useState<boolean>(false);
  const [setlistOpen, setSetlistOpen] = useState<boolean>(false);
  const [exportModalState, setExportModalState] = useState<{
    open: boolean;
    variant: 'live' | 'studio';
    sceneId?: string;
  }>({ open: false, variant: 'live' });
  const [audienceModalOpen, setAudienceModalOpen] = useState<boolean>(false);
  const [gesturesPopoverOpen, setGesturesPopoverOpen] = useState<boolean>(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  // Hardware & Realtime states
  const [audioSource, setAudioSource] = useState<AudioMetrics['source']>('none');
  const [globalAudioConfig, setGlobalAudioConfig] = useState<GlobalAudioReactivityConfig>(() =>
    loadGlobalAudioConfig(),
  );
  const [customAudioPresets, setCustomAudioPresets] = useState<AudioReactivityPreset[]>(() =>
    loadCustomAudioPresets(),
  );
  const [audioDevices, setAudioDevices] = useState<AudioInputDeviceInfo[]>([]);
  const [audioBlocked, setAudioBlocked] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [vuLevel, setVuLevel] = useState<number>(0);
  const [webcamActive, setWebcamActive] = useState<boolean>(false);
  const [screenActive, setScreenActive] = useState<boolean>(false);
  const [gestureConfig, setGestureConfig] = useState<GestureConfig>({
    enabled: false,
    paused: false,
    source: 'webcam',
    scope: 'scene',
    victoryNextScene: true,
  });
  const [handState, setHandState] = useState<HandMetrics>(EMPTY_HAND);
  const [audienceSessionCode, setAudienceSessionCode] = useState<string>('');
  const [audienceSignalingStatus, setAudienceSignalingStatus] = useState<SignalingStatus>('idle');
  const [audienceSignalingMessage, setAudienceSignalingMessage] = useState<string | null>(null);
  const [audienceManual, setAudienceManual] = useState<boolean>(false);
  const [audiencePeers, setAudiencePeers] = useState<AudiencePeer[]>([]);
  const autoInsertedPeersRef = useRef<Set<string>>(new Set());

  // Engine Refs
  const audioEngineRef = useRef<AudioEngine | null>(null);
  const midiEngineRef = useRef<MidiEngine | null>(null);
  const mediaManagerRef = useRef<MediaSourceManager | null>(null);
  const stageBusRef = useRef<StageSyncBus | null>(null);
  const gestureEngineRef = useRef<GestureEngine | null>(null);
  const audienceHostRef = useRef<AudienceHostSession | null>(null);
  const tapTimesRef = useRef<number[]>([]);
  const victoryCooldownRef = useRef<number>(0);

  const audioMetricsRef = useRef<AudioMetrics>({ ...EMPTY_AUDIO });
  const handMetricsRef = useRef<HandMetrics>({ ...EMPTY_HAND });
  const midiCCRef = useRef<Record<number, number>>({});

  // Latest state refs for loops & keyboard handlers
  const showRef = useRef(show);
  showRef.current = show;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const editingSceneIdRef = useRef(editingSceneId);
  editingSceneIdRef.current = editingSceneId;
  const liveSceneIdRef = useRef(liveSceneId);
  liveSceneIdRef.current = liveSceneId;

  const recordHistory = useCallback((label: string, kind: 'show' | 'layout' = 'show') => {
    setHistory((prev) => [
      { id: createId('hist'), label, timestamp: Date.now(), kind },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const announce = useCallback(
    (msg: string) => {
      setLiveAnnouncement(msg);
      if (msg) recordHistory(msg, 'show');
    },
    [recordHistory],
  );

  // Commit Layout change with Undo/Redo & Persistence
  const commitLayout = useCallback(
    (updater: (prev: WorkspaceLayout) => WorkspaceLayout, label?: string) => {
      setLayout((prev) => {
        const next = updater(prev);
        setLayoutUndoStack((u) => [...u.slice(-29), prev]);
        setLayoutRedoStack([]);
        saveWorkspaceLayout(next);
        return next;
      });
      if (label) recordHistory(label, 'layout');
    },
    [recordHistory],
  );

  const handleUndoLayout = useCallback(() => {
    setLayoutUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1]!;
      setLayoutRedoStack((r) => [...r, layoutRef.current]);
      setLayout(last);
      saveWorkspaceLayout(last);
      recordHistory('Layout deshecho', 'layout');
      return prev.slice(0, -1);
    });
  }, [recordHistory]);

  const handleRedoLayout = useCallback(() => {
    setLayoutRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1]!;
      setLayoutUndoStack((u) => [...u, layoutRef.current]);
      setLayout(next);
      saveWorkspaceLayout(next);
      recordHistory('Layout rehecho', 'layout');
      return prev.slice(0, -1);
    });
  }, [recordHistory]);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveUserPreferences(next);
      return next;
    });
  }, []);

  // Commit Show change with Undo snapshot
  const commitShow = useCallback((updater: (prev: Show) => Show) => {
    setShow((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-39), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const last = prevUndo[prevUndo.length - 1]!;
      setRedoStack((r) => [...r, showRef.current]);
      setShow(last);
      announce('Cambio deshecho');
      return prevUndo.slice(0, -1);
    });
  }, [announce]);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1]!;
      setUndoStack((u) => [...u, showRef.current]);
      setShow(next);
      announce('Cambio rehecho');
      return prevRedo.slice(0, -1);
    });
  }, [announce]);

  // Launch scene to Live with smooth transition
  const launchSceneToLive = useCallback(
    (sceneId: string) => {
      const currentLive = liveSceneIdRef.current;
      const target = showRef.current.scenes.find((s) => s.id === sceneId);
      if (!target) return;

      const durSec = target.transitionSec ?? showRef.current.transitionSec;
      const trType = target.transitionType ?? 'crossfade';
      setActiveTransitionType(trType);

      if (currentLive === sceneId || durSec <= 0.05 || trType === 'cut') {
        setPrevLiveSceneId(null);
        setLiveSceneId(sceneId);
        setTransitionProgress(1);
        setShow((prev) => ({ ...prev, activeSceneId: sceneId }));
        announce(`Escena en directo: ${target.name}`);
        return;
      }

      setPrevLiveSceneId(currentLive);
      setLiveSceneId(sceneId);
      setShow((prev) => ({ ...prev, activeSceneId: sceneId }));
      announce(`Transición a directo: ${target.name}`);

      const startAt = performance.now();
      const durationMs = durSec * 1000;
      const step = (now: number) => {
        const p = Math.min(1, (now - startAt) / durationMs);
        setTransitionProgress(p);
        if (p < 1) {
          window.requestAnimationFrame(step);
        } else {
          setPrevLiveSceneId(null);
        }
      };
      setTransitionProgress(0);
      window.requestAnimationFrame(step);
    },
    [announce],
  );

  // Sync Auto-Live when editing scene changes
  useEffect(() => {
    if (autoLive && editingSceneId !== liveSceneId) {
      launchSceneToLive(editingSceneId);
    }
  }, [autoLive, editingSceneId, liveSceneId, launchSceneToLive]);

  // Ensures a live mobile camera has a visible layer in BOTH editingScene & liveScene (Stage Output)
  const ensureMobilePeerLayerInStage = useCallback(
    (peerId: string, label: string) => {
      const targetSceneIds = new Set<string>([editingSceneIdRef.current, liveSceneIdRef.current]);
      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) => {
          if (!targetSceneIds.has(sc.id)) return sc;
          const existing = sc.layers.find(
            (l) => l.generator === 'audienceCam' && l.cameraId === peerId,
          );
          if (existing) {
            return existing.visible
              ? sc
              : {
                  ...sc,
                  layers: sc.layers.map((l) =>
                    l.id === existing.id ? { ...l, visible: true } : l,
                  ),
                };
          }
          // If a generic unbound audienceCam layer already exists and no peer is bound to it yet, bind it
          const unboundGeneric = sc.layers.find(
            (l) => l.generator === 'audienceCam' && !l.cameraId,
          );
          if (unboundGeneric) {
            return {
              ...sc,
              layers: sc.layers.map((l) =>
                l.id === unboundGeneric.id
                  ? { ...l, cameraId: peerId, name: label, visible: true }
                  : l,
              ),
            };
          }
          const layer = createLayer('audienceCam', {
            name: label,
            cameraId: peerId,
          });
          return { ...sc, layers: [layer, ...sc.layers] };
        }),
      }));
    },
    [commitShow],
  );

  const ensureMobilePeerLayerRef = useRef(ensureMobilePeerLayerInStage);
  ensureMobilePeerLayerRef.current = ensureMobilePeerLayerInStage;

  // Initialize services & IndexedDB songs
  useEffect(() => {
    requestPersistentStorage();

    const audio = new AudioEngine();
    const midi = new MidiEngine();
    const media = new MediaSourceManager();
    const gesture = new GestureEngine();
    const audienceHost = new AudienceHostSession(
      (peers) => {
        setAudiencePeers(peers);
        media.syncAudiencePeerStreams(peers);
        const livePeers = peers.filter((p) => p.status === 'live' && p.stream);
        media.setAudienceStream(livePeers[0]?.stream ?? null);
        // Clean up disconnected peers from autoInserted tracker
        const currentIds = new Set(peers.map((p) => p.peerId));
        for (const id of Array.from(autoInsertedPeersRef.current)) {
          if (!currentIds.has(id)) autoInsertedPeersRef.current.delete(id);
        }
        // Automatically insert live mobile camera layers into active Preview & Stage scenes
        for (const lp of livePeers) {
          if (!autoInsertedPeersRef.current.has(lp.peerId)) {
            autoInsertedPeersRef.current.add(lp.peerId);
            ensureMobilePeerLayerRef.current(lp.peerId, lp.label);
          }
        }
      },
      (status, message) => {
        setAudienceSignalingStatus(status);
        setAudienceSignalingMessage(message ?? null);
      },
    );
    const stageBus = new StageSyncBus((msg) => {
      if (msg.type === 'STAGE_READY' || msg.type === 'PONG') {
        stagePopupConnectedRef.current = true;
        stageBus.post({
          type: 'STATE_SYNC',
          show: showRef.current,
          liveSceneId: liveSceneIdRef.current,
          prevSceneId: null,
          transitionProgress: 1,
          transitionType: 'crossfade',
          resolutionScale: 1,
          timestamp: Date.now(),
        });
      }
    });
    // Detect any Stage Output (?stage=1) window that was already open before Console mounted
    stageBus.post({ type: 'PING', timestamp: Date.now() });
    const pingInterval = window.setInterval(() => {
      stageBus.post({ type: 'PING', timestamp: Date.now() });
    }, 2500);

    audioEngineRef.current = audio;
    midiEngineRef.current = midi;
    mediaManagerRef.current = media;
    gestureEngineRef.current = gesture;
    audienceHostRef.current = audienceHost;
    stageBusRef.current = stageBus;

    void midi.init(
      (count) => setMidiCount(count),
      (vals) => {
        midiCCRef.current = vals;
      },
    );

    void loadAllSongs().then(async (loaded) => {
      setSongs(loaded);
      const savedId = loadActiveSongId();
      const active = loaded.find((s) => s.id === savedId) ?? loaded[0];
      if (active) {
        setActiveSongId(active.id);
        saveActiveSongId(active.id);
        const blobs = await loadMediaBlobsForSong(active.id);
        setMediaBlobs(blobs);
      }
    });

    return () => {
      window.clearInterval(pingInterval);
      audio.dispose();
      midi.dispose();
      media.dispose();
      gesture.dispose();
      audienceHost.stop();
      stageBus.dispose();
    };
  }, []);

  // Realtime Audio + Gesture + Stage Audio Tick loop
  useEffect(() => {
    let raf = 0;
    let lastUiTick = 0;

    const tick = (now: number) => {
      const audio = audioEngineRef.current;
      if (audio) {
        const metrics = audio.sample(showRef.current.audioSmooth);
        audioMetricsRef.current = metrics;
      }

      if (gestureConfig.enabled && !gestureConfig.paused && gestureEngineRef.current) {
        const vid =
          gestureConfig.source === 'audience'
            ? mediaManagerRef.current?.getAudienceVideo() ?? null
            : mediaManagerRef.current?.getWebcamVideo() ?? null;
        const h = gestureEngineRef.current.detect(vid);
        handMetricsRef.current = h;
        if (
          gestureConfig.victoryNextScene &&
          h.detected &&
          h.gesture === 'Victory' &&
          now - victoryCooldownRef.current > 1800
        ) {
          victoryCooldownRef.current = now;
          const scenes = showRef.current.scenes;
          const idx = scenes.findIndex((s) => s.id === liveSceneIdRef.current);
          const nextScene = scenes[(idx + 1) % scenes.length];
          if (nextScene) launchSceneToLive(nextScene.id);
        }
      }

      if (now - lastUiTick >= 65) {
        lastUiTick = now;
        setVuLevel(audioMetricsRef.current.volume);
        if (gestureConfig.enabled) {
          setHandState({ ...handMetricsRef.current });
        }
        stageBusRef.current?.post({
          type: 'AUDIO_TICK',
          audio: {
            volume: audioMetricsRef.current.volume,
            bass: audioMetricsRef.current.bass,
            mid: audioMetricsRef.current.mid,
            treble: audioMetricsRef.current.treble,
            beat: audioMetricsRef.current.beat,
          },
          hand: handMetricsRef.current,
          midi: midiCCRef.current,
          timestamp: now,
        });

        // Keep all live WebRTC/camera/video elements actively decoding
        mediaManagerRef.current?.ensureVideosPlaying();

        // Bridge live video/screen/camera frames to Stage Output popup (?stage=1) as reliable JPEG DataURLs
        if (stagePopupConnectedRef.current && mediaManagerRef.current && stageBusRef.current) {
          const live = showRef.current.scenes.find((s) => s.id === liveSceneIdRef.current);
          const sentKeys = new Set<string>();
          if (live) {
            for (const layer of live.layers) {
              if (!layer.visible) continue;
              const mKey = mediaManagerRef.current.getMediaKeyForLayer(layer);
              if (!mKey || sentKeys.has(mKey)) continue;
              const src = mediaManagerRef.current.resolveLayerMedia(layer);
              if (!src) continue;
              const dataUrl = mediaManagerRef.current.captureFrameAsDataUrl(src, 640);
              if (!dataUrl) continue;
              sentKeys.add(mKey);
              stageBusRef.current.post({
                type: 'MEDIA_FRAME',
                mediaKey: mKey,
                mediaFrame: dataUrl,
                timestamp: Date.now(),
              });
            }
          }
        }
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [gestureConfig, launchSceneToLive]);

  // Broadcast show & transition state to Stage Output
  useEffect(() => {
    stageBusRef.current?.post({
      type: 'STATE_SYNC',
      show,
      liveSceneId,
      prevSceneId: prevLiveSceneId,
      transitionProgress,
      transitionType: activeTransitionType,
      resolutionScale,
      timestamp: Date.now(),
    });
  }, [show, liveSceneId, prevLiveSceneId, transitionProgress, activeTransitionType, resolutionScale]);

  // Auto-save Show, Studio, Mode & Active Song
  useEffect(() => {
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      saveShowToLocal(show);
      saveStudioToLocal(studio);
      saveWorkspaceMode(mode);
      if (activeSongId) {
        setSongs((prev) => {
          const updated = prev.map((s) =>
            s.id === activeSongId
              ? {
                  ...s,
                  bpm: show.lfoBpm,
                  aspectRatio: show.aspectRatio,
                  palette: show.palette,
                  show,
                  studio,
                  updatedAt: Date.now(),
                }
              : s,
          );
          const current = updated.find((s) => s.id === activeSongId);
          if (current) void saveSong(current);
          return updated;
        });
      }
      setSaveStatus('saved');
    }, 320);
    return () => window.clearTimeout(timer);
  }, [show, studio, mode, activeSongId]);

  // Auto-advance timer in Live mode
  useEffect(() => {
    if (!autoPlay || mode !== 'live') return;
    const current = show.scenes.find((s) => s.id === liveSceneId);
    const delaySec = current && current.autoAdvanceSec > 0 ? current.autoAdvanceSec : 8;
    const timer = window.setTimeout(() => {
      const idx = show.scenes.findIndex((s) => s.id === liveSceneId);
      const next = show.scenes[(idx + 1) % show.scenes.length];
      if (next) {
        setEditingSceneId(next.id);
        launchSceneToLive(next.id);
      }
    }, delaySec * 1000);
    return () => window.clearTimeout(timer);
  }, [autoPlay, mode, liveSceneId, show.scenes, launchSceneToLive]);

  // Switch active song
  const selectSong = useCallback(
    async (songId: string) => {
      const target = songs.find((s) => s.id === songId);
      if (!target) return;
      setActiveSongId(target.id);
      saveActiveSongId(target.id);
      setShow(target.show);
      setStudio(target.studio);
      const firstSceneId = target.show.activeSceneId || target.show.scenes[0]?.id || '';
      setEditingSceneId(firstSceneId);
      setLiveSceneId(firstSceneId);
      setUndoStack([]);
      setRedoStack([]);
      const blobs = await loadMediaBlobsForSong(target.id);
      setMediaBlobs(blobs);
      announce(`Canción cargada: ${target.title}`);
    },
    [songs, announce],
  );

  const navigateSong = useCallback(
    (delta: -1 | 1) => {
      if (songs.length <= 1) return;
      const idx = songs.findIndex((s) => s.id === activeSongId);
      const next = songs[(idx + delta + songs.length) % songs.length];
      if (next) void selectSong(next.id);
    },
    [songs, activeSongId, selectSong],
  );

  // Split clip at playhead in Studio mode (KeyS)
  const handleSplitAtPlayhead = useCallback(() => {
    setStudio((prev) => {
      const target =
        prev.clips.find(
          (c) =>
            c.id === selectedClipId &&
            studioPlayhead > c.startSec + 0.1 &&
            studioPlayhead < c.startSec + c.durationSec - 0.1,
        ) ??
        prev.clips.find(
          (c) =>
            studioPlayhead > c.startSec + 0.1 &&
            studioPlayhead < c.startSec + c.durationSec - 0.1,
        );
      if (!target) return prev;
      const leftDur = Number((studioPlayhead - target.startSec).toFixed(2));
      const rightDur = Number((target.durationSec - leftDur).toFixed(2));
      const rightClip = {
        ...target,
        id: createId('clip'),
        startSec: Number(studioPlayhead.toFixed(2)),
        durationSec: rightDur,
        offsetSec: Number((target.offsetSec + leftDur).toFixed(2)),
      };
      return {
        ...prev,
        clips: prev.clips.flatMap((c) =>
          c.id === target.id ? [{ ...c, durationSec: leftDur }, rightClip] : [c],
        ),
      };
    });
    announce('Clip dividido en el cabezal');
  }, [selectedClipId, studioPlayhead, announce]);

  // Persist external camera metadata (without streams)
  useEffect(() => {
    saveExternalCameras(externalCameras);
  }, [externalCameras]);

  // Listen to fullscreenchange on Stage monitor root container (Block 1)
  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement;
      const isStageFs = Boolean(fsEl && fsEl === stageMonitorRootRef.current);
      setStageFullscreen(isStageFs);
      mediaManagerRef.current?.ensureVideosPlaying();
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleStageMonitorFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageMonitorRootRef.current) {
        await stageMonitorRootRef.current.requestFullscreen();
      }
      mediaManagerRef.current?.ensureVideosPlaying();
    } catch {
      announce('El navegador bloqueó el modo pantalla completa');
    }
  }, [announce]);

  // Pause non-visible external camera streams for 60 FPS performance (Block 7)
  useEffect(() => {
    const media = mediaManagerRef.current;
    if (!media) return;
    const activeCamIds = new Set<string>();
    const ed = show.scenes.find((s) => s.id === editingSceneId);
    const lv = show.scenes.find((s) => s.id === liveSceneId);
    for (const sc of [ed, lv]) {
      if (!sc) continue;
      for (const l of sc.layers) {
        if (l.visible && l.cameraId) activeCamIds.add(l.cameraId);
      }
    }
    for (const cam of externalCameras) {
      if (cam.activeInPublic || audienceModalOpen) activeCamIds.add(cam.id);
      media.setExternalCameraPaused(cam.id, !activeCamIds.has(cam.id));
    }
  }, [show.scenes, editingSceneId, liveSceneId, externalCameras, audienceModalOpen]);

  // Multi-camera handlers (Block 2)
  const handleRefreshVideoDevices = useCallback(async () => {
    if (!mediaManagerRef.current) return;
    const list = await mediaManagerRef.current.enumerateVideoDevices();
    setAvailableVideoDevices(list);
  }, []);

  const handleAddExternalCamera = useCallback(
    async (deviceId: string, name: string) => {
      const media = mediaManagerRef.current;
      if (!media) return;
      const id = createId('cam');
      const pending: ExternalCameraConfig = {
        id,
        name,
        deviceId,
        status: 'requesting',
        activeInPublic: externalCameras.length === 0,
        createdAt: Date.now(),
      };
      setExternalCameras((prev) => [...prev, pending]);
      try {
        await media.startExternalCamera(id, deviceId, () => {
          setExternalCameras((prev) =>
            prev.map((c) =>
              c.id === id
                ? { ...c, status: 'disconnected', errorMessage: 'Dispositivo desconectado.' }
                : c,
            ),
          );
        });
        const list = await media.enumerateVideoDevices();
        setAvailableVideoDevices(list);
        const found = list.find((d) => d.deviceId === deviceId);
        setExternalCameras((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  deviceLabel: found?.label,
                  status: 'active',
                  errorMessage: undefined,
                }
              : c,
          ),
        );
        announce(`Cámara conectada: ${name}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error conectando la cámara.';
        setExternalCameras((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, status: 'error', errorMessage: msg } : c,
          ),
        );
        throw new Error(msg);
      }
    },
    [externalCameras.length, announce],
  );

  const handleReconnectExternalCamera = useCallback(
    async (cameraId: string) => {
      const media = mediaManagerRef.current;
      const target = externalCameras.find((c) => c.id === cameraId);
      if (!media || !target) return;
      setExternalCameras((prev) =>
        prev.map((c) =>
          c.id === cameraId ? { ...c, status: 'requesting', errorMessage: undefined } : c,
        ),
      );
      try {
        await media.startExternalCamera(cameraId, target.deviceId, () => {
          setExternalCameras((prev) =>
            prev.map((c) =>
              c.id === cameraId
                ? { ...c, status: 'disconnected', errorMessage: 'Dispositivo desconectado.' }
                : c,
            ),
          );
        });
        setExternalCameras((prev) =>
          prev.map((c) =>
            c.id === cameraId ? { ...c, status: 'active', errorMessage: undefined } : c,
          ),
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error reconectando la cámara.';
        setExternalCameras((prev) =>
          prev.map((c) =>
            c.id === cameraId ? { ...c, status: 'error', errorMessage: msg } : c,
          ),
        );
      }
    },
    [externalCameras],
  );

  const handleDeleteExternalCamera = useCallback(
    (cameraId: string) => {
      mediaManagerRef.current?.stopExternalCamera(cameraId);
      setExternalCameras((prev) => prev.filter((c) => c.id !== cameraId));
      announce('Cámara exterior eliminada y pistas liberadas');
    },
    [announce],
  );

  // Global Keyboard Shortcuts (including Block 6 pro shortcuts)
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (addLayerOpen || setlistOpen || exportModalState.open || audienceModalOpen) return;

      // Escape: deselect active element
      if (ev.key === 'Escape' && !editingLayerId) {
        if (selectedLayerId || selectedLayerIds.length > 0) {
          setSelectedLayerId(null);
          setSelectedLayerIds([]);
          return;
        }
      }

      // Undo / Redo
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        if (ev.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
        ev.preventDefault();
        handleRedo();
        return;
      }

      // Pro shortcuts: Duplicate (Ctrl+D), Copy (Ctrl+C), Paste (Ctrl+V), Delete
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'd' && selectedLayerId && modeRef.current === 'live') {
        ev.preventDefault();
        commitShow((prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc) => {
            if (sc.id !== editingSceneIdRef.current) return sc;
            const idx = sc.layers.findIndex((l) => l.id === selectedLayerId);
            if (idx < 0) return sc;
            const copy: Layer = {
              ...structuredClone(sc.layers[idx]!),
              id: createId('layer'),
              name: `${sc.layers[idx]!.name} (Copia)`,
            };
            const next = [...sc.layers];
            next.splice(idx + 1, 0, copy);
            setSelectedLayerId(copy.id);
            return { ...sc, layers: next };
          }),
        }));
        announce('Capa duplicada');
        return;
      }

      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'c' && selectedLayerId && modeRef.current === 'live') {
        const sc = showRef.current.scenes.find((s) => s.id === editingSceneIdRef.current);
        const found = sc?.layers.find((l) => l.id === selectedLayerId);
        if (found) {
          ev.preventDefault();
          setClipboardLayer(structuredClone(found));
          announce(`Capa copiada: ${found.name}`);
          return;
        }
      }

      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'v' && clipboardLayer && modeRef.current === 'live') {
        ev.preventDefault();
        const pasted: Layer = {
          ...structuredClone(clipboardLayer),
          id: createId('layer'),
          name: `${clipboardLayer.name} (Pegada)`,
        };
        commitShow((prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc) =>
            sc.id === editingSceneIdRef.current ? { ...sc, layers: [pasted, ...sc.layers] } : sc,
          ),
        }));
        setSelectedLayerId(pasted.id);
        announce(`Capa pegada: ${pasted.name}`);
        return;
      }

      if ((ev.key === 'Delete' || ev.key === 'Backspace') && selectedLayerId && !editingLayerId && modeRef.current === 'live') {
        const sc = showRef.current.scenes.find((s) => s.id === editingSceneIdRef.current);
        const target = sc?.layers.find((l) => l.id === selectedLayerId);
        if (target && !target.locked) {
          ev.preventDefault();
          commitShow((prev) => ({
            ...prev,
            scenes: prev.scenes.map((s) =>
              s.id === editingSceneIdRef.current
                ? { ...s, layers: s.layers.filter((l) => l.id !== selectedLayerId) }
                : s,
            ),
          }));
          setSelectedLayerId(null);
          setSelectedLayerIds((ids) => ids.filter((id) => id !== selectedLayerId));
          announce(`Capa eliminada: ${target.name}`);
          return;
        }
      }

      // Setlist navigation Alt + ArrowLeft / ArrowRight
      if (ev.altKey && ev.key === 'ArrowLeft') {
        ev.preventDefault();
        navigateSong(-1);
        return;
      }
      if (ev.altKey && ev.key === 'ArrowRight') {
        ev.preventDefault();
        navigateSong(1);
        return;
      }

      if (modeRef.current === 'live') {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          launchSceneToLive(editingSceneIdRef.current);
          return;
        }
        if (ev.code === 'Space') {
          ev.preventDefault();
          if (selectedLayerId) {
            setSpacePanning(true);
            return;
          }
          const scenes = showRef.current.scenes;
          const idx = scenes.findIndex((s) => s.id === liveSceneIdRef.current);
          const next = scenes[(idx + 1) % scenes.length];
          if (next) {
            setEditingSceneId(next.id);
            launchSceneToLive(next.id);
          }
          return;
        }
        if (ev.key.toLowerCase() === 'b') {
          ev.preventDefault();
          commitShow((prev) => ({ ...prev, blackout: !prev.blackout }));
          return;
        }
        if (/^[1-9]$/.test(ev.key)) {
          const idx = Number(ev.key) - 1;
          const target = showRef.current.scenes[idx];
          if (target) {
            ev.preventDefault();
            setEditingSceneId(target.id);
            launchSceneToLive(target.id);
          }
        }
      } else {
        if (ev.code === 'Space') {
          ev.preventDefault();
          setStudioPlaying((p) => !p);
          return;
        }
        if (ev.code === 'KeyS' && !ev.ctrlKey && !ev.metaKey) {
          ev.preventDefault();
          handleSplitAtPlayhead();
        }
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.code === 'Space') setSpacePanning(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    addLayerOpen,
    setlistOpen,
    exportModalState.open,
    audienceModalOpen,
    editingLayerId,
    selectedLayerId,
    selectedLayerIds.length,
    clipboardLayer,
    handleUndo,
    handleRedo,
    navigateSong,
    launchSceneToLive,
    commitShow,
    handleSplitAtPlayhead,
    announce,
  ]);

  // Derived active scenes & layers
  const editingScene = useMemo(
    () => show.scenes.find((s) => s.id === editingSceneId) ?? show.scenes[0]!,
    [show.scenes, editingSceneId],
  );
  const liveScene = useMemo(
    () => show.scenes.find((s) => s.id === liveSceneId) ?? show.scenes[0]!,
    [show.scenes, liveSceneId],
  );
  const prevLiveScene = useMemo(
    () => (prevLiveSceneId ? show.scenes.find((s) => s.id === prevLiveSceneId) ?? null : null),
    [show.scenes, prevLiveSceneId],
  );
  const editingLayer = useMemo(
    () => editingScene.layers.find((l) => l.id === editingLayerId) ?? null,
    [editingScene.layers, editingLayerId],
  );
  const activeSong = songs.find((s) => s.id === activeSongId);

  // Scene mutations
  const updateScene = useCallback(
    (sceneId: string, patch: Partial<Scene>) => {
      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)),
      }));
    },
    [commitShow],
  );

  const handleAddScene = () => {
    const num = String(show.scenes.length + 1).padStart(2, '0');
    const newScene: Scene = {
      id: createId('scene'),
      name: `${num} · Nueva Escena`,
      audioEnabled: true,
      autoAdvanceSec: 0,
      transitionSec: show.transitionSec,
      transitionType: 'crossfade',
      background: { mode: 'radial', color1: '#0a0e1f', color2: '#000000' },
      impact: { bloom: 0, flash: 0, punch: 0 },
      layers: [createLayer('aurora', { name: 'Aurora Ribbons' })],
    };
    commitShow((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setEditingSceneId(newScene.id);
    announce(`Escena creada: ${newScene.name}`);
  };

  const handleMoveScene = (sceneId: string, dir: -1 | 1) => {
    commitShow((prev) => {
      const idx = prev.scenes.findIndex((s) => s.id === sceneId);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.scenes.length) return prev;
      const arr = [...prev.scenes];
      const [item] = arr.splice(idx, 1);
      arr.splice(nextIdx, 0, item!);
      return { ...prev, scenes: arr };
    });
  };

  const handleDuplicateScene = (sceneId: string) => {
    const src = show.scenes.find((s) => s.id === sceneId);
    if (!src) return;
    const copy: Scene = {
      ...structuredClone(src),
      id: createId('scene'),
      name: `${src.name} (Copia)`,
      layers: src.layers.map((l) => ({ ...structuredClone(l), id: createId('layer') })),
    };
    commitShow((prev) => ({ ...prev, scenes: [...prev.scenes, copy] }));
    setEditingSceneId(copy.id);
  };

  const handleDeleteScene = (sceneId: string) => {
    if (show.scenes.length <= 1) return;
    const remaining = show.scenes.filter((s) => s.id !== sceneId);
    commitShow((prev) => ({
      ...prev,
      activeSceneId: prev.activeSceneId === sceneId ? remaining[0]!.id : prev.activeSceneId,
      scenes: remaining,
    }));
    if (editingSceneId === sceneId) setEditingSceneId(remaining[0]!.id);
    if (liveSceneId === sceneId) setLiveSceneId(remaining[0]!.id);
  };

  // Layer mutations (always resolves valid active scene ID safely from latest state)
  const mutateEditingLayers = useCallback(
    (fn: (layers: Layer[]) => Layer[]) => {
      commitShow((prev) => {
        const targetId = prev.scenes.some((s) => s.id === editingSceneIdRef.current)
          ? editingSceneIdRef.current
          : prev.scenes[0]?.id;
        return {
          ...prev,
          scenes: prev.scenes.map((s) =>
            s.id === targetId ? { ...s, layers: fn(s.layers) } : s,
          ),
        };
      });
    },
    [commitShow],
  );

  const handleAddLayer = useCallback(
    (generator: GeneratorId, apariencia?: LayerApariencia) => {
      const layer = createLayer(generator, apariencia ? { apariencia } : undefined);
      commitShow((prev) => {
        const editId = prev.scenes.some((s) => s.id === editingSceneIdRef.current)
          ? editingSceneIdRef.current
          : prev.scenes[0]?.id;
        const liveId = prev.scenes.some((s) => s.id === liveSceneIdRef.current)
          ? liveSceneIdRef.current
          : prev.scenes[0]?.id;
        // Apply immediately to Preview (editingScene) AND also to Stage (liveScene)
        // so visual layers never require a refresh or manual sync to appear on Stage
        const targetIds = new Set<string>();
        if (editId) targetIds.add(editId);
        if (liveId && (layoutRef.current.viewerMode === 'stage' || autoLive || editId === liveId)) {
          targetIds.add(liveId);
        }
        return {
          ...prev,
          scenes: prev.scenes.map((s) =>
            targetIds.has(s.id) ? { ...s, layers: [layer, ...s.layers] } : s,
          ),
        };
      });
      setSelectedLayerId(layer.id);
      setSelectedLayerIds([layer.id]);
      announce(`Capa añadida: ${layer.name}`);
    },
    [commitShow, autoLive, announce],
  );

  /**
   * Inserts an uploaded or dropped file layer into BOTH Left (PREVIEW) and Right (STAGE OUTPUT)
   * scenes simultaneously with unified previewUrl/thumbnailUrl so both monitors stay synced.
   */
  const insertUploadedAssetToMonitors = useCallback(
    (asset: UploadedLayerAsset, apariencia?: LayerApariencia) => {
      if (asset.status === 'unsupported') {
        announce(asset.errorMessage || 'Formato de archivo no compatible');
        return;
      }
      const isImageLike =
        asset.kind === 'image' || asset.kind === 'svg' || asset.kind === 'gif';
      const gen: GeneratorId =
        asset.kind === 'video' ? 'video' : isImageLike ? 'image' : 'text';

      let sceneUrl = asset.objectUrl;
      if ((gen === 'video' || gen === 'image') && asset.file) {
        sceneUrl = URL.createObjectURL(asset.file);
        sceneMediaUrlsRef.current.push(sceneUrl);
      }

      // For SVGs use the WebGL-safe rasterized previewUrl as mediaUrl so viewBox-only SVGs always render
      const effectiveImageUrl =
        asset.kind === 'svg' ? (asset.previewUrl || sceneUrl) : sceneUrl;
      const unifiedThumb =
        asset.thumbnailUrl ||
        asset.previewUrl ||
        asset.posterUrl ||
        (isImageLike ? effectiveImageUrl : undefined);

      const newLayer = createLayer(gen, {
        name: asset.name || asset.fileName,
        mediaName: asset.fileName,
        mediaFit: 'contain',
        previewUrl: unifiedThumb ?? undefined,
        thumbnailUrl: unifiedThumb ?? undefined,
        previewStatus:
          asset.status === 'ready'
            ? 'ready'
            : asset.status === 'loading'
              ? 'loading'
              : 'error',
        previewError: asset.errorMessage,
        mediaNaturalWidth: asset.naturalWidth,
        mediaNaturalHeight: asset.naturalHeight,
        ...(apariencia ? { apariencia } : {}),
        ...(gen === 'video' ? { videoUrl: sceneUrl } : {}),
        ...(gen === 'image' ? { mediaUrl: effectiveImageUrl } : {}),
        ...(gen === 'text'
          ? {
              textConfig: {
                content: asset.name || asset.fileName,
                fontFamily: '"Roboto Condensed", Arial, sans-serif',
                fontSize: 96,
                align: 'center',
                bold: true,
                italic: false,
                color: '#F4F1EC',
                strokeColor: '#FF2A1A',
                strokeWidth: 0,
              },
            }
          : {}),
      });

      const targetSceneIds = new Set<string>([editingSceneIdRef.current, liveSceneIdRef.current]);
      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          targetSceneIds.has(sc.id) ? { ...sc, layers: [newLayer, ...sc.layers] } : sc,
        ),
      }));
      setSelectedLayerId(newLayer.id);
      setSelectedLayerIds([newLayer.id]);
      announce(`Capa de archivo añadida en Preview y Stage: ${newLayer.name}`);
    },
    [commitShow, announce],
  );

  const handleDropMediaFile = useCallback(
    async (file: File) => {
      const asset = await createPreviewForFile(file, 'Cámaras, Media y Custom', createId('upload'));
      setUploadedAssets((prev) => [asset, ...prev]);
      insertUploadedAssetToMonitors(asset);
    },
    [insertUploadedAssetToMonitors],
  );

  const handleReplaceLayerMedia = useCallback(
    async (layerId: string, file: File) => {
      const targetSceneIds = new Set<string>([editingSceneIdRef.current, liveSceneIdRef.current]);
      // Capture old blob URLs to invalidate & revoke after replacement
      const oldUrls: string[] = [];
      for (const sc of showRef.current.scenes) {
        if (!targetSceneIds.has(sc.id)) continue;
        const found = sc.layers.find((l) => l.id === layerId);
        if (found?.mediaUrl) oldUrls.push(found.mediaUrl);
        if (found?.videoUrl) oldUrls.push(found.videoUrl);
      }

      // Immediately reflect loading status in both panels
      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          targetSceneIds.has(sc.id)
            ? {
                ...sc,
                layers: sc.layers.map((l) =>
                  l.id === layerId
                    ? { ...l, previewStatus: 'loading', previewError: undefined }
                    : l,
                ),
              }
            : sc,
        ),
      }));

      const asset = await createPreviewForFile(file, 'Cámaras, Media y Custom', createId('upload'));
      if (asset.status === 'unsupported' || asset.status === 'error') {
        commitShow((prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc) =>
            targetSceneIds.has(sc.id)
              ? {
                  ...sc,
                  layers: sc.layers.map((l) =>
                    l.id === layerId
                      ? {
                          ...l,
                          previewStatus: asset.status === 'unsupported' ? 'unsupported' : 'error',
                          previewError: asset.errorMessage,
                        }
                      : l,
                  ),
                }
              : sc,
          ),
        }));
        revokeUploadedAssetUrls(asset);
        return;
      }

      const isVideo = asset.kind === 'video';
      const sceneUrl = URL.createObjectURL(file);
      sceneMediaUrlsRef.current.push(sceneUrl);
      const effectiveUrl = asset.kind === 'svg' ? (asset.previewUrl || sceneUrl) : sceneUrl;
      const unifiedThumb = asset.thumbnailUrl || asset.previewUrl || asset.posterUrl || effectiveUrl;

      // Evict & revoke old cached media URLs so stale preview never lingers
      for (const u of oldUrls) {
        mediaManagerRef.current?.invalidateMediaUrl(u);
      }
      revokeUploadedAssetUrls(asset);

      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          targetSceneIds.has(sc.id)
            ? {
                ...sc,
                layers: sc.layers.map((l) =>
                  l.id === layerId
                    ? {
                        ...l,
                        generator: isVideo ? 'video' : 'image',
                        mediaName: file.name,
                        mediaUrl: isVideo ? undefined : effectiveUrl,
                        videoUrl: isVideo ? sceneUrl : undefined,
                        previewUrl: unifiedThumb,
                        thumbnailUrl: unifiedThumb,
                        previewStatus: 'ready',
                        previewError: undefined,
                        mediaNaturalWidth: asset.naturalWidth,
                        mediaNaturalHeight: asset.naturalHeight,
                      }
                    : l,
                ),
              }
            : sc,
        ),
      }));
      announce(`Archivo reemplazado en ambos monitores: ${file.name}`);
    },
    [commitShow, announce],
  );

  const handleDropLayerOnScene = (layerId: string, targetSceneId: string) => {
    if (targetSceneId === editingScene.id) return;
    const sourceLayer = editingScene.layers.find((l) => l.id === layerId);
    if (!sourceLayer) return;
    const cloned: Layer = { ...structuredClone(sourceLayer), id: createId('layer') };
    commitShow((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) =>
        s.id === targetSceneId ? { ...s, layers: [cloned, ...s.layers] } : s,
      ),
    }));
    announce(`Capa copiada a otra escena`);
  };

  // Sources handlers
  const updateGlobalAudioConfig = useCallback((patch: Partial<GlobalAudioReactivityConfig>) => {
    setGlobalAudioConfig((prev) => {
      const next = { ...prev, ...patch };
      saveGlobalAudioConfig(next);
      audioEngineRef.current?.setGlobalConfig(next);
      return next;
    });
  }, []);

  useEffect(() => {
    audioEngineRef.current?.setGlobalConfig(globalAudioConfig);
  }, [globalAudioConfig]);

  const handleRefreshAudioDevices = useCallback(async () => {
    const list = (await audioEngineRef.current?.enumerateAudioInputs()) ?? [];
    setAudioDevices(list);
  }, []);

  const handleResumeAudio = useCallback(async () => {
    const ok = await audioEngineRef.current?.resumeAudioContext();
    setAudioBlocked(!ok);
    if (ok) {
      setAudioError(null);
      announce('Audio del navegador reactivado');
    }
  }, [announce]);

  const handleToggleDemoBeat = () => {
    const active = audioEngineRef.current?.toggleDemoBeat(show.lfoBpm) ?? false;
    setAudioSource(active ? 'demo' : 'none');
    setAudioError(null);
    setAudioBlocked(audioEngineRef.current?.isContextBlocked() ?? false);
  };

  const handleToggleMic = async (deviceId?: string, asLineIn = false) => {
    try {
      const active =
        (await audioEngineRef.current?.toggleMicrophone(deviceId, asLineIn)) ?? false;
      setAudioSource(active ? (asLineIn ? 'line' : 'mic') : 'none');
      setAudioError(null);
      setAudioBlocked(audioEngineRef.current?.isContextBlocked() ?? false);
      if (active) void handleRefreshAudioDevices();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo acceder al micrófono.';
      setAudioError(msg);
      announce(msg);
    }
  };

  const handleToggleSystemAudio = async () => {
    try {
      const active = (await audioEngineRef.current?.toggleSystemAudio()) ?? false;
      setAudioSource(active ? 'system' : 'none');
      setAudioError(null);
      setAudioBlocked(audioEngineRef.current?.isContextBlocked() ?? false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo capturar el audio del sistema.';
      setAudioError(msg);
      announce(msg);
    }
  };

  const handleConnectVideoAudio = () => {
    const videoEl =
      document.querySelector<HTMLVideoElement>('#cv-live-media-sink video') ??
      document.querySelector<HTMLVideoElement>('video');
    if (!videoEl) {
      const msg = 'No hay ningún vídeo reproduciéndose en escena para analizar su audio.';
      setAudioError(msg);
      announce(msg);
      return;
    }
    const ok = audioEngineRef.current?.connectVideoElement(videoEl) ?? false;
    if (ok) {
      setAudioSource('video');
      setAudioError(null);
      announce('Audio de vídeo conectado al analizador FFT');
    } else {
      setAudioError(audioEngineRef.current?.getLastError() ?? 'No se pudo enlazar el vídeo.');
    }
  };

  const handleUploadLiveAudio = async (file: File) => {
    try {
      await audioEngineRef.current?.playAudioFile(file);
      setAudioSource('file');
      setAudioError(null);
      setAudioBlocked(audioEngineRef.current?.isContextBlocked() ?? false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error decodificando audio.';
      setAudioError(msg);
      announce(msg);
    }
  };

  const handleToggleWebcam = async () => {
    try {
      const active = (await mediaManagerRef.current?.toggleWebcam()) ?? false;
      setWebcamActive(active);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Permiso de cámara denegado.');
    }
  };

  const handleToggleScreen = async () => {
    try {
      const active = (await mediaManagerRef.current?.toggleScreenCapture()) ?? false;
      setScreenActive(active);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo capturar pantalla.');
    }
  };

  const handleToggleGestures = async () => {
    if (gestureConfig.enabled) {
      setGestureConfig((c) => ({ ...c, enabled: false }));
      setHandState(EMPTY_HAND);
      return;
    }
    try {
      if (gestureConfig.source === 'webcam' && !webcamActive) {
        const ok = await mediaManagerRef.current?.toggleWebcam();
        setWebcamActive(Boolean(ok));
      }
      await gestureEngineRef.current?.init();
      setGestureConfig((c) => ({ ...c, enabled: true, paused: false }));
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : 'Error iniciando el reconocimiento de gestos.',
      );
    }
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 2500), now].slice(-5);
    tapTimesRef.current = recent;
    if (recent.length >= 2) {
      const diffs: number[] = [];
      for (let i = 1; i < recent.length; i++) {
        diffs.push(recent[i]! - recent[i - 1]!);
      }
      const avgMs = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const bpm = Math.max(40, Math.min(240, Math.round(60000 / avgMs)));
      commitShow((prev) => ({ ...prev, lfoBpm: bpm }));
      audioEngineRef.current?.setBpm(bpm);
    }
  };

  // Demo2 (60 scenes)
  const handleLoadDemo2 = async () => {
    setDemo2Loading(true);
    try {
      const demo2 = await fetchDemoShow2();
      commitShow(() => demo2);
      setEditingSceneId(demo2.scenes[0]!.id);
      launchSceneToLive(demo2.scenes[0]!.id);
      announce('DemoShow 2 con 60 escenas LFO cargado');
    } catch {
      window.alert('No se pudo cargar Demo2 (60).');
    } finally {
      setDemo2Loading(false);
    }
  };

  // Show JSON export/import/restore
  const handleExportShowJson = () => {
    downloadJsonFile(`${show.name.replace(/\s+/g, '_').toLowerCase()}.show.json`, show);
  };

  const handleImportShowJson = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!validateShowJson(parsed)) {
        window.alert('El archivo JSON de show no tiene una estructura válida.');
        return;
      }
      commitShow(() => parsed);
      const firstId = parsed.activeSceneId || parsed.scenes[0]!.id;
      setEditingSceneId(firstId);
      launchSceneToLive(firstId);
    } catch {
      window.alert('No se pudo importar el Show JSON.');
    }
  };

  const handleRestoreDefaultShow = () => {
    const ok = window.confirm(
      '¿Restaurar el show por defecto? Se perderán los cambios guardados en el navegador.',
    );
    if (!ok) return;
    const def = createDefaultShow();
    commitShow(() => def);
    setStudio(createDefaultStudioState());
    setEditingSceneId(def.scenes[0]!.id);
    setLiveSceneId(def.scenes[0]!.id);
    setPrevLiveSceneId(null);
    setTransitionProgress(1);
    announce('Show restaurado por defecto');
  };

  // Layer JSON import/export
  const handleImportLayerJson = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!validateLayerJson(parsed)) {
        window.alert('El archivo .layer.json no es válido.');
        return;
      }
      const imported: Layer = { ...parsed, id: createId('layer') };
      mutateEditingLayers((ls) => [imported, ...ls]);
      setSelectedLayerId(imported.id);
    } catch {
      window.alert('No se pudo leer el archivo .layer.json.');
    }
  };

  // Studio Media Uploads persisted in IndexedDB
  const handleUploadStudioAudio = async (file: File) => {
    try {
      const info = await audioEngineRef.current?.decodeAudioForStudio(file);
      const id = createId('med-aud');
      const rec: MediaBlobRecord = {
        id,
        songId: activeSongId || 'song-default-1',
        kind: 'audio',
        name: file.name,
        durationSec: info?.durationSec ?? 30,
        peaks: info?.peaks,
        blob: file,
        url: URL.createObjectURL(file),
      };
      await saveMediaBlob(rec);
      setMediaBlobs((prev) => [...prev, rec]);
      setSongs((prev) =>
        prev.map((s) =>
          s.id === activeSongId
            ? {
                ...s,
                mediaRefs: [
                  ...s.mediaRefs,
                  {
                    id: rec.id,
                    songId: rec.songId,
                    kind: rec.kind,
                    name: rec.name,
                    durationSec: rec.durationSec,
                    peaks: rec.peaks,
                  },
                ],
              }
            : s,
        ),
      );
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Error decodificando el audio.');
    }
  };

  const handleUploadStudioVideo = async (file: File) => {
    try {
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.src = url;
      const durationSec = await new Promise<number>((resolve, reject) => {
        vid.onloadedmetadata = () => resolve(vid.duration || 15);
        vid.onerror = () => reject(new Error('No se pudo cargar el archivo de vídeo.'));
      });
      const rec: MediaBlobRecord = {
        id: createId('med-vid'),
        songId: activeSongId || 'song-default-1',
        kind: 'video',
        name: file.name,
        durationSec,
        blob: file,
        url,
      };
      await saveMediaBlob(rec);
      setMediaBlobs((prev) => [...prev, rec]);
      setSongs((prev) =>
        prev.map((s) =>
          s.id === activeSongId
            ? {
                ...s,
                mediaRefs: [
                  ...s.mediaRefs,
                  {
                    id: rec.id,
                    songId: rec.songId,
                    kind: rec.kind,
                    name: rec.name,
                    durationSec: rec.durationSec,
                  },
                ],
              }
            : s,
        ),
      );
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo cargar el vídeo.');
    }
  };

  // Video Export Execution
  const handleRunVideoExport = async (
    settings: ExportSettings,
    onProgress: (pct: number) => void,
    signal: AbortSignal,
  ) => {
    const targetScene =
      exportModalState.sceneId
        ? show.scenes.find((s) => s.id === exportModalState.sceneId) ?? liveScene
        : liveScene;

    const compositorHolder: { current: WebGLCompositor | null } = { current: null };
    try {
      await exportCanvasVideo({
        settings,
        aspectRatio: show.aspectRatio,
        filename: `${show.name.replace(/\s+/g, '_').toLowerCase()}_${settings.resolution}.mp4`,
        onProgress,
        signal,
        renderFrameAt: (canvas, timeSec) => {
          if (!compositorHolder.current) compositorHolder.current = new WebGLCompositor(canvas);
          let sceneToRender = targetScene;
          if (exportModalState.variant === 'studio') {
            const clip = studio.clips.find(
              (c) => c.type === 'scene' && timeSec >= c.startSec && timeSec < c.startSec + c.durationSec,
            );
            if (clip?.sceneId) {
              sceneToRender = show.scenes.find((s) => s.id === clip.sceneId) ?? targetScene;
            }
          }
          compositorHolder.current.render({
            timeSec,
            bpm: show.lfoBpm,
            audio: audioMetricsRef.current,
            audioReactivity: show.audioReactivity,
            hand: handMetricsRef.current,
            midiCC: midiCCRef.current,
            masterOpacity: show.masterOpacity,
            blackout: show.blackout,
            sceneA: sceneToRender,
            mediaResolver: (l) => mediaManagerRef.current?.resolveLayerMedia(l) ?? null,
          });
        },
      });
    } finally {
      compositorHolder.current?.dispose();
    }
  };

  const mediaResolver = useCallback(
    (layer: Layer) => mediaManagerRef.current?.resolveLayerMedia(layer) ?? null,
    [],
  );

  const handleShaderError = useCallback((layerId: string, error: string | null) => {
    setShaderErrors((prev) => (prev[layerId] === error ? prev : { ...prev, [layerId]: error }));
  }, []);

  // Selected layer in editing scene (auto-falls back to top layer so Inspector is always ready)
  const activeSelectedLayer = useMemo(
    () =>
      editingScene.layers.find((l) => l.id === selectedLayerId) ??
      editingScene.layers[0] ??
      null,
    [editingScene.layers, selectedLayerId],
  );

  // Persist last selection
  useEffect(() => {
    saveLastSelection({
      editingSceneId,
      selectedLayerId,
    });
  }, [editingSceneId, selectedLayerId]);

  // Track online/offline status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Sync a layer mutation to BOTH editingScene and liveScene if present in both
  const updateLayerSynced = useCallback(
    (targetId: string, patch: Partial<Layer>) => {
      const targetSceneIds = new Set<string>([editingSceneIdRef.current, liveSceneIdRef.current]);
      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          targetSceneIds.has(sc.id)
            ? {
                ...sc,
                layers: sc.layers.map((l) => (l.id === targetId ? { ...l, ...patch } : l)),
              }
            : sc,
        ),
      }));
    },
    [commitShow],
  );

  // Workspace & OBS Docking Handlers
  const handleSelectWorkspace = useCallback(
    (wsId: WorkspacePresetId) => {
      const preset = cloneWorkspaceLayout(WORKSPACE_PRESETS[wsId]);
      // Keep any pinned panels visible & preserve saved multi-monitor windowBounds
      const curPanels = layoutRef.current.panels;
      for (const pid of ALL_PANEL_IDS) {
        if (curPanels[pid].pinned) {
          preset.panels[pid] = { ...curPanels[pid] };
        } else if (curPanels[pid].windowBounds) {
          preset.panels[pid].windowBounds = curPanels[pid].windowBounds;
        }
      }
      commitLayout(() => preset, `Espacio de trabajo: ${preset.name}`);
      if (wsId === 'compacto') {
        updatePrefs({ compactMode: true });
      }
      setMode(wsId === 'edicion' ? 'studio' : 'live');
      announce(`Espacio cambiado a ${preset.name}`);
    },
    [commitLayout, updatePrefs, announce],
  );

  const handleDockPanelToZone = useCallback(
    (panelId: DockPanelId, zone: DockZone) => {
      const win = detachedWindowsRef.current.get(panelId);
      if (win && !win.closed) {
        try {
          win.close();
        } catch {
          // Ignore
        }
      }
      detachedWindowsRef.current.delete(panelId);
      setDetachedPanelIds(Array.from(detachedWindowsRef.current.keys()));

      commitLayout((prev) => {
        const next: WorkspaceLayout = {
          ...prev,
          panels: {
            ...prev.panels,
            [panelId]: {
              ...prev.panels[panelId],
              zone,
              visible: true,
              maximized: false,
            },
          },
        };
        if (zone === 'left' && ['medios', 'capas', 'escenas', 'efectos', 'cameras'].includes(panelId)) {
          next.activeLeftTab = panelId as LeftRailTabId;
        }
        if (zone === 'bottom' && ['capas', 'timeline', 'audio', 'historial'].includes(panelId)) {
          next.activeBottomTab = panelId as 'capas' | 'timeline' | 'audio' | 'historial';
        }
        return next;
      }, `Panel ${PANEL_REGISTRY[panelId].shortTitle} acoplado en ${zone}`);

      if (zone === 'floating') {
        setFloatingOrder((prev) => [...prev.filter((id) => id !== panelId), panelId]);
      }
    },
    [commitLayout],
  );

  const handlePopOutPanel = useCallback(
    (panelId: DockPanelId) => {
      const existing = detachedWindowsRef.current.get(panelId);
      if (existing && !existing.closed) {
        existing.focus();
        return;
      }
      const savedBounds = layoutRef.current.panels[panelId]?.windowBounds;
      const popup = openDetachedPanelWindow(panelId, savedBounds);
      if (!popup) {
        // Fallback smoothly to in-app floating window if browser blocks popups
        handleDockPanelToZone(panelId, 'floating');
        announce(`Ventana flotante activada para ${PANEL_REGISTRY[panelId].title}`);
        return;
      }
      detachedWindowsRef.current.set(panelId, popup);
      setDetachedPanelIds(Array.from(detachedWindowsRef.current.keys()));
      commitLayout(
        (prev) => ({
          ...prev,
          panels: {
            ...prev.panels,
            [panelId]: {
              ...prev.panels[panelId],
              zone: 'window',
              visible: true,
              maximized: false,
            },
          },
        }),
        `Panel desacoplado a ventana: ${PANEL_REGISTRY[panelId].title}`,
      );
      announce(`${PANEL_REGISTRY[panelId].title} abierto en ventana externa`);
    },
    [commitLayout, handleDockPanelToZone, announce],
  );

  const handleTogglePanelPin = useCallback(
    (panelId: DockPanelId) => {
      commitLayout((prev) => ({
        ...prev,
        panels: {
          ...prev.panels,
          [panelId]: {
            ...prev.panels[panelId],
            pinned: !prev.panels[panelId].pinned,
          },
        },
      }));
    },
    [commitLayout],
  );

  const handleTogglePanelMaximize = useCallback(
    (panelId: DockPanelId) => {
      commitLayout((prev) => ({
        ...prev,
        panels: {
          ...prev.panels,
          [panelId]: {
            ...prev.panels[panelId],
            maximized: !prev.panels[panelId].maximized,
          },
        },
      }));
    },
    [commitLayout],
  );

  const handleClosePanel = useCallback(
    (panelId: DockPanelId) => {
      const win = detachedWindowsRef.current.get(panelId);
      if (win && !win.closed) {
        try {
          win.close();
        } catch {
          // Ignore
        }
      }
      detachedWindowsRef.current.delete(panelId);
      setDetachedPanelIds(Array.from(detachedWindowsRef.current.keys()));
      commitLayout(
        (prev) => ({
          ...prev,
          panels: {
            ...prev.panels,
            [panelId]: {
              ...prev.panels[panelId],
              visible: false,
              maximized: false,
              zone: prev.panels[panelId].zone === 'window' ? PANEL_REGISTRY[panelId].defaultZone : prev.panels[panelId].zone,
            },
          },
        }),
        `Panel ocultado: ${PANEL_REGISTRY[panelId].shortTitle}`,
      );
    },
    [commitLayout],
  );

  const handleUpdateFloatingRect = useCallback(
    (panelId: DockPanelId, rect: FloatingRect) => {
      setLayout((prev) => {
        const next: WorkspaceLayout = {
          ...prev,
          panels: {
            ...prev.panels,
            [panelId]: {
              ...prev.panels[panelId],
              floatingRect: rect,
            },
          },
        };
        saveWorkspaceLayout(next);
        return next;
      });
    },
    [],
  );

  const handleFocusPanel = useCallback(
    (panelId: DockPanelId) => {
      const p = layoutRef.current.panels[panelId];
      if (p.zone === 'window') {
        const win = detachedWindowsRef.current.get(panelId);
        if (win && !win.closed) {
          win.focus();
          return;
        }
      }
      commitLayout((prev) => {
        const next: WorkspaceLayout = {
          ...prev,
          panels: {
            ...prev.panels,
            [panelId]: {
              ...prev.panels[panelId],
              visible: true,
              zone: prev.panels[panelId].zone === 'window' ? PANEL_REGISTRY[panelId].defaultZone : prev.panels[panelId].zone,
            },
          },
        };
        if (['medios', 'capas', 'escenas', 'efectos', 'cameras'].includes(panelId)) {
          next.activeLeftTab = panelId as LeftRailTabId;
        }
        if (['capas', 'timeline', 'audio', 'historial'].includes(panelId)) {
          next.activeBottomTab = panelId as 'capas' | 'timeline' | 'audio' | 'historial';
        }
        if (panelId === 'propiedades3d') {
          next.activeRightTab = '3d';
        }
        return next;
      });
    },
    [commitLayout],
  );

  const handleRestoreAllPanels = useCallback(() => {
    for (const win of detachedWindowsRef.current.values()) {
      if (!win.closed) {
        try {
          win.close();
        } catch {
          // Ignore
        }
      }
    }
    detachedWindowsRef.current.clear();
    setDetachedPanelIds([]);
    const fresh = cloneWorkspaceLayout(WORKSPACE_PRESETS[layoutRef.current.id]);
    commitLayout(() => fresh, 'Todos los paneles restaurados');
    announce('Paneles restaurados al espacio actual');
  }, [commitLayout, announce]);

  const handleSaveCustomWorkspace = useCallback(
    (name: string) => {
      const saved: SavedCustomWorkspace = {
        id: createId('ws'),
        name,
        basePreset: layoutRef.current.id,
        updatedAt: Date.now(),
        layout: cloneWorkspaceLayout({ ...layoutRef.current, name, isCustom: true }),
      };
      setCustomWorkspaces((prev) => {
        const next = [saved, ...prev.slice(0, 14)];
        saveCustomWorkspaces(next);
        return next;
      });
      announce(`Espacio personalizado guardado: ${name}`);
    },
    [announce],
  );

  const handleDuplicateWorkspace = useCallback(() => {
    handleSaveCustomWorkspace(`${layoutRef.current.name} (Copia)`);
  }, [handleSaveCustomWorkspace]);

  const handleExportWorkspace = useCallback(() => {
    downloadJsonFile(
      `wow-studio-layout-${layoutRef.current.id}.json`,
      layoutRef.current,
    );
    announce('Espacio de trabajo exportado a JSON');
  }, [announce]);

  const handleImportWorkspace = useCallback(
    async (file: File) => {
      try {
        const parsed: unknown = JSON.parse(await file.text());
        if (!validateWorkspaceLayout(parsed)) {
          window.alert('El archivo de espacio de trabajo no es válido.');
          return;
        }
        const merged = mergeWithPresetDefaults(parsed, 'personalizado');
        commitLayout(() => merged, `Espacio importado: ${merged.name}`);
        announce(`Espacio importado: ${merged.name}`);
      } catch {
        window.alert('No se pudo leer el archivo JSON de espacio de trabajo.');
      }
    },
    [commitLayout, announce],
  );

  // Build snapshot for OBS Detached Windows
  const buildDockSnapshot = useCallback(
    () => ({
      timestamp: Date.now(),
      show,
      studio,
      editingSceneId,
      liveSceneId,
      selectedLayerId: activeSelectedLayer?.id ?? null,
      selectedLayerIds,
      activeWorkspaceId: layout.id,
      activeInspectorTab: layout.activeRightTab,
      favoriteFx,
      fxPresets,
      favorites,
      resolutionScale,
      fps,
      audioSource,
      vuLevel,
      webcamActive,
      screenActive,
      externalCameras,
      audienceCount: audiencePeers.length,
      history,
      studioPlaying,
      studioPlayhead,
      loopPlayback,
      playbackSpeed,
    }),
    [
      show,
      studio,
      editingSceneId,
      liveSceneId,
      activeSelectedLayer?.id,
      selectedLayerIds,
      layout.id,
      layout.activeRightTab,
      favoriteFx,
      fxPresets,
      favorites,
      resolutionScale,
      fps,
      audioSource,
      vuLevel,
      webcamActive,
      screenActive,
      externalCameras,
      audiencePeers.length,
      history,
      studioPlaying,
      studioPlayhead,
      loopPlayback,
      playbackSpeed,
    ],
  );

  const buildDockSnapshotRef = useRef(buildDockSnapshot);
  buildDockSnapshotRef.current = buildDockSnapshot;

  const handleRemoteDockActionRef = useRef<(action: DockRemoteAction) => void>(() => {});
  handleRemoteDockActionRef.current = (action: DockRemoteAction) => {
    switch (action.type) {
      case 'SELECT_SCENE':
        setEditingSceneId(action.sceneId);
        break;
      case 'LAUNCH_SCENE_LIVE':
        launchSceneToLive(action.sceneId);
        break;
      case 'ADD_SCENE':
        handleAddScene();
        break;
      case 'SELECT_LAYER':
        setSelectedLayerId(action.layerId);
        if (action.layerId) setSelectedLayerIds([action.layerId]);
        break;
      case 'UPDATE_LAYER':
        updateLayerSynced(action.layerId, action.patch);
        break;
      case 'TOGGLE_LAYER_VISIBLE':
        mutateEditingLayers((ls) =>
          ls.map((l) => (l.id === action.layerId ? { ...l, visible: !l.visible } : l)),
        );
        break;
      case 'TOGGLE_LAYER_LOCK':
        mutateEditingLayers((ls) =>
          ls.map((l) => (l.id === action.layerId ? { ...l, locked: !l.locked } : l)),
        );
        break;
      case 'DUPLICATE_LAYER':
        mutateEditingLayers((ls) => {
          const idx = ls.findIndex((l) => l.id === action.layerId);
          if (idx < 0) return ls;
          const copy: Layer = {
            ...structuredClone(ls[idx]!),
            id: createId('layer'),
            name: `${ls[idx]!.name} (Copia)`,
          };
          const next = [...ls];
          next.splice(idx + 1, 0, copy);
          return next;
        });
        break;
      case 'DELETE_LAYER':
        mutateEditingLayers((ls) => ls.filter((l) => l.id !== action.layerId));
        break;
      case 'SET_LAYER_BLEND':
        updateLayerSynced(action.layerId, { blendMode: action.blendMode });
        break;
      case 'ADD_FX':
        mutateEditingLayers((ls) =>
          ls.map((l) =>
            l.id === action.layerId ? { ...l, fx: [...l.fx, createPostFx(action.fxType)] } : l,
          ),
        );
        break;
      case 'REMOVE_FX':
        mutateEditingLayers((ls) =>
          ls.map((l) =>
            l.id === action.layerId ? { ...l, fx: l.fx.filter((f) => f.id !== action.fxId) } : l,
          ),
        );
        break;
      case 'TOGGLE_FAVORITE_FX':
        setFavoriteFx((prev) => {
          const next = prev.includes(action.fxType)
            ? prev.filter((f) => f !== action.fxType)
            : [...prev, action.fxType];
          saveFavoriteFx(next);
          return next;
        });
        break;
      case 'SAVE_FX_PRESET':
        setFxPresets((prev) => {
          const next = [action.preset, ...prev];
          saveFxPresets(next);
          return next;
        });
        break;
      case 'DELETE_FX_PRESET':
        setFxPresets((prev) => {
          const next = prev.filter((p) => p.id !== action.presetId);
          saveFxPresets(next);
          return next;
        });
        break;
      case 'ADD_GENERATOR':
        handleAddLayer(action.generator);
        break;
      case 'TOGGLE_BLACKOUT':
        commitShow((prev) => ({ ...prev, blackout: !prev.blackout }));
        break;
      case 'SET_MASTER_OPACITY':
        commitShow((prev) => ({ ...prev, masterOpacity: action.value }));
        break;
      case 'SET_BPM':
        commitShow((prev) => ({ ...prev, lfoBpm: action.bpm }));
        audioEngineRef.current?.setBpm(action.bpm);
        break;
      case 'TAP_TEMPO':
        handleTapTempo();
        break;
      case 'TOGGLE_DEMO_BEAT':
        handleToggleDemoBeat();
        break;
      case 'TOGGLE_MIC':
        void handleToggleMic();
        break;
      case 'SET_AUDIO_REACTIVITY':
        commitShow((prev) => ({ ...prev, audioReactivity: action.value }));
        break;
      case 'SET_AUDIO_SMOOTH':
        commitShow((prev) => ({ ...prev, audioSmooth: action.value }));
        break;
      case 'TOGGLE_WEBCAM':
        void handleToggleWebcam();
        break;
      case 'TOGGLE_SCREEN':
        void handleToggleScreen();
        break;
      case 'OPEN_AUDIENCE_MODAL':
        setAudienceModalOpen(true);
        break;
      case 'SET_ASPECT_RATIO':
        commitShow((prev) => ({ ...prev, aspectRatio: action.aspectRatio }));
        break;
      case 'UNDO':
        handleUndo();
        break;
      case 'REDO':
        handleRedo();
        break;
      case 'TOGGLE_PLAY':
        setStudioPlaying((p) => !p);
        break;
      case 'SET_PLAYHEAD':
        setStudioPlayhead(action.sec);
        break;
      case 'TOGGLE_LOOP':
        setLoopPlayback((l) => !l);
        break;
      case 'SET_PLAYBACK_SPEED':
        setPlaybackSpeed(action.speed);
        break;
      case 'UPDATE_SCENE':
        updateScene(action.sceneId, action.patch);
        break;
    }
  };

  // Initialize OBS DockSyncBus (single source of truth)
  useEffect(() => {
    const bus = new DockSyncBus((msg) => {
      if (msg.type === 'PING' || msg.type === 'REQUEST_SNAPSHOT') {
        bus.post(
          { type: 'PONG', panelId: msg.panelId, timestamp: Date.now() },
          detachedWindowsRef.current.values(),
        );
        bus.post(
          { type: 'STATE_SNAPSHOT', snapshot: buildDockSnapshotRef.current() },
          detachedWindowsRef.current.values(),
        );
      } else if (msg.type === 'PANEL_BOUNDS_UPDATE' || msg.type === 'PANEL_OPENED') {
        setLayout((prev) => {
          const next: WorkspaceLayout = {
            ...prev,
            panels: {
              ...prev.panels,
              [msg.panelId]: {
                ...prev.panels[msg.panelId],
                windowBounds: msg.bounds,
              },
            },
          };
          saveWorkspaceLayout(next);
          return next;
        });
      } else if (msg.type === 'PANEL_DOCK_BACK' || msg.type === 'PANEL_CLOSED') {
        detachedWindowsRef.current.delete(msg.panelId);
        setDetachedPanelIds(Array.from(detachedWindowsRef.current.keys()));
        setLayout((prev) => {
          const next: WorkspaceLayout = {
            ...prev,
            panels: {
              ...prev.panels,
              [msg.panelId]: {
                ...prev.panels[msg.panelId],
                zone: PANEL_REGISTRY[msg.panelId].defaultZone,
                visible: true,
              },
            },
          };
          saveWorkspaceLayout(next);
          return next;
        });
      } else if (msg.type === 'ACTION_DISPATCH') {
        handleRemoteDockActionRef.current(msg.action);
      }
    });
    dockBusRef.current = bus;

    const cleanupClosed = window.setInterval(() => {
      let changed = false;
      for (const [pid, win] of detachedWindowsRef.current.entries()) {
        if (win.closed) {
          detachedWindowsRef.current.delete(pid);
          changed = true;
        }
      }
      if (changed) {
        setDetachedPanelIds(Array.from(detachedWindowsRef.current.keys()));
      }
    }, 1500);

    return () => {
      window.clearInterval(cleanupClosed);
      for (const win of detachedWindowsRef.current.values()) {
        if (!win.closed) {
          try {
            win.close();
          } catch {
            // Ignore
          }
        }
      }
      detachedWindowsRef.current.clear();
      bus.dispose();
      dockBusRef.current = null;
    };
  }, []);

  // Broadcast snapshot whenever relevant state updates and detached panels are open
  useEffect(() => {
    if (detachedPanelIds.length === 0) return;
    dockBusRef.current?.post(
      { type: 'STATE_SNAPSHOT', snapshot: buildDockSnapshot() },
      detachedWindowsRef.current.values(),
    );
  }, [detachedPanelIds.length, buildDockSnapshot]);

  // Stream shared canvas frames ONLY when Stage or Output panel is actually popped out (zero extra WebGL context!)
  useEffect(() => {
    const needsStage = detachedPanelIds.includes('stage');
    const needsOutput = detachedPanelIds.includes('output');
    if (!needsStage && !needsOutput) return;

    const timer = window.setInterval(() => {
      const bus = dockBusRef.current;
      if (!bus) return;
      if (needsStage) {
        const stageCanvas = document.querySelector<HTMLCanvasElement>(
          'canvas[aria-label="Monitor Salida Stage (Directo)"]',
        );
        if (stageCanvas && stageCanvas.width > 0 && stageCanvas.height > 0) {
          try {
            bus.post(
              {
                type: 'STAGE_FRAME',
                dataUrl: stageCanvas.toDataURL('image/jpeg', 0.72),
                width: stageCanvas.width,
                height: stageCanvas.height,
                timestamp: Date.now(),
              },
              detachedWindowsRef.current.values(),
            );
          } catch {
            // Ignore tainted canvas
          }
        }
      }
      if (needsOutput) {
        const previewCanvas = document.querySelector<HTMLCanvasElement>(
          'canvas[aria-label="Monitor Preview (Edición)"]',
        );
        if (previewCanvas && previewCanvas.width > 0 && previewCanvas.height > 0) {
          try {
            bus.post(
              {
                type: 'PREVIEW_FRAME',
                dataUrl: previewCanvas.toDataURL('image/jpeg', 0.72),
                width: previewCanvas.width,
                height: previewCanvas.height,
                timestamp: Date.now(),
              },
              detachedWindowsRef.current.values(),
            );
          } catch {
            // Ignore
          }
        }
      }
    }, 55);

    return () => window.clearInterval(timer);
  }, [detachedPanelIds]);

  // Global Shortcuts for Command Palette (Ctrl+K), Save (Ctrl+S), and Layout Undo/Redo (Ctrl+Alt+Z/Y)
  useEffect(() => {
    const onGlobalKeys = (ev: KeyboardEvent) => {
      const mod = ev.ctrlKey || ev.metaKey;
      if (mod && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        setCommandPaletteOpen((o) => !o);
        return;
      }
      if (mod && ev.key.toLowerCase() === 's') {
        ev.preventDefault();
        saveShowToLocal(showRef.current);
        saveWorkspaceLayout(layoutRef.current);
        setSaveStatus('saved');
        announce('Proyecto y layout guardados');
        return;
      }
      if (mod && ev.altKey && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        handleUndoLayout();
        return;
      }
      if (mod && ev.altKey && ev.key.toLowerCase() === 'y') {
        ev.preventDefault();
        handleRedoLayout();
      }
    };
    window.addEventListener('keydown', onGlobalKeys);
    return () => window.removeEventListener('keydown', onGlobalKeys);
  }, [announce, handleUndoLayout, handleRedoLayout]);

  // Keep recent generators tracked
  const handleAddGeneratorTracked = useCallback(
    (gen: GeneratorId) => {
      handleAddLayer(gen);
      updatePrefs({
        recentGenerators: [gen, ...prefs.recentGenerators.filter((g) => g !== gen)].slice(0, 12),
      });
    },
    [handleAddLayer, prefs.recentGenerators, updatePrefs],
  );

  // Floating in-app panels
  const floatingPanels = useMemo(
    () => ALL_PANEL_IDS.filter((id) => layout.panels[id].visible && layout.panels[id].zone === 'floating'),
    [layout.panels],
  );

  const leftPanelActiveId: DockPanelId =
    layout.activeLeftTab === 'medios' ||
    layout.activeLeftTab === 'capas' ||
    layout.activeLeftTab === 'escenas' ||
    layout.activeLeftTab === 'efectos' ||
    layout.activeLeftTab === 'cameras'
      ? (layout.activeLeftTab as DockPanelId)
      : 'medios';

  const leftDockVisible =
    layout.leftWidth > 0 &&
    (['escenas', 'medios', 'capas', 'efectos', 'cameras'] as DockPanelId[]).some(
      (id) => layout.panels[id].visible && layout.panels[id].zone === 'left',
    );
  const rightDockVisible =
    layout.rightWidth > 0 &&
    ((layout.panels.inspector.visible && layout.panels.inspector.zone === 'right') ||
      (layout.panels.propiedades3d.visible && layout.panels.propiedades3d.zone === 'right'));
  const bottomDockVisible =
    layout.bottomHeight > 0 &&
    (['capas', 'timeline', 'audio', 'historial'] as DockPanelId[]).some(
      (id) => layout.panels[id].visible && layout.panels[id].zone === 'bottom',
    );

  const bottomActivePanelId: DockPanelId =
    layout.activeBottomTab === 'timeline'
      ? 'timeline'
      : layout.activeBottomTab === 'audio'
        ? 'audio'
        : layout.activeBottomTab === 'historial'
          ? 'historial'
          : 'capas';

  const renderPanelContentById = (panelId: DockPanelId) => {
    if (panelId === 'inspector') {
      return (
        <DockedInspectorPanel
          layer={activeSelectedLayer}
          activeTab={layout.activeRightTab}
          onTabChange={(tab: InspectorTabId) =>
            commitLayout((prev) => ({ ...prev, activeRightTab: tab }))
          }
          expertMode={prefs.expertMode}
          shaderError={activeSelectedLayer ? shaderErrors[activeSelectedLayer.id] ?? null : null}
          learningParamKey={learningParamKey}
          favoriteFx={favoriteFx}
          fxPresets={fxPresets}
          onToggleFavoriteFx={(id) => {
            setFavoriteFx((prev) => {
              const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
              saveFavoriteFx(next);
              return next;
            });
          }}
          onSaveFxPreset={(preset) => {
            setFxPresets((prev) => {
              const next = [preset, ...prev];
              saveFxPresets(next);
              return next;
            });
            announce(`Preset de efectos guardado: ${preset.name}`);
          }}
          onDeleteFxPreset={(presetId) => {
            setFxPresets((prev) => {
              const next = prev.filter((p) => p.id !== presetId);
              saveFxPresets(next);
              return next;
            });
          }}
          onStartMidiLearn={(paramKey) => {
            setLearningParamKey(paramKey);
            midiEngineRef.current?.startLearn((cc) => {
              setLearningParamKey(null);
              if (!activeSelectedLayer) return;
              const prevMod = activeSelectedLayer.modulations[paramKey] ?? {
                source: 'midiCC' as const,
                depth: 0.7,
                smooth: 0.3,
                lfoSpeed: 1,
              };
              updateLayerSynced(activeSelectedLayer.id, {
                modulations: {
                  ...activeSelectedLayer.modulations,
                  [paramKey]: { ...prevMod, source: 'midiCC', midiCC: cc },
                },
              });
            });
          }}
          onCancelMidiLearn={() => {
            midiEngineRef.current?.cancelLearn();
            setLearningParamKey(null);
          }}
          onUpdateLayer={(patch) => {
            if (activeSelectedLayer) updateLayerSynced(activeSelectedLayer.id, patch);
          }}
          onReplaceLayerMedia={handleReplaceLayerMedia}
          onDuplicateLayer={(layerId) =>
            mutateEditingLayers((ls) => {
              const idx = ls.findIndex((l) => l.id === layerId);
              if (idx < 0) return ls;
              const copy: Layer = {
                ...structuredClone(ls[idx]!),
                id: createId('layer'),
                name: `${ls[idx]!.name} (Copia)`,
              };
              const next = [...ls];
              next.splice(idx + 1, 0, copy);
              setSelectedLayerId(copy.id);
              return next;
            })
          }
          onDeleteLayer={(layerId) => {
            const doomed = editingScene.layers.find((l) => l.id === layerId);
            if (doomed?.mediaUrl) mediaManagerRef.current?.invalidateMediaUrl(doomed.mediaUrl);
            if (doomed?.videoUrl) mediaManagerRef.current?.invalidateMediaUrl(doomed.videoUrl);
            mutateEditingLayers((ls) => ls.filter((l) => l.id !== layerId));
            if (selectedLayerId === layerId) setSelectedLayerId(null);
          }}
          onExportLayerJson={(layer) =>
            downloadJsonFile(`${layer.name.replace(/\s+/g, '_').toLowerCase()}.layer.json`, layer)
          }
          onQuickAddGenerator={handleAddGeneratorTracked}
          onOpenAddLayer={() => setAddLayerOpen(true)}
          audioRef={audioMetricsRef}
          bpm={show.lfoBpm}
          audioMasterEnabled={globalAudioConfig.masterEnabled}
          customAudioPresets={customAudioPresets}
          onSaveAudioPreset={(preset) => {
            setCustomAudioPresets((prev) => {
              const next = [preset, ...prev];
              saveCustomAudioPresets(next);
              return next;
            });
            announce(`Preset de audio guardado: ${preset.name}`);
          }}
          onRenameAudioPreset={(id, name) => {
            setCustomAudioPresets((prev) => {
              const next = prev.map((p) => (p.id === id ? { ...p, name } : p));
              saveCustomAudioPresets(next);
              return next;
            });
          }}
          onDuplicateAudioPreset={(preset) => {
            const copy: AudioReactivityPreset = {
              ...structuredClone(preset),
              id: createId('arp'),
              name: `${preset.name} (Copia)`,
              builtin: false,
            };
            setCustomAudioPresets((prev) => {
              const next = [copy, ...prev];
              saveCustomAudioPresets(next);
              return next;
            });
          }}
          onDeleteAudioPreset={(id) => {
            setCustomAudioPresets((prev) => {
              const next = prev.filter((p) => p.id !== id);
              saveCustomAudioPresets(next);
              return next;
            });
          }}
          onImportAudioPresets={(imported) => {
            setCustomAudioPresets((prev) => {
              const next = [...imported, ...prev];
              saveCustomAudioPresets(next);
              return next;
            });
            announce(`${imported.length} preset(s) de audio importados`);
          }}
        />
      );
    }

    if (panelId === 'propiedades3d') {
      return (
        <div className="cv-scroll flex-1 overflow-y-auto p-2.5">
          {activeSelectedLayer?.generator === 'object3d' ? (
            <Object3DInspectorSection
              config={activeSelectedLayer.object3dConfig}
              onChange={(object3dConfig) =>
                updateLayerSynced(activeSelectedLayer.id, { object3dConfig })
              }
            />
          ) : (
            <div className="space-y-2 rounded-[4px] border border-white/12 bg-[#151517] p-3 text-center text-xs">
              <p className="text-[#A9A5A0]">Selecciona o inserta un Objeto 3D para controlar modos de malla y sólido.</p>
              <button
                type="button"
                onClick={() => handleAddGeneratorTracked('object3d')}
                className="ds-btn-primary rounded-[3px] px-3 py-1 text-[11px] font-bold uppercase"
              >
                + Insertar Objeto 3D
              </button>
            </div>
          )}
        </div>
      );
    }

    if (panelId === 'escenas' || panelId === 'medios' || panelId === 'efectos' || panelId === 'cameras') {
      return (
        <LeftDockPanels
          activeTab={panelId === 'cameras' ? 'cameras' : panelId}
          onTabChange={(tab) => commitLayout((prev) => ({ ...prev, activeLeftTab: tab }))}
          onOpenAddLayerModal={() => setAddLayerOpen(true)}
          scenes={show.scenes}
          editingSceneId={editingScene.id}
          liveSceneId={liveScene.id}
          globalTransitionSec={show.transitionSec}
          onGlobalTransitionSecChange={(sec) =>
            commitShow((prev) => ({ ...prev, transitionSec: sec }))
          }
          autoPlay={autoPlay}
          onToggleAutoPlay={() => setAutoPlay((v) => !v)}
          demo2Loading={demo2Loading}
          onLoadDemo2={() => void handleLoadDemo2()}
          onAddScene={handleAddScene}
          onSelectEditScene={(id) => {
            setEditingSceneId(id);
            setSelectedLayerId(null);
          }}
          onLaunchSceneToLive={launchSceneToLive}
          onToggleSceneAudio={(id) => {
            const sc = show.scenes.find((s) => s.id === id);
            if (sc) updateScene(id, { audioEnabled: !sc.audioEnabled });
          }}
          onExportScene={(id) =>
            setExportModalState({ open: true, variant: 'live', sceneId: id })
          }
          onMoveScene={handleMoveScene}
          onDuplicateScene={handleDuplicateScene}
          onDeleteScene={handleDeleteScene}
          onUpdateScene={updateScene}
          onDropLayerOnScene={handleDropLayerOnScene}
          uploadedAssets={uploadedAssets}
          mediaBlobs={mediaBlobs}
          favorites={favorites}
          recentGenerators={prefs.recentGenerators}
          onToggleFavoriteGen={(id) => {
            setFavorites((prev) => {
              const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
              saveFavoriteLayers(next);
              return next;
            });
          }}
          onAddGenerator={handleAddGeneratorTracked}
          onDropMediaFile={(file) => void handleDropMediaFile(file)}
          onInsertUploadedAsset={(asset) => insertUploadedAssetToMonitors(asset)}
          layers={editingScene.layers}
          selectedLayerId={activeSelectedLayer?.id ?? null}
          onSelectLayer={(id) => {
            setSelectedLayerId(id);
            setSelectedLayerIds([id]);
          }}
          onToggleLayerVisible={(id) =>
            mutateEditingLayers((ls) =>
              ls.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
            )
          }
          selectedLayer={activeSelectedLayer}
          favoriteFx={favoriteFx}
          fxPresets={fxPresets}
          onToggleFavoriteFx={(id) => {
            setFavoriteFx((prev) => {
              const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
              saveFavoriteFx(next);
              return next;
            });
          }}
          onSaveFxPreset={(preset) => {
            setFxPresets((prev) => {
              const next = [preset, ...prev];
              saveFxPresets(next);
              return next;
            });
          }}
          onDeleteFxPreset={(presetId) => {
            setFxPresets((prev) => {
              const next = prev.filter((p) => p.id !== presetId);
              saveFxPresets(next);
              return next;
            });
          }}
          onUpdateSelectedLayer={(patch) => {
            if (activeSelectedLayer) updateLayerSynced(activeSelectedLayer.id, patch);
          }}
          webcamActive={webcamActive}
          onToggleWebcam={() => void handleToggleWebcam()}
          screenActive={screenActive}
          onToggleScreen={() => void handleToggleScreen()}
          gestureConfig={gestureConfig}
          onToggleGestures={() => void handleToggleGestures()}
          onOpenGesturesPopover={() => setGesturesPopoverOpen((v) => !v)}
          audienceCount={audiencePeers.length}
          externalCameras={externalCameras}
          onOpenAudienceModal={() => setAudienceModalOpen(true)}
        />
      );
    }

    return (
      <BottomDockPanel
        activeTab={
          panelId === 'timeline'
            ? 'timeline'
            : panelId === 'audio'
              ? 'audio'
              : panelId === 'historial'
                ? 'historial'
                : 'capas'
        }
        onTabChange={(tab) => commitLayout((prev) => ({ ...prev, activeBottomTab: tab }))}
        layers={editingScene.layers}
        selectedLayer={activeSelectedLayer}
        selectedLayerId={activeSelectedLayer?.id ?? null}
        selectedLayerIds={selectedLayerIds}
        hasClipboard={clipboardLayer !== null}
        onSelectLayer={(id, additive) => {
          if (additive) {
            setSelectedLayerIds((prev) =>
              prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...new Set([...prev, ...(selectedLayerId ? [selectedLayerId] : []), id])],
            );
            setSelectedLayerId(id);
          } else {
            setSelectedLayerId(id);
            setSelectedLayerIds([id]);
          }
        }}
        onEditLayer={(id) => {
          setSelectedLayerId(id);
          setSelectedLayerIds([id]);
          if (window.innerWidth < 1024) {
            setDrawerInitialTab('params');
            setEditingLayerId(id);
          } else {
            commitLayout((prev) => ({
              ...prev,
              activeRightTab: 'apariencia',
              panels: { ...prev.panels, inspector: { ...prev.panels.inspector, visible: true } },
            }));
          }
        }}
        onOpenFxLibrary={(id) => {
          setSelectedLayerId(id);
          setSelectedLayerIds([id]);
          if (window.innerWidth < 1024) {
            setDrawerInitialTab('fx');
            setEditingLayerId(id);
          } else {
            commitLayout((prev) => ({
              ...prev,
              activeRightTab: 'efectos',
              panels: { ...prev.panels, inspector: { ...prev.panels.inspector, visible: true } },
            }));
          }
        }}
        onOpenAddLayer={() => setAddLayerOpen(true)}
        onDropMediaFile={(file) => void handleDropMediaFile(file)}
        onLoadLayerJson={(file) => void handleImportLayerJson(file)}
        onExportLayerJson={(layer) =>
          downloadJsonFile(`${layer.name.replace(/\s+/g, '_').toLowerCase()}.layer.json`, layer)
        }
        onReorderLayers={(from, to) => {
          mutateEditingLayers((ls) => {
            const next = [...ls];
            const [moved] = next.splice(from, 1);
            if (moved) next.splice(to, 0, moved);
            return next;
          });
        }}
        onToggleVisible={(id) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
          )
        }
        onToggleLock={(id) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
          )
        }
        onRenameLayer={(id, name) =>
          mutateEditingLayers((ls) => ls.map((l) => (l.id === id ? { ...l, name } : l)))
        }
        onToggleAudio={(id) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === id ? { ...l, audioEnabled: !l.audioEnabled } : l)),
          )
        }
        onAddFx={(layerId, fxType: PostFxId) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === layerId ? { ...l, fx: [...l.fx, createPostFx(fxType)] } : l)),
          )
        }
        onRemoveFx={(layerId, fxId) =>
          mutateEditingLayers((ls) =>
            ls.map((l) =>
              l.id === layerId ? { ...l, fx: l.fx.filter((f) => f.id !== fxId) } : l,
            ),
          )
        }
        onToggleFxEnabled={(layerId, fxId) =>
          mutateEditingLayers((ls) =>
            ls.map((l) =>
              l.id === layerId
                ? {
                    ...l,
                    fx: l.fx.map((f) => (f.id === fxId ? { ...f, enabled: !f.enabled } : f)),
                  }
                : l,
            ),
          )
        }
        onBlendModeChange={(layerId, blendMode: BlendMode) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === layerId ? { ...l, blendMode } : l)),
          )
        }
        onDuplicateLayer={(layerId) =>
          mutateEditingLayers((ls) => {
            const idx = ls.findIndex((l) => l.id === layerId);
            if (idx < 0) return ls;
            const copy: Layer = {
              ...structuredClone(ls[idx]!),
              id: createId('layer'),
              name: `${ls[idx]!.name} (Copia)`,
            };
            const next = [...ls];
            next.splice(idx + 1, 0, copy);
            return next;
          })
        }
        onDeleteLayer={(layerId) => {
          const doomed = editingScene.layers.find((l) => l.id === layerId);
          if (doomed?.mediaUrl) mediaManagerRef.current?.invalidateMediaUrl(doomed.mediaUrl);
          if (doomed?.videoUrl) mediaManagerRef.current?.invalidateMediaUrl(doomed.videoUrl);
          mutateEditingLayers((ls) => ls.filter((l) => l.id !== layerId));
          if (editingLayerId === layerId) setEditingLayerId(null);
          if (selectedLayerId === layerId) setSelectedLayerId(null);
          setSelectedLayerIds((prev) => prev.filter((item) => item !== layerId));
        }}
        onCopySelected={() => {
          const found = editingScene.layers.find((l) => l.id === activeSelectedLayer?.id);
          if (found) {
            setClipboardLayer(structuredClone(found));
            announce(`Capa copiada: ${found.name}`);
          }
        }}
        onPasteLayer={() => {
          if (!clipboardLayer) return;
          const pasted: Layer = {
            ...structuredClone(clipboardLayer),
            id: createId('layer'),
            name: `${clipboardLayer.name} (Pegada)`,
          };
          mutateEditingLayers((ls) => [pasted, ...ls]);
          setSelectedLayerId(pasted.id);
          announce(`Capa pegada: ${pasted.name}`);
        }}
        onGroupSelected={() => {
          if (selectedLayerIds.length < 2) return;
          const grpId = createId('grp');
          mutateEditingLayers((ls) =>
            ls.map((l) => (selectedLayerIds.includes(l.id) ? { ...l, groupId: grpId } : l)),
          );
          announce(`Grupo creado con ${selectedLayerIds.length} capas`);
        }}
        onUngroupSelected={() => {
          const targets = new Set(
            selectedLayerIds.length > 0
              ? selectedLayerIds
              : selectedLayerId
                ? [selectedLayerId]
                : [],
          );
          const groupIds = new Set(
            editingScene.layers
              .filter((l) => targets.has(l.id) && l.groupId)
              .map((l) => l.groupId!),
          );
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.groupId && groupIds.has(l.groupId) ? { ...l, groupId: undefined } : l)),
          );
          announce('Capas desagrupadas');
        }}
        onDistributeSelected={(axis) => {
          const targets = editingScene.layers.filter((l) => selectedLayerIds.includes(l.id));
          if (targets.length < 2) return;
          mutateEditingLayers((ls) => {
            const step = 1.4 / Math.max(1, targets.length - 1);
            const idToOffset = new Map<string, number>();
            targets.forEach((t, i) => idToOffset.set(t.id, Number((-0.7 + i * step).toFixed(2))));
            return ls.map((l) => {
              const val = idToOffset.get(l.id);
              if (val === undefined) return l;
              return { ...l, transform: { ...l.transform, [axis]: val, quad: undefined } };
            });
          });
          announce(`Capas distribuidas en eje ${axis.toUpperCase()}`);
        }}
        audioSource={audioSource}
        audioBlocked={audioBlocked}
        audioError={audioError}
        audioDevices={audioDevices}
        globalAudioConfig={globalAudioConfig}
        onUpdateGlobalAudioConfig={updateGlobalAudioConfig}
        onRefreshAudioDevices={() => void handleRefreshAudioDevices()}
        onResumeAudio={() => void handleResumeAudio()}
        onResetAudioAnalysis={() => {
          audioEngineRef.current?.resetAnalysis();
          setAudioError(null);
          announce('Análisis de audio reiniciado');
        }}
        onTriggerManualEnvelope={() => audioEngineRef.current?.triggerManualEnvelope(1)}
        onToggleDemoBeat={handleToggleDemoBeat}
        onToggleMic={(deviceId, asLineIn) => void handleToggleMic(deviceId, asLineIn)}
        onToggleSystemAudio={() => void handleToggleSystemAudio()}
        onConnectVideoAudio={handleConnectVideoAudio}
        onUploadAudio={(file) => void handleUploadLiveAudio(file)}
        bpm={show.lfoBpm}
        onBpmChange={(bpm) => {
          commitShow((prev) => ({ ...prev, lfoBpm: bpm }));
          audioEngineRef.current?.setBpm(bpm);
        }}
        onTapTempo={handleTapTempo}
        audioReactivity={show.audioReactivity}
        onAudioReactivityChange={(v) => commitShow((prev) => ({ ...prev, audioReactivity: v }))}
        audioSmooth={show.audioSmooth}
        onAudioSmoothChange={(v) => commitShow((prev) => ({ ...prev, audioSmooth: v }))}
        vuLevel={vuLevel}
        masterOpacity={show.masterOpacity}
        onMasterOpacityChange={(v) => commitShow((prev) => ({ ...prev, masterOpacity: v }))}
        blackout={show.blackout}
        onToggleBlackout={() => commitShow((prev) => ({ ...prev, blackout: !prev.blackout }))}
        globalTransitionSec={show.transitionSec}
        onGlobalTransitionSecChange={(sec) =>
          commitShow((prev) => ({ ...prev, transitionSec: sec }))
        }
        show={show}
        studio={studio}
        onUpdateStudio={setStudio}
        mediaBlobs={mediaBlobs}
        onUploadStudioAudio={(f) => void handleUploadStudioAudio(f)}
        onUploadStudioVideo={(f) => void handleUploadStudioVideo(f)}
        onLoadDemo2={() => void handleLoadDemo2()}
        demo2Loading={demo2Loading}
        onOpenStudioExport={() => setExportModalState({ open: true, variant: 'studio' })}
        playheadSec={studioPlayhead}
        onPlayheadChange={setStudioPlayhead}
        isPlaying={studioPlaying}
        onTogglePlay={() => setStudioPlaying((p) => !p)}
        onStop={() => {
          setStudioPlaying(false);
          setStudioPlayhead(0);
        }}
        loopPlayback={loopPlayback}
        onToggleLoop={() => setLoopPlayback((l) => !l)}
        playbackSpeed={playbackSpeed}
        onPlaybackSpeedChange={setPlaybackSpeed}
        onAddMarkerAtPlayhead={() => {
          setStudio((prev) => ({
            ...prev,
            sections: [
              ...prev.sections,
              {
                id: createId('sec'),
                label: 'Drop' as const,
                startSec: Number(studioPlayhead.toFixed(1)),
                color: '#FF2A1A',
              },
            ].sort((a, b) => a.startSec - b.startSec),
          }));
          announce(`Marcador añadido en ${studioPlayhead.toFixed(1)}s`);
        }}
        selectedClipId={selectedClipId}
        onSelectClip={setSelectedClipId}
        onSplitAtPlayhead={handleSplitAtPlayhead}
        resolutionScale={resolutionScale}
        audioRef={audioMetricsRef}
        handRef={handMetricsRef}
        midiRef={midiCCRef}
        mediaResolver={mediaResolver}
        onFps={setFps}
        history={history}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />
    );
  };

  const effectiveLeftWidth = prefs.compactMode ? Math.min(layout.leftWidth, 240) : layout.leftWidth;
  const effectiveRightWidth = prefs.compactMode ? Math.min(layout.rightWidth, 300) : layout.rightWidth;
  const effectiveBottomHeight = prefs.compactMode ? Math.min(layout.bottomHeight, 190) : layout.bottomHeight;

  return (
    <div className="ds-shell-bg ds-scanlines flex h-screen w-screen flex-col overflow-hidden text-[#F4F1EC] select-none">
      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* NEW MODERN NLE/OBS TOP BAR */}
      <StudioTopBar
        projectTitle={activeSong?.title || show.name}
        saveStatus={saveStatus}
        onSaveNow={() => {
          saveShowToLocal(show);
          saveWorkspaceLayout(layout);
          setSaveStatus('saved');
          announce('Proyecto y espacio de trabajo guardados');
        }}
        onPrevSong={() => navigateSong(-1)}
        onNextSong={() => navigateSong(1)}
        onOpenSetlist={() => setSetlistOpen(true)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndoLayout={layoutUndoStack.length > 0}
        canRedoLayout={layoutRedoStack.length > 0}
        onUndoLayout={handleUndoLayout}
        onRedoLayout={handleRedoLayout}
        layout={layout}
        customWorkspaces={customWorkspaces}
        onSelectWorkspace={handleSelectWorkspace}
        onSelectCustomWorkspace={(cw) => {
          const merged = mergeWithPresetDefaults(cw.layout, cw.basePreset);
          commitLayout(() => merged, `Espacio cargado: ${cw.name}`);
          announce(`Espacio cargado: ${cw.name}`);
        }}
        onSaveCustomWorkspace={handleSaveCustomWorkspace}
        onDuplicateWorkspace={handleDuplicateWorkspace}
        onResetWorkspace={handleRestoreAllPanels}
        onExportWorkspace={handleExportWorkspace}
        onImportWorkspace={(f) => void handleImportWorkspace(f)}
        onTogglePanelVisible={(pid) => {
          const cur = layout.panels[pid];
          if (cur.zone === 'window') {
            handleDockPanelToZone(pid, PANEL_REGISTRY[pid].defaultZone);
          } else if (cur.visible) {
            handleClosePanel(pid);
          } else {
            handleFocusPanel(pid);
          }
        }}
        onRestoreAllPanels={handleRestoreAllPanels}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onSendPreviewToLive={() => launchSceneToLive(editingScene.id)}
        onOpenStageWindow={() =>
          window.open(assetUrl('?stage=1'), 'camavisual-stage', 'width=1280,height=720')
        }
        onOpenExportVideo={() =>
          setExportModalState({
            open: true,
            variant: layout.activeBottomTab === 'timeline' ? 'studio' : 'live',
          })
        }
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        blackout={show.blackout}
        onToggleBlackout={() => commitShow((prev) => ({ ...prev, blackout: !prev.blackout }))}
        connectionSummary={{
          online: isOnline,
          midiCount,
          audienceCount: audiencePeers.length,
          webcamActive,
          screenActive,
          detachedCount: detachedPanelIds.length,
        }}
        onOpenCamerasHub={() => setAudienceModalOpen(true)}
      />

      {/* Brief Dismissible Onboarding Banner */}
      {!prefs.onboardingDismissed && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#FF2A1A]/35 bg-[#5E0B10]/30 px-3 py-1 text-[11px] text-[#F4F1EC]">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" aria-hidden="true" />
            <span>
              <strong>Nuevo Estudio Modular:</strong> cambia entre 10 espacios de trabajo, pulsa{' '}
              <kbd className="rounded bg-[#0D0D0F] px-1 py-0.5 text-[10px]">Ctrl+K</kbd> para la paleta global y usa{' '}
              <strong>↗</strong> o arrastra cabeceras para desacoplar cualquier panel a otro monitor estilo OBS.
            </span>
          </div>
          <button
            type="button"
            onClick={() => updatePrefs({ onboardingDismissed: true })}
            aria-label="Cerrar aviso de bienvenida"
            className="rounded p-0.5 text-[#A9A5A0] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Responsive Mobile/Tablet 4-Section Switcher (>= 44px touch targets) */}
      <nav
        aria-label="Navegación móvil del estudio"
        className="grid shrink-0 grid-cols-4 gap-1 border-b border-white/12 bg-[#0D0D0F] p-1.5 lg:hidden"
      >
        {(
          [
            { id: 'visor', label: 'Visor', icon: Monitor },
            { id: 'recursos', label: 'Recursos', icon: ListMusic },
            { id: 'inspector', label: 'Inspector', icon: Sliders },
            { id: 'capas', label: 'Capas', icon: Layers },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mobileSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileSection(tab.id)}
              className={`flex min-h-[44px] items-center justify-center gap-1 rounded-[3px] border text-[11px] font-bold uppercase ${
                active
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* UNIFIED 3-COLUMN + BOTTOM DOCKABLE STUDIO BODY */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* LEFT DOCKABLE SIDEBAR */}
        {leftDockVisible && (
          <aside
            style={{ width: `${effectiveLeftWidth}px` }}
            className={`shrink-0 border-r border-white/12 bg-[#0D0D0F] flex-col overflow-hidden min-h-0 ${
              mobileSection === 'recursos' ? 'flex w-full! lg:w-auto!' : 'hidden lg:flex'
            }`}
          >
            <DockPanelFrame
              panel={layout.panels[leftPanelActiveId]}
              badge={
                layout.activeLeftTab === 'escenas'
                  ? String(show.scenes.length)
                  : layout.activeLeftTab === 'capas'
                    ? String(editingScene.layers.length)
                    : undefined
              }
              onStartDragPanel={setDraggingPanelId}
              onEndDragPanel={(pid, outside) => {
                setDraggingPanelId(null);
                if (outside) handlePopOutPanel(pid);
              }}
              onChangeZone={handleDockPanelToZone}
              onPopOutWindow={handlePopOutPanel}
              onTogglePin={handleTogglePanelPin}
              onToggleMaximize={handleTogglePanelMaximize}
              onClose={handleClosePanel}
            >
              <LeftDockPanels
                activeTab={layout.activeLeftTab}
                onTabChange={(tab) => commitLayout((prev) => ({ ...prev, activeLeftTab: tab }))}
                onOpenAddLayerModal={() => setAddLayerOpen(true)}
                scenes={show.scenes}
                editingSceneId={editingScene.id}
                liveSceneId={liveScene.id}
                globalTransitionSec={show.transitionSec}
                onGlobalTransitionSecChange={(sec) =>
                  commitShow((prev) => ({ ...prev, transitionSec: sec }))
                }
                autoPlay={autoPlay}
                onToggleAutoPlay={() => setAutoPlay((v) => !v)}
                demo2Loading={demo2Loading}
                onLoadDemo2={() => void handleLoadDemo2()}
                onAddScene={handleAddScene}
                onSelectEditScene={(id) => {
                  setEditingSceneId(id);
                  setSelectedLayerId(null);
                }}
                onLaunchSceneToLive={launchSceneToLive}
                onToggleSceneAudio={(id) => {
                  const sc = show.scenes.find((s) => s.id === id);
                  if (sc) updateScene(id, { audioEnabled: !sc.audioEnabled });
                }}
                onExportScene={(id) =>
                  setExportModalState({ open: true, variant: 'live', sceneId: id })
                }
                onMoveScene={handleMoveScene}
                onDuplicateScene={handleDuplicateScene}
                onDeleteScene={handleDeleteScene}
                onUpdateScene={updateScene}
                onDropLayerOnScene={handleDropLayerOnScene}
                uploadedAssets={uploadedAssets}
                mediaBlobs={mediaBlobs}
                favorites={favorites}
                recentGenerators={prefs.recentGenerators}
                onToggleFavoriteGen={(id) => {
                  setFavorites((prev) => {
                    const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
                    saveFavoriteLayers(next);
                    return next;
                  });
                }}
                onAddGenerator={handleAddGeneratorTracked}
                onDropMediaFile={(file) => void handleDropMediaFile(file)}
                onInsertUploadedAsset={(asset) => insertUploadedAssetToMonitors(asset)}
                layers={editingScene.layers}
                selectedLayerId={activeSelectedLayer?.id ?? null}
                onSelectLayer={(id) => {
                  setSelectedLayerId(id);
                  setSelectedLayerIds([id]);
                }}
                onToggleLayerVisible={(id) =>
                  mutateEditingLayers((ls) =>
                    ls.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
                  )
                }
                selectedLayer={activeSelectedLayer}
                favoriteFx={favoriteFx}
                fxPresets={fxPresets}
                onToggleFavoriteFx={(id) => {
                  setFavoriteFx((prev) => {
                    const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
                    saveFavoriteFx(next);
                    return next;
                  });
                }}
                onSaveFxPreset={(preset) => {
                  setFxPresets((prev) => {
                    const next = [preset, ...prev];
                    saveFxPresets(next);
                    return next;
                  });
                  announce(`Preset de efectos guardado: ${preset.name}`);
                }}
                onDeleteFxPreset={(presetId) => {
                  setFxPresets((prev) => {
                    const next = prev.filter((p) => p.id !== presetId);
                    saveFxPresets(next);
                    return next;
                  });
                }}
                onUpdateSelectedLayer={(patch) => {
                  if (activeSelectedLayer) updateLayerSynced(activeSelectedLayer.id, patch);
                }}
                webcamActive={webcamActive}
                onToggleWebcam={() => void handleToggleWebcam()}
                screenActive={screenActive}
                onToggleScreen={() => void handleToggleScreen()}
                gestureConfig={gestureConfig}
                onToggleGestures={() => void handleToggleGestures()}
                onOpenGesturesPopover={() => setGesturesPopoverOpen((v) => !v)}
                audienceCount={audiencePeers.length}
                externalCameras={externalCameras}
                onOpenAudienceModal={() => setAudienceModalOpen(true)}
              />
            </DockPanelFrame>
          </aside>
        )}

        {/* CENTER COLUMN: CENTRAL VIEWER + BOTTOM DOCK */}
        <main className="flex flex-1 flex-col overflow-hidden min-w-0 min-h-0">
          {/* Central Viewer */}
          <div
            className={`flex flex-1 flex-col overflow-hidden min-h-0 ${
              mobileSection === 'visor' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <CentralViewer
              editingScene={editingScene}
              liveScene={liveScene}
              prevLiveScene={prevLiveScene}
              transitionProgress={transitionProgress}
              transitionType={activeTransitionType}
              aspectRatio={show.aspectRatio}
              onAspectRatioChange={(aspectRatio: AspectRatio) =>
                commitShow((prev) => ({ ...prev, aspectRatio }))
              }
              resolutionScale={resolutionScale}
              onResolutionScaleChange={setResolutionScale}
              bpm={show.lfoBpm}
              audioReactivity={show.audioReactivity}
              masterOpacity={show.masterOpacity}
              blackout={show.blackout}
              autoLive={autoLive}
              onToggleAutoLive={() => setAutoLive((v) => !v)}
              onSendToLive={() => launchSceneToLive(editingScene.id)}
              viewerMode={layout.viewerMode}
              onViewerModeChange={(viewerMode) =>
                commitLayout((prev) => ({ ...prev, viewerMode }), `Visor: ${viewerMode}`)
              }
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              selectedLayerId={activeSelectedLayer?.id ?? null}
              spacePanning={spacePanning}
              onUpdateLayerTransform={(layerId: string, nextTransform: LayerTransform) =>
                mutateEditingLayers((ls) =>
                  ls.map((l) => (l.id === layerId ? { ...l, transform: nextTransform } : l)),
                )
              }
              onResetSelectedTransform={() => {
                if (!activeSelectedLayer) return;
                updateLayerSynced(activeSelectedLayer.id, {
                  transform: {
                    x: 0,
                    y: 0,
                    layerScale: 1,
                    contentScale: 1,
                    rotation: 0,
                    width: 1,
                    height: 1,
                    skewX: 0,
                    skewY: 0,
                    lockAspect: false,
                    showMeshGrid: activeSelectedLayer.transform.showMeshGrid,
                    quad: undefined,
                  },
                });
              }}
              stageMonitorRootRef={stageMonitorRootRef}
              stageFullscreen={stageFullscreen}
              onToggleStageFullscreen={() => void handleToggleStageMonitorFullscreen()}
              onPopOutPanel={handlePopOutPanel}
              onPointerCoords={setPointerCoords}
              onContextMenuRequest={(ev, targetId) => {
                ev.preventDefault();
                const found =
                  editingScene.layers.find((l) => l.id === targetId) ?? activeSelectedLayer ?? null;
                setContextMenu({ x: ev.clientX, y: ev.clientY, layer: found });
              }}
              audioRef={audioMetricsRef}
              globalAudioConfig={globalAudioConfig}
              handRef={handMetricsRef}
              midiRef={midiCCRef}
              mediaResolver={mediaResolver}
              onEnsureVideosPlaying={() => mediaManagerRef.current?.ensureVideosPlaying()}
              onShaderError={handleShaderError}
              onFps={setFps}
            />
          </div>

          {/* Bottom Dockable Panel (Capas, Timeline, Audio & Mezclador, Cola FX, Historial) */}
          {bottomDockVisible && (
            <div
              style={{
                height: mobileSection === 'capas' ? '100%' : `${effectiveBottomHeight}px`,
              }}
              className={`shrink-0 border-t border-white/12 bg-[#0D0D0F] flex-col overflow-hidden ${
                mobileSection === 'capas' ? 'flex flex-1' : 'hidden lg:flex'
              }`}
            >
              <DockPanelFrame
                panel={layout.panels[bottomActivePanelId]}
                onStartDragPanel={setDraggingPanelId}
                onEndDragPanel={(pid, outside) => {
                  setDraggingPanelId(null);
                  if (outside) handlePopOutPanel(pid);
                }}
                onChangeZone={handleDockPanelToZone}
                onPopOutWindow={handlePopOutPanel}
                onTogglePin={handleTogglePanelPin}
                onToggleMaximize={handleTogglePanelMaximize}
                onClose={handleClosePanel}
              >
                {renderPanelContentById(bottomActivePanelId)}
              </DockPanelFrame>
            </div>
          )}
        </main>

        {/* RIGHT DOCKABLE INSPECTOR PANEL */}
        {rightDockVisible && (
          <aside
            style={{ width: `${effectiveRightWidth}px` }}
            className={`shrink-0 border-l border-white/12 bg-[#0D0D0F] flex-col overflow-hidden min-h-0 ${
              mobileSection === 'inspector' ? 'flex w-full! lg:w-auto!' : 'hidden lg:flex'
            }`}
          >
            <DockPanelFrame
              panel={
                layout.panels.inspector.visible && layout.panels.inspector.zone === 'right'
                  ? layout.panels.inspector
                  : layout.panels.propiedades3d
              }
              subtitle={activeSelectedLayer?.name}
              onStartDragPanel={setDraggingPanelId}
              onEndDragPanel={(pid, outside) => {
                setDraggingPanelId(null);
                if (outside) handlePopOutPanel(pid);
              }}
              onChangeZone={handleDockPanelToZone}
              onPopOutWindow={handlePopOutPanel}
              onTogglePin={handleTogglePanelPin}
              onToggleMaximize={handleTogglePanelMaximize}
              onClose={handleClosePanel}
            >
              {renderPanelContentById(
                layout.panels.inspector.visible && layout.panels.inspector.zone === 'right'
                  ? 'inspector'
                  : 'propiedades3d',
              )}
            </DockPanelFrame>
          </aside>
        )}
      </div>

      {/* FLOATING IN-APP OBS PANELS */}
      {floatingPanels.map((pid) => {
        const zOrder = 45 + Math.max(0, floatingOrder.indexOf(pid));
        return (
          <DockPanelFrame
            key={pid}
            panel={layout.panels[pid]}
            isFloating
            floatingZIndex={zOrder}
            onFocusFloating={(id) =>
              setFloatingOrder((prev) => [...prev.filter((x) => x !== id), id])
            }
            onUpdateFloatingRect={handleUpdateFloatingRect}
            onChangeZone={handleDockPanelToZone}
            onPopOutWindow={handlePopOutPanel}
            onTogglePin={handleTogglePanelPin}
            onToggleMaximize={handleTogglePanelMaximize}
            onClose={handleClosePanel}
          >
            {renderPanelContentById(pid)}
          </DockPanelFrame>
        );
      })}

      {/* OBS DRAG-AND-DROP DOCKING ZONES OVERLAY */}
      <DockDropOverlay
        draggingPanelId={draggingPanelId}
        onDropOnZone={(pid, zone) => {
          setDraggingPanelId(null);
          handleDockPanelToZone(pid, zone);
        }}
        onPopOutPanel={(pid) => {
          setDraggingPanelId(null);
          handlePopOutPanel(pid);
        }}
        onCancel={() => setDraggingPanelId(null)}
      />

      {/* PRO TELEMETRY STATUS BAR */}
      <StatusBar
        aspectRatio={show.aspectRatio}
        resolutionScale={resolutionScale}
        fps={fps}
        bpm={show.lfoBpm}
        webglOk={Object.values(shaderErrors).every((e) => !e)}
        systemMessage={liveAnnouncement}
        pointerCoords={pointerCoords}
        selectedLayer={activeSelectedLayer}
        detachedCount={detachedPanelIds.length}
      />

      {/* COMMAND PALETTE (Ctrl+K) */}
      <CommandPaletteModal
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        scenes={show.scenes}
        hasSelectedLayer={Boolean(activeSelectedLayer)}
        onSelectWorkspace={handleSelectWorkspace}
        onPopOutPanel={handlePopOutPanel}
        onFocusPanel={handleFocusPanel}
        onAddGenerator={handleAddGeneratorTracked}
        onApplyFx={(fxId) => {
          if (!activeSelectedLayer) return;
          mutateEditingLayers((ls) =>
            ls.map((l) =>
              l.id === activeSelectedLayer.id ? { ...l, fx: [...l.fx, createPostFx(fxId)] } : l,
            ),
          );
          announce(`Efecto aplicado: ${fxId}`);
        }}
        onSelectScene={(id) => {
          setEditingSceneId(id);
          setSelectedLayerId(null);
        }}
        onRunQuickAction={(actionId) => {
          if (actionId === 'addLayer') setAddLayerOpen(true);
          else if (actionId === 'sendLive') launchSceneToLive(editingScene.id);
          else if (actionId === 'blackout')
            commitShow((prev) => ({ ...prev, blackout: !prev.blackout }));
          else if (actionId === 'openStage')
            window.open(assetUrl('?stage=1'), 'camavisual-stage', 'width=1280,height=720');
          else if (actionId === 'openAudience') setAudienceModalOpen(true);
          else if (actionId === 'openExport')
            setExportModalState({ open: true, variant: 'live' });
          else if (actionId === 'undo') handleUndo();
          else if (actionId === 'redo') handleRedo();
          else if (actionId === 'resetLayout') handleRestoreAllPanels();
          else if (actionId === 'toggleExpert') updatePrefs({ expertMode: !prefs.expertMode });
          else if (actionId === 'toggleCompact') updatePrefs({ compactMode: !prefs.compactMode });
        }}
      />

      {/* CONTEXT MENU */}
      <ContextMenu
        menu={contextMenu}
        hasClipboard={clipboardLayer !== null}
        onClose={() => setContextMenu(null)}
        onAddLayer={() => setAddLayerOpen(true)}
        onOpenFx={(layerId) => {
          setSelectedLayerId(layerId);
          commitLayout((prev) => ({
            ...prev,
            activeRightTab: 'efectos',
            panels: { ...prev.panels, inspector: { ...prev.panels.inspector, visible: true } },
          }));
        }}
        onToggleVisible={(id) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
          )
        }
        onToggleLock={(id) =>
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
          )
        }
        onDuplicate={(layerId) =>
          mutateEditingLayers((ls) => {
            const idx = ls.findIndex((l) => l.id === layerId);
            if (idx < 0) return ls;
            const copy: Layer = {
              ...structuredClone(ls[idx]!),
              id: createId('layer'),
              name: `${ls[idx]!.name} (Copia)`,
            };
            const next = [...ls];
            next.splice(idx + 1, 0, copy);
            return next;
          })
        }
        onCopy={() => {
          if (activeSelectedLayer) {
            setClipboardLayer(structuredClone(activeSelectedLayer));
            announce(`Capa copiada: ${activeSelectedLayer.name}`);
          }
        }}
        onPaste={() => {
          if (!clipboardLayer) return;
          const pasted: Layer = {
            ...structuredClone(clipboardLayer),
            id: createId('layer'),
            name: `${clipboardLayer.name} (Pegada)`,
          };
          mutateEditingLayers((ls) => [pasted, ...ls]);
          setSelectedLayerId(pasted.id);
        }}
        onFitTransform={(layerId) =>
          updateLayerSynced(layerId, {
            transform: {
              x: 0,
              y: 0,
              layerScale: 1,
              contentScale: 1,
              rotation: 0,
              width: 1,
              height: 1,
              skewX: 0,
              skewY: 0,
              quad: undefined,
            },
          })
        }
        onResetTransform={(layerId) =>
          updateLayerSynced(layerId, {
            transform: {
              x: 0,
              y: 0,
              layerScale: 1,
              contentScale: 1,
              rotation: 0,
              width: 1,
              height: 1,
              skewX: 0,
              skewY: 0,
              lockAspect: false,
              quad: undefined,
            },
          })
        }
        onSendToLive={() => launchSceneToLive(editingScene.id)}
        onDelete={(layerId) =>
          mutateEditingLayers((ls) => ls.filter((l) => l.id !== layerId))
        }
      />

      {/* SETTINGS & HELP MODALS */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        resolutionScale={resolutionScale}
        onResolutionChange={setResolutionScale}
        onExportShowJson={handleExportShowJson}
        onImportShowJson={(file) => void handleImportShowJson(file)}
        onRestoreDefaultShow={handleRestoreDefaultShow}
        onExportWorkspace={handleExportWorkspace}
        onImportWorkspace={(file) => void handleImportWorkspace(file)}
        onResetWorkspace={handleRestoreAllPanels}
      />

      <HelpModal
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
        onResetOnboarding={() => updatePrefs({ onboardingDismissed: false })}
      />

      {/* Drawers, Modals & Popovers */}
      <LayerEditorDrawer
        layer={editingLayer}
        initialTab={drawerInitialTab}
        shaderError={editingLayer ? shaderErrors[editingLayer.id] ?? null : null}
        learningParamKey={learningParamKey}
        favoriteFx={favoriteFx}
        fxPresets={fxPresets}
        onToggleFavoriteFx={(id) => {
          setFavoriteFx((prev) => {
            const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
            saveFavoriteFx(next);
            return next;
          });
        }}
        onSaveFxPreset={(preset) => {
          setFxPresets((prev) => {
            const next = [preset, ...prev];
            saveFxPresets(next);
            return next;
          });
          announce(`Preset de efectos guardado: ${preset.name}`);
        }}
        onDeleteFxPreset={(presetId) => {
          setFxPresets((prev) => {
            const next = prev.filter((p) => p.id !== presetId);
            saveFxPresets(next);
            return next;
          });
        }}
        onReplaceLayerMedia={handleReplaceLayerMedia}
        onStartMidiLearn={(paramKey) => {
          setLearningParamKey(paramKey);
          midiEngineRef.current?.startLearn((cc) => {
            setLearningParamKey(null);
            if (!editingLayer) return;
            const prevMod = editingLayer.modulations[paramKey] ?? {
              source: 'midiCC',
              depth: 0.7,
              smooth: 0.3,
              lfoSpeed: 1,
            };
            mutateEditingLayers((ls) =>
              ls.map((l) =>
                l.id === editingLayer.id
                  ? {
                      ...l,
                      modulations: {
                        ...l.modulations,
                        [paramKey]: { ...prevMod, source: 'midiCC', midiCC: cc },
                      },
                    }
                  : l,
              ),
            );
          });
        }}
        onCancelMidiLearn={() => {
          midiEngineRef.current?.cancelLearn();
          setLearningParamKey(null);
        }}
        onUpdateLayer={(patch) => {
          if (!editingLayer) return;
          const targetId = editingLayer.id;
          const targetSceneIds = new Set<string>([editingSceneIdRef.current, liveSceneIdRef.current]);
          commitShow((prev) => ({
            ...prev,
            scenes: prev.scenes.map((sc) =>
              targetSceneIds.has(sc.id)
                ? {
                    ...sc,
                    layers: sc.layers.map((l) => (l.id === targetId ? { ...l, ...patch } : l)),
                  }
                : sc,
            ),
          }));
        }}
        onDuplicateLayer={(layerId) => {
          mutateEditingLayers((ls) => {
            const idx = ls.findIndex((l) => l.id === layerId);
            if (idx < 0) return ls;
            const copy: Layer = {
              ...structuredClone(ls[idx]!),
              id: createId('layer'),
              name: `${ls[idx]!.name} (Copia)`,
            };
            const next = [...ls];
            next.splice(idx + 1, 0, copy);
            setSelectedLayerId(copy.id);
            setEditingLayerId(copy.id);
            return next;
          });
        }}
        onDeleteLayer={(layerId) => {
          const doomed = editingScene.layers.find((l) => l.id === layerId);
          if (doomed?.mediaUrl) mediaManagerRef.current?.invalidateMediaUrl(doomed.mediaUrl);
          if (doomed?.videoUrl) mediaManagerRef.current?.invalidateMediaUrl(doomed.videoUrl);
          mutateEditingLayers((ls) => ls.filter((l) => l.id !== layerId));
          setEditingLayerId(null);
          if (selectedLayerId === layerId) setSelectedLayerId(null);
        }}
        onClose={() => {
          midiEngineRef.current?.cancelLearn();
          setLearningParamKey(null);
          setEditingLayerId(null);
        }}
      />

      <AddLayerModal
        isOpen={addLayerOpen}
        favorites={favorites}
        uploadedAssets={uploadedAssets}
        onToggleFavorite={(id) => {
          setFavorites((prev) => {
            const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
            saveFavoriteLayers(next);
            return next;
          });
        }}
        onSelectGenerator={handleAddLayer}
        onAddUploadedAsset={(asset) => {
          setUploadedAssets((prev) => [asset, ...prev]);
          announce(`Archivo de capa subido: ${asset.name}`);
        }}
        onUpdateUploadedAsset={(id, patch) => {
          setUploadedAssets((prev) =>
            prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          );
        }}
        onReplaceUploadedAsset={(id, nextAsset) => {
          setUploadedAssets((prev) =>
            prev.map((item) => {
              if (item.id === id) {
                if (item.objectUrl !== nextAsset.objectUrl) {
                  revokeUploadedAssetUrls(item);
                }
                return nextAsset;
              }
              return item;
            }),
          );
          announce(`Capa reemplazada: ${nextAsset.name}`);
        }}
        onDeleteUploadedAsset={(id) => {
          setUploadedAssets((prev) => {
            const target = prev.find((item) => item.id === id);
            if (target) revokeUploadedAssetUrls(target);
            return prev.filter((item) => item.id !== id);
          });
          announce('Archivo de capa eliminado');
        }}
        onUseUploadedAssetInScene={(asset, apariencia) => {
          insertUploadedAssetToMonitors(asset, apariencia);
        }}
        onClose={() => setAddLayerOpen(false)}
      />

      <SetlistModal
        isOpen={setlistOpen}
        songs={songs}
        activeSongId={activeSongId}
        onSelectSong={(id) => void selectSong(id)}
        onCreateSong={() => {
          const fresh = createDefaultSong(createDefaultShow(), createDefaultStudioState());
          fresh.id = createId('song');
          fresh.title = `Nueva Canción ${songs.length + 1}`;
          fresh.show.name = fresh.title;
          setSongs((prev) => [fresh, ...prev]);
          void saveSong(fresh);
          void selectSong(fresh.id);
        }}
        onDuplicateSong={(songId) => {
          const src = songs.find((s) => s.id === songId);
          if (!src) return;
          const dup: SongDocument = {
            ...structuredClone(src),
            id: createId('song'),
            title: `${src.title} (Copia)`,
            updatedAt: Date.now(),
          };
          setSongs((prev) => [dup, ...prev]);
          void saveSong(dup);
        }}
        onDeleteSong={(songId) => {
          if (songs.length <= 1) return;
          const nextList = songs.filter((s) => s.id !== songId);
          setSongs(nextList);
          void deleteSong(songId);
          if (activeSongId === songId && nextList[0]) {
            void selectSong(nextList[0].id);
          }
        }}
        onBackupSong={(song) =>
          downloadJsonFile(`${song.title.replace(/\s+/g, '_').toLowerCase()}.camavisual.json`, song)
        }
        onImportSong={async (file) => {
          try {
            const parsed: unknown = JSON.parse(await file.text());
            if (!validateSongBackupJson(parsed)) {
              window.alert('El archivo .camavisual.json no es válido.');
              return;
            }
            const imported: SongDocument = {
              ...parsed,
              id: createId('song'),
              updatedAt: Date.now(),
            };
            setSongs((prev) => [imported, ...prev]);
            await saveSong(imported);
            await selectSong(imported.id);
          } catch {
            window.alert('No se pudo importar el backup .camavisual.json.');
          }
        }}
        onUpdateSong={(songId, patch) => {
          setSongs((prev) =>
            prev.map((s) => {
              if (s.id !== songId) return s;
              const next = { ...s, ...patch, updatedAt: Date.now() };
              void saveSong(next);
              return next;
            }),
          );
          if (songId === activeSongId) {
            commitShow((prev) => ({
              ...prev,
              name: patch.title ?? prev.name,
              lfoBpm: patch.bpm ?? prev.lfoBpm,
              aspectRatio: patch.aspectRatio ?? prev.aspectRatio,
              palette: patch.palette ?? prev.palette,
            }));
          }
        }}
        onApplyPaletteToActiveScene={(palette) => {
          updateScene(editingScene.id, {
            background: { ...editingScene.background, color1: palette[3], color2: '#000000' },
            layers: editingScene.layers.map((l) => {
              const meta = GENERATOR_MAP[l.generator];
              const curAp = normalizeApariencia(
                l.apariencia,
                l.generator,
                meta?.category ?? 'Geometría y Líneas',
                l.name,
              );
              return {
                ...l,
                palette: [...palette],
                apariencia: {
                  ...curAp,
                  colorA: palette[0] ?? curAp.colorA,
                  colorB: palette[1] ?? curAp.colorB,
                  modoColor: 'degradadoLineal',
                  mezclaDegradado: curAp.mezclaDegradado === 0 ? 0.5 : curAp.mezclaDegradado,
                },
              };
            }),
          });
          announce('Paleta maestra aplicada a todas las capas de la escena activa');
        }}
        onClose={() => setSetlistOpen(false)}
      />

      <ExportVideoModal
        isOpen={exportModalState.open}
        variant={exportModalState.variant}
        aspectRatio={show.aspectRatio}
        studioClipCount={studio.clips.length}
        studioDurationSec={studio.durationSec}
        onStartExport={handleRunVideoExport}
        onClose={() => setExportModalState((s) => ({ ...s, open: false }))}
      />

      <AudienceCamModal
        isOpen={audienceModalOpen}
        sessionCode={audienceSessionCode}
        signalingStatus={audienceSignalingStatus}
        signalingMessage={audienceSignalingMessage}
        manualAdmission={audienceManual}
        onManualAdmissionChange={(manual) => {
          setAudienceManual(manual);
          audienceHostRef.current?.setManualAdmission(manual);
        }}
        peers={audiencePeers}
        onStartSession={() => {
          const code = audienceHostRef.current?.start() ?? '';
          setAudienceSessionCode(code);
        }}
        onRegenerateSession={() => {
          const code = audienceHostRef.current?.start() ?? '';
          setAudienceSessionCode(code);
          announce(`Nuevo código QR generado: ${code}`);
        }}
        onReconnectSignaling={() => {
          audienceHostRef.current?.reconnectSignaling();
        }}
        onStopSession={() => {
          audienceHostRef.current?.stop();
          setAudienceSessionCode('');
          mediaManagerRef.current?.setAudienceStream(null);
          mediaManagerRef.current?.clearAudiencePeerStreams();
        }}
        onAdmitPeer={(peerId) => {
          audienceHostRef.current?.admitPeer(peerId);
          const peer = audiencePeers.find((p) => p.peerId === peerId);
          if (peer) {
            ensureMobilePeerLayerInStage(peerId, peer.label);
            announce(`Cámara móvil admitida en Stage: ${peer.label}`);
          }
        }}
        onSetLivePeer={(peerId) => {
          const stream = audienceHostRef.current?.setLivePeer(peerId) ?? null;
          mediaManagerRef.current?.setAudienceStream(stream);
          if (peerId) {
            const peer = audiencePeers.find((p) => p.peerId === peerId);
            if (peer && peer.status !== 'live') {
              ensureMobilePeerLayerInStage(peerId, peer.label);
              announce(`Cámara móvil enviada a Preview y Stage: ${peer.label}`);
            }
          }
        }}
        onRejectPeer={(peerId) => {
          audienceHostRef.current?.rejectPeer(peerId);
          autoInsertedPeersRef.current.delete(peerId);
        }}
        onAddAudienceLayer={() => {
          const firstLive = audiencePeers.find((p) => p.status === 'live') ?? audiencePeers[0];
          if (firstLive) {
            ensureMobilePeerLayerInStage(firstLive.peerId, firstLive.label);
            announce(`Capa añadida en Preview y Stage: ${firstLive.label}`);
          } else {
            handleAddLayer('audienceCam');
          }
          setAudienceModalOpen(false);
        }}
        onInsertPeerToStage={(peerId, label) => {
          ensureMobilePeerLayerInStage(peerId, label);
          setAudienceModalOpen(false);
          announce(`Cámara móvil visible en Preview y Stage: ${label}`);
        }}
        externalCameras={externalCameras}
        availableDevices={availableVideoDevices}
        getCameraStream={(cameraId) =>
          mediaManagerRef.current?.getExternalCameraStream(cameraId) ?? null
        }
        onRefreshDevices={handleRefreshVideoDevices}
        onAddExternalCamera={handleAddExternalCamera}
        onRenameExternalCamera={(cameraId, name) =>
          setExternalCameras((prev) =>
            prev.map((c) => (c.id === cameraId ? { ...c, name } : c)),
          )
        }
        onChangeExternalCameraDevice={async (cameraId, deviceId) => {
          setExternalCameras((prev) =>
            prev.map((c) => (c.id === cameraId ? { ...c, deviceId } : c)),
          );
          const media = mediaManagerRef.current;
          if (!media) return;
          try {
            await media.startExternalCamera(cameraId, deviceId, () => {
              setExternalCameras((prev) =>
                prev.map((c) =>
                  c.id === cameraId
                    ? { ...c, status: 'disconnected', errorMessage: 'Dispositivo desconectado.' }
                    : c,
                ),
              );
            });
            setExternalCameras((prev) =>
              prev.map((c) =>
                c.id === cameraId ? { ...c, status: 'active', errorMessage: undefined } : c,
              ),
            );
          } catch (err) {
            setExternalCameras((prev) =>
              prev.map((c) =>
                c.id === cameraId
                  ? {
                      ...c,
                      status: 'error',
                      errorMessage: err instanceof Error ? err.message : 'Error de dispositivo',
                    }
                  : c,
              ),
            );
          }
        }}
        onReconnectExternalCamera={handleReconnectExternalCamera}
        onDeleteExternalCamera={handleDeleteExternalCamera}
        onInsertCameraToStage={(cameraId) => {
          const cam = externalCameras.find((c) => c.id === cameraId);
          if (!cam) return;
          const targetSceneIds = new Set<string>([editingSceneIdRef.current, liveSceneIdRef.current]);
          const layer = createLayer('webcam', {
            name: cam.name,
            cameraId: cam.id,
          });
          commitShow((prev) => ({
            ...prev,
            scenes: prev.scenes.map((sc) =>
              targetSceneIds.has(sc.id) ? { ...sc, layers: [layer, ...sc.layers] } : sc,
            ),
          }));
          setSelectedLayerId(layer.id);
          setSelectedLayerIds([layer.id]);
          setAudienceModalOpen(false);
          announce(`Cámara insertada en Preview y Stage: ${cam.name}`);
        }}
        onSetPublicActiveCamera={(cameraId) => {
          setExternalCameras((prev) =>
            prev.map((c) => ({ ...c, activeInPublic: c.id === cameraId })),
          );
          announce('Cámara activa en modo público actualizada');
        }}
        onClose={() => setAudienceModalOpen(false)}
      />

      <GesturesPopover
        isOpen={gesturesPopoverOpen}
        config={gestureConfig}
        hand={handState}
        onChangeConfig={(patch) => setGestureConfig((c) => ({ ...c, ...patch }))}
        onClose={() => setGesturesPopoverOpen(false)}
      />
    </div>
  );
}
