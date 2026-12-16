import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Layers, ListMusic } from 'lucide-react';
import type {
  AspectRatio,
  AudiencePeer,
  AudioMetrics,
  BlendMode,
  ExportSettings,
  GeneratorId,
  GestureConfig,
  HandMetrics,
  Layer,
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
import { ASPECT_RATIOS } from '../data/catalogs';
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
  loadFavoriteLayers,
  loadMediaBlobsForSong,
  loadShowFromLocal,
  loadStudioFromLocal,
  loadWorkspaceMode,
  requestPersistentStorage,
  saveActiveSongId,
  saveFavoriteLayers,
  saveMediaBlob,
  saveShowToLocal,
  saveSong,
  saveStudioToLocal,
  saveWorkspaceMode,
} from '../services/storage';
import { AudioEngine } from '../services/audioEngine';
import { MidiEngine } from '../services/midiEngine';
import { MediaSourceManager } from '../services/mediaSources';
import { StageSyncBus } from '../services/stageSync';
import { GestureEngine } from '../services/gestureEngine';
import { AudienceHostSession } from '../services/audienceRtc';
import { exportCanvasVideo } from '../services/videoExporter';
import { WebGLCompositor } from '../engine/webglCompositor';
import { fetchDemoShow2 } from '../utils/demoShow2Loader';
import { assetUrl } from '../utils/assetUrl';
import {
  revokeUploadedAssetUrls,
  type UploadedLayerAsset,
} from '../utils/filePreview';
import {
  downloadJsonFile,
  validateLayerJson,
  validateShowJson,
  validateSongBackupJson,
} from '../utils/formatters';
import { HeaderBar } from '../components/HeaderBar';
import { LiveSidebar } from '../components/LiveSidebar';
import { LayerStack } from '../components/LayerStack';
import { LayerEditorDrawer } from '../components/LayerEditorDrawer';
import { WebGLCanvas } from '../components/WebGLCanvas';
import { StudioWorkspace } from '../components/StudioWorkspace';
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
  const [editingSceneId, setEditingSceneId] = useState<string>(() => show.activeSceneId);
  const [liveSceneId, setLiveSceneId] = useState<string>(() => show.activeSceneId);
  const [prevLiveSceneId, setPrevLiveSceneId] = useState<string | null>(null);
  const [transitionProgress, setTransitionProgress] = useState<number>(1);
  const [activeTransitionType, setActiveTransitionType] = useState<TransitionType>('crossfade');
  const [autoLive, setAutoLive] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);

  // Layer selection & Editor Drawer
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [shaderErrors, setShaderErrors] = useState<Record<string, string | null>>({});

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
  const [mobileLiveTab, setMobileLiveTab] = useState<'monitors' | 'playlist'>('monitors');
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  // Hardware & Realtime states
  const [audioSource, setAudioSource] = useState<AudioMetrics['source']>('none');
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
  const [audienceManual, setAudienceManual] = useState<boolean>(true);
  const [audiencePeers, setAudiencePeers] = useState<AudiencePeer[]>([]);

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

  const announce = useCallback((msg: string) => {
    setLiveAnnouncement(msg);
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

  // Initialize services & IndexedDB songs
  useEffect(() => {
    requestPersistentStorage();

    const audio = new AudioEngine();
    const midi = new MidiEngine();
    const media = new MediaSourceManager();
    const gesture = new GestureEngine();
    const audienceHost = new AudienceHostSession((peers) => setAudiencePeers(peers));
    const stageBus = new StageSyncBus((msg) => {
      if (msg.type === 'STAGE_READY' || msg.type === 'PONG') {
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

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (addLayerOpen || setlistOpen || exportModalState.open || audienceModalOpen) return;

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

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    addLayerOpen,
    setlistOpen,
    exportModalState.open,
    audienceModalOpen,
    handleUndo,
    handleRedo,
    navigateSong,
    launchSceneToLive,
    commitShow,
    handleSplitAtPlayhead,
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

  // Layer mutations
  const mutateEditingLayers = useCallback(
    (fn: (layers: Layer[]) => Layer[]) => {
      commitShow((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === editingScene.id ? { ...s, layers: fn(s.layers) } : s,
        ),
      }));
    },
    [commitShow, editingScene.id],
  );

  const handleAddLayer = (generator: GeneratorId) => {
    const layer = createLayer(generator);
    mutateEditingLayers((layers) => [layer, ...layers]);
    setSelectedLayerId(layer.id);
    announce(`Capa añadida: ${layer.name}`);
  };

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
  const handleToggleDemoBeat = () => {
    const active = audioEngineRef.current?.toggleDemoBeat(show.lfoBpm) ?? false;
    setAudioSource(active ? 'demo' : 'none');
  };

  const handleToggleMic = async () => {
    try {
      const active = (await audioEngineRef.current?.toggleMicrophone()) ?? false;
      setAudioSource(active ? 'mic' : 'none');
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo acceder al micrófono.');
    }
  };

  const handleUploadLiveAudio = async (file: File) => {
    try {
      await audioEngineRef.current?.playAudioFile(file);
      setAudioSource('file');
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Error decodificando audio.');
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

  return (
    <div className="ds-shell-bg ds-scanlines flex h-screen w-screen flex-col overflow-hidden text-[#F4F1EC] select-none">
      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Global Header + Sources/Master Bar */}
      <HeaderBar
        mode={mode}
        onModeChange={setMode}
        saveStatus={saveStatus}
        activeSongTitle={activeSong?.title || show.name}
        onPrevSong={() => navigateSong(-1)}
        onNextSong={() => navigateSong(1)}
        onOpenSetlist={() => setSetlistOpen(true)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        fps={fps}
        resolutionScale={resolutionScale}
        onResolutionChange={setResolutionScale}
        midiCount={midiCount}
        onOpenStage={() =>
          window.open(assetUrl('?stage=1'), 'camavisual-stage', 'width=1280,height=720')
        }
        onOpenExport={() =>
          setExportModalState({ open: true, variant: mode === 'studio' ? 'studio' : 'live' })
        }
        onExportShowJson={handleExportShowJson}
        onImportShowJson={(file) => void handleImportShowJson(file)}
        onRestoreDefaultShow={handleRestoreDefaultShow}
        audioSource={audioSource}
        onToggleDemoBeat={handleToggleDemoBeat}
        onToggleMic={() => void handleToggleMic()}
        onUploadAudio={(file) => void handleUploadLiveAudio(file)}
        webcamActive={webcamActive}
        onToggleWebcam={() => void handleToggleWebcam()}
        gestureConfig={gestureConfig}
        handMetrics={handState}
        onToggleGestures={() => void handleToggleGestures()}
        gesturesPopoverOpen={gesturesPopoverOpen}
        onToggleGesturesPopover={() => setGesturesPopoverOpen((v) => !v)}
        screenActive={screenActive}
        onToggleScreen={() => void handleToggleScreen()}
        audienceCount={audiencePeers.length}
        onOpenAudienceModal={() => setAudienceModalOpen(true)}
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
      />

      {/* Main Content Area: LIVE vs ESTUDIO */}
      {mode === 'live' ? (
        <div className="flex flex-1 flex-col overflow-hidden min-h-0">
          {/* Mobile/Tablet View Switcher (>= 44px touch targets) */}
          <div className="flex items-center gap-1.5 border-b border-white/12 bg-[#0D0D0F] p-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileLiveTab('monitors')}
              className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[3px] border text-xs font-bold uppercase tracking-[0.08em] ${
                mobileLiveTab === 'monitors'
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Monitores y Capas</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileLiveTab('playlist')}
              className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[3px] border text-xs font-bold uppercase tracking-[0.08em] ${
                mobileLiveTab === 'playlist'
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Playlist ({show.scenes.length})</span>
            </button>
          </div>

          {/* 12-Column Responsive Live Console */}
          <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12 min-h-0">
            {/* Left Sidebar */}
            <div
              className={`h-full min-h-0 lg:col-span-3 ${
                mobileLiveTab === 'playlist' ? 'block' : 'hidden lg:block'
              }`}
            >
              <LiveSidebar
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
              />
            </div>

            {/* Right Main Stage & Layer Stack */}
            <main
              aria-label="Monitores de directo y pila de capas"
              className={`cv-scroll flex flex-col gap-3 overflow-y-auto p-3 lg:col-span-9 min-h-0 ${
                mobileLiveTab === 'monitors' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              {/* Preview / Live Editorial Control Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-white/12 bg-[#0D0D0F] px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[2px] border border-white/20 bg-[#151517] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4F1EC]">
                    PREVIEW · EDITANDO
                  </span>
                  <span className="max-w-[200px] truncate text-sm font-bold tracking-[-0.01em] text-[#F4F1EC]">
                    {editingScene.name}
                  </span>

                  {/* Aspect Ratio Selector */}
                  <div
                    role="group"
                    aria-label="Relación de aspecto"
                    className="inline-flex items-center rounded-[3px] border border-white/12 bg-[#070707] p-0.5"
                  >
                    {ASPECT_RATIOS.map((ar) => (
                      <button
                        key={ar.id}
                        type="button"
                        aria-pressed={show.aspectRatio === ar.id}
                        onClick={() =>
                          commitShow((prev) => ({ ...prev, aspectRatio: ar.id as AspectRatio }))
                        }
                        className={`rounded-[2px] px-2 py-0.5 ds-tabular text-[11px] font-semibold transition-colors ${
                          show.aspectRatio === ar.id
                            ? 'bg-[#A80D12] text-white border border-[#FF2A1A]'
                            : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                        }`}
                      >
                        {ar.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => launchSceneToLive(editingScene.id)}
                    title="Enviar escena en edición a Directo (Enter)"
                    className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.1em]"
                  >
                    <span>ENVIAR A DIRECTO</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A9A5A0]">
                    <input
                      type="checkbox"
                      checked={autoLive}
                      onChange={(ev) => setAutoLive(ev.target.checked)}
                      className="accent-[#FF2A1A]"
                    />
                    <span>Auto-Live</span>
                  </label>

                  <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#FF2A1A]/60 bg-[#5E0B10]/65 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                    <span className="ds-signal-dot h-1.5 w-1.5 rounded-full bg-[#FF2A1A]" />
                    <span className="max-w-[140px] truncate">{liveScene.name}</span>
                    <span>· LIVE</span>
                  </span>
                </div>
              </div>

              {/* Dual Monitors: CONSTRUYENDO + SALIDA STAGE */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="flex flex-col rounded-[4px] border border-white/12 bg-[#0D0D0F] p-2.5">
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="rounded-[2px] border border-white/15 bg-[#151517] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4F1EC]">
                      CONSTRUYENDO
                    </span>
                    <span className="truncate pl-2 text-[11px] font-medium text-[#A9A5A0]">
                      {editingScene.name}
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-center">
                    <WebGLCanvas
                      sceneA={editingScene}
                      aspectRatio={show.aspectRatio}
                      resolutionScale={resolutionScale}
                      bpm={show.lfoBpm}
                      audioReactivity={show.audioReactivity}
                      masterOpacity={1}
                      blackout={false}
                      audioRef={audioMetricsRef}
                      handRef={handMetricsRef}
                      midiRef={midiCCRef}
                      mediaResolver={mediaResolver}
                      onShaderError={handleShaderError}
                      label="Monitor Construyendo (Preview)"
                    />
                  </div>
                </div>

                <div className="flex flex-col rounded-[4px] border border-[#A80D12] bg-[#0D0D0F] p-2.5 shadow-[inset_0_1px_0_rgba(255,42,26,0.22)]">
                  <div className="mb-2 flex items-center justify-between border-b border-[#A80D12]/50 pb-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#FF2A1A]/70 bg-[#5E0B10] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                      <span className="ds-signal-dot h-1.5 w-1.5 rounded-full bg-[#FF2A1A]" />
                      SALIDA STAGE
                    </span>
                    <span className="truncate pl-2 text-[11px] font-semibold text-[#A9A5A0]">
                      {show.blackout ? 'BLACKOUT ACTIVO' : liveScene.name}
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-center">
                    <WebGLCanvas
                      sceneA={prevLiveScene && transitionProgress < 0.999 ? prevLiveScene : liveScene}
                      sceneB={prevLiveScene && transitionProgress < 0.999 ? liveScene : null}
                      transitionProgress={transitionProgress}
                      transitionType={activeTransitionType}
                      aspectRatio={show.aspectRatio}
                      resolutionScale={resolutionScale}
                      bpm={show.lfoBpm}
                      audioReactivity={show.audioReactivity}
                      masterOpacity={show.masterOpacity}
                      blackout={show.blackout}
                      audioRef={audioMetricsRef}
                      handRef={handMetricsRef}
                      midiRef={midiCCRef}
                      mediaResolver={mediaResolver}
                      onFps={setFps}
                      label="Monitor Salida Stage (Directo)"
                    />
                  </div>
                </div>
              </div>

              {/* SCENE LAYERS Stack */}
              <LayerStack
                layers={editingScene.layers}
                selectedLayerId={selectedLayerId}
                onSelectLayer={setSelectedLayerId}
                onEditLayer={(id) => {
                  setSelectedLayerId(id);
                  setEditingLayerId(id);
                }}
                onOpenAddLayer={() => setAddLayerOpen(true)}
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
                  mutateEditingLayers((ls) => ls.filter((l) => l.id !== layerId));
                  if (editingLayerId === layerId) setEditingLayerId(null);
                  if (selectedLayerId === layerId) setSelectedLayerId(null);
                }}
              />
            </main>
          </div>
        </div>
      ) : (
        <StudioWorkspace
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
          selectedClipId={selectedClipId}
          onSelectClip={setSelectedClipId}
          onSplitAtPlayhead={handleSplitAtPlayhead}
          resolutionScale={resolutionScale}
          audioRef={audioMetricsRef}
          handRef={handMetricsRef}
          midiRef={midiCCRef}
          mediaResolver={mediaResolver}
          onFps={setFps}
        />
      )}

      {/* Sober Editorial Footer Strip */}
      <footer className="flex shrink-0 items-center justify-between border-t border-white/12 bg-[#070707] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A9A5A0]">
        <div className="flex items-center gap-2">
          <img src={assetUrl('icons/icon-small.svg')} alt="" className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-[#F4F1EC]">Wow! Studio</span>
        </div>
        <div className="flex items-center gap-2 ds-tabular">
          <span>{show.aspectRatio}</span>
          <span className="text-white/20">|</span>
          <span>{show.lfoBpm} BPM</span>
          <span className="hidden md:inline text-white/20">|</span>
          <span className="hidden md:inline">ENTER: DIRECTO · B: BLACKOUT · CTRL+Z: DESHACER</span>
        </div>
      </footer>

      {/* Drawers, Modals & Popovers */}
      <LayerEditorDrawer
        layer={editingLayer}
        shaderError={editingLayer ? shaderErrors[editingLayer.id] ?? null : null}
        learningParamKey={learningParamKey}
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
          mutateEditingLayers((ls) =>
            ls.map((l) => (l.id === editingLayer.id ? { ...l, ...patch } : l)),
          );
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
        onUseUploadedAssetInScene={(asset) => {
          const gen: GeneratorId =
            asset.kind === 'video' ? 'video' : asset.kind === 'image' ? 'image' : 'text';
          let sceneUrl = asset.objectUrl;
          if ((gen === 'video' || gen === 'image') && asset.file) {
            sceneUrl = URL.createObjectURL(asset.file);
            sceneMediaUrlsRef.current.push(sceneUrl);
          }
          const layer = createLayer(gen, {
            name: asset.name || asset.fileName,
            ...(gen === 'video' ? { videoUrl: sceneUrl, mediaName: asset.fileName } : {}),
            ...(gen === 'image' ? { mediaUrl: sceneUrl, mediaName: asset.fileName } : {}),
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
          mutateEditingLayers((layers) => [layer, ...layers]);
          setSelectedLayerId(layer.id);
          announce(`Capa añadida a la escena: ${layer.name}`);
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
            layers: editingScene.layers.map((l) => ({ ...l, palette: [...palette] })),
          });
          announce('Paleta maestra aplicada a la escena activa');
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
        manualAdmission={audienceManual}
        onManualAdmissionChange={(manual) => {
          setAudienceManual(manual);
          audienceHostRef.current?.setManualAdmission(manual);
        }}
        peers={audiencePeers}
        onStartSession={async () => {
          const code = (await audienceHostRef.current?.start()) ?? '';
          setAudienceSessionCode(code);
        }}
        onStopSession={() => {
          audienceHostRef.current?.stop();
          setAudienceSessionCode('');
          mediaManagerRef.current?.setAudienceStream(null);
        }}
        onAdmitPeer={(peerId) => audienceHostRef.current?.admitPeer(peerId)}
        onSetLivePeer={(peerId) => {
          const stream = audienceHostRef.current?.setLivePeer(peerId) ?? null;
          mediaManagerRef.current?.setAudienceStream(stream);
        }}
        onRejectPeer={(peerId) => audienceHostRef.current?.rejectPeer(peerId)}
        onAddAudienceLayer={() => {
          handleAddLayer('audienceCam');
          setAudienceModalOpen(false);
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
