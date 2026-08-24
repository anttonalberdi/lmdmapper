const fs = require('fs');
const path = require('path');

// Writes a synthetic Leica `.lif` file that the LMDmapper parser can read.
// With no arguments it produces the single-element `toy.lif` fixture used for
// manual testing. The size options are used by scripts/benchmark.js to build
// larger files for performance measurements.
//
// Usage:
//   node scripts/generate-toy-lif.js
//   node scripts/generate-toy-lif.js --elements 96 --width 1024 --height 1024 --out big.lif

const DEFAULT_MICRONS_PER_PIXEL = 0.326137;
const CHANNELS = 3;

function parseArgs(argv) {
  const options = {
    elements: 1,
    width: 64,
    height: 64,
    micronsPerPixel: DEFAULT_MICRONS_PER_PIXEL,
    out: path.join(process.cwd(), 'toy.lif'),
    quiet: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (value === undefined) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      return value;
    };
    switch (arg) {
      case '--elements':
        options.elements = Math.max(1, Number(next()));
        break;
      case '--width':
        options.width = Math.max(1, Number(next()));
        break;
      case '--height':
        options.height = Math.max(1, Number(next()));
        break;
      case '--microns-per-pixel':
        options.micronsPerPixel = Number(next());
        break;
      case '--out':
        options.out = path.resolve(process.cwd(), next());
        break;
      case '--quiet':
        options.quiet = true;
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!Number.isFinite(options.elements) || !Number.isFinite(options.width) || !Number.isFinite(options.height)) {
    throw new Error('Element count and dimensions must be numbers.');
  }

  return options;
}

// Memory block identifiers are zero-padded to a fixed width so that no
// identifier is a prefix of another (MemBlock_1 vs MemBlock_10). A single
// element keeps the unpadded `MemBlock_1` used by the original fixture.
function memBlockId(index, total) {
  const pad = String(total).length;
  return `MemBlock_${String(index + 1).padStart(pad, '0')}`;
}

function elementXml(index, options) {
  const { width, height, micronsPerPixel, elements } = options;
  const size = width * height * CHANNELS;
  const name = elements === 1 ? 'Toy RGB Element' : `Toy RGB Element ${index + 1}`;
  // Spread elements over a stage grid so the coordinate map has a realistic layout.
  const columns = Math.ceil(Math.sqrt(elements));
  const stageX = elements === 1 ? 100 : 100 + (index % columns) * width * micronsPerPixel;
  const stageY = elements === 1 ? 50 : 50 + Math.floor(index / columns) * height * micronsPerPixel;

  return `  <Element Name="${name}">
    <Memory Size="${size}" MemoryBlockID="${memBlockId(index, elements)}" />
    <Dimensions>
      <DimensionDescription DimID="X" NumberOfElements="${width}" Resolution="8" Length="${(
        width * micronsPerPixel * 1e-6
      ).toExponential(6)}" Unit="m" />
      <DimensionDescription DimID="Y" NumberOfElements="${height}" Resolution="8" Length="${(
        height * micronsPerPixel * 1e-6
      ).toExponential(6)}" Unit="m" />
      <DimensionDescription DimID="C" NumberOfElements="${CHANNELS}" Resolution="8" />
    </Dimensions>
    <Channels>
      <ChannelDescription Resolution="8" />
      <ChannelDescription Resolution="8" />
      <ChannelDescription Resolution="8" />
    </Channels>
    <StageposX>${stageX.toFixed(1)}</StageposX>
    <StageposY>${stageY.toFixed(1)}</StageposY>
    <ExperimentInfo DateAndTime="2026-02-06T12:00:00" />
    <LaserLineSetting Wavelength="488" Power="25" />
  </Element>`;
}

function buildHeader(options) {
  const elements = [];
  for (let index = 0; index < options.elements; index += 1) {
    elements.push(elementXml(index, options));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<LMSDataContainerHeader>
${elements.join('\n')}
</LMSDataContainerHeader>`;
}

function buildRow(y, options) {
  const { width, height } = options;
  const row = Buffer.allocUnsafe(width * CHANNELS);
  const green = height === 1 ? 0 : Math.round((y / (height - 1)) * 255);
  for (let x = 0; x < width; x += 1) {
    const index = x * CHANNELS;
    row[index] = width === 1 ? 0 : Math.round((x / (width - 1)) * 255);
    row[index + 1] = green;
    row[index + 2] = 180;
  }
  return row;
}

function write(stream, chunk) {
  if (stream.write(chunk)) {
    return Promise.resolve();
  }
  return new Promise((resolve) => stream.once('drain', resolve));
}

async function generate(options) {
  const { width, height, elements, out } = options;
  const size = width * height * CHANNELS;
  const header = Buffer.from(buildHeader(options), 'utf8');

  fs.mkdirSync(path.dirname(out), { recursive: true });
  const stream = fs.createWriteStream(out);
  await write(stream, header);

  for (let index = 0; index < elements; index += 1) {
    const sizeBuf = Buffer.alloc(8);
    sizeBuf.writeBigUInt64LE(BigInt(size), 0);
    await write(stream, Buffer.from(memBlockId(index, elements), 'ascii'));
    await write(stream, sizeBuf);
    // Rows are rebuilt per element rather than cached so that generating a
    // large image does not hold the whole image in memory.
    for (let y = 0; y < height; y += 1) {
      await write(stream, buildRow(y, options));
    }
  }

  await new Promise((resolve, reject) => {
    stream.once('error', reject);
    stream.end(resolve);
  });

  const bytes = fs.statSync(out).size;
  if (!options.quiet) {
    console.log(
      `Wrote ${out} (${bytes} bytes, ${elements} element${elements === 1 ? '' : 's'}, ${width}x${height})`
    );
  }
  return { path: out, bytes, headerBytes: header.length };
}

if (require.main === module) {
  generate(parseArgs(process.argv.slice(2))).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { generate, parseArgs };
