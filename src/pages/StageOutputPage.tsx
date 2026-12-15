import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import type {
  AudioMetrics,
  HandMetrics,
  ResolutionScale,
  Show,
  TransitionType,
} from '../types/visuals';
import { createDefaultShow } from '../data/defaultShow';
import { loadShowFromLocal } from '../services/storage';
import { StageSyncBus } from '../services/stageSync';
import { WebGLCanvas } from '../components/WebGLCanvas';

export function StageOutputPage() {
  const [show, setShow] = useState<Show>(() => loadShowFromLocal());
  const [liveSceneId, setLiveSceneId] = useState<string>(() => show.activeSceneId);
  const [prevSceneId, setPrevSceneId] = useState<string | null>(null);
  const [transitionProgress, setTransitionProgress] = useState<number>(1);
  const [transitionType, setTransitionType] = useState<TransitionType>('crossfade');
  const [resolutionScale, setResolutionScale] = useState<ResolutionScale>(1);
  const [synced, setSynced] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const audioRef = useRef<AudioMetrics>({
    volume: 0,
    bass: 0,
    mid: 0,
    treble: 0,
    beat: 0,
    bins: new Uint8Array(128),
    waveform: new Uint8Array(128).fill(128),
    source: 'none',
  });
  const handRef = useRef<HandMetrics>({
    detected: false,
    gesture: 'None',
    x: 0.5,
    y: 0.5,
    pinch: 0,
  });
  const midiRef = useRef<Record<number, number>>({});

  useEffect(() => {
    const bus = new StageSyncBus((msg) => {
      if (msg.type === 'STATE_SYNC' && msg.show) {
        setShow(msg.show);
        if (msg.liveSceneId) setLiveSceneId(msg.liveSceneId);
        setPrevSceneId(msg.prevSceneId ?? null);
        if (msg.transitionProgress !== undefined) setTransitionProgress(msg.transitionProgress);
        if (msg.transitionType) setTransitionType(msg.transitionType);
        if (msg.resolutionScale) setResolutionScale(msg.resolutionScale);
        setSynced(true);
      } else if (msg.type === 'AUDIO_TICK' && msg.audio) {
        audioRef.current.volume = msg.audio.volume;
        audioRef.current.bass = msg.audio.bass;
        audioRef.current.mid = msg.audio.mid;
        audioRef.current.treble = msg.audio.treble;
        audioRef.current.beat = msg.audio.beat;
        if (msg.hand) handRef.current = msg.hand;
        if (msg.midi) midiRef.current = msg.midi;
        setSynced(true);
      } else if (msg.type === 'PING') {
        bus.post({ type: 'PONG', timestamp: Date.now() });
        setSynced(true);
      }
    });

    bus.post({ type: 'STAGE_READY', timestamp: Date.now() });

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      bus.dispose();
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const fallback = createDefaultShow().scenes[0]!;
  const liveScene = show.scenes.find((s) => s.id === liveSceneId) ?? show.scenes[0] ?? fallback;
  const prevScene = prevSceneId ? show.scenes.find((s) => s.id === prevSceneId) ?? null : null;

  return (
    <main
      aria-label="Salida de Escenario CamaVisual"
      className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-black"
    >
      <div className="flex h-full w-full items-center justify-center p-0">
        <WebGLCanvas
          sceneA={prevScene && transitionProgress < 0.999 ? prevScene : liveScene}
          sceneB={prevScene && transitionProgress < 0.999 ? liveScene : null}
          transitionProgress={transitionProgress}
          transitionType={transitionType}
          aspectRatio={show.aspectRatio}
          resolutionScale={resolutionScale}
          bpm={show.lfoBpm}
          audioReactivity={show.audioReactivity}
          masterOpacity={show.masterOpacity}
          blackout={show.blackout}
          audioRef={audioRef}
          handRef={handRef}
          midiRef={midiRef}
          label="Stage Output WebGL"
          className="max-h-screen max-w-screen border-0 rounded-none"
        />
      </div>

      {/* Floating Dark Signal Stage HUD */}
      <div className="fixed top-3 right-3 z-20 flex items-center gap-2 opacity-90 hover:opacity-100 transition-opacity">
        <span
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] backdrop-blur-xs ${
            synced
              ? 'border-[#50C878] bg-[#0D0D0F]/90 text-[#F4F1EC]'
              : 'border-[#FF2A1A]/70 bg-[#0D0D0F]/90 text-[#F4F1EC]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${synced ? 'bg-[#50C878]' : 'ds-signal-dot bg-[#FF2A1A]'}`}
          />
          {synced ? 'Stage Synced' : 'Waiting for Console...'}
        </span>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className="ds-btn-primary inline-flex min-h-[36px] items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em]"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Fullscreen</span>
        </button>
      </div>
    </main>
  );
}
