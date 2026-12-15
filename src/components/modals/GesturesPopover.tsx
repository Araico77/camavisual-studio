import { X } from 'lucide-react';
import type { GestureConfig, HandMetrics } from '../../types/visuals';
import { useModalA11y } from '../../hooks/useModalA11y';

interface GesturesPopoverProps {
  isOpen: boolean;
  config: GestureConfig;
  hand: HandMetrics;
  onChangeConfig: (patch: Partial<GestureConfig>) => void;
  onClose: () => void;
}

export function GesturesPopover({
  isOpen,
  config,
  hand,
  onChangeConfig,
  onClose,
}: GesturesPopoverProps) {
  const popRef = useModalA11y(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-[#070707]/60 pt-24 px-3 sm:justify-start sm:pl-48"
      onClick={onClose}
    >
      <div
        ref={popRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-gestures-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-xs rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] p-3.5 text-xs shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-2">
          <h2 id="cv-gestures-title" className="font-extrabold uppercase tracking-[0.08em] text-[#F4F1EC]">
            Control por Gestos
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de gestos"
            className="ds-btn-secondary rounded-[2px] p-1"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-[4px] border border-white/12 bg-[#070707] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="uppercase tracking-[0.1em] text-[#A9A5A0]">Estado</span>
            <span className={hand.detected ? 'font-bold text-[#50C878]' : 'text-[#A9A5A0]'}>
              {hand.detected ? hand.gesture : 'Sin mano'}
            </span>
          </div>
          <div className="flex gap-1.5 text-[11px]">
            <span
              className={`flex-1 rounded-[3px] border px-2 py-1 text-center ${
                hand.gesture === 'Open_Palm'
                  ? 'border-[#50C878] bg-[#50C878]/15 text-[#F4F1EC]'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              ✋ Palma abierta
            </span>
            <span
              className={`flex-1 rounded-[3px] border px-2 py-1 text-center ${
                hand.gesture === 'Closed_Fist'
                  ? 'border-[#FFB020] bg-[#FFB020]/15 text-[#F4F1EC]'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
              }`}
            >
              ✊ Puño cerrado
            </span>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
            Fuente de vídeo
          </span>
          <select
            value={config.source}
            onChange={(ev) =>
              onChangeConfig({ source: ev.target.value as 'webcam' | 'audience' })
            }
            className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1.5 text-xs text-[#F4F1EC]"
          >
            <option value="webcam">Webcam local</option>
            <option value="audience">Móvil Público</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
            Alcance
          </span>
          <select
            value={config.scope}
            onChange={(ev) =>
              onChangeConfig({ scope: ev.target.value as 'scene' | 'layer' })
            }
            className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1.5 text-xs text-[#F4F1EC]"
          >
            <option value="scene">Toda la escena</option>
            <option value="layer">Solo capa activa</option>
          </select>
        </label>

        <label className="flex items-center justify-between gap-2 rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-2">
          <span className="text-[#F4F1EC]">✌️ Victoria → Siguiente escena</span>
          <input
            type="checkbox"
            checked={config.victoryNextScene}
            onChange={(ev) => onChangeConfig({ victoryNextScene: ev.target.checked })}
            className="accent-[#FF2A1A]"
          />
        </label>

        <button
          type="button"
          aria-pressed={config.paused}
          onClick={() => onChangeConfig({ paused: !config.paused })}
          className={`w-full rounded-[3px] border py-1.5 font-bold uppercase tracking-[0.06em] transition-colors ${
            config.paused
              ? 'border-[#FFB020] bg-[#FFB020]/15 text-[#FFB020]'
              : 'ds-btn-secondary'
          }`}
        >
          {config.paused ? '▶ Reanudar gestos' : '⏸ Pausar ahora'}
        </button>

        <p className="rounded-[3px] border border-white/10 bg-[#070707] p-2 text-[11px] leading-relaxed text-[#A9A5A0]">
          Asigna <strong className="text-[#F4F1EC]">Mano: X / Y / Pinza</strong> en el selector de
          modulación de cualquier parámetro del Editor de Capa.
        </p>
      </div>
    </div>
  );
}
