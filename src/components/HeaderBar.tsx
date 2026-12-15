import { useRef } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Film,
  Hand,
  ListMusic,
  Mic,
  Monitor,
  Music,
  Play,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Undo2,
  Upload,
} from 'lucide-react';
import type {
  AudioMetrics,
  GestureConfig,
  HandMetrics,
  ResolutionScale,
  WorkspaceMode,
} from '../types/visuals';
import { assetUrl } from '../utils/assetUrl';

interface HeaderBarProps {
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  saveStatus: 'saved' | 'saving';
  activeSongTitle: string;
  onPrevSong: () => void;
  onNextSong: () => void;
  onOpenSetlist: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  fps: number;
  resolutionScale: ResolutionScale;
  onResolutionChange: (scale: ResolutionScale) => void;
  midiCount: number;
  onOpenStage: () => void;
  onOpenExport: () => void;
  onExportShowJson: () => void;
  onImportShowJson: (file: File) => void;
  onRestoreDefaultShow: () => void;
  audioSource: AudioMetrics['source'];
  onToggleDemoBeat: () => void;
  onToggleMic: () => void;
  onUploadAudio: (file: File) => void;
  webcamActive: boolean;
  onToggleWebcam: () => void;
  gestureConfig: GestureConfig;
  handMetrics: HandMetrics;
  onToggleGestures: () => void;
  gesturesPopoverOpen: boolean;
  onToggleGesturesPopover: () => void;
  screenActive: boolean;
  onToggleScreen: () => void;
  audienceCount: number;
  onOpenAudienceModal: () => void;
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
}

export function HeaderBar({
  mode,
  onModeChange,
  saveStatus,
  activeSongTitle,
  onPrevSong,
  onNextSong,
  onOpenSetlist,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  fps,
  resolutionScale,
  onResolutionChange,
  midiCount,
  onOpenStage,
  onOpenExport,
  onExportShowJson,
  onImportShowJson,
  onRestoreDefaultShow,
  audioSource,
  onToggleDemoBeat,
  onToggleMic,
  onUploadAudio,
  webcamActive,
  onToggleWebcam,
  gestureConfig,
  onToggleGestures,
  gesturesPopoverOpen,
  onToggleGesturesPopover,
  screenActive,
  onToggleScreen,
  audienceCount,
  onOpenAudienceModal,
  bpm,
  onBpmChange,
  onTapTempo,
  audioReactivity,
  onAudioReactivityChange,
  audioSmooth,
  onAudioSmoothChange,
  vuLevel,
  masterOpacity,
  onMasterOpacityChange,
  blackout,
  onToggleBlackout,
}: HeaderBarProps) {
  const showImportRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="shrink-0 border-b border-white/12 bg-[#0D0D0F]">
      {/* Row 1: Editorial Signal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Brand Avatar: Hexágono R */}
          <div className="flex items-center gap-2 pr-2 border-r border-white/12">
            <img
              src={assetUrl('icons/icon-master.svg')}
              alt="CamaVisual Studio"
              className="h-7 w-7 rounded-[3px] border border-[#FF2A1A]/40"
            />
            <div className="leading-none">
              <h1 className="text-[15px] font-extrabold uppercase tracking-[-0.02em] text-[#F4F1EC]">
                CamaVisual Studio
              </h1>
              <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#A9A5A0]">
                RED TRANSMISSION
              </span>
            </div>
          </div>

          <span
            role="status"
            aria-live="polite"
            title="Cambios guardados automáticamente en caché del navegador"
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${
              saveStatus === 'saving'
                ? 'border-[#FFB020]/50 bg-[#FFB020]/10 text-[#FFB020]'
                : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
            }`}
          >
            <CheckCircle2
              className={`h-3 w-3 ${saveStatus === 'saving' ? 'text-[#FFB020]' : 'text-[#50C878]'}`}
              aria-hidden="true"
            />
            {saveStatus === 'saving' ? 'Guardando...' : 'Guardado'}
          </span>

          {/* Mode Switch with Red Signal Indicator */}
          <div
            role="tablist"
            aria-label="Modo de trabajo"
            className="inline-flex items-center rounded-[4px] border border-white/12 bg-[#070707] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'live'}
              onClick={() => onModeChange('live')}
              className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                mode === 'live'
                  ? 'bg-[#A80D12] text-white border border-[#FF2A1A]'
                  : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
              }`}
            >
              {mode === 'live' && (
                <span className="ds-signal-dot h-1.5 w-1.5 rounded-full bg-[#FF2A1A]" aria-hidden="true" />
              )}
              LIVE
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'studio'}
              onClick={() => onModeChange('studio')}
              className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                mode === 'studio'
                  ? 'bg-[#A80D12] text-white border border-[#FF2A1A]'
                  : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              ESTUDIO
            </button>
          </div>

          {/* Setlist Switcher */}
          <div className="inline-flex items-center rounded-[4px] border border-white/12 bg-[#151517]">
            <button
              type="button"
              onClick={onPrevSong}
              aria-label="Canción anterior en Setlist (Alt + Izquierda)"
              title="Canción anterior (Alt + ←)"
              className="px-2 py-1.5 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] rounded-l-[3px] transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSetlist}
              className="inline-flex max-w-[165px] sm:max-w-[210px] items-center gap-1.5 border-x border-white/12 px-2.5 py-1 text-xs font-semibold text-[#F4F1EC] hover:bg-[#1C1C1F] hover:text-white transition-colors"
              title="Abrir Gestor de Canciones & Setlist"
            >
              <ListMusic className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" aria-hidden="true" />
              <span className="truncate">{activeSongTitle}</span>
            </button>
            <button
              type="button"
              onClick={onNextSong}
              aria-label="Canción siguiente en Setlist (Alt + Derecha)"
              title="Canción siguiente (Alt + →)"
              className="px-2 py-1.5 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] rounded-r-[3px] transition-colors"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Undo / Redo */}
          <div className="inline-flex items-center rounded-[4px] border border-white/12 bg-[#151517]">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Deshacer (Ctrl+Z)"
              title="Deshacer (Ctrl+Z)"
              className="px-2 py-1.5 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] disabled:opacity-30 rounded-l-[3px] transition-colors"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Rehacer (Ctrl+Shift+Z)"
              title="Rehacer (Ctrl+Shift+Z)"
              className="border-l border-white/12 px-2 py-1.5 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] disabled:opacity-30 rounded-r-[3px] transition-colors"
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Actions: Telemetry + Stage Output + Export + JSON */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-1 rounded-[4px] border border-white/12 bg-[#070707] px-2 py-1 text-[11px] ds-tabular">
            <span className="text-[#50C878] font-semibold">{fps} FPS</span>
            <span className="text-white/20" aria-hidden="true">|</span>
            {([0.5, 0.75, 1] as ResolutionScale[]).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => onResolutionChange(sc)}
                aria-pressed={resolutionScale === sc}
                className={`rounded-[2px] px-1.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  resolutionScale === sc
                    ? 'bg-[#5E0B10] text-[#F4F1EC] border border-[#FF2A1A]/60'
                    : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                {Math.round(sc * 100)}%
              </button>
            ))}
          </div>

          <span
            className="inline-flex items-center rounded-[4px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] ds-tabular text-[#A9A5A0]"
            title="Dispositivos Web MIDI conectados"
          >
            MIDI: <strong className="ml-1 text-[#F4F1EC]">{midiCount}</strong>
          </span>

          <button
            type="button"
            onClick={onOpenStage}
            className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Stage Output</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="ds-btn-secondary inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em]"
          >
            <Film className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
            <span>Exportar 1080p</span>
          </button>

          <button
            type="button"
            onClick={onExportShowJson}
            aria-label="Exportar Show JSON"
            title="Exportar Show JSON"
            className="ds-btn-secondary rounded-[4px] p-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => showImportRef.current?.click()}
            aria-label="Importar Show JSON"
            title="Importar Show JSON"
            className="ds-btn-secondary rounded-[4px] p-1.5"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <input
            ref={showImportRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              if (file) onImportShowJson(file);
              ev.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={onRestoreDefaultShow}
            aria-label="Restaurar show por defecto"
            title="Restaurar show por defecto"
            className="ds-btn-secondary rounded-[4px] p-1.5 hover:border-[#FF4D4D] hover:text-[#FF4D4D]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Row 2: Signal Sources & Frequency / Master Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#070707] px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="pr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A9A5A0]">
            FUENTES
          </span>

          <button
            type="button"
            aria-pressed={audioSource === 'demo'}
            onClick={onToggleDemoBeat}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
              audioSource === 'demo'
                ? 'border-[#50C878] bg-[#50C878]/15 text-[#F4F1EC]'
                : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
            }`}
          >
            <Play className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
            <span>Demo Beat</span>
          </button>

          <button
            type="button"
            aria-pressed={audioSource === 'mic'}
            onClick={onToggleMic}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
              audioSource === 'mic'
                ? 'border-[#50C878] bg-[#50C878]/15 text-[#F4F1EC]'
                : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
            }`}
          >
            <Mic className="h-3 w-3" aria-hidden="true" />
            <span>Mic</span>
          </button>

          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
              audioSource === 'file'
                ? 'border-[#50C878] bg-[#50C878]/15 text-[#F4F1EC]'
                : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
            }`}
          >
            <Music className="h-3 w-3" aria-hidden="true" />
            <span>Audio</span>
          </button>
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.wav"
            className="hidden"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              if (file) onUploadAudio(file);
              ev.target.value = '';
            }}
          />

          <span className="hidden sm:inline-block h-4 w-px bg-white/12" aria-hidden="true" />

          <button
            type="button"
            aria-pressed={webcamActive}
            onClick={onToggleWebcam}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
              webcamActive
                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
            }`}
          >
            <Camera className="h-3 w-3" aria-hidden="true" />
            <span>Cam</span>
          </button>

          <div className="inline-flex items-center">
            <button
              type="button"
              aria-pressed={gestureConfig.enabled}
              onClick={onToggleGestures}
              className={`inline-flex items-center gap-1.5 rounded-l-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
                gestureConfig.enabled
                  ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                  : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
              }`}
            >
              <Hand className="h-3 w-3" aria-hidden="true" />
              <span>Gestos</span>
            </button>
            <button
              type="button"
              aria-expanded={gesturesPopoverOpen}
              aria-label="Configurar Control por Gestos"
              onClick={onToggleGesturesPopover}
              className="rounded-r-[3px] border border-l-0 border-white/12 bg-transparent px-1.5 py-1.5 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] transition-colors"
            >
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            aria-pressed={screenActive}
            onClick={onToggleScreen}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
              screenActive
                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
            }`}
          >
            <Monitor className="h-3 w-3" aria-hidden="true" />
            <span>Pantalla</span>
          </button>

          <button
            type="button"
            onClick={onOpenAudienceModal}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
              audienceCount > 0
                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                : 'border-white/12 bg-transparent text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
            }`}
          >
            <Smartphone className="h-3 w-3" aria-hidden="true" />
            <span>Público{audienceCount > 0 ? ` (${audienceCount})` : ''}</span>
          </button>
        </div>

        {/* BPM + Reactivity + Smooth + Signal VU + Master + Blackout */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5">
            <label
              htmlFor="cv-bpm-input"
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A9A5A0]"
            >
              BPM
            </label>
            <input
              id="cv-bpm-input"
              type="number"
              min={40}
              max={240}
              value={bpm}
              onChange={(ev) => onBpmChange(Math.max(40, Math.min(240, Number(ev.target.value) || 124)))}
              className="w-14 rounded-[3px] border border-white/12 bg-[#151517] px-1.5 py-0.5 text-center ds-tabular text-xs text-[#F4F1EC]"
            />
            <button
              type="button"
              onClick={onTapTempo}
              className="ds-btn-secondary rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em]"
            >
              TAP
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A9A5A0]">
            <span>React</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={audioReactivity}
              onChange={(ev) => onAudioReactivityChange(Number(ev.target.value))}
              className="cv-slider w-16 sm:w-20"
              aria-label="Reactividad de audio"
            />
            <span className="w-8 ds-tabular text-[#F4F1EC]">{Math.round(audioReactivity * 100)}%</span>
          </label>

          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A9A5A0]">
            <span>Smooth</span>
            <input
              type="range"
              min={0}
              max={0.95}
              step={0.01}
              value={audioSmooth}
              onChange={(ev) => onAudioSmoothChange(Number(ev.target.value))}
              className="cv-slider w-16 sm:w-20"
              aria-label="Suavizado de audio"
            />
          </label>

          {/* 4-bar Signal VU Meter */}
          <div
            className="flex items-end gap-0.5 rounded-[3px] border border-white/12 bg-[#0D0D0F] px-1.5 py-1"
            aria-label={`Nivel de audio ${Math.round(vuLevel * 100)}%`}
          >
            {[0.2, 0.45, 0.7, 0.9].map((threshold, idx) => (
              <span
                key={threshold}
                className={`h-3 w-1 rounded-[1px] transition-colors ${
                  vuLevel >= threshold
                    ? idx === 3
                      ? 'bg-[#FF2A1A]'
                      : idx === 2
                        ? 'bg-[#FFB020]'
                        : 'bg-[#50C878]'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A9A5A0]">
            <span>Master</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={masterOpacity}
              onChange={(ev) => onMasterOpacityChange(Number(ev.target.value))}
              className="cv-slider w-16 sm:w-20"
              aria-label="Opacidad Master"
            />
            <span className="w-8 ds-tabular text-[#F4F1EC]">{Math.round(masterOpacity * 100)}%</span>
          </label>

          <button
            type="button"
            aria-pressed={blackout}
            onClick={onToggleBlackout}
            title="Blackout (tecla B)"
            className={`rounded-[3px] border px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] transition-colors ${
              blackout
                ? 'border-[#FF2A1A] bg-[#A80D12] text-white shadow-[0_0_16px_rgba(255,42,26,0.45)]'
                : 'border-white/15 bg-[#151517] text-[#F4F1EC] hover:border-[#FF2A1A] hover:bg-[#5E0B10]'
            }`}
          >
            BLACKOUT
          </button>
        </div>
      </div>
    </header>
  );
}
