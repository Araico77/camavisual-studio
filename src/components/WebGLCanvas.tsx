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
import type { GlobalAudioReactivityConfig } from '../types/audioReactivity';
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
  globalAudioConfig?: GlobalAudioReactivityConfig;
  handRef: React.MutableRefObject<HandMetrics>;
  midiRef: React.MutableRefObject<Record<number, number>>;
  mediaResolver?: (layer: Layer) => TexImageSource | null;
  onShaderError?: (layerId: string, error: string | null) => void;
  onFps?: (fps: number) => void;
  onFullscreenChange?: (isFullscreen: boolean) => void;
  paused?: boolean;
  fixedTimeSec?: number;
  ephemeral?: boolean;
  label?: string;
  className?: string;
  children?: React.ReactNode;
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
  globalAudioConfig,
  handRef,
  midiRef,
  mediaResolver,
  onShaderError,
  onFps,
  onFullscreenChange,
  paused = false,
  fixedTimeSec,
  ephemeral = false,
  label = 'Lienzo WebGL de visuales',
  className = '',
  children,
}: WebGLCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositorRef = useRef<WebGLCompositor | null>(null);
  const [glError, setGlError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const startAtRef = useRef<number>(performance.now());

  const propsRef = useRef({
    sceneA,
    sceneB,
    transitionProgress,
    transitionType,
    bpm,
    audioReactivity,
    masterOpacity,
    blackout,
    globalAudioConfig,
    mediaResolver,
    onShaderError,
    onFps,
    onFullscreenChange,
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
    globalAudioConfig,
    mediaResolver,
    onShaderError,
    onFps,
    onFullscreenChange,
    paused,
    fixedTimeSec,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let lostRecoveryTimer: number | null = null;

    const initCompositor = () => {
      try {
        compositorRef.current?.dispose(false);
        compositorRef.current = new WebGLCompositor(canvas);
        setGlError(null);
      } catch (err) {
        compositorRef.current = null;
        setGlError(err instanceof Error ? err.message : 'WebGL no disponible');
      }
    };

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      compositorRef.current?.dispose(false);
      compositorRef.current = null;
      // Fallback self-heal if browser doesn't fire webglcontextrestored quickly
      if (lostRecoveryTimer !== null) window.clearTimeout(lostRecoveryTimer);
      lostRecoveryTimer = window.setTimeout(() => {
        if (!disposed && !compositorRef.current) {
          setCanvasKey((k) => k + 1);
        }
      }, 450);
    };

    const handleContextRestored = () => {
      if (lostRecoveryTimer !== null) {
        window.clearTimeout(lostRecoveryTimer);
        lostRecoveryTimer = null;
      }
      if (!disposed) {
        initCompositor();
      }
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);
    initCompositor();

    let rafId = 0;
    let frameCount = 0;
    let lastFpsAt = performance.now();
    let lastIdleRenderAt = 0;
    const startAt = startAtRef.current;

    const tick = (now: number) => {
      const p = propsRef.current;
      const compositor = compositorRef.current;
      if (compositor) {
        if (compositor.isContextLost()) {
          handleContextLost(new Event('webglcontextlost'));
        } else if (!p.paused || now - lastIdleRenderAt >= 500) {
          lastIdleRenderAt = now;
          const timeSec =
            p.fixedTimeSec !== undefined ? p.fixedTimeSec : (now - startAt) / 1000;
          compositor.render({
            timeSec,
            bpm: p.bpm,
            audio: audioRef.current,
            audioReactivity: p.audioReactivity,
            globalAudioConfig: p.globalAudioConfig,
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
      disposed = true;
      if (lostRecoveryTimer !== null) window.clearTimeout(lostRecoveryTimer);
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
      compositorRef.current?.dispose(ephemeral);
      compositorRef.current = null;
    };
  }, [audioRef, handRef, midiRef, canvasKey, ephemeral]);

  // Immediately flush a fresh WebGL frame whenever sceneA/sceneB layers change
  useEffect(() => {
    const compositor = compositorRef.current;
    if (!compositor || compositor.isContextLost()) return;
    const p = propsRef.current;
    const timeSec =
      p.fixedTimeSec !== undefined ? p.fixedTimeSec : (performance.now() - startAtRef.current) / 1000;
    compositor.render({
      timeSec,
      bpm: p.bpm,
      audio: audioRef.current,
      audioReactivity: p.audioReactivity,
      globalAudioConfig: p.globalAudioConfig,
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
  }, [sceneA, sceneB, audioRef, handRef, midiRef]);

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

    const handleFullscreen = () => {
      const fsEl = document.fullscreenElement;
      const active = Boolean(fsEl && (fsEl === wrapper || fsEl.contains(wrapper)));
      setIsFullscreen(active);
      propsRef.current.onFullscreenChange?.(active);
      // Recalculate drawing buffer immediately and after layout settles
      resize();
      window.requestAnimationFrame(resize);
      window.setTimeout(resize, 120);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);
    window.addEventListener('resize', resize);
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('fullscreenchange', handleFullscreen);
    };
  }, [aspectRatio, resolutionScale, canvasKey]);

  const dims = getAspectDimensions(aspectRatio);

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full bg-[#070707] ${
        isFullscreen
          ? 'max-h-screen max-w-screen border-0 rounded-none overflow-visible'
          : 'rounded-[3px] border border-white/12 overflow-hidden'
      } ${className}`}
      style={{
        aspectRatio: `${dims.w} / ${dims.h}`,
        ...(isFullscreen
          ? {
              maxWidth: '100vw',
              maxHeight: '100vh',
              width: `min(100vw, calc(100vh * ${dims.w} / ${dims.h}))`,
            }
          : {}),
      }}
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
          key={canvasKey}
          ref={canvasRef}
          aria-label={label}
          className="block h-full w-full"
        />
      )}
      {children}
    </div>
  );
}
