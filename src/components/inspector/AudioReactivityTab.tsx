import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookmarkPlus,
  Copy,
  Download,
  Edit3,
  Play,
  Plus,
  Power,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AudioMetrics, Layer } from '../../types/visuals';
import type {
  AudioCombineMode,
  AudioCurveType,
  AudioReactionRule,
  AudioReactionSource,
  AudioReactionTarget,
  AudioReactionTargetCategory,
  AudioReactivityPreset,
  BpmDivision,
  LayerAudioReactivity,
} from '../../types/audioReactivity';
import {
  AUDIO_CURVE_OPTIONS,
  AUDIO_SOURCE_LIST,
  AUDIO_TARGET_LIST,
  BPM_DIVISIONS,
  BUILTIN_AUDIO_PRESETS,
  COMBINE_MODE_OPTIONS,
  MAX_REACTIONS_PER_LAYER,
  createAudioReactionRule,
  createDefaultLayerAudioReactivity,
} from '../../data/audioReactivityPresets';
import {
  readAudioSourceValue,
  sharedAudioReactivityEvaluator,
} from '../../engine/audioReactivityEvaluator';
import { downloadJsonFile } from '../../utils/formatters';

interface AudioReactivityTabProps {
  layer: Layer;
  audioRef?: React.MutableRefObject<AudioMetrics>;
  bpm?: number;
  masterEnabled: boolean;
  customPresets: AudioReactivityPreset[];
  onChangeReactivity: (next: LayerAudioReactivity) => void;
  onSavePreset: (preset: AudioReactivityPreset) => void;
  onRenamePreset: (id: string, name: string) => void;
  onDuplicatePreset: (preset: AudioReactivityPreset) => void;
  onDeletePreset: (id: string) => void;
  onImportPresets: (presets: AudioReactivityPreset[]) => void;
}

const TARGET_GROUPS: AudioReactionTargetCategory[] = [
  'Transformación',
  'Apariencia',
  'Animación',
  'WebGL',
];

export function AudioReactivityTab({
  layer,
  audioRef,
  bpm = 124,
  masterEnabled,
  customPresets,
  onChangeReactivity,
  onSavePreset,
  onRenamePreset,
  onDuplicatePreset,
  onDeletePreset,
  onImportPresets,
}: AudioReactivityTabProps) {
  const ar: LayerAudioReactivity = layer.audioReactivity ?? createDefaultLayerAudioReactivity();
  const [presetName, setPresetName] = useState('');
  const [renamingPresetId, setRenamingPresetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(ar.reactions[0]?.id ?? null);
  const [liveLevels, setLiveLevels] = useState<Record<string, number>>({});
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Lightweight live meter refresh (~12fps) only while Audio tab is mounted & enabled
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next: Record<string, number> = {};
      const m = audioRef?.current;
      const nowSec = performance.now() / 1000;
      for (const rule of ar.reactions) {
        next[rule.id] = sharedAudioReactivityEvaluator.getLiveReactionLevel(rule.id);
        if (m) {
          next[`src_${rule.id}`] = readAudioSourceValue(
            rule.source,
            m,
            nowSec,
            bpm,
            rule.bpmDivision,
          );
        }
      }
      setLiveLevels(next);
    }, 85);
    return () => window.clearInterval(timer);
  }, [ar.reactions, audioRef, bpm]);

  const toggleMasterLayer = () => {
    const nextEnabled = !ar.enabled;
    const nextReactions =
      nextEnabled && ar.reactions.length === 0
        ? [createAudioReactionRule({ source: 'bass', target: 'scale' })]
        : ar.reactions;
    onChangeReactivity({ enabled: nextEnabled, reactions: nextReactions });
    if (nextEnabled && nextReactions[0]) {
      setExpandedRuleId(nextReactions[0].id);
    }
  };

  const addReaction = () => {
    if (ar.reactions.length >= MAX_REACTIONS_PER_LAYER) return;
    const defaults: [AudioReactionSource, AudioReactionTarget][] = [
      ['bass', 'scale'],
      ['treble', 'brightness'],
      ['beat', 'opacity'],
      ['rms', 'zoom'],
    ];
    const [src, tgt] = defaults[ar.reactions.length] ?? ['bass', 'scale'];
    const rule = createAudioReactionRule({ source: src, target: tgt });
    onChangeReactivity({
      enabled: true,
      reactions: [...ar.reactions, rule],
    });
    setExpandedRuleId(rule.id);
  };

  const updateRule = (id: string, patch: Partial<AudioReactionRule>) => {
    onChangeReactivity({
      ...ar,
      reactions: ar.reactions.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const duplicateRule = (rule: AudioReactionRule) => {
    if (ar.reactions.length >= MAX_REACTIONS_PER_LAYER) return;
    const copy: AudioReactionRule = {
      ...structuredClone(rule),
      id: `ar_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    onChangeReactivity({
      ...ar,
      reactions: [...ar.reactions, copy],
    });
    setExpandedRuleId(copy.id);
  };

  const removeRule = (id: string) => {
    onChangeReactivity({
      ...ar,
      reactions: ar.reactions.filter((r) => r.id !== id),
    });
  };

  const applyPreset = (preset: AudioReactivityPreset) => {
    const freshRules = preset.reactions.slice(0, MAX_REACTIONS_PER_LAYER).map((r) =>
      createAudioReactionRule(r),
    );
    onChangeReactivity({
      enabled: true,
      reactions: freshRules,
    });
    if (freshRules[0]) setExpandedRuleId(freshRules[0].id);
  };

  const handleSaveCurrentPreset = () => {
    if (ar.reactions.length === 0) return;
    const name = presetName.trim() || `Preset ${layer.name.slice(0, 14)}`;
    onSavePreset({
      id: `arp_${Date.now().toString(36)}`,
      name,
      description: `${ar.reactions.length} reacción(es) guardada(s)`,
      reactions: ar.reactions.map(({ id: _omit, ...rest }) => structuredClone(rest)),
      createdAt: Date.now(),
    });
    setPresetName('');
  };

  const handleImportFile = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const valid = arr.filter(
        (p): p is AudioReactivityPreset =>
          Boolean(p && typeof p === 'object' && typeof (p as AudioReactivityPreset).name === 'string' && Array.isArray((p as AudioReactivityPreset).reactions)),
      );
      if (valid.length === 0) {
        window.alert('El archivo JSON no contiene presets de Audio Reactivity válidos.');
        return;
      }
      onImportPresets(
        valid.map((p) => ({
          ...p,
          id: `arp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          builtin: false,
        })),
      );
    } catch {
      window.alert('No se pudo leer el archivo JSON de presets de audio.');
    }
  };

  const activeCount = ar.reactions.filter((r) => r.enabled).length;

  return (
    <div className="space-y-3">
      {/* Per-Layer Audio Reactivity Header & ON/OFF Switch */}
      <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="block text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#FF2A1A]">
              AUDIO REACTIVITY · POR CAPA
            </span>
            <span className="text-[11px] font-bold text-[#F4F1EC]">
              {!ar.enabled
                ? 'Estado: No reacciona'
                : !masterEnabled
                  ? 'Pausada (Maestro en OFF)'
                  : `Activa (${activeCount}/${MAX_REACTIONS_PER_LAYER} reacciones)`}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={ar.enabled}
            onClick={toggleMasterLayer}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] transition-colors ${
              ar.enabled
                ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                : 'border-white/15 bg-[#0D0D0F] text-[#A9A5A0] hover:border-[#FF2A1A] hover:text-white'
            }`}
          >
            <Power className="h-3 w-3" />
            <span>{ar.enabled ? 'Activado' : 'Desactivado'}</span>
          </button>
        </div>

        {!masterEnabled && ar.enabled && (
          <div className="flex items-center gap-1.5 rounded-[3px] border border-[#FFB020]/50 bg-[#FFB020]/10 px-2 py-1 text-[10px] text-[#FFB020]">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>El interruptor maestro Audio Reactivity está en OFF en el panel global.</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[10px] text-[#A9A5A0]">
            Hasta {MAX_REACTIONS_PER_LAYER} reacciones simultáneas por capa.
          </span>
          <button
            type="button"
            disabled={ar.reactions.length >= MAX_REACTIONS_PER_LAYER}
            onClick={addReaction}
            className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-extrabold uppercase disabled:opacity-35"
          >
            <Plus className="h-3 w-3" /> Añadir reacción
          </button>
        </div>
      </div>

      {/* Reactions List */}
      {ar.reactions.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-white/15 bg-[#0D0D0F] p-3 text-center text-[11px] text-[#A9A5A0]">
          Esta capa no reacciona al audio. Actívala, pulsa <strong>Añadir reacción</strong> o aplica un preset inferior.
        </div>
      ) : (
        <div className="space-y-2">
          {ar.reactions.map((rule, idx) => {
            const expanded = expandedRuleId === rule.id;
            const outLevel = liveLevels[rule.id] ?? 0;
            const srcLevel = liveLevels[`src_${rule.id}`] ?? 0;
            const srcMeta = AUDIO_SOURCE_LIST.find((s) => s.id === rule.source);
            const tgtMeta = AUDIO_TARGET_LIST.find((t) => t.id === rule.target);

            return (
              <div
                key={rule.id}
                className={`rounded-[4px] border transition-colors ${
                  rule.enabled && ar.enabled
                    ? 'border-[#FF2A1A]/55 bg-[#151517]'
                    : 'border-white/10 bg-[#0D0D0F]'
                }`}
              >
                {/* Reaction Summary Row */}
                <div
                  onClick={() => setExpandedRuleId(expanded ? null : rule.id)}
                  className="flex items-center justify-between gap-1.5 px-2 py-1.5 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#F4F1EC]">
                      <span className="ds-tabular text-[10px] text-[#FF2A1A]">#{idx + 1}</span>
                      <span className="truncate">
                        {srcMeta?.label.split(' ')[0] ?? rule.source} → {tgtMeta?.label ?? rule.target}
                      </span>
                      <span className="ds-tabular text-[10px] text-[#A9A5A0]">
                        {Math.round(rule.intensity * 100)}%
                      </span>
                    </div>
                    {/* Real-time output meter */}
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[1px] bg-[#070707]">
                      <div
                        className="h-full bg-[#FF2A1A] transition-[width] duration-75"
                        style={{ width: `${Math.round(Math.min(1, outLevel) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-0.5"
                    onClick={(ev) => ev.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => sharedAudioReactivityEvaluator.triggerTestPulse(rule.id)}
                      title="Probar reacción ahora (pulso de prueba)"
                      className="rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#FFB020] hover:border-[#FFB020]"
                    >
                      <Play className="inline h-2.5 w-2.5 mr-0.5" />
                      Probar
                    </button>
                    <button
                      type="button"
                      aria-pressed={rule.enabled}
                      onClick={() => updateRule(rule.id, { enabled: !rule.enabled })}
                      title={rule.enabled ? 'Desactivar reacción' : 'Activar reacción'}
                      className={`rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        rule.enabled ? 'bg-[#50C878]/20 text-[#50C878]' : 'bg-white/10 text-[#A9A5A0]'
                      }`}
                    >
                      {rule.enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      disabled={ar.reactions.length >= MAX_REACTIONS_PER_LAYER}
                      onClick={() => duplicateRule(rule)}
                      title="Duplicar reacción"
                      className="rounded-[2px] p-1 text-[#A9A5A0] hover:text-white disabled:opacity-30"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRule(rule.id)}
                      title="Eliminar reacción"
                      className="rounded-[2px] p-1 text-[#A9A5A0] hover:text-[#FF4D4D]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Expanded Reaction Editor */}
                {expanded && (
                  <div className="border-t border-white/10 p-2 space-y-2 text-[10px]">
                    {/* Source & Live Preview */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor={`ar-src-${rule.id}`}
                          title={srcMeta?.tooltip}
                          className="font-bold uppercase text-[#A9A5A0]"
                        >
                          Fuente de audio
                        </label>
                        <span className="inline-flex items-center gap-1 ds-tabular text-[#50C878]">
                          <Activity className="h-2.5 w-2.5" />
                          {Math.round(srcLevel * 100)}%
                        </span>
                      </div>
                      <select
                        id={`ar-src-${rule.id}`}
                        value={rule.source}
                        onChange={(ev) =>
                          updateRule(rule.id, { source: ev.target.value as AudioReactionSource })
                        }
                        className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-[11px] text-[#F4F1EC]"
                      >
                        {(['Bandas', 'Dinámica', 'Ritmo', 'Espectro', 'Control'] as const).map(
                          (grp) => (
                            <optgroup key={grp} label={grp}>
                              {AUDIO_SOURCE_LIST.filter((s) => s.group === grp).map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </optgroup>
                          ),
                        )}
                      </select>
                      <div className="h-1 w-full overflow-hidden rounded bg-[#070707]">
                        <div
                          className="h-full bg-[#50C878]"
                          style={{ width: `${Math.round(Math.min(1, srcLevel) * 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Target Parameter (Grouped in 4 categories) */}
                    <div className="space-y-1">
                      <label
                        htmlFor={`ar-tgt-${rule.id}`}
                        title={tgtMeta?.tooltip}
                        className="block font-bold uppercase text-[#A9A5A0]"
                      >
                        Parámetro destino
                      </label>
                      <select
                        id={`ar-tgt-${rule.id}`}
                        value={rule.target}
                        onChange={(ev) =>
                          updateRule(rule.id, { target: ev.target.value as AudioReactionTarget })
                        }
                        className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-[11px] text-[#F4F1EC]"
                      >
                        {TARGET_GROUPS.map((cat) => (
                          <optgroup key={cat} label={cat}>
                            {AUDIO_TARGET_LIST.filter((t) => t.category === cat).map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    {/* Core Sliders */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-0.5" title="Fuerza total de esta reacción (0–100%).">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Intensidad</span>
                          <span className="ds-tabular text-[#F4F1EC]">{Math.round(rule.intensity * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={rule.intensity}
                          onChange={(ev) => updateRule(rule.id, { intensity: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5" title="Umbral mínimo de señal para disparar la reacción.">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Umbral</span>
                          <span className="ds-tabular text-[#F4F1EC]">{Math.round(rule.threshold * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={0.9}
                          step={0.01}
                          value={rule.threshold}
                          onChange={(ev) => updateRule(rule.id, { threshold: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Mínimo</span>
                          <span className="ds-tabular text-[#F4F1EC]">{rule.min.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={rule.min}
                          onChange={(ev) => updateRule(rule.id, { min: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Máximo</span>
                          <span className="ds-tabular text-[#F4F1EC]">{rule.max.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={rule.max}
                          onChange={(ev) => updateRule(rule.id, { max: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Sensibilidad</span>
                          <span className="ds-tabular text-[#F4F1EC]">{rule.sensitivity.toFixed(1)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={3}
                          step={0.05}
                          value={rule.sensitivity}
                          onChange={(ev) => updateRule(rule.id, { sensitivity: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Multiplicador</span>
                          <span className="ds-tabular text-[#F4F1EC]">{rule.multiplier.toFixed(1)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={4}
                          step={0.1}
                          value={rule.multiplier}
                          onChange={(ev) => updateRule(rule.id, { multiplier: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Attack</span>
                          <span className="ds-tabular text-[#F4F1EC]">{Math.round(rule.attack * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.02}
                          max={1}
                          step={0.01}
                          value={rule.attack}
                          onChange={(ev) => updateRule(rule.id, { attack: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Release</span>
                          <span className="ds-tabular text-[#F4F1EC]">{Math.round(rule.release * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.02}
                          max={1}
                          step={0.01}
                          value={rule.release}
                          onChange={(ev) => updateRule(rule.id, { release: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>

                      <label className="col-span-2 space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#A9A5A0]">Suavizado</span>
                          <span className="ds-tabular text-[#F4F1EC]">{Math.round(rule.smoothing * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={0.95}
                          step={0.01}
                          value={rule.smoothing}
                          onChange={(ev) => updateRule(rule.id, { smoothing: Number(ev.target.value) })}
                          className="cv-slider w-full"
                        />
                      </label>
                    </div>

                    {/* Curve, Combine Mode, Invert & BPM Sync */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        aria-label="Curva de respuesta"
                        value={rule.curve}
                        onChange={(ev) =>
                          updateRule(rule.id, { curve: ev.target.value as AudioCurveType })
                        }
                        className="rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-1 text-[10px] text-[#F4F1EC]"
                      >
                        {AUDIO_CURVE_OPTIONS.map((c) => (
                          <option key={c.id} value={c.id}>
                            Curva: {c.label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Modo de combinación"
                        value={rule.combineMode}
                        onChange={(ev) =>
                          updateRule(rule.id, { combineMode: ev.target.value as AudioCombineMode })
                        }
                        className="rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-1 text-[10px] text-[#F4F1EC]"
                      >
                        {COMBINE_MODE_OPTIONS.map((m) => (
                          <option key={m.id} value={m.id}>
                            Combinar: {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1.5">
                      <label className="inline-flex items-center gap-1 cursor-pointer text-[#F4F1EC]">
                        <input
                          type="checkbox"
                          checked={rule.invert}
                          onChange={(ev) => updateRule(rule.id, { invert: ev.target.checked })}
                          className="accent-[#FF2A1A]"
                        />
                        Invertir
                      </label>

                      <div className="flex items-center gap-1.5">
                        <label className="inline-flex items-center gap-1 cursor-pointer text-[#F4F1EC]">
                          <input
                            type="checkbox"
                            checked={rule.bpmSync}
                            onChange={(ev) => updateRule(rule.id, { bpmSync: ev.target.checked })}
                            className="accent-[#FF2A1A]"
                          />
                          BPM Sync
                        </label>
                        <select
                          aria-label="División musical BPM"
                          disabled={!rule.bpmSync && rule.source !== 'bpm' && rule.source !== 'lfo'}
                          value={rule.bpmDivision}
                          onChange={(ev) =>
                            updateRule(rule.id, { bpmDivision: ev.target.value as BpmDivision })
                          }
                          className="rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-0.5 text-[10px] ds-tabular text-[#F4F1EC] disabled:opacity-40"
                        >
                          {BPM_DIVISIONS.map((div) => (
                            <option key={div} value={div}>
                              {div}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Phase 5: 10 Built-In Presets + Custom Presets Manager */}
      <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
            PRESETS DE REACTIVIDAD (10 + PROPIOS)
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                downloadJsonFile(
                  'wow-studio-audio-presets.json',
                  customPresets.length > 0 ? customPresets : BUILTIN_AUDIO_PRESETS,
                )
              }
              title="Exportar presets JSON"
              className="rounded-[2px] border border-white/12 bg-[#0D0D0F] p-1 text-[#A9A5A0] hover:text-white"
            >
              <Download className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              title="Importar presets JSON"
              className="rounded-[2px] border border-white/12 bg-[#0D0D0F] p-1 text-[#A9A5A0] hover:text-white"
            >
              <Upload className="h-3 w-3" />
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) void handleImportFile(f);
                ev.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Save Current Reactions as Preset */}
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={presetName}
            onChange={(ev) => setPresetName(ev.target.value)}
            placeholder="Guardar reacciones como preset..."
            className="flex-1 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-[10px] text-[#F4F1EC]"
          />
          <button
            type="button"
            disabled={ar.reactions.length === 0}
            onClick={handleSaveCurrentPreset}
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase disabled:opacity-35"
          >
            <BookmarkPlus className="h-3 w-3 text-[#FF2A1A]" /> Guardar
          </button>
        </div>

        {/* 10 Built-in Presets Grid */}
        <div className="grid grid-cols-2 gap-1">
          {BUILTIN_AUDIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              title={preset.description}
              className="rounded-[3px] border border-white/10 bg-[#0D0D0F] px-2 py-1 text-left text-[10px] font-bold text-[#F4F1EC] hover:border-[#FF2A1A] hover:bg-[#5E0B10]/40 transition-colors"
            >
              <div className="truncate">{preset.name}</div>
            </button>
          ))}
        </div>

        {/* User Custom Presets (Apply / Duplicate / Rename / Delete) */}
        {customPresets.length > 0 && (
          <div className="border-t border-white/10 pt-2 space-y-1">
            <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#A9A5A0]">
              PRESETS GUARDADOS ({customPresets.length})
            </div>
            {customPresets.map((cp) => (
              <div
                key={cp.id}
                className="flex items-center justify-between gap-1 rounded-[3px] border border-white/10 bg-[#0D0D0F] px-2 py-1 text-[10px]"
              >
                {renamingPresetId === cp.id ? (
                  <input
                    type="text"
                    value={renameDraft}
                    autoFocus
                    onChange={(ev) => setRenameDraft(ev.target.value)}
                    onBlur={() => {
                      if (renameDraft.trim()) onRenamePreset(cp.id, renameDraft.trim());
                      setRenamingPresetId(null);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter') {
                        if (renameDraft.trim()) onRenamePreset(cp.id, renameDraft.trim());
                        setRenamingPresetId(null);
                      }
                      if (ev.key === 'Escape') setRenamingPresetId(null);
                    }}
                    className="flex-1 rounded bg-[#070707] px-1 py-0.5 text-[#F4F1EC]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => applyPreset(cp)}
                    className="flex-1 truncate text-left font-bold text-[#F4F1EC] hover:text-[#FF2A1A]"
                  >
                    {cp.name}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRenamingPresetId(cp.id);
                    setRenameDraft(cp.name);
                  }}
                  title="Renombrar preset"
                  className="p-0.5 text-[#A9A5A0] hover:text-white"
                >
                  <Edit3 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicatePreset(cp)}
                  title="Duplicar preset"
                  className="p-0.5 text-[#A9A5A0] hover:text-white"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePreset(cp.id)}
                  title="Eliminar preset"
                  className="p-0.5 text-[#A9A5A0] hover:text-[#FF4D4D]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
