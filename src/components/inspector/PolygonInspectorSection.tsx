import { useEffect, useRef } from 'react';
import { Copy, Shuffle } from 'lucide-react';
import type { PolygonConfig, PolygonMotionMode } from '../../types/visuals';
import {
  createDefaultPolygonConfig,
  randomizePolygonConfig,
  renderPolygonToCanvas,
} from '../../engine/polygonRenderer';

interface PolygonInspectorSectionProps {
  config: PolygonConfig | undefined;
  onChange: (next: PolygonConfig) => void;
  onDuplicate: () => void;
}

const MOTION_OPTIONS: { id: PolygonMotionMode; label: string }[] = [
  { id: 'static', label: 'Estático' },
  { id: 'oscillate', label: 'Oscilación' },
  { id: 'orbit', label: 'Órbita' },
  { id: 'drift', label: 'Deriva' },
  { id: 'path', label: 'Ruta (Lissajous)' },
];

export function PolygonInspectorSection({
  config,
  onChange,
  onDuplicate,
}: PolygonInspectorSectionProps) {
  const cfg = config ?? createDefaultPolygonConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      renderPolygonToCanvas(canvas, cfgRef.current, (now - start) / 1000, 0);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const update = (patch: Partial<PolygonConfig>) => {
    onChange({ ...cfg, ...patch });
  };

  return (
    <section
      aria-label="Edición avanzada de polígono"
      className="rounded-[4px] border border-[#A80D12] bg-[#151517] p-3 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#FF2A1A]">
            GEOMETRÍA PARAMÉTRICA
          </span>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#F4F1EC]">
            Editor Avanzado de Polígono
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const nextSeed = Math.floor(Math.random() * 999999) + 1;
              onChange(randomizePolygonConfig(nextSeed));
            }}
            className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-extrabold uppercase"
            title="Generar variación aleatoria reproducible"
          >
            <Shuffle className="h-3 w-3" aria-hidden="true" />
            <span>Aleatorio</span>
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
            title="Duplicar polígono conservando sus propiedades"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            <span>Duplicar</span>
          </button>
        </div>
      </div>

      {/* Live Preview Canvas */}
      <div className="overflow-hidden rounded-[3px] border border-white/12 bg-[#070707]">
        <canvas
          ref={canvasRef}
          width={320}
          height={150}
          aria-label="Vista previa en tiempo real del polígono"
          className="block h-[110px] w-full object-contain"
        />
      </div>

      {/* Sides (3..64) & Radius */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Lados (3–64)</span>
            <span className="ds-tabular font-bold text-[#FF2A1A]">{cfg.sides}</span>
          </div>
          <input
            type="range"
            min={3}
            max={64}
            step={1}
            value={cfg.sides}
            onChange={(ev) => update({ sides: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Radio</span>
            <span className="ds-tabular text-[#F4F1EC]">{Math.round(cfg.radius * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.08}
            max={0.95}
            step={0.01}
            value={cfg.radius}
            onChange={(ev) => update({ radius: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
      </div>

      {/* Colors + Stroke + Opacity */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Color relleno
          </span>
          <input
            type="color"
            value={cfg.fillColor}
            onChange={(ev) => update({ fillColor: ev.target.value })}
            className="h-7 w-full cursor-pointer rounded-[2px] border border-white/12 bg-transparent"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Color borde
          </span>
          <input
            type="color"
            value={cfg.strokeColor}
            onChange={(ev) => update({ strokeColor: ev.target.value })}
            className="h-7 w-full cursor-pointer rounded-[2px] border border-white/12 bg-transparent"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Grosor borde</span>
            <span className="ds-tabular text-[#F4F1EC]">{cfg.strokeWidth}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={32}
            step={1}
            value={cfg.strokeWidth}
            onChange={(ev) => update({ strokeWidth: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Opacidad forma</span>
            <span className="ds-tabular text-[#F4F1EC]">{Math.round(cfg.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.01}
            value={cfg.opacity}
            onChange={(ev) => update({ opacity: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
      </div>

      {/* Rotation, Speed & Direction */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Rotación inicial</span>
            <span className="ds-tabular text-[#F4F1EC]">{cfg.rotation}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            step={1}
            value={cfg.rotation}
            onChange={(ev) => update({ rotation: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Vel. rotación</span>
            <span className="ds-tabular text-[#F4F1EC]">{cfg.rotationSpeed}°/s</span>
          </div>
          <input
            type="range"
            min={0}
            max={180}
            step={1}
            value={cfg.rotationSpeed}
            onChange={(ev) => update({ rotationSpeed: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Dirección giro
          </span>
          <select
            value={String(cfg.rotationDir)}
            onChange={(ev) => update({ rotationDir: ev.target.value === '-1' ? -1 : 1 })}
            className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
          >
            <option value="1">Horario (↻)</option>
            <option value="-1">Antihorario (↺)</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Movimiento
          </span>
          <select
            value={cfg.motion}
            onChange={(ev) => update({ motion: ev.target.value as PolygonMotionMode })}
            className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
          >
            {MOTION_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {cfg.motion !== 'static' && (
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#A9A5A0]">Amplitud</span>
              <span className="ds-tabular text-[#F4F1EC]">{Math.round(cfg.amplitude * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.45}
              step={0.01}
              value={cfg.amplitude}
              onChange={(ev) => update({ amplitude: Number(ev.target.value) })}
              className="cv-slider w-full"
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#A9A5A0]">Frecuencia</span>
              <span className="ds-tabular text-[#F4F1EC]">{cfg.frequency.toFixed(1)} Hz</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={5}
              step={0.1}
              value={cfg.frequency}
              onChange={(ev) => update({ frequency: Number(ev.target.value) })}
              className="cv-slider w-full"
            />
          </label>
        </div>
      )}

      {/* Reproducible Seed */}
      <div className="flex items-end gap-2 border-t border-white/10 pt-2">
        <label className="flex-1 space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Semilla reproducible
          </span>
          <input
            type="number"
            min={1}
            max={999999}
            value={cfg.seed}
            onChange={(ev) => {
              const s = Math.max(1, Number(ev.target.value) || 1);
              update({ seed: s });
            }}
            className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 ds-tabular text-xs text-[#F4F1EC]"
          />
        </label>
        <button
          type="button"
          onClick={() => onChange(randomizePolygonConfig(cfg.seed))}
          className="ds-btn-secondary rounded-[3px] px-2.5 py-1.5 text-[10px] font-bold uppercase"
        >
          Aplicar semilla
        </button>
      </div>
    </section>
  );
}
