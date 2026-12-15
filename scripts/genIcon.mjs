import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Pure-Node RGBA PNG + ICO generator for CamaVisual Studio (256x256)
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexDist(px, py) {
  const x = Math.abs(px);
  const y = Math.abs(py);
  return Math.max(x * 0.8660254 + y * 0.5, y);
}

function renderIconRgba(size) {
  const buf = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const cornerR = size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = Math.abs(x + 0.5 - half) - (half - cornerR);
      const dy = Math.abs(y + 0.5 - half) - (half - cornerR);
      const boxDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - cornerR;

      if (boxDist > 0.5) {
        buf[idx + 3] = 0;
        continue;
      }

      const nx = (x + 0.5 - half) / half;
      const ny = (y + 0.5 - half) / half;
      const h = hexDist(ny, nx); // pointy-top hexagon

      // Base dark studio surface #12151b
      let r = 18;
      let g = 21;
      let b = 27;
      let a = 255;

      // Subtle border #335b8e
      if (boxDist > -size * 0.03) {
        r = 51;
        g = 91;
        b = 142;
      }

      // Outer hexagon fill & violet stroke #863bff
      if (h < 0.62) {
        r = 39;
        g = 26;
        b = 64;
      }
      if (Math.abs(h - 0.6) < 0.055) {
        r = 134;
        g = 59;
        b = 255;
      }

      // Inner bright prism #ede6ff
      if (h < 0.31) {
        r = 237;
        g = 230;
        b = 255;
      }

      // Center core dot #3b66a0
      if (Math.hypot(nx, ny) < 0.115) {
        r = 59;
        g = 102;
        b = 160;
      }

      // Anti-aliased outer rounded edge
      if (boxDist > -0.5) {
        a = Math.round(Math.max(0, Math.min(1, 0.5 - boxDist)) * 255);
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  return buf;
}

function buildIcoFromPngs(pngBuffers, sizes) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(pngBuffers.length, 4);

  const entries = [];
  let offset = 6 + pngBuffers.length * 16;

  for (let i = 0; i < pngBuffers.length; i++) {
    const png = pngBuffers[i];
    const sz = sizes[i];
    const entry = Buffer.alloc(16);
    entry[0] = sz >= 256 ? 0 : sz;
    entry[1] = sz >= 256 ? 0 : sz;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
  }

  return Buffer.concat([header, ...entries, ...pngBuffers]);
}

const outDir = path.resolve('C:/Users/r_ara/.gemini/antigravity/scratch/camavisual-studio/build');
fs.mkdirSync(outDir, { recursive: true });

const sizes = [256, 128, 64, 48, 32, 16];
const pngs = sizes.map((sz) => encodePng(sz, sz, renderIconRgba(sz)));
fs.writeFileSync(path.join(outDir, 'icon.png'), pngs[0]);
fs.writeFileSync(path.join(outDir, 'icon.ico'), buildIcoFromPngs(pngs, sizes));
console.log('Generated build/icon.png and build/icon.ico');
