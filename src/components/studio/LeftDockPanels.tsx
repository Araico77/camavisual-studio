import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Camera,
  FolderOpen,
  Hand,
  Hexagon,
  Layers,
  ListVideo,
  Monitor,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  Star,
  Type,
  Upload,
} from 'lucide-react';
import type {
  ExternalCameraConfig,
  FxPreset,
  GeneratorId,
  GestureConfig,
  Layer,
  MediaBlobRecord,
  PostFxId,
  Scene,
} from '../../types/visuals';
import type { LeftRailTabId } from '../../types/layout';
import type { UploadedLayerAsset } from '../../utils/filePreview';
import { GENERATORS } from '../../data/catalogs';
import { LiveSidebar } from '../LiveSidebar';
import { EffectsLibraryPanel } from '../inspector/EffectsLibraryPanel';

interface LeftDockPanelsProps {
  activeTab: LeftRailTabId;
  onTabChange: (tab: LeftRailTabId) => void;
  onOpenAddLayerModal: () => void;
  // Escenas (LiveSidebar)
  scenes: Scene[];
  editingSceneId: string;
  liveSceneId: string;
  globalTransitionSec: number;
  onGlobalTransitionSecChange: (sec: number) => void;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
  demo2Loading: boolean;
  onLoadDemo2: () => void;
  onAddScene: () => void;
  onSelectEditScene: (sceneId: string) => void;
  onLaunchSceneToLive: (sceneId: string) => void;
  onToggleSceneAudio: (sceneId: string) => void;
  onExportScene: (sceneId: string) => void;
  onMoveScene: (sceneId: string, dir: -1 | 1) => void;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onUpdateScene: (sceneId: string, patch: Partial<Scene>) => void;
  onDropLayerOnScene: (layerId: string, targetSceneId: string) => void;
  // Medios & Quick Generators
  uploadedAssets: UploadedLayerAsset[];
  mediaBlobs: MediaBlobRecord[];
  favorites: GeneratorId[];
  recentGenerators: GeneratorId[];
  onToggleFavoriteGen: (id: GeneratorId) => void;
  onAddGenerator: (id: GeneratorId) => void;
  onDropMediaFile: (file: File) => void;
  onInsertUploadedAsset: (asset: UploadedLayerAsset) => void;
  // Capas quick list
  layers: Layer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string) => void;
  onToggleLayerVisible: (id: string) => void;
  // Efectos
  selectedLayer: Layer | null;
  favoriteFx: PostFxId[];
  fxPresets: FxPreset[];
  onToggleFavoriteFx: (id: PostFxId) => void;
  onSaveFxPreset: (preset: FxPreset) => void;
  onDeleteFxPreset: (presetId: string) => void;
  onUpdateSelectedLayer: (patch: Partial<Layer>) => void;
  // Cámaras
  webcamActive: boolean;
  onToggleWebcam: () => void;
  screenActive: boolean;
  onToggleScreen: () => void;
  gestureConfig: GestureConfig;
  onToggleGestures: () => void;
  onOpenGesturesPopover: () => void;
  audienceCount: number;
  externalCameras: ExternalCameraConfig[];
  onOpenAudienceModal: () => void;
}

const RAIL_ITEMS: { id: LeftRailTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'escenas', label: 'Escenas', icon: ListVideo },
  { id: 'medios', label: 'Medios', icon: FolderOpen },
  { id: 'capas', label: 'Capas', icon: Layers },
  { id: 'efectos', label: 'Efectos', icon: Sparkles },
  { id: 'cameras', label: 'Cámaras', icon: Camera },
  { id: 'textos', label: 'Textos', icon: Type },
  { id: 'formas', label: 'Formas', icon: Hexagon },
  { id: '3d', label: '3D', icon: Box },
  { id: 'favoritos', label: 'Favoritos', icon: Star },
];

export function LeftDockPanels(props: LeftDockPanelsProps) {
  const { activeTab, onTabChange } = props;
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredGenerators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GENERATORS.filter((g) => {
      if (q) {
        return (
          g.label.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
        );
      }
      if (activeTab === 'textos') {
        return g.id === 'text' || g.label.toLowerCase().includes('texto');
      }
      if (activeTab === 'formas') {
        return g.id === 'polygon' || g.category === 'Geometría y Líneas';
      }
      if (activeTab === '3d') {
        return g.id === 'object3d' || g.id === 'bricks3d' || g.id === 'beads3d' || g.label.toLowerCase().includes('3d');
      }
      if (activeTab === 'favoritos') {
        return props.favorites.includes(g.id) || props.recentGenerators.includes(g.id);
      }
      return true;
    });
  }, [activeTab, searchQuery, props.favorites, props.recentGenerators]);

  return (
    <div className="flex flex-1 overflow-hidden min-h-0">
      {/* Slim Vertical Icon Rail */}
      <nav
        aria-label="Navegación de recursos y módulos"
        className="flex w-[52px] shrink-0 flex-col items-center justify-between border-r border-white/12 bg-[#070707] py-1.5"
      >
        <div className="flex flex-col items-center gap-1">
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onTabChange(item.id)}
                title={item.label}
                className={`flex w-11 flex-col items-center justify-center gap-0.5 rounded-[3px] py-1.5 text-[9px] font-bold uppercase tracking-[0.04em] transition-colors ${
                  active
                    ? 'bg-[#5E0B10] text-white border border-[#FF2A1A]/70'
                    : 'text-[#A9A5A0] hover:bg-[#151517] hover:text-[#F4F1EC]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#FF2A1A]' : ''}`} />
                <span className="truncate max-w-[42px]">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={props.onOpenAddLayerModal}
          title="Añadir elemento visual (Catálogo completo de 283 capas)"
          className="ds-btn-primary flex h-9 w-9 items-center justify-center rounded-[4px]"
          aria-label="Añadir elemento"
        >
          <Plus className="h-4 w-4" />
        </button>
      </nav>

      {/* Active Left Panel Body */}
      <div className="flex flex-1 flex-col overflow-hidden min-h-0">
        {activeTab === 'escenas' && (
          <LiveSidebar
            scenes={props.scenes}
            editingSceneId={props.editingSceneId}
            liveSceneId={props.liveSceneId}
            globalTransitionSec={props.globalTransitionSec}
            onGlobalTransitionSecChange={props.onGlobalTransitionSecChange}
            autoPlay={props.autoPlay}
            onToggleAutoPlay={props.onToggleAutoPlay}
            demo2Loading={props.demo2Loading}
            onLoadDemo2={props.onLoadDemo2}
            onAddScene={props.onAddScene}
            onSelectEditScene={props.onSelectEditScene}
            onLaunchSceneToLive={props.onLaunchSceneToLive}
            onToggleSceneAudio={props.onToggleSceneAudio}
            onExportScene={props.onExportScene}
            onMoveScene={props.onMoveScene}
            onDuplicateScene={props.onDuplicateScene}
            onDeleteScene={props.onDeleteScene}
            onUpdateScene={props.onUpdateScene}
            onDropLayerOnScene={props.onDropLayerOnScene}
          />
        )}

        {activeTab === 'efectos' && (
          <div className="cv-scroll flex-1 overflow-y-auto p-2.5 min-h-0">
            {props.selectedLayer ? (
              <EffectsLibraryPanel
                fxList={props.selectedLayer.fx}
                favoriteFx={props.favoriteFx}
                presets={props.fxPresets}
                onChangeFx={(fx) => props.onUpdateSelectedLayer({ fx })}
                onToggleFavoriteFx={props.onToggleFavoriteFx}
                onSavePreset={props.onSaveFxPreset}
                onDeletePreset={props.onDeleteFxPreset}
              />
            ) : (
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-4 text-center text-xs text-[#A9A5A0]">
                Selecciona una capa en el visor o en la pila de capas para aplicar cualquiera de los 121 efectos en 18 categorías.
              </div>
            )}
          </div>
        )}

        {activeTab === 'capas' && (
          <div className="flex flex-1 flex-col overflow-hidden p-2.5 min-h-0">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
                CAPAS ACTIVAS ({props.layers.length})
              </span>
              <button
                type="button"
                onClick={props.onOpenAddLayerModal}
                className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase"
              >
                <Plus className="h-3 w-3" /> Añadir
              </button>
            </div>
            <div className="cv-scroll flex-1 space-y-1.5 overflow-y-auto">
              {props.layers.map((layer, idx) => {
                const selected = layer.id === props.selectedLayerId;
                const thumb = layer.thumbnailUrl || layer.previewUrl;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => props.onSelectLayer(layer.id)}
                    className={`flex w-full items-center gap-2 rounded-[3px] border p-1.5 text-left transition-colors ${
                      selected
                        ? 'border-[#FF2A1A] bg-[#5E0B10]/55 text-white'
                        : 'border-white/10 bg-[#151517] text-[#F4F1EC] hover:border-white/25'
                    }`}
                  >
                    <div className="flex h-8 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-white/10 bg-[#070707]">
                      {thumb ? (
                        <img src={thumb} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="ds-tabular text-[9px] text-[#A9A5A0]">#{idx + 1}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold">{layer.name}</div>
                      <div className="text-[10px] text-[#A9A5A0]">
                        {Math.round(layer.params.intensity * 100)}% · {layer.blendMode} · {layer.fx.length} FX
                      </div>
                    </div>
                    <span
                      onClick={(ev) => {
                        ev.stopPropagation();
                        props.onToggleLayerVisible(layer.id);
                      }}
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        layer.visible ? 'bg-[#50C878]/20 text-[#50C878]' : 'bg-white/10 text-[#A9A5A0]'
                      }`}
                    >
                      {layer.visible ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'cameras' && (
          <div className="cv-scroll flex-1 space-y-2.5 overflow-y-auto p-2.5 min-h-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
              FUENTES DE VÍDEO, CÁMARAS Y PÚBLICO
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                aria-pressed={props.webcamActive}
                onClick={props.onToggleWebcam}
                className={`flex items-center justify-between rounded-[4px] border px-2.5 py-2 text-xs font-bold ${
                  props.webcamActive
                    ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                    : 'border-white/12 bg-[#151517] text-[#F4F1EC] hover:border-[#FF2A1A]/60'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Camera className="h-4 w-4 text-[#FF2A1A]" /> Webcam Local
                </span>
                <span className="text-[10px] uppercase">
                  {props.webcamActive ? 'ACTIVA' : 'Conectar'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={props.screenActive}
                onClick={props.onToggleScreen}
                className={`flex items-center justify-between rounded-[4px] border px-2.5 py-2 text-xs font-bold ${
                  props.screenActive
                    ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                    : 'border-white/12 bg-[#151517] text-[#F4F1EC] hover:border-[#FF2A1A]/60'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-[#FF2A1A]" /> Pantalla Compartida
                </span>
                <span className="text-[10px] uppercase">
                  {props.screenActive ? 'ACTIVA' : 'Capturar'}
                </span>
              </button>

              <div className="flex gap-1">
                <button
                  type="button"
                  aria-pressed={props.gestureConfig.enabled}
                  onClick={props.onToggleGestures}
                  className={`flex flex-1 items-center justify-between rounded-[4px] border px-2.5 py-2 text-xs font-bold ${
                    props.gestureConfig.enabled
                      ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                      : 'border-white/12 bg-[#151517] text-[#F4F1EC] hover:border-[#FF2A1A]/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Hand className="h-4 w-4 text-[#FF2A1A]" /> Control Gestos
                  </span>
                  <span className="text-[10px] uppercase">
                    {props.gestureConfig.enabled ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={props.onOpenGesturesPopover}
                  className="ds-btn-secondary rounded-[4px] px-2 text-[10px] font-bold uppercase"
                >
                  Config
                </button>
              </div>

              <button
                type="button"
                onClick={props.onOpenAudienceModal}
                className="ds-btn-primary flex items-center justify-between rounded-[4px] px-3 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em]"
              >
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="h-4 w-4" /> Público QR y Multicámara (4)
                </span>
                <span className="rounded-[2px] bg-black/35 px-1.5 py-0.5 text-[10px] ds-tabular">
                  {props.audienceCount}
                </span>
              </button>
            </div>

            {props.externalCameras.length > 0 && (
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A5A0]">
                  Cámaras exteriores ({props.externalCameras.length})
                </div>
                {props.externalCameras.map((cam) => (
                  <div
                    key={cam.id}
                    className="flex items-center justify-between rounded-[3px] border border-white/10 bg-[#0D0D0F] px-2 py-1 text-[11px]"
                  >
                    <span className="truncate font-semibold text-[#F4F1EC]">{cam.name}</span>
                    <span
                      className={`text-[9px] font-bold uppercase ${
                        cam.status === 'active' ? 'text-[#50C878]' : 'text-[#A9A5A0]'
                      }`}
                    >
                      {cam.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(activeTab === 'medios' ||
          activeTab === 'textos' ||
          activeTab === 'formas' ||
          activeTab === '3d' ||
          activeTab === 'favoritos') && (
          <div className="flex flex-1 flex-col overflow-hidden p-2.5 min-h-0">
            <div className="mb-2 flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A9A5A0]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(ev) => setSearchQuery(ev.target.value)}
                  placeholder="Buscar visuales o archivos..."
                  className="w-full rounded-[3px] border border-white/12 bg-[#070707] py-1 pl-7 pr-2 text-xs text-[#F4F1EC]"
                />
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Subir imagen, SVG o vídeo directamente a ambos monitores"
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
              >
                <Upload className="h-3 w-3 text-[#FF2A1A]" /> Subir
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,.svg"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) props.onDropMediaFile(f);
                  ev.target.value = '';
                }}
              />
            </div>

            {activeTab === 'medios' && (
              <div className="mb-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#FF2A1A]">
                    Archivos subidos ({props.uploadedAssets.length})
                  </span>
                  <button
                    type="button"
                    onClick={props.onOpenAddLayerModal}
                    className="text-[10px] font-bold uppercase text-[#A9A5A0] hover:text-white"
                  >
                    Catálogo completo →
                  </button>
                </div>
                {props.uploadedAssets.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-1 rounded-[4px] border border-dashed border-white/20 bg-[#151517]/60 py-3 text-[11px] text-[#A9A5A0] hover:border-[#FF2A1A] hover:text-[#F4F1EC]"
                  >
                    <Upload className="h-4 w-4 text-[#FF2A1A]" />
                    <span>Subir PNG, JPG, SVG, GIF, MP4 o WebM</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto cv-scroll">
                    {props.uploadedAssets.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => props.onInsertUploadedAsset(asset)}
                        className="group overflow-hidden rounded-[3px] border border-white/12 bg-[#151517] text-left hover:border-[#FF2A1A]"
                      >
                        <div className="h-14 w-full bg-[#070707]">
                          {asset.previewUrl ? (
                            <img
                              src={asset.previewUrl}
                              alt={asset.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-[#A9A5A0]">
                              {asset.kind}
                            </div>
                          )}
                        </div>
                        <div className="truncate px-1.5 py-1 text-[10px] font-semibold text-[#F4F1EC]">
                          {asset.name}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#A9A5A0]">
                {activeTab === 'favoritos'
                  ? `Favoritos y Recientes (${filteredGenerators.length})`
                  : `Visuales disponibles (${filteredGenerators.length})`}
              </span>
              <button
                type="button"
                onClick={props.onOpenAddLayerModal}
                className="text-[10px] font-bold uppercase text-[#FF2A1A] hover:underline"
              >
                + Añadir visual
              </button>
            </div>

            <div className="cv-scroll flex-1 space-y-1 overflow-y-auto">
              {filteredGenerators.slice(0, 60).map((gen) => {
                const isFav = props.favorites.includes(gen.id);
                return (
                  <div
                    key={gen.id}
                    className="flex items-center justify-between gap-1 rounded-[3px] border border-white/10 bg-[#151517] px-2 py-1.5 hover:border-[#FF2A1A]/70 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => props.onAddGenerator(gen.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-xs font-bold text-[#F4F1EC]">{gen.label}</div>
                      <div className="truncate text-[10px] text-[#A9A5A0]">{gen.category}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onToggleFavoriteGen(gen.id)}
                      aria-label={`Favorito ${gen.label}`}
                      className={`p-1 ${isFav ? 'text-[#FFB020]' : 'text-[#A9A5A0]/50 hover:text-white'}`}
                    >
                      <Star className="h-3 w-3" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onAddGenerator(gen.id)}
                      title={`Añadir ${gen.label}`}
                      className="rounded-[2px] bg-[#5E0B10] px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#FF2A1A]"
                    >
                      +
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
