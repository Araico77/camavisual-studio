import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  Camera,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  Radio,
  Sliders,
  Sparkles,
  Undo2,
  Redo2,
  X,
} from 'lucide-react';
import type {
  DockPanelId,
  DockRemoteAction,
  DockStateSnapshot,
  InspectorTabId,
} from '../types/layout';
import { PANEL_REGISTRY } from '../data/workspaces';
import { DockSyncBus, captureCurrentWindowBounds } from '../services/dockSync';
import { assetUrl } from '../utils/assetUrl';
import { EffectsLibraryPanel } from '../components/inspector/EffectsLibraryPanel';
import { DockedInspectorPanel } from '../components/studio/DockedInspectorPanel';
import { Object3DInspectorSection } from '../components/inspector/Object3DInspectorSection';
import { GENERATORS } from '../data/catalogs';

interface DetachedPanelPageProps {
  panelId: DockPanelId;
}

export function DetachedPanelPage({ panelId }: DetachedPanelPageProps) {
  const meta = PANEL_REGISTRY[panelId] ?? PANEL_REGISTRY.inspector;
  const [snapshot, setSnapshot] = useState<DockStateSnapshot | null>(null);
  const [stageFrame, setStageFrame] = useState<string | null>(null);
  const [previewFrame, setPreviewFrame] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>('transformar');
  const busRef = useRef<DockSyncBus | null>(null);

  useEffect(() => {
    document.title = `${meta.title} · Wow! Studio`;
  }, [meta.title]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const bus = new DockSyncBus((msg) => {
      if (msg.type === 'STATE_SNAPSHOT') {
        setSnapshot(msg.snapshot);
        setConnected(true);
      } else if (msg.type === 'STAGE_FRAME' && panelId === 'stage') {
        setStageFrame(msg.dataUrl);
        setConnected(true);
      } else if (msg.type === 'PREVIEW_FRAME' && panelId === 'output') {
        setPreviewFrame(msg.dataUrl);
        setConnected(true);
      } else if (msg.type === 'PONG') {
        setConnected(true);
      }
    });
    busRef.current = bus;

    const initialBounds = captureCurrentWindowBounds();
    bus.postToOpener({ type: 'PANEL_OPENED', panelId, bounds: initialBounds });
    bus.postToOpener({ type: 'REQUEST_SNAPSHOT', panelId, timestamp: Date.now() });

    let lastSig = JSON.stringify(initialBounds);
    const trackBounds = () => {
      const next = captureCurrentWindowBounds();
      const sig = JSON.stringify(next);
      if (sig !== lastSig) {
        lastSig = sig;
        bus.postToOpener({ type: 'PANEL_BOUNDS_UPDATE', panelId, bounds: next });
      }
    };
    window.addEventListener('resize', trackBounds);
    const boundsTimer = window.setInterval(trackBounds, 1200);
    const pingTimer = window.setInterval(() => {
      bus.postToOpener({ type: 'PING', panelId, timestamp: Date.now() });
    }, 3000);

    const onBeforeUnload = () => {
      bus.postToOpener({ type: 'PANEL_CLOSED', panelId });
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      window.removeEventListener('resize', trackBounds);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.clearInterval(boundsTimer);
      window.clearInterval(pingTimer);
      bus.dispose();
    };
  }, [panelId]);

  const dispatch = (action: DockRemoteAction) => {
    busRef.current?.postToOpener({
      type: 'ACTION_DISPATCH',
      action,
      sourcePanel: panelId,
    });
  };

  const handleDockBack = () => {
    busRef.current?.postToOpener({ type: 'PANEL_DOCK_BACK', panelId });
    window.close();
  };

  const handleClose = () => {
    busRef.current?.postToOpener({ type: 'PANEL_CLOSED', panelId });
    window.close();
  };

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const editingScene =
    snapshot?.show.scenes.find((s) => s.id === snapshot.editingSceneId) ??
    snapshot?.show.scenes[0] ??
    null;
  const selectedLayer =
    editingScene?.layers.find((l) => l.id === snapshot?.selectedLayerId) ??
    editingScene?.layers[0] ??
    null;

  return (
    <div className="ds-shell-bg flex h-screen w-screen flex-col overflow-hidden text-[#F4F1EC]">
      {/* Detached Window Titlebar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#FF2A1A]/50 bg-[#0D0D0F] px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <img
            src={assetUrl('icons/icon-small.svg')}
            alt="Wow! Studio"
            className="h-5 w-5 rounded-[2px] border border-[#FF2A1A]/50"
          />
          <div className="min-w-0">
            <h1 className="truncate text-xs font-extrabold uppercase tracking-[0.1em] text-[#F4F1EC]">
              {meta.title}
            </h1>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] ${
              connected
                ? 'border-[#50C878]/50 bg-[#50C878]/15 text-[#50C878]'
                : 'border-[#FFB020]/50 bg-[#FFB020]/15 text-[#FFB020]'
            }`}
          >
            <Radio className="h-2.5 w-2.5" />
            {connected ? 'Sincronizado' : 'Conectando...'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleDockBack}
            title="Devolver panel a la ventana principal"
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
          >
            <ArrowDownLeft className="h-3 w-3 text-[#FF2A1A]" />
            <span>Acoplar</span>
          </button>
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            title="Pantalla completa"
            className="ds-btn-secondary rounded-[3px] p-1"
            aria-label="Pantalla completa"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5 text-[#FF2A1A]" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleClose}
            title="Cerrar ventana desacoplada"
            className="rounded-[3px] border border-white/15 bg-[#151517] p-1 text-[#A9A5A0] hover:border-[#FF4D4D] hover:bg-[#5E0B10] hover:text-white"
            aria-label="Cerrar panel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Panel Content */}
      <main className="flex flex-1 flex-col overflow-hidden min-h-0">
        {(panelId === 'stage' || panelId === 'output') && (
          <div className="flex flex-1 flex-col items-center justify-center bg-black p-2">
            {(panelId === 'stage' ? stageFrame : previewFrame) ? (
              <img
                src={(panelId === 'stage' ? stageFrame : previewFrame)!}
                alt={meta.title}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="space-y-2 text-center text-xs text-[#A9A5A0]">
                <Monitor className="mx-auto h-8 w-8 text-[#FF2A1A]" />
                <p>Recibiendo flujo compartido desde la ventana principal sin duplicar GPU ni cámaras...</p>
              </div>
            )}
          </div>
        )}

        {panelId !== 'stage' && panelId !== 'output' && !snapshot && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[#A9A5A0]">
            <ExternalLink className="h-6 w-6 text-[#FF2A1A]" />
            <p>Sincronizando estado compartido con la ventana principal de Wow! Studio...</p>
          </div>
        )}

        {snapshot && panelId === 'inspector' && (
          <DockedInspectorPanel
            layer={selectedLayer}
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            expertMode={true}
            shaderError={null}
            learningParamKey={null}
            favoriteFx={snapshot.favoriteFx}
            fxPresets={snapshot.fxPresets}
            onToggleFavoriteFx={(id) => dispatch({ type: 'TOGGLE_FAVORITE_FX', fxType: id })}
            onSaveFxPreset={(preset) => dispatch({ type: 'SAVE_FX_PRESET', preset })}
            onDeleteFxPreset={(presetId) => dispatch({ type: 'DELETE_FX_PRESET', presetId })}
            onStartMidiLearn={() => {}}
            onCancelMidiLearn={() => {}}
            onUpdateLayer={(patch) =>
              selectedLayer && dispatch({ type: 'UPDATE_LAYER', layerId: selectedLayer.id, patch })
            }
            onDuplicateLayer={(layerId) => dispatch({ type: 'DUPLICATE_LAYER', layerId })}
            onDeleteLayer={(layerId) => dispatch({ type: 'DELETE_LAYER', layerId })}
            onExportLayerJson={() => {}}
            onQuickAddGenerator={(generator) => dispatch({ type: 'ADD_GENERATOR', generator })}
            onOpenAddLayer={() => {}}
          />
        )}

        {snapshot && panelId === 'propiedades3d' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-3">
            {selectedLayer && selectedLayer.generator === 'object3d' ? (
              <Object3DInspectorSection
                config={selectedLayer.object3dConfig}
                onChange={(object3dConfig) =>
                  dispatch({ type: 'UPDATE_LAYER', layerId: selectedLayer.id, patch: { object3dConfig } })
                }
              />
            ) : (
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-4 text-center space-y-2">
                <p className="text-xs font-bold">Selecciona o crea un Objeto 3D para editar sus modos de visualización.</p>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'ADD_GENERATOR', generator: 'object3d' })}
                  className="ds-btn-primary rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase"
                >
                  + Insertar Objeto 3D
                </button>
              </div>
            )}
          </div>
        )}

        {snapshot && panelId === 'efectos' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-3">
            {selectedLayer ? (
              <EffectsLibraryPanel
                fxList={selectedLayer.fx}
                favoriteFx={snapshot.favoriteFx}
                presets={snapshot.fxPresets}
                onChangeFx={(fx) =>
                  dispatch({ type: 'UPDATE_LAYER', layerId: selectedLayer.id, patch: { fx } })
                }
                onToggleFavoriteFx={(id) => dispatch({ type: 'TOGGLE_FAVORITE_FX', fxType: id })}
                onSavePreset={(preset) => dispatch({ type: 'SAVE_FX_PRESET', preset })}
                onDeletePreset={(presetId) => dispatch({ type: 'DELETE_FX_PRESET', presetId })}
              />
            ) : (
              <div className="text-xs text-[#A9A5A0]">Selecciona una capa en la ventana principal.</div>
            )}
          </div>
        )}

        {snapshot && panelId === 'escenas' && (
          <div className="cv-scroll flex-1 space-y-1.5 overflow-y-auto p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF2A1A]">
                Escenas ({snapshot.show.scenes.length})
              </span>
              <button
                type="button"
                onClick={() => dispatch({ type: 'ADD_SCENE' })}
                className="ds-btn-primary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
              >
                + Escena
              </button>
            </div>
            {snapshot.show.scenes.map((sc, idx) => (
              <div
                key={sc.id}
                onClick={() => dispatch({ type: 'SELECT_SCENE', sceneId: sc.id })}
                className={`flex items-center justify-between rounded-[4px] border p-2 cursor-pointer ${
                  sc.id === snapshot.editingSceneId
                    ? 'border-[#FF2A1A] bg-[#5E0B10]/55'
                    : 'border-white/10 bg-[#151517] hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate text-xs font-bold">{sc.name}</span>
                  {sc.id === snapshot.liveSceneId && (
                    <span className="rounded bg-[#FF2A1A] px-1 py-0.2 text-[9px] font-extrabold text-white">
                      LIVE
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    dispatch({ type: 'LAUNCH_SCENE_LIVE', sceneId: sc.id });
                  }}
                  className="ds-btn-secondary rounded-[2px] px-2 py-0.5 text-[10px] font-bold uppercase"
                >
                  <Play className="h-3 w-3 text-[#FF2A1A]" />
                </button>
              </div>
            ))}
          </div>
        )}

        {snapshot && panelId === 'capas' && editingScene && (
          <div className="cv-scroll flex-1 space-y-1.5 overflow-y-auto p-3">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF2A1A]">
              Capas de «{editingScene.name}» ({editingScene.layers.length})
            </div>
            {editingScene.layers.map((layer) => (
              <div
                key={layer.id}
                onClick={() => dispatch({ type: 'SELECT_LAYER', layerId: layer.id })}
                className={`flex items-center justify-between gap-2 rounded-[4px] border p-2 cursor-pointer ${
                  layer.id === snapshot.selectedLayerId
                    ? 'border-[#FF2A1A] bg-[#5E0B10]/50'
                    : 'border-white/10 bg-[#151517] hover:border-white/25'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">{layer.name}</div>
                  <div className="text-[10px] text-[#A9A5A0]">
                    {Math.round(layer.params.intensity * 100)}% · {layer.blendMode} · {layer.fx.length} FX
                  </div>
                </div>
                <div className="flex items-center gap-1" onClick={(ev) => ev.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'TOGGLE_LAYER_VISIBLE', layerId: layer.id })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      layer.visible ? 'bg-[#50C878]/20 text-[#50C878]' : 'bg-white/10 text-[#A9A5A0]'
                    }`}
                  >
                    {layer.visible ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'DUPLICATE_LAYER', layerId: layer.id })}
                    className="ds-btn-secondary rounded px-1.5 py-0.5 text-[10px]"
                  >
                    Dup
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {snapshot && panelId === 'audio' && (
          <div className="cv-scroll flex-1 space-y-3 overflow-y-auto p-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[#FF2A1A]">
              <Sliders className="h-4 w-4" /> Consola de Audio y Master (Sincronizada)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_DEMO_BEAT' })}
                className={`rounded-[3px] border px-3 py-1.5 text-xs font-bold ${
                  snapshot.audioSource === 'demo'
                    ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                    : 'border-white/12 bg-[#151517]'
                }`}
              >
                Demo Beat
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_MIC' })}
                className={`rounded-[3px] border px-3 py-1.5 text-xs font-bold ${
                  snapshot.audioSource === 'mic'
                    ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                    : 'border-white/12 bg-[#151517]'
                }`}
              >
                Micrófono
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TAP_TEMPO' })}
                className="ds-btn-secondary rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase"
              >
                TAP ({snapshot.show.lfoBpm} BPM)
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_BLACKOUT' })}
                className={`rounded-[3px] border px-3 py-1.5 text-xs font-extrabold uppercase ${
                  snapshot.show.blackout
                    ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                    : 'border-white/12 bg-[#151517]'
                }`}
              >
                BLACKOUT
              </button>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span>Opacidad Master</span>
                <span className="ds-tabular">{Math.round(snapshot.show.masterOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={snapshot.show.masterOpacity}
                onChange={(ev) =>
                  dispatch({ type: 'SET_MASTER_OPACITY', value: Number(ev.target.value) })
                }
                className="cv-slider w-full"
              />
            </label>
          </div>
        )}

        {snapshot && panelId === 'cameras' && (
          <div className="cv-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[#FF2A1A]">
              <Camera className="h-4 w-4" /> Control de Cámaras (Sin duplicar streams)
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_WEBCAM' })}
              className={`w-full rounded-[4px] border px-3 py-2 text-left text-xs font-bold ${
                snapshot.webcamActive ? 'border-[#FF2A1A] bg-[#5E0B10]' : 'border-white/12 bg-[#151517]'
              }`}
            >
              Webcam Local: {snapshot.webcamActive ? 'ACTIVA' : 'INACTIVA'}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_SCREEN' })}
              className={`w-full rounded-[4px] border px-3 py-2 text-left text-xs font-bold ${
                snapshot.screenActive ? 'border-[#FF2A1A] bg-[#5E0B10]' : 'border-white/12 bg-[#151517]'
              }`}
            >
              Pantalla Compartida: {snapshot.screenActive ? 'ACTIVA' : 'INACTIVA'}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'OPEN_AUDIENCE_MODAL' })}
              className="ds-btn-primary w-full rounded-[4px] px-3 py-2 text-xs font-extrabold uppercase"
            >
              Abrir Público QR / 4 Cámaras ({snapshot.audienceCount})
            </button>
          </div>
        )}

        {snapshot && panelId === 'medios' && (
          <div className="cv-scroll flex-1 space-y-1.5 overflow-y-auto p-3">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF2A1A]">
              Catálogo Rápido de Visuales ({GENERATORS.length})
            </div>
            {GENERATORS.slice(0, 60).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => dispatch({ type: 'ADD_GENERATOR', generator: g.id })}
                className="flex w-full items-center justify-between rounded-[3px] border border-white/10 bg-[#151517] px-2.5 py-1.5 text-left text-xs hover:border-[#FF2A1A]"
              >
                <span className="truncate font-bold">{g.label}</span>
                <span className="text-[10px] text-[#A9A5A0]">{g.category}</span>
              </button>
            ))}
          </div>
        )}

        {snapshot && (panelId === 'historial' || panelId === 'timeline') && (
          <div className="cv-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FF2A1A]">
                <Sparkles className="h-3.5 w-3.5" />
                {panelId === 'timeline' ? 'Control de Reproducción Timeline' : 'Historial de Cambios'}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'UNDO' })}
                  className="ds-btn-secondary inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold uppercase"
                >
                  <Undo2 className="h-3 w-3" /> Deshacer
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'REDO' })}
                  className="ds-btn-secondary inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold uppercase"
                >
                  <Redo2 className="h-3 w-3" /> Rehacer
                </button>
              </div>
            </div>
            {panelId === 'timeline' && (
              <div className="flex flex-wrap items-center gap-2 rounded-[4px] border border-white/12 bg-[#151517] p-2.5">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_PLAY' })}
                  className="ds-btn-primary rounded px-3 py-1 text-xs font-bold uppercase"
                >
                  {snapshot.studioPlaying ? 'Pausar' : 'Reproducir'}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_LOOP' })}
                  className="ds-btn-secondary rounded px-2.5 py-1 text-xs font-bold uppercase"
                >
                  Bucle: {snapshot.loopPlayback ? 'ON' : 'OFF'}
                </button>
                <span className="ds-tabular text-xs text-[#A9A5A0]">
                  Posición: {snapshot.studioPlayhead.toFixed(1)}s · {snapshot.playbackSpeed}x ·{' '}
                  {snapshot.studio.clips.length} clips
                </span>
              </div>
            )}
            <ul className="space-y-1">
              {snapshot.history.slice(0, 25).map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between rounded-[3px] border border-white/10 bg-[#151517] px-2.5 py-1.5 text-xs"
                >
                  <span>{h.label}</span>
                  <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                    {new Date(h.timestamp).toLocaleTimeString('es-ES')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
