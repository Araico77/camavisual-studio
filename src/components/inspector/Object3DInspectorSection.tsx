import { useEffect, useRef } from 'react';
import type { Object3DConfig, Object3DShape, Object3DViewMode } from '../../types/visuals';
import {
  createDefaultObject3DConfig,
  renderObject3DToCanvas,
} from '../../engine/mesh3dRenderer';

interface Object3DInspectorSectionProps {
  config: Object3DConfig | undefined;
  onChange: (next: Object3DConfig) => void;
}

const SHAPE_OPTIONS: { id: Object3DShape; label: string }[] = [
  { id: 'icosahedron', label: 'Icosaedro' },
  { id: 'cube', label: 'Cubo' },
  { id: 'sphere', label: 'Esfera' },
  { id: 'torus', label: 'Toroide' },
  { id: 'octahedron', label: 'Octaedro' },
  { id: 'pyramid', label: 'Pirámide' },
  { id: 'cylinder', label: 'Cilindro' },
];

const VIEW_MODES: { id: Object3DViewMode; label: string }[] = [
  { id: 'solid', label: '1. Sólido' },
  { id: 'solidEdges', label: '2. Sólido + Aristas' },
  { id: 'wireframe', label: '3. Wireframe completo' },
  { id: 'hardEdges', label: '4. Solo aristas duras' },
  { id: 'translucentWire', label: '5. Sólido transparente + Malla' },
  { id: 'xray', label: '6. Rayos X / Malla parcial' },
];

export function Object3DInspectorSection({
  config,
  onChange,
}: Object3DInspectorSectionProps) {
  const cfg = config ?? createDefaultObject3DConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      renderObject3DToCanvas(canvas, cfgRef.current, (now - start) / 1000, 0);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const update = (patch: Partial<Object3DConfig>) => {
    onChange({ ...cfg, ...patch });
  };

  return (
    <section
      aria-label="Modos de visualización 3D"
      className="rounded-[4px] border border-[#A80D12] bg-[#151517] p-3 space-y-3"
    >
      <div>
        <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#FF2A1A]">
          GEOMETRÍA 3D · MALLA Y SÓLIDO
        </span>
        <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#F4F1EC]">
          Modos de Visualización 3D
        </h3>
      </div>

      {/* Live 3D Preview */}
      <div className="overflow-hidden rounded-[3px] border border-white/12 bg-[#070707]">
        <canvas
          ref={canvasRef}
          width={320}
          height={150}
          aria-label="Vista previa en tiempo real del objeto 3D"
          className="block h-[115px] w-full object-contain"
        />
      </div>

      {/* Shape + View Mode */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Geometría 3D
          </span>
          <select
            value={cfg.shape}
            onChange={(ev) => update({ shape: ev.target.value as Object3DShape })}
            className="w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-xs text-[#F4F1EC]"
          >
            {SHAPE_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Modo de visualización
          </span>
          <select
            value={cfg.viewMode}
            onChange={(ev) => update({ viewMode: ev.target.value as Object3DViewMode })}
            className="w-full rounded-[3px] border border-[#FF2A1A]/70 bg-[#070707] px-2 py-1 text-xs font-bold text-[#F4F1EC]"
          >
            {VIEW_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Colors */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Color de malla
          </span>
          <input
            type="color"
            value={cfg.meshColor}
            onChange={(ev) => update({ meshColor: ev.target.value })}
            className="h-7 w-full cursor-pointer rounded-[2px] border border-white/12 bg-transparent"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
            Color de caras
          </span>
          <input
            type="color"
            value={cfg.faceColor}
            onChange={(ev) => update({ faceColor: ev.target.value })}
            className="h-7 w-full cursor-pointer rounded-[2px] border border-white/12 bg-transparent"
          />
        </label>
      </div>

      {/* Thickness, Opacities, Threshold, Subdivisions */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Grosor aristas</span>
            <span className="ds-tabular text-[#F4F1EC]">{cfg.edgeThickness.toFixed(1)}px</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={6}
            step={0.1}
            value={cfg.edgeThickness}
            onChange={(ev) => update({ edgeThickness: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Opacidad malla</span>
            <span className="ds-tabular text-[#F4F1EC]">{Math.round(cfg.meshOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={cfg.meshOpacity}
            onChange={(ev) => update({ meshOpacity: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Opacidad caras</span>
            <span className="ds-tabular text-[#F4F1EC]">{Math.round(cfg.faceOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={cfg.faceOpacity}
            onChange={(ev) => update({ faceOpacity: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#A9A5A0]">Umbral ángulo</span>
            <span className="ds-tabular text-[#F4F1EC]">{cfg.edgeAngleThreshold}°</span>
          </div>
          <input
            type="range"
            min={1}
            max={89}
            step={1}
            value={cfg.edgeAngleThreshold}
            onChange={(ev) => update({ edgeAngleThreshold: Number(ev.target.value) })}
            className="cv-slider w-full"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <div className="flex justify-between text-[11px]">
          <span className="text-[#A9A5A0]">Densidad de subdivisiones</span>
          <span className="ds-tabular text-[#F4F1EC]">Nivel {cfg.subdivisions}</span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={cfg.subdivisions}
          onChange={(ev) => update({ subdivisions: Number(ev.target.value) })}
          className="cv-slider w-full"
        />
      </label>

      {/* Show Faces & Show Vertices toggles */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#F4F1EC]">
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={cfg.showFaces}
            onChange={(ev) => update({ showFaces: ev.target.checked })}
            className="accent-[#FF2A1A]"
          />
          <span>Mostrar caras</span>
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={cfg.showVertices}
            onChange={(ev) => update({ showVertices: ev.target.checked })}
            className="accent-[#FF2A1A]"
          />
          <span>Mostrar vértices</span>
        </label>
      </div>

      {/* 3D Rotation speeds */}
      <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-2">
        {(
          [
            ['rotSpeedX', 'Rot X'],
            ['rotSpeedY', 'Rot Y'],
            ['rotSpeedZ', 'Rot Z'],
          ] as const
        ).map(([k, lbl]) => (
          <label key={k} className="block space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#A9A5A0]">{lbl}</span>
              <span className="ds-tabular text-[#F4F1EC]">{cfg[k].toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={-3}
              max={3}
              step={0.1}
              value={cfg[k]}
              onChange={(ev) => update({ [k]: Number(ev.target.value) })}
              className="cv-slider w-full"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
