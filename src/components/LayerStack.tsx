import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Plus,
  Sliders,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BlendMode, Layer, PostFxId } from '../types/visuals';
import { BLEND_MODES, GENERATOR_MAP, POST_FX_LIST } from '../data/catalogs';

interface LayerStackProps {
  layers: Layer[];
  selectedLayerId: string | null;
  onSelectLayer: (layerId: string) => void;
  onEditLayer: (layerId: string) => void;
  onOpenAddLayer: () => void;
  onLoadLayerJson: (file: File) => void;
  onExportLayerJson: (layer: Layer) => void;
  onReorderLayers: (fromIndex: number, toIndex: number) => void;
  onToggleVisible: (layerId: string) => void;
  onToggleAudio: (layerId: string) => void;
  onAddFx: (layerId: string, fxType: PostFxId) => void;
  onRemoveFx: (layerId: string, fxId: string) => void;
  onBlendModeChange: (layerId: string, mode: BlendMode) => void;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
}

export function LayerStack({
  layers,
  selectedLayerId,
  onSelectLayer,
  onEditLayer,
  onOpenAddLayer,
  onLoadLayerJson,
  onExportLayerJson,
  onReorderLayers,
  onToggleVisible,
  onToggleAudio,
  onAddFx,
  onRemoveFx,
  onBlendModeChange,
  onDuplicateLayer,
  onDeleteLayer,
}: LayerStackProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  return (
    <section
      aria-labelledby="cv-layers-heading"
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
          <span className="hidden md:inline text-[11px] text-[#A9A5A0]">
            (arriba = primer plano · arrastra para reordenar o soltar sobre una escena)
          </span>
        </div>

        <div className="flex items-center gap-2">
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
            const isSelected = layer.id === selectedLayerId;
            const genMeta = GENERATOR_MAP[layer.generator];

            return (
              <div
                key={layer.id}
                draggable
                onDragStart={(ev) => {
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
                onClick={() => onSelectLayer(layer.id)}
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
                    className="cursor-grab text-[#A9A5A0]/60 hover:text-[#F4F1EC]"
                    title="Arrastra para reordenar o mover a otra escena"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>

                  <div className="flex flex-col" onClick={(ev) => ev.stopPropagation()}>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onReorderLayers(index, index - 1)}
                      aria-label={`Subir capa ${layer.name}`}
                      className="text-[#A9A5A0] hover:text-[#F4F1EC] disabled:opacity-25"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === layers.length - 1}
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

                  <span className="truncate text-xs font-bold text-[#F4F1EC]">{layer.name}</span>
                  <span className="hidden sm:inline-block shrink-0 rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#A9A5A0]">
                    {genMeta?.label ?? layer.generator}
                  </span>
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

                  {layer.fx.map((fx) => (
                    <span
                      key={fx.id}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#A80D12] bg-[#5E0B10]/65 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[#F4F1EC]"
                    >
                      <span>{fx.type}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveFx(layer.id, fx.id)}
                        aria-label={`Quitar efecto ${fx.type}`}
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
                    title="Duplicar capa"
                    className="ds-btn-secondary rounded-[3px] p-1"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteLayer(layer.id)}
                    aria-label={`Eliminar capa ${layer.name}`}
                    title="Eliminar capa"
                    className="ds-btn-secondary rounded-[3px] p-1 hover:border-[#FF4D4D] hover:bg-[#5E0B10] hover:text-[#FF4D4D]"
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
