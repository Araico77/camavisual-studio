import type { HandMetrics } from '../types/visuals';

const DEFAULT_WASM_URL =
  import.meta.env.VITE_MEDIAPIPE_WASM_URL ||
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const DEFAULT_MODEL_URL =
  import.meta.env.VITE_MEDIAPIPE_GESTURE_MODEL_URL ||
  'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

interface RecognizerLike {
  recognizeForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => {
    gestures?: { categoryName?: string }[][];
    landmarks?: { x: number; y: number; z?: number }[][];
  };
  close?: () => void;
}

export class GestureEngine {
  private recognizer: RecognizerLike | null = null;
  private loading = false;
  private lastTimestamp = -1;

  public async init(): Promise<void> {
    if (this.recognizer || this.loading) return;
    this.loading = true;
    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(DEFAULT_WASM_URL);
      this.recognizer = (await vision.GestureRecognizer.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: DEFAULT_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      })) as unknown as RecognizerLike;
    } catch {
      this.recognizer = null;
      throw new Error('No se pudo inicializar el motor de gestos MediaPipe.');
    } finally {
      this.loading = false;
    }
  }

  public detect(video: HTMLVideoElement | null): HandMetrics {
    if (!this.recognizer || !video || video.readyState < 2) {
      return { detected: false, gesture: 'None', x: 0.5, y: 0.5, pinch: 0 };
    }
    const now = performance.now();
    if (now <= this.lastTimestamp) {
      return { detected: false, gesture: 'None', x: 0.5, y: 0.5, pinch: 0 };
    }
    this.lastTimestamp = now;

    try {
      const res = this.recognizer.recognizeForVideo(video, now);
      const lm = res.landmarks?.[0];
      if (!lm || lm.length < 9) {
        return { detected: false, gesture: 'None', x: 0.5, y: 0.5, pinch: 0 };
      }
      const wrist = lm[0]!;
      const thumbTip = lm[4]!;
      const indexTip = lm[8]!;
      const dx = thumbTip.x - indexTip.x;
      const dy = thumbTip.y - indexTip.y;
      const pinchDist = Math.hypot(dx, dy);
      const pinch = Math.max(0, Math.min(1, 1 - pinchDist * 5));
      const gesture = res.gestures?.[0]?.[0]?.categoryName ?? 'None';
      return {
        detected: true,
        gesture,
        x: 1 - wrist.x,
        y: 1 - wrist.y,
        pinch,
      };
    } catch {
      return { detected: false, gesture: 'None', x: 0.5, y: 0.5, pinch: 0 };
    }
  }

  public dispose(): void {
    try {
      this.recognizer?.close?.();
    } catch {
      // Ignore
    }
    this.recognizer = null;
  }
}
