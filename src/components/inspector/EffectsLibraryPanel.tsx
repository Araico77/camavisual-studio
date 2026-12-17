import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  Copy,
  Flag,
  GripVertical,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BlendMode,
  FlagFxConfig,
  FxCategory,
  FxPreset,
  PostFxId,
  PostFxInstance,
  PostFxMeta,
} from '../../types/visuals';
import {
  BLEND_MODES,
  EFFECTS_CATALOG,
  EFFECTS_MAP,
  FX_CATEGORIES,
  createDefaultFlagConfig,
} from '../../data/catalogs';
import { createId, createPostFx } from '../../data/defaultShow';

interface EffectsLibraryPanelProps {
  fxList: PostFxInstance[];
  favoriteFx: PostFxId[];
  presets: FxPreset[];
  onChangeFx: (next: PostFxInstance[]) => void;
  onToggleFavoriteFx: (id: PostFxId) => void;
  onSavePreset: (preset: FxPreset) => void;
  onDeletePreset: (presetId: string) => void;
}

type FilterCategory = 'all' | 'Favoritos' | FxCategory;

function AnimatedFxThumb({ meta }: { meta: PostFxMeta }) {
  const kind = meta.kind;
  let inner: React.ReactNode;

  if (meta.id === 'flagWave') {
    inner = (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0708]">
        <div className="h-7 w-0.5 bg-[#A9A5A0]" />
        <div className="fx-thumb-flag h-6 w-11 rounded-r-[2px] bg-[linear-gradient(110deg,#FF2A1A_0%,#A80D12_38%,#F4F1EC_54%,#FF2A1A_72%,#5E0B10_100%)] shadow-[0_0_8px_rgba(255,42,26,0.45)]" />
      </div>
    );
  } else if (kind === 'light') {
    inner = (
      <div className="relative h-full w-full overflow-hidden bg-[#090708]">
        <div className="fx-thumb-pulse absolute inset-0 bg-[radial-gradient(circle_at_35%_45%,rgba(255,95,40,0.9),rgba(255,42,26,0.35)_45%,transparent_75%)]" />
        <div className="fx-thumb-slide absolute inset-y-3 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#F4F1EC] to-transparent opacity-80" />
      </div>
    );
  } else if (kind === 'glitch') {
    inner = (
      <div className="relative flex h-full w-full flex-col justify-center gap-1 overflow-hidden bg-[#070707] px-2">
        <div className="fx-thumb-glitch-a h-1.5 w-3/4 bg-[#FF2A1A]" />
        <div className="fx-thumb-glitch-b h-1.5 w-2/3 self-end bg-[#00F5FF]" />
        <div className="fx-thumb-glitch-a h-1 w-1/2 bg-[#F4F1EC]/85" />
      </div>
    );
  } else if (kind === 'retro') {
    inner = (
      <div className="relative h-full w-full overflow-hidden bg-[linear-gradient(180deg,#1F1412,#0D0D0F)]">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.1)_0px,rgba(255,255,255,0.1)_1px,transparent_1px,transparent_3px)]" />
        <div className="fx-thumb-scan absolute inset-x-0 h-2 bg-[#FF2A1A]/35" />
      </div>
    );
  } else if (kind === 'particles' || kind === 'nature') {
    inner = (
      <div className="relative h-full w-full overflow-hidden bg-[radial-gradient(circle_at_50%_70%,rgba(168,13,18,0.45),#070707)]">
        <span className="fx-thumb-float absolute top-2 left-3 h-1.5 w-1.5 rounded-full bg-[#FF2A1A]" />
        <span className="fx-thumb-float-2 absolute top-4 left-8 h-1 w-1 rounded-full bg-[#F4F1EC]" />
        <span className="fx-thumb-float absolute bottom-2 right-4 h-2 w-2 rounded-full bg-[#FFB020]/80" />
        <span className="fx-thumb-float-2 absolute top-3 right-8 h-1.5 w-1.5 rounded-full bg-[#FF2A1A]/75" />
      </div>
    );
  } else if (kind === 'audio') {
    inner = (
      <div className="flex h-full w-full items-end justify-center gap-1 bg-[#070707] px-3 py-2">
        <span className="fx-thumb-bar1 w-1.5 rounded-t-[1px] bg-[#FF2A1A]" />
        <span className="fx-thumb-bar2 w-1.5 rounded-t-[1px] bg-[#F4F1EC]" />
        <span className="fx-thumb-bar1 w-1.5 rounded-t-[1px] bg-[#FF2A1A]" />
        <span className="fx-thumb-bar2 w-1.5 rounded-t-[1px] bg-[#FFB020]" />
        <span className="fx-thumb-bar1 w-1.5 rounded-t-[1px] bg-[#A80D12]" />
      </div>
    );
  } else if (kind === 'motion' || kind === 'camera') {
    inner = (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#08080A]">
        <div className="fx-thumb-orbit h-6 w-8 rounded-[2px] border border-[#FF2A1A] bg-[#FF2A1A]/15" />
      </div>
    );
  } else if (kind === 'blur') {
    inner = (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#070707]">
        <div className="fx-thumb-pulse h-7 w-7 rounded-full bg-[#FF2A1A]/70 blur-[5px]" />
        <div className="absolute h-4 w-4 rounded-full bg-[#F4F1EC]/70 blur-[3px]" />
      </div>
    );
  } else if (kind === 'color' || kind === 'basic') {
    inner = (
      <div className="fx-thumb-hue h-full w-full bg-[linear-gradient(125deg,#A80D12_0%,#FF2A1A_35%,#FFB020_70%,#00F5FF_100%)] opacity-85" />
    );
  } else if (kind === 'stylize' || kind === 'texture') {
    inner = (
      <div className="relative h-full w-full overflow-hidden bg-[#09090B]">
        <div className="absolute inset-0 bg-[radial-gradient(#FF2A1A_1px,transparent_1px)] [background-size:6px_6px] opacity-55" />
        <div className="fx-thumb-slide absolute inset-y-0 w-4 bg-gradient-to-r from-transparent via-[#F4F1EC]/25 to-transparent" />
      </div>
    );
  } else {
    inner = (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#18080A,#070707)]">
        <div className="fx-thumb-pulse h-5 w-10 rounded-[2px] border border-[#FF2A1A]/80 bg-[#A80D12]/35" />
      </div>
    );
  }

  return (
    <div className="relative h-11 w-full overflow-hidden rounded-[2px] border border-white/10">
      {inner}
      <span className="pointer-events-none absolute right-1 bottom-0.5 rounded-[2px] bg-[#070707]/85 px-1 text-[8px] font-bold uppercase tracking-[0.06em] text-[#A9A5A0]">
        {meta.category}
      </span>
    </div>
  );
}

export function EffectsLibraryPanel({
  fxList,
  favoriteFx,
  presets,
  onChangeFx,
  onToggleFavoriteFx,
  onSavePreset,
  onDeletePreset,
}: EffectsLibraryPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('all');
  const [search, setSearch] = useState('');
  const [presetName, setPresetName] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const activeTypeSet = useMemo(() => new Set(fxList.map((f) => f.type)), [fxList]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EFFECTS_CATALOG.filter((fx) => {
      if (selectedCategory === 'Favoritos' && !favoriteFx.includes(fx.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'Favoritos' &&
        fx.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        fx.label.toLowerCase().includes(q) ||
        fx.category.toLowerCase().includes(q) ||
        fx.id.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, search, favoriteFx]);

  const addEffect = (type: PostFxId) => {
    onChangeFx([...fxList, createPostFx(type)]);
  };

  const removeEffectById = (fxId: string) => {
    onChangeFx(fxList.filter((item) => item.id !== fxId));
  };

  const removeAllOfType = (type: PostFxId) => {
    onChangeFx(fxList.filter((item) => item.type !== type));
  };

  const updateEffect = (fxId: string, patch: Partial<PostFxInstance>) => {
    onChangeFx(fxList.map((item) => (item.id === fxId ? { ...item, ...patch } : item)));
  };

  const updateFlagConfig = (fx: PostFxInstance, patch: Partial<FlagFxConfig>) => {
    const merged: FlagFxConfig = { ...createDefaultFlagConfig(), ...(fx.flagConfig ?? {}), ...patch };
    updateEffect(fx.id, { flagConfig: merged });
  };

  const duplicateEffect = (fx: PostFxInstance) => {
    const copy: PostFxInstance = {
      ...structuredClone(fx),
      id: createId('fx'),
    };
    const idx = fxList.findIndex((x) => x.id === fx.id);
    const next = [...fxList];
    next.splice(idx + 1, 0, copy);
    onChangeFx(next);
  };

  const resetEffect = (fx: PostFxInstance) => {
    const fresh = createPostFx(fx.type, { id: fx.id });
    onChangeFx(fxList.map((item) => (item.id === fx.id ? fresh : item)));
  };

  const reorderFx = (from: number, to: number) => {
    if (from === to || to < 0 || to >= fxList.length) return;
    const next = [...fxList];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    onChangeFx(next);
  };

  const handleSavePreset = () => {
    if (fxList.length === 0) return;
    const name = presetName.trim() || `Preset FX (${fxList.length})`;
    onSavePreset({
      id: createId('fxp'),
      name,
      fx: fxList.map(({ id: _omit, ...rest }) => structuredClone(rest)),
      createdAt: Date.now(),
    });
    setPresetName('');
  };

  const applyPreset = (preset: FxPreset) => {
    onChangeFx(
      preset.fx.map((item) => ({
        ...structuredClone(item),
        id: createId('fx'),
      })),
    );
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: EFFECTS_CATALOG.length,
      Favoritos: favoriteFx.length,
    };
    for (const c of FX_CATEGORIES) {
      map[c] = EFFECTS_CATALOG.filter((fx) => fx.category === c).length;
    }
    return map;
  }, [favoriteFx.length]);

  return (
    <div lang="es" className="space-y-4">
      {/* 1. Active FX Stack */}
      <section aria-label="Pila de efectos aplicados" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F4F1EC]">
              PILA ACTIVA ({fxList.length})
            </h3>
          </div>
          {fxList.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeFx([])}
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase hover:border-[#FF4D4D] hover:text-[#FF4D4D]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Restablecer pila</span>
            </button>
          )}
        </div>

        {/* Save / Apply Presets */}
        <div className="rounded-[4px] border border-white/12 bg-[#070707] p-2 space-y-2">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={presetName}
              onChange={(ev) => setPresetName(ev.target.value)}
              placeholder="Nombre del preset de efectos..."
              aria-label="Nombre del preset de efectos"
              className="flex-1 rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] text-[#F4F1EC] placeholder:text-[#A9A5A0]/60"
            />
            <button
              type="button"
              disabled={fxList.length === 0}
              onClick={handleSavePreset}
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase disabled:opacity-40"
            >
              <BookmarkPlus className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
              <span>Guardar preset</span>
            </button>
          </div>
          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {presets.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1 rounded-[2px] border border-[#A80D12]/80 bg-[#151517] px-1.5 py-0.5 text-[10px] font-bold text-[#F4F1EC]"
                >
                  <button
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="hover:text-[#FF2A1A]"
                    title={`Aplicar preset «${p.name}» (${p.fx.length} FX)`}
                  >
                    {p.name} ({p.fx.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(p.id)}
                    aria-label={`Eliminar preset ${p.name}`}
                    className="text-[#A9A5A0] hover:text-[#FF4D4D]"
                  >
                    <X className="h-2.5 w-2.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {fxList.length === 0 ? (
          <div className="rounded-[4px] border border-dashed border-white/15 bg-[#070707] p-4 text-center text-xs text-[#A9A5A0]">
            Sin efectos aplicados. Elige cualquier efecto de las 18 categorías abajo para apilarlo en tiempo real.
          </div>
        ) : (
          <div className="space-y-2.5">
            {fxList.map((fx, index) => {
              const meta = EFFECTS_MAP[fx.type];
              const isFlag = fx.type === 'flagWave';
              const flagCfg = isFlag ? { ...createDefaultFlagConfig(), ...(fx.flagConfig ?? {}) } : null;

              return (
                <div
                  key={fx.id}
                  draggable
                  onDragStart={() => setDragIdx(index)}
                  onDragOver={(ev) => ev.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== index) reorderFx(dragIdx, index);
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  className="rounded-[4px] border border-[#A80D12]/60 bg-[#151517] p-2.5 space-y-2.5"
                >
                  {/* Row Header */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-white/10 pb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-[#A9A5A0]/60" aria-hidden="true" />
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#F4F1EC] truncate">
                        <input
                          type="checkbox"
                          checked={fx.enabled}
                          className="accent-[#FF2A1A]"
                          onChange={(ev) => updateEffect(fx.id, { enabled: ev.target.checked })}
                        />
                        {isFlag && <Flag className="h-3.5 w-3.5 text-[#FF2A1A] shrink-0" aria-hidden="true" />}
                        <span className="truncate">{meta?.label ?? fx.type}</span>
                      </label>
                      {meta && (
                        <span className="rounded-[2px] border border-white/12 bg-[#070707] px-1 py-0.5 text-[9px] font-bold uppercase text-[#A9A5A0]">
                          {meta.category}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => reorderFx(index, index - 1)}
                        aria-label={`Subir efecto ${meta?.label ?? fx.type}`}
                        className="ds-btn-secondary rounded-[2px] p-1 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={index === fxList.length - 1}
                        onClick={() => reorderFx(index, index + 1)}
                        aria-label={`Bajar efecto ${meta?.label ?? fx.type}`}
                        className="ds-btn-secondary rounded-[2px] p-1 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateEffect(fx)}
                        aria-label={`Duplicar efecto ${meta?.label ?? fx.type}`}
                        title="Duplicar efecto"
                        className="ds-btn-secondary rounded-[2px] p-1"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resetEffect(fx)}
                        aria-label={`Restablecer efecto ${meta?.label ?? fx.type}`}
                        title="Restablecer parámetros"
                        className="ds-btn-secondary rounded-[2px] p-1"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEffectById(fx.id)}
                        aria-label={`Quitar efecto ${meta?.label ?? fx.type}`}
                        title="Quitar efecto"
                        className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Universal controls: Intensity, Speed, Blend Mode */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#A9A5A0]">Intensidad</span>
                        <span className="ds-tabular text-[#F4F1EC]">{Math.round(fx.amount * 100)} %</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={fx.amount}
                        onChange={(ev) => updateEffect(fx.id, { amount: Number(ev.target.value) })}
                        className="cv-slider w-full"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#A9A5A0]">Velocidad</span>
                        <span className="ds-tabular text-[#F4F1EC]">{(fx.speed ?? 1).toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={4}
                        step={0.05}
                        value={fx.speed ?? 1}
                        onChange={(ev) => updateEffect(fx.id, { speed: Number(ev.target.value) })}
                        className="cv-slider w-full"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="block text-[10px] text-[#A9A5A0]">Modo de fusión</span>
                      <select
                        aria-label={`Modo de fusión de ${meta?.label ?? fx.type}`}
                        value={fx.blendMode ?? 'normal'}
                        onChange={(ev) => updateEffect(fx.id, { blendMode: ev.target.value as BlendMode })}
                        className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-1.5 py-1 text-[11px] text-[#F4F1EC]"
                      >
                        {BLEND_MODES.map((bm) => (
                          <option key={bm.id} value={bm.id}>
                            {bm.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Specialized 9-parameter 3D Cloth Flag Controls OR Generic Param A/B */}
                  {isFlag && flagCfg ? (
                    <div className="space-y-2 rounded-[3px] border border-[#FF2A1A]/35 bg-[#0D0D0F] p-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#FF2A1A]">
                          FÍSICA DE BANDERA 3D · MÁSTIL FIJO (SIN DUPLICADO)
                        </span>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateFlagConfig(fx, {
                                windStrength: 0.55,
                                windDirection: 0,
                                speed: 0.9,
                                turbulence: 0.2,
                                amplitude: 0.4,
                                folds: 2,
                              })
                            }
                            className="ds-btn-secondary rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          >
                            Viento suave
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateFlagConfig(fx, {
                                windStrength: 1.65,
                                windDirection: 0,
                                speed: 2.1,
                                turbulence: 0.65,
                                amplitude: 0.8,
                                folds: 4,
                              })
                            }
                            className="ds-btn-secondary rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          >
                            Viento fuerte
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateFlagConfig(fx, {
                                windStrength: 1.25,
                                windDirection: 28,
                                speed: 1.4,
                                turbulence: 0.45,
                                amplitude: 0.6,
                                folds: 3,
                              })
                            }
                            className="ds-btn-secondary rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          >
                            Lateral
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            ['windStrength', 'Fuerza viento', 0, 2, 0.05, `${Math.round(flagCfg.windStrength * 100)} %`],
                            ['windDirection', 'Dirección viento', -180, 180, 1, `${Math.round(flagCfg.windDirection)}°`],
                            ['speed', 'Velocidad tela', 0.1, 4, 0.05, `${flagCfg.speed.toFixed(2)}x`],
                            ['turbulence', 'Turbulencia', 0, 1, 0.02, `${Math.round(flagCfg.turbulence * 100)} %`],
                            ['stiffness', 'Rigidez tela', 0, 1, 0.02, `${Math.round(flagCfg.stiffness * 100)} %`],
                            ['amplitude', 'Amplitud', 0, 1, 0.02, `${Math.round(flagCfg.amplitude * 100)} %`],
                            ['frequency', 'Frecuencia', 0.5, 4, 0.05, flagCfg.frequency.toFixed(2)],
                            ['damping', 'Damping', 0, 1, 0.02, `${Math.round(flagCfg.damping * 100)} %`],
                            ['folds', 'Pliegues', 1, 8, 1, `${Math.round(flagCfg.folds)}`],
                          ] as const
                        ).map(([key, label, min, max, step, display]) => (
                          <label key={key} className="block space-y-0.5">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-[#A9A5A0]">{label}</span>
                              <span className="ds-tabular text-[#F4F1EC]">{display}</span>
                            </div>
                            <input
                              type="range"
                              aria-label={label}
                              min={min}
                              max={max}
                              step={step}
                              value={flagCfg[key]}
                              onChange={(ev) =>
                                updateFlagConfig(fx, { [key]: Number(ev.target.value) })
                              }
                              className="cv-slider w-full"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['paramA', meta?.paramALabel ?? 'Parámetro A'],
                          ['paramB', meta?.paramBLabel ?? 'Parámetro B'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-[#A9A5A0]">{label}</span>
                            <span className="ds-tabular text-[#F4F1EC]">{Math.round(fx[key] * 100)} %</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={fx[key]}
                            onChange={(ev) => updateEffect(fx.id, { [key]: Number(ev.target.value) })}
                            className="cv-slider w-full"
                          />
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. 18-Category Effects Browser */}
      <section aria-label="Biblioteca de efectos por categorías" className="space-y-2.5 border-t border-white/12 pt-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
            BIBLIOTECA DE EFECTOS ({EFFECTS_CATALOG.length} · 18 CATEGORÍAS)
          </h3>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A9A5A0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(ev) => setSearch(ev.target.value)}
            placeholder="Buscar efecto (ej. bandera, bloom, VHS, lluvia, audio...)"
            aria-label="Buscar efecto"
            className="w-full rounded-[3px] border border-white/12 bg-[#070707] py-1.5 pr-3 pl-8 text-xs text-[#F4F1EC] placeholder:text-[#A9A5A0]/65"
          />
        </div>

        {/* 18 Category Pills (All + Favoritos + 17 Categories) */}
        <div
          role="tablist"
          aria-label="Categorías de efectos"
          className="flex flex-wrap gap-1 rounded-[4px] border border-white/10 bg-[#070707] p-1.5"
        >
          {(['all', 'Favoritos', ...FX_CATEGORIES] as FilterCategory[]).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.05em] transition-colors ${
                  active
                    ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                    : 'border-white/10 bg-[#151517] text-[#A9A5A0] hover:border-[#FF2A1A]/50 hover:text-[#F4F1EC]'
                }`}
              >
                {cat === 'Favoritos' && <Star className="h-2.5 w-2.5 text-[#FFB020]" aria-hidden="true" />}
                <span>{cat === 'all' ? 'Todos' : cat}</span>
                <span className="ds-tabular opacity-75">({categoryCounts[cat] ?? 0})</span>
              </button>
            );
          })}
        </div>

        {/* Effects Cards Grid with Animated Thumbnails */}
        {filteredCatalog.length === 0 ? (
          <div className="rounded-[4px] border border-dashed border-white/15 bg-[#070707] p-5 text-center text-xs text-[#A9A5A0]">
            {selectedCategory === 'Favoritos' && !search.trim()
              ? 'Aún no tienes efectos favoritos. Pulsa la estrella en cualquier efecto.'
              : `No se encontraron efectos para «${search.trim()}».`}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filteredCatalog.map((meta) => {
              const isApplied = activeTypeSet.has(meta.id);
              const isFav = favoriteFx.includes(meta.id);
              return (
                <article
                  key={meta.id}
                  className={`flex flex-col justify-between gap-1.5 rounded-[4px] border p-2 transition-colors ${
                    isApplied
                      ? 'border-[#FF2A1A] bg-[#1C1214]'
                      : 'border-white/12 bg-[#151517] hover:border-[#FF2A1A]/60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="relative">
                      <AnimatedFxThumb meta={meta} />
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteFx(meta.id)}
                        aria-label={
                          isFav
                            ? `Quitar ${meta.label} de favoritos`
                            : `Añadir ${meta.label} a favoritos`
                        }
                        className={`absolute top-1 left-1 rounded-[2px] bg-[#070707]/85 p-0.5 transition-colors ${
                          isFav ? 'text-[#FFB020]' : 'text-[#A9A5A0] hover:text-[#FFB020]'
                        }`}
                      >
                        <Star className={`h-3 w-3 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="truncate text-[11px] font-bold uppercase tracking-[0.02em] text-[#F4F1EC]">
                      {meta.label}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => addEffect(meta.id)}
                      className="ds-btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-[2px] px-1.5 py-1 text-[10px] font-bold uppercase"
                    >
                      {isApplied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Plus className="h-3 w-3" aria-hidden="true" />}
                      <span>{isApplied ? 'Apilar +' : 'Aplicar'}</span>
                    </button>
                    {isApplied && (
                      <button
                        type="button"
                        onClick={() => removeAllOfType(meta.id)}
                        aria-label={`Quitar ${meta.label}`}
                        className="ds-btn-secondary rounded-[2px] px-1.5 py-1 text-[10px] font-bold uppercase hover:border-[#FF4D4D] hover:text-[#FF4D4D]"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
