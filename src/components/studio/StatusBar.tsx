import { useEffect, useState } from 'react';
import { Activity, Cpu, Layers, MousePointer2 } from 'lucide-react';
import type { AspectRatio, Layer, ResolutionScale } from '../../types/visuals';
import { assetUrl } from '../../utils/assetUrl';

interface StatusBarProps {
  aspectRatio: AspectRatio;
  resolutionScale: ResolutionScale;
  fps: number;
  bpm: number;
  webglOk: boolean;
  systemMessage: string;
  pointerCoords: { x: number; y: number } | null;
  selectedLayer: Layer | null;
  detachedCount: number;
}

export function StatusBar({
  aspectRatio,
  resolutionScale,
  fps,
  bpm,
  webglOk,
  systemMessage,
  pointerCoords,
  selectedLayer,
  detachedCount,
}: StatusBarProps) {
  const [memoryMb, setMemoryMb] = useState<number | null>(null);

  useEffect(() => {
    const readMemory = () => {
      const perf = performance as Performance & {
        memory?: { usedJSHeapSize: number };
      };
      if (perf.memory && typeof perf.memory.usedJSHeapSize === 'number') {
        setMemoryMb(Math.round(perf.memory.usedJSHeapSize / (1024 * 1024)));
      }
    };
    readMemory();
    const id = window.setInterval(readMemory, 3500);
    return () => window.clearInterval(id);
  }, []);

  const resLabel =
    aspectRatio === '16:9'
      ? `${Math.round(1920 * resolutionScale)}×${Math.round(1080 * resolutionScale)}`
      : `${aspectRatio} (${Math.round(resolutionScale * 100)}%)`;

  return (
    <footer
      aria-label="Barra de estado del sistema"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#070707] px-2.5 py-1 text-[10px] font-semibold text-[#A9A5A0]"
    >
      {/* Left: Telemetry (Resolution, FPS, Memory, WebGL) */}
      <div className="flex flex-wrap items-center gap-2 ds-tabular">
        <span className="inline-flex items-center gap-1 text-[#F4F1EC]">
          <img src={assetUrl('icons/icon-small.svg')} alt="" className="h-3.5 w-3.5" aria-hidden="true" />
          <strong className="uppercase tracking-[0.08em]">Wow! Studio</strong>
        </span>
        <span className="text-white/15">|</span>
        <span title="Resolución de renderizado">{resLabel}</span>
        <span className="text-white/15">|</span>
        <span
          className={`inline-flex items-center gap-1 font-bold ${
            fps >= 45 ? 'text-[#50C878]' : fps >= 25 ? 'text-[#FFB020]' : 'text-[#FF4D4D]'
          }`}
        >
          <Activity className="h-3 w-3" aria-hidden="true" />
          {fps} FPS
        </span>
        <span className="text-white/15">|</span>
        <span className="inline-flex items-center gap-1" title="Uso estimado de memoria JS">
          <Cpu className="h-3 w-3 text-[#A9A5A0]" aria-hidden="true" />
          {memoryMb !== null ? `${memoryMb} MB` : 'MEM OK'}
        </span>
        <span className="text-white/15">|</span>
        <span className={webglOk ? 'text-[#50C878]' : 'text-[#FF4D4D]'}>
          WebGL: {webglOk ? 'ACTIVO' : 'ERROR'}
        </span>
        <span className="hidden md:inline text-white/15">|</span>
        <span className="hidden md:inline">{bpm} BPM</span>
        {detachedCount > 0 && (
          <>
            <span className="text-white/15">|</span>
            <span className="text-[#FFB020]">{detachedCount} panel(es) externo(s)</span>
          </>
        )}
      </div>

      {/* Center: System Message + Coordinates + Selected Element */}
      <div className="flex flex-wrap items-center gap-2 ds-tabular">
        {selectedLayer && (
          <span className="inline-flex items-center gap-1 rounded-[2px] border border-white/10 bg-[#151517] px-1.5 py-0.2 text-[#F4F1EC]">
            <Layers className="h-2.5 w-2.5 text-[#FF2A1A]" aria-hidden="true" />
            <span className="max-w-[140px] truncate">{selectedLayer.name}</span>
            <span className="text-[#A9A5A0]">({selectedLayer.fx.length} FX)</span>
          </span>
        )}
        {pointerCoords && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[#A9A5A0]">
            <MousePointer2 className="h-2.5 w-2.5 text-[#FF2A1A]" aria-hidden="true" />
            X:{pointerCoords.x} Y:{pointerCoords.y}
          </span>
        )}
        {systemMessage && (
          <span className="hidden xl:inline max-w-[240px] truncate text-[#F4F1EC]/85">
            {systemMessage}
          </span>
        )}
      </div>

      {/* Right: Authorship */}
      <div className="hidden lg:flex items-center gap-1.5 text-[10px] tracking-[0.02em] text-[#A9A5A0]">
        <span>
          App creada por <strong className="text-[#F4F1EC]">Josi Ayensa</strong> · Modificada y editada por{' '}
          <strong className="text-[#F4F1EC]">Rubén Araico</strong>
        </span>
      </div>
    </footer>
  );
}
