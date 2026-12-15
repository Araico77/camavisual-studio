import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Plus, Radio, Smartphone, Trash2, X } from 'lucide-react';
import type { AudiencePeer } from '../../types/visuals';
import { useModalA11y } from '../../hooks/useModalA11y';
import { assetUrl } from '../../utils/assetUrl';

interface AudienceCamModalProps {
  isOpen: boolean;
  sessionCode: string;
  manualAdmission: boolean;
  onManualAdmissionChange: (manual: boolean) => void;
  peers: AudiencePeer[];
  onStartSession: () => Promise<void>;
  onStopSession: () => void;
  onAdmitPeer: (peerId: string) => void;
  onSetLivePeer: (peerId: string | null) => void;
  onRejectPeer: (peerId: string) => void;
  onAddAudienceLayer: () => void;
  onClose: () => void;
}

export function AudienceCamModal({
  isOpen,
  sessionCode,
  manualAdmission,
  onManualAdmissionChange,
  peers,
  onStartSession,
  onStopSession,
  onAdmitPeer,
  onSetLivePeer,
  onRejectPeer,
  onAddAudienceLayer,
  onClose,
}: AudienceCamModalProps) {
  const [baseUrl, setBaseUrl] = useState(
    () => `${window.location.origin}${import.meta.env.BASE_URL || '/'}`,
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const modalRef = useModalA11y(isOpen, onClose);

  const shareUrl = sessionCode ? `${baseUrl.replace(/\/$/, '')}/?cam=${sessionCode}` : '';

  useEffect(() => {
    if (!shareUrl) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(shareUrl, { width: 220, margin: 1, color: { dark: '#070707', light: '#F4F1EC' } })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  if (!isOpen) return null;

  const handleStart = async () => {
    setStarting(true);
    setErrorMsg(null);
    try {
      await onStartSession();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error de conexión WebRTC');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070707]/85 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-audience-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/12 bg-[#070707] px-4 py-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
            <h2 id="cv-audience-title" className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#F4F1EC]">
              Cámaras del Público
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Cámaras del Público"
            className="ds-btn-secondary rounded-[3px] p-1"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="cv-scroll grid grid-cols-1 gap-4 overflow-y-auto p-4 sm:grid-cols-12">
          <div className="space-y-3 sm:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {!sessionCode ? (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void handleStart()}
                  className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em] disabled:opacity-40"
                >
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{starting ? 'Cargando...' : 'Iniciar Sesión del Público'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStopSession}
                  className="rounded-[3px] border border-[#FF4D4D] bg-[#5E0B10] px-3 py-1.5 text-xs font-bold uppercase text-white hover:bg-[#A80D12]"
                >
                  Detener Sesión ({sessionCode})
                </button>
              )}

              <button
                type="button"
                onClick={onAddAudienceLayer}
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
                <span>Añadir capa &apos;Cámara del Público&apos; a la escena</span>
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="rounded-[3px] border border-[#FF4D4D] bg-[#5E0B10]/70 p-2 text-xs text-[#F4F1EC]">
                {errorMsg}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                Admisión previa
              </span>
              <select
                value={manualAdmission ? 'manual' : 'auto'}
                onChange={(ev) => onManualAdmissionChange(ev.target.value === 'manual')}
                className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-1.5 text-xs text-[#F4F1EC]"
              >
                <option value="manual">Admisión previa: Manual (Recomendado)</option>
                <option value="auto">Admisión automática</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                URL base HTTPS (para QR móvil)
              </span>
              <input
                type="url"
                value={baseUrl}
                onChange={(ev) => setBaseUrl(ev.target.value)}
                className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-1.5 ds-tabular text-xs text-[#F4F1EC]"
              />
            </label>

            <div className="space-y-1.5">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#A9A5A0]">
                Dispositivos conectados ({peers.length})
              </h3>
              {peers.length === 0 ? (
                <div className="rounded-[4px] border border-dashed border-white/15 bg-[#070707] p-3 text-xs text-[#A9A5A0]">
                  Ningún móvil conectado todavía. Escanea el QR desde un teléfono (640×480 · 15–24 FPS solo vídeo).
                </div>
              ) : (
                <div className="space-y-1.5">
                  {peers.map((p) => (
                    <div
                      key={p.peerId}
                      className="flex items-center justify-between gap-2 rounded-[4px] border border-white/12 bg-[#151517] px-2.5 py-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#F4F1EC]">{p.label}</div>
                        <div className="text-[10px] uppercase tracking-[0.08em] text-[#A9A5A0]">
                          {p.status === 'live'
                            ? 'EN VISUAL'
                            : p.status === 'available'
                              ? 'Disponible'
                              : 'En espera de admisión'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {p.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onAdmitPeer(p.peerId)}
                            className="inline-flex items-center gap-1 rounded-[3px] border border-[#50C878] bg-[#50C878]/15 px-2 py-1 text-[11px] font-bold text-[#50C878]"
                          >
                            <Check className="h-3 w-3" />
                            <span>Admitir</span>
                          </button>
                        )}
                        {p.status !== 'pending' && (
                          <button
                            type="button"
                            onClick={() => onSetLivePeer(p.status === 'live' ? null : p.peerId)}
                            className={`rounded-[3px] border px-2 py-1 text-[11px] font-bold uppercase ${
                              p.status === 'live'
                                ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                                : 'ds-btn-primary'
                            }`}
                          >
                            {p.status === 'live' ? 'Quitar' : 'Enviar a Visual'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRejectPeer(p.peerId)}
                          aria-label={`Desconectar ${p.label}`}
                          className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: QR Preview */}
          <div className="flex flex-col items-center justify-center rounded-[4px] border border-white/12 bg-[#070707] p-4 text-center sm:col-span-5">
            {qrDataUrl ? (
              <>
                <img
                  src={qrDataUrl}
                  alt={`Código QR para sesión ${sessionCode}`}
                  className="h-48 w-48 rounded-[3px] bg-[#F4F1EC] p-2"
                />
                <div className="mt-2 ds-tabular text-xs font-extrabold uppercase tracking-[0.12em] text-[#FF2A1A]">
                  Sesión {sessionCode}
                </div>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 max-w-full truncate ds-tabular text-[10px] text-[#A9A5A0] underline decoration-[#FF2A1A] hover:text-[#F4F1EC]"
                >
                  {shareUrl}
                </a>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 py-8 text-xs text-[#A9A5A0]">
                <img src={assetUrl('icons/icon-master.svg')} alt="" className="h-12 w-12 opacity-75" aria-hidden="true" />
                <span>Inicia una sesión para generar el QR</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-white/12 bg-[#070707] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="ds-btn-primary rounded-[3px] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.08em]"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
