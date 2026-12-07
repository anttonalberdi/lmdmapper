import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--out' || !args[1])) {
  throw new Error('Usage: node make-demo-data.js [--out directory]');
}
const out = path.resolve(args[1] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '.demo'));
fs.mkdirSync(out, { recursive: true });
const file = (name) => path.join(out, name);
const write = (name, data) => fs.writeFileSync(file(name), data);

// A fixed seed makes both the texture and all generated files reproducible.
let seed = 20261207;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
// Geometry (stage micrometres). Each LIF frame is 3.5 mm wide (as for a low-power Leica objective), the
// 4 x 3 frames tile a 14 x 10.5 mm section, and the section sits on stage position 1 of the slide.
const FRAME_UM = 3500;
const TILES_X = 4;
const TILES_Y = 3;
const SLIDE = { x: 250, y: 2212, w: 25410, h: 75258 }; // stage position 1 (same as the app)
const ORIGIN = { x: SLIDE.x + SLIDE.w / 2 - (TILES_X * FRAME_UM) / 2 + FRAME_UM / 2, y: SLIDE.y + SLIDE.h / 2 - (TILES_Y * FRAME_UM) / 2 + FRAME_UM / 2 };
const tileCentre = (tile) => ({ x: ORIGIN.x + (tile % TILES_X) * FRAME_UM, y: ORIGIN.y + Math.floor(tile / TILES_X) * FRAME_UM });
const UM_PER_PX = FRAME_UM / 512;
// Cut points of the demo CSV: one diagonal row of eight per tile, at pixel (180 + 20 r, 200 + 14 r).
const cutPoints = Array.from({ length: 12 * 8 }, (_, k) => {
  const c = tileCentre(Math.floor(k / 8)); const r = k % 8;
  return { x: c.x + (180 + r * 20 - 256) * UM_PER_PX, y: c.y + (200 + r * 14 - 256) * UM_PER_PX };
});
function tissue(width, height, index, post = false) {
  const data = Buffer.alloc(width * height * 3);
  const blobs = Array.from({ length: 22 }, () => ({
    x: random() * width, y: random() * height,
    r: (0.025 + random() * 0.075) * width, a: 0.2 + random() * 0.5
  }));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = (x - width / 2) / (width * 0.43);
      const ny = (y - height / 2) / (height * 0.40);
      const edge = nx * nx + ny * ny + 0.11 * Math.sin(x / 80) + 0.08 * Math.cos(y / 53);
      let density = edge < 1 ? 0.42 : 0;
      if (density) {
        for (const b of blobs) {
          const d = ((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r);
          if (d < 4) density += b.a * Math.exp(-d * 1.5);
        }
        density += 0.08 * Math.sin(x * 0.12 + Math.sin(y * 0.07)) * Math.cos(y * 0.11);
      }
      const noise = (random() - 0.5) * 13;
      const cut = post && (x - 256) ** 2 + (y - 256) ** 2 < 12 ** 2;
      const p = (y * width + x) * 3;
      data[p] = clamp(245 - density * 70 + noise + index % 4);
      data[p + 1] = clamp(239 - density * 120 + noise);
      data[p + 2] = clamp(237 - density * 74 + noise);
      if (cut) { data[p] = 250; data[p + 1] = 247; data[p + 2] = 244; }
    }
  }
  return data;
}
// Whole-slide overview (portrait, same aspect as the slide): one section over the frames, laser cuts in the post image.
const OV = { w: 800, h: Math.round((800 * SLIDE.h) / SLIDE.w) };
// The picture was taken slightly off the stage frame, so it needs Offset X = +650 and Offset Y = -420 to line up
// with the cut points (Scale 1.00); the screenshots type these values in the Overview tab.
const IMAGE_SHIFT_UM = { x: -650, y: 420 };
function slide(post) {
  const data = Buffer.alloc(OV.w * OV.h * 3);
  const px = (um, axis) => ((um + IMAGE_SHIFT_UM[axis] - SLIDE[axis]) / SLIDE[axis === 'x' ? 'w' : 'h']) * OV[axis === 'x' ? 'w' : 'h'];
  const cx = px(ORIGIN.x + ((TILES_X - 1) * FRAME_UM) / 2, 'x'); const cy = px(ORIGIN.y + ((TILES_Y - 1) * FRAME_UM) / 2, 'y');
  const ax = (OV.w * 0.31); const ay = (OV.h * 0.098);
  const blobs = Array.from({ length: 60 }, () => ({
    x: cx + (random() - 0.5) * 2 * ax, y: cy + (random() - 0.5) * 2 * ay,
    r: (0.02 + random() * 0.05) * OV.w, a: 0.2 + random() * 0.5
  }));
  const holes = cutPoints.map((c) => ({ x: px(c.x, 'x'), y: px(c.y, 'y') }));
  for (let y = 0; y < OV.h; y++) {
    for (let x = 0; x < OV.w; x++) {
      const nx = (x - cx) / ax; const ny = (y - cy) / ay;
      const edge = nx * nx + ny * ny + 0.09 * Math.sin(x / 31) + 0.07 * Math.cos(y / 23);
      let density = edge < 1 ? 0.42 : 0;
      if (density) {
        for (const b of blobs) {
          const d = ((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r);
          if (d < 4) density += b.a * Math.exp(-d * 1.5);
        }
      }
      const noise = (random() - 0.5) * 9;
      const cut = post && density > 0 && holes.some((h) => (x - h.x) ** 2 + (y - h.y) ** 2 < 2.6 ** 2);
      const p = (y * OV.w + x) * 3;
      data[p] = clamp(245 - density * 70 + noise);
      data[p + 1] = clamp(239 - density * 120 + noise);
      data[p + 2] = clamp(237 - density * 74 + noise);
      if (cut) { data[p] = 250; data[p + 1] = 247; data[p + 2] = 244; }
    }
  }
  return data;
}

const size = 512 * 512 * 3;
const names = Array.from({ length: 24 }, (_, i) => `Liver_${String(Math.floor(i / 2) + 1).padStart(2, '0')}_${i % 2 ? 'cut_wil' : 'pre_wil'}`);
const block = (i) => `MemBlock_${String(i + 1).padStart(2, '0')}`;
const xml = names.map((name, i) => {
  const tile = Math.floor(i / 2);
  return `<Element Name="${name}"><Memory Size="${size}" MemoryBlockID="${block(i)}"/><Dimensions><DimensionDescription DimID="X" NumberOfElements="512" Resolution="8" Length="${FRAME_UM / 1e6}" Unit="m"/><DimensionDescription DimID="Y" NumberOfElements="512" Resolution="8" Length="${FRAME_UM / 1e6}" Unit="m"/><DimensionDescription DimID="C" NumberOfElements="3" Resolution="8"/></Dimensions><StageposX>${tileCentre(tile).x * 10}</StageposX><StageposY>${tileCentre(tile).y * 10}</StageposY></Element>`;
}).join('\n');
const fd = fs.openSync(file('demo.lif'), 'w');
fs.writeSync(fd, Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><LMSDataContainerHeader>\n${xml}\n</LMSDataContainerHeader>`));
for (let i = 0; i < names.length; i++) {
  const length = Buffer.alloc(8);
  length.writeBigUInt64LE(BigInt(size));
  fs.writeSync(fd, Buffer.from(block(i)));
  fs.writeSync(fd, length);
  fs.writeSync(fd, tissue(512, 512, Math.floor(i / 2), i % 2 === 1));
}
fs.closeSync(fd);

// PNG chunks use the standard CRC-32, so no image library is needed at runtime.
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const tag = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])));
  return Buffer.concat([length, tag, data, crc]);
}
function png(width, height, rgb) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 2;
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) rgb.copy(rows, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
const overviewSeed = seed;
write('overview-pre.png', png(OV.w, OV.h, slide(false)));
seed = overviewSeed;
write('overview-post.png', png(OV.w, OV.h, slide(true)));

// Plate layout of the demo (same as in the session below): which cryosection owns each column.
const layout = [
  [0, 0, 0, 1, 1, 1, 1, 1, 2, 2, null, null],
  Array.from({ length: 12 }, (_, col) => (col < 6 ? 0 : 1))
];
const tileOf = (plate, col) => (plate * 10 + col) % 12;
// One microscope CSV per cryosection: Liver_A -> demo-coordinates.csv, then demo-coordinates-B.csv and -C.csv.
const csvName = (cryo) => (cryo === 0 ? 'demo-coordinates.csv' : `demo-coordinates-${'ABC'[cryo]}.csv`);
for (let cryo = 0; cryo < 3; cryo++) {
  const rows = ['Type,A (Area),B (Area),C (Area),D (Area),E (Area),F (Area),G (Area),H (Area),Image Name(s),X/Y Coordinates'];
  for (let plate = 0; plate < 2; plate++) for (let col = 0; col < 12; col++) {
    if (layout[plate][col] !== cryo) continue;
    const tile = tileOf(plate, col);
    for (let row = 0; row < 8; row++) {
      const areas = Array.from({ length: 8 }, (_, i) => i === row ? String(1000 + tile * 100) : '');
      rows.push(['Ellipse', ...areas, `"${names[tile * 2]}, ${names[tile * 2 + 1]}"`, `${180 + row * 20}/${200 + row * 14}`].join(','));
    }
  }
  write(csvName(cryo), `${rows.join('\n')}\n`);
}
const collection = ['Plate,Well,Area,Collection'];
for (let plate = 0; plate < 2; plate++) for (let col = 0; col < 12; col++) for (let row = 0; row < 8; row++) {
  collection.push(`PL00${plate + 1},${'ABCDEFGH'[row]}${col + 1},${1000 + col * 100},c${2 + (row + col) % 4}y${1 + row % 3}`);
}
write('demo-collection.csv', `${collection.join('\n')}\n`);
const segment = (cryoIndex) => ({ cryoIndex, positiveStart: 1, positiveManual: false, negativeStart: 1, negativeManual: false });
const layer = (name) => ({ filePath: file(name), offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, visible: true });
const session = {
  app: 'LMDmapper', version: '1.5.0',
  project: {
    name: 'Liver demo', description: 'Synthetic demonstration dataset', type: 'Flexible multi-cryosection',
    cryosectionCount: 3, plateCount: 2,
    cryosections: ['Liver_A', 'Liver_B', 'Liver_C'].map((name, i) => ({ name, color: ['#4e79a7', '#f28e2b', '#59a14f'][i], stagePosition: i + 1 })),
    plateBatchIds: ['PL001', 'PL002'],
    plateAssignments: [
      { split: false, custom: true, columnCryo: layout[0], segments: [segment(0), segment(1), segment(2), segment(null)] },
      { split: true, segments: [segment(0), segment(1)] }
    ]
  },
  cryosectionData: Array.from({ length: 3 }, (_, cryo) => ({
    lifFiles: [file('demo.lif')], csvFiles: [file(csvName(cryo))], csvSourceGroupId: `demo-${cryo}`,
    csvPlates: Array.from({ length: 2 }, (_, plate) => Array.from({ length: 8 }, (_, row) => Array.from({ length: 12 }, (_, col) => {
      if (layout[plate][col] !== cryo) return {};
      const tile = tileOf(plate, col);
      const order = layout.flatMap((cols, pl) => cols.map((owner, c) => (owner === cryo ? [pl, c] : null)).filter(Boolean)).findIndex(([pl, c]) => pl === plate && c === col);
      return { size: 1000 + tile * 100, images: `${names[tile * 2]}, ${names[tile * 2 + 1]}`, preImage: names[tile * 2], cutImage: names[tile * 2 + 1], pixelX: 180 + row * 20, pixelY: 200 + row * 14, sourceOrder: order * 8 + row, present: true };
    })))
  })),
  collectionPlates: Array.from({ length: 2 }, () => Array.from({ length: 8 }, (_, row) => Array.from({ length: 12 }, (_, col) => ({ left: 2 + (row + col) % 4, right: 2 + row % 3, rightTouched: false })))),
  collectionColumnAreas: Array.from({ length: 2 }, () => Array.from({ length: 12 }, (_, col) => String(1000 + col * 100))),
  collectionMetadata: { encodingMode: 'corrected' },
  overview: Array.from({ length: 3 }, () => ({ pre: layer('overview-pre.png'), post: layer('overview-post.png') })),
  sessions: [{ id: 'S001', users: ['Demo User'], startTime: '2026-01-15T10:00:00.000Z', endTime: '2026-01-15T11:00:00.000Z', status: 'closed' }]
};
write('demo.lmd', `${JSON.stringify(session, null, 2)}\n`);
// Same project and plates, but nothing imported yet: used by the screenshots that perform the imports themselves.
const { cryosectionData, collectionPlates, collectionColumnAreas, overview, ...setup } = session;
write('demo-setup.lmd', `${JSON.stringify(setup, null, 2)}\n`);
for (const name of ['demo.lif', 'demo-collection.csv', 'demo-coordinates.csv', 'demo-coordinates-B.csv', 'demo-coordinates-C.csv', 'overview-pre.png', 'overview-post.png', 'demo.lmd', 'demo-setup.lmd']) console.log(file(name));
