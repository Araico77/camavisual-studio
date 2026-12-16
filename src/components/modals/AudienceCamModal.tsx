import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Camera,
  Check,
  Plus,
  Radio,
  RefreshCw,
  Smartphone,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { AudiencePeer, ExternalCameraConfig } from '../../types/visuals';
import type { VideoInputDeviceInfo } from '../../services/mediaSources';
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
  // Block 2: Multi-camera exterior manager
  externalCameras: ExternalCameraConfig[];
  availableDevices: VideoInputDeviceInfo[];
  getCameraStream: (cameraId: string) => MediaStream | null;
  onRefreshDevices: () => Promise<void>;
  onAddExternalCamera: (deviceId: string, name: string) => Promise<void>;
  onRenameExternalCamera: (cameraId: string, name: string) => void;
  onChangeExternalCameraDevice: (cameraId: string, deviceId: string) => Promise<void>;
  onReconnectExternalCamera: (cameraId: string) => Promise<void>;
  onDeleteExternalCamera: (cameraId: string) => void;
  onInsertCameraToStage: (cameraId: string) => void;
  onSetPublicActiveCamera: (cameraId: string) => void;
  onClose: () => void;
}

function CameraPreviewVideo({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    if (stream) {
      void el.play().catch(() => {});
    }
    return () => {
      if (el) el.srcObject = null;
    };
  }, [stream]);

  if (!stream) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#070707] text-[10px] text-[#A9A5A0]">
        <Camera className="h-5 w-5 text-[#FF2A1A]/70" aria-hidden="true" />
        <span>Sin señal activa</span>
      </div>
    );
  }
  return <video ref={ref} muted playsInline autoPlay className="h-full w-full object-cover" />;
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
  externalCameras,
  availableDevices,
  getCameraStream,
  onRefreshDevices,
  onAddExternalCamera,
  onRenameExternalCamera,
  onChangeExternalCameraDevice,
  onReconnectExternalCamera,
  onDeleteExternalCamera,
  onInsertCameraToStage,
  onSetPublicActiveCamera,
  onClose,
}: AudienceCamModalProps) {
  const [activeTab, setActiveTab] = useState<'external' | 'mobile'>('external');
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [newCamName, setNewCamName] = useState('');
  const [addingCam, setAddingCam] = useState(false);
  const [camActionError, setCamActionError] = useState<string | null>(null);

  const [baseUrl, setBaseUrl] = useState(
    () => `${window.location.origin}${import.meta.env.BASE_URL || '/'}`,
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const modalRef = useModalA11y(isOpen, onClose);

  const shareUrl = sessionCode ? `${baseUrl.replace(/\/$/, '')}/?cam=${sessionCode}` : '';

  useEffect(() => {
    if (isOpen) {
      void onRefreshDevices();
    }
  }, [isOpen, onRefreshDevices]);

  useEffect(() => {
    if (!selectedDeviceId && availableDevices[0]) {
      setSelectedDeviceId(availableDevices[0].deviceId);
    }
  }, [availableDevices, selectedDeviceId]);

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

  const handleAddCamera = async () => {
    setAddingCam(true);
    setCamActionError(null);
    try {
      const label =
        newCamName.trim() || `Cámara Exterior ${externalCameras.length + 1}`;
      await onAddExternalCamera(selectedDeviceId, label);
      setNewCamName('');
    } catch (err) {
      setCamActionError(err instanceof Error ? err.message : 'No se pudo añadir la cámara.');
    } finally {
      setAddingCam(false);
    }
  };

  const statusBadge = (status: ExternalCameraConfig['status']) => {
    if (status === 'active') return 'border-[#50C878]/60 bg-[#070707] text-[#50C878]';
    if (status === 'requesting') return 'border-[#FFB020]/60 bg-[#070707] text-[#FFB020]';
    if (status === 'disconnected') return 'border-[#FFB020]/60 bg-[#261409] text-[#FFB020]';
    if (status === 'error') return 'border-[#FF4D4D]/70 bg-[#5E0B10] text-[#F4F1EC]';
    return 'border-white/15 bg-[#070707] text-[#A9A5A0]';
  };

  const statusText = (status: ExternalCameraConfig['status']) => {
    if (status === 'active') return 'Activa';
    if (status === 'requesting') return 'Solicitando permiso';
    if (status === 'disconnected') return 'Desconectada';
    if (status === 'error') return 'Error';
    return 'En espera';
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
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#070707] px-4 py-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
            <h2 id="cv-audience-title" className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#F4F1EC]">
              Modo Público · Gestor Multi-Cámara
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div role="tablist" className="inline-flex rounded-[4px] border border-white/12 bg-[#0D0D0F] p-0.5">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'external'}
                onClick={() => setActiveTab('external')}
                className={`rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] ${
                  activeTab === 'external'
                    ? 'bg-[#A80D12] text-white border border-[#FF2A1A]'
                    : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                Cámaras Exteriores ({externalCameras.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'mobile'}
                onClick={() => setActiveTab('mobile')}
                className={`rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] ${
                  activeTab === 'mobile'
                    ? 'bg-[#A80D12] text-white border border-[#FF2A1A]'
                    : 'text-[#A9A5A0] hover:text-[#F4F1EC]'
                }`}
              >
                Móviles QR ({peers.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar gestor de cámaras"
              className="ds-btn-secondary rounded-[3px] p-1"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="cv-scroll flex-1 overflow-y-auto p-4">
          {activeTab === 'external' ? (
            <div className="space-y-4">
              {/* Add External Camera Bar */}
              <section className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#F4F1EC]">
                      Añadir cámara exterior (USB / HDMI / Webcam)
                    </h3>
                    <p className="text-[11px] text-[#A9A5A0]">
                      Soporta 2 o más cámaras simultáneas con vista previa, posición y malla independientes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRefreshDevices()}
                    className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>Detectar dispositivos</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <label className="block sm:col-span-4">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                      Nombre editable
                    </span>
                    <input
                      type="text"
                      value={newCamName}
                      onChange={(ev) => setNewCamName(ev.target.value)}
                      placeholder={`Cámara Exterior ${externalCameras.length + 1}`}
                      className="mt-1 w-full rounded-[3px] border border-white/12 bg-[#070707] px-2.5 py-1.5 text-xs text-[#F4F1EC]"
                    />
                  </label>

                  <label className="block sm:col-span-5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                      Dispositivo de vídeo ({availableDevices.length})
                    </span>
                    <select
                      value={selectedDeviceId}
                      onChange={(ev) => setSelectedDeviceId(ev.target.value)}
                      className="mt-1 w-full rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1.5 text-xs text-[#F4F1EC]"
                    >
                      {availableDevices.length === 0 ? (
                        <option value="">Cámara predeterminada del sistema</option>
                      ) : (
                        availableDevices.map((d, i) => (
                          <option key={d.deviceId || `dev-${i}`} value={d.deviceId}>
                            {d.label || `Cámara ${i + 1}`}
                          </option>
                        ))
                      )}
                    </select>
                  </label>

                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="button"
                      disabled={addingCam}
                      onClick={() => void handleAddCamera()}
                      className="ds-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.06em] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{addingCam ? 'Conectando...' : 'Añadir cámara'}</span>
                    </button>
                  </div>
                </div>

                {camActionError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-[3px] border border-[#FF4D4D] bg-[#5E0B10]/70 px-2.5 py-2 text-xs text-[#F4F1EC]"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF4D4D]" aria-hidden="true" />
                    <span>{camActionError}</span>
                  </div>
                )}
              </section>

              {/* Active / Saved External Cameras Grid */}
              {externalCameras.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-[4px] border border-dashed border-white/15 bg-[#070707] px-4 py-10 text-center text-xs text-[#A9A5A0]">
                  <Video className="h-7 w-7 text-[#FF2A1A]/75" aria-hidden="true" />
                  <p>No hay cámaras exteriores configuradas todavía.</p>
                  <p className="text-[11px] text-[#A9A5A0]/80">
                    Pulsa &quot;Añadir cámara&quot; para conectar una o varias cámaras, previsualizarlas e insertarlas en el Stage.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {externalCameras.map((cam) => {
                    const stream = getCameraStream(cam.id);
                    return (
                      <article
                        key={cam.id}
                        className={`flex flex-col overflow-hidden rounded-[4px] border bg-[#151517] ${
                          cam.activeInPublic ? 'border-[#FF2A1A]' : 'border-white/12'
                        }`}
                      >
                        <div className="relative aspect-video w-full border-b border-white/10 bg-[#070707]">
                          <CameraPreviewVideo stream={stream} />
                          <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5">
                            <span
                              className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase ${statusBadge(
                                cam.status,
                              )}`}
                            >
                              {statusText(cam.status)}
                            </span>
                            {cam.activeInPublic && (
                              <span className="rounded-[2px] border border-[#FF2A1A] bg-[#5E0B10]/90 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                En Modo Público
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2 p-2.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              aria-label={`Nombre de ${cam.name}`}
                              value={cam.name}
                              onChange={(ev) => onRenameExternalCamera(cam.id, ev.target.value)}
                              className="flex-1 rounded-[2px] border border-white/12 bg-[#070707] px-2 py-1 text-xs font-bold text-[#F4F1EC]"
                            />
                          </div>

                          <select
                            aria-label={`Dispositivo de ${cam.name}`}
                            value={cam.deviceId}
                            onChange={(ev) =>
                              void onChangeExternalCameraDevice(cam.id, ev.target.value)
                            }
                            className="w-full rounded-[2px] border border-white/10 bg-[#070707] px-2 py-1 text-[11px] text-[#A9A5A0]"
                          >
                            <option value="">Dispositivo predeterminado</option>
                            {availableDevices.map((d, i) => (
                              <option key={d.deviceId || `opt-${i}`} value={d.deviceId}>
                                {d.label || `Cámara ${i + 1}`}
                              </option>
                            ))}
                          </select>

                          {cam.errorMessage && (
                            <p role="alert" className="text-[11px] text-[#FF4D4D]">
                              {cam.errorMessage}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
                            <button
                              type="button"
                              onClick={() => onInsertCameraToStage(cam.id)}
                              className="ds-btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-[2px] px-2 py-1 text-[10px] font-bold uppercase"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                              <span>Insertar en Stage</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onSetPublicActiveCamera(cam.id)}
                              className={`rounded-[2px] border px-2 py-1 text-[10px] font-bold uppercase ${
                                cam.activeInPublic
                                  ? 'border-[#FF2A1A] bg-[#5E0B10] text-white'
                                  : 'ds-btn-secondary'
                              }`}
                            >
                              {cam.activeInPublic ? 'Activa Público' : 'Mostrar Público'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void onReconnectExternalCamera(cam.id)}
                              title="Reconectar cámara"
                              aria-label={`Reconectar ${cam.name}`}
                              className="ds-btn-secondary rounded-[2px] p-1"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteExternalCamera(cam.id)}
                              title="Eliminar cámara y liberar tracks"
                              aria-label={`Eliminar ${cam.name}`}
                              className="ds-btn-secondary rounded-[2px] p-1 hover:border-[#FF4D4D] hover:text-[#FF4D4D]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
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
                    <span>Añadir capa &apos;Cámara del Público&apos;</span>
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
          )}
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
