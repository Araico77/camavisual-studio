import { useRef, useState } from 'react';
import { Film, X } from 'lucide-react';
import type { AspectRatio, ExportSettings } from '../../types/visuals';
import { useModalA11y } from '../../hooks/useModalA11y';

interface ExportVideoModalProps {
  isOpen: boolean;
  variant: 'live' | 'studio';
  aspectRatio: AspectRatio;
  studioClipCount: number;
  studioDurationSec: number;
  onStartExport: (
    settings: ExportSettings,
    onProgress: (pct: number) => void,
    signal: AbortSignal,
  ) => Promise<void>;
  onClose: () => void;
}

const DURATIONS = [5, 10, 15, 30, 60] as const;

export function ExportVideoModal({
  isOpen,
  variant,
  aspectRatio,
  studioClipCount,
  studioDurationSec,
  onStartExport,
  onClose,
}: ExportVideoModalProps) {
  const [resolution, setResolution] = useState<ExportSettings['resolution']>('1080P');
  const [mode, setMode] = useState<ExportSettings['mode']>('frame');
  const [durationSec, setDurationSec] = useState<number>(10);
  const [autoDuration, setAutoDuration] = useState<boolean>(variant === 'studio');
  const [fps, setFps] = useState<30 | 60>(30);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const handleClose = () => {
    abortRef.current?.abort();
    setExporting(false);
    setProgress(0);
    onClose();
  };

  const modalRef = useModalA11y(isOpen, handleClose);

  if (!isOpen) return null;

  const isStudioEmpty = variant === 'studio' && studioClipCount === 0;

  const handleRun = async () => {
    if (isStudioEmpty) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setExporting(true);
    setProgress(0);
    try {
      await onStartExport(
        {
          resolution,
          mode,
          durationSec:
            variant === 'studio' && autoDuration ? Math.max(2, Math.round(studioDurationSec)) : durationSec,
          autoDuration,
          fps,
        },
        setProgress,
        ctrl.signal,
      );
      setExporting(false);
    } catch (err) {
      setExporting(false);
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        window.alert(
          err instanceof Error
            ? err.message
            : 'No se pudo iniciar la grabación de vídeo en este navegador.',
        );
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070707]/85 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-export-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/12 bg-[#070707] px-4 py-3">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
            <h2 id="cv-export-title" className="text-sm font-extrabold uppercase tracking-[0.06em] text-[#F4F1EC]">
              {variant === 'studio' ? 'Exportar Línea de Tiempo Pro' : 'Exportar Vídeo Pro'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar exportación"
            className="ds-btn-secondary rounded-[3px] p-1"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-4 text-xs">
          {variant === 'studio' && (
            <div className="rounded-[3px] border border-white/12 bg-[#151517] px-3 py-2 text-[11px] ds-tabular text-[#A9A5A0]">
              {studioClipCount} clip(s) · Solo vídeo · Formato {aspectRatio}
            </div>
          )}

          {isStudioEmpty && (
            <div role="alert" className="rounded-[3px] border border-[#FFB020] bg-[#FFB020]/10 px-3 py-2 text-xs text-[#FFB020]">
              No hay ningún elemento en la línea de tiempo para exportar.
            </div>
          )}

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A9A5A0]">
              Resolución
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['720P', '1080P', '4K'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={resolution === r}
                  onClick={() => setResolution(r)}
                  className={`rounded-[3px] border py-2 ds-tabular font-bold transition-colors ${
                    resolution === r
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A9A5A0]">
              Modo de Render
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['frame', 'Frame a Frame'],
                  ['realtime', 'Tiempo Real'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`rounded-[3px] border py-2 font-bold uppercase tracking-[0.06em] transition-colors ${
                    mode === m
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A9A5A0]">
              Duración
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {variant === 'studio' && (
                <button
                  type="button"
                  aria-pressed={autoDuration}
                  onClick={() => setAutoDuration(true)}
                  className={`rounded-[3px] border px-2.5 py-1.5 font-bold ${
                    autoDuration
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
                  }`}
                >
                  Auto ({Math.round(studioDurationSec)}s)
                </button>
              )}
              {DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={!autoDuration && durationSec === sec}
                  onClick={() => {
                    setAutoDuration(false);
                    setDurationSec(sec);
                  }}
                  className={`rounded-[3px] border px-2.5 py-1.5 ds-tabular ${
                    !autoDuration && durationSec === sec
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={600}
                value={durationSec}
                aria-label="Duración personalizada en segundos"
                onChange={(ev) => {
                  setAutoDuration(false);
                  setDurationSec(Math.max(1, Number(ev.target.value) || 5));
                }}
                className="w-16 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1.5 text-center ds-tabular text-[#F4F1EC]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A9A5A0]">
              Cuadros por segundo (FPS)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {([30, 60] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  aria-pressed={fps === rate}
                  onClick={() => setFps(rate)}
                  className={`rounded-[3px] border py-2 ds-tabular font-bold ${
                    fps === rate
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F]'
                  }`}
                >
                  {rate} fps
                </button>
              ))}
            </div>
          </div>

          {exporting && (
            <div className="space-y-1.5 rounded-[3px] border border-white/12 bg-[#070707] p-3">
              <div className="flex justify-between text-[11px]">
                <span className="font-bold uppercase tracking-[0.1em] text-[#FF2A1A]">Generando...</span>
                <span className="ds-tabular text-[#F4F1EC]">{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-[2px] bg-[#1C1C1F]">
                <div className="h-full bg-[#FF2A1A] transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/12 bg-[#070707] px-4 py-3">
          <span className="ds-tabular text-[11px] text-[#A9A5A0]">Salida: .mp4 · {aspectRatio}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="ds-btn-secondary rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em]"
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={exporting || isStudioEmpty}
              onClick={() => void handleRun()}
              className="ds-btn-primary rounded-[3px] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.08em] disabled:opacity-40"
            >
              {exporting ? 'Generando...' : 'Exportar .mp4'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
