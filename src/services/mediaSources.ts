import type { Layer } from '../types/visuals';

export class MediaSourceManager {
  private webcamStream: MediaStream | null = null;
  private webcamVideo: HTMLVideoElement | null = null;

  private screenStream: MediaStream | null = null;
  private screenVideo: HTMLVideoElement | null = null;

  private audienceVideo: HTMLVideoElement | null = null;
  private audienceStream: MediaStream | null = null;

  private imageCache = new Map<string, HTMLImageElement>();
  private videoCache = new Map<string, HTMLVideoElement>();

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
    } catch {
      this.stopWebcam();
      throw new Error('Permiso de cámara denegado o sin webcam disponible.');
    }
  }

  public stopWebcam(): void {
    if (this.webcamStream) {
      this.webcamStream.getTracks().forEach((t) => t.stop());
      this.webcamStream = null;
    }
    if (this.webcamVideo) {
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
      this.screenVideo.srcObject = null;
      this.screenVideo = null;
    }
  }

  public setAudienceStream(stream: MediaStream | null): void {
    this.audienceStream = stream;
    if (!stream) {
      if (this.audienceVideo) {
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
    return this.audienceStream !== null;
  }

  public resolveLayerMedia(layer: Layer): TexImageSource | null {
    if (layer.generator === 'webcam') {
      return this.webcamVideo && this.webcamVideo.readyState >= 2 ? this.webcamVideo : null;
    }
    if (layer.generator === 'screenCapture') {
      return this.screenVideo && this.screenVideo.readyState >= 2 ? this.screenVideo : null;
    }
    if (layer.generator === 'audienceCam') {
      return this.audienceVideo && this.audienceVideo.readyState >= 2 ? this.audienceVideo : null;
    }
    if (layer.generator === 'image' && layer.mediaUrl) {
      let img = this.imageCache.get(layer.mediaUrl);
      if (!img) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = layer.mediaUrl;
        this.imageCache.set(layer.mediaUrl, img);
      }
      return img.complete && img.naturalWidth > 0 ? img : null;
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
      }
      return vid.readyState >= 2 ? vid : null;
    }
    return null;
  }

  public dispose(): void {
    this.stopWebcam();
    this.stopScreenCapture();
    this.setAudienceStream(null);
    for (const v of this.videoCache.values()) {
      v.pause();
      v.src = '';
    }
    this.videoCache.clear();
    this.imageCache.clear();
  }
}
