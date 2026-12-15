import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve('C:/Users/r_ara/.gemini/antigravity/scratch/camavisual-studio');
const ICONS_DIR = path.join(ROOT, 'public', 'icons');
const BUILD_DIR = path.join(ROOT, 'build');
fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(BUILD_DIR, { recursive: true });

// Exact hexagon geometry preserved from existing icon:
// Pointy-top hexagon centered on 512x512 canvas with ~14% safe margin:
// Top (256, 72), Upper-Right (415, 164), Lower-Right (415, 348),
// Bottom (256, 440), Lower-Left (97, 348), Upper-Left (97, 164)
// Height = 368 (margin 72/512 = 14.06%), Width = 318 (exact 30-deg regular pointy-top hexagon matching M12 16 L24 9 L36 16 V32 L24 39 L12 32 Z)
const HEX_POINTS = '256,72 415,164 415,348 256,440 97,348 97,164';

// Geometric uppercase R constructed with Roboto Condensed 800 proportions:
// Width ~136px (~45% of inner hexagon width ~290px), Height ~190px, optically centered (x: 192..328, y: 162..352)
const R_PATH =
  'M194 164 H271 C307 164 326 184 326 220 C326 247 314 265 292 272 L331 350 H288 L254 278 H234 V350 H194 Z ' +
  'M234 196 V246 H267 C280 246 286 238 286 221 C286 204 280 196 267 196 Z';

function makeMasterSvg({ bg = '#070707', stroke = '#FF2A1A', fillHex = '#070707', fillR = '#FF2A1A', strokeWidth = 28, scale = 1 }) {
  const transform = scale !== 1 ? ` transform="translate(256 256) scale(${scale}) translate(-256 -256)"` : '';
  const bgRect = bg === 'none' ? '' : `<rect width="512" height="512" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  ${bgRect}
  <g${transform}>
    <polygon points="${HEX_POINTS}" fill="${fillHex}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="miter"/>
    <path fill-rule="evenodd" clip-rule="evenodd" d="${R_PATH}" fill="${fillR}"/>
  </g>
</svg>
`;
}

// Small-size variant (<=32px): solid signal red hexagon with negative #070707 R for razor-sharp favicon legibility
function makeSmallSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" fill="#070707"/>
  <polygon points="${HEX_POINTS}" fill="#FF2A1A" stroke="#FF2A1A" stroke-width="18" stroke-linejoin="miter"/>
  <path fill-rule="evenodd" clip-rule="evenodd" d="${R_PATH}" fill="#070707"/>
</svg>
`;
}

// Write all SVG variants
const masterSvg = makeMasterSvg({});
const smallSvg = makeSmallSvg();
const maskableSvg = makeMasterSvg({ scale: 0.78 });
const monoWhiteSvg = makeMasterSvg({ bg: 'none', stroke: '#FFFFFF', fillHex: 'none', fillR: '#FFFFFF', strokeWidth: 28 });
const monoBlackSvg = makeMasterSvg({ bg: 'none', stroke: '#000000', fillHex: 'none', fillR: '#000000', strokeWidth: 28 });

fs.writeFileSync(path.join(ICONS_DIR, 'icon-master.svg'), masterSvg, 'utf8');
fs.writeFileSync(path.join(ROOT, 'public', 'favicon.svg'), masterSvg, 'utf8');
fs.writeFileSync(path.join(ICONS_DIR, 'icon-small.svg'), smallSvg, 'utf8');
fs.writeFileSync(path.join(ICONS_DIR, 'icon-maskable.svg'), maskableSvg, 'utf8');
fs.writeFileSync(path.join(ICONS_DIR, 'icon-mono-white.svg'), monoWhiteSvg, 'utf8');
fs.writeFileSync(path.join(ICONS_DIR, 'icon-mono-black.svg'), monoBlackSvg, 'utf8');

// Pure-Node PNG + ICO rasterizer with 4x4 supersampling for razor-sharp vector anti-aliasing
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))]);
}

function buildIco(pngBuffers, sizes) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngBuffers.length, 4);
  const entries = [];
  let offset = 6 + pngBuffers.length * 16;
  for (let i = 0; i < pngBuffers.length; i++) {
    const png = pngBuffers[i];
    const sz = sizes[i];
    const entry = Buffer.alloc(16);
    entry[0] = sz >= 256 ? 0 : sz;
    entry[1] = sz >= 256 ? 0 : sz;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngBuffers]);
}

// Pointy-top hexagon signed distance in 512x512 coordinates (centered at 256, 256, inradius 159)
function hexSdf(x, y) {
  const px = Math.abs(x - 256);
  const py = Math.abs(y - 256);
  return Math.max(px, px * 0.5 + py * 0.8660254) - 159;
}

// Exact geometric test for our Roboto Condensed 800 style R in 512x512 coordinates
function isInsideR(x, y) {
  // Left vertical stem: x in [194, 234], y in [164, 350]
  if (x >= 194 && x <= 234 && y >= 164 && y <= 350) return true;

  // Bowl outer shape: y in [164, 278], x >= 234
  if (y >= 164 && y <= 278 && x >= 234 && x <= 326) {
    // Rounded right outer edge centered at (270, 221) with rx=56, ry=57
    let inOuter = x <= 270;
    if (!inOuter) {
      const ex = (x - 270) / 56;
      const ey = (y - 221) / 57;
      inOuter = ex * ex + ey * ey <= 1.0;
    }
    if (inOuter) {
      // Subtract inner counter: y in [196, 246], x >= 234
      let inInner = false;
      if (y >= 196 && y <= 246 && x >= 234 && x <= 286) {
        if (x <= 265) inInner = true;
        else {
          const ix = (x - 265) / 21;
          const iy = (y - 221) / 25;
          inInner = ix * ix + iy * iy <= 1.0;
        }
      }
      if (!inInner) return true;
    }
  }

  // Diagonal right leg: parallelogram from (254..292, 274) to (288..331, 350)
  if (y >= 272 && y <= 350) {
    const t = (y - 274) / (350 - 274);
    const leftEdge = 254 + t * (288 - 254);
    const rightEdge = 294 + t * (331 - 294);
    if (x >= leftEdge && x <= rightEdge) return true;
  }

  return false;
}

function sampleIconPixel(x512, y512, { solidSmall = false, scale = 1 }) {
  const sx = (x512 - 256) / scale + 256;
  const sy = (y512 - 256) / scale + 256;
  const dHex = hexSdf(sx, sy);
  const inR = isInsideR(sx, sy);

  // Colors: #070707 -> (7,7,7), #FF2A1A -> (255,42,26)
  if (solidSmall) {
    if (dHex <= 9 && !inR) return [255, 42, 26, 255];
    return [7, 7, 7, 255];
  }
  const onHexStroke = dHex <= 14 && dHex >= -14;
  if (onHexStroke || inR) return [255, 42, 26, 255];
  return [7, 7, 7, 255];
}

function renderIconPng(size, opts = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = size <= 64 ? 4 : 2;
  const invSs2 = 1 / (ss * ss);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = ((x + (sx + 0.5) / ss) / size) * 512;
          const py = ((y + (sy + 0.5) / ss) / size) * 512;
          const [sr, sg, sb, sa] = sampleIconPixel(px, py, opts);
          r += sr;
          g += sg;
          b += sb;
          a += sa;
        }
      }
      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(r * invSs2);
      rgba[idx + 1] = Math.round(g * invSs2);
      rgba[idx + 2] = Math.round(b * invSs2);
      rgba[idx + 3] = Math.round(a * invSs2);
    }
  }
  return encodePng(size, size, rgba);
}

// Render Open Graph 1200x630 Dark Signal card with subtle red radial aura, fine grid, and centered Hexágono R
function renderOgImage() {
  const w = 1200;
  const h = 630;
  const rgba = Buffer.alloc(w * h * 4);
  const iconSize = 360;
  const ix0 = Math.round((w - iconSize) / 2);
  const iy0 = Math.round((h - iconSize) / 2);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dx = (x - w / 2) / 560;
      const dy = (y - h / 2) / 360;
      const rad = Math.max(0, 1 - Math.hypot(dx, dy));
      const glow = rad * rad * 0.24;

      let r = 7 + glow * 210;
      let g = 7 + glow * 16;
      let b = 7 + glow * 14;

      // Subtle 1px editorial grid every 60px
      if (x % 60 === 0 || y % 60 === 0) {
        r += 10;
        g += 10;
        b += 11;
      }

      // Outer 1px red transmission frame inset 28px
      if (
        ((x === 28 || x === w - 29) && y >= 28 && y <= h - 29) ||
        ((y === 28 || y === h - 29) && x >= 28 && x <= w - 29)
      ) {
        r = 168;
        g = 13;
        b = 18;
      }

      // Centered Hexágono R
      if (x >= ix0 && x < ix0 + iconSize && y >= iy0 && y < iy0 + iconSize) {
        const px = ((x - ix0 + 0.5) / iconSize) * 512;
        const py = ((y - iy0 + 0.5) / iconSize) * 512;
        const dHex = hexSdf(px, py);
        if (dHex <= 14) {
          if (dHex >= -14 || isInsideR(px, py)) {
            r = 255;
            g = 42;
            b = 26;
          } else {
            r = 7;
            g = 7;
            b = 7;
          }
        }
      }

      rgba[idx] = Math.min(255, Math.round(r));
      rgba[idx + 1] = Math.min(255, Math.round(g));
      rgba[idx + 2] = Math.min(255, Math.round(b));
      rgba[idx + 3] = 255;
    }
  }
  return encodePng(w, h, rgba);
}

// Generate all required PNG sizes
const png1024 = renderIconPng(1024);
const png512 = renderIconPng(512);
const pngMaskable512 = renderIconPng(512, { scale: 0.78 });
const png256 = renderIconPng(256);
const png192 = renderIconPng(192);
const png180 = renderIconPng(180);
const png48 = renderIconPng(48);
const png32 = renderIconPng(32, { solidSmall: true });
const png16 = renderIconPng(16, { solidSmall: true });

fs.writeFileSync(path.join(ICONS_DIR, 'icon-1024.png'), png1024);
fs.writeFileSync(path.join(ICONS_DIR, 'icon-512.png'), png512);
fs.writeFileSync(path.join(ICONS_DIR, 'icon-maskable-512.png'), pngMaskable512);
fs.writeFileSync(path.join(ICONS_DIR, 'icon-192.png'), png192);
fs.writeFileSync(path.join(ICONS_DIR, 'apple-touch-icon.png'), png180);
fs.writeFileSync(path.join(ICONS_DIR, 'favicon-32x32.png'), png32);
fs.writeFileSync(path.join(ICONS_DIR, 'favicon-16x16.png'), png16);
fs.writeFileSync(path.join(ICONS_DIR, 'og-image.png'), renderOgImage());

// Multi-size ICO (256, 48, 32, 16) for web favicon + Electron desktop .exe
const icoBuf = buildIco([png256, png48, png32, png16], [256, 48, 32, 16]);
fs.writeFileSync(path.join(ROOT, 'public', 'favicon.ico'), icoBuf);
fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), icoBuf);
fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), png512);

// PWA Manifest
const manifest = {
  name: 'CamaVisual Studio',
  short_name: 'CamaVisual',
  description: 'Consola de visuales en tiempo real WebGL, línea de tiempo multipista y salida a escenario.',
  start_url: '/',
  display: 'standalone',
  theme_color: '#FF2A1A',
  background_color: '#070707',
  icons: [
    { src: '/icons/icon-master.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    { src: '/icons/icon-mono-white.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'monochrome' },
    { src: '/icons/favicon-16x16.png', sizes: '16x16', type: 'image/png', purpose: 'any' },
    { src: '/icons/favicon-32x32.png', sizes: '32x32', type: 'image/png', purpose: 'any' },
    { src: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: '/icons/icon-1024.png', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
  ],
};
fs.writeFileSync(path.join(ROOT, 'public', 'manifest.webmanifest'), JSON.stringify(manifest, null, 2), 'utf8');

console.log('Generated complete Hexágono R icon pack, OG image, ICO, and manifest.webmanifest');
