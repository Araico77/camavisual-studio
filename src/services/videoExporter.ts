import type { AspectRatio, ExportSettings } from '../types/visuals';
import { getExportResolution } from '../utils/formatters';

export interface VideoExportParams {
  settings: ExportSettings;
  aspectRatio: AspectRatio;
  renderFrameAt: (canvas: HTMLCanvasElement, timeSec: number) => void;
  filename: string;
  onProgress: (pct: number) => void;
  signal: AbortSignal;
}

export async function exportCanvasVideo(params: VideoExportParams): Promise<void> {
  const { settings, aspectRatio, renderFrameAt, filename, onProgress, signal } = params;
  const { width, height } = getExportResolution(settings.resolution, aspectRatio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
    throw new Error('No se pudo iniciar la grabación de vídeo en este navegador.');
  }

  const preferredMimes = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

  const stream = canvas.captureStream(settings.fps);
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType, videoBitsPerSecond: settings.resolution === '4K' ? 18_000_000 : 10_000_000 } : undefined,
    );
  } catch {
    throw new Error('No se pudo iniciar el grabador de vídeo en este navegador.');
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/mp4' }));
    };
    recorder.onerror = () => reject(new Error('No se pudo iniciar el grabador de vídeo en este navegador.'));
  });

  const totalFrames = Math.max(1, Math.round(settings.durationSec * settings.fps));
  const frameIntervalMs = 1000 / settings.fps;

  recorder.start(250);

  for (let frame = 0; frame < totalFrames; frame++) {
    if (signal.aborted) {
      recorder.stop();
      throw new DOMException('Exportación cancelada', 'AbortError');
    }
    const t = frame / settings.fps;
    renderFrameAt(canvas, t);
    onProgress(Math.round(((frame + 1) / totalFrames) * 100));
    await new Promise((r) => setTimeout(r, settings.mode === 'frame' ? Math.max(8, frameIntervalMs * 0.5) : frameIntervalMs));
  }

  recorder.stop();
  const blob = await stopped;
  stream.getTracks().forEach((t) => t.stop());

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.mp4') ? filename : `${filename}.mp4`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
