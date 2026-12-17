import type { Layer } from '../types/visuals';

interface ExternalCameraRuntime {
  id: string;
  deviceId: string;
  stream: MediaStream;
  video: HTMLVideoElement;
  paused: boolean;
}

export interface VideoInputDeviceInfo {
  deviceId: string;
  label: string;
}

const MAX_CONCURRENT_CAMERAS = 4;

/**
 * Ensures live WebRTC / camera / screen <video> elements stay mounted inside an
 * invisible in-DOM sink so Chromium, Edge, and WebKit NEVER suspend hardware
 * decoding when modals close or while rendering into WebGL textures.
 */
function ensureHiddenMediaSink(): HTMLDivElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  let sink = document.getElementById('cv-live-media-sink') as HTMLDivElement | null;
  if (!sink) {
    sink = document.createElement('div');
    sink.id = 'cv-live-media-sink';
    sink.setAttribute('aria-hidden', 'true');
    sink.style.position = 'fixed';
    sink.style.left = '-9999px';
    sink.style.bottom = '0';
    sink.style.width = '2px';
    sink.style.height = '2px';
    sink.style.opacity = '0.001';
    sink.style.pointerEvents = 'none';
    sink.style.overflow = 'hidden';
    sink.style.zIndex = '-1';
    document.body.appendChild(sink);
  }
  return sink;
}

function createMountedStreamVideo(stream: MediaStream): HTMLVideoElement {
  const vid = document.createElement('video');
  vid.muted = true;
  vid.autoplay = true;
  vid.playsInline = true;
  vid.setAttribute('muted', '');
  vid.setAttribute('autoplay', '');
  vid.setAttribute('playsinline', '');
  vid.width = 640;
  vid.height = 480;
  vid.style.width = '2px';
  vid.style.height = '2px';
  vid.srcObject = stream;

  const sink = ensureHiddenMediaSink();
  if (sink) {
    sink.appendChild(vid);
  }

  const tryPlay = () => {
    void vid.play().catch(() => {});
  };
  vid.addEventListener('loadedmetadata', tryPlay);
  vid.addEventListener('canplay', tryPlay);
  tryPlay();

  return vid;
}

function unmountStreamVideo(vid: HTMLVideoElement | null): void {
  if (!vid) return;
  try {
    vid.pause();
    vid.srcObject = null;
    if (vid.parentNode) {
      vid.parentNode.removeChild(vid);
    }
  } catch {
    // Ignore cleanup errors
  }
}

function isVideoFrameReady(v: HTMLVideoElement | null | undefined): v is HTMLVideoElement {
  return Boolean(v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0);
}

export class MediaSourceManager {
  private webcamStream: MediaStream | null = null;
  private webcamVideo: HTMLVideoElement | null = null;

  private screenStream: MediaStream | null = null;
  private screenVideo: HTMLVideoElement | null = null;

  private audienceVideo: HTMLVideoElement | null = null;
  private audienceStream: MediaStream | null = null;
  private audiencePeerVideos = new Map<string, { stream: MediaStream; video: HTMLVideoElement }>();

  private externalCameras = new Map<string, ExternalCameraRuntime>();
  private remoteFrames = new Map<string, ImageBitmap | HTMLImageElement>();

  private imageCache = new Map<string, HTMLImageElement>();
  private videoCache = new Map<string, HTMLVideoElement>();
  private bridgeCanvas: HTMLCanvasElement | null = null;
  private bridgeCtx: CanvasRenderingContext2D | null = null;

  public async enumerateVideoDevices(): Promise<VideoInputDeviceInfo[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === 'videoinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Cámara ${idx + 1}`,
      }));
  }

  public formatCameraError(err: unknown): string {
    if (err instanceof DOMException) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        return 'Permiso de cámara denegado por el navegador.';
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        return 'No se ha encontrado ninguna cámara conectada.';
      }
      if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        return 'La cámara está ocupada por otra aplicación o pestaña.';
      }
      if (err.name === 'OverconstrainedError') {
        return 'El dispositivo seleccionado ya no está disponible o no admite la resolución.';
      }
    }
    return err instanceof Error ? err.message : 'No se pudo conectar la cámara.';
  }

  public async startExternalCamera(
    cameraId: string,
    deviceId: string,
    onDisconnect?: () => void,
  ): Promise<MediaStream> {
    this.stopExternalCamera(cameraId);

    const activeCount = this.externalCameras.size;
    if (activeCount >= MAX_CONCURRENT_CAMERAS) {
      throw new Error(
        `Límite de rendimiento alcanzado (${MAX_CONCURRENT_CAMERAS} cámaras simultáneas activas). Desconecta una cámara antes de añadir otra.`,
      );
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Este navegador no soporta acceso a cámaras (getUserMedia).');
    }

    try {
      let stream: MediaStream;
      try {
        const videoConstraints: MediaTrackConstraints = deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } };
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
      } catch {
        // Fallback for devices that reject ideal 720p or exact deviceId
        stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId ? { deviceId: { ideal: deviceId } } : true,
          audio: false,
        });
      }

      const vid = createMountedStreamVideo(stream);

      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          this.stopExternalCamera(cameraId);
          onDisconnect?.();
        };
      }

      this.externalCameras.set(cameraId, {
        id: cameraId,
        deviceId,
        stream,
        video: vid,
        paused: false,
      });

      return stream;
    } catch (err) {
      this.stopExternalCamera(cameraId);
      throw new Error(this.formatCameraError(err));
    }
  }

  public stopExternalCamera(cameraId: string): void {
    const rt = this.externalCameras.get(cameraId);
    if (!rt) return;
    rt.stream.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    unmountStreamVideo(rt.video);
    this.externalCameras.delete(cameraId);
  }

  public setExternalCameraPaused(cameraId: string, paused: boolean): void {
    const rt = this.externalCameras.get(cameraId);
    if (!rt || rt.paused === paused) return;
    rt.paused = paused;
    if (paused) {
      rt.video.pause();
    } else {
      void rt.video.play().catch(() => {});
    }
  }

  public getExternalCameraStream(cameraId: string): MediaStream | null {
    return this.externalCameras.get(cameraId)?.stream ?? null;
  }

  public getExternalCameraVideo(cameraId: string): HTMLVideoElement | null {
    return this.externalCameras.get(cameraId)?.video ?? null;
  }

  public getActiveExternalCameraIds(): string[] {
    return Array.from(this.externalCameras.keys());
  }

  public async toggleWebcam(): Promise<boolean> {
    if (this.webcamStream) {
      this.stopWebcam();
      return false;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      this.webcamStream = stream;
      this.webcamVideo = createMountedStreamVideo(stream);
      return true;
    } catch (err) {
      this.stopWebcam();
      throw new Error(this.formatCameraError(err));
    }
  }

  public stopWebcam(): void {
    if (this.webcamStream) {
      this.webcamStream.getTracks().forEach((t) => t.stop());
      this.webcamStream = null;
    }
    unmountStreamVideo(this.webcamVideo);
    this.webcamVideo = null;
  }

  public getWebcamVideo(): HTMLVideoElement | null {
    return this.webcamVideo;
  }

  public async toggleScreenCapture(): Promise<boolean> {
    if (this.screenStream) {
      this.stopScreenCapture();
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      this.screenStream = stream;
      this.screenVideo = createMountedStreamVideo(stream);

      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => this.stopScreenCapture();
      }
      return true;
    } catch {
      this.stopScreenCapture();
      throw new Error('No se pudo iniciar la captura de pantalla.');
    }
  }

  public stopScreenCapture(): void {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
    }
    unmountStreamVideo(this.screenVideo);
    this.screenVideo = null;
  }

  public getScreenVideo(): HTMLVideoElement | null {
    return this.screenVideo;
  }

  public setAudienceStream(stream: MediaStream | null): void {
    if (this.audienceStream === stream && this.audienceVideo) {
      void this.audienceVideo.play().catch(() => {});
      return;
    }
    this.audienceStream = stream;
    unmountStreamVideo(this.audienceVideo);
    this.audienceVideo = null;
    if (!stream) return;
    this.audienceVideo = createMountedStreamVideo(stream);
  }

  public getAudienceVideo(): HTMLVideoElement | null {
    if (isVideoFrameReady(this.audienceVideo)) return this.audienceVideo;
    for (const rec of this.audiencePeerVideos.values()) {
      if (isVideoFrameReady(rec.video)) return rec.video;
    }
    return this.audienceVideo;
  }

  public hasAudienceStream(): boolean {
    return this.audienceStream !== null || this.audiencePeerVideos.size > 0;
  }

  public syncAudiencePeerStreams(peers: { peerId: string; stream?: MediaStream }[]): void {
    const activeIds = new Set<string>();
    for (const p of peers) {
      if (!p.stream) continue;
      activeIds.add(p.peerId);
      const existing = this.audiencePeerVideos.get(p.peerId);
      if (existing && existing.stream === p.stream) {
        if (existing.video.paused) {
          void existing.video.play().catch(() => {});
        }
        continue;
      }
      if (existing) {
        unmountStreamVideo(existing.video);
      }
      const vid = createMountedStreamVideo(p.stream);
      this.audiencePeerVideos.set(p.peerId, { stream: p.stream, video: vid });
    }
    for (const [id, rec] of Array.from(this.audiencePeerVideos.entries())) {
      if (!activeIds.has(id)) {
        unmountStreamVideo(rec.video);
        this.audiencePeerVideos.delete(id);
      }
    }
  }

  public clearAudiencePeerStreams(): void {
    for (const rec of this.audiencePeerVideos.values()) {
      unmountStreamVideo(rec.video);
    }
    this.audiencePeerVideos.clear();
  }

  /**
   * Captures a live media TexImageSource as a compact JPEG DataURL string so
   * BroadcastChannel can reliably sync live mobile/webcam/screen/video frames
   * to StageOutputPage (?stage=1) across all browsers without DataCloneError.
   */
  public captureFrameAsDataUrl(source: TexImageSource, maxWidth = 640): string | null {
    let srcW = 0;
    let srcH = 0;
    if (source instanceof HTMLVideoElement) {
      if (!isVideoFrameReady(source)) return null;
      srcW = source.videoWidth;
      srcH = source.videoHeight;
    } else if (source instanceof HTMLImageElement) {
      if (!source.complete || source.naturalWidth === 0) return null;
      srcW = source.naturalWidth;
      srcH = source.naturalHeight;
    } else if (source instanceof HTMLCanvasElement) {
      srcW = source.width;
      srcH = source.height;
    } else if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
      srcW = source.width;
      srcH = source.height;
    }
    if (srcW <= 0 || srcH <= 0) return null;

    const scale = Math.min(1, maxWidth / srcW);
    const dstW = Math.max(64, Math.round(srcW * scale));
    const dstH = Math.max(48, Math.round(srcH * scale));

    if (!this.bridgeCanvas) {
      this.bridgeCanvas = document.createElement('canvas');
      this.bridgeCtx = this.bridgeCanvas.getContext('2d');
    }
    if (!this.bridgeCtx) return null;
    if (this.bridgeCanvas.width !== dstW || this.bridgeCanvas.height !== dstH) {
      this.bridgeCanvas.width = dstW;
      this.bridgeCanvas.height = dstH;
    }
    try {
      this.bridgeCtx.drawImage(source as CanvasImageSource, 0, 0, dstW, dstH);
      return this.bridgeCanvas.toDataURL('image/jpeg', 0.78);
    } catch {
      return null;
    }
  }

  /**
   * Used by StageOutputPage (?stage=1) to receive live video/screen/camera frames synced from Console.
   * Double-buffers decoded Images so frames NEVER flicker black while decoding.
   */
  public setRemoteFrame(mediaKey: string, frame: ImageBitmap | string): void {
    if (typeof frame === 'string') {
      const nextImg = new Image();
      nextImg.onload = () => {
        if (nextImg.naturalWidth > 0 && nextImg.naturalHeight > 0) {
          this.remoteFrames.set(mediaKey, nextImg);
        }
      };
      nextImg.src = frame;
    } else {
      const prev = this.remoteFrames.get(mediaKey);
      if (prev && typeof (prev as ImageBitmap).close === 'function') {
        try {
          (prev as ImageBitmap).close();
        } catch {
          // Ignore
        }
      }
      this.remoteFrames.set(mediaKey, frame);
    }
  }

  /**
   * Keeps all playing video streams active across fullscreen transitions and modal closes.
   */
  public ensureVideosPlaying(): void {
    const list: (HTMLVideoElement | null)[] = [
      this.webcamVideo,
      this.screenVideo,
      this.audienceVideo,
      ...Array.from(this.audiencePeerVideos.values()).map((p) => p.video),
      ...Array.from(this.externalCameras.values())
        .filter((c) => !c.paused)
        .map((c) => c.video),
      ...Array.from(this.videoCache.values()),
    ];
    for (const v of list) {
      if (v && v.paused && !v.ended) {
        void v.play().catch(() => {});
      }
    }
  }

  public getMediaKeyForLayer(layer: Layer): string | null {
    if (layer.generator === 'screenCapture') return 'screenCapture';
    if (layer.generator === 'audienceCam') {
      return layer.cameraId ? `camera:${layer.cameraId}` : 'audienceCam';
    }
    if (layer.generator === 'webcam') {
      return layer.cameraId ? `camera:${layer.cameraId}` : 'webcam';
    }
    if (layer.generator === 'video' && layer.videoUrl) return `video:${layer.id}`;
    if (layer.generator === 'image' && layer.mediaUrl) return `image:${layer.id}`;
    return null;
  }

  public resolveLayerMedia(layer: Layer): TexImageSource | null {
    if (layer.generator === 'webcam') {
      if (layer.cameraId) {
        const ext = this.externalCameras.get(layer.cameraId);
        if (ext && !ext.paused && isVideoFrameReady(ext.video)) return ext.video;
        const remote = this.remoteFrames.get(`camera:${layer.cameraId}`);
        if (remote) return remote;
      }
      if (isVideoFrameReady(this.webcamVideo)) return this.webcamVideo;
      return this.remoteFrames.get('webcam') ?? null;
    }
    if (layer.generator === 'screenCapture') {
      if (isVideoFrameReady(this.screenVideo)) return this.screenVideo;
      return this.remoteFrames.get('screenCapture') ?? null;
    }
    if (layer.generator === 'audienceCam') {
      if (layer.cameraId) {
        const mobilePeer = this.audiencePeerVideos.get(layer.cameraId);
        if (mobilePeer && isVideoFrameReady(mobilePeer.video)) return mobilePeer.video;
        const ext = this.externalCameras.get(layer.cameraId);
        if (ext && !ext.paused && isVideoFrameReady(ext.video)) return ext.video;
        const remote = this.remoteFrames.get(`camera:${layer.cameraId}`);
        if (remote) return remote;
      }
      if (isVideoFrameReady(this.audienceVideo)) return this.audienceVideo;
      for (const peer of this.audiencePeerVideos.values()) {
        if (isVideoFrameReady(peer.video)) return peer.video;
      }
      return this.remoteFrames.get('audienceCam') ?? null;
    }
    if (layer.generator === 'image') {
      const effectiveUrl = layer.mediaUrl || layer.previewUrl || layer.thumbnailUrl;
      if (effectiveUrl) {
        let img = this.imageCache.get(effectiveUrl);
        if (!img) {
          img = new Image();
          if (/^https?:\/\//i.test(effectiveUrl)) {
            img.crossOrigin = 'anonymous';
          }
          img.src = effectiveUrl;
          this.imageCache.set(effectiveUrl, img);
        }
        if (img.complete && img.naturalWidth > 0) return img;
      }
      return this.remoteFrames.get(`image:${layer.id}`) ?? null;
    }
    if (layer.generator === 'video') {
      if (layer.videoUrl) {
        let vid = this.videoCache.get(layer.videoUrl);
        if (!vid) {
          vid = document.createElement('video');
          if (/^https?:\/\//i.test(layer.videoUrl)) {
            vid.crossOrigin = 'anonymous';
          }
          vid.src = layer.videoUrl;
          vid.loop = true;
          vid.muted = true;
          vid.autoplay = true;
          vid.playsInline = true;
          vid.setAttribute('muted', '');
          vid.setAttribute('autoplay', '');
          vid.setAttribute('playsinline', '');
          const sink = ensureHiddenMediaSink();
          if (sink) sink.appendChild(vid);
          void vid.play().catch(() => {});
          this.videoCache.set(layer.videoUrl, vid);
        } else if (vid.paused && !vid.ended && vid.readyState >= 2) {
          void vid.play().catch(() => {});
        }
        if (isVideoFrameReady(vid)) return vid;
      }
      // Immediate poster/thumbnail fallback while video decodes or after reload
      const thumbUrl = layer.previewUrl || layer.thumbnailUrl;
      if (thumbUrl) {
        let img = this.imageCache.get(thumbUrl);
        if (!img) {
          img = new Image();
          if (/^https?:\/\//i.test(thumbUrl)) img.crossOrigin = 'anonymous';
          img.src = thumbUrl;
          this.imageCache.set(thumbUrl, img);
        }
        if (img.complete && img.naturalWidth > 0) return img;
      }
      return this.remoteFrames.get(`video:${layer.id}`) ?? null;
    }
    return null;
  }

  public invalidateMediaUrl(url: string | null | undefined): void {
    if (!url) return;
    const vid = this.videoCache.get(url);
    if (vid) {
      unmountStreamVideo(vid);
      vid.src = '';
      this.videoCache.delete(url);
    }
    if (this.imageCache.has(url)) {
      this.imageCache.delete(url);
    }
    if (url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore
      }
    }
  }

  public dispose(): void {
    this.stopWebcam();
    this.stopScreenCapture();
    this.setAudienceStream(null);
    this.clearAudiencePeerStreams();
    for (const id of Array.from(this.externalCameras.keys())) {
      this.stopExternalCamera(id);
    }
    for (const v of this.videoCache.values()) {
      unmountStreamVideo(v);
      v.src = '';
    }
    for (const frame of this.remoteFrames.values()) {
      if (typeof (frame as ImageBitmap).close === 'function') {
        try {
          (frame as ImageBitmap).close();
        } catch {
          // Ignore
        }
      }
    }
    this.remoteFrames.clear();
    this.videoCache.clear();
    this.imageCache.clear();
  }
}
