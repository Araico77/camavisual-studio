import type { AudioMetrics, GeneratorId, HandMetrics, Scene } from '../types/visuals';
import { GENERATORS, LAYER_PALETTE_PRESETS } from '../data/catalogs';
import { createLayer } from '../data/defaultShow';
import { WebGLCompositor } from '../engine/webglCompositor';

const previewCache = new Map<GeneratorId, string>();
let batchGenerated = false;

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
 * Renders real WebGL thumbnails for all procedural generators using ONE reusable
 * offscreen WebGLCompositor instance (disposed immediately after) so WebGL contexts
 * are never leaked or exhausted.
 */
export function generateAllGeneratorPreviews(): Record<string, string> {
  if (batchGenerated && previewCache.size > 0) {
    return getCachedGeneratorPreviews();
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;

  let compositor: WebGLCompositor | null = null;
  try {
    compositor = new WebGLCompositor(canvas);
    const audio = buildSampleAudio();

    GENERATORS.forEach((gen, idx) => {
      if (previewCache.has(gen.id)) return;
      // Camera / media-upload / adjustment layers get dedicated UI media cards in the modal
      if (
        gen.id === 'image' ||
        gen.id === 'video' ||
        gen.id === 'webcam' ||
        gen.id === 'screenCapture' ||
        gen.id === 'audienceCam' ||
        gen.id === 'adjustment'
      ) {
        return;
      }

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
          color1: '#180507',
          color2: '#070707',
        },
        impact: { bloom: 0.12, flash: 0, punch: 0 },
        layers: [layer],
      };

      compositor!.render({
        timeSec: 2.4 + (idx % 7) * 0.55,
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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        if (dataUrl && dataUrl.startsWith('data:image/')) {
          previewCache.set(gen.id, dataUrl);
        }
      } catch {
        // Ignore single-canvas readback failure; UI displays graceful fallback
      }
    });

    batchGenerated = true;
  } catch {
    // WebGL unavailable in environment — UI falls back cleanly to editorial placeholders
  } finally {
    compositor?.dispose();
  }

  return getCachedGeneratorPreviews();
}
