import { Info, Palette, RotateCcw, Square } from 'lucide-react';
import type {
  ColorMode,
  GeneratorCategory,
  GeneratorId,
  LayerApariencia,
} from '../../types/visuals';
import {
  COLOR_MODE_OPTIONS,
  createDefaultAparienciaForGenerator,
  isBorderSupportedForGeometry,
  normalizeApariencia,
} from '../../utils/apariencia';

interface AparienciaPanelProps {
  generatorId: GeneratorId;
  category: GeneratorCategory;
  layerLabel: string;
  value: LayerApariencia | undefined;
  onChange: (next: LayerApariencia) => void;
  compact?: boolean;
}

const ES_NUM = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export function AparienciaPanel({
  generatorId,
  category,
  layerLabel,
  value,
  onChange,
  compact = false,
}: AparienciaPanelProps) {
  const ap = normalizeApariencia(value, generatorId, category, layerLabel);
  const supportsBorder = isBorderSupportedForGeometry(ap.geometria) && ap.borde.soportado;

  const update = (patch: Partial<LayerApariencia>) => {
    onChange({ ...ap, ...patch });
  };

  const updateBorde = (patch: Partial<LayerApariencia['borde']>) => {
    onChange({
      ...ap,
      borde: { ...ap.borde, ...patch },
    });
  };

  const handleReset = () => {
    onChange(createDefaultAparienciaForGenerator(generatorId, category, layerLabel));
  };

  return (
    <section
      lang="es"
      aria-label={`Apariencia visual de ${layerLabel}`}
      className={`rounded-[4px] border border-[#A80D12]/80 bg-[#151517] ${
        compact ? 'p-2.5 space-y-2.5' : 'p-3 space-y-3'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
          <div>
            <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#FF2A1A]">
              APARIENCIA GLOBAL · GEOMETRÍA {ap.geometria.toUpperCase()}
            </span>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#F4F1EC]">
              Color, Degradado y Borde
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.06em]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Restablecer apariencia</span>
        </button>
      </div>

      {/* Mode + Primary & Secondary Colors */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <label className="block space-y-1 sm:col-span-6">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Modo de color
          </span>
          <select
            aria-label="Modo de color"
            value={ap.modoColor}
            onChange={(ev) => {
              const nextMode = ev.target.value as ColorMode;
              const needsMix =
                (nextMode === 'degradadoLineal' ||
                  nextMode === 'degradadoRadial' ||
                  nextMode === 'tinte') &&
                ap.mezclaDegradado === 0;
              update({
                modoColor: nextMode,
                ...(needsMix ? { mezclaDegradado: 0.5 } : {}),
              });
            }}
            className="w-full rounded-[3px] border border-white/15 bg-[#070707] px-2 py-1.5 text-xs font-bold text-[#F4F1EC]"
          >
            {COLOR_MODE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 sm:col-span-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Color principal
          </span>
          <div className="flex items-center gap-1.5 rounded-[3px] border border-white/15 bg-[#070707] px-1.5 py-1">
            <input
              type="color"
              aria-label="Color principal"
              value={ap.colorA}
              onChange={(ev) =>
                update({
                  colorA: ev.target.value,
                  ...(ap.modoColor === 'original' ? { modoColor: 'solido' } : {}),
                })
              }
              className="h-5 w-6 cursor-pointer rounded-[2px] border-0 bg-transparent"
            />
            <span className="ds-tabular text-[10px] uppercase text-[#F4F1EC]">{ap.colorA}</span>
          </div>
        </label>

        <label className="block space-y-1 sm:col-span-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Color secundario
          </span>
          <div className="flex items-center gap-1.5 rounded-[3px] border border-white/15 bg-[#070707] px-1.5 py-1">
            <input
              type="color"
              aria-label="Color secundario"
              value={ap.colorB}
              onChange={(ev) =>
                update({
                  colorB: ev.target.value,
                  ...(ap.modoColor === 'original' || ap.modoColor === 'solido'
                    ? {
                        modoColor: 'degradadoLineal',
                        mezclaDegradado: ap.mezclaDegradado === 0 ? 0.5 : ap.mezclaDegradado,
                      }
                    : {}),
                })
              }
              className="h-5 w-6 cursor-pointer rounded-[2px] border-0 bg-transparent"
            />
            <span className="ds-tabular text-[10px] uppercase text-[#F4F1EC]">{ap.colorB}</span>
          </div>
        </label>
      </div>

      {/* Angle, Mix & Color Intensity */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Ángulo</span>
            <span className="ds-tabular text-[#F4F1EC]">{ES_NUM.format(ap.anguloDegradado)}°</span>
          </div>
          <input
            type="range"
            aria-label="Ángulo de degradado"
            min={0}
            max={360}
            step={1}
            value={ap.anguloDegradado}
            onChange={(ev) =>
              update({
                anguloDegradado: Number(ev.target.value),
                ...(ap.modoColor === 'original' || ap.modoColor === 'solido'
                  ? {
                      modoColor: 'degradadoLineal',
                      mezclaDegradado: ap.mezclaDegradado === 0 ? 0.5 : ap.mezclaDegradado,
                    }
                  : {}),
              })
            }
            className="cv-slider w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Mezcla</span>
            <span className="ds-tabular text-[#F4F1EC]">
              {ES_NUM.format(Math.round(ap.mezclaDegradado * 100))} %
            </span>
          </div>
          <input
            type="range"
            aria-label="Mezcla del degradado"
            min={0}
            max={1}
            step={0.01}
            value={ap.mezclaDegradado}
            onChange={(ev) =>
              update({
                mezclaDegradado: Number(ev.target.value),
                ...(ap.modoColor === 'original' || ap.modoColor === 'solido'
                  ? { modoColor: 'degradadoLineal' }
                  : {}),
              })
            }
            className="cv-slider w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Intensidad color</span>
            <span className="ds-tabular text-[#F4F1EC]">
              {ES_NUM.format(Math.round(ap.intensidadColor * 100))} %
            </span>
          </div>
          <input
            type="range"
            aria-label="Intensidad de color"
            min={0}
            max={2}
            step={0.01}
            value={ap.intensidadColor}
            onChange={(ev) => update({ intensidadColor: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
      </div>

      {/* Rectangular / Square SDF Border Section */}
      <div className="border-t border-white/10 pt-2.5">
        {supportsBorder ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-[#F4F1EC]">
                <input
                  type="checkbox"
                  checked={ap.borde.activo}
                  onChange={(ev) => {
                    const checked = ev.target.checked;
                    updateBorde({
                      activo: checked,
                      grosor: checked && ap.borde.grosor === 0 ? 4 : ap.borde.grosor,
                    });
                  }}
                  className="accent-[#FF2A1A]"
                />
                <Square className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
                <span>Borde</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#A9A5A0]">
                <span>Color del borde</span>
                <input
                  type="color"
                  aria-label="Color del borde"
                  value={ap.borde.color}
                  onChange={(ev) => updateBorde({ color: ev.target.value })}
                  className="h-6 w-8 cursor-pointer rounded-[2px] border border-white/15 bg-transparent"
                />
              </label>
            </div>

            {ap.borde.activo && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#A9A5A0]">Grosor</span>
                    <span className="ds-tabular text-[#F4F1EC]">{ES_NUM.format(ap.borde.grosor)} px</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Grosor del borde"
                    min={0}
                    max={40}
                    step={0.5}
                    value={ap.borde.grosor}
                    onChange={(ev) => updateBorde({ grosor: Number(ev.target.value) })}
                    className="cv-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#A9A5A0]">Brillo exterior</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {ES_NUM.format(Math.round(ap.borde.brillo * 100))} %
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Brillo exterior del borde"
                    min={0}
                    max={1}
                    step={0.01}
                    value={ap.borde.brillo}
                    onChange={(ev) => updateBorde({ brillo: Number(ev.target.value) })}
                    className="cv-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#A9A5A0]">Radio esquina</span>
                    <span className="ds-tabular text-[#F4F1EC]">{ES_NUM.format(ap.borde.radio)} px</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Radio de esquina del borde"
                    min={0}
                    max={60}
                    step={1}
                    value={ap.borde.radio}
                    onChange={(ev) => updateBorde({ radio: Number(ev.target.value) })}
                    className="cv-slider w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#A9A5A0]">Suavizado</span>
                    <span className="ds-tabular text-[#F4F1EC]">{ES_NUM.format(ap.borde.suavizado)} px</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Suavizado del borde"
                    min={0}
                    max={10}
                    step={0.5}
                    value={ap.borde.suavizado}
                    onChange={(ev) => updateBorde({ suavizado: Number(ev.target.value) })}
                    className="cv-slider w-full"
                  />
                </label>

                <label className="block space-y-1 col-span-2 sm:col-span-2">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#A9A5A0]">Opacidad del borde</span>
                    <span className="ds-tabular text-[#F4F1EC]">
                      {ES_NUM.format(Math.round(ap.borde.opacidad * 100))} %
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Opacidad del borde"
                    min={0}
                    max={1}
                    step={0.01}
                    value={ap.borde.opacidad}
                    onChange={(ev) => updateBorde({ opacidad: Number(ev.target.value) })}
                    className="cv-slider w-full"
                  />
                </label>
              </div>
            )}
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-[11px] text-[#A9A5A0]">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#A9A5A0]/80" aria-hidden="true" />
            <span>Esta capa no admite marco rectangular</span>
          </p>
        )}
      </div>
    </section>
  );
}
