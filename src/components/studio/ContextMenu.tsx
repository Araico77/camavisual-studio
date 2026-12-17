import { useEffect } from 'react';
import {
  ArrowRight,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Maximize,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Layer } from '../../types/visuals';

export interface ContextMenuState {
  x: number;
  y: number;
  layer: Layer | null;
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  hasClipboard: boolean;
  onClose: () => void;
  onAddLayer: () => void;
  onOpenFx: (layerId: string) => void;
  onToggleVisible: (layerId: string) => void;
  onToggleLock: (layerId: string) => void;
  onDuplicate: (layerId: string) => void;
  onCopy: () => void;
  onPaste: () => void;
  onFitTransform: (layerId: string) => void;
  onResetTransform: (layerId: string) => void;
  onSendToLive: () => void;
  onDelete: (layerId: string) => void;
}

export function ContextMenu({
  menu,
  hasClipboard,
  onClose,
  onAddLayer,
  onOpenFx,
  onToggleVisible,
  onToggleLock,
  onDuplicate,
  onCopy,
  onPaste,
  onFitTransform,
  onResetTransform,
  onSendToLive,
  onDelete,
}: ContextMenuProps) {
  useEffect(() => {
    if (!menu) return;
    const dismiss = () => onClose();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('click', dismiss);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', dismiss);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const left = Math.min(menu.x, window.innerWidth - 220);
  const top = Math.min(menu.y, window.innerHeight - 320);

  return (
    <div
      role="menu"
      aria-label="Menú contextual de edición"
      style={{ left: `${Math.max(8, left)}px`, top: `${Math.max(8, top)}px` }}
      onClick={(ev) => ev.stopPropagation()}
      className="fixed z-[95] w-52 rounded-[4px] border border-[#FF2A1A]/60 bg-[#0D0D0F] p-1 shadow-[0_16px_45px_rgba(0,0,0,0.92)]"
    >
      <div className="border-b border-white/10 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#FF2A1A]">
        {menu.layer ? menu.layer.name : 'Visor de Escena'}
      </div>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          onAddLayer();
        }}
        className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
      >
        <Plus className="h-3.5 w-3.5 text-[#FF2A1A]" /> Añadir capa visual
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          onSendToLive();
        }}
        className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
      >
        <ArrowRight className="h-3.5 w-3.5 text-[#FF2A1A]" /> Enviar a Directo (Enter)
      </button>

      {menu.layer && (
        <>
          <div className="my-1 border-t border-white/10" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onOpenFx(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF2A1A]" /> Abrir Efectos FX
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onToggleVisible(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            {menu.layer.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {menu.layer.visible ? 'Ocultar capa' : 'Mostrar capa'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onToggleLock(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            <Lock className="h-3.5 w-3.5" />
            {menu.layer.locked ? 'Desbloquear capa' : 'Bloquear capa'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onDuplicate(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            <Copy className="h-3.5 w-3.5" /> Duplicar (Ctrl+D)
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onCopy();
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            <Copy className="h-3.5 w-3.5" /> Copiar (Ctrl+C)
          </button>
          {hasClipboard && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onPaste();
              }}
              className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
            >
              <Copy className="h-3.5 w-3.5 text-[#50C878]" /> Pegar capa (Ctrl+V)
            </button>
          )}
          <div className="my-1 border-t border-white/10" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onFitTransform(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            <Maximize className="h-3.5 w-3.5" /> Ajustar a pantalla
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onResetTransform(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs text-[#F4F1EC] hover:bg-[#1C1C1F]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restablecer transformación
          </button>
          <div className="my-1 border-t border-white/10" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onDelete(menu.layer!.id);
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-xs font-bold text-[#FF4D4D] hover:bg-[#5E0B10]"
          >
            <Trash2 className="h-3.5 w-3.5" /> Eliminar capa (Supr)
          </button>
        </>
      )}
    </div>
  );
}
