// Generates crisp anti-aliased RGBA PNG icons for Crowd Throng PWA
// Uses only Node built-in zlib + fs (zero external dependencies).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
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

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Geometry helpers (normalized 0..1 coordinates)
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function blendOver(dst, sr, sg, sb, sa) {
  const a = clamp(sa, 0, 1);
  const inv = 1 - a;
  dst[0] = sr * a + dst[0] * inv;
  dst[1] = sg * a + dst[1] * inv;
  dst[2] = sb * a + dst[2] * inv;
  dst[3] = a + dst[3] * inv;
}

function renderIcon(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const aa = 1.25 / size;
  const safeScale = maskable ? 0.72 : 0.92;

  const stars = [
    [0.19, 0.21, 0.017, 255, 224, 114],
    [0.80, 0.18, 0.015, 255, 255, 255],
    [0.72, 0.30, 0.012, 248, 212, 92],
    [0.31, 0.16, 0.010, 232, 244, 255],
    [0.15, 0.39, 0.011, 255, 255, 255],
    [0.84, 0.42, 0.012, 232, 244, 255],
    [0.62, 0.15, 0.009, 255, 245, 200],
    [0.44, 0.24, 0.008, 255, 255, 255],
  ];

  // Four-point twinkle star at top-right
  function fourPointStar(u, v, cx, cy, sizeR) {
    const dx = Math.abs(u - cx);
    const dy = Math.abs(v - cy);
    const d1 = (dx * 0.28 + dy) - sizeR * 0.48;
    const d2 = (dx + dy * 0.28) - sizeR * 0.48;
    return Math.min(d1, d2);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / size;
      const py = (y + 0.5) / size;

      // Sky gradient (deep navy to midnight blue)
      const gT = clamp(py * 1.12, 0, 1);
      const col = [
        lerp(11, 24, gT),
        lerp(23, 47, gT),
        lerp(48, 92, gT),
        1,
      ];

      // Transform to safe area centered at (0.5, 0.5) for artwork
      const u = (px - 0.5) / safeScale + 0.5;
      const v = (py - 0.5) / safeScale + 0.5;

      // Subtle moon halo behind top left
      const moonHalo = Math.exp(-Math.pow(Math.hypot(u - 0.27, v - 0.27) / 0.26, 2));
      blendOver(col, 130, 180, 255, moonHalo * 0.16);

      // Stars
      for (const [sx, sy, sr, r, g, b] of stars) {
        const d = sdCircle(u, v, sx, sy, sr);
        const a = 1 - smoothstep(-aa, aa, d);
        if (a > 0) blendOver(col, r, g, b, a * 0.92);
      }

      // Main 4-point star sparkle
      const dStar = fourPointStar(u, v, 0.77, 0.21, 0.085);
      const aStar = 1 - smoothstep(-aa, aa, dStar);
      if (aStar > 0) blendOver(col, 250, 212, 90, aStar);

      // Crescent moon
      const dMoonOut = sdCircle(u, v, 0.25, 0.25, 0.095);
      const dMoonCut = sdCircle(u, v, 0.29, 0.22, 0.085);
      const dMoon = Math.max(dMoonOut, -dMoonCut);
      const aMoon = 1 - smoothstep(-aa, aa, dMoon);
      if (aMoon > 0) blendOver(col, 255, 232, 148, aMoon);

      // Back snowy hill (filled below hillBackY)
      const hillBackY = 0.70 + 0.055 * Math.sin((px + 0.15) * 4.5);
      const aHillBack = 1 - smoothstep(-aa, aa, hillBackY - py);
      if (aHillBack > 0) {
        blendOver(col, 200, 224, 248, aHillBack);
      }

      // Front snowy hill (filled below hillFrontY)
      const hillFrontY = 0.745 + 0.04 * Math.sin((px - 0.35) * 5.2);
      const aHillFront = 1 - smoothstep(-aa, aa, hillFrontY - py);
      if (aHillFront > 0) {
        blendOver(col, 241, 247, 255, aHillFront);
      }

      // Soft shadow beneath sleigh
      const shadowDist = Math.hypot((u - 0.50) / 0.29, (v - 0.715) / 0.036);
      const aShadow = 1 - smoothstep(0.25, 1.0, shadowDist);
      if (aShadow > 0) blendOver(col, 15, 34, 68, aShadow * 0.28);

      // Small pine tree silhouettes resting on the snow hills
      for (const [tx, ty, ts] of [[0.14, 0.74, 0.085], [0.85, 0.73, 0.092]]) {
        const dx = Math.abs(u - tx);
        const h1 = (v - (ty - ts)) / (ts * 1.15);
        const dTree = h1 >= 0 && h1 <= 1 ? dx - h1 * ts * 0.52 : 1;
        const h2 = (v - (ty - ts * 0.45)) / (ts * 1.15);
        const dTree2 = h2 >= 0 && h2 <= 1 ? dx - h2 * ts * 0.64 : 1;
        const aTree = 1 - smoothstep(-aa, aa, Math.min(dTree, dTree2));
        if (aTree > 0) blendOver(col, 28, 118, 78, aTree);
      }

      // Gifts stacked in the sleigh
      // Green gift box (back)
      const dGift1 = sdRoundedBox(u, v, 0.42, 0.42, 0.09, 0.09, 0.02);
      const aGift1 = 1 - smoothstep(-aa, aa, dGift1);
      if (aGift1 > 0) {
        blendOver(col, 42, 168, 107, aGift1);
        const dRibV = Math.abs(u - 0.42) - 0.018;
        const dRibH = Math.abs(v - 0.42) - 0.018;
        const aRib = 1 - smoothstep(-aa, aa, Math.min(dRibV, dRibH));
        if (aRib > 0) blendOver(col, 247, 209, 84, aRib * aGift1);
      }

      // Gold gift box (front)
      const dGift2 = sdRoundedBox(u, v, 0.56, 0.45, 0.075, 0.075, 0.018);
      const aGift2 = 1 - smoothstep(-aa, aa, dGift2);
      if (aGift2 > 0) {
        blendOver(col, 247, 202, 74, aGift2);
        const dRibV2 = Math.abs(u - 0.56) - 0.015;
        const dRibH2 = Math.abs(v - 0.45) - 0.015;
        const aRib2 = 1 - smoothstep(-aa, aa, Math.min(dRibV2, dRibH2));
        if (aRib2 > 0) blendOver(col, 224, 59, 75, aRib2 * aGift2);
      }

      // Sleigh runner struts (dark gold)
      const dStrut1 = sdSegment(u, v, 0.34, 0.58, 0.34, 0.675) - 0.019;
      const dStrut2 = sdSegment(u, v, 0.60, 0.58, 0.60, 0.675) - 0.019;
      const aStrut = 1 - smoothstep(-aa, aa, Math.min(dStrut1, dStrut2));
      if (aStrut > 0) blendOver(col, 214, 158, 30, aStrut);

      // Sleigh main runner bar + upward front curl
      const dRun1 = sdSegment(u, v, 0.22, 0.675, 0.69, 0.675) - 0.024;
      const dRunCurl = Math.abs(Math.hypot(u - 0.69, v - 0.605) - 0.070) - 0.023;
      const maskCurl = u >= 0.68 && v <= 0.685 && v >= 0.53 ? dRunCurl : 1;
      const dCurlTip = sdCircle(u, v, 0.745, 0.56, 0.025);
      const aRun = 1 - smoothstep(-aa, aa, Math.min(dRun1, maskCurl, dCurlTip));
      if (aRun > 0) {
        const shine = clamp(1 - Math.abs(v - 0.663) * 18, 0, 1);
        blendOver(col, lerp(235, 255, shine * 0.5), lerp(188, 228, shine * 0.6), lerp(52, 118, shine * 0.5), aRun);
      }

      // Sleigh body (chunky candy-red shell)
      const dBodyBase = sdRoundedBox(u, v, 0.475, 0.565, 0.24, 0.068, 0.052);
      const dBackHigh = sdRoundedBox(u, v, 0.30, 0.495, 0.09, 0.11, 0.05);
      const dFrontScoop = sdCircle(u, v, 0.68, 0.51, 0.085);
      const dBody = Math.min(dBodyBase, dBackHigh, dFrontScoop);
      // Carve curved seat pocket at front-top
      const dSeatCut = sdCircle(u, v, 0.53, 0.44, 0.115);
      const dSleigh = Math.max(dBody, -dSeatCut);
      const aSleigh = 1 - smoothstep(-aa, aa, dSleigh);
      if (aSleigh > 0) {
        const shade = clamp((v - 0.44) / 0.22, 0, 1);
        blendOver(col, lerp(240, 184, shade), lerp(68, 34, shade), lerp(82, 52, shade), aSleigh);
        // Gold trim stripe
        const dTrim = sdSegment(u, v, 0.25, 0.59, 0.67, 0.59) - 0.011;
        const aTrim = 1 - smoothstep(-aa, aa, dTrim);
        if (aTrim > 0) blendOver(col, 247, 209, 84, aTrim * aSleigh);
        // Top-left glossy highlight
        const dGloss = sdRoundedBox(u, v, 0.31, 0.44, 0.06, 0.018, 0.015);
        const aGloss = 1 - smoothstep(-aa, aa, dGloss);
        if (aGloss > 0) blendOver(col, 255, 195, 195, aGloss * 0.55 * aSleigh);
      }

      // Outer rounded corner mask only for non-maskable icons (leaves crisp full-bleed square for maskable)
      let alpha = 1;
      if (!maskable) {
        const dCorner = sdRoundedBox(px, py, 0.5, 0.5, 0.5, 0.5, 0.19);
        alpha = 1 - smoothstep(-aa, aa, dCorner);
      }

      const idx = (y * size + x) * 4;
      buf[idx] = Math.round(clamp(col[0], 0, 255));
      buf[idx + 1] = Math.round(clamp(col[1], 0, 255));
      buf[idx + 2] = Math.round(clamp(col[2], 0, 255));
      buf[idx + 3] = Math.round(clamp(alpha * 255, 0, 255));
    }
  }

  return encodePNG(size, size, buf);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-512-maskable.png', 512, true],
  ['apple-touch-icon.png', 180, true], // Apple rounds square icons automatically
];

for (const [name, size, maskable] of targets) {
  const png = renderIcon(size, maskable);
  const fullPath = path.join(outDir, name);
  fs.writeFileSync(fullPath, png);
  console.log(`Generated ${name} (${size}x${size}, ${png.length} bytes)`);
}
