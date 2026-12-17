import { useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Box,
  Copy,
  Download,
  Eye,
  EyeOff,
  Grid3x3,
  ImageOff,
  Layers,
  Lock,
  Maximize,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  AudioMetrics,
  BlendMode,
  FxPreset,
  GeneratorId,
  Layer,
  ModulationConfig,
  ModulationSource,
  PostFxId,
} from '../../types/visuals';
import type { InspectorTabId } from '../../types/layout';
import type { AudioReactivityPreset } from '../../types/audioReactivity';
import {
  BLEND_MODES,
  GENERATOR_MAP,
  LAYER_PALETTE_PRESETS,
  MODULATION_SOURCES,
  TEXT_FONTS,
} from '../../data/catalogs';
import { getDefaultQuad } from '../../utils/homography';
import { normalizeApariencia } from '../../utils/apariencia';
import { AparienciaPanel } from '../inspector/AparienciaPanel';
import { EffectsLibraryPanel } from '../inspector/EffectsLibraryPanel';
import { PolygonInspectorSection } from '../inspector/PolygonInspectorSection';
import { Object3DInspectorSection } from '../inspector/Object3DInspectorSection';
import { AudioReactivityTab } from '../inspector/AudioReactivityTab';

interface DockedInspectorPanelProps {
  layer: Layer | null;
  activeTab: InspectorTabId;
  onTabChange: (tab: InspectorTabId) => void;
  expertMode: boolean;
  shaderError: string | null;
  learningParamKey: string | null;
  favoriteFx: PostFxId[];
  fxPresets: FxPreset[];
  onToggleFavoriteFx: (id: PostFxId) => void;
  onSaveFxPreset: (preset: FxPreset) => void;
  onDeleteFxPreset: (presetId: string) => void;
  onStartMidiLearn: (paramKey: string) => void;
  onCancelMidiLearn: () => void;
  onUpdateLayer: (patch: Partial<Layer>) => void;
  onReplaceLayerMedia?: (layerId: string, file: File) => Promise<void>;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onExportLayerJson: (layer: Layer) => void;
  onQuickAddGenerator: (gen: GeneratorId) => void;
  onOpenAddLayer: () => void;
  // Audio Reactivity per layer
  audioRef?: React.MutableRefObject<AudioMetrics>;
  bpm?: number;
  audioMasterEnabled?: boolean;
  customAudioPresets?: AudioReactivityPreset[];
  onSaveAudioPreset?: (preset: AudioReactivityPreset) => void;
  onRenameAudioPreset?: (id: string, name: string) => void;
  onDuplicateAudioPreset?: (preset: AudioReactivityPreset) => void;
  onDeleteAudioPreset?: (id: string) => void;
  onImportAudioPresets?: (presets: AudioReactivityPreset[]) => void;
}

const INSPECTOR_TABS: { id: InspectorTabId; label: string }[] = [
  { id: 'transformar', label: 'Transformar' },
  { id: 'apariencia', label: 'Apariencia' },
  { id: 'efectos', label: 'Efectos' },
  { id: 'audio', label: 'Audio' },
  { id: 'animacion', label: 'Animación' },
  { id: '3d', label: '3D' },
  { id: 'mezcla', label: 'Mezcla' },
  { id: 'avanzado', label: 'Avanzado' },
];

const PARAM_DEFS: {
  key: keyof Layer['params'];
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: 'speed', label: 'Velocidad', min: 0, max: 3, step: 0.01 },
  { key: 'scale', label: 'Escala', min: 0.2, max: 4, step: 0.01 },
  { key: 'density', label: 'Densidad', min: 0.1, max: 2, step: 0.01 },
  { key: 'intensity', label: 'Intensidad', min: 0, max: 2, step: 0.01 },
  { key: 'distortion', label: 'Distorsión', min: 0, max: 2, step: 0.01 },
  { key: 'colorShift', label: 'Desfase Color', min: 0, max: 1, step: 0.01 },
];

export function DockedInspectorPanel({
  layer,
  activeTab,
  onTabChange,
  expertMode,
  shaderError,
  learningParamKey,
  favoriteFx,
  fxPresets,
  onToggleFavoriteFx,
  onSaveFxPreset,
  onDeleteFxPreset,
  onStartMidiLearn,
  onCancelMidiLearn,
  onUpdateLayer,
  onReplaceLayerMedia,
  onDuplicateLayer,
  onDeleteLayer,
  onExportLayerJson,
  onQuickAddGenerator,
  onOpenAddLayer,
  audioRef,
  bpm = 124,
  audioMasterEnabled = true,
  customAudioPresets = [],
  onSaveAudioPreset,
  onRenameAudioPreset,
  onDuplicateAudioPreset,
  onDeleteAudioPreset,
  onImportAudioPresets,
}: DockedInspectorPanelProps) {
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingMedia, setReplacingMedia] = useState(false);

  if (!layer) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-[4px] border border-white/12 bg-[#151517]">
          <Layers className="h-5 w-5 text-[#FF2A1A]" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#F4F1EC]">
            Sin capa seleccionada
          </h3>
          <p className="mt-1 max-w-[230px] text-[11px] leading-relaxed text-[#A9A5A0]">
            Selecciona una capa en el visor o en la pila de capas para editar su transformación, color, efectos o propiedades 3D.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddLayer}
          className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em]"
        >
          <Plus className="h-3.5 w-3.5" /> Añadir capa
        </button>
      </div>
    );
  }

  const genMeta = GENERATOR_MAP[layer.generator];
  const isMediaLayer = layer.generator === 'image' || layer.generator === 'video';
  const is3DLayer = layer.generator === 'object3d';
  const isPolygonLayer = layer.generator === 'polygon';

  const updateTransform = (patch: Partial<Layer['transform']>) => {
    onUpdateLayer({
      transform: { ...layer.transform, ...patch },
    });
  };

  const updateModulation = (paramKey: string, patch: Partial<ModulationConfig>) => {
    const current: ModulationConfig = layer.modulations[paramKey] ?? {
      source: 'none',
      depth: 0.5,
      smooth: 0.5,
      lfoSpeed: 1,
    };
    onUpdateLayer({
      modulations: {
        ...layer.modulations,
        [paramKey]: { ...current, ...patch },
      },
    });
  };

  const previewSrc = layer.thumbnailUrl || layer.previewUrl || layer.mediaUrl;

  return (
    <div className="flex flex-1 flex-col overflow-hidden min-h-0">
      {/* Contextual Header + Quick Actions */}
      <div className="shrink-0 border-b border-white/12 bg-[#070707] px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <input
              type="text"
              aria-label="Nombre de capa"
              value={layer.name}
              onChange={(ev) => onUpdateLayer({ name: ev.target.value })}
              className="w-full rounded-[3px] border border-transparent bg-transparent px-1 py-0.5 text-xs font-extrabold text-[#F4F1EC] hover:border-white/15 focus:border-[#FF2A1A] focus:bg-[#151517]"
            />
            <div className="px-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
              {genMeta?.label ?? layer.generator} · {layer.fx.length} FX
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => onUpdateLayer({ visible: !layer.visible })}
              title={layer.visible ? 'Ocultar capa' : 'Mostrar capa'}
              className={`rounded-[2px] p-1 ${
                layer.visible ? 'text-[#F4F1EC] hover:bg-white/10' : 'text-[#A9A5A0]/45 hover:bg-white/10'
              }`}
            >
              {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayer({ locked: !layer.locked })}
              title={layer.locked ? 'Desbloquear capa' : 'Bloquear capa'}
              className={`rounded-[2px] p-1 ${
                layer.locked ? 'bg-[#5E0B10] text-[#FF2A1A]' : 'text-[#A9A5A0] hover:bg-white/10 hover:text-white'
              }`}
            >
              {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onDuplicateLayer(layer.id)}
              title="Duplicar capa (Ctrl+D)"
              className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onExportLayerJson(layer)}
              title="Exportar capa JSON"
              className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteLayer(layer.id)}
              title="Eliminar capa (Supr)"
              className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 7 Inspector Tabs */}
        <div
          role="tablist"
          aria-label="Pestañas del Inspector"
          className="mt-2 flex flex-wrap gap-1"
        >
          {INSPECTOR_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={`rounded-[3px] border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${
                  active
                    ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                    : 'border-white/10 bg-[#151517] text-[#A9A5A0] hover:border-white/25 hover:text-[#F4F1EC]'
                }`}
              >
                {t.label}
                {t.id === 'efectos' && layer.fx.length > 0 && (
                  <span className="ml-1 ds-tabular text-[9px] opacity-90">({layer.fx.length})</span>
                )}
                {t.id === 'audio' && layer.audioReactivity?.enabled && (
                  <span
                    className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#50C878] align-middle"
                    aria-label="Audio reactivo activo"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="cv-scroll flex-1 space-y-3 overflow-y-auto p-2.5 min-h-0">
        {shaderError && (
          <div className="flex items-start gap-2 rounded-[3px] border border-[#FF4D4D]/60 bg-[#5E0B10]/50 p-2 text-[11px] text-[#F4F1EC]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF4D4D]" />
            <span className="break-words">{shaderError}</span>
          </div>
        )}

        {/* TAB 1: TRANSFORMAR */}
        {activeTab === 'transformar' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-[3px] border border-white/12 bg-[#151517] p-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateLayer({
                    transform: {
                      x: 0,
                      y: 0,
                      layerScale: 1,
                      contentScale: 1,
                      width: 1,
                      height: 1,
                      rotation: 0,
                      skewX: 0,
                      skewY: 0,
                      lockAspect: false,
                      showMeshGrid: layer.transform.showMeshGrid,
                      quad: undefined,
                    },
                    perspective: { ...layer.perspective, tiltX: 0, tiltY: 0, depth: 0 },
                  })
                }
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
              >
                <RotateCcw className="h-3 w-3 text-[#FF2A1A]" /> Restablecer
              </button>
              <button
                type="button"
                onClick={() =>
                  updateTransform({
                    x: 0,
                    y: 0,
                    layerScale: 1,
                    width: 1,
                    height: 1,
                    quad: undefined,
                  })
                }
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
              >
                <Maximize className="h-3 w-3 text-[#FF2A1A]" /> Ajustar
              </button>
              <button
                type="button"
                aria-pressed={Boolean(layer.transform.lockAspect)}
                onClick={() => updateTransform({ lockAspect: !layer.transform.lockAspect })}
                className={`rounded-[3px] border px-2 py-1 text-[10px] font-bold uppercase ${
                  layer.transform.lockAspect
                    ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                    : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0]'
                }`}
              >
                Proporción
              </button>
              <button
                type="button"
                aria-pressed={Boolean(layer.transform.showMeshGrid)}
                onClick={() => updateTransform({ showMeshGrid: !layer.transform.showMeshGrid })}
                className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[10px] font-bold uppercase ${
                  layer.transform.showMeshGrid
                    ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                    : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0]'
                }`}
              >
                <Grid3x3 className="h-3 w-3" /> Malla
              </button>
            </div>

            {/* Align Tools */}
            <div className="flex items-center justify-between gap-1 rounded-[3px] border border-white/12 bg-[#151517] p-1.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#A9A5A0]">
                Alinear
              </span>
              <div className="flex items-center gap-0.5">
                <button type="button" title="Izquierda" onClick={() => updateTransform({ x: -0.5, quad: undefined })} className="rounded p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"><AlignStartVertical className="h-3.5 w-3.5" /></button>
                <button type="button" title="Centro H" onClick={() => updateTransform({ x: 0, quad: undefined })} className="rounded p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"><AlignCenterVertical className="h-3.5 w-3.5" /></button>
                <button type="button" title="Derecha" onClick={() => updateTransform({ x: 0.5, quad: undefined })} className="rounded p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"><AlignEndVertical className="h-3.5 w-3.5" /></button>
                <button type="button" title="Arriba" onClick={() => updateTransform({ y: 0.5, quad: undefined })} className="rounded p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"><AlignStartHorizontal className="h-3.5 w-3.5" /></button>
                <button type="button" title="Centro V" onClick={() => updateTransform({ y: 0, quad: undefined })} className="rounded p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"><AlignCenterHorizontal className="h-3.5 w-3.5" /></button>
                <button type="button" title="Abajo" onClick={() => updateTransform({ y: -0.5, quad: undefined })} className="rounded p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-white"><AlignEndHorizontal className="h-3.5 w-3.5" /></button>
              </div>
            </div>

            {/* Numeric Sliders */}
            <div className="space-y-2 rounded-[3px] border border-white/12 bg-[#151517] p-2.5">
              {(
                [
                  { key: 'x', label: 'Posición X', min: -1.5, max: 1.5, step: 0.01, fallback: 0 },
                  { key: 'y', label: 'Posición Y', min: -1.5, max: 1.5, step: 0.01, fallback: 0 },
                  { key: 'width', label: 'Ancho (Width)', min: 0.1, max: 3, step: 0.01, fallback: 1 },
                  { key: 'height', label: 'Alto (Height)', min: 0.1, max: 3, step: 0.01, fallback: 1 },
                  { key: 'layerScale', label: 'Escala global', min: 0.1, max: 3, step: 0.01, fallback: 1 },
                  { key: 'rotation', label: 'Rotación (°)', min: -180, max: 180, step: 1, fallback: 0 },
                  { key: 'skewX', label: 'Inclinación X', min: -45, max: 45, step: 0.5, fallback: 0 },
                  { key: 'skewY', label: 'Inclinación Y', min: -45, max: 45, step: 0.5, fallback: 0 },
                ] as const
              ).map((field) => {
                const rawVal = Number(layer.transform[field.key] ?? field.fallback);
                return (
                  <label key={field.key} className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#A9A5A0]">{field.label}</span>
                      <span className="ds-tabular text-[#F4F1EC]">{rawVal.toFixed(field.step >= 1 ? 0 : 2)}</span>
                    </div>
                    <input
                      type="range"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={rawVal}
                      onChange={(ev) => {
                        const v = Number(ev.target.value);
                        if ((field.key === 'width' || field.key === 'height') && layer.transform.lockAspect) {
                          updateTransform({ width: v, height: v, quad: undefined });
                        } else {
                          updateTransform({ [field.key]: v, quad: undefined });
                        }
                      }}
                      className="cv-slider w-full"
                    />
                  </label>
                );
              })}

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#A9A5A0]">Profundidad 3D (Depth)</span>
                  <span className="ds-tabular text-[#F4F1EC]">{layer.perspective.depth.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={layer.perspective.depth}
                  onChange={(ev) =>
                    onUpdateLayer({
                      perspective: { ...layer.perspective, depth: Number(ev.target.value) },
                    })
                  }
                  className="cv-slider w-full"
                />
              </label>

              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span className="text-[10px] font-bold uppercase text-[#A9A5A0]">
                  Malla libre 4 esquinas
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateTransform({
                      quad: layer.transform.quad ? undefined : getDefaultQuad(),
                    })
                  }
                  className="ds-btn-secondary rounded-[2px] px-2 py-0.5 text-[10px] font-bold uppercase"
                >
                  {layer.transform.quad ? 'Quitar deformación' : 'Activar 4 esquinas'}
                </button>
              </div>
            </div>

            {isMediaLayer && (
              <div className="rounded-[3px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A5A0]">
                    Encaje de archivo
                  </span>
                  <div className="inline-flex rounded-[2px] border border-white/12 bg-[#070707] p-0.5">
                    {(['contain', 'cover'] as const).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        onClick={() => onUpdateLayer({ mediaFit: fit })}
                        className={`rounded-[2px] px-2 py-0.5 text-[10px] font-bold uppercase ${
                          (layer.mediaFit ?? 'contain') === fit
                            ? 'bg-[#A80D12] text-white'
                            : 'text-[#A9A5A0]'
                        }`}
                      >
                        {fit === 'contain' ? 'Contain' : 'Cover'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: APARIENCIA */}
        {activeTab === 'apariencia' && (
          <div className="space-y-3">
            {/* Media Preview & Replace */}
            {isMediaLayer && (
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#FF2A1A]">
                    Archivo multimedia sincronizado
                  </span>
                  {onReplaceLayerMedia && (
                    <button
                      type="button"
                      disabled={replacingMedia}
                      onClick={() => mediaInputRef.current?.click()}
                      className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase"
                    >
                      <Upload className="h-3 w-3 text-[#FF2A1A]" />
                      {replacingMedia ? 'Cargando...' : 'Reemplazar'}
                    </button>
                  )}
                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="image/*,video/*,.svg"
                    className="hidden"
                    onChange={async (ev) => {
                      const f = ev.target.files?.[0];
                      ev.target.value = '';
                      if (f && onReplaceLayerMedia) {
                        setReplacingMedia(true);
                        try {
                          await onReplaceLayerMedia(layer.id, f);
                        } finally {
                          setReplacingMedia(false);
                        }
                      }
                    }}
                  />
                </div>
                <div className="flex h-28 items-center justify-center overflow-hidden rounded-[3px] border border-white/10 bg-[#070707]">
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt={layer.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-[#A9A5A0]">
                      <ImageOff className="h-5 w-5" />
                      <span className="text-[10px]">Sin previsualización</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Text Layer Controls */}
            {layer.generator === 'text' && (
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A5A0]">
                    Texto en pantalla
                  </span>
                  <input
                    type="text"
                    value={layer.textConfig?.content ?? ''}
                    onChange={(ev) =>
                      onUpdateLayer({
                        textConfig: {
                          content: ev.target.value,
                          fontFamily: layer.textConfig?.fontFamily ?? TEXT_FONTS[0]!.value,
                          fontSize: layer.textConfig?.fontSize ?? 72,
                          align: layer.textConfig?.align ?? 'center',
                          bold: layer.textConfig?.bold ?? true,
                          italic: layer.textConfig?.italic ?? false,
                          color: layer.textConfig?.color ?? '#F4F1EC',
                          strokeColor: layer.textConfig?.strokeColor ?? '#070707',
                          strokeWidth: layer.textConfig?.strokeWidth ?? 2,
                        },
                      })
                    }
                    className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A5A0]">
                    Tipografía
                  </span>
                  <select
                    value={layer.textConfig?.fontFamily ?? TEXT_FONTS[0]!.value}
                    onChange={(ev) =>
                      onUpdateLayer({
                        textConfig: {
                          content: layer.textConfig?.content ?? 'WOW! STUDIO',
                          fontFamily: ev.target.value,
                          fontSize: layer.textConfig?.fontSize ?? 72,
                          align: layer.textConfig?.align ?? 'center',
                          bold: layer.textConfig?.bold ?? true,
                          italic: layer.textConfig?.italic ?? false,
                          color: layer.textConfig?.color ?? '#F4F1EC',
                          strokeColor: layer.textConfig?.strokeColor ?? '#070707',
                          strokeWidth: layer.textConfig?.strokeWidth ?? 2,
                        },
                      })
                    }
                    className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                  >
                    {TEXT_FONTS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {/* Global Apariencia + SDF Border Panel */}
            <AparienciaPanel
              generatorId={layer.generator}
              category={genMeta?.category ?? 'Geometría y Líneas'}
              layerLabel={layer.name}
              value={layer.apariencia}
              onChange={(nextApariencia) => onUpdateLayer({ apariencia: nextApariencia })}
            />

            {/* Palette Presets */}
            <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#A9A5A0]">
                Paletas rápidas
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYER_PALETTE_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      const cur = normalizeApariencia(
                        layer.apariencia,
                        layer.generator,
                        genMeta?.category ?? 'Geometría y Líneas',
                        layer.name,
                      );
                      onUpdateLayer({
                        palette: [...preset.colors],
                        apariencia: {
                          ...cur,
                          colorA: preset.colors[0] ?? cur.colorA,
                          colorB: preset.colors[1] ?? cur.colorB,
                          modoColor: 'degradadoLineal',
                          mezclaDegradado: cur.mezclaDegradado || 0.5,
                        },
                      });
                    }}
                    className="flex items-center justify-between gap-1 rounded-[3px] border border-white/10 bg-[#0D0D0F] px-2 py-1 text-left text-[10px] font-semibold text-[#F4F1EC] hover:border-[#FF2A1A]"
                  >
                    <span className="truncate">{preset.name}</span>
                    <span className="flex shrink-0 gap-0.5">
                      {preset.colors.slice(0, 3).map((c) => (
                        <span
                          key={c}
                          className="h-2.5 w-2.5 rounded-[1px]"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: EFECTOS */}
        {activeTab === 'efectos' && (
          <EffectsLibraryPanel
            fxList={layer.fx}
            favoriteFx={favoriteFx}
            presets={fxPresets}
            onChangeFx={(fx) => onUpdateLayer({ fx })}
            onToggleFavoriteFx={onToggleFavoriteFx}
            onSavePreset={onSaveFxPreset}
            onDeletePreset={onDeleteFxPreset}
          />
        )}

        {/* TAB 3B: AUDIO REACTIVITY */}
        {activeTab === 'audio' && (
          <AudioReactivityTab
            layer={layer}
            audioRef={audioRef}
            bpm={bpm}
            masterEnabled={audioMasterEnabled}
            customPresets={customAudioPresets}
            onChangeReactivity={(audioReactivity) => onUpdateLayer({ audioReactivity })}
            onSavePreset={(p) => onSaveAudioPreset?.(p)}
            onRenamePreset={(id, name) => onRenameAudioPreset?.(id, name)}
            onDuplicatePreset={(p) => onDuplicateAudioPreset?.(p)}
            onDeletePreset={(id) => onDeleteAudioPreset?.(id)}
            onImportPresets={(ps) => onImportAudioPresets?.(ps)}
          />
        )}

        {/* TAB 4: ANIMACIÓN */}
        {activeTab === 'animacion' && (
          <div className="space-y-2.5">
            {isPolygonLayer && (
              <PolygonInspectorSection
                config={layer.polygonConfig}
                onChange={(polygonConfig) => onUpdateLayer({ polygonConfig })}
                onDuplicate={() => onDuplicateLayer(layer.id)}
              />
            )}

            <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#FF2A1A]">
                Parámetros y Modulación en Tiempo Real
              </div>
              {PARAM_DEFS.map((p) => {
                const value = layer.params[p.key];
                const mod = layer.modulations[p.key];
                const isLearning = learningParamKey === p.key;
                return (
                  <div key={p.key} className="space-y-1 border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#F4F1EC]">{p.label}</span>
                      <span className="ds-tabular text-[#A9A5A0]">{value.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={p.min}
                      max={p.max}
                      step={p.step}
                      value={value}
                      onChange={(ev) =>
                        onUpdateLayer({
                          params: { ...layer.params, [p.key]: Number(ev.target.value) },
                        })
                      }
                      className="cv-slider w-full"
                    />
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Modulación para ${p.label}`}
                        value={mod?.source ?? 'none'}
                        onChange={(ev) =>
                          updateModulation(p.key, { source: ev.target.value as ModulationSource })
                        }
                        className="flex-1 rounded-[2px] border border-white/10 bg-[#070707] px-1.5 py-0.5 text-[10px] text-[#F4F1EC]"
                      >
                        {MODULATION_SOURCES.map((ms) => (
                          <option key={ms.id} value={ms.id}>
                            Mod: {ms.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => (isLearning ? onCancelMidiLearn() : onStartMidiLearn(p.key))}
                        className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          isLearning
                            ? 'border-[#FFB020] bg-[#FFB020]/20 text-[#FFB020]'
                            : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0] hover:text-white'
                        }`}
                      >
                        {isLearning ? 'Esperando CC...' : mod?.midiCC !== undefined ? `CC ${mod.midiCC}` : 'MIDI'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: 3D */}
        {activeTab === '3d' && (
          <div className="space-y-3">
            {is3DLayer ? (
              <Object3DInspectorSection
                config={layer.object3dConfig}
                onChange={(object3dConfig) => onUpdateLayer({ object3dConfig })}
              />
            ) : (
              <div className="rounded-[4px] border border-white/12 bg-[#151517] p-4 text-center space-y-2.5">
                <Box className="mx-auto h-6 w-6 text-[#FF2A1A]" />
                <p className="text-xs font-bold text-[#F4F1EC]">
                  Esta capa no es un Objeto 3D
                </p>
                <p className="text-[11px] text-[#A9A5A0]">
                  Selecciona una capa de tipo Objeto 3D o inserta una nueva para controlar modos Sólido, Wireframe, Aristas duras, Rayos X y subdivisiones.
                </p>
                <button
                  type="button"
                  onClick={() => onQuickAddGenerator('object3d')}
                  className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-3 py-1.5 text-[11px] font-bold uppercase"
                >
                  <Plus className="h-3.5 w-3.5" /> Insertar Objeto 3D
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: MEZCLA */}
        {activeTab === 'mezcla' && (
          <div className="space-y-3 rounded-[4px] border border-white/12 bg-[#151517] p-2.5">
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-[0.06em] text-[#A9A5A0]">
                  Intensidad / Opacidad
                </span>
                <span className="ds-tabular text-[#F4F1EC]">
                  {Math.round(layer.params.intensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.01}
                value={layer.params.intensity}
                onChange={(ev) =>
                  onUpdateLayer({
                    params: { ...layer.params, intensity: Number(ev.target.value) },
                  })
                }
                className="cv-slider w-full"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A5A0]">
                Modo de fusión (Blend Mode)
              </span>
              <select
                value={layer.blendMode}
                onChange={(ev) => onUpdateLayer({ blendMode: ev.target.value as BlendMode })}
                className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1.5 text-xs font-semibold text-[#F4F1EC]"
              >
                {BLEND_MODES.map((bm) => (
                  <option key={bm.id} value={bm.id}>
                    {bm.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                aria-pressed={layer.visible}
                onClick={() => onUpdateLayer({ visible: !layer.visible })}
                className={`rounded-[3px] border px-2 py-1.5 text-[11px] font-bold uppercase ${
                  layer.visible
                    ? 'border-[#50C878]/60 bg-[#50C878]/15 text-[#F4F1EC]'
                    : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0]'
                }`}
              >
                {layer.visible ? 'Visible: ON' : 'Visible: OFF'}
              </button>
              <button
                type="button"
                aria-pressed={Boolean(layer.locked)}
                onClick={() => onUpdateLayer({ locked: !layer.locked })}
                className={`rounded-[3px] border px-2 py-1.5 text-[11px] font-bold uppercase ${
                  layer.locked
                    ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                    : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0]'
                }`}
              >
                {layer.locked ? 'Bloqueada' : 'Desbloqueada'}
              </button>
              <button
                type="button"
                aria-pressed={layer.audioEnabled}
                onClick={() => onUpdateLayer({ audioEnabled: !layer.audioEnabled })}
                className={`col-span-2 rounded-[3px] border px-2 py-1.5 text-[11px] font-bold uppercase ${
                  layer.audioEnabled
                    ? 'border-[#FF2A1A]/60 bg-[#5E0B10]/50 text-[#F4F1EC]'
                    : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0]'
                }`}
              >
                Reactividad de audio de capa: {layer.audioEnabled ? 'ACTIVA' : 'SILENCIADA'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 7: AVANZADO */}
        {activeTab === 'avanzado' && (
          <div className="space-y-3">
            {isPolygonLayer && (
              <PolygonInspectorSection
                config={layer.polygonConfig}
                onChange={(polygonConfig) => onUpdateLayer({ polygonConfig })}
                onDuplicate={() => onDuplicateLayer(layer.id)}
              />
            )}

            <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#FF2A1A]">
                  <Sparkles className="h-3 w-3" /> Diagnóstico y Shader
                </span>
                <span className="ds-tabular text-[10px] text-[#A9A5A0]">ID: {layer.id}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px] text-[#A9A5A0]">
                <div>Generador: <strong className="text-[#F4F1EC]">{layer.generator}</strong></div>
                <div>Grupo: <strong className="text-[#F4F1EC]">{layer.groupId ?? 'Ninguno'}</strong></div>
              </div>
              {(layer.generator === 'custom' || expertMode) && (
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#A9A5A0]">
                    Código GLSL ES 1.00 (Fragment Shader)
                  </span>
                  <textarea
                    rows={8}
                    value={layer.customGlsl ?? ''}
                    onChange={(ev) => onUpdateLayer({ customGlsl: ev.target.value })}
                    placeholder="precision mediump float; ..."
                    className="w-full rounded-[3px] border border-white/12 bg-[#070707] p-2 font-mono text-[11px] text-[#F4F1EC]"
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onExportLayerJson(layer)}
                  className="ds-btn-secondary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                >
                  Exportar Capa JSON
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateLayer(layer.id)}
                  className="ds-btn-secondary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                >
                  Duplicar
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteLayer(layer.id)}
                  className="rounded-[3px] border border-[#FF4D4D]/50 bg-[#5E0B10]/60 px-2 py-1 text-[10px] font-bold uppercase text-[#FF4D4D] hover:bg-[#A80D12] hover:text-white"
                >
                  Eliminar capa
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
