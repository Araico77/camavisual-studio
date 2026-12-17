import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Columns2,
  Crosshair,
  Frame,
  Grid3x3,
  Magnet,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  Ruler,
  Scan,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AspectRatio,
  AudioMetrics,
  HandMetrics,
  Layer,
  LayerTransform,
  ResolutionScale,
  Scene,
  TransitionType,
} from '../../types/visuals';
import type { DockPanelId, UserPreferences, ViewerMode } from '../../types/layout';
import type { GlobalAudioReactivityConfig } from '../../types/audioReactivity';
import { ASPECT_RATIOS } from '../../data/catalogs';
import { WebGLCanvas } from '../WebGLCanvas';
import { TransformOverlay } from '../TransformOverlay';

interface CentralViewerProps {
  editingScene: Scene;
  liveScene: Scene;
  prevLiveScene: Scene | null;
  transitionProgress: number;
  transitionType: TransitionType;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ar: AspectRatio) => void;
  resolutionScale: ResolutionScale;
  onResolutionScaleChange: (scale: ResolutionScale) => void;
  bpm: number;
  audioReactivity: number;
  masterOpacity: number;
  blackout: boolean;
  autoLive: boolean;
  onToggleAutoLive: () => void;
  onSendToLive: () => void;
  viewerMode: ViewerMode;
  onViewerModeChange: (mode: ViewerMode) => void;
  prefs: UserPreferences;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  selectedLayerId: string | null;
  spacePanning: boolean;
  onUpdateLayerTransform: (layerId: string, nextTransform: LayerTransform) => void;
  onResetSelectedTransform: () => void;
  stageMonitorRootRef: React.RefObject<HTMLDivElement | null>;
  stageFullscreen: boolean;
  onToggleStageFullscreen: () => void;
  onPopOutPanel: (panelId: DockPanelId) => void;
  onPointerCoords: (coords: { x: number; y: number } | null) => void;
  onContextMenuRequest: (ev: React.MouseEvent, targetLayerId: string | null) => void;
  audioRef: React.MutableRefObject<AudioMetrics>;
  globalAudioConfig?: GlobalAudioReactivityConfig;
  handRef: React.MutableRefObject<HandMetrics>;
  midiRef: React.MutableRefObject<Record<number, number>>;
  mediaResolver: (layer: Layer) => TexImageSource | null;
  onEnsureVideosPlaying: () => void;
  onShaderError: (layerId: string, err: string | null) => void;
  onFps: (fps: number) => void;
}

export function CentralViewer({
  editingScene,
  liveScene,
  prevLiveScene,
  transitionProgress,
  transitionType,
  aspectRatio,
  onAspectRatioChange,
  resolutionScale,
  onResolutionScaleChange,
  bpm,
  audioReactivity,
  masterOpacity,
  blackout,
  autoLive,
  onToggleAutoLive,
  onSendToLive,
  viewerMode,
  onViewerModeChange,
  prefs,
  onUpdatePrefs,
  selectedLayerId,
  spacePanning,
  onUpdateLayerTransform,
  onResetSelectedTransform,
  stageMonitorRootRef,
  stageFullscreen,
  onToggleStageFullscreen,
  onPopOutPanel,
  onPointerCoords,
  onContextMenuRequest,
  audioRef,
  globalAudioConfig,
  handRef,
  midiRef,
  mediaResolver,
  onEnsureVideosPlaying,
  onShaderError,
  onFps,
}: CentralViewerProps) {
  const [splitPercent, setSplitPercent] = useState(50);

  const zoomFactor = prefs.viewerZoom > 0 ? prefs.viewerZoom : 1;
  const zoomLabel = prefs.viewerZoom === 0 ? 'Ajustar' : `${Math.round(prefs.viewerZoom * 100)}%`;

  const stepZoom = (delta: number) => {
    const base = prefs.viewerZoom === 0 ? 1 : prefs.viewerZoom;
    const next = Math.max(0.5, Math.min(2, Number((base + delta).toFixed(2))));
    onUpdatePrefs({ viewerZoom: next });
  };

  const handleMouseMoveViewport = (ev: React.MouseEvent<HTMLDivElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.round(((ev.clientX - rect.left) / rect.width) * 1920);
    const y = Math.round(((ev.clientY - rect.top) / rect.height) * 1080);
    onPointerCoords({ x: Math.max(0, Math.min(1920, x)), y: Math.max(0, Math.min(1080, y)) });
  };

  const renderOverlays = () => (
    <>
      {prefs.showSafeAreas && (
        <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
          <div className="absolute inset-[5%] border border-dashed border-[#50C878]/55">
            <span className="absolute left-1 top-0.5 text-[9px] font-bold uppercase text-[#50C878]/80">
              ACTION SAFE 90%
            </span>
          </div>
          <div className="absolute inset-[10%] border border-dashed border-[#FFB020]/65">
            <span className="absolute left-1 top-0.5 text-[9px] font-bold uppercase text-[#FFB020]/85">
              TITLE SAFE 80%
            </span>
          </div>
        </div>
      )}
      {prefs.showGuides && (
        <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#FF2A1A]/55" />
          <div className="absolute top-1/2 left-0 right-0 h-px bg-[#FF2A1A]/55" />
          <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/15" />
          <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/15" />
          <div className="absolute top-1/3 left-0 right-0 h-px bg-white/15" />
          <div className="absolute top-2/3 left-0 right-0 h-px bg-white/15" />
        </div>
      )}
      {prefs.showRuler && (
        <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
          <div className="absolute left-0 right-0 top-0 flex h-3.5 items-end justify-between border-b border-white/20 bg-black/65 px-2 text-[8px] ds-tabular text-[#A9A5A0]">
            <span>0</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
          <div className="absolute left-0 top-3.5 bottom-0 flex w-4 flex-col items-center justify-between border-r border-white/20 bg-black/65 py-1 text-[8px] ds-tabular text-[#A9A5A0]">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      )}
    </>
  );

  const showPreviewPane = viewerMode === 'dual' || viewerMode === 'preview' || viewerMode === 'split';
  const showStagePane = viewerMode === 'dual' || viewerMode === 'stage' || viewerMode === 'split';

  return (
    <section
      aria-label="Visor principal y Stage"
      onContextMenu={(ev) => onContextMenuRequest(ev, selectedLayerId)}
      className="relative flex flex-1 flex-col overflow-hidden bg-[#070707] min-h-0"
    >
      {/* Floating / Integrated Broadcast Viewport Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-white/12 bg-[#0D0D0F] px-2.5 py-1.5">
        {/* Left: Viewer Mode Switch + Aspect Ratio + Resolution */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Modo de visualización"
            className="inline-flex items-center rounded-[3px] border border-white/12 bg-[#070707] p-0.5"
          >
            {(
              [
                { id: 'dual', label: 'Dual' },
                { id: 'preview', label: 'Preview' },
                { id: 'stage', label: 'Stage' },
                { id: 'split', label: 'Split' },
              ] as { id: ViewerMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={viewerMode === m.id}
                onClick={() => onViewerModeChange(m.id)}
                className={`rounded-[2px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${
                  viewerMode === m.id
                    ? 'bg-[#A80D12] text-white'
                    : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Relación de aspecto"
            value={aspectRatio}
            onChange={(ev) => onAspectRatioChange(ev.target.value as AspectRatio)}
            className="rounded-[3px] border border-white/12 bg-[#151517] px-1.5 py-0.5 text-[10px] font-bold ds-tabular text-[#F4F1EC]"
          >
            {ASPECT_RATIOS.map((ar) => (
              <option key={ar.id} value={ar.id}>
                {ar.label}
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center rounded-[3px] border border-white/12 bg-[#070707] p-0.5 text-[10px] ds-tabular"
            title="Escala de resolución de renderizado WebGL"
          >
            {([0.5, 0.75, 1] as ResolutionScale[]).map((sc) => (
              <button
                key={sc}
                type="button"
                aria-pressed={resolutionScale === sc}
                onClick={() => onResolutionScaleChange(sc)}
                className={`rounded-[2px] px-1.5 py-0.5 font-semibold ${
                  resolutionScale === sc
                    ? 'bg-[#5E0B10] text-white'
                    : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                {Math.round(sc * 100)}%
              </button>
            ))}
          </div>
        </div>

        {/* Center: Broadcast Tools (Zoom, Fit, Safe Areas, Grid, Guides, Ruler, Snap) */}
        <div className="flex flex-wrap items-center gap-1">
          <div className="inline-flex items-center rounded-[3px] border border-white/12 bg-[#151517]">
            <button
              type="button"
              onClick={() => stepZoom(-0.25)}
              aria-label="Reducir zoom"
              title="Alejar visor"
              className="px-1.5 py-0.5 text-[#A9A5A0] hover:text-white"
            >
              <ZoomOut className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onUpdatePrefs({ viewerZoom: 0 })}
              title="Ajustar a pantalla"
              className="border-x border-white/12 px-1.5 py-0.5 text-[10px] font-bold ds-tabular text-[#F4F1EC] hover:bg-[#1C1C1F]"
            >
              {zoomLabel}
            </button>
            <button
              type="button"
              onClick={() => stepZoom(0.25)}
              aria-label="Aumentar zoom"
              title="Acercar visor"
              className="px-1.5 py-0.5 text-[#A9A5A0] hover:text-white"
            >
              <ZoomIn className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ viewerZoom: 0 })}
            title="Ajustar a pantalla"
            className="rounded-[3px] border border-white/12 bg-[#151517] p-1 text-[#A9A5A0] hover:text-[#F4F1EC]"
          >
            <Scan className="h-3 w-3" />
          </button>

          <button
            type="button"
            aria-pressed={prefs.showSafeAreas}
            onClick={() => onUpdatePrefs({ showSafeAreas: !prefs.showSafeAreas })}
            title="Áreas seguras (Action Safe 90% / Title Safe 80%)"
            className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              prefs.showSafeAreas
                ? 'border-[#FFB020] bg-[#FFB020]/15 text-[#FFB020]'
                : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:text-[#F4F1EC]'
            }`}
          >
            <Frame className="h-3 w-3" />
            <span className="hidden 2xl:inline">Safe</span>
          </button>

          <button
            type="button"
            aria-pressed={prefs.showGrid}
            onClick={() => onUpdatePrefs({ showGrid: !prefs.showGrid })}
            title="Cuadrícula de transformación"
            className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              prefs.showGrid
                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:text-[#F4F1EC]'
            }`}
          >
            <Grid3x3 className="h-3 w-3" />
            <span className="hidden 2xl:inline">Rejilla</span>
          </button>

          <button
            type="button"
            aria-pressed={prefs.showGuides}
            onClick={() => onUpdatePrefs({ showGuides: !prefs.showGuides })}
            title="Guías de centro y regla de tercios"
            className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              prefs.showGuides
                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:text-[#F4F1EC]'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            <span className="hidden 2xl:inline">Guías</span>
          </button>

          <button
            type="button"
            aria-pressed={prefs.showRuler}
            onClick={() => onUpdatePrefs({ showRuler: !prefs.showRuler })}
            title="Reglas porcentuales del visor"
            className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              prefs.showRuler
                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:text-[#F4F1EC]'
            }`}
          >
            <Ruler className="h-3 w-3" />
            <span className="hidden 2xl:inline">Regla</span>
          </button>

          <button
            type="button"
            aria-pressed={prefs.snapEnabled}
            onClick={() => onUpdatePrefs({ snapEnabled: !prefs.snapEnabled })}
            title="Snapping magnético al centro y capas"
            className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              prefs.snapEnabled
                ? 'border-[#50C878] bg-[#50C878]/15 text-[#50C878]'
                : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:text-[#F4F1EC]'
            }`}
          >
            <Magnet className="h-3 w-3" />
            <span className="hidden 2xl:inline">Snap</span>
          </button>

          {selectedLayerId && (
            <button
              type="button"
              onClick={onResetSelectedTransform}
              title="Restablecer transformación de la capa seleccionada"
              className="rounded-[3px] border border-white/12 bg-[#151517] p-1 text-[#A9A5A0] hover:border-[#FF2A1A] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Right: Auto-Live + Send to Live + Pop-out + Fullscreen */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={autoLive}
            onClick={onToggleAutoLive}
            className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${
              autoLive
                ? 'border-[#50C878] bg-[#50C878]/20 text-[#F4F1EC]'
                : 'border-white/15 bg-[#151517] text-[#A9A5A0] hover:text-white'
            }`}
          >
            Auto-Live: {autoLive ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onSendToLive}
            title="Enviar Preview a Directo (Enter)"
            className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em]"
          >
            <span>Directo</span>
            <ArrowRight className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={onToggleStageFullscreen}
            title="Pantalla completa sobre el contenedor raíz Stage (conserva vídeo, pantalla compartida y cámaras)"
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase"
          >
            {stageFullscreen ? (
              <Minimize2 className="h-3 w-3 text-[#FF2A1A]" />
            ) : (
              <Maximize2 className="h-3 w-3 text-[#FF2A1A]" />
            )}
            <span className="hidden sm:inline">{stageFullscreen ? 'Salir' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Monitors Area */}
      <div
        onMouseMove={handleMouseMoveViewport}
        onMouseLeave={() => onPointerCoords(null)}
        className={`cv-scroll flex-1 overflow-auto p-2.5 min-h-0 ${
          viewerMode === 'dual'
            ? 'grid grid-cols-1 gap-2.5 xl:grid-cols-2 items-center'
            : 'flex flex-col items-center justify-center'
        }`}
      >
        {viewerMode === 'split' && (
          <div className="mb-2 flex w-full max-w-4xl items-center justify-between gap-2 rounded-[3px] border border-white/12 bg-[#0D0D0F] px-3 py-1 text-[10px] text-[#A9A5A0]">
            <span className="inline-flex items-center gap-1 font-bold uppercase text-[#F4F1EC]">
              <Columns2 className="h-3 w-3 text-[#FF2A1A]" /> División Preview / Stage
            </span>
            <input
              type="range"
              min={15}
              max={85}
              value={splitPercent}
              onChange={(ev) => setSplitPercent(Number(ev.target.value))}
              className="cv-slider w-40"
              aria-label="Posición de división"
            />
            <span className="ds-tabular text-[#F4F1EC]">{splitPercent}%</span>
          </div>
        )}

        {/* LEFT / PREVIEW MONITOR */}
        {showPreviewPane && (
          <div
            style={
              viewerMode === 'split'
                ? { width: '100%', maxWidth: '1080px' }
                : zoomFactor !== 1
                  ? { transform: `scale(${zoomFactor})`, transformOrigin: 'center center' }
                  : undefined
            }
            className={`flex w-full flex-col rounded-[4px] border border-white/12 bg-[#0D0D0F] p-2 ${
              viewerMode === 'preview' ? 'max-w-5xl' : ''
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-white/10 pb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="rounded-[2px] border border-white/15 bg-[#151517] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4F1EC]">
                  PREVIEW
                </span>
                <span className="truncate text-[11px] font-semibold text-[#A9A5A0]">
                  {editingScene.name}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] ds-tabular text-[#A9A5A0]">
                  {editingScene.layers.length} capas
                </span>
                <button
                  type="button"
                  onClick={() => onPopOutPanel('output')}
                  title="Desacoplar monitor Preview/Output a otra ventana"
                  className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF2A1A]"
                >
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="relative flex flex-1 items-center justify-center">
              <WebGLCanvas
                sceneA={editingScene}
                aspectRatio={aspectRatio}
                resolutionScale={resolutionScale}
                bpm={bpm}
                audioReactivity={audioReactivity}
                masterOpacity={1}
                blackout={false}
                audioRef={audioRef}
                globalAudioConfig={globalAudioConfig}
                handRef={handRef}
                midiRef={midiRef}
                mediaResolver={mediaResolver}
                onShaderError={onShaderError}
                label="Monitor Preview (Edición)"
              >
                {renderOverlays()}
                <TransformOverlay
                  layers={editingScene.layers}
                  selectedLayer={
                    editingScene.layers.find((l) => l.id === selectedLayerId) ?? null
                  }
                  showGrid={prefs.showGrid}
                  snapEnabled={prefs.snapEnabled}
                  spacePanning={spacePanning}
                  onUpdateTransform={onUpdateLayerTransform}
                />
              </WebGLCanvas>
            </div>
          </div>
        )}

        {/* RIGHT / SALIDA STAGE MONITOR */}
        {showStagePane && (
          <div
            style={
              viewerMode === 'split'
                ? { width: '100%', maxWidth: '1080px', clipPath: `inset(0 0 0 ${100 - splitPercent}%)` }
                : undefined
            }
            className={`flex w-full flex-col rounded-[4px] border border-[#A80D12] bg-[#0D0D0F] p-2 shadow-[inset_0_1px_0_rgba(255,42,26,0.22)] ${
              viewerMode === 'stage' ? 'max-w-5xl' : ''
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-[#A80D12]/50 pb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#FF2A1A]/70 bg-[#5E0B10] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                  <span className="ds-signal-dot h-1.5 w-1.5 rounded-full bg-[#FF2A1A]" />
                  SALIDA STAGE
                </span>
                <span className="truncate text-[11px] font-semibold text-[#A9A5A0]">
                  {blackout ? 'BLACKOUT ACTIVO' : liveScene.name}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onPopOutPanel('stage')}
                  title="Desacoplar monitor Stage a otra pantalla (OBS)"
                  className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF2A1A]"
                >
                  <Monitor className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onToggleStageFullscreen}
                  title="Pantalla completa Stage"
                  className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-white"
                >
                  {stageFullscreen ? (
                    <Minimize2 className="h-3 w-3 text-[#FF2A1A]" />
                  ) : (
                    <Maximize2 className="h-3 w-3 text-[#FF2A1A]" />
                  )}
                </button>
              </div>
            </div>

            {/* Fullscreen root container: NO overflow:hidden, NO transform on ancestor */}
            <div
              ref={stageMonitorRootRef}
              className={`relative flex flex-1 items-center justify-center ${
                stageFullscreen ? 'h-screen w-screen bg-black p-0' : ''
              }`}
            >
              <WebGLCanvas
                sceneA={prevLiveScene && transitionProgress < 0.999 ? prevLiveScene : liveScene}
                sceneB={prevLiveScene && transitionProgress < 0.999 ? liveScene : null}
                transitionProgress={transitionProgress}
                transitionType={transitionType}
                aspectRatio={aspectRatio}
                resolutionScale={resolutionScale}
                bpm={bpm}
                audioReactivity={audioReactivity}
                masterOpacity={masterOpacity}
                blackout={blackout}
                audioRef={audioRef}
                globalAudioConfig={globalAudioConfig}
                handRef={handRef}
                midiRef={midiRef}
                mediaResolver={mediaResolver}
                onFullscreenChange={onEnsureVideosPlaying}
                onFps={onFps}
                label="Monitor Salida Stage (Directo)"
              >
                {!stageFullscreen && renderOverlays()}
              </WebGLCanvas>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
