import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, ExternalLink, Layers, LayoutGrid, Search, Sparkles, Zap } from 'lucide-react';
import type { GeneratorId, PostFxId, Scene } from '../../types/visuals';
import type { DockPanelId, WorkspacePresetId } from '../../types/layout';
import { GENERATORS } from '../../data/catalogs';
import { EFFECTS_CATALOG } from '../../data/effectsCatalog';
import { ALL_PANEL_IDS, PANEL_REGISTRY, WORKSPACE_ORDER, WORKSPACE_PRESETS } from '../../data/workspaces';
import { useModalA11y } from '../../hooks/useModalA11y';

export interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  group: 'Acciones' | 'Espacios' | 'Paneles OBS' | 'Efectos (121)' | 'Capas Visuales (283)' | 'Escenas';
  shortcut?: string;
  run: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  scenes: Scene[];
  hasSelectedLayer: boolean;
  onSelectWorkspace: (id: WorkspacePresetId) => void;
  onPopOutPanel: (id: DockPanelId) => void;
  onFocusPanel: (id: DockPanelId) => void;
  onAddGenerator: (id: GeneratorId) => void;
  onApplyFx: (id: PostFxId) => void;
  onSelectScene: (id: string) => void;
  onRunQuickAction: (actionId: string) => void;
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  scenes,
  hasSelectedLayer,
  onSelectWorkspace,
  onPopOutPanel,
  onFocusPanel,
  onAddGenerator,
  onApplyFx,
  onSelectScene,
  onRunQuickAction,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useModalA11y(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      {
        id: 'act-add-layer',
        title: 'Añadir capa visual / Subir archivo',
        subtitle: 'Abrir catálogo completo (283 capas y subida multimedia)',
        group: 'Acciones',
        shortcut: 'Ctrl+L',
        run: () => onRunQuickAction('addLayer'),
      },
      {
        id: 'act-send-live',
        title: 'Enviar Preview a Directo / Stage',
        subtitle: 'Lanza la escena en edición a la salida en vivo',
        group: 'Acciones',
        shortcut: 'Enter',
        run: () => onRunQuickAction('sendLive'),
      },
      {
        id: 'act-blackout',
        title: 'Alternar Blackout',
        subtitle: 'Oscurece o restaura inmediatamente la salida Stage',
        group: 'Acciones',
        shortcut: 'B',
        run: () => onRunQuickAction('blackout'),
      },
      {
        id: 'act-stage',
        title: 'Abrir ventana Stage Output (?stage=1)',
        subtitle: 'Abre la ventana dedicada de proyección en segundo monitor',
        group: 'Acciones',
        run: () => onRunQuickAction('openStage'),
      },
      {
        id: 'act-audience',
        title: 'Abrir Público QR y Multicámara (hasta 4)',
        subtitle: 'Genera QR móvil y gestiona cámaras externas',
        group: 'Acciones',
        run: () => onRunQuickAction('openAudience'),
      },
      {
        id: 'act-export',
        title: 'Exportar vídeo 1080p',
        subtitle: 'Renderiza la escena o timeline a vídeo WebM/MP4',
        group: 'Acciones',
        run: () => onRunQuickAction('openExport'),
      },
      {
        id: 'act-undo',
        title: 'Deshacer último cambio',
        subtitle: 'Revierte la última edición del proyecto',
        group: 'Acciones',
        shortcut: 'Ctrl+Z',
        run: () => onRunQuickAction('undo'),
      },
      {
        id: 'act-redo',
        title: 'Rehacer cambio',
        subtitle: 'Vuelve a aplicar el cambio deshecho',
        group: 'Acciones',
        shortcut: 'Ctrl+Shift+Z',
        run: () => onRunQuickAction('redo'),
      },
      {
        id: 'act-reset-layout',
        title: 'Restablecer espacio de trabajo actual',
        subtitle: 'Devuelve todos los paneles a su posición predeterminada',
        group: 'Acciones',
        run: () => onRunQuickAction('resetLayout'),
      },
      {
        id: 'act-expert',
        title: 'Alternar Modo Experto',
        subtitle: 'Muestra controles GLSL y diagnóstico avanzado',
        group: 'Acciones',
        run: () => onRunQuickAction('toggleExpert'),
      },
      {
        id: 'act-compact',
        title: 'Alternar Modo Compacto',
        subtitle: 'Optimiza densidad de controles para pantallas pequeñas',
        group: 'Acciones',
        run: () => onRunQuickAction('toggleCompact'),
      },
    ];

    WORKSPACE_ORDER.forEach((wsId) => {
      const ws = WORKSPACE_PRESETS[wsId];
      items.push({
        id: `ws-${wsId}`,
        title: `Espacio: ${ws.name}`,
        subtitle: ws.description,
        group: 'Espacios',
        run: () => onSelectWorkspace(wsId),
      });
    });

    ALL_PANEL_IDS.forEach((pid) => {
      const reg = PANEL_REGISTRY[pid];
      items.push({
        id: `panel-focus-${pid}`,
        title: `Mostrar panel: ${reg.title}`,
        subtitle: reg.description,
        group: 'Paneles OBS',
        shortcut: reg.shortcut,
        run: () => onFocusPanel(pid),
      });
      items.push({
        id: `panel-pop-${pid}`,
        title: `Desacoplar a otro monitor: ${reg.title}`,
        subtitle: 'Abre este panel en ventana emergente sincronizada OBS',
        group: 'Paneles OBS',
        run: () => onPopOutPanel(pid),
      });
    });

    scenes.forEach((sc, i) => {
      items.push({
        id: `scene-${sc.id}`,
        title: `Escena ${String(i + 1).padStart(2, '0')}: ${sc.name}`,
        subtitle: `${sc.layers.length} capas`,
        group: 'Escenas',
        run: () => onSelectScene(sc.id),
      });
    });

    if (hasSelectedLayer) {
      EFFECTS_CATALOG.forEach((fx) => {
        items.push({
          id: `fx-${fx.id}`,
          title: `Aplicar FX: ${fx.label}`,
          subtitle: `Categoría ${fx.category} · ${fx.description}`,
          group: 'Efectos (121)',
          run: () => onApplyFx(fx.id),
        });
      });
    }

    GENERATORS.forEach((gen) => {
      items.push({
        id: `gen-${gen.id}`,
        title: `Añadir capa: ${gen.label}`,
        subtitle: `${gen.category} · ${gen.description}`,
        group: 'Capas Visuales (283)',
        run: () => onAddGenerator(gen.id),
      });
    });

    return items;
  }, [
    scenes,
    hasSelectedLayer,
    onSelectWorkspace,
    onPopOutPanel,
    onFocusPanel,
    onAddGenerator,
    onApplyFx,
    onSelectScene,
    onRunQuickAction,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 28);
    return allItems
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [allItems, query]);

  if (!isOpen) return null;

  const runSelected = (item?: CommandItem) => {
    const target = item ?? filtered[activeIdx];
    if (!target) return;
    onClose();
    target.run();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos y buscador global"
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/75 pt-[10vh] px-3"
    >
      <div
        ref={modalRef}
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-[4px] border border-[#FF2A1A]/70 bg-[#0D0D0F] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
      >
        <div className="flex items-center gap-2 border-b border-white/12 bg-[#070707] px-3 py-2.5">
          <Search className="h-4 w-4 text-[#FF2A1A]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(ev) => {
              setQuery(ev.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(ev) => {
              if (ev.key === 'ArrowDown') {
                ev.preventDefault();
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (ev.key === 'ArrowUp') {
                ev.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (ev.key === 'Enter') {
                ev.preventDefault();
                runSelected();
              }
            }}
            placeholder="Buscar comandos, 10 espacios, 12 paneles OBS, 121 efectos o 283 capas..."
            className="flex-1 bg-transparent text-sm text-[#F4F1EC] outline-none placeholder:text-[#A9A5A0]"
          />
          <kbd className="rounded-[2px] border border-white/15 bg-[#151517] px-1.5 py-0.5 text-[10px] text-[#A9A5A0]">
            ESC
          </kbd>
        </div>

        <div className="cv-scroll max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#A9A5A0]">
              No se encontraron comandos ni elementos para «{query}».
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => runSelected(item)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[3px] border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#FF2A1A] bg-[#5E0B10]/65 text-white'
                      : 'border-transparent bg-[#151517]/60 text-[#F4F1EC] hover:border-white/15'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {item.group === 'Espacios' ? (
                      <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" />
                    ) : item.group === 'Paneles OBS' ? (
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#FFB020]" />
                    ) : item.group === 'Efectos (121)' ? (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" />
                    ) : item.group === 'Capas Visuales (283)' ? (
                      <Layers className="h-3.5 w-3.5 shrink-0 text-[#50C878]" />
                    ) : (
                      <Zap className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{item.title}</div>
                      <div className="truncate text-[10px] text-[#A9A5A0]">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-[2px] border border-white/10 bg-[#070707] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#A9A5A0]">
                      {item.group}
                    </span>
                    {item.shortcut && (
                      <kbd className="rounded-[2px] border border-white/15 bg-[#0D0D0F] px-1.5 py-0.5 text-[9px] ds-tabular text-[#F4F1EC]">
                        {item.shortcut}
                      </kbd>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/12 bg-[#070707] px-3 py-1.5 text-[10px] text-[#A9A5A0]">
          <span className="inline-flex items-center gap-1">
            <Command className="h-3 w-3 text-[#FF2A1A]" /> ↑↓ Navegar · Enter Ejecutar
          </span>
          <span className="ds-tabular">{filtered.length} resultados</span>
        </div>
      </div>
    </div>
  );
}
