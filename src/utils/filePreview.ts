import type { GeneratorCategory } from '../types/visuals';

export type UploadedMediaKind = 'image' | 'svg' | 'video' | 'gif' | 'unsupported' | 'other';
export type UploadedMediaStatus = 'loading' | 'ready' | 'error' | 'unsupported';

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
  /** Unified synced preview / thumbnail URL shared between Left, Right and LayerStack panels */
  previewUrl: string | null;
  thumbnailUrl: string | null;
  posterUrl: string | null;
  naturalWidth?: number;
  naturalHeight?: number;
  file?: File;
  cacheKey?: string;
  createdAt: number;
}

const SUPPORTED_IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'bmp']);
const SUPPORTED_VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv']);

interface ThumbnailCacheEntry {
  thumbnailUrl: string | null;
  previewUrl: string | null;
  naturalWidth?: number;
  naturalHeight?: number;
}

const thumbnailCache = new Map<string, ThumbnailCacheEntry>();

export function buildFileCacheKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

export function detectMediaKind(file: File): UploadedMediaKind {
  const mime = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (mime === 'image/svg+xml' || ext === 'svg') return 'svg';
  if (mime === 'image/gif' || ext === 'gif') return 'gif';
  if (mime.startsWith('image/') || SUPPORTED_IMAGE_EXTS.has(ext)) return 'image';
  if (mime.startsWith('video/') || SUPPORTED_VIDEO_EXTS.has(ext)) return 'video';
  if (['json', 'woff2', 'woff', 'ttf', 'otf'].includes(ext)) return 'other';
  return 'unsupported';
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

export function revokeObjectUrlSafe(url: string | null | undefined): void {
  if (url && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore already revoked URLs
    }
  }
}

export function revokeUploadedAssetUrls(
  asset: Pick<UploadedLayerAsset, 'objectUrl' | 'previewUrl'> | null | undefined,
): void {
  if (!asset) return;
  revokeObjectUrlSafe(asset.objectUrl);
  if (asset.previewUrl && asset.previewUrl !== asset.objectUrl) {
    revokeObjectUrlSafe(asset.previewUrl);
  }
}

export function invalidateThumbnailCache(file?: File | null): void {
  if (file) {
    thumbnailCache.delete(buildFileCacheKey(file));
  }
}

/**
 * Loads an image or SVG and generates a crisp, cached thumbnail DataURL (and for SVGs,
 * a WebGL-safe rasterized canvas PNG so SVGs with viewBox-only dimensions always render cleanly).
 */
export function loadImageAndThumbnail(
  objectUrl: string,
  isSvg: boolean,
  maxThumbWidth = 420,
): Promise<{
  ok: boolean;
  thumbnailUrl: string | null;
  webglSafeUrl: string | null;
  naturalWidth: number;
  naturalHeight: number;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const natW = img.naturalWidth || (isSvg ? 1024 : 0);
      const natH = img.naturalHeight || (isSvg ? 576 : 0);
      if (natW <= 0 || natH <= 0) {
        resolve({ ok: false, thumbnailUrl: null, webglSafeUrl: null, naturalWidth: 0, naturalHeight: 0 });
        return;
      }

      // Generate lightweight thumbnail DataURL (and for SVG / GIF / WebP first frame)
      let thumbnailUrl: string | null = null;
      let webglSafeUrl: string | null = null;
      try {
        const scale = Math.min(1, maxThumbWidth / natW);
        const tw = Math.max(64, Math.round(natW * scale));
        const th = Math.max(48, Math.round(natH * scale));
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, tw, th);
          ctx.drawImage(img, 0, 0, tw, th);
          thumbnailUrl = c.toDataURL('image/png');
        }

        // For SVG, also produce a high-res transparent PNG for guaranteed WebGL texture upload
        if (isSvg) {
          const hiScale = Math.min(1, 1280 / Math.max(natW, natH));
          const hw = Math.max(256, Math.round(natW * hiScale));
          const hh = Math.max(256, Math.round(natH * hiScale));
          const hc = document.createElement('canvas');
          hc.width = hw;
          hc.height = hh;
          const hctx = hc.getContext('2d');
          if (hctx) {
            hctx.clearRect(0, 0, hw, hh);
            hctx.drawImage(img, 0, 0, hw, hh);
            webglSafeUrl = hc.toDataURL('image/png');
          }
        }
      } catch {
        thumbnailUrl = objectUrl;
      }

      resolve({
        ok: true,
        thumbnailUrl: thumbnailUrl ?? objectUrl,
        webglSafeUrl: webglSafeUrl ?? objectUrl,
        naturalWidth: natW,
        naturalHeight: natH,
      });
    };
    img.onerror = () => {
      resolve({ ok: false, thumbnailUrl: null, webglSafeUrl: null, naturalWidth: 0, naturalHeight: 0 });
    };
    img.src = objectUrl;
  });
}

export function extractVideoFirstFrame(objectUrl: string): Promise<{
  posterUrl: string | null;
  naturalWidth: number;
  naturalHeight: number;
}> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let settled = false;
    const finish = (posterUrl: string | null, naturalWidth = 0, naturalHeight = 0) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.pause();
      video.removeAttribute('src');
      video.load();
      resolve({ posterUrl, naturalWidth, naturalHeight });
    };

    const timer = window.setTimeout(() => finish(null), 5000);

    const capture = () => {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) {
          finish(null);
          return;
        }
        const maxW = 420;
        const scale = Math.min(1, maxW / w);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(120, Math.round(w * scale));
        canvas.height = Math.max(68, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null, w, h);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/jpeg', 0.85), w, h);
      } catch {
        finish(null);
      }
    };

    video.onloadeddata = () => {
      if (video.duration && Number.isFinite(video.duration) && video.duration > 0.25) {
        try {
          video.currentTime = Math.min(0.15, video.duration * 0.08);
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

export async function createPreviewForFile(
  file: File,
  category: GeneratorCategory,
  id: string,
): Promise<UploadedLayerAsset> {
  const kind = detectMediaKind(file);
  const objectUrl = URL.createObjectURL(file);
  const baseName = file.name.replace(/\.[^.]+$/, '') || file.name;
  const cacheKey = buildFileCacheKey(file);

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
    previewUrl: null,
    thumbnailUrl: null,
    posterUrl: null,
    file,
    cacheKey,
    createdAt: Date.now(),
  };

  if (kind === 'unsupported') {
    return {
      ...base,
      status: 'unsupported',
      errorMessage: `Formato no compatible (${base.fileType}). Usa PNG, JPG, SVG, GIF, WebP, MP4 o WebM.`,
    };
  }

  const cached = thumbnailCache.get(cacheKey);
  if (cached) {
    return {
      ...base,
      status: 'ready',
      previewUrl: kind === 'video' ? cached.thumbnailUrl : (cached.previewUrl ?? objectUrl),
      thumbnailUrl: cached.thumbnailUrl,
      posterUrl: cached.thumbnailUrl,
      naturalWidth: cached.naturalWidth,
      naturalHeight: cached.naturalHeight,
    };
  }

  if (kind === 'image' || kind === 'svg' || kind === 'gif') {
    const res = await loadImageAndThumbnail(objectUrl, kind === 'svg');
    if (!res.ok) {
      return {
        ...base,
        status: 'error',
        errorMessage: 'No se pudo decodificar la imagen. Comprueba que el archivo no esté dañado.',
      };
    }
    const previewUrl = kind === 'svg' ? (res.webglSafeUrl ?? objectUrl) : objectUrl;
    thumbnailCache.set(cacheKey, {
      thumbnailUrl: res.thumbnailUrl,
      previewUrl: kind === 'svg' ? res.webglSafeUrl : null,
      naturalWidth: res.naturalWidth,
      naturalHeight: res.naturalHeight,
    });
    return {
      ...base,
      status: 'ready',
      previewUrl,
      thumbnailUrl: res.thumbnailUrl,
      posterUrl: res.thumbnailUrl,
      naturalWidth: res.naturalWidth,
      naturalHeight: res.naturalHeight,
    };
  }

  if (kind === 'video') {
    const res = await extractVideoFirstFrame(objectUrl);
    thumbnailCache.set(cacheKey, {
      thumbnailUrl: res.posterUrl,
      previewUrl: null,
      naturalWidth: res.naturalWidth || 1280,
      naturalHeight: res.naturalHeight || 720,
    });
    return {
      ...base,
      status: res.posterUrl || res.naturalWidth > 0 ? 'ready' : 'error',
      errorMessage:
        res.posterUrl || res.naturalWidth > 0
          ? undefined
          : 'El navegador no pudo decodificar este códec de vídeo. Prueba MP4 (H.264) o WebM.',
      previewUrl: res.posterUrl,
      thumbnailUrl: res.posterUrl,
      posterUrl: res.posterUrl,
      naturalWidth: res.naturalWidth || 1280,
      naturalHeight: res.naturalHeight || 720,
    };
  }

  return base;
}
