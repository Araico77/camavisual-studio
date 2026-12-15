import { useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type {
  Layer,
  ModulationConfig,
  ModulationSource,
  PostFxId,
} from '../types/visuals';
import {
  GENERATOR_MAP,
  LAYER_PALETTE_PRESETS,
  MODULATION_SOURCES,
  POST_FX_LIST,
  POST_FX_MAP,
  TEXT_FONTS,
} from '../data/catalogs';
import { createPostFx } from '../data/defaultShow';
import { useModalA11y } from '../hooks/useModalA11y';

interface LayerEditorDrawerProps {
  layer: Layer | null;
  shaderError: string | null;
  learningParamKey: string | null;
  onStartMidiLearn: (paramKey: string) => void;
  onCancelMidiLearn: () => void;
  onUpdateLayer: (patch: Partial<Layer>) => void;
  onClose: () => void;
}

type DrawerTab = 'params' | 'transform' | 'fx';

const PARAM_DEFS: {
  key: keyof Layer['params'];
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: 'speed', label: 'Velocidad (Speed)', min: 0, max: 3, step: 0.01 },
  { key: 'scale', label: 'Escala (Scale)', min: 0.2, max: 4, step: 0.01 },
  { key: 'density', label: 'Densidad (Density)', min: 0.1, max: 2, step: 0.01 },
  { key: 'intensity', label: 'Intensidad (Intensity)', min: 0, max: 2, step: 0.01 },
  { key: 'distortion', label: 'Distorsión (Distortion)', min: 0, max: 2, step: 0.01 },
  { key: 'colorShift', label: 'Desfase Color (Color Shift)', min: 0, max: 1, step: 0.01 },
];

export function LayerEditorDrawer({
  layer,
  shaderError,
  learningParamKey,
  onStartMidiLearn,
  onCancelMidiLearn,
  onUpdateLayer,
  onClose,
}: LayerEditorDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('params');
  const [fontLoading, setFontLoading] = useState(false);
  const woffInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const drawerRef = useModalA11y(layer !== null, onClose);

  if (!layer) return null;

  const genMeta = GENERATOR_MAP[layer.generator];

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

  const handleUploadWoff2 = async (file: File) => {
    setFontLoading(true);
    try {
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      const familyName = `WOFF2: ${cleanName}`;
      const buf = await file.arrayBuffer();
      const face = new FontFace(familyName, buf);
      await face.load();
      document.fonts.add(face);
      onUpdateLayer({
        textConfig: {
          content: layer.textConfig?.content ?? 'CAMAVISUAL STUDIO',
          fontFamily: `"${familyName}", sans-serif`,
          fontSize: layer.textConfig?.fontSize ?? 96,
          align: layer.textConfig?.align ?? 'center',
          bold: layer.textConfig?.bold ?? true,
          italic: layer.textConfig?.italic ?? false,
          color: layer.textConfig?.color ?? '#F4F1EC',
          strokeColor: layer.textConfig?.strokeColor ?? '#FF2A1A',
          strokeWidth: layer.textConfig?.strokeWidth ?? 0,
          customFontName: familyName,
        },
      });
    } catch {
      window.alert('No se pudo cargar la fuente WOFF2 seleccionada.');
    } finally {
      setFontLoading(false);
    }
  };

  const handleUploadMedia = (file: File) => {
    const url = URL.createObjectURL(file);
    if (layer.generator === 'video') {
      onUpdateLayer({ videoUrl: url, mediaName: file.name });
    } else {
      onUpdateLayer({ mediaUrl: url, mediaName: file.name });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#070707]/80 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-drawer-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/12 bg-[#070707] px-4 py-3">
          <div className="min-w-0">
            <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FF2A1A]">
              MODULACIÓN · CAPA
            </span>
            <h2 id="cv-drawer-title" className="truncate text-sm font-extrabold uppercase tracking-[-0.01em] text-[#F4F1EC]">
              Editor de Capa · {layer.name}
            </h2>
            <p className="text-[11px] text-[#A9A5A0]">{genMeta?.label ?? layer.generator}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de capa"
            className="ds-btn-secondary rounded-[3px] p-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Name + Tabs */}
        <div className="border-b border-white/12 bg-[#0D0D0F] px-4 py-2.5 space-y-2.5">
          <label className="block">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
              Nombre de capa
            </span>
            <input
              type="text"
              value={layer.name}
              onChange={(ev) => onUpdateLayer({ name: ev.target.value })}
              className="mt-1 w-full rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-1.5 text-xs text-[#F4F1EC]"
            />
          </label>

          <div
            role="tablist"
            aria-label="Secciones del editor de capa"
            className="grid grid-cols-3 gap-1 rounded-[4px] border border-white/12 bg-[#070707] p-0.5"
          >
            {(
              [
                ['params', 'Parámetros'],
                ['transform', 'Transform'],
                ['fx', `FX (${layer.fx.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`rounded-[3px] py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                  tab === id
                    ? 'bg-[#A80D12] text-white border border-[#FF2A1A]'
                    : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="cv-scroll flex-1 space-y-4 overflow-y-auto p-4">
          {tab === 'params' && (
            <>
              {(layer.generator === 'image' || layer.generator === 'video') && (
                <section className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                    {layer.generator === 'video' ? 'Archivo de Vídeo (MP4 / WebM)' : 'Archivo de Imagen / Logo'}
                  </h3>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-[#A9A5A0]">
                      {layer.mediaName || 'Sin archivo cargado'}
                    </span>
                    <button
                      type="button"
                      onClick={() => mediaInputRef.current?.click()}
                      className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-bold uppercase"
                    >
                      <Upload className="h-3 w-3" aria-hidden="true" />
                      <span>Cargar</span>
                    </button>
                    <input
                      ref={mediaInputRef}
                      type="file"
                      accept={layer.generator === 'video' ? 'video/mp4,video/webm,video/*' : 'image/*'}
                      className="hidden"
                      onChange={(ev) => {
                        const f = ev.target.files?.[0];
                        if (f) handleUploadMedia(f);
                        ev.target.value = '';
                      }}
                    />
                  </div>
                </section>
              )}

              {layer.generator === 'text' && layer.textConfig && (
                <section className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                    Tipografía y Título
                  </h3>
                  <textarea
                    rows={2}
                    value={layer.textConfig.content}
                    onChange={(ev) =>
                      onUpdateLayer({
                        textConfig: { ...layer.textConfig!, content: ev.target.value },
                      })
                    }
                    className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2.5 py-1.5 text-xs text-[#F4F1EC]"
                    aria-label="Texto de la capa"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                        Fuente
                      </span>
                      <select
                        value={layer.textConfig.fontFamily}
                        onChange={(ev) =>
                          onUpdateLayer({
                            textConfig: { ...layer.textConfig!, fontFamily: ev.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                      >
                        {TEXT_FONTS.map((f) => (
                          <option key={f.label} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                        {layer.textConfig.customFontName && (
                          <option value={`"${layer.textConfig.customFontName}", sans-serif`}>
                            {layer.textConfig.customFontName}
                          </option>
                        )}
                      </select>
                    </label>
                    <div className="flex flex-col justify-end">
                      <button
                        type="button"
                        disabled={fontLoading}
                        onClick={() => woffInputRef.current?.click()}
                        className="ds-btn-secondary inline-flex items-center justify-center gap-1 rounded-[3px] px-2 py-1.5 text-[11px] font-bold uppercase disabled:opacity-40"
                      >
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>{fontLoading ? 'Cargando...' : 'Subir .WOFF2'}</span>
                      </button>
                      <input
                        ref={woffInputRef}
                        type="file"
                        accept=".woff2,.woff,.ttf,.otf"
                        className="hidden"
                        onChange={(ev) => {
                          const f = ev.target.files?.[0];
                          if (f) void handleUploadWoff2(f);
                          ev.target.value = '';
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 items-center">
                    <label className="text-[11px] text-[#A9A5A0]">
                      Tamaño ({layer.textConfig.fontSize}px)
                      <input
                        type="range"
                        min={16}
                        max={240}
                        value={layer.textConfig.fontSize}
                        onChange={(ev) =>
                          onUpdateLayer({
                            textConfig: { ...layer.textConfig!, fontSize: Number(ev.target.value) },
                          })
                        }
                        className="cv-slider w-full"
                      />
                    </label>
                    <select
                      aria-label="Alineación de texto"
                      value={layer.textConfig.align}
                      onChange={(ev) =>
                        onUpdateLayer({
                          textConfig: {
                            ...layer.textConfig!,
                            align: ev.target.value as 'left' | 'center' | 'right',
                          },
                        })
                      }
                      className="rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
                    >
                      <option value="left">Izquierda</option>
                      <option value="center">Centro</option>
                      <option value="right">Derecha</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={layer.textConfig.bold}
                        onClick={() =>
                          onUpdateLayer({
                            textConfig: { ...layer.textConfig!, bold: !layer.textConfig!.bold },
                          })
                        }
                        className={`rounded-[3px] border px-2 py-1 text-xs font-extrabold ${
                          layer.textConfig.bold
                            ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                            : 'border-white/12 bg-[#070707] text-[#A9A5A0]'
                        }`}
                      >
                        B
                      </button>
                      <input
                        type="color"
                        aria-label="Color de texto"
                        value={layer.textConfig.color}
                        onChange={(ev) =>
                          onUpdateLayer({
                            textConfig: { ...layer.textConfig!, color: ev.target.value },
                          })
                        }
                        className="h-7 w-8 cursor-pointer rounded-[2px] border border-white/12 bg-transparent"
                      />
                    </div>
                  </div>
                </section>
              )}

              {layer.generator === 'custom' && (
                <section className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                    Custom GLSL Fragment Shader
                  </h3>
                  <textarea
                    rows={10}
                    spellCheck={false}
                    value={layer.customGlsl ?? ''}
                    onChange={(ev) => onUpdateLayer({ customGlsl: ev.target.value })}
                    className="w-full rounded-[3px] border border-white/12 bg-[#070707] p-2 ds-tabular text-xs leading-relaxed text-[#F4F1EC]"
                    aria-label="Editor GLSL"
                  />
                  {shaderError && (
                    <div
                      role="alert"
                      className="rounded-[3px] border border-[#FF4D4D] bg-[#5E0B10]/80 p-2 text-xs text-[#F4F1EC]"
                    >
                      {shaderError}
                    </div>
                  )}
                </section>
              )}

              {/* Modulated Parameter Sliders */}
              <section className="space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
                  Parámetros · Audio / LFO / MIDI / Gestos
                </h3>
                {PARAM_DEFS.map((def) => {
                  const mod = layer.modulations[def.key] ?? {
                    source: 'none' as ModulationSource,
                    depth: 0.5,
                    smooth: 0.5,
                    lfoSpeed: 1,
                  };
                  const isLearning = learningParamKey === def.key;

                  return (
                    <div
                      key={def.key}
                      className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#F4F1EC]">{def.label}</span>
                        <span className="ds-tabular text-[#F4F1EC]">{layer.params[def.key].toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={def.min}
                        max={def.max}
                        step={def.step}
                        value={layer.params[def.key]}
                        onChange={(ev) =>
                          onUpdateLayer({
                            params: { ...layer.params, [def.key]: Number(ev.target.value) },
                          })
                        }
                        aria-label={def.label}
                        className="cv-slider w-full"
                      />

                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label={`Fuente de modulación para ${def.label}`}
                          value={mod.source}
                          onChange={(ev) =>
                            updateModulation(def.key, {
                              source: ev.target.value as ModulationSource,
                            })
                          }
                          className="flex-1 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-[11px] text-[#F4F1EC]"
                        >
                          {MODULATION_SOURCES.map((ms) => (
                            <option key={ms.id} value={ms.id}>
                              {ms.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => (isLearning ? onCancelMidiLearn() : onStartMidiLearn(def.key))}
                          className={`rounded-[3px] border px-2 py-1 ds-tabular text-[11px] font-bold uppercase transition-colors ${
                            isLearning
                              ? 'border-[#FFB020] bg-[#FFB020]/20 text-[#FFB020] animate-pulse'
                              : mod.midiCC !== undefined
                                ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                                : 'border-white/12 bg-[#070707] text-[#A9A5A0] hover:border-[#FF2A1A] hover:text-[#F4F1EC]'
                          }`}
                        >
                          {isLearning
                            ? 'Move CC...'
                            : mod.midiCC !== undefined
                              ? `CC ${mod.midiCC}`
                              : 'MIDI'}
                        </button>
                      </div>

                      {mod.source !== 'none' && (
                        <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-[#A9A5A0]">
                          <label>
                            Mod Depth ({Math.round(mod.depth * 100)}%)
                            <input
                              type="range"
                              min={-1}
                              max={1}
                              step={0.05}
                              value={mod.depth}
                              onChange={(ev) => updateModulation(def.key, { depth: Number(ev.target.value) })}
                              className="cv-slider w-full"
                            />
                          </label>
                          <label>
                            Smooth ({Math.round(mod.smooth * 100)}%)
                            <input
                              type="range"
                              min={0}
                              max={0.95}
                              step={0.05}
                              value={mod.smooth}
                              onChange={(ev) => updateModulation(def.key, { smooth: Number(ev.target.value) })}
                              className="cv-slider w-full"
                            />
                          </label>
                          <label>
                            LFO Speed ({mod.lfoSpeed.toFixed(1)}x)
                            <input
                              type="range"
                              min={0.1}
                              max={8}
                              step={0.1}
                              value={mod.lfoSpeed}
                              onChange={(ev) => updateModulation(def.key, { lfoSpeed: Number(ev.target.value) })}
                              className="cv-slider w-full"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>

              {/* Color Dinámico & Paletas */}
              <section className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                    Color Dinámico y Paleta
                  </h3>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#A9A5A0]">
                    <input
                      type="checkbox"
                      checked={layer.dynamicColor}
                      onChange={(ev) => onUpdateLayer({ dynamicColor: ev.target.checked })}
                      className="accent-[#FF2A1A]"
                    />
                    <span>Color Dinámico</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  {layer.palette.slice(0, 4).map((hex, i) => (
                    <input
                      key={i}
                      type="color"
                      aria-label={`Color ${i + 1} de paleta`}
                      value={hex}
                      onChange={(ev) => {
                        const next = [...layer.palette];
                        next[i] = ev.target.value;
                        onUpdateLayer({ palette: next });
                      }}
                      className="h-7 flex-1 cursor-pointer rounded-[2px] border border-white/12 bg-transparent"
                    />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {LAYER_PALETTE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => onUpdateLayer({ palette: [...preset.colors] })}
                      className="flex items-center justify-between gap-1.5 rounded-[3px] border border-white/12 bg-[#0D0D0F] px-2 py-1 text-[11px] text-[#A9A5A0] hover:border-[#FF2A1A]/60 hover:text-[#F4F1EC] transition-colors"
                    >
                      <span className="truncate">{preset.name}</span>
                      <span className="flex shrink-0 gap-0.5">
                        {preset.colors.slice(0, 4).map((c) => (
                          <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c }} />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Perspectiva y Opacidad */}
              <section className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                  Perspectiva y Opacidad
                </h3>
                {(
                  [
                    ['opacity', 'Opacidad', 0, 1, 0.01],
                    ['tiltX', 'Inclinación X (°)', -45, 45, 1],
                    ['tiltY', 'Inclinación Y (°)', -45, 45, 1],
                    ['depth', 'Profundidad', 0, 1, 0.01],
                  ] as const
                ).map(([key, label, min, max, step]) => (
                  <label key={key} className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#A9A5A0]">{label}</span>
                      <span className="ds-tabular text-[#F4F1EC]">
                        {key === 'opacity' || key === 'depth'
                          ? `${Math.round(layer.perspective[key] * 100)}%`
                          : `${layer.perspective[key]}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={layer.perspective[key]}
                      onChange={(ev) =>
                        onUpdateLayer({
                          perspective: { ...layer.perspective, [key]: Number(ev.target.value) },
                        })
                      }
                      className="cv-slider w-full"
                    />
                  </label>
                ))}
              </section>
            </>
          )}

          {tab === 'transform' && (
            <section className="space-y-3 rounded-[4px] border border-white/12 bg-[#151517] p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                  Transformación Espacial
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayer({
                      transform: { x: 0, y: 0, layerScale: 1, contentScale: 1, rotation: 0 },
                    })
                  }
                  className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              {(
                [
                  ['x', 'Pos X', -1, 1, 0.01],
                  ['y', 'Pos Y', -1, 1, 0.01],
                  ['layerScale', 'Escala Capa', 0.1, 3, 0.01],
                  ['contentScale', 'Escala Contenido', 0.1, 3, 0.01],
                  ['rotation', 'Rotation (°)', -180, 180, 1],
                ] as const
              ).map(([key, label, min, max, step]) => (
                <label key={key} className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A9A5A0]">{label}</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {key === 'rotation'
                        ? `${layer.transform[key]}°`
                        : layer.transform[key].toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={layer.transform[key]}
                    onChange={(ev) =>
                      onUpdateLayer({
                        transform: { ...layer.transform, [key]: Number(ev.target.value) },
                      })
                    }
                    className="cv-slider w-full"
                  />
                </label>
              ))}
            </section>
          )}

          {tab === 'fx' && (
            <section className="space-y-3">
              <select
                aria-label="Añadir Post-FX a la capa"
                value=""
                onChange={(ev) => {
                  if (ev.target.value) {
                    onUpdateLayer({
                      fx: [...layer.fx, createPostFx(ev.target.value as PostFxId)],
                    });
                  }
                }}
                className="w-full rounded-[3px] border border-[#FF2A1A] bg-[#A80D12] px-2.5 py-2 text-xs font-bold uppercase tracking-[0.06em] text-white"
              >
                <option value="">+ Añadir FX (22 efectos disponibles)</option>
                {POST_FX_LIST.map((fx) => (
                  <option key={fx.id} value={fx.id}>
                    {fx.label}
                  </option>
                ))}
              </select>

              {layer.fx.length === 0 ? (
                <div className="rounded-[4px] border border-dashed border-white/15 bg-[#070707] p-5 text-center text-xs text-[#A9A5A0]">
                  <Plus className="mx-auto mb-1.5 h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
                  Esta capa aún no tiene Post-FX aplicados.
                </div>
              ) : (
                layer.fx.map((fx) => {
                  const meta = POST_FX_MAP[fx.type];
                  return (
                    <div
                      key={fx.id}
                      className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#F4F1EC]">
                          <input
                            type="checkbox"
                            checked={fx.enabled}
                            className="accent-[#FF2A1A]"
                            onChange={(ev) =>
                              onUpdateLayer({
                                fx: layer.fx.map((item) =>
                                  item.id === fx.id ? { ...item, enabled: ev.target.checked } : item,
                                ),
                              })
                            }
                          />
                          <span>{meta?.label ?? fx.type}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLayer({
                              fx: layer.fx.filter((item) => item.id !== fx.id),
                            })
                          }
                          aria-label={`Eliminar FX ${meta?.label ?? fx.type}`}
                          className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {(
                        [
                          ['amount', 'Mezcla / Intensidad'],
                          ['paramA', meta?.paramALabel ?? 'Parámetro A'],
                          ['paramB', meta?.paramBLabel ?? 'Parámetro B'],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field} className="block space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-[#A9A5A0]">{label}</span>
                            <span className="ds-tabular text-[#F4F1EC]">{Math.round(fx[field] * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={fx[field]}
                            onChange={(ev) =>
                              onUpdateLayer({
                                fx: layer.fx.map((item) =>
                                  item.id === fx.id ? { ...item, [field]: Number(ev.target.value) } : item,
                                ),
                              })
                            }
                            className="cv-slider w-full"
                          />
                        </label>
                      ))}
                    </div>
                  );
                })
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
