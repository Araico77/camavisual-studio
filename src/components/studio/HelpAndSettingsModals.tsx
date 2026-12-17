import { useRef } from 'react';
import {
  Download,
  HelpCircle,
  Keyboard,
  RotateCcw,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { ResolutionScale } from '../../types/visuals';
import type { UserPreferences } from '../../types/layout';
import { useModalA11y } from '../../hooks/useModalA11y';
import { assetUrl } from '../../utils/assetUrl';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: UserPreferences;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  resolutionScale: ResolutionScale;
  onResolutionChange: (scale: ResolutionScale) => void;
  onExportShowJson: () => void;
  onImportShowJson: (file: File) => void;
  onRestoreDefaultShow: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
  onResetWorkspace: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  prefs,
  onUpdatePrefs,
  resolutionScale,
  onResolutionChange,
  onExportShowJson,
  onImportShowJson,
  onRestoreDefaultShow,
  onExportWorkspace,
  onImportWorkspace,
  onResetWorkspace,
}: SettingsModalProps) {
  const showImportRef = useRef<HTMLInputElement | null>(null);
  const wsImportRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useModalA11y(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ajustes de Wow! Studio"
      onClick={onClose}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-4"
    >
      <div
        ref={modalRef}
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-lg rounded-[4px] border border-[#FF2A1A]/60 bg-[#0D0D0F] p-4 shadow-[0_24px_70px_rgba(0,0,0,0.92)]"
      >
        <div className="mb-3 flex items-center justify-between border-b border-white/12 pb-2">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[#FF2A1A]" />
            <h2 className="text-sm font-extrabold uppercase tracking-[0.1em] text-[#F4F1EC]">
              Ajustes del Estudio
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar ajustes" className="p-1 text-[#A9A5A0] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          {/* Modos de interfaz */}
          <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
              INTERFAZ Y MODOS DE TRABAJO
            </div>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <div>
                <div className="font-bold text-[#F4F1EC]">Modo Experto</div>
                <div className="text-[11px] text-[#A9A5A0]">
                  Muestra editor GLSL ES 1.00 y diagnósticos avanzados en el Inspector.
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.expertMode}
                onChange={(ev) => onUpdatePrefs({ expertMode: ev.target.checked })}
                className="h-4 w-4 accent-[#FF2A1A]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer border-t border-white/10 pt-2">
              <div>
                <div className="font-bold text-[#F4F1EC]">Modo Compacto</div>
                <div className="text-[11px] text-[#A9A5A0]">
                  Reduce el ancho de paneles para maximizar el visor en portátiles.
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.compactMode}
                onChange={(ev) => onUpdatePrefs({ compactMode: ev.target.checked })}
                className="h-4 w-4 accent-[#FF2A1A]"
              />
            </label>
          </div>

          {/* Calidad WebGL */}
          <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
              RENDIMIENTO Y RESOLUCIÓN WEBGL
            </div>
            <div className="flex items-center gap-2">
              {([0.5, 0.75, 1] as ResolutionScale[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => onResolutionChange(sc)}
                  className={`flex-1 rounded-[3px] border py-1.5 text-xs font-bold ds-tabular ${
                    resolutionScale === sc
                      ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                      : 'border-white/12 bg-[#0D0D0F] text-[#A9A5A0]'
                  }`}
                >
                  {Math.round(sc * 100)}%
                </button>
              ))}
            </div>
          </div>

          {/* Proyecto JSON & Layout JSON */}
          <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
              COPIA DE SEGURIDAD Y ESPACIOS DE TRABAJO
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={onExportShowJson} className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-[11px] font-bold uppercase">
                <Download className="h-3.5 w-3.5" /> Exportar Show JSON
              </button>
              <button type="button" onClick={() => showImportRef.current?.click()} className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-[11px] font-bold uppercase">
                <Upload className="h-3.5 w-3.5" /> Importar Show JSON
              </button>
              <input
                ref={showImportRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) onImportShowJson(f);
                  ev.target.value = '';
                }}
              />
              <button type="button" onClick={onExportWorkspace} className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-[11px] font-bold uppercase">
                <Download className="h-3.5 w-3.5 text-[#FF2A1A]" /> Exportar Layout
              </button>
              <button type="button" onClick={() => wsImportRef.current?.click()} className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-[11px] font-bold uppercase">
                <Upload className="h-3.5 w-3.5 text-[#FF2A1A]" /> Importar Layout
              </button>
              <input
                ref={wsImportRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) onImportWorkspace(f);
                  ev.target.value = '';
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2 border-t border-white/10 pt-2">
              <button
                type="button"
                onClick={onResetWorkspace}
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restablecer Layout
              </button>
              <button
                type="button"
                onClick={onRestoreDefaultShow}
                className="inline-flex items-center gap-1 rounded-[3px] border border-[#FF4D4D]/50 bg-[#5E0B10]/60 px-2.5 py-1 text-[11px] font-bold uppercase text-[#FF4D4D] hover:bg-[#A80D12] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar Show por defecto
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetOnboarding: () => void;
}

const SHORTCUTS = [
  ['Ctrl + K', 'Abrir buscador global y paleta de comandos'],
  ['Enter', 'Lanzar escena actual a Directo / Stage'],
  ['B', 'Activar / desactivar Blackout'],
  ['Ctrl + Z / Ctrl + Shift + Z', 'Deshacer / Rehacer cambios del proyecto'],
  ['Ctrl + Alt + Z / Y', 'Deshacer / Rehacer cambios de layout'],
  ['Ctrl + D', 'Duplicar capa seleccionada'],
  ['Ctrl + C / Ctrl + V', 'Copiar y pegar capa seleccionada'],
  ['Suprimir (Del)', 'Eliminar capa seleccionada'],
  ['Espacio', 'Mantener pulsado para desplazar capa en el visor'],
  ['Alt + ← / Alt + →', 'Cambiar a canción anterior / siguiente del Setlist'],
  ['Escape', 'Deseleccionar capa o cerrar modal activo'],
];

export function HelpModal({ isOpen, onClose, onResetOnboarding }: HelpModalProps) {
  const modalRef = useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ayuda y atajos de teclado"
      onClick={onClose}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-4"
    >
      <div
        ref={modalRef}
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-xl rounded-[4px] border border-[#FF2A1A]/60 bg-[#0D0D0F] p-4 shadow-[0_24px_70px_rgba(0,0,0,0.92)]"
      >
        <div className="mb-3 flex items-center justify-between border-b border-white/12 pb-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[#FF2A1A]" />
            <h2 className="text-sm font-extrabold uppercase tracking-[0.1em] text-[#F4F1EC]">
              Ayuda, Atajos y Paneles OBS Multimonitor
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar ayuda" className="p-1 text-[#A9A5A0] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-[4px] border border-[#FF2A1A]/35 bg-[#5E0B10]/25 p-3">
            <div className="mb-1 flex items-center gap-1.5 font-extrabold uppercase tracking-[0.1em] text-[#FF2A1A]">
              <Sparkles className="h-3.5 w-3.5" /> Paneles Desacoplables Multimonitor (OBS)
            </div>
            <p className="leading-relaxed text-[#F4F1EC]/90">
              Arrastra la cabecera de cualquier panel para acoplarlo a otra zona (Izquierda, Derecha, Abajo, Centro) o haz clic en el icono <strong>↗</strong> para abrirlo en una ventana externa en otro monitor. Todas las ventanas comparten una única fuente de verdad sin duplicar cámaras ni GPU.
            </p>
          </div>

          <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
              <Keyboard className="h-3.5 w-3.5 text-[#FF2A1A]" /> ATAJOS DE TECLADO
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {SHORTCUTS.map(([keys, desc]) => (
                <div
                  key={keys}
                  className="flex items-center justify-between gap-2 rounded-[2px] border border-white/10 bg-[#0D0D0F] px-2 py-1"
                >
                  <span className="text-[11px] text-[#A9A5A0]">{desc}</span>
                  <kbd className="shrink-0 rounded-[2px] border border-white/15 bg-[#151517] px-1.5 py-0.5 text-[9px] font-bold ds-tabular text-[#F4F1EC]">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-2.5 text-[11px] text-[#A9A5A0]">
            <div className="flex items-center gap-2">
              <img src={assetUrl('icons/icon-small.svg')} alt="Wow! Studio" className="h-5 w-5" />
              <span>
                App creada por <strong className="text-[#F4F1EC]">Josi Ayensa</strong> · Modificada y editada por{' '}
                <strong className="text-[#F4F1EC]">Rubén Araico</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetOnboarding();
                onClose();
              }}
              className="text-[10px] font-bold uppercase text-[#FF2A1A] hover:underline"
            >
              Mostrar guía rápida
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
