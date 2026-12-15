import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  FileText,
  Film,
  Magnet,
  Music,
  Pause,
  Play,
  Plus,
  Scissors,
  Square,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type {
  AudioMetrics,
  AutomationCurveKey,
  HandMetrics,
  Layer,
  MediaBlobRecord,
  ResolutionScale,
  Show,
  StudioClip,
  StudioSectionType,
  StudioState,
  StudioTrackType,
  TransitionType,
} from '../types/visuals';
import { SCENE_TRANSITIONS, STUDIO_SECTIONS } from '../data/catalogs';
import { createId } from '../data/defaultShow';
import { formatTimecode, parseLrcContent } from '../utils/formatters';
import { assetUrl } from '../utils/assetUrl';
import { WebGLCanvas } from './WebGLCanvas';

interface StudioWorkspaceProps {
  show: Show;
  studio: StudioState;
  onUpdateStudio: (next: StudioState) => void;
  mediaBlobs: MediaBlobRecord[];
  onUploadStudioAudio: (file: File) => void;
  onUploadStudioVideo: (file: File) => void;
  onLoadDemo2: () => void;
  demo2Loading: boolean;
  onOpenStudioExport: () => void;
  playheadSec: number;
  onPlayheadChange: (sec: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStop: () => void;
  selectedClipId: string | null;
  onSelectClip: (clipId: string | null) => void;
  onSplitAtPlayhead: () => void;
  resolutionScale: ResolutionScale;
  audioRef: React.MutableRefObject<AudioMetrics>;
  handRef: React.MutableRefObject<HandMetrics>;
  midiRef: React.MutableRefObject<Record<number, number>>;
  mediaResolver: (layer: Layer) => TexImageSource | null;
  onFps: (fps: number) => void;
}

export function StudioWorkspace({
  show,
  studio,
  onUpdateStudio,
  mediaBlobs,
  onUploadStudioAudio,
  onUploadStudioVideo,
  onLoadDemo2,
  demo2Loading,
  onOpenStudioExport,
  playheadSec,
  onPlayheadChange,
  isPlaying,
  onTogglePlay,
  onStop,
  selectedClipId,
  onSelectClip,
  onSplitAtPlayhead,
  resolutionScale,
  audioRef,
  handRef,
  midiRef,
  mediaResolver,
  onFps,
}: StudioWorkspaceProps) {
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [zoomPxPerSec, setZoomPxPerSec] = useState(14);
  const [activeCurve, setActiveCurve] = useState<AutomationCurveKey | null>(null);
  const [activeTransitionIdx, setActiveTransitionIdx] = useState(0);
  const [showLanesPanel, setShowLanesPanel] = useState(false);

  const audioFileRef = useRef<HTMLInputElement | null>(null);
  const videoFileRef = useRef<HTMLInputElement | null>(null);
  const lrcFileRef = useRef<HTMLInputElement | null>(null);

  const audioMedia = useMemo(() => mediaBlobs.filter((m) => m.kind === 'audio'), [mediaBlobs]);
  const videoMedia = useMemo(() => mediaBlobs.filter((m) => m.kind === 'video'), [mediaBlobs]);
  const selectedClip = studio.clips.find((c) => c.id === selectedClipId) ?? null;

  const activeSceneClip = useMemo(
    () =>
      studio.clips.find(
        (c) =>
          c.type === 'scene' &&
          playheadSec >= c.startSec &&
          playheadSec < c.startSec + c.durationSec,
      ) ?? null,
    [studio.clips, playheadSec],
  );

  const activeLyricClip = useMemo(
    () =>
      studio.clips.find(
        (c) =>
          c.type === 'lyrics' &&
          playheadSec >= c.startSec &&
          playheadSec < c.startSec + c.durationSec,
      ) ?? null,
    [studio.clips, playheadSec],
  );

  const activeScene = useMemo(() => {
    if (!activeSceneClip?.sceneId) return null;
    return show.scenes.find((s) => s.id === activeSceneClip.sceneId) ?? null;
  }, [activeSceneClip, show.scenes]);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      onPlayheadChange(playheadSec + dt >= studio.durationSec ? 0 : playheadSec + dt);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [isPlaying, playheadSec, studio.durationSec, onPlayheadChange]);

  const addTrack = (type: StudioTrackType) => {
    const labelMap: Record<StudioTrackType, string> = {
      scene: 'Escenas',
      video: 'Vídeo',
      audio: 'Audio',
      lyrics: 'Letras',
    };
    const count = studio.tracks.filter((t) => t.type === type).length + 1;
    onUpdateStudio({
      ...studio,
      tracks: [
        ...studio.tracks,
        {
          id: createId(`trk-${type}`),
          name: `${labelMap[type]} ${count}`,
          type,
          muted: false,
          locked: false,
        },
      ],
    });
  };

  const addSceneClipToTimeline = (sceneId: string, startSec?: number) => {
    const scene = show.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    const track = studio.tracks.find((t) => t.type === 'scene');
    if (!track) return;
    const existingEnd = studio.clips
      .filter((c) => c.trackId === track.id)
      .reduce((acc, c) => Math.max(acc, c.startSec + c.durationSec), 0);
    const clip: StudioClip = {
      id: createId('clip'),
      trackId: track.id,
      type: 'scene',
      name: scene.name,
      startSec: startSec !== undefined ? Math.max(0, startSec) : existingEnd,
      durationSec: 16,
      offsetSec: 0,
      sceneId: scene.id,
      transitionIn: SCENE_TRANSITIONS[activeTransitionIdx]?.id ?? 'crossfade',
      transitionDurationSec: 1.2,
      color: '#A80D12',
    };
    onUpdateStudio({
      ...studio,
      durationSec: Math.max(studio.durationSec, clip.startSec + clip.durationSec + 10),
      clips: [...studio.clips, clip],
    });
    onSelectClip(clip.id);
  };

  const addMediaClip = (media: MediaBlobRecord) => {
    const type: StudioTrackType = media.kind === 'audio' ? 'audio' : 'video';
    let track = studio.tracks.find((t) => t.type === type);
    const tracks = [...studio.tracks];
    if (!track) {
      track = {
        id: createId(`trk-${type}`),
        name: type === 'audio' ? 'Audio 1' : 'Vídeo 1',
        type,
        muted: false,
        locked: false,
      };
      tracks.push(track);
    }
    const clip: StudioClip = {
      id: createId('clip'),
      trackId: track.id,
      type,
      name: media.name,
      startSec: playheadSec,
      durationSec: Math.max(4, media.durationSec || 20),
      offsetSec: 0,
      mediaId: media.id,
      mediaUrl: media.url,
      color: type === 'audio' ? '#1E5B37' : '#5E0B10',
    };
    onUpdateStudio({
      ...studio,
      tracks,
      durationSec: Math.max(studio.durationSec, clip.startSec + clip.durationSec + 10),
      clips: [...studio.clips, clip],
    });
    onSelectClip(clip.id);
  };

  const addSection = (label: StudioSectionType) => {
    const def = STUDIO_SECTIONS.find((s) => s.label === label);
    onUpdateStudio({
      ...studio,
      sections: [
        ...studio.sections,
        {
          id: createId('sec'),
          label,
          startSec: Number(playheadSec.toFixed(1)),
          color: def?.color ?? '#FF2A1A',
        },
      ].sort((a, b) => a.startSec - b.startSec),
    });
  };

  const addLyricsPhrase = () => {
    let track = studio.tracks.find((t) => t.type === 'lyrics');
    const tracks = [...studio.tracks];
    if (!track) {
      track = { id: createId('trk-lyrics'), name: 'Letras 1', type: 'lyrics', muted: false, locked: false };
      tracks.push(track);
    }
    const clip: StudioClip = {
      id: createId('lyric'),
      trackId: track.id,
      type: 'lyrics',
      name: 'Nueva frase',
      text: 'Nueva frase en directo',
      startSec: Number(playheadSec.toFixed(1)),
      durationSec: 4,
      offsetSec: 0,
      color: '#5E0B10',
    };
    onUpdateStudio({
      ...studio,
      tracks,
      clips: [...studio.clips, clip],
    });
    onSelectClip(clip.id);
  };

  const handleImportLrc = async (file: File) => {
    try {
      const text = await file.text();
      const lines = parseLrcContent(text);
      if (lines.length === 0) {
        window.alert('El archivo .LRC no contiene marcas de tiempo válidas [mm:ss.xx].');
        return;
      }
      let track = studio.tracks.find((t) => t.type === 'lyrics');
      const tracks = [...studio.tracks];
      if (!track) {
        track = { id: createId('trk-lyrics'), name: 'Letras 1', type: 'lyrics', muted: false, locked: false };
        tracks.push(track);
      }
      const lyricClips: StudioClip[] = lines.map((line, i) => {
        const nextTime = lines[i + 1]?.timeSec ?? line.timeSec + 4;
        return {
          id: createId('lyric'),
          trackId: track!.id,
          type: 'lyrics',
          name: line.text.slice(0, 28),
          text: line.text,
          startSec: line.timeSec,
          durationSec: Math.max(1.2, nextTime - line.timeSec),
          offsetSec: 0,
          color: '#5E0B10',
        };
      });
      const lastEnd = lyricClips.reduce((acc, c) => Math.max(acc, c.startSec + c.durationSec), studio.durationSec);
      onUpdateStudio({
        ...studio,
        tracks,
        durationSec: Math.max(studio.durationSec, Math.ceil(lastEnd + 5)),
        clips: [...studio.clips, ...lyricClips],
      });
    } catch {
      window.alert('No se pudo leer el archivo .LRC.');
    }
  };

  const updateSelectedClip = (patch: Partial<StudioClip>) => {
    if (!selectedClip) return;
    onUpdateStudio({
      ...studio,
      clips: studio.clips.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c)),
    });
  };

  const deleteSelectedClip = () => {
    if (!selectedClip) return;
    onUpdateStudio({
      ...studio,
      clips: studio.clips.filter((c) => c.id !== selectedClip.id),
    });
    onSelectClip(null);
  };

  const totalWidthPx = Math.max(840, Math.round(studio.durationSec * zoomPxPerSec));
  const currentTransitionMeta = SCENE_TRANSITIONS[activeTransitionIdx] ?? SCENE_TRANSITIONS[0]!;

  return (
    <div className="flex flex-1 flex-col overflow-hidden min-h-0">
      <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-12 min-h-0">
        {/* Left Resource Bin */}
        <section
          aria-label="Recursos de Estudio"
          className="cv-scroll flex flex-col gap-3 overflow-y-auto rounded-[4px] border border-white/12 bg-[#0D0D0F] p-3 lg:col-span-3"
        >
          <div className="space-y-1.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
              ESCENAS (ARRASTRAR)
            </h2>
            <div className="max-h-40 space-y-1 overflow-y-auto cv-scroll pr-1">
              {show.scenes.map((sc) => (
                <div
                  key={sc.id}
                  draggable
                  onDragStart={(ev) => {
                    ev.dataTransfer.setData('application/x-studio-scene', sc.id);
                  }}
                  onClick={() => addSceneClipToTimeline(sc.id)}
                  className="flex items-center justify-between gap-2 rounded-[3px] border border-white/10 bg-[#151517] px-2.5 py-1.5 text-xs text-[#F4F1EC] hover:border-[#FF2A1A]/70 hover:bg-[#1C1C1F] cursor-grab transition-colors"
                  title="Arrastra al timeline o haz clic para añadir"
                >
                  <span className="truncate font-semibold">{sc.name}</span>
                  <Plus className="h-3 w-3 shrink-0 text-[#FF2A1A]" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-white/12 pt-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
              TRANSICIÓN
            </h3>
            <div
              draggable
              onDragStart={(ev) => {
                ev.dataTransfer.setData('application/x-studio-transition', currentTransitionMeta.id);
              }}
              onDoubleClick={() => setActiveTransitionIdx((i) => (i + 1) % SCENE_TRANSITIONS.length)}
              className="rounded-[3px] border border-[#A80D12] bg-[#5E0B10]/45 px-2.5 py-2 text-xs text-[#F4F1EC] cursor-grab select-none"
              title="Arrastra entre escenas o haz doble clic para cambiar el estilo"
            >
              <div className="font-bold">{currentTransitionMeta.studioLabel}</div>
              <div className="text-[10px] ds-tabular text-[#A9A5A0]">
                Doble clic para cambiar ({activeTransitionIdx + 1}/{SCENE_TRANSITIONS.length})
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-white/12 pt-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
                AUDIO (FX REF)
              </h3>
              <button
                type="button"
                onClick={() => audioFileRef.current?.click()}
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase"
              >
                <Plus className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
                <span>Cargar</span>
              </button>
              <input
                ref={audioFileRef}
                type="file"
                accept="audio/*,.mp3,.wav"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) onUploadStudioAudio(f);
                  ev.target.value = '';
                }}
              />
            </div>
            {audioMedia.length === 0 ? (
              <p className="text-[11px] text-[#A9A5A0]">Carga un MP3/WAV para sincronizar.</p>
            ) : (
              <div className="space-y-1">
                {audioMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => addMediaClip(m)}
                    className="flex w-full items-center justify-between gap-2 rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-left text-[11px] text-[#50C878] hover:border-[#50C878]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Music className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{m.name}</span>
                    </span>
                    <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                      {formatTimecode(m.durationSec)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5 border-t border-white/12 pt-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
                VÍDEOS
              </h3>
              <button
                type="button"
                onClick={() => videoFileRef.current?.click()}
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase"
              >
                <Plus className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
                <span>Cargar</span>
              </button>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/*"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) onUploadStudioVideo(f);
                  ev.target.value = '';
                }}
              />
            </div>
            {videoMedia.length === 0 ? (
              <p className="text-[11px] text-[#A9A5A0]">Sin clips de vídeo cargados.</p>
            ) : (
              <div className="space-y-1">
                {videoMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => addMediaClip(m)}
                    className="flex w-full items-center justify-between gap-2 rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-left text-[11px] text-[#F4F1EC] hover:border-[#FF2A1A]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Video className="h-3 w-3 shrink-0 text-[#FF2A1A]" aria-hidden="true" />
                      <span className="truncate">{m.name}</span>
                    </span>
                    <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                      {formatTimecode(m.durationSec)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Center Studio Monitor */}
        <section
          aria-label="Monitor de Estudio"
          className="flex flex-col rounded-[4px] border border-white/12 bg-[#0D0D0F] p-3 lg:col-span-6"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#F4F1EC]">
                MONITOR ESTUDIO
              </h2>
              <span className="rounded-[2px] border border-white/12 bg-[#070707] px-2 py-0.5 ds-tabular text-[11px] text-[#A9A5A0]">
                {isPlaying ? 'REPRODUCIENDO' : 'PAUSADO'} · {playheadSec.toFixed(2)}s
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={demo2Loading}
                onClick={onLoadDemo2}
                className="rounded-[3px] border border-[#A80D12] bg-[#5E0B10]/70 px-2.5 py-1 text-[11px] font-bold uppercase text-[#F4F1EC] hover:bg-[#A80D12] disabled:opacity-40"
              >
                {demo2Loading ? 'Cargando...' : 'Cargar Demo2 (60)'}
              </button>
              <button
                type="button"
                onClick={onOpenStudioExport}
                className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase"
              >
                <Film className="h-3 w-3" aria-hidden="true" />
                <span>Exportar Estudio 1080p</span>
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center rounded-[3px] bg-[#070707] p-2">
            {activeScene ? (
              <div className="relative w-full max-w-[680px]">
                <WebGLCanvas
                  sceneA={activeScene}
                  aspectRatio={show.aspectRatio}
                  resolutionScale={resolutionScale}
                  bpm={show.lfoBpm}
                  audioReactivity={show.audioReactivity}
                  masterOpacity={show.masterOpacity}
                  blackout={show.blackout}
                  audioRef={audioRef}
                  handRef={handRef}
                  midiRef={midiRef}
                  mediaResolver={mediaResolver}
                  paused={!isPlaying}
                  fixedTimeSec={playheadSec}
                  onFps={onFps}
                  label="Monitor Estudio WebGL"
                />
                {activeLyricClip?.text && (
                  <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-[3px] border border-[#FF2A1A]/50 bg-[#070707]/85 px-3 py-1.5 text-center text-sm font-bold uppercase tracking-[0.04em] text-[#F4F1EC]">
                    {activeLyricClip.text}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-[3px] border border-dashed border-white/15 bg-[#070707] p-6 text-center text-xs text-[#A9A5A0]">
                <img src={assetUrl('icons/icon-master.svg')} alt="" className="h-11 w-11 opacity-75" aria-hidden="true" />
                <span>
                  Sin escena en el cabezal ({playheadSec.toFixed(1)}s) · Arrastra una escena a la pista o mueve el cabezal sobre una escena
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right Clip Inspector */}
        <section
          aria-label="Inspector de Clip y Referencia Audio"
          className="cv-scroll flex flex-col gap-3 overflow-y-auto rounded-[4px] border border-white/12 bg-[#0D0D0F] p-3 lg:col-span-3"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
                CLIP SELECCIONADO
              </h2>
              {selectedClip && (
                <button
                  type="button"
                  onClick={deleteSelectedClip}
                  aria-label="Eliminar clip seleccionado"
                  className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {!selectedClip ? (
              <p className="rounded-[3px] border border-dashed border-white/15 bg-[#070707] p-3 text-xs text-[#A9A5A0]">
                Selecciona un clip en la línea de tiempo para ver o editar sus detalles.
              </p>
            ) : (
              <div className="space-y-2.5 rounded-[4px] border border-white/12 bg-[#151517] p-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                    Nombre
                  </span>
                  <input
                    type="text"
                    value={selectedClip.name}
                    onChange={(ev) => updateSelectedClip({ name: ev.target.value })}
                    className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                      Inicio (s)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={Number(selectedClip.startSec.toFixed(2))}
                      onChange={(ev) =>
                        updateSelectedClip({ startSec: Math.max(0, Number(ev.target.value) || 0) })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 ds-tabular text-xs text-[#F4F1EC]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                      Duración (s)
                    </span>
                    <input
                      type="number"
                      min={0.2}
                      step={0.1}
                      value={Number(selectedClip.durationSec.toFixed(2))}
                      onChange={(ev) =>
                        updateSelectedClip({ durationSec: Math.max(0.2, Number(ev.target.value) || 1) })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 ds-tabular text-xs text-[#F4F1EC]"
                    />
                  </label>
                </div>

                {selectedClip.type === 'scene' && (
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                      Transición de entrada
                    </span>
                    <select
                      value={selectedClip.transitionIn ?? 'crossfade'}
                      onChange={(ev) =>
                        updateSelectedClip({ transitionIn: ev.target.value as TransitionType })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                    >
                      {SCENE_TRANSITIONS.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.studioLabel}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {selectedClip.type === 'lyrics' && (
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                      Texto de frase
                    </span>
                    <textarea
                      rows={2}
                      value={selectedClip.text ?? ''}
                      onChange={(ev) =>
                        updateSelectedClip({
                          text: ev.target.value,
                          name: ev.target.value.slice(0, 28) || 'Frase',
                        })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                    />
                  </label>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-white/12 pt-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
              REFERENCIA AUDIO → FX
            </h3>
            <select
              aria-label="Seleccionar pista de referencia audio para FX"
              value={studio.audioRefMediaId ?? ''}
              onChange={(ev) =>
                onUpdateStudio({
                  ...studio,
                  audioRefMediaId: ev.target.value || undefined,
                })
              }
              className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1.5 text-xs text-[#F4F1EC]"
            >
              <option value="">Fuente Live activa (Demo / Mic / Audio)</option>
              {audioMedia.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>

      {/* Bottom Multi-Track Timeline */}
      <section
        aria-label="Línea de Tiempo Multipista"
        className="flex h-[265px] shrink-0 flex-col border-t border-white/12 bg-[#070707]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#0D0D0F] px-3 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePlay}
              className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-bold uppercase"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isPlaying ? 'Pausa' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={onStop}
              aria-label="Detener reproducción"
              className="ds-btn-secondary rounded-[3px] p-1.5"
            >
              <Square className="h-3 w-3" aria-hidden="true" />
            </button>
            <span className="rounded-[3px] border border-[#A80D12] bg-[#070707] px-2 py-1 ds-tabular text-xs text-[#FF2A1A]">
              {formatTimecode(playheadSec)}
            </span>

            <button
              type="button"
              onClick={onSplitAtPlayhead}
              title="Cortar clip en el cabezal (tecla S)"
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase"
            >
              <Scissors className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
              <span>Cortar</span>
            </button>

            <button
              type="button"
              aria-pressed={snapEnabled}
              onClick={() => setSnapEnabled((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold uppercase ${
                snapEnabled
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              <Magnet className="h-3 w-3" aria-hidden="true" />
              <span>Imán</span>
            </button>

            <select
              aria-label="Añadir marcador de sección"
              value=""
              onChange={(ev) => {
                if (ev.target.value) addSection(ev.target.value as StudioSectionType);
              }}
              className="rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] font-semibold text-[#F4F1EC]"
            >
              <option value="">+ Sección</option>
              {STUDIO_SECTIONS.map((sec) => (
                <option key={sec.label} value={sec.label}>
                  {sec.label}
                </option>
              ))}
            </select>

            <span className="rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 ds-tabular text-[11px] text-[#A9A5A0]">
              {show.lfoBpm} BPM
            </span>

            <select
              aria-label="Curvas de automatización"
              value={activeCurve ?? ''}
              onChange={(ev) =>
                setActiveCurve((ev.target.value || null) as AutomationCurveKey | null)
              }
              className="rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] font-semibold text-[#F4F1EC]"
            >
              <option value="">Curvas</option>
              <option value="intensity">Curva: Intensity</option>
              <option value="speed">Curva: Speed</option>
              <option value="reactivity">Curva: Reactivity</option>
            </select>

            <button
              type="button"
              onClick={() => lrcFileRef.current?.click()}
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              <span>.LRC</span>
            </button>
            <input
              ref={lrcFileRef}
              type="file"
              accept=".lrc,text/plain"
              className="hidden"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) void handleImportLrc(f);
                ev.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={addLyricsPhrase}
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase"
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              <span>+ Frase</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['scene', 'video', 'audio', 'lyrics'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => addTrack(tp)}
                className="ds-btn-secondary rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase"
              >
                + {tp === 'scene' ? 'Esc' : tp === 'video' ? 'Vid' : tp === 'audio' ? 'Aud' : 'Letras'}
              </button>
            ))}

            <label className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase text-[#A9A5A0] pl-1">
              <span>Zoom</span>
              <input
                type="range"
                min={6}
                max={40}
                value={zoomPxPerSec}
                onChange={(ev) => setZoomPxPerSec(Number(ev.target.value))}
                className="cv-slider w-16"
              />
            </label>

            <button
              type="button"
              aria-pressed={showLanesPanel}
              onClick={() => setShowLanesPanel((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold uppercase ${
                showLanesPanel
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              <Activity className="h-3 w-3" aria-hidden="true" />
              <span>Carriles</span>
            </button>
          </div>
        </div>

        {/* Multi-Track Lanes */}
        <div className="cv-scroll flex flex-1 overflow-auto">
          <div className="sticky left-0 z-10 w-36 shrink-0 border-r border-white/12 bg-[#0D0D0F]">
            <div className="flex h-7 items-center border-b border-white/12 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
              Pistas ({studio.tracks.length})
            </div>
            {studio.tracks.map((trk, idx) => (
              <div
                key={trk.id}
                className={`flex h-12 items-center justify-between border-b border-white/10 px-2.5 text-xs text-[#F4F1EC] ${
                  idx % 2 === 0 ? 'bg-[#0D0D0F]' : 'bg-[#121214]'
                }`}
              >
                <span className="truncate font-bold">{trk.name}</span>
                {showLanesPanel && studio.tracks.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStudio({
                        ...studio,
                        tracks: studio.tracks.filter((t) => t.id !== trk.id),
                        clips: studio.clips.filter((c) => c.trackId !== trk.id),
                      })
                    }
                    aria-label={`Eliminar pista ${trk.name}`}
                    className="text-[#A9A5A0] hover:text-[#FF4D4D]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="relative flex-1" style={{ minWidth: `${totalWidthPx}px` }}>
            <div
              onClick={(ev) => {
                const rect = ev.currentTarget.getBoundingClientRect();
                const rawSec = (ev.clientX - rect.left) / zoomPxPerSec;
                const snapped = snapEnabled ? Math.round(rawSec * 2) / 2 : rawSec;
                onPlayheadChange(Math.max(0, Math.min(studio.durationSec, snapped)));
              }}
              className="relative h-7 cursor-pointer border-b border-white/12 bg-[#0D0D0F]"
            >
              {Array.from({ length: Math.ceil(studio.durationSec / 5) + 1 }, (_, i) => i * 5).map(
                (sec) => (
                  <div
                    key={sec}
                    style={{ left: `${sec * zoomPxPerSec}px` }}
                    className="absolute top-0 flex h-full items-center border-l border-white/10 pl-1 ds-tabular text-[10px] text-[#A9A5A0]"
                  >
                    {sec}s
                  </div>
                ),
              )}

              {studio.sections.map((sec) => (
                <span
                  key={sec.id}
                  style={{ left: `${sec.startSec * zoomPxPerSec}px`, borderColor: sec.color }}
                  className="absolute top-0.5 rounded-[2px] border-l-2 bg-[#151517] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#F4F1EC]"
                >
                  {sec.label}
                </span>
              ))}
            </div>

            {studio.tracks.map((trk, idx) => {
              const trackClips = studio.clips.filter((c) => c.trackId === trk.id);
              return (
                <div
                  key={trk.id}
                  onDragOver={(ev) => ev.preventDefault()}
                  onDrop={(ev) => {
                    ev.preventDefault();
                    const sceneId = ev.dataTransfer.getData('application/x-studio-scene');
                    if (sceneId && trk.type === 'scene') {
                      const rect = ev.currentTarget.getBoundingClientRect();
                      const rawSec = Math.max(0, (ev.clientX - rect.left) / zoomPxPerSec);
                      const snapped = snapEnabled ? Math.round(rawSec) : rawSec;
                      addSceneClipToTimeline(sceneId, snapped);
                    }
                  }}
                  className={`relative h-12 border-b border-white/10 ${
                    idx % 2 === 0 ? 'bg-[#070707]' : 'bg-[#0B0B0D]'
                  }`}
                >
                  {trackClips.map((clip) => {
                    const isSel = clip.id === selectedClipId;
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onClick={() => onSelectClip(clip.id)}
                        style={{
                          left: `${clip.startSec * zoomPxPerSec}px`,
                          width: `${Math.max(32, clip.durationSec * zoomPxPerSec)}px`,
                          backgroundColor: clip.color ?? '#A80D12',
                        }}
                        className={`absolute top-1.5 bottom-1.5 flex flex-col justify-center overflow-hidden rounded-[3px] border px-2 text-left transition-shadow ${
                          isSel
                            ? 'border-[#F4F1EC] shadow-[0_0_0_1px_#FF2A1A]'
                            : 'border-white/25 hover:border-[#FF2A1A]'
                        }`}
                      >
                        <span className="truncate text-[11px] font-bold text-white">{clip.name}</span>
                        <span className="ds-tabular text-[9px] text-white/80">
                          {clip.durationSec.toFixed(1)}s
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {activeCurve && (
              <div className="pointer-events-none absolute inset-x-0 top-7 bottom-0 bg-[#FF2A1A]/5">
                <span className="m-1 inline-block rounded-[2px] border border-[#FF2A1A]/60 bg-[#070707]/90 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#FF2A1A]">
                  Curva activa: {activeCurve}
                </span>
              </div>
            )}

            {/* Signal Red Playhead */}
            <div
              style={{ left: `${playheadSec * zoomPxPerSec}px` }}
              className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-[#FF2A1A] shadow-[0_0_8px_rgba(255,42,26,0.85)]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
