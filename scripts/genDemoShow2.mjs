import fs from 'node:fs';
import path from 'node:path';

const proceduralIds = [
  ['parallelLines', 'Líneas Paralelas Difusas'],
  ['moireLines', 'Interferencia Moiré'],
  ['geoTessellation', 'Teselación Geométrica'],
  ['bauhausArcs', 'Mosaico Bauhaus'],
  ['bricks3d', 'Bloques / Retícula 3D'],
  ['radialBeams', 'Haces Radiales Difusos'],
  ['polygon', 'Sacred Polygon'],
  ['glowGrid', 'Animated Glow Grid'],
  ['laserGrid', 'Laser Synth Grid'],
  ['cyberRings', 'Pulse Sonar Rings'],
  ['mandala', 'Sacred Mandala'],
  ['lissajous', 'Lissajous Ribbon'],
  ['fractalKifs', 'Fractal Geométrico KIFS'],
  ['fractalJulia', 'Fractal Julia Orgánico'],
  ['spectrum', 'Audio Spectrum'],
  ['waveform', 'Waveform Scope'],
  ['ripples', 'Ondas de Impacto'],
  ['lightning', 'Electric Arcs'],
  ['neonSnake', 'Neon Flow Snake'],
  ['tunnel', 'Vortex Neon Tunnel'],
  ['floresta', 'Floresta'],
  ['floresta2', 'Floresta 2'],
  ['koiFish', 'Peces de Colores'],
  ['waterBubbles', 'Burbujas en Agua'],
  ['botanicalVine', 'Enredadera Botánica'],
  ['ferrofluid', 'Ferrofluido Magnético'],
  ['reaction', 'Reacción-Difusión'],
  ['curlFlow', 'Flujo Laminar'],
  ['dunesMesh', 'Dunas 3D'],
  ['beads3d', 'Esferas y Tinta 3D'],
  ['droplet', 'Tinta en Agua / Gota'],
  ['fog', 'Niebla Volumétrica'],
  ['caustics', 'Cáusticas de Agua'],
  ['bokeh', 'Partículas Bokeh'],
  ['aurora', 'Aurora Ribbons'],
  ['plasma', 'Liquid Plasma'],
  ['metaballs', 'Liquid Metaballs'],
  ['celestial', 'Cuerpos Celestes'],
  ['starfield', 'Hyperspace Stars'],
  ['terrain', 'Terreno Topográfico 3D'],
  ['background', 'Color / Gradient Background'],
  ['text', 'Texto / Título'],
  ['custom', 'Custom GLSL Shader'],
];

const fxIds = [
  'shapeMask', 'kaleidoscope', 'glitch', 'hueShift', 'pixelate', 'mirror',
  'vignetteGlow', 'flagWave', 'trails', 'filmLook', 'bloom', 'colorGrade',
  'radialBlur', 'chromaKey', 'strobe', 'fisheye', 'twist', 'thermal',
  'sobelGlow', 'halftone', 'vhs', 'invertThreshold',
];

const blendModes = ['add', 'screen', 'overlay', 'lighten', 'difference', 'normal'];
const transitions = [
  'crossfade', 'fadeBlack', 'cut', 'wipeLeft', 'wipeRight', 'wipeUp',
  'zoom', 'iris', 'glitch', 'pixelDissolve', 'lumaWipe', 'radialWipe',
];
const palettes = [
  ['#00f5ff', '#7c3aed', '#ff0080', '#06b6d4'],
  ['#fde047', '#f97316', '#dc2626', '#450a0a'],
  ['#67e8f9', '#0284c7', '#1d4ed8', '#082f49'],
  ['#bef264', '#22c55e', '#10b981', '#0f766e'],
  ['#fde68a', '#fb7185', '#c026d3', '#3b0764'],
  ['#22d3ee', '#e879f9', '#f43f5e', '#facc15'],
  ['#bae6fd', '#ddd6fe', '#fbcfe8', '#fef08a'],
  ['#ffffff', '#cbd5e1', '#64748b', '#0f172a'],
];
const bgDarkColors = ['#070b18', '#0d041d', '#041214', '#16070c', '#050811', '#0e0a1a'];
const bgModes = ['radial', 'linear', 'solid'];

const scenes = Array.from({ length: 60 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  const [g1, l1] = proceduralIds[idx % proceduralIds.length];
  const [g2, l2] = proceduralIds[(idx * 7 + 5) % proceduralIds.length];
  const lfoSource = idx % 3 === 0 ? 'lfoSine' : idx % 3 === 1 ? 'lfoSaw' : 'lfoPulse';
  return {
    id: `demo2-scene-${num}`,
    name: `${num} · ${l1} LFO`,
    audioEnabled: true,
    autoAdvanceSec: idx % 5 === 0 ? 12 : 0,
    transitionSec: Number((1.0 + (idx % 3) * 0.4).toFixed(1)),
    transitionType: transitions[idx % transitions.length],
    background: {
      mode: bgModes[idx % bgModes.length],
      color1: bgDarkColors[idx % bgDarkColors.length],
      color2: '#000000',
    },
    impact: {
      bloom: Number(((idx % 4) * 0.1).toFixed(2)),
      flash: idx % 6 === 0 ? 0.15 : 0,
      punch: idx % 5 === 0 ? 0.12 : 0,
    },
    layers: [
      {
        id: `demo2-l-${num}-a`,
        name: l1,
        generator: g1,
        visible: true,
        audioEnabled: true,
        blendMode: blendModes[idx % blendModes.length],
        params: {
          speed: Number((0.75 + (idx % 5) * 0.18).toFixed(2)),
          scale: Number((0.85 + (idx % 4) * 0.2).toFixed(2)),
          density: Number((0.8 + (idx % 5) * 0.15).toFixed(2)),
          intensity: Number((0.95 + (idx % 3) * 0.12).toFixed(2)),
          distortion: Number((0.2 + (idx % 4) * 0.15).toFixed(2)),
          colorShift: Number(((idx % 10) * 0.1).toFixed(2)),
        },
        modulations: {
          scale: { source: lfoSource, depth: 0.45, smooth: 0.6, lfoSpeed: 0.5 + (idx % 4) * 0.5 },
          intensity: { source: 'bass', depth: 0.5, smooth: 0.65, lfoSpeed: 1 },
        },
        palette: palettes[idx % palettes.length],
        dynamicColor: idx % 2 === 0,
        transform: { x: 0, y: 0, layerScale: 1, contentScale: 1, rotation: 0 },
        perspective: { tiltX: 0, tiltY: 0, depth: 0, opacity: 1 },
        fx: [
          {
            id: `demo2-fx-${num}-a`,
            type: fxIds[idx % fxIds.length],
            enabled: true,
            amount: Number((0.45 + (idx % 4) * 0.1).toFixed(2)),
            paramA: 0.45,
            paramB: 0.55,
          },
        ],
      },
      {
        id: `demo2-l-${num}-b`,
        name: l2,
        generator: g2,
        visible: true,
        audioEnabled: true,
        blendMode: 'screen',
        params: {
          speed: 0.85,
          scale: 1.1,
          density: 1.0,
          intensity: 0.85,
          distortion: 0.35,
          colorShift: 0.2,
        },
        modulations: {
          distortion: { source: 'lfoSine', depth: 0.35, smooth: 0.7, lfoSpeed: 0.75 },
        },
        palette: palettes[(idx + 2) % palettes.length],
        dynamicColor: false,
        transform: { x: 0, y: 0, layerScale: 1, contentScale: 1, rotation: 0 },
        perspective: { tiltX: 0, tiltY: 0, depth: 0, opacity: 0.58 },
        fx: idx % 2 === 0 ? [{ id: `demo2-fx-${num}-b`, type: fxIds[(idx * 3 + 4) % fxIds.length], enabled: true, amount: 0.35, paramA: 0.5, paramB: 0.5 }] : [],
      },
    ],
  };
});

const payload = {
  version: 2,
  name: 'DemoShow 2 · LFO 60',
  activeSceneId: scenes[0].id,
  transitionSec: 1.2,
  masterOpacity: 1,
  blackout: false,
  lfoBpm: 126,
  audioReactivity: 0.65,
  audioSmooth: 0.72,
  aspectRatio: '16:9',
  palette: ['#38b6ff', '#0818a8', '#e2e8f0', '#0b1220'],
  scenes,
};

const outPath = path.resolve('C:/Users/r_ara/.gemini/antigravity/scratch/camavisual-studio/public/demoShow2.json');
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
console.log('Generated', outPath, 'with', scenes.length, 'scenes');
