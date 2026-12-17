import { useRef } from 'react';
import {
  Clock,
  Film,
  Flag,
  History,
  Layers,
  Mic,
  Music,
  Pause,
  Play,
  Redo2,
  Repeat,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Volume2,
} from 'lucide-react';
import type {
  AudioMetrics,
  BlendMode,
  HandMetrics,
  Layer,
  MediaBlobRecord,
  PostFxId,
  ResolutionScale,
  Show,
  StudioState,
} from '../../types/visuals';
import type { HistoryEntry } from '../../types/layout';
import { EFFECTS_MAP } from '../../data/effectsCatalog';
import { formatTimecode } from '../../utils/formatters';
import { LayerStack } from '../LayerStack';
import { StudioWorkspace } from '../StudioWorkspace';

interface BottomDockPanelProps {
  activeTab: 'capas' | 'timeline' | 'audio' | 'colaFx' | 'historial';
  onTabChange: (tab: 'capas' | 'timeline' | 'audio' | 'colaFx' | 'historial') => void;
  // LayerStack props
  layers: Layer[];
  selectedLayer: Layer | null;
  selectedLayerId: string | null;
  selectedLayerIds: string[];
  hasClipboard: boolean;
  onSelectLayer: (id: string, additive?: boolean) => void;
  onEditLayer: (id: string) => void;
  onOpenFxLibrary: (id: string) => void;
  onOpenAddLayer: () => void;
  onDropMediaFile: (file: File) => void;
  onLoadLayerJson: (file: File) => void;
  onExportLayerJson: (layer: Layer) => void;
  onReorderLayers: (from: number, to: number) => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onRenameLayer: (id: string, name: string) => void;
  onToggleAudio: (id: string) => void;
  onAddFx: (layerId: string, fxType: PostFxId) => void;
  onRemoveFx: (layerId: string, fxId: string) => void;
  onToggleFxEnabled: (layerId: string, fxId: string) => void;
  onBlendModeChange: (layerId: string, blendMode: BlendMode) => void;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onCopySelected: () => void;
  onPasteLayer: () => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onDistributeSelected: (axis: 'x' | 'y') => void;
  // Audio & Mixer
  audioSource: AudioMetrics['source'];
  onToggleDemoBeat: () => void;
  onToggleMic: () => void;
  onUploadAudio: (file: File) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  onTapTempo: () => void;
  audioReactivity: number;
  onAudioReactivityChange: (v: number) => void;
  audioSmooth: number;
  onAudioSmoothChange: (v: number) => void;
  vuLevel: number;
  masterOpacity: number;
  onMasterOpacityChange: (v: number) => void;
  blackout: boolean;
  onToggleBlackout: () => void;
  globalTransitionSec: number;
  onGlobalTransitionSecChange: (sec: number) => void;
  // Timeline / Playback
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
  loopPlayback: boolean;
  onToggleLoop: () => void;
  playbackSpeed: number;
  onPlaybackSpeedChange: (speed: number) => void;
  onAddMarkerAtPlayhead: () => void;
  selectedClipId: string | null;
  onSelectClip: (clipId: string | null) => void;
  onSplitAtPlayhead: () => void;
  resolutionScale: ResolutionScale;
  audioRef: React.MutableRefObject<AudioMetrics>;
  handRef: React.MutableRefObject<HandMetrics>;
  midiRef: React.MutableRefObject<Record<number, number>>;
  mediaResolver: (layer: Layer) => TexImageSource | null;
  onFps: (fps: number) => void;
  // History
  history: HistoryEntry[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export function BottomDockPanel(props: BottomDockPanelProps) {
  const { activeTab, onTabChange } = props;
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[#0D0D0F] min-h-0">
      {/* Bottom Dock Tab Strip + Transport Controls */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#121215] px-2.5 py-1">
        <div role="tablist" aria-label="Paneles de zona inferior" className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'capas', label: `Pila de Capas (${props.layers.length})`, icon: Layers },
              { id: 'timeline', label: 'Timeline', icon: Film },
              { id: 'audio', label: 'Audio y Mezclador', icon: Sliders },
              {
                id: 'colaFx',
                label: `Cola FX (${props.selectedLayer?.fx.length ?? 0})`,
                icon: Sparkles,
              },
              { id: 'historial', label: `Historial (${props.history.length})`, icon: History },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${
                  active
                    ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                    : 'border-white/10 bg-[#151517] text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                <Icon className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Always-Accessible Mini Playback, Speed, Loop & Marker Transport */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] ds-tabular">
          <div className="inline-flex items-center rounded-[3px] border border-white/12 bg-[#070707]">
            <button
              type="button"
              onClick={props.onTogglePlay}
              aria-label={props.isPlaying ? 'Pausar' : 'Reproducir'}
              title={props.isPlaying ? 'Pausar timeline' : 'Reproducir timeline'}
              className="px-2 py-1 text-[#F4F1EC] hover:bg-[#1C1C1F]"
            >
              {props.isPlaying ? (
                <Pause className="h-3 w-3 text-[#FF2A1A]" />
              ) : (
                <Play className="h-3 w-3 text-[#50C878]" />
              )}
            </button>
            <button
              type="button"
              onClick={props.onStop}
              aria-label="Detener"
              title="Detener y volver a 00:00"
              className="border-l border-white/12 px-1.5 py-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-white"
            >
              <Square className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-pressed={props.loopPlayback}
              onClick={props.onToggleLoop}
              title="Bucle de reproducción"
              className={`border-l border-white/12 px-1.5 py-1 ${
                props.loopPlayback ? 'bg-[#5E0B10] text-[#FF2A1A]' : 'text-[#A9A5A0] hover:text-white'
              }`}
            >
              <Repeat className="h-3 w-3" />
            </button>
          </div>

          <span className="inline-flex items-center gap-1 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-0.5 text-[#F4F1EC]">
            <Clock className="h-3 w-3 text-[#FF2A1A]" />
            {formatTimecode(props.playheadSec)}
          </span>

          <select
            aria-label="Velocidad de reproducción"
            value={props.playbackSpeed}
            onChange={(ev) => props.onPlaybackSpeedChange(Number(ev.target.value))}
            className="rounded-[3px] border border-white/12 bg-[#151517] px-1.5 py-0.5 text-[10px] font-bold text-[#F4F1EC]"
          >
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((sp) => (
              <option key={sp} value={sp}>
                {sp}x
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={props.onAddMarkerAtPlayhead}
            title="Añadir marcador en el cabezal actual"
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold uppercase"
          >
            <Flag className="h-3 w-3 text-[#FF2A1A]" />
            <span className="hidden sm:inline">Marcador</span>
          </button>

          {/* Compact Audio VU + BPM */}
          <div className="hidden md:flex items-center gap-1 rounded-[3px] border border-white/12 bg-[#070707] px-1.5 py-0.5">
            <Volume2 className="h-3 w-3 text-[#50C878]" />
            {[0.2, 0.45, 0.7, 0.9].map((th, i) => (
              <span
                key={th}
                className={`h-2.5 w-1 rounded-[1px] ${
                  props.vuLevel >= th
                    ? i === 3
                      ? 'bg-[#FF2A1A]'
                      : i === 2
                        ? 'bg-[#FFB020]'
                        : 'bg-[#50C878]'
                    : 'bg-white/10'
                }`}
              />
            ))}
            <span className="ml-1 text-[#A9A5A0]">{props.bpm} BPM</span>
          </div>
        </div>
      </div>

      {/* Bottom Panel Content */}
      <div className="flex flex-1 flex-col overflow-hidden min-h-0">
        {activeTab === 'capas' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-2">
            <LayerStack
              layers={props.layers}
              selectedLayerId={props.selectedLayerId}
              selectedLayerIds={props.selectedLayerIds}
              hasClipboard={props.hasClipboard}
              onSelectLayer={props.onSelectLayer}
              onEditLayer={props.onEditLayer}
              onOpenFxLibrary={props.onOpenFxLibrary}
              onOpenAddLayer={props.onOpenAddLayer}
              onDropMediaFile={props.onDropMediaFile}
              onLoadLayerJson={props.onLoadLayerJson}
              onExportLayerJson={props.onExportLayerJson}
              onReorderLayers={props.onReorderLayers}
              onToggleVisible={props.onToggleVisible}
              onToggleLock={props.onToggleLock}
              onRenameLayer={props.onRenameLayer}
              onToggleAudio={props.onToggleAudio}
              onAddFx={props.onAddFx}
              onRemoveFx={props.onRemoveFx}
              onBlendModeChange={props.onBlendModeChange}
              onDuplicateLayer={props.onDuplicateLayer}
              onDeleteLayer={props.onDeleteLayer}
              onCopySelected={props.onCopySelected}
              onPasteLayer={props.onPasteLayer}
              onGroupSelected={props.onGroupSelected}
              onUngroupSelected={props.onUngroupSelected}
              onDistributeSelected={props.onDistributeSelected}
            />
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="flex flex-1 flex-col overflow-hidden min-h-0">
            <StudioWorkspace
              show={props.show}
              studio={props.studio}
              onUpdateStudio={props.onUpdateStudio}
              mediaBlobs={props.mediaBlobs}
              onUploadStudioAudio={props.onUploadStudioAudio}
              onUploadStudioVideo={props.onUploadStudioVideo}
              onLoadDemo2={props.onLoadDemo2}
              demo2Loading={props.demo2Loading}
              onOpenStudioExport={props.onOpenStudioExport}
              playheadSec={props.playheadSec}
              onPlayheadChange={props.onPlayheadChange}
              isPlaying={props.isPlaying}
              onTogglePlay={props.onTogglePlay}
              onStop={props.onStop}
              selectedClipId={props.selectedClipId}
              onSelectClip={props.onSelectClip}
              onSplitAtPlayhead={props.onSplitAtPlayhead}
              resolutionScale={props.resolutionScale}
              audioRef={props.audioRef}
              handRef={props.handRef}
              midiRef={props.midiRef}
              mediaResolver={props.mediaResolver}
              onFps={props.onFps}
            />
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-3">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {/* Fuentes de Audio */}
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
                  PISTA DE AUDIO Y FUENTES
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={props.audioSource === 'demo'}
                    onClick={props.onToggleDemoBeat}
                    className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 text-xs font-bold ${
                      props.audioSource === 'demo'
                        ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                        : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
                    }`}
                  >
                    <Play className="h-3 w-3 text-[#FF2A1A]" /> Demo Beat
                  </button>
                  <button
                    type="button"
                    aria-pressed={props.audioSource === 'mic'}
                    onClick={props.onToggleMic}
                    className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 text-xs font-bold ${
                      props.audioSource === 'mic'
                        ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                        : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
                    }`}
                  >
                    <Mic className="h-3 w-3" /> Micrófono
                  </button>
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 text-xs font-bold ${
                      props.audioSource === 'file'
                        ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                        : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
                    }`}
                  >
                    <Music className="h-3 w-3" /> Archivo MP3/WAV
                  </button>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav"
                    className="hidden"
                    onChange={(ev) => {
                      const f = ev.target.files?.[0];
                      if (f) props.onUploadAudio(f);
                      ev.target.value = '';
                    }}
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[10px] font-bold uppercase text-[#A9A5A0]">BPM</span>
                  <input
                    type="number"
                    min={40}
                    max={240}
                    value={props.bpm}
                    onChange={(ev) =>
                      props.onBpmChange(Math.max(40, Math.min(240, Number(ev.target.value) || 124)))
                    }
                    className="w-16 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-center ds-tabular text-xs text-[#F4F1EC]"
                  />
                  <button
                    type="button"
                    onClick={props.onTapTempo}
                    className="ds-btn-secondary rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase"
                  >
                    TAP TEMPO
                  </button>
                </div>
              </div>

              {/* Reactividad y Suavizado */}
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
                  ANÁLISIS REACTIVO
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A9A5A0]">Reactividad</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {Math.round(props.audioReactivity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={props.audioReactivity}
                    onChange={(ev) => props.onAudioReactivityChange(Number(ev.target.value))}
                    className="cv-slider w-full"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A9A5A0]">Suavizado (Smooth)</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {Math.round(props.audioSmooth * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.95}
                    step={0.01}
                    value={props.audioSmooth}
                    onChange={(ev) => props.onAudioSmoothChange(Number(ev.target.value))}
                    className="cv-slider w-full"
                  />
                </label>
              </div>

              {/* Mezclador Master y Crossfade */}
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
                    MEZCLADOR MASTER
                  </span>
                  <button
                    type="button"
                    aria-pressed={props.blackout}
                    onClick={props.onToggleBlackout}
                    className={`rounded-[3px] border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      props.blackout
                        ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                        : 'border-white/15 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
                    }`}
                  >
                    BLACKOUT (B)
                  </button>
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A9A5A0]">Opacidad Master</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {Math.round(props.masterOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={props.masterOpacity}
                    onChange={(ev) => props.onMasterOpacityChange(Number(ev.target.value))}
                    className="cv-slider w-full"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A9A5A0]">Crossfade Global</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {props.globalTransitionSec.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.1}
                    value={props.globalTransitionSec}
                    onChange={(ev) => props.onGlobalTransitionSecChange(Number(ev.target.value))}
                    className="cv-slider w-full"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'colaFx' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-3">
            {!props.selectedLayer ? (
              <div className="text-xs text-[#A9A5A0]">
                Selecciona una capa para ver y gestionar su cola de efectos activos.
              </div>
            ) : props.selectedLayer.fx.length === 0 ? (
              <div className="flex items-center justify-between rounded-[4px] border border-white/12 bg-[#151517] p-3 text-xs text-[#A9A5A0]">
                <span>La capa «{props.selectedLayer.name}» no tiene efectos aplicados.</span>
                <button
                  type="button"
                  onClick={() => props.onOpenFxLibrary(props.selectedLayer!.id)}
                  className="ds-btn-primary rounded-[3px] px-2.5 py-1 text-[10px] font-bold uppercase"
                >
                  Abrir Biblioteca FX
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {props.selectedLayer.fx.map((fx, idx) => {
                  const meta = EFFECTS_MAP[fx.type];
                  return (
                    <div
                      key={fx.id}
                      className="flex items-center gap-2 rounded-[4px] border border-white/12 bg-[#151517] px-2.5 py-1.5 text-xs"
                    >
                      <span className="ds-tabular text-[10px] text-[#FF2A1A]">#{idx + 1}</span>
                      <span className="font-bold text-[#F4F1EC]">{meta?.label ?? fx.type}</span>
                      <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                        {Math.round(fx.amount * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => props.onToggleFxEnabled(props.selectedLayer!.id, fx.id)}
                        className={`rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          fx.enabled ? 'bg-[#50C878]/20 text-[#50C878]' : 'bg-white/10 text-[#A9A5A0]'
                        }`}
                      >
                        {fx.enabled ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onRemoveFx(props.selectedLayer!.id, fx.id)}
                        aria-label={`Quitar ${meta?.label ?? fx.type}`}
                        className="text-[#A9A5A0] hover:text-[#FF4D4D]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'historial' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
                HISTORIAL DE CAMBIOS RECIENTES
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!props.canUndo}
                  onClick={props.onUndo}
                  className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase disabled:opacity-30"
                >
                  <Undo2 className="h-3 w-3" /> Deshacer
                </button>
                <button
                  type="button"
                  disabled={!props.canRedo}
                  onClick={props.onRedo}
                  className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase disabled:opacity-30"
                >
                  <Redo2 className="h-3 w-3" /> Rehacer
                </button>
              </div>
            </div>
            {props.history.length === 0 ? (
              <p className="text-xs text-[#A9A5A0]">
                Los cambios en escenas, capas, efectos y espacios de trabajo aparecerán aquí.
              </p>
            ) : (
              <ul className="space-y-1">
                {props.history.slice(0, 30).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between rounded-[3px] border border-white/10 bg-[#151517] px-2.5 py-1 text-[11px]"
                  >
                    <span className="font-semibold text-[#F4F1EC]">{entry.label}</span>
                    <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                      {new Date(entry.timestamp).toLocaleTimeString('es-ES')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
