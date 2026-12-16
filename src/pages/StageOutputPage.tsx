import { useEffect, useRef, useState } from 'react';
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
      } else if (msg.type === 'AUDIO_TICK' && msg.audio) {
        audioRef.current.volume = msg.audio.volume;
        audioRef.current.bass = msg.audio.bass;
        audioRef.current.mid = msg.audio.mid;
        audioRef.current.treble = msg.audio.treble;
        audioRef.current.beat = msg.audio.beat;
        if (msg.hand) handRef.current = msg.hand;
        if (msg.midi) midiRef.current = msg.midi;
      } else if (msg.type === 'PING') {
        bus.post({ type: 'PONG', timestamp: Date.now() });
      }
    });

    bus.post({ type: 'STAGE_READY', timestamp: Date.now() });

    return () => {
      bus.dispose();
    };
  }, []);

  const fallback = createDefaultShow().scenes[0]!;
  const liveScene = show.scenes.find((s) => s.id === liveSceneId) ?? show.scenes[0] ?? fallback;
  const prevScene = prevSceneId ? show.scenes.find((s) => s.id === prevSceneId) ?? null : null;

  return (
    <main
      aria-label="Salida de Escenario Wow! Studio"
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
    </main>
  );
}
