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
      const videoConstraints: MediaTrackConstraints = deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 } };
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });

      const vid = document.createElement('video');
      vid.srcObject = stream;
      vid.muted = true;
      vid.playsInline = true;
      await vid.play();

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
    rt.video.pause();
    rt.video.srcObject = null;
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
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      this.webcamStream = stream;
      const vid = document.createElement('video');
      vid.srcObject = stream;
      vid.muted = true;
      vid.playsInline = true;
      await vid.play();
      this.webcamVideo = vid;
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
    if (this.webcamVideo) {
      this.webcamVideo.pause();
      this.webcamVideo.srcObject = null;
      this.webcamVideo = null;
    }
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
      const vid = document.createElement('video');
      vid.srcObject = stream;
      vid.muted = true;
      vid.playsInline = true;
      await vid.play();
      this.screenVideo = vid;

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
    if (this.screenVideo) {
      this.screenVideo.pause();
      this.screenVideo.srcObject = null;
      this.screenVideo = null;
    }
  }

  public getScreenVideo(): HTMLVideoElement | null {
    return this.screenVideo;
  }

  public setAudienceStream(stream: MediaStream | null): void {
    this.audienceStream = stream;
    if (!stream) {
      if (this.audienceVideo) {
        this.audienceVideo.pause();
        this.audienceVideo.srcObject = null;
        this.audienceVideo = null;
      }
      return;
    }
    const vid = document.createElement('video');
    vid.srcObject = stream;
    vid.muted = true;
    vid.playsInline = true;
    void vid.play().catch(() => {});
    this.audienceVideo = vid;
  }

  public getAudienceVideo(): HTMLVideoElement | null {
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
      if (existing && existing.stream === p.stream) continue;
      if (existing) {
        existing.video.pause();
        existing.video.srcObject = null;
      }
      const vid = document.createElement('video');
      vid.srcObject = p.stream;
      vid.muted = true;
      vid.playsInline = true;
      void vid.play().catch(() => {});
      this.audiencePeerVideos.set(p.peerId, { stream: p.stream, video: vid });
    }
    for (const [id, rec] of Array.from(this.audiencePeerVideos.entries())) {
      if (!activeIds.has(id)) {
        rec.video.pause();
        rec.video.srcObject = null;
        this.audiencePeerVideos.delete(id);
      }
    }
  }

  public clearAudiencePeerStreams(): void {
    for (const rec of this.audiencePeerVideos.values()) {
      rec.video.pause();
      rec.video.srcObject = null;
    }
    this.audiencePeerVideos.clear();
  }

  /**
   * Used by StageOutputPage (?stage=1) to receive live video/screen/camera frames synced from Console.
   */
  public setRemoteFrame(mediaKey: string, frame: ImageBitmap | string): void {
    const prev = this.remoteFrames.get(mediaKey);
    if (typeof frame === 'string') {
      const img = prev instanceof HTMLImageElement ? prev : new Image();
      img.src = frame;
      this.remoteFrames.set(mediaKey, img);
    } else {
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
   * Keeps all playing video streams active across fullscreen transitions.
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
      if (v && v.paused && !v.ended && v.readyState >= 2) {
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
        if (ext && !ext.paused && ext.video.readyState >= 2) return ext.video;
        const remote = this.remoteFrames.get(`camera:${layer.cameraId}`);
        if (remote) return remote;
      }
      if (this.webcamVideo && this.webcamVideo.readyState >= 2) return this.webcamVideo;
      return this.remoteFrames.get('webcam') ?? null;
    }
    if (layer.generator === 'screenCapture') {
      if (this.screenVideo && this.screenVideo.readyState >= 2) return this.screenVideo;
      return this.remoteFrames.get('screenCapture') ?? null;
    }
    if (layer.generator === 'audienceCam') {
      if (layer.cameraId) {
        const mobilePeer = this.audiencePeerVideos.get(layer.cameraId);
        if (mobilePeer && mobilePeer.video.readyState >= 2) return mobilePeer.video;
        const ext = this.externalCameras.get(layer.cameraId);
        if (ext && !ext.paused && ext.video.readyState >= 2) return ext.video;
        const remote = this.remoteFrames.get(`camera:${layer.cameraId}`);
        if (remote) return remote;
      }
      if (this.audienceVideo && this.audienceVideo.readyState >= 2) return this.audienceVideo;
      for (const peer of this.audiencePeerVideos.values()) {
        if (peer.video.readyState >= 2) return peer.video;
      }
      return this.remoteFrames.get('audienceCam') ?? null;
    }
    if (layer.generator === 'image' && layer.mediaUrl) {
      let img = this.imageCache.get(layer.mediaUrl);
      if (!img) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = layer.mediaUrl;
        this.imageCache.set(layer.mediaUrl, img);
      }
      if (img.complete && img.naturalWidth > 0) return img;
      return this.remoteFrames.get(`image:${layer.id}`) ?? null;
    }
    if (layer.generator === 'video' && layer.videoUrl) {
      let vid = this.videoCache.get(layer.videoUrl);
      if (!vid) {
        vid = document.createElement('video');
        vid.crossOrigin = 'anonymous';
        vid.src = layer.videoUrl;
        vid.loop = true;
        vid.muted = true;
        vid.playsInline = true;
        void vid.play().catch(() => {});
        this.videoCache.set(layer.videoUrl, vid);
      } else if (vid.paused && !vid.ended && vid.readyState >= 2) {
        void vid.play().catch(() => {});
      }
      if (vid.readyState >= 2) return vid;
      return this.remoteFrames.get(`video:${layer.id}`) ?? null;
    }
    return null;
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
      v.pause();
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
