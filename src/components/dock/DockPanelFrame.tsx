import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Dock,
  ExternalLink,
  GripHorizontal,
  Maximize2,
  Minimize2,
  Pin,
  PinOff,
  X,
} from 'lucide-react';
import type { DockPanelId, DockPanelState, DockZone, FloatingRect } from '../../types/layout';

interface DockPanelFrameProps {
  panel: DockPanelState;
  subtitle?: string;
  badge?: string;
  headerExtra?: React.ReactNode;
  isFloating?: boolean;
  onStartDragPanel?: (panelId: DockPanelId) => void;
  onEndDragPanel?: (panelId: DockPanelId, droppedOutside: boolean) => void;
  onChangeZone: (panelId: DockPanelId, zone: DockZone) => void;
  onPopOutWindow: (panelId: DockPanelId) => void;
  onTogglePin: (panelId: DockPanelId) => void;
  onToggleMaximize: (panelId: DockPanelId) => void;
  onClose: (panelId: DockPanelId) => void;
  onUpdateFloatingRect?: (panelId: DockPanelId, rect: FloatingRect) => void;
  onFocusFloating?: (panelId: DockPanelId) => void;
  floatingZIndex?: number;
  children: React.ReactNode;
}

const ZONE_OPTIONS: { zone: DockZone; label: string }[] = [
  { zone: 'left', label: 'Acoplar izquierda' },
  { zone: 'right', label: 'Acoplar derecha' },
  { zone: 'bottom', label: 'Acoplar abajo' },
  { zone: 'center', label: 'Acoplar centro' },
  { zone: 'floating', label: 'Ventana flotante' },
];

export function DockPanelFrame({
  panel,
  subtitle,
  badge,
  headerExtra,
  isFloating = false,
  onStartDragPanel,
  onEndDragPanel,
  onChangeZone,
  onPopOutWindow,
  onTogglePin,
  onToggleMaximize,
  onClose,
  onUpdateFloatingRect,
  onFocusFloating,
  floatingZIndex = 40,
  children,
}: DockPanelFrameProps) {
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const dragStateRef = useRef<{
    kind: 'move' | 'resize';
    startX: number;
    startY: number;
    origin: FloatingRect;
  } | null>(null);

  const handlePointerDownMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!isFloating || !onUpdateFloatingRect) return;
    if ((ev.target as HTMLElement).closest('button, input, select')) return;
    onFocusFloating?.(panel.id);
    ev.currentTarget.setPointerCapture(ev.pointerId);
    dragStateRef.current = {
      kind: 'move',
      startX: ev.clientX,
      startY: ev.clientY,
      origin: { ...panel.floatingRect },
    };
  };

  const handlePointerDownResize = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!isFloating || !onUpdateFloatingRect) return;
    ev.stopPropagation();
    onFocusFloating?.(panel.id);
    ev.currentTarget.setPointerCapture(ev.pointerId);
    dragStateRef.current = {
      kind: 'resize',
      startX: ev.clientX,
      startY: ev.clientY,
      origin: { ...panel.floatingRect },
    };
  };

  const handlePointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !onUpdateFloatingRect) return;
    const dx = ev.clientX - drag.startX;
    const dy = ev.clientY - drag.startY;
    if (drag.kind === 'move') {
      const maxX = Math.max(40, window.innerWidth - 160);
      const maxY = Math.max(40, window.innerHeight - 80);
      onUpdateFloatingRect(panel.id, {
        ...drag.origin,
        x: Math.max(8, Math.min(maxX, Math.round(drag.origin.x + dx))),
        y: Math.max(48, Math.min(maxY, Math.round(drag.origin.y + dy))),
      });
    } else {
      onUpdateFloatingRect(panel.id, {
        ...drag.origin,
        width: Math.max(300, Math.min(window.innerWidth - 24, Math.round(drag.origin.width + dx))),
        height: Math.max(240, Math.min(window.innerHeight - 64, Math.round(drag.origin.height + dy))),
      });
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const containerStyle: React.CSSProperties | undefined = panel.maximized
    ? {
        position: 'fixed',
        inset: '46px 8px 28px 8px',
        zIndex: 60,
      }
    : isFloating
      ? {
          position: 'fixed',
          left: `${panel.floatingRect.x}px`,
          top: `${panel.floatingRect.y}px`,
          width: `${panel.floatingRect.width}px`,
          height: `${panel.floatingRect.height}px`,
          zIndex: floatingZIndex,
        }
      : undefined;

  return (
    <section
      aria-label={panel.title}
      style={containerStyle}
      onMouseDown={() => isFloating && onFocusFloating?.(panel.id)}
      className={`flex flex-col overflow-hidden bg-[#0D0D0F] ${
        panel.maximized || isFloating
          ? 'rounded-[4px] border border-[#FF2A1A]/75 shadow-[0_18px_50px_rgba(0,0,0,0.85)]'
          : 'h-full w-full min-h-0'
      }`}
    >
      {/* Dock Panel Title Bar */}
      <div
        draggable={!isFloating}
        onDragStart={(ev) => {
          if (isFloating) return;
          ev.dataTransfer.setData('application/x-wow-panel', panel.id);
          ev.dataTransfer.effectAllowed = 'move';
          onStartDragPanel?.(panel.id);
        }}
        onDragEnd={(ev) => {
          if (isFloating) return;
          const outX = ev.clientX <= 4 || ev.clientX >= window.innerWidth - 4;
          const outY = ev.clientY <= 4 || ev.clientY >= window.innerHeight - 4;
          onEndDragPanel?.(panel.id, outX || outY);
        }}
        onPointerDown={handlePointerDownMove}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        title={
          isFloating
            ? 'Arrastra para mover la ventana flotante'
            : 'Arrastra a otra zona para acoplar o fuera de la ventana para desacoplar a otro monitor'
        }
        className={`relative flex shrink-0 items-center justify-between gap-1.5 border-b border-white/12 bg-[#121215] px-2.5 py-1.5 select-none ${
          isFloating ? 'cursor-move' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-[#A9A5A0]/70" aria-hidden="true" />
          <span className="truncate text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#F4F1EC]">
            {panel.title}
          </span>
          {badge && (
            <span className="rounded-[2px] border border-[#FF2A1A]/50 bg-[#5E0B10]/70 px-1.5 py-0.2 text-[9px] font-bold uppercase ds-tabular text-[#F4F1EC]">
              {badge}
            </span>
          )}
          {subtitle && (
            <span className="hidden xl:inline truncate text-[10px] font-medium text-[#A9A5A0]">
              · {subtitle}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {headerExtra}

          {/* Dock Zone Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setZoneMenuOpen((o) => !o)}
              aria-label={`Cambiar zona de acoplamiento de ${panel.title}`}
              title="Mover zona de acoplamiento / Flotante"
              className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] transition-colors"
            >
              <Dock className="h-3 w-3" aria-hidden="true" />
            </button>
            {zoneMenuOpen && (
              <div
                role="menu"
                onMouseLeave={() => setZoneMenuOpen(false)}
                className="absolute right-0 top-full z-50 mt-1 w-44 rounded-[4px] border border-[#FF2A1A]/50 bg-[#0D0D0F] p-1 shadow-[0_12px_30px_rgba(0,0,0,0.85)]"
              >
                {ZONE_OPTIONS.map((opt) => (
                  <button
                    key={opt.zone}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setZoneMenuOpen(false);
                      onChangeZone(panel.id, opt.zone);
                    }}
                    className={`flex w-full items-center justify-between rounded-[2px] px-2 py-1 text-left text-[11px] font-semibold transition-colors ${
                      panel.zone === opt.zone
                        ? 'bg-[#5E0B10] text-white'
                        : 'text-[#F4F1EC] hover:bg-[#1C1C1F]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {panel.zone === opt.zone && <span className="text-[9px] text-[#FF2A1A]">●</span>}
                  </button>
                ))}
                <div className="my-1 border-t border-white/12" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setZoneMenuOpen(false);
                    onPopOutWindow(panel.id);
                  }}
                  className="flex w-full items-center gap-1.5 rounded-[2px] px-2 py-1 text-left text-[11px] font-bold text-[#FF2A1A] hover:bg-[#5E0B10]/50"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span>Abrir en otro monitor</span>
                </button>
              </div>
            )}
          </div>

          {/* Pop-out to External Window (OBS Multi-Monitor) */}
          <button
            type="button"
            onClick={() => onPopOutWindow(panel.id)}
            aria-label={`Desacoplar ${panel.title} a ventana externa`}
            title="Desacoplar a ventana externa (otro monitor)"
            className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF2A1A] transition-colors"
          >
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </button>

          {/* Pin Panel */}
          <button
            type="button"
            onClick={() => onTogglePin(panel.id)}
            aria-pressed={panel.pinned}
            aria-label={panel.pinned ? `Desfijar ${panel.title}` : `Fijar ${panel.title}`}
            title={panel.pinned ? 'Panel fijado (mantener al cambiar espacio)' : 'Fijar panel'}
            className={`rounded-[2px] p-1 transition-colors ${
              panel.pinned
                ? 'bg-[#5E0B10] text-[#FF2A1A]'
                : 'text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
            }`}
          >
            {panel.pinned ? (
              <PinOff className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Pin className="h-3 w-3" aria-hidden="true" />
            )}
          </button>

          {/* Maximize / Restore */}
          <button
            type="button"
            onClick={() => onToggleMaximize(panel.id)}
            aria-pressed={panel.maximized}
            aria-label={panel.maximized ? `Restaurar ${panel.title}` : `Maximizar ${panel.title}`}
            title={panel.maximized ? 'Restaurar tamaño' : 'Maximizar panel'}
            className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] transition-colors"
          >
            {panel.maximized ? (
              <Minimize2 className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            )}
          </button>

          {/* Close Panel */}
          <button
            type="button"
            onClick={() => onClose(panel.id)}
            aria-label={`Cerrar panel ${panel.title}`}
            title="Ocultar panel (restaurable desde Espacios o Ctrl+K)"
            className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D] transition-colors"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Panel Body */}
      <div className="flex flex-1 flex-col overflow-hidden min-h-0">{children}</div>

      {/* Floating Resize Handle */}
      {isFloating && !panel.maximized && (
        <div
          onPointerDown={handlePointerDownResize}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          title="Redimensionar ventana flotante"
          className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize"
        >
          <span className="absolute bottom-1 right-1 block h-2 w-2 border-b-2 border-r-2 border-[#FF2A1A]/75" />
        </div>
      )}
    </section>
  );
}
