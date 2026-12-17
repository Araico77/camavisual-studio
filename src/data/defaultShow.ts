import type {
  BlendMode,
  GeneratorId,
  Layer,
  PostFxId,
  PostFxInstance,
  Scene,
  Show,
  SongDocument,
  StudioState,
  TransitionType,
} from '../types/visuals';
import { DEFAULT_CUSTOM_GLSL, GENERATOR_MAP, GENERATORS, LAYER_PALETTE_PRESETS, POST_FX_LIST, POST_FX_MAP, SCENE_TRANSITIONS, SONG_MASTER_PALETTES, createDefaultFlagConfig } from './catalogs';
import { SHADER_PACK_MAP } from './shaderPacks';
import { createDefaultAparienciaForGenerator } from '../utils/apariencia';
import { createDefaultLayerAudioReactivity } from './audioReactivityPresets';
import { createDefaultPolygonConfig } from '../engine/polygonRenderer';
import { createDefaultObject3DConfig } from '../engine/mesh3dRenderer';

let idCounter = 1;
export function createId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function createPostFx(type: PostFxId, overrides?: Partial<PostFxInstance>): PostFxInstance {
  const meta = POST_FX_MAP[type];
  return {
    id: createId('fx'),
    type,
    enabled: true,
    amount: meta?.defaultAmount ?? 0.7,
    paramA: 0.5,
    paramB: 0.5,
    speed: meta?.defaultSpeed ?? 1,
    blendMode: meta?.defaultBlendMode ?? 'normal',
    ...(type === 'flagWave' ? { flagConfig: createDefaultFlagConfig() } : {}),
    ...overrides,
  };
}

export function createLayer(
  generator: GeneratorId,
  overrides?: Partial<Layer>,
): Layer {
  const meta = GENERATOR_MAP[generator];
  const pack = SHADER_PACK_MAP[generator];
  return {
    id: createId('layer'),
    name: meta?.label ?? pack?.label ?? generator,
    generator,
    visible: true,
    audioEnabled: true,
    blendMode:
      pack?.defaultBlendMode ??
      (meta?.category === 'ikasNOVA' || meta?.category === 'starwars' || meta?.category === 'Muse'
        ? 'screen'
        : 'normal'),
    params: { ...(meta?.defaultParams ?? { speed: 1, scale: 1, density: 1, intensity: 1, distortion: 0, colorShift: 0 }) },
    modulations: {},
    palette: [...LAYER_PALETTE_PRESETS[0]!.colors],
    dynamicColor: false,
    transform: {
      x: 0,
      y: 0,
      layerScale: 1,
      contentScale: 1,
      rotation: 0,
    },
    perspective: {
      tiltX: 0,
      tiltY: 0,
      depth: 0,
      opacity: 1,
    },
    fx: [],
    ...(generator === 'text'
      ? {
          textConfig: {
            content: 'WOW! STUDIO',
            fontFamily: '"Bebas Neue", Impact, sans-serif',
            fontSize: 96,
            align: 'center' as const,
            bold: true,
            italic: false,
            color: '#f8fafc',
            strokeColor: '#00f5ff',
            strokeWidth: 0,
          },
        }
      : {}),
    ...(generator === 'polygon' ? { polygonConfig: createDefaultPolygonConfig() } : {}),
    ...(generator === 'object3d' ? { object3dConfig: createDefaultObject3DConfig() } : {}),
    apariencia: createDefaultAparienciaForGenerator(
      generator,
      meta?.category ?? pack?.category ?? 'Geometría y Líneas',
      meta?.label ?? pack?.label ?? generator,
    ),
    audioReactivity: createDefaultLayerAudioReactivity(),
    ...(generator === 'custom' ? { customGlsl: DEFAULT_CUSTOM_GLSL } : {}),
    ...overrides,
  };
}

export function createDefaultShow(): Show {
  const scene1: Scene = {
    id: 'scene-01',
    name: '01 · Neon Spectrum Tunnel',
    audioEnabled: true,
    autoAdvanceSec: 0,
    transitionSec: 1.2,
    transitionType: 'crossfade',
    background: {
      mode: 'radial',
      color1: '#0a0224',
      color2: '#000000',
    },
    impact: { bloom: 0, flash: 0, punch: 0 },
    layers: [
      createLayer('spectrum', {
        id: 'layer-01-a',
        name: 'Radial Spectrum',
        blendMode: 'add',
        palette: ['#00f5ff', '#22d3ee', '#38bdf8', '#0ea5e9'],
        fx: [createPostFx('vignetteGlow', { id: 'fx-01-a', amount: 0.55, paramA: 0.45, paramB: 0.65 })],
      }),
      createLayer('starfield', {
        id: 'layer-01-b',
        name: 'Hyperspace Stars',
        blendMode: 'screen',
        palette: ['#38bdf8', '#818cf8', '#e2e8f0', '#020617'],
      }),
    ],
  };

  const scene2: Scene = {
    id: 'scene-02',
    name: '02 · Sacred Geometry Pulse',
    audioEnabled: true,
    autoAdvanceSec: 0,
    transitionSec: 1.2,
    transitionType: 'iris',
    background: {
      mode: 'linear',
      color1: '#0e0028',
      color2: '#1c0020',
    },
    impact: { bloom: 0.15, flash: 0, punch: 0.1 },
    layers: [
      createLayer('polygon', {
        id: 'layer-02-a',
        name: 'Polygon Echo',
        blendMode: 'add',
        palette: ['#e879f9', '#8b5cf6', '#38bdf8', '#0f172a'],
        fx: [createPostFx('kaleidoscope', { id: 'fx-02-a', amount: 0.7, paramA: 0.5, paramB: 0.3 })],
      }),
      createLayer('plasma', {
        id: 'layer-02-b',
        name: 'Liquid Plasma',
        blendMode: 'normal',
        palette: ['#7c3aed', '#db2777', '#2563eb', '#090b10'],
        perspective: { tiltX: 0, tiltY: 0, depth: 0, opacity: 0.65 },
      }),
    ],
  };

  const scene3: Scene = {
    id: 'scene-03',
    name: '03 · Cyberpunk Glitch Wave',
    audioEnabled: true,
    autoAdvanceSec: 0,
    transitionSec: 0.9,
    transitionType: 'glitch',
    background: {
      mode: 'solid',
      color1: '#02060a',
      color2: '#02060a',
    },
    impact: { bloom: 0.2, flash: 0.15, punch: 0.1 },
    layers: [
      createLayer('waveform', {
        id: 'layer-03-a',
        name: 'Oscilloscope Ribbon',
        blendMode: 'add',
        palette: ['#22d3ee', '#f43f5e', '#facc15', '#020617'],
        fx: [
          createPostFx('glitch', { id: 'fx-03-a', amount: 0.45, paramA: 0.4, paramB: 0.5 }),
          createPostFx('hueShift', { id: 'fx-03-b', amount: 0.35, paramA: 0.25, paramB: 0.7 }),
        ],
      }),
    ],
  };

  const scene4: Scene = {
    id: 'scene-04',
    name: '04 · Custom Shader Lab',
    audioEnabled: true,
    autoAdvanceSec: 0,
    transitionSec: 1.2,
    transitionType: 'zoom',
    background: {
      mode: 'solid',
      color1: '#000000',
      color2: '#000000',
    },
    impact: { bloom: 0.1, flash: 0, punch: 0 },
    layers: [
      createLayer('custom', {
        id: 'layer-04-a',
        name: 'Live GLSL Rings',
        blendMode: 'normal',
        palette: ['#38bdf8', '#a855f7', '#f43f5e', '#000000'],
        fx: [createPostFx('mirror', { id: 'fx-04-a', amount: 0.5, paramA: 0.5, paramB: 0.4 })],
      }),
    ],
  };

  return {
    version: 2,
    name: 'Wow! Studio Live Show',
    activeSceneId: scene1.id,
    transitionSec: 1.2,
    masterOpacity: 1,
    blackout: false,
    lfoBpm: 124,
    audioReactivity: 0.6,
    audioSmooth: 0.75,
    aspectRatio: '16:9',
    palette: [...SONG_MASTER_PALETTES[0]!.colors],
    scenes: [scene1, scene2, scene3, scene4],
  };
}

export function createDefaultStudioState(): StudioState {
  return {
    tracks: [
      { id: 'trk-scene-1', name: 'Escenas 1', type: 'scene', muted: false, locked: false },
      { id: 'trk-video-1', name: 'Vídeo 1', type: 'video', muted: false, locked: false },
      { id: 'trk-audio-1', name: 'Audio 1', type: 'audio', muted: false, locked: false },
    ],
    clips: [],
    snapPoints: [0, 15, 30, 45, 60, 75, 90, 105, 120],
    durationSec: 120,
    sections: [],
    automation: {
      intensity: [
        { timeSec: 0, value: 0.6 },
        { timeSec: 60, value: 0.85 },
        { timeSec: 120, value: 0.6 },
      ],
      speed: [
        { timeSec: 0, value: 0.5 },
        { timeSec: 120, value: 0.5 },
      ],
      reactivity: [
        { timeSec: 0, value: 0.6 },
        { timeSec: 120, value: 0.6 },
      ],
    },
  };
}

export function createDefaultSong(show?: Show, studio?: StudioState): SongDocument {
  const s = show ?? createDefaultShow();
  return {
    id: 'song-default-1',
    title: s.name || 'Wow! Studio Live Show',
    artist: '',
    bpm: s.lfoBpm,
    aspectRatio: s.aspectRatio,
    status: 'Borrador',
    palette: [...s.palette],
    notes: '',
    show: s,
    studio: studio ?? createDefaultStudioState(),
    mediaRefs: [],
    updatedAt: Date.now(),
  };
}

/**
 * Generates an original 60-scene LFO showcase show ("DemoShow 2 · LFO 60")
 * exercising procedural generators, LFO modulations, palettes, post-FX, and transitions.
 */
export function generateDemoShow2(): Show {
  const proceduralGens = GENERATORS.filter(
    (g) => !['audienceCam', 'webcam', 'screenCapture', 'image', 'video', 'adjustment'].includes(g.id),
  );
  const blendOptions: BlendMode[] = ['add', 'screen', 'overlay', 'lighten', 'difference', 'normal'];
  const bgModes: Scene['background']['mode'][] = ['radial', 'linear', 'solid'];
  const bgDarkColors = ['#070b18', '#0d041d', '#041214', '#16070c', '#050811', '#0e0a1a'];

  const scenes: Scene[] = Array.from({ length: 60 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const primary = proceduralGens[idx % proceduralGens.length]!;
    const secondary = proceduralGens[(idx * 7 + 5) % proceduralGens.length]!;
    const palettePreset = LAYER_PALETTE_PRESETS[idx % LAYER_PALETTE_PRESETS.length]!;
    const fxA = POST_FX_LIST[idx % POST_FX_LIST.length]!;
    const fxB = POST_FX_LIST[(idx * 3 + 4) % POST_FX_LIST.length]!;
    const transition: TransitionType = SCENE_TRANSITIONS[idx % SCENE_TRANSITIONS.length]!.id;
    const bgMode = bgModes[idx % bgModes.length]!;
    const c1 = bgDarkColors[idx % bgDarkColors.length]!;

    const lfoMod = {
      source: idx % 3 === 0 ? ('lfoSine' as const) : idx % 3 === 1 ? ('lfoSaw' as const) : ('lfoPulse' as const),
      depth: 0.45,
      smooth: 0.6,
      lfoSpeed: 0.5 + (idx % 4) * 0.5,
    };

    return {
      id: `demo2-scene-${num}`,
      name: `${num} · ${primary.label} LFO`,
      audioEnabled: true,
      autoAdvanceSec: idx % 5 === 0 ? 12 : 0,
      transitionSec: 1.0 + (idx % 3) * 0.4,
      transitionType: transition,
      background: {
        mode: bgMode,
        color1: c1,
        color2: '#000000',
      },
      impact: {
        bloom: (idx % 4) * 0.1,
        flash: idx % 6 === 0 ? 0.15 : 0,
        punch: idx % 5 === 0 ? 0.12 : 0,
      },
      layers: [
        createLayer(primary.id, {
          id: `demo2-l-${num}-a`,
          name: primary.label,
          blendMode: blendOptions[idx % blendOptions.length]!,
          palette: [...palettePreset.colors],
          dynamicColor: idx % 2 === 0,
          modulations: {
            scale: lfoMod,
            intensity: { source: 'bass', depth: 0.55, smooth: 0.65, lfoSpeed: 1 },
          },
          fx: [
            createPostFx(fxA.id, {
              id: `demo2-fx-${num}-a`,
              amount: 0.45 + (idx % 4) * 0.1,
              paramA: 0.4,
              paramB: 0.55,
            }),
          ],
        }),
        createLayer(secondary.id, {
          id: `demo2-l-${num}-b`,
          name: secondary.label,
          blendMode: 'screen',
          palette: [...LAYER_PALETTE_PRESETS[(idx + 2) % LAYER_PALETTE_PRESETS.length]!.colors],
          perspective: { tiltX: 0, tiltY: 0, depth: 0, opacity: 0.58 },
          modulations: {
            distortion: { source: 'lfoSine', depth: 0.35, smooth: 0.7, lfoSpeed: 0.75 },
          },
          fx:
            idx % 2 === 0
              ? [createPostFx(fxB.id, { id: `demo2-fx-${num}-b`, amount: 0.35, paramA: 0.5, paramB: 0.5 })]
              : [],
        }),
      ],
    };
  });

  return {
    version: 2,
    name: 'DemoShow 2 · LFO 60',
    activeSceneId: scenes[0]!.id,
    transitionSec: 1.2,
    masterOpacity: 1,
    blackout: false,
    lfoBpm: 126,
    audioReactivity: 0.65,
    audioSmooth: 0.72,
    aspectRatio: '16:9',
    palette: [...SONG_MASTER_PALETTES[0]!.colors],
    scenes,
  };
}
