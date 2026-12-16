import type { GeneratorCategory } from '../types/visuals';

export type UploadedMediaKind = 'image' | 'video' | 'other';
export type UploadedMediaStatus = 'loading' | 'ready' | 'error';

export interface UploadedLayerAsset {
  id: string;
  category: GeneratorCategory;
  name: string;
  fileName: string;
  fileType: string;
  mimeType: string;
  sizeBytes: number;
  kind: UploadedMediaKind;
  status: UploadedMediaStatus;
  errorMessage?: string;
  objectUrl: string;
  posterUrl: string | null;
  file?: File;
  createdAt: number;
}

export function detectMediaKind(file: File): UploadedMediaKind {
  const mime = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'bmp'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v', 'ogv', 'mkv'].includes(ext)) {
    return 'video';
  }
  return 'other';
}

export function formatFileTypeLabel(file: File): string {
  const ext = file.name.includes('.') ? file.name.split('.').pop()?.toUpperCase() : '';
  if (ext && ext.length <= 8) return ext;
  if (file.type) {
    const sub = file.type.split('/')[1];
    if (sub) return sub.toUpperCase();
  }
  return 'ARCHIVO';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function revokeUploadedAssetUrls(asset: Pick<UploadedLayerAsset, 'objectUrl'> | null | undefined): void {
  if (!asset) return;
  if (asset.objectUrl && asset.objectUrl.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(asset.objectUrl);
    } catch {
      // Ignore already revoked URLs
    }
  }
}

export function extractVideoFirstFrame(objectUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';

    let settled = false;
    const finish = (poster: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.pause();
      video.removeAttribute('src');
      video.load();
      resolve(poster);
    };

    const timer = window.setTimeout(() => finish(null), 4500);

    const capture = () => {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) {
          finish(null);
          return;
        }
        const maxW = 360;
        const scale = Math.min(1, maxW / w);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(120, Math.round(w * scale));
        canvas.height = Math.max(68, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/jpeg', 0.84));
      } catch {
        finish(null);
      }
    };

    video.onloadeddata = () => {
      if (video.duration && video.duration > 0.25) {
        try {
          video.currentTime = Math.min(0.2, video.duration * 0.1);
        } catch {
          capture();
        }
      } else {
        capture();
      }
    };
    video.onseeked = capture;
    video.onerror = () => finish(null);
    video.src = objectUrl;
  });
}

export function verifyImageLoad(objectUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0);
    img.onerror = () => resolve(false);
    img.src = objectUrl;
  });
}

export async function createPreviewForFile(
  file: File,
  category: GeneratorCategory,
  id: string,
): Promise<UploadedLayerAsset> {
  const kind = detectMediaKind(file);
  const objectUrl = URL.createObjectURL(file);
  const baseName = file.name.replace(/\.[^.]+$/, '') || file.name;

  const base: UploadedLayerAsset = {
    id,
    category,
    name: baseName,
    fileName: file.name,
    fileType: formatFileTypeLabel(file),
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    kind,
    status: 'ready',
    objectUrl,
    posterUrl: null,
    file,
    createdAt: Date.now(),
  };

  if (kind === 'image') {
    const ok = await verifyImageLoad(objectUrl);
    return ok
      ? { ...base, status: 'ready' }
      : { ...base, status: 'error', errorMessage: 'No se pudo cargar la previsualización de la imagen.' };
  }

  if (kind === 'video') {
    const posterUrl = await extractVideoFirstFrame(objectUrl);
    return {
      ...base,
      status: 'ready',
      posterUrl,
    };
  }

  return base;
}
