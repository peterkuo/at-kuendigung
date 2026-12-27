// Minimalist Austrian notice document & calendar mark icon for at-kuendigung.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, left, top, right, bottom, r) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const cx = x < left + r ? left + r : x > right - r ? right - r : x;
  const cy = y < top + r ? top + r : y > bottom - r ? bottom - r : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const docLeft = n * 0.24;
  const docRight = n * 0.76;
  const docTop = n * 0.16;
  const docBottom = n * 0.84;
  const docR = n * 0.05;
  const fold = n * 0.13;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let color = 0x2d5542; // Alpine pine background

      const inDoc = inRoundedRect(px, py, docLeft, docTop, docRight, docBottom, docR);
      const inFoldCut = (px > docRight - fold) && (py < docTop + fold) &&
        ((px - (docRight - fold)) + (docTop + fold - py) > fold);

      if (inDoc && !inFoldCut) {
        color = 0xf5f3ec; // Warm paper document
        if (px >= docRight - fold && py <= docTop + fold) {
          color = 0xd8d5c9;
        }
        // Subtle Austrian red-white-red vertical edge ribbon on left margin
        if (px >= docLeft + n * 0.045 && px <= docLeft + n * 0.085 &&
            py >= docTop + n * 0.09 && py <= docTop + n * 0.24) {
          const band = (py - (docTop + n * 0.09)) / (n * 0.15);
          color = (band < 0.34 || band > 0.66) ? 0x9e3434 : 0xf5f3ec;
        }
        // Header bar
        if (px >= docLeft + n * 0.12 && px <= docRight - fold - n * 0.04 &&
            py >= docTop + n * 0.11 && py <= docTop + n * 0.17) {
          color = 0x2d5542;
        }
        // Letter lines
        if (px >= docLeft + n * 0.08 && px <= docRight - n * 0.08) {
          if (py >= docTop + n * 0.28 && py <= docTop + n * 0.32) color = 0x5c6e63;
          if (py >= docTop + n * 0.38 && py <= docTop + n * 0.42) color = 0x5c6e63;
          if (py >= docTop + n * 0.48 && py <= docTop + n * 0.52) color = 0x85948a;
        }
        // Bottom calendar date pill
        const pillLeft = docLeft + n * 0.08;
        const pillRight = docRight - n * 0.08;
        const pillTop = docBottom - n * 0.18;
        const pillBottom = docBottom - n * 0.08;
        if (inRoundedRect(px, py, pillLeft, pillTop, pillRight, pillBottom, n * 0.025)) {
          color = 0x2d5542;
        }
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
