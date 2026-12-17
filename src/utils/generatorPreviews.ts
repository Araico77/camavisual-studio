import type { AudioMetrics, GeneratorId, HandMetrics, Scene } from '../types/visuals';
import { GENERATOR_CATEGORIES, GENERATORS, LAYER_PALETTE_PRESETS } from '../data/catalogs';
import { SHADER_PACK_MAP } from '../data/shaderPacks';
import { createLayer } from '../data/defaultShow';
import { WebGLCompositor } from '../engine/webglCompositor';
import { assetUrl } from './assetUrl';

const previewCache = new Map<GeneratorId, string>();
let sharedPreviewCanvas: HTMLCanvasElement | null = null;
let sharedPreviewCompositor: WebGLCompositor | null = null;
let previewIdleDisposeTimer: number | null = null;

function disposeSharedPreviewContext(): void {
  if (previewIdleDisposeTimer !== null) {
    window.clearTimeout(previewIdleDisposeTimer);
    previewIdleDisposeTimer = null;
  }
  if (sharedPreviewCompositor) {
    sharedPreviewCompositor.dispose(true);
    sharedPreviewCompositor = null;
  }
  sharedPreviewCanvas = null;
}

function getSharedPreviewResources(): { canvas: HTMLCanvasElement; compositor: WebGLCompositor } {
  if (previewIdleDisposeTimer !== null) {
    window.clearTimeout(previewIdleDisposeTimer);
    previewIdleDisposeTimer = null;
  }
  if (!sharedPreviewCanvas || !sharedPreviewCompositor || sharedPreviewCompositor.isContextLost()) {
    disposeSharedPreviewContext();
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    sharedPreviewCanvas = canvas;
    sharedPreviewCompositor = new WebGLCompositor(canvas);
  }
  return { canvas: sharedPreviewCanvas, compositor: sharedPreviewCompositor };
}

function scheduleSharedPreviewCleanup(): void {
  if (previewIdleDisposeTimer !== null) {
    window.clearTimeout(previewIdleDisposeTimer);
  }
  previewIdleDisposeTimer = window.setTimeout(() => {
    disposeSharedPreviewContext();
  }, 3500);
}

const MEDIA_SKIP_IDS = new Set<GeneratorId>([
  'image',
  'video',
  'webcam',
  'screenCapture',
  'audienceCam',
  'adjustment',
]);

function buildSampleAudio(): AudioMetrics {
  const bins = new Uint8Array(128);
  const waveform = new Uint8Array(128);
  for (let i = 0; i < 128; i++) {
    const t = i / 127;
    bins[i] = Math.round(255 * Math.pow(Math.max(0.12, Math.sin(t * Math.PI * 3.5) * 0.5 + 0.5), 1.4));
    waveform[i] = Math.round(128 + 88 * Math.sin(t * Math.PI * 6) * Math.cos(t * Math.PI * 1.5));
  }
  return {
    volume: 0.72,
    bass: 0.8,
    mid: 0.64,
    treble: 0.55,
    beat: 0.75,
    bins,
    waveform,
    source: 'demo',
  };
}

const SAMPLE_HAND: HandMetrics = {
  detected: false,
  gesture: 'None',
  x: 0.5,
  y: 0.5,
  pinch: 0,
};

const PREVIEW_PALETTES: string[][] = [
  ['#FF2A1A', '#F4F1EC', '#A80D12', '#151517'],
  ['#FF2A1A', '#FFB020', '#F4F1EC', '#0D0D0F'],
  ['#00F5FF', '#FF2A1A', '#7C3AED', '#070707'],
  ['#F4F1EC', '#FF2A1A', '#5E0B10', '#070707'],
  ...LAYER_PALETTE_PRESETS.map((p) => p.colors),
];

export function getCachedGeneratorPreviews(): Record<string, string> {
  return Object.fromEntries(previewCache.entries());
}

/**
 * Renders real WebGL thumbnails for a specific subset of GeneratorIds using ONE reusable
 * offscreen WebGLCompositor instance (disposed immediately after) so WebGL contexts
 * are never leaked or exhausted.
 */
export function generatePreviewsForIds(ids: GeneratorId[]): Record<string, string> {
  const pending: GeneratorId[] = [];

  for (const id of ids) {
    if (previewCache.has(id) || MEDIA_SKIP_IDS.has(id)) continue;
    // Official logo pack items show their crisp official PNG directly as preview
    const pack = SHADER_PACK_MAP[id];
    if (pack?.logoPath) {
      previewCache.set(id, assetUrl(pack.logoPath));
      continue;
    }
    pending.push(id);
  }

  if (pending.length === 0) {
    return getCachedGeneratorPreviews();
  }

  try {
    const { canvas, compositor } = getSharedPreviewResources();
    const audio = buildSampleAudio();

    pending.forEach((id, idx) => {
      const gen = GENERATORS.find((g) => g.id === id);
      if (!gen) return;

      const layer = createLayer(gen.id, {
        palette: [...(PREVIEW_PALETTES[idx % PREVIEW_PALETTES.length] ?? ['#FF2A1A', '#F4F1EC', '#A80D12', '#070707'])],
        ...(gen.id === 'text'
          ? {
              textConfig: {
                content: 'WOW!\nSTUDIO',
                fontFamily: '"Roboto Condensed", Arial, sans-serif',
                fontSize: 165,
                align: 'center' as const,
                bold: true,
                italic: false,
                color: '#F4F1EC',
                strokeColor: '#FF2A1A',
                strokeWidth: 4,
              },
            }
          : {}),
      });

      const scene: Scene = {
        id: `preview-${gen.id}`,
        name: gen.label,
        audioEnabled: true,
        autoAdvanceSec: 0,
        transitionSec: 0,
        transitionType: 'cut',
        background: {
          mode: 'radial',
          color1: '#14080A',
          color2: '#070707',
        },
        impact: { bloom: 0.08, flash: 0, punch: 0 },
        layers: [layer],
      };

      compositor.render({
        timeSec: 2.6 + (idx % 7) * 0.55,
        bpm: 124,
        audio,
        audioReactivity: 0.75,
        hand: SAMPLE_HAND,
        midiCC: {},
        masterOpacity: 1,
        blackout: false,
        sceneA: scene,
      });

      try {
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        if (dataUrl && dataUrl.startsWith('data:image/')) {
          previewCache.set(gen.id, dataUrl);
        }
      } catch {
        // Ignore single readback failure
      }
    });
  } catch {
    // WebGL unavailable in environment
  } finally {
    scheduleSharedPreviewCleanup();
  }

  return getCachedGeneratorPreviews();
}

/**
 * Generates 1 representative thumbnail per category immediately so the visual category strip
 * populates in < 30ms without stalling the UI.
 */
export function generateCategoryRepresentativePreviews(): Record<string, string> {
  const reps: GeneratorId[] = [];
  for (const cat of GENERATOR_CATEGORIES) {
    const first = GENERATORS.find((g) => g.category === cat && !MEDIA_SKIP_IDS.has(g.id));
    if (first) reps.push(first.id);
  }
  return generatePreviewsForIds(reps);
}
