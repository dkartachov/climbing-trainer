/**
 * Draws the app icon, Android adaptive icon layers, splash image and notification icon into
 * assets/images. Run with `npm run icons` after changing the drawing below. No dependencies:
 * shapes are signed distance functions, supersampled for smooth edges, written as PNGs with
 * node:zlib.
 *
 * The mark is a climbing hold: a rounded, slightly lopsided blob with a bolt hole, in hold orange
 * on the app's stone background. Placeholder art until the app has a name.
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ASSETS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const STONE = [17, 19, 21]; // #111315
const ORANGE = [255, 138, 61]; // #FF8A3D
const WHITE = [255, 255, 255];

// --- Shapes, in a unit square centered on (0, 0), y down. Negative distance is inside. ---

/** Smooth minimum, to melt the hold's lobes into one shape. */
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

const circle = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;

const lobes = [circle(-0.12, 0.06, 0.24), circle(0.14, -0.08, 0.2), circle(0.1, 0.16, 0.17)];
const bolt = circle(0.03, 0.03, 0.06);

function hold(x, y) {
  const body = lobes.reduce((d, lobe) => smin(d, lobe(x, y), 0.18), Infinity);
  // The bolt hole is cut out of the hold.
  return Math.max(body, -bolt(x, y));
}

// --- Rendering ---

const SAMPLES = 4;

function coverage(shape, px, py, size, scale) {
  let inside = 0;
  for (let sy = 0; sy < SAMPLES; sy++) {
    for (let sx = 0; sx < SAMPLES; sx++) {
      const x = ((px + (sx + 0.5) / SAMPLES) / size - 0.5) / scale;
      const y = ((py + (sy + 0.5) / SAMPLES) / size - 0.5) / scale;
      if (shape(x, y) < 0) inside++;
    }
  }
  return inside / (SAMPLES * SAMPLES);
}

function render(size, { background, scale, color = ORANGE }) {
  const pixels = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const a = coverage(hold, px, py, size, scale);
      const o = (py * size + px) * 4;
      if (background) {
        for (let i = 0; i < 3; i++) pixels[o + i] = Math.round(STONE[i] + (color[i] - STONE[i]) * a);
        pixels[o + 3] = 255;
      } else {
        for (let i = 0; i < 3; i++) pixels[o + i] = color[i];
        pixels[o + 3] = Math.round(a * 255);
      }
    }
  }
  return encodePng(size, size, pixels);
}

// --- PNG ---

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const stride = width * 4;
  const rows = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) pixels.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = {
  'images/icon.png': render(1024, { background: true, scale: 0.85 }),
  // Android masks adaptive icons to the middle 66%, so the mark sits inside that.
  'images/android-icon-foreground.png': render(1024, { background: false, scale: 0.55 }),
  'images/android-icon-monochrome.png': render(1024, { background: false, scale: 0.55, color: WHITE }),
  'images/splash-icon.png': render(512, { background: false, scale: 0.9 }),
  'images/notification-icon.png': render(96, { background: false, scale: 0.9, color: WHITE }),
  'images/favicon.png': render(48, { background: true, scale: 0.85 }),
};
for (const [name, png] of Object.entries(outputs)) {
  const path = join(ASSETS_DIR, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, png);
  console.log(`wrote assets/${name}`);
}
