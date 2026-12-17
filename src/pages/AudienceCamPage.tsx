import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Radio, RefreshCw, VideoOff } from 'lucide-react';
import { AudienceMobileClient } from '../services/audienceRtc';
import { assetUrl } from '../utils/assetUrl';

interface AudienceCamPageProps {
  sessionCode: string;
}

interface DeviceOption {
  deviceId: string;
  label: string;
}

export function AudienceCamPage({ sessionCode }: AudienceCamPageProps) {
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [devices, setDevices] = useState<DeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [camStatus, setCamStatus] = useState<
    'requesting' | 'ready' | 'connecting' | 'live' | 'error'
  >('requesting');
  const [statusLabel, setStatusLabel] = useState('Solicitando acceso a la cámara…');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const clientRef = useRef<AudienceMobileClient | null>(null);
  const streamingRef = useRef(false);
  streamingRef.current = streaming;

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const refreshDeviceList = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list
        .filter((d) => d.kind === 'videoinput')
        .map((d, i) => ({
          deviceId: d.deviceId,
          label: d.label || `Cámara ${i + 1}`,
        }));
      setDevices(cams);
    } catch {
      // Ignore enumeration errors
    }
  }, []);

  const acquireCameraStream = useCallback(
    async (mode: 'environment' | 'user', deviceId?: string): Promise<MediaStream> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Este navegador móvil no soporta acceso a cámara (requiere HTTPS).');
      }
      const attempts: MediaStreamConstraints[] = deviceId
        ? [
            {
              video: {
                deviceId: { exact: deviceId },
                width: { ideal: 640 },
                height: { ideal: 480 },
                frameRate: { ideal: 24 },
              },
              audio: false,
            },
            { video: { deviceId: { ideal: deviceId } }, audio: false },
            { video: true, audio: false },
          ]
        : [
            {
              video: {
                facingMode: { ideal: mode },
                width: { ideal: 640 },
                height: { ideal: 480 },
                frameRate: { ideal: 24 },
              },
              audio: false,
            },
            { video: { facingMode: mode }, audio: false },
            { video: true, audio: false },
          ];

      let lastErr: unknown = null;
      for (const constraints of attempts) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          if (
            err instanceof DOMException &&
            (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
          ) {
            throw err;
          }
        }
      }
      throw lastErr ?? new Error('No se pudo abrir la cámara.');
    },
    [],
  );

  const initCamera = useCallback(
    async (mode: 'environment' | 'user', deviceId?: string) => {
      const prevStream = streamRef.current;
      setCamStatus(streamingRef.current ? 'live' : 'requesting');
      if (!streamingRef.current) {
        setStatusLabel('Solicitando acceso a la cámara…');
      }
      setErrorMsg(null);
      try {
        // Release old track before opening another lens (required on most Android/iOS devices)
        prevStream?.getTracks().forEach((t) => t.stop());
        const stream = await acquireCameraStream(mode, deviceId);
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
          videoRef.current.playsInline = true;
          await videoRef.current.play().catch(() => {});
        }

        // If already streaming to Stage, hot-swap the WebRTC video track seamlessly
        if (streamingRef.current && clientRef.current) {
          clientRef.current.replaceVideoTrack(stream);
          setCamStatus('live');
          setStatusLabel('Transmitiendo en directo al escenario');
        } else {
          setCamStatus('ready');
          setStatusLabel('Listo para transmitir');
        }
        await refreshDeviceList();
      } catch (err) {
        setCamStatus('error');
        setStatusLabel('Cámara no disponible');
        if (err instanceof DOMException && err.name === 'NotReadableError') {
          setErrorMsg('La cámara está ocupada por otra aplicación.');
        } else if (err instanceof DOMException && err.name === 'NotFoundError') {
          setErrorMsg('No se ha detectado ninguna cámara disponible.');
        } else if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setErrorMsg('Permiso de cámara denegado.');
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'No se pudo iniciar la cámara.');
        }
      }
    },
    [acquireCameraStream, refreshDeviceList],
  );

  // Create/destroy WebRTC client once per page lifecycle (never drop stream when flipping camera)
  useEffect(() => {
    clientRef.current = new AudienceMobileClient();
    const onVis = () => {
      if (document.visibilityState === 'visible' && videoRef.current && streamRef.current) {
        void videoRef.current.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      clientRef.current?.disconnect();
      stopCamera();
    };
  }, [stopCamera]);

  // Switch camera lens cleanly
  useEffect(() => {
    void initCamera(facingMode, selectedDeviceId || undefined);
  }, [initCamera, facingMode, selectedDeviceId]);

  const handleFlipCamera = () => {
    setSelectedDeviceId('');
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleToggleStream = async () => {
    if (streaming) {
      clientRef.current?.disconnect();
      setStreaming(false);
      setCamStatus('ready');
      setStatusLabel('Listo para transmitir');
      return;
    }
    if (!streamRef.current || streamRef.current.getVideoTracks().every((t) => t.readyState === 'ended')) {
      await initCamera(facingMode, selectedDeviceId || undefined);
      if (!streamRef.current) return;
    }
    setErrorMsg(null);
    await clientRef.current?.connectAndStream(sessionCode, streamRef.current, (state, msg) => {
      if (state === 'connecting') {
        setCamStatus('connecting');
        setStatusLabel(msg || 'Conectando con el escenario...');
      } else if (state === 'connected') {
        setStreaming(true);
        setCamStatus('live');
        setStatusLabel(msg || 'Transmitiendo en directo al escenario');
      } else {
        setStreaming(false);
        setCamStatus('error');
        setStatusLabel('Error de conexión');
        setErrorMsg(msg || 'Error al conectar con el escenario.');
      }
    });
  };

  return (
    <main className="ds-shell-bg flex min-h-screen flex-col items-center justify-between p-4 text-[#F4F1EC]">
      {/* Header */}
      <header className="w-full max-w-md space-y-1 text-center pt-2">
        <div className="inline-flex items-center gap-2.5">
          <img
            src={assetUrl('icons/icon-master.svg')}
            alt="Wow! Studio Público"
            className="h-8 w-8 rounded-[3px] border border-[#FF2A1A]/50"
          />
          <h1 className="text-lg font-extrabold uppercase tracking-[-0.02em] text-[#F4F1EC]">
            Wow! Studio Público
          </h1>
        </div>
        <p className="ds-tabular text-xs font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
          Sesión <span className="text-[#FF2A1A]">{sessionCode}</span> · {statusLabel}
        </p>
      </header>

      {/* Camera Preview with Hexágono R Unavailable Placeholder */}
      <div className="my-4 w-full max-w-md overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#070707] shadow-2xl">
        <div className="relative aspect-[4/3] w-full bg-[#070707]">
          <video
            ref={videoRef}
            muted
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
          {camStatus === 'live' && (
            <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[2px] border border-[#FF2A1A] bg-[#5E0B10]/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-white">
              <span className="h-2 w-2 rounded-full bg-[#FF2A1A] animate-pulse" />
              EN DIRECTO
            </span>
          )}
          {camStatus === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#070707]/95 p-6 text-center">
              <img
                src={assetUrl('icons/icon-master.svg')}
                alt=""
                className="h-12 w-12 opacity-90"
                aria-hidden="true"
              />
              <VideoOff className="h-5 w-5 text-[#FF4D4D]" aria-hidden="true" />
              <p className="text-xs font-medium text-[#F4F1EC]">{errorMsg}</p>
              <button
                type="button"
                onClick={() => void initCamera(facingMode, selectedDeviceId || undefined)}
                className="ds-btn-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-4 py-2 text-xs font-bold uppercase tracking-[0.08em]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reintentar cámara</span>
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-white/12 bg-[#0D0D0F] px-3 py-2 text-[11px] text-[#A9A5A0]">
          <span className="ds-tabular">640×480 · 24 FPS · Solo vídeo · Hasta 4 cámaras</span>
          <span className="font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
            {devices.find((d) => d.deviceId === selectedDeviceId)?.label ||
              (facingMode === 'environment' ? 'Cámara Trasera' : 'Cámara Frontal')}
          </span>
        </div>
      </div>

      {/* Multi-Camera Selector + Action Controls (>= 44px touch targets) */}
      <div className="w-full max-w-md space-y-2.5 pb-4">
        {devices.length > 1 && (
          <label className="block space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
              Seleccionar cámara activa ({devices.length} detectadas)
            </span>
            <select
              value={selectedDeviceId}
              onChange={(ev) => setSelectedDeviceId(ev.target.value)}
              className="min-h-[44px] w-full rounded-[4px] border border-white/15 bg-[#151517] px-3 py-2 text-xs text-[#F4F1EC]"
            >
              <option value="">Automática ({facingMode === 'environment' ? 'Trasera' : 'Frontal'})</option>
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          onClick={() => void handleToggleStream()}
          className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[4px] border text-sm font-extrabold uppercase tracking-[0.1em] transition-colors ${
            streaming
              ? 'border-[#FF2A1A] bg-[#5E0B10] text-white hover:bg-[#A80D12]'
              : 'ds-btn-primary'
          }`}
        >
          <Radio className="h-4 w-4" aria-hidden="true" />
          <span>{streaming ? 'Detener transmisión' : 'Comenzar transmisión'}</span>
        </button>

        <button
          type="button"
          onClick={handleFlipCamera}
          className="ds-btn-secondary flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] text-xs font-bold uppercase tracking-[0.08em]"
        >
          <Camera className="h-4 w-4 text-[#FF2A1A]" aria-hidden="true" />
          <span>{facingMode === 'environment' ? 'Cámara Trasera (Cambiar)' : 'Cámara Frontal (Cambiar)'}</span>
        </button>

        <footer className="pt-2 text-center text-[10px] text-[#A9A5A0]">
          App creada por <strong className="text-[#F4F1EC]">Josi Ayensa</strong> · Modificada y editada por{' '}
          <strong className="text-[#F4F1EC]">Rubén Araico</strong>
        </footer>
      </div>
    </main>
  );
}
