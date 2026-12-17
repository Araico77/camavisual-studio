import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Film,
  HelpCircle,
  LayoutGrid,
  ListMusic,
  Radio,
  Redo2,
  RotateCcw,
  Save,
  Settings,
  Undo2,
  Upload,
  Wifi,
} from 'lucide-react';
import type {
  DockPanelId,
  SavedCustomWorkspace,
  WorkspaceLayout,
  WorkspacePresetId,
} from '../../types/layout';
import {
  ALL_PANEL_IDS,
  PANEL_REGISTRY,
  WORKSPACE_ORDER,
  WORKSPACE_PRESETS,
} from '../../data/workspaces';
import { assetUrl } from '../../utils/assetUrl';

interface StudioTopBarProps {
  projectTitle: string;
  saveStatus: 'saved' | 'saving';
  onSaveNow: () => void;
  onPrevSong: () => void;
  onNextSong: () => void;
  onOpenSetlist: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canUndoLayout: boolean;
  canRedoLayout: boolean;
  onUndoLayout: () => void;
  onRedoLayout: () => void;
  layout: WorkspaceLayout;
  customWorkspaces: SavedCustomWorkspace[];
  onSelectWorkspace: (id: WorkspacePresetId) => void;
  onSelectCustomWorkspace: (custom: SavedCustomWorkspace) => void;
  onSaveCustomWorkspace: (name: string) => void;
  onDuplicateWorkspace: () => void;
  onResetWorkspace: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
  onTogglePanelVisible: (panelId: DockPanelId) => void;
  onRestoreAllPanels: () => void;
  onOpenCommandPalette: () => void;
  onSendPreviewToLive: () => void;
  onOpenStageWindow: () => void;
  onOpenExportVideo: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  blackout: boolean;
  onToggleBlackout: () => void;
  connectionSummary: {
    online: boolean;
    midiCount: number;
    audienceCount: number;
    webcamActive: boolean;
    screenActive: boolean;
    detachedCount: number;
  };
  onOpenCamerasHub: () => void;
}

export function StudioTopBar({
  projectTitle,
  saveStatus,
  onSaveNow,
  onPrevSong,
  onNextSong,
  onOpenSetlist,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  canUndoLayout,
  canRedoLayout,
  onUndoLayout,
  onRedoLayout,
  layout,
  customWorkspaces,
  onSelectWorkspace,
  onSelectCustomWorkspace,
  onSaveCustomWorkspace,
  onDuplicateWorkspace,
  onResetWorkspace,
  onExportWorkspace,
  onImportWorkspace,
  onTogglePanelVisible,
  onRestoreAllPanels,
  onOpenCommandPalette,
  onSendPreviewToLive,
  onOpenStageWindow,
  onOpenExportVideo,
  onOpenSettings,
  onOpenHelp,
  blackout,
  onToggleBlackout,
  connectionSummary,
  onOpenCamerasHub,
}: StudioTopBarProps) {
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [customNameDraft, setCustomNameDraft] = useState('');
  const importWsRef = useRef<HTMLInputElement | null>(null);

  const activeConnections =
    connectionSummary.audienceCount +
    (connectionSummary.webcamActive ? 1 : 0) +
    (connectionSummary.screenActive ? 1 : 0) +
    connectionSummary.midiCount;

  return (
    <header className="relative z-40 flex shrink-0 flex-wrap xl:flex-nowrap items-center justify-between gap-1.5 border-b border-white/12 bg-[#0D0D0F] px-2.5 py-1.5">
      {/* Left: Identity + Project/Setlist + Save + Undo/Redo */}
      <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 min-w-0">
        <div className="flex items-center gap-2 border-r border-white/12 pr-2">
          <img
            src={assetUrl('icons/icon-master.svg')}
            alt="Wow! Studio"
            className="h-7 w-7 rounded-[3px] border border-[#FF2A1A]/50"
          />
          <div className="leading-tight">
            <h1 className="text-[14px] font-extrabold uppercase tracking-[-0.02em] text-[#F4F1EC]">
              Wow! Studio
            </h1>
            <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.16em] text-[#FF2A1A]">
              {layout.name}
            </span>
          </div>
        </div>

        {/* Project / Setlist Switcher */}
        <div className="inline-flex items-center rounded-[4px] border border-white/12 bg-[#151517]">
          <button
            type="button"
            onClick={onPrevSong}
            aria-label="Canción anterior en Setlist (Alt+Izquierda)"
            title="Canción anterior (Alt+←)"
            className="rounded-l-[3px] px-1.5 py-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenSetlist}
            title="Abrir Gestor de Proyecto y Setlist"
            className="inline-flex max-w-[140px] sm:max-w-[185px] items-center gap-1.5 border-x border-white/12 px-2 py-1 text-xs font-bold text-[#F4F1EC] hover:bg-[#1C1C1F] transition-colors"
          >
            <ListMusic className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" aria-hidden="true" />
            <span className="truncate">{projectTitle}</span>
          </button>
          <button
            type="button"
            onClick={onNextSong}
            aria-label="Canción siguiente en Setlist (Alt+Derecha)"
            title="Canción siguiente (Alt+→)"
            className="rounded-r-[3px] px-1.5 py-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Save Button + Live Status */}
        <button
          type="button"
          onClick={onSaveNow}
          title="Guardar proyecto y espacio de trabajo ahora (Ctrl+S)"
          className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
            saveStatus === 'saving'
              ? 'border-[#FFB020]/60 bg-[#FFB020]/10 text-[#FFB020]'
              : 'border-white/12 bg-[#151517] text-[#F4F1EC] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
          }`}
        >
          {saveStatus === 'saving' ? (
            <Save className="h-3 w-3 animate-pulse text-[#FFB020]" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3 w-3 text-[#50C878]" aria-hidden="true" />
          )}
          <span className="hidden md:inline">
            {saveStatus === 'saving' ? 'Guardando...' : 'Guardado'}
          </span>
        </button>

        {/* Project Undo / Redo */}
        <div className="inline-flex items-center rounded-[4px] border border-white/12 bg-[#151517]">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Deshacer (Ctrl+Z)"
            title="Deshacer cambio de proyecto (Ctrl+Z)"
            className="rounded-l-[3px] px-2 py-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] disabled:opacity-30 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Rehacer (Ctrl+Shift+Z)"
            title="Rehacer cambio de proyecto (Ctrl+Shift+Z)"
            className="rounded-r-[3px] border-l border-white/12 px-2 py-1 text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC] disabled:opacity-30 transition-colors"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Workspace Selector Dropdown (10 Presets + Custom + Panel Manager) */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={wsMenuOpen}
            aria-haspopup="menu"
            onClick={() => setWsMenuOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#FF2A1A]/50 bg-[#5E0B10]/45 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em] text-[#F4F1EC] hover:border-[#FF2A1A] hover:bg-[#5E0B10] transition-colors"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
            <span>Espacio: {layout.name}</span>
            <ChevronDown className="h-3 w-3 text-[#A9A5A0]" aria-hidden="true" />
          </button>

          {wsMenuOpen && (
            <div
              role="menu"
              className="absolute left-0 top-full z-50 mt-1.5 w-[350px] sm:w-[420px] rounded-[4px] border border-[#FF2A1A]/60 bg-[#0D0D0F] p-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.92)]"
            >
              <div className="mb-2 flex items-center justify-between border-b border-white/12 pb-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FF2A1A]">
                  10 ESPACIOS DE TRABAJO
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!canUndoLayout}
                    onClick={onUndoLayout}
                    title="Deshacer cambio de layout (Ctrl+Alt+Z)"
                    className="rounded-[2px] border border-white/12 px-1.5 py-0.5 text-[10px] text-[#A9A5A0] hover:text-white disabled:opacity-30"
                  >
                    ↶ Layout
                  </button>
                  <button
                    type="button"
                    disabled={!canRedoLayout}
                    onClick={onRedoLayout}
                    title="Rehacer cambio de layout (Ctrl+Alt+Y)"
                    className="rounded-[2px] border border-white/12 px-1.5 py-0.5 text-[10px] text-[#A9A5A0] hover:text-white disabled:opacity-30"
                  >
                    ↷
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1">
                {WORKSPACE_ORDER.map((wsId) => {
                  const preset = WORKSPACE_PRESETS[wsId];
                  const active = layout.id === wsId;
                  return (
                    <button
                      key={wsId}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectWorkspace(wsId);
                        setWsMenuOpen(false);
                      }}
                      className={`rounded-[3px] border px-2 py-1.5 text-left transition-colors ${
                        active
                          ? 'border-[#FF2A1A] bg-[#5E0B10]/80 text-white'
                          : 'border-white/10 bg-[#151517] text-[#F4F1EC] hover:border-white/25 hover:bg-[#1C1C1F]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{preset.name}</span>
                        {active && <span className="text-[9px] text-[#FF2A1A]">ACTIVO</span>}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-[#A9A5A0]">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Saved Custom Workspaces */}
              {customWorkspaces.length > 0 && (
                <div className="mt-2 border-t border-white/12 pt-2">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#A9A5A0]">
                    ESPACIOS GUARDADOS
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {customWorkspaces.map((cw) => (
                      <button
                        key={cw.id}
                        type="button"
                        onClick={() => {
                          onSelectCustomWorkspace(cw);
                          setWsMenuOpen(false);
                        }}
                        className="rounded-[3px] border border-white/15 bg-[#151517] px-2 py-0.5 text-[11px] font-semibold text-[#F4F1EC] hover:border-[#FF2A1A]"
                      >
                        {cw.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Save / Duplicate / Reset / Export / Import Layout */}
              <div className="mt-2.5 border-t border-white/12 pt-2 space-y-1.5">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={customNameDraft}
                    onChange={(ev) => setCustomNameDraft(ev.target.value)}
                    placeholder="Guardar espacio actual como..."
                    className="flex-1 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-[11px] text-[#F4F1EC]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = customNameDraft.trim() || `Mi Espacio ${customWorkspaces.length + 1}`;
                      onSaveCustomWorkspace(trimmed);
                      setCustomNameDraft('');
                    }}
                    className="ds-btn-primary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                  >
                    Guardar
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateWorkspace();
                      setWsMenuOpen(false);
                    }}
                    className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                  >
                    <Copy className="h-3 w-3" /> Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setWsMenuOpen(false);
                    }}
                    className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                  >
                    <RotateCcw className="h-3 w-3" /> Restaurar
                  </button>
                  <button
                    type="button"
                    onClick={onExportWorkspace}
                    className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                  >
                    <Download className="h-3 w-3" /> Exportar
                  </button>
                  <button
                    type="button"
                    onClick={() => importWsRef.current?.click()}
                    className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
                  >
                    <Upload className="h-3 w-3" /> Importar
                  </button>
                  <input
                    ref={importWsRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(ev) => {
                      const f = ev.target.files?.[0];
                      if (f) onImportWorkspace(f);
                      ev.target.value = '';
                      setWsMenuOpen(false);
                    }}
                  />
                </div>
              </div>

              {/* Panel Visibility Quick Toggles */}
              <div className="mt-2.5 border-t border-white/12 pt-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#A9A5A0]">
                    PANELES DESACOPLABLES (12)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreAllPanels();
                      setWsMenuOpen(false);
                    }}
                    className="text-[10px] font-bold uppercase text-[#FF2A1A] hover:underline"
                  >
                    Restaurar todos
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {ALL_PANEL_IDS.map((pid) => {
                    const p = layout.panels[pid];
                    const reg = PANEL_REGISTRY[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onTogglePanelVisible(pid)}
                        className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                          p.zone === 'window'
                            ? 'border-[#FFB020] bg-[#FFB020]/15 text-[#FFB020]'
                            : p.visible
                              ? 'border-[#FF2A1A]/60 bg-[#5E0B10]/50 text-[#F4F1EC]'
                              : 'border-white/10 bg-[#151517] text-[#A9A5A0] line-through'
                        }`}
                        title={`${reg.title} (${p.zone === 'window' ? 'En ventana externa' : p.visible ? 'Visible' : 'Oculto'})`}
                      >
                        {reg.shortTitle}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Global Search / Command Palette Trigger */}
      <button
        type="button"
        onClick={onOpenCommandPalette}
        title="Abrir buscador global y paleta de comandos (Ctrl+K)"
        className="hidden lg:inline-flex shrink items-center gap-1.5 rounded-[4px] border border-white/12 bg-[#070707] px-2.5 py-1 text-xs text-[#A9A5A0] hover:border-[#FF2A1A]/60 hover:text-[#F4F1EC] transition-colors min-w-0"
      >
        <Command className="h-3.5 w-3.5 shrink-0 text-[#FF2A1A]" aria-hidden="true" />
        <span className="truncate max-w-[140px] 2xl:max-w-[220px]">Buscar comandos...</span>
        <kbd className="shrink-0 rounded-[2px] border border-white/15 bg-[#151517] px-1.5 py-0.5 text-[10px] ds-tabular text-[#F4F1EC]">
          Ctrl+K
        </kbd>
      </button>

      {/* Right: Preview / Directo / Stage / Export / Connection / Blackout / Settings / Help */}
      <div className="flex flex-wrap xl:flex-nowrap shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Paleta de comandos (Ctrl+K)"
          title="Paleta de comandos (Ctrl+K)"
          className="lg:hidden ds-btn-secondary rounded-[4px] p-1.5"
        >
          <Command className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onSendPreviewToLive}
          title="Enviar escena en previsualización a Directo / Stage (Enter)"
          className="ds-btn-secondary inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.05em]"
        >
          <Eye className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
          <span className="hidden 2xl:inline">Previsualizar → Directo</span>
          <span className="2xl:hidden">Directo</span>
        </button>

        <button
          type="button"
          onClick={onOpenStageWindow}
          title="Abrir ventana dedicada de Stage Output (?stage=1)"
          className="ds-btn-primary inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em]"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Stage</span>
        </button>

        <button
          type="button"
          onClick={onOpenExportVideo}
          title="Exportar vídeo 1080p"
          className="ds-btn-secondary inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.05em]"
        >
          <Film className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
          <span className="hidden sm:inline">Exportar</span>
        </button>

        <button
          type="button"
          aria-pressed={blackout}
          onClick={onToggleBlackout}
          title="Blackout instantáneo (tecla B)"
          className={`rounded-[4px] border px-2 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] transition-colors ${
            blackout
              ? 'border-[#FF2A1A] bg-[#A80D12] text-white shadow-[0_0_14px_rgba(255,42,26,0.5)]'
              : 'border-white/15 bg-[#151517] text-[#F4F1EC] hover:border-[#FF2A1A] hover:bg-[#5E0B10]'
          }`}
        >
          <span className="hidden sm:inline">Blackout</span>
          <span className="sm:hidden">BLK</span>
        </button>

        {/* Connection Indicator */}
        <button
          type="button"
          onClick={onOpenCamerasHub}
          title={`Conexiones activas: ${activeConnections} · Cámaras público: ${connectionSummary.audienceCount} · MIDI: ${connectionSummary.midiCount} · Ventanas desacopladas: ${connectionSummary.detachedCount}`}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] font-semibold text-[#F4F1EC] hover:border-[#FF2A1A]/60 transition-colors"
        >
          {connectionSummary.online ? (
            <Radio className="h-3 w-3 text-[#50C878]" aria-hidden="true" />
          ) : (
            <Wifi className="h-3 w-3 text-[#FFB020]" aria-hidden="true" />
          )}
          <span className="ds-tabular text-[10px] text-[#A9A5A0]">
            {connectionSummary.audienceCount > 0
              ? `CAM ${connectionSummary.audienceCount}`
              : connectionSummary.detachedCount > 0
                ? `OBS ${connectionSummary.detachedCount}`
                : `MIDI ${connectionSummary.midiCount}`}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Ajustes del estudio"
          title="Ajustes, Modo Experto, JSON y Resolución"
          className="ds-btn-secondary rounded-[4px] p-1.5"
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Ayuda y atajos de teclado"
          title="Ayuda, atajos de teclado y autoría"
          className="ds-btn-secondary rounded-[4px] p-1.5"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
