import type {
  AspectRatio,
  AudioMetrics,
  HandMetrics,
  Layer,
  ModulationConfig,
  Show,
  SongDocument,
} from '../types/visuals';

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`;
}

export function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16) / 255;
    const g = parseInt(clean[1]! + clean[1]!, 16) / 255;
    const b = parseInt(clean[2]! + clean[2]!, 16) / 255;
    return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [0.22, 0.71, 1.0];
}

export function getAspectDimensions(ratio: AspectRatio): { w: number; h: number } {
  switch (ratio) {
    case '4:3':
      return { w: 4, h: 3 };
    case '9:16':
      return { w: 9, h: 16 };
    case '3:4':
      return { w: 3, h: 4 };
    case '1:1':
      return { w: 1, h: 1 };
    case '16:9':
    default:
      return { w: 16, h: 9 };
  }
}

export function getExportResolution(
  preset: '720P' | '1080P' | '4K',
  ratio: AspectRatio,
): { width: number; height: number } {
  const baseH = preset === '4K' ? 2160 : preset === '1080P' ? 1080 : 720;
  const { w, h } = getAspectDimensions(ratio);
  if (w >= h) {
    const height = baseH;
    const width = Math.round((height * w) / h / 2) * 2;
    return { width, height };
  }
  const width = baseH;
  const height = Math.round((width * h) / w / 2) * 2;
  return { width, height };
}

export interface ParsedLrcLine {
  timeSec: number;
  text: string;
}

export function parseLrcContent(content: string): ParsedLrcLine[] {
  const lines = content.split(/\r?\n/);
  const result: ParsedLrcLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lines) {
    const matches = [...rawLine.matchAll(regex)];
    if (matches.length === 0) continue;
    const text = rawLine.replace(regex, '').trim();
    if (!text) continue;
    for (const match of matches) {
      const mm = Number(match[1] ?? 0);
      const ss = Number(match[2] ?? 0);
      const fracStr = match[3] ?? '0';
      const frac = Number(fracStr) / Math.pow(10, fracStr.length);
      result.push({ timeSec: mm * 60 + ss + frac, text });
    }
  }

  return result.sort((a, b) => a.timeSec - b.timeSec);
}

export function evaluateModulation(
  baseValue: number,
  min: number,
  max: number,
  mod: ModulationConfig | undefined,
  timeSec: number,
  bpm: number,
  audio: AudioMetrics,
  audioEnabled: boolean,
  audioReactivity: number,
  hand: HandMetrics,
  midiCCValues: Record<number, number>,
): number {
  if (!mod || mod.source === 'none') return baseValue;

  let signal = 0;
  const beatHz = Math.max(20, bpm) / 60;
  const phase = timeSec * beatHz * (mod.lfoSpeed || 1);

  switch (mod.source) {
    case 'volume':
      signal = audioEnabled ? audio.volume * audioReactivity : 0;
      break;
    case 'bass':
      signal = audioEnabled ? audio.bass * audioReactivity : 0;
      break;
    case 'mid':
      signal = audioEnabled ? audio.mid * audioReactivity : 0;
      break;
    case 'treble':
      signal = audioEnabled ? audio.treble * audioReactivity : 0;
      break;
    case 'beat':
      signal = audioEnabled ? audio.beat * audioReactivity : 0;
      break;
    case 'lfoSine':
      signal = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
      break;
    case 'lfoSaw':
      signal = phase - Math.floor(phase);
      break;
    case 'lfoPulse':
      signal = phase - Math.floor(phase) < 0.5 ? 1 : 0;
      break;
    case 'midiCC':
      signal = mod.midiCC !== undefined ? (midiCCValues[mod.midiCC] ?? 0) : 0;
      break;
    case 'handX':
      signal = hand.detected ? hand.x : 0.5;
      break;
    case 'handY':
      signal = hand.detected ? hand.y : 0.5;
      break;
    case 'handPinch':
      signal = hand.detected ? hand.pinch : 0;
      break;
  }

  const span = max - min;
  const next = baseValue + (signal - 0.5) * span * mod.depth;
  return Math.min(max, Math.max(min, next));
}

export function validateShowJson(data: unknown): data is Show {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<Show>;
  return (
    Array.isArray(obj.scenes) &&
    obj.scenes.length > 0 &&
    typeof obj.name === 'string' &&
    typeof obj.activeSceneId === 'string'
  );
}

export function validateLayerJson(data: unknown): data is Layer {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<Layer>;
  return (
    typeof obj.generator === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.params === 'object' &&
    obj.params !== null
  );
}

export function validateSongBackupJson(data: unknown): data is SongDocument {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<SongDocument>;
  return (
    typeof obj.title === 'string' &&
    typeof obj.show === 'object' &&
    obj.show !== null &&
    validateShowJson(obj.show)
  );
}

export function downloadJsonFile(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
