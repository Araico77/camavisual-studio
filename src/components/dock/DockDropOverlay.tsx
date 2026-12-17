import { useState } from 'react';
import { ExternalLink, Layers } from 'lucide-react';
import type { DockPanelId, DockZone } from '../../types/layout';
import { PANEL_REGISTRY } from '../../data/workspaces';

interface DockDropOverlayProps {
  draggingPanelId: DockPanelId | null;
  onDropOnZone: (panelId: DockPanelId, zone: DockZone) => void;
  onPopOutPanel: (panelId: DockPanelId) => void;
  onCancel: () => void;
}

const ZONES: {
  zone: DockZone;
  label: string;
  className: string;
}[] = [
  {
    zone: 'left',
    label: 'ACOPLAR IZQUIERDA',
    className: 'left-3 top-14 bottom-12 w-36',
  },
  {
    zone: 'right',
    label: 'ACOPLAR DERECHA',
    className: 'right-3 top-14 bottom-12 w-36',
  },
  {
    zone: 'top',
    label: 'ACOPLAR ARRIBA / PESTAÑA',
    className: 'left-44 right-44 top-14 h-20',
  },
  {
    zone: 'bottom',
    label: 'ACOPLAR ABAJO',
    className: 'left-44 right-44 bottom-12 h-24',
  },
  {
    zone: 'center',
    label: 'CENTRO / PESTAÑA ACTIVA',
    className: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-28',
  },
];

export function DockDropOverlay({
  draggingPanelId,
  onDropOnZone,
  onPopOutPanel,
  onCancel,
}: DockDropOverlayProps) {
  const [hoveredZone, setHoveredZone] = useState<DockZone | 'popout' | null>(null);

  if (!draggingPanelId) return null;
  const meta = PANEL_REGISTRY[draggingPanelId];

  return (
    <div
      aria-label="Zonas de acoplamiento de panel"
      onDragOver={(ev) => ev.preventDefault()}
      onDrop={(ev) => {
        ev.preventDefault();
        setHoveredZone(null);
        onCancel();
      }}
      className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[1px]"
    >
      {/* Top Banner Hint */}
      <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 flex items-center gap-2 rounded-[4px] border border-[#FF2A1A] bg-[#0D0D0F] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#F4F1EC] shadow-lg">
        <Layers className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
        <span>Soltar «{meta.title}» en zona de acople o fuera para otro monitor</span>
      </div>

      {/* Drop Zones */}
      {ZONES.map((z) => {
        const active = hoveredZone === z.zone;
        return (
          <div
            key={z.zone}
            onDragOver={(ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              setHoveredZone(z.zone);
            }}
            onDragLeave={() => setHoveredZone((cur) => (cur === z.zone ? null : cur))}
            onDrop={(ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              const droppedId = (ev.dataTransfer.getData('application/x-wow-panel') || draggingPanelId) as DockPanelId;
              setHoveredZone(null);
              onDropOnZone(droppedId, z.zone);
            }}
            className={`absolute flex flex-col items-center justify-center rounded-[4px] border-2 border-dashed text-center transition-all ${z.className} ${
              active
                ? 'border-[#FF2A1A] bg-[#FF2A1A]/25 text-white scale-[1.01]'
                : 'border-white/35 bg-[#151517]/75 text-[#A9A5A0]'
            }`}
          >
            <span className="px-2 text-[11px] font-extrabold uppercase tracking-[0.12em]">
              {z.label}
            </span>
          </div>
        );
      })}

      {/* Dedicated Floating / Pop-out Drop Pill */}
      <div
        onDragOver={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          setHoveredZone('popout');
        }}
        onDragLeave={() => setHoveredZone((cur) => (cur === 'popout' ? null : cur))}
        onDrop={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const droppedId = (ev.dataTransfer.getData('application/x-wow-panel') || draggingPanelId) as DockPanelId;
          setHoveredZone(null);
          onPopOutPanel(droppedId);
        }}
        className={`absolute left-1/2 top-[calc(50%+84px)] -translate-x-1/2 flex items-center gap-2 rounded-[4px] border-2 border-dashed px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.1em] transition-all ${
          hoveredZone === 'popout'
            ? 'border-[#FF2A1A] bg-[#A80D12] text-white scale-105'
            : 'border-[#FF2A1A]/60 bg-[#0D0D0F]/90 text-[#F4F1EC]'
        }`}
      >
        <ExternalLink className="h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
        <span>Desacoplar a ventana / otro monitor</span>
      </div>
    </div>
  );
}
