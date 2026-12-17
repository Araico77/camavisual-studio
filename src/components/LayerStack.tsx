import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Camera,
  ClipboardPaste,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Group,
  Hexagon,
  Image as ImageIcon,
  Layers,
  Lock,
  Monitor,
  Pencil,
  Plus,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BlendMode, Layer, PostFxId } from '../types/visuals';
import { BLEND_MODES, GENERATOR_MAP, POST_FX_LIST, POST_FX_MAP } from '../data/catalogs';

interface LayerStackProps {
  layers: Layer[];
  selectedLayerId: string | null;
  selectedLayerIds?: string[];
  hasClipboard?: boolean;
  onSelectLayer: (layerId: string, additive?: boolean) => void;
  onEditLayer: (layerId: string) => void;
  onOpenFxLibrary?: (layerId: string) => void;
  onOpenAddLayer: () => void;
  onDropMediaFile?: (file: File) => void;
  onLoadLayerJson: (file: File) => void;
  onExportLayerJson: (layer: Layer) => void;
  onReorderLayers: (fromIndex: number, toIndex: number) => void;
  onToggleVisible: (layerId: string) => void;
  onToggleLock?: (layerId: string) => void;
  onRenameLayer?: (layerId: string, name: string) => void;
  onToggleAudio: (layerId: string) => void;
  onAddFx: (layerId: string, fxType: PostFxId) => void;
  onRemoveFx: (layerId: string, fxId: string) => void;
  onBlendModeChange: (layerId: string, mode: BlendMode) => void;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onCopySelected?: () => void;
  onPasteLayer?: () => void;
  onGroupSelected?: () => void;
  onUngroupSelected?: () => void;
  onDistributeSelected?: (axis: 'x' | 'y') => void;
}

function getElementTypeMeta(layer: Layer) {
  if (layer.generator === 'video') return { label: 'Vídeo', Icon: Film };
  if (layer.generator === 'image') return { label: 'Imagen', Icon: ImageIcon };
  if (layer.generator === 'screenCapture') return { label: 'Pantalla', Icon: Monitor };
  if (layer.generator === 'webcam' || layer.generator === 'audienceCam') {
    return { label: 'Cámara', Icon: Camera };
  }
  if (layer.generator === 'polygon') return { label: 'Polígono', Icon: Hexagon };
  if (layer.generator === 'object3d') return { label: '3D', Icon: Box };
  if (layer.generator === 'text') return { label: 'Texto', Icon: Type };
  return { label: 'Shader', Icon: Sparkles };
}

export function LayerStack({
  layers,
  selectedLayerId,
  selectedLayerIds = [],
  hasClipboard = false,
  onSelectLayer,
  onEditLayer,
  onOpenFxLibrary,
  onOpenAddLayer,
  onDropMediaFile,
  onLoadLayerJson,
  onExportLayerJson,
  onReorderLayers,
  onToggleVisible,
  onToggleLock,
  onRenameLayer,
  onToggleAudio,
  onAddFx,
  onRemoveFx,
  onBlendModeChange,
  onDuplicateLayer,
  onDeleteLayer,
  onCopySelected,
  onPasteLayer,
  onGroupSelected,
  onUngroupSelected,
  onDistributeSelected,
}: LayerStackProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const multiCount = selectedLayerIds.length;
  const anySelectedGrouped = layers.some(
    (l) => (selectedLayerIds.includes(l.id) || l.id === selectedLayerId) && Boolean(l.groupId),
  );

  return (
    <section
      aria-labelledby="cv-layers-heading"
      onDragOver={(ev) => {
        if (ev.dataTransfer.types.includes('Files')) {
          ev.preventDefault();
        }
      }}
      onDrop={(ev) => {
        const file = ev.dataTransfer.files?.[0];
        if (file && onDropMediaFile) {
          ev.preventDefault();
          onDropMediaFile(file);
        }
      }}
      className="flex flex-col rounded-[4px] border border-white/12 bg-[#0D0D0F]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
          <h2
            id="cv-layers-heading"
            className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#F4F1EC]"
          >
            SCENE LAYERS ({layers.length})
          </h2>
          <span className="hidden xl:inline text-[11px] text-[#A9A5A0]">
            (Ctrl+Clic multiselección · arrastra para reordenar · Supr / Ctrl+D / Ctrl+C-V)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {multiCount >= 2 && onGroupSelected && (
            <button
              type="button"
              onClick={onGroupSelected}
              title="Agrupar capas seleccionadas"
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
            >
              <Group className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
              <span>Agrupar ({multiCount})</span>
            </button>
          )}
          {anySelectedGrouped && onUngroupSelected && (
            <button
              type="button"
              onClick={onUngroupSelected}
              title="Desagrupar"
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
            >
              <Ungroup className="h-3 w-3" aria-hidden="true" />
              <span>Desagrupar</span>
            </button>
          )}
          {multiCount >= 2 && onDistributeSelected && (
            <>
              <button
                type="button"
                onClick={() => onDistributeSelected('x')}
                className="ds-btn-secondary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                title="Distribuir horizontalmente"
              >
                Dist. H
              </button>
              <button
                type="button"
                onClick={() => onDistributeSelected('y')}
                className="ds-btn-secondary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                title="Distribuir verticalmente"
              >
                Dist. V
              </button>
            </>
          )}
          {selectedLayerId && onCopySelected && (
            <button
              type="button"
              onClick={onCopySelected}
              title="Copiar capa (Ctrl+C)"
              aria-label="Copiar capa seleccionada"
              className="ds-btn-secondary rounded-[3px] p-1"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {hasClipboard && onPasteLayer && (
            <button
              type="button"
              onClick={onPasteLayer}
              title="Pegar capa (Ctrl+V)"
              aria-label="Pegar capa copiada"
              className="ds-btn-secondary rounded-[3px] p-1 text-[#50C878]"
            >
              <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="ds-btn-secondary inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cargar Capa</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.layer.json,application/json"
            className="hidden"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              if (file) onLoadLayerJson(file);
              ev.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={onOpenAddLayer}
            className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Añadir Capa</span>
          </button>
        </div>
      </div>

      {/* Alternating Layer Rows */}
      <div className="cv-scroll max-h-[260px] divide-y divide-white/8 overflow-y-auto">
        {layers.length === 0 ? (
          <div className="px-4 py-7 text-center text-xs text-[#A9A5A0]">
            Esta escena no tiene capas.
          </div>
        ) : (
          layers.map((layer, index) => {
            const isSelected =
              layer.id === selectedLayerId || selectedLayerIds.includes(layer.id);
            const genMeta = GENERATOR_MAP[layer.generator];
            const typeMeta = getElementTypeMeta(layer);
            const TypeIcon = typeMeta.Icon;

            return (
              <div
                key={layer.id}
                draggable={!layer.locked}
                onDragStart={(ev) => {
                  if (layer.locked) {
                    ev.preventDefault();
                    return;
                  }
                  setDragIndex(index);
                  ev.dataTransfer.setData('application/x-camavisual-layer', layer.id);
                  ev.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(ev) => ev.preventDefault()}
                onDrop={(ev) => {
                  ev.preventDefault();
                  if (dragIndex !== null && dragIndex !== index) {
                    onReorderLayers(dragIndex, index);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                onClick={(ev) => onSelectLayer(layer.id, ev.ctrlKey || ev.metaKey || ev.shiftKey)}
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 transition-colors ${
                  isSelected
                    ? 'bg-[#1C1C1F] border-l-2 border-l-[#FF2A1A]'
                    : index % 2 === 0
                      ? 'bg-[#0D0D0F] hover:bg-[#151517]'
                      : 'bg-[#111113] hover:bg-[#151517]'
                } ${!layer.visible ? 'opacity-50' : ''}`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span
                    className={`text-[#A9A5A0]/60 ${
                      layer.locked ? 'cursor-not-allowed opacity-30' : 'cursor-grab hover:text-[#F4F1EC]'
                    }`}
                    title="Arrastra para reordenar o mover a otra escena"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>

                  <div className="flex flex-col" onClick={(ev) => ev.stopPropagation()}>
                    <button
                      type="button"
                      disabled={index === 0 || layer.locked}
                      onClick={() => onReorderLayers(index, index - 1)}
                      aria-label={`Subir capa ${layer.name}`}
                      className="text-[#A9A5A0] hover:text-[#F4F1EC] disabled:opacity-25"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === layers.length - 1 || layer.locked}
                      onClick={() => onReorderLayers(index, index + 1)}
                      aria-label={`Bajar capa ${layer.name}`}
                      className="text-[#A9A5A0] hover:text-[#F4F1EC] disabled:opacity-25"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onToggleVisible(layer.id);
                    }}
                    aria-label={layer.visible ? `Ocultar capa ${layer.name}` : `Mostrar capa ${layer.name}`}
                    className={`rounded-[2px] p-1 transition-colors ${
                      layer.visible ? 'text-[#F4F1EC] hover:bg-white/10' : 'text-[#A9A5A0]/50 hover:bg-white/10'
                    }`}
                  >
                    {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>

                  {onToggleLock && (
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onToggleLock(layer.id);
                      }}
                      aria-label={layer.locked ? `Desbloquear capa ${layer.name}` : `Bloquear capa ${layer.name}`}
                      title={layer.locked ? 'Desbloquear capa' : 'Bloquear capa'}
                      className={`rounded-[2px] p-1 transition-colors ${
                        layer.locked ? 'text-[#FFB020] hover:bg-white/10' : 'text-[#A9A5A0]/50 hover:text-[#F4F1EC]'
                      }`}
                    >
                      {layer.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onToggleAudio(layer.id);
                    }}
                    aria-label={layer.audioEnabled ? `Desactivar audio en ${layer.name}` : `Activar audio en ${layer.name}`}
                    className={`rounded-[2px] p-1 transition-colors ${
                      layer.audioEnabled ? 'text-[#FF2A1A] hover:bg-white/10' : 'text-[#A9A5A0]/50 hover:bg-white/10'
                    }`}
                  >
                    {layer.audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  </button>

                  {/* Synced Layer Thumbnail (shares previewUrl / thumbnailUrl with Left & Right monitors) */}
                  {(layer.previewUrl || layer.thumbnailUrl || layer.generator === 'image' || layer.generator === 'video') && (
                    <div className="h-7 w-11 shrink-0 overflow-hidden rounded-[2px] border border-white/15 bg-[#070707]">
                      {layer.previewUrl || layer.thumbnailUrl ? (
                        <img
                          src={layer.previewUrl || layer.thumbnailUrl}
                          alt={`Miniatura de ${layer.name}`}
                          className={`h-full w-full ${layer.mediaFit === 'cover' ? 'object-cover' : 'object-contain'}`}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#A9A5A0]/60">
                          <TypeIcon className="h-3 w-3" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Element Type Indicator */}
                  <span
                    title={genMeta?.label ?? layer.generator}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-[#FF2A1A]/35 bg-[#070707] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-[#FF2A1A]"
                  >
                    <TypeIcon className="h-2.5 w-2.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{typeMeta.label}</span>
                  </span>

                  {/* Inline Renameable Layer Name */}
                  {renamingId === layer.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={renameDraft}
                      onClick={(ev) => ev.stopPropagation()}
                      onChange={(ev) => setRenameDraft(ev.target.value)}
                      onBlur={() => {
                        if (renameDraft.trim()) onRenameLayer?.(layer.id, renameDraft.trim());
                        setRenamingId(null);
                      }}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter') {
                          if (renameDraft.trim()) onRenameLayer?.(layer.id, renameDraft.trim());
                          setRenamingId(null);
                        } else if (ev.key === 'Escape') {
                          setRenamingId(null);
                        }
                      }}
                      className="w-36 rounded-[2px] border border-[#FF2A1A] bg-[#070707] px-1.5 py-0.5 text-xs font-bold text-[#F4F1EC]"
                    />
                  ) : (
                    <div className="flex min-w-0 items-center gap-1">
                      <span
                        onDoubleClick={(ev) => {
                          if (!onRenameLayer) return;
                          ev.stopPropagation();
                          setRenamingId(layer.id);
                          setRenameDraft(layer.name);
                        }}
                        className="truncate text-xs font-bold text-[#F4F1EC]"
                      >
                        {layer.name}
                      </span>
                      {onRenameLayer && (
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setRenamingId(layer.id);
                            setRenameDraft(layer.name);
                          }}
                          aria-label={`Renombrar ${layer.name}`}
                          className="text-[#A9A5A0]/50 hover:text-[#F4F1EC]"
                        >
                          <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  {layer.groupId && (
                    <span className="shrink-0 rounded-[2px] border border-white/15 bg-[#151517] px-1 py-0.5 text-[9px] font-bold uppercase text-[#A9A5A0]">
                      GRP
                    </span>
                  )}
                </div>

                {/* Right controls */}
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  onClick={(ev) => ev.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onEditLayer(layer.id)}
                    className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em]"
                  >
                    <Sliders className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
                    <span>Editar</span>
                  </button>

                  {onOpenFxLibrary && (
                    <button
                      type="button"
                      onClick={() => onOpenFxLibrary(layer.id)}
                      title="Abrir Biblioteca de Efectos (18 categorías)"
                      className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] border-[#FF2A1A]/50 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em]"
                    >
                      <Sparkles className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
                      <span>FX ({layer.fx.length})</span>
                    </button>
                  )}

                  {layer.fx.map((fx) => (
                    <span
                      key={fx.id}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#A80D12] bg-[#5E0B10]/65 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[#F4F1EC]"
                    >
                      <span>{POST_FX_MAP[fx.type]?.label ?? fx.type}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveFx(layer.id, fx.id)}
                        aria-label={`Quitar efecto ${POST_FX_MAP[fx.type]?.label ?? fx.type}`}
                        className="text-[#F4F1EC]/75 hover:text-white"
                      >
                        <X className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}

                  <select
                    aria-label={`Añadir efecto Post-FX a ${layer.name}`}
                    value=""
                    onChange={(ev) => {
                      if (ev.target.value) onAddFx(layer.id, ev.target.value as PostFxId);
                    }}
                    className="rounded-[3px] border border-white/12 bg-[#151517] px-1.5 py-1 text-[11px] font-semibold text-[#F4F1EC] hover:border-[#FF2A1A]/60"
                  >
                    <option value="">+ FX</option>
                    {POST_FX_LIST.map((fx) => (
                      <option key={fx.id} value={fx.id}>
                        {fx.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`Modo de fusión de ${layer.name}`}
                    value={layer.blendMode}
                    onChange={(ev) => onBlendModeChange(layer.id, ev.target.value as BlendMode)}
                    className="rounded-[3px] border border-white/12 bg-[#151517] px-1.5 py-1 ds-tabular text-[11px] text-[#F4F1EC] hover:border-[#FF2A1A]/60"
                  >
                    {BLEND_MODES.map((bm) => (
                      <option key={bm.id} value={bm.id}>
                        {bm.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onExportLayerJson(layer)}
                    aria-label={`Guardar capa ${layer.name} como .layer.json`}
                    title="Guardar .layer.json"
                    className="ds-btn-secondary rounded-[3px] p-1"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateLayer(layer.id)}
                    aria-label={`Duplicar capa ${layer.name}`}
                    title="Duplicar capa (Ctrl+D)"
                    className="ds-btn-secondary rounded-[3px] p-1"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={layer.locked}
                    onClick={() => onDeleteLayer(layer.id)}
                    aria-label={`Eliminar capa ${layer.name}`}
                    title="Eliminar capa (Supr)"
                    className="ds-btn-secondary rounded-[3px] p-1 hover:border-[#FF4D4D] hover:bg-[#5E0B10] hover:text-[#FF4D4D] disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
