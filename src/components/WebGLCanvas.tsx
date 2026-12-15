import { useEffect, useRef, useState } from 'react';
import type {
  AspectRatio,
  AudioMetrics,
  HandMetrics,
  Layer,
  ResolutionScale,
  Scene,
  TransitionType,
} from '../types/visuals';
import { WebGLCompositor } from '../engine/webglCompositor';
import { getAspectDimensions } from '../utils/formatters';
import { assetUrl } from '../utils/assetUrl';

export interface WebGLCanvasProps {
  sceneA: Scene;
  sceneB?: Scene | null;
  transitionProgress?: number;
  transitionType?: TransitionType;
  aspectRatio: AspectRatio;
  resolutionScale: ResolutionScale;
  bpm: number;
  audioReactivity: number;
  masterOpacity: number;
  blackout: boolean;
  audioRef: React.MutableRefObject<AudioMetrics>;
  handRef: React.MutableRefObject<HandMetrics>;
  midiRef: React.MutableRefObject<Record<number, number>>;
  mediaResolver?: (layer: Layer) => TexImageSource | null;
  onShaderError?: (layerId: string, error: string | null) => void;
  onFps?: (fps: number) => void;
  paused?: boolean;
  fixedTimeSec?: number;
  label?: string;
  className?: string;
}

export function WebGLCanvas({
  sceneA,
  sceneB = null,
  transitionProgress = 1,
  transitionType = 'crossfade',
  aspectRatio,
  resolutionScale,
  bpm,
  audioReactivity,
  masterOpacity,
  blackout,
  audioRef,
  handRef,
  midiRef,
  mediaResolver,
  onShaderError,
  onFps,
  paused = false,
  fixedTimeSec,
  label = 'Lienzo WebGL de visuales',
  className = '',
}: WebGLCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositorRef = useRef<WebGLCompositor | null>(null);
  const [glError, setGlError] = useState<string | null>(null);

  const propsRef = useRef({
    sceneA,
    sceneB,
    transitionProgress,
    transitionType,
    bpm,
    audioReactivity,
    masterOpacity,
    blackout,
    mediaResolver,
    onShaderError,
    onFps,
    paused,
    fixedTimeSec,
  });
  propsRef.current = {
    sceneA,
    sceneB,
    transitionProgress,
    transitionType,
    bpm,
    audioReactivity,
    masterOpacity,
    blackout,
    mediaResolver,
    onShaderError,
    onFps,
    paused,
    fixedTimeSec,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      compositorRef.current = new WebGLCompositor(canvas);
      setGlError(null);
    } catch (err) {
      setGlError(err instanceof Error ? err.message : 'WebGL no disponible');
      return;
    }

    let rafId = 0;
    let frameCount = 0;
    let lastFpsAt = performance.now();
    let lastIdleRenderAt = 0;
    const startAt = performance.now();

    const tick = (now: number) => {
      const p = propsRef.current;
      const compositor = compositorRef.current;
      if (compositor) {
        if (!p.paused || now - lastIdleRenderAt >= 500) {
          lastIdleRenderAt = now;
          const timeSec =
            p.fixedTimeSec !== undefined ? p.fixedTimeSec : (now - startAt) / 1000;
          compositor.render({
            timeSec,
            bpm: p.bpm,
            audio: audioRef.current,
            audioReactivity: p.audioReactivity,
            hand: handRef.current,
            midiCC: midiRef.current,
            masterOpacity: p.masterOpacity,
            blackout: p.blackout,
            sceneA: p.sceneA,
            sceneB: p.sceneB,
            transitionProgress: p.transitionProgress,
            transitionType: p.transitionType,
            mediaResolver: p.mediaResolver,
            onShaderError: p.onShaderError,
          });
          frameCount += 1;
        }
      }

      if (now - lastFpsAt >= 1000) {
        propsRef.current.onFps?.(frameCount);
        frameCount = 0;
        lastFpsAt = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      compositorRef.current?.dispose();
      compositorRef.current = null;
    };
  }, [audioRef, handRef, midiRef]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scale = dpr * resolutionScale;
      const nextW = Math.max(120, Math.round(rect.width * scale));
      const nextH = Math.max(80, Math.round(rect.height * scale));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);
    return () => ro.disconnect();
  }, [aspectRatio, resolutionScale]);

  const dims = getAspectDimensions(aspectRatio);

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full overflow-hidden rounded-[3px] bg-[#070707] border border-white/12 ${className}`}
      style={{ aspectRatio: `${dims.w} / ${dims.h}` }}
    >
      {glError ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-4 text-center text-xs text-[#FF4D4D]">
          <img
            src={assetUrl('icons/icon-master.svg')}
            alt=""
            className="h-10 w-10 opacity-85"
            aria-hidden="true"
          />
          <span>{glError}</span>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          aria-label={label}
          className="block h-full w-full"
        />
      )}
    </div>
  );
}
