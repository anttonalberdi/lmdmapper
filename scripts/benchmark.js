const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { performance } = require('perf_hooks');
const { generate } = require('./generate-toy-lif.js');

// Measures LMDmapper file-handling performance on synthetic sessions.
//
// It exercises the same main-process functions the application calls over IPC
// (`parseLifFile`, `loadLifThumbnail`, `loadLifImage`) plus the session-file
// save/load path, on generated `.lif` files and `.lmd` payloads of increasing
// size. Renderer-side interaction (canvas drawing, CSV import, coordinate
// recalculation) is not covered here; see the note printed with the results.
//
// Usage:
//   npm run benchmark
//   npm run benchmark -- --quick
//   npm run benchmark -- --out benchmark.md --keep

const ROOT = path.join(__dirname, '..');
const LIF_MODULE = path.join(ROOT, 'dist-electron', 'main', 'lif.js');
const THUMBNAIL_SIZE = 512;
const REPEATS = 3;

const LIF_CASES = [
  { label: 'Single cryosection', elements: 24, width: 1024, height: 1024 },
  { label: 'Two plates, one cryosection', elements: 96, width: 1024, height: 1024 },
  { label: 'Large field of view', elements: 24, width: 2048, height: 2048 },
  { label: 'Element-dense header', elements: 500, width: 256, height: 256 },
  { label: 'Full-slide overview', elements: 2, width: 12000, height: 9000 }
];

const SESSION_CASES = [96, 384, 960];
const WORKSPACE_SESSIONS = 6;
const WORKSPACE_POINTS = 384;

function parseArgs(argv) {
  const options = { quick: false, keep: false, out: null, dataDir: null, worker: null };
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
      case '--quick':
        options.quick = true;
        break;
      case '--keep':
        options.keep = true;
        break;
      case '--out':
        options.out = path.resolve(process.cwd(), next());
        break;
      case '--data-dir':
        options.dataDir = path.resolve(process.cwd(), next());
        break;
      case '--worker':
        options.worker = JSON.parse(next());
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }
  return options;
}

function ensureBuild() {
  const sources = [
    ...fs.readdirSync(path.join(ROOT, 'src', 'main')).map((f) => path.join(ROOT, 'src', 'main', f)),
    ...fs.readdirSync(path.join(ROOT, 'src', 'shared')).map((f) => path.join(ROOT, 'src', 'shared', f))
  ].filter((file) => file.endsWith('.ts'));

  const newestSource = Math.max(...sources.map((file) => fs.statSync(file).mtimeMs));
  const built = fs.existsSync(LIF_MODULE) ? fs.statSync(LIF_MODULE).mtimeMs : 0;

  if (built < newestSource) {
    console.error('Compiling main process (npm run build:main)...');
    execFileSync('npm', ['run', 'build:main'], { cwd: ROOT, stdio: 'inherit' });
  }
}

// Each parse populates a module-level cache keyed by file path. Re-requiring the
// module gives a cold cache, matching a freshly started application.
function loadLifModule() {
  delete require.cache[require.resolve(LIF_MODULE)];
  return require(LIF_MODULE);
}

async function timed(fn) {
  // Run under --expose-gc so the baseline is taken after collection and the
  // reported increase is not dominated by garbage from an earlier step.
  if (typeof global.gc === 'function') {
    global.gc();
  }
  const baseRss = process.memoryUsage.rss();
  let peakRss = baseRss;
  const sampler = setInterval(() => {
    const rss = process.memoryUsage.rss();
    if (rss > peakRss) {
      peakRss = rss;
    }
  }, 5);
  sampler.unref();
  const start = performance.now();
  const result = await fn();
  const elapsed = performance.now() - start;
  clearInterval(sampler);
  return { elapsed, baseRss, peakRss, rssDelta: peakRss - baseRss, result };
}

async function median(fn, repeats = REPEATS) {
  const runs = [];
  let peakRss = 0;
  let rssDelta = 0;
  let last;
  for (let i = 0; i < repeats; i += 1) {
    const run = await timed(fn);
    runs.push(run.elapsed);
    peakRss = Math.max(peakRss, run.peakRss);
    rssDelta = Math.max(rssDelta, run.rssDelta);
    last = run.result;
  }
  runs.sort((a, b) => a - b);
  return { ms: runs[Math.floor(runs.length / 2)], peakRss, rssDelta, result: last };
}

const mb = (bytes) => bytes / (1024 * 1024);
const fmt = (value, digits = 1) => value.toFixed(digits);

function scaleCase(testCase, quick) {
  if (!quick) {
    return testCase;
  }
  return {
    ...testCase,
    elements: Math.max(1, Math.round(testCase.elements / 4)),
    width: Math.max(64, Math.round(testCase.width / 2)),
    height: Math.max(64, Math.round(testCase.height / 2))
  };
}

async function runLifCase(testCase, dataDir, keep) {
  const file = path.join(dataDir, `${testCase.label.replace(/\W+/g, '-').toLowerCase()}.lif`);
  const generated = await generate({
    elements: testCase.elements,
    width: testCase.width,
    height: testCase.height,
    micronsPerPixel: 0.326137,
    out: file,
    quiet: true
  });

  // Cold: a fresh module cache, as after opening the application.
  const cold = loadLifModule();
  const coldParse = await timed(() => cold.parseLifFile(file));
  const elements = coldParse.result.elements;
  const lastId = elements[elements.length - 1].id;
  const firstId = elements[0].id;

  // Worst case for offset resolution: the last memory block in the file, with
  // no cached offsets yet.
  const coldThumb = await timed(() => cold.loadLifThumbnail(file, lastId, THUMBNAIL_SIZE));
  if ('error' in coldThumb.result) {
    throw new Error(`${testCase.label}: ${coldThumb.result.error}`);
  }

  const warm = loadLifModule();
  const warmParse = await median(() => warm.parseLifFile(file));
  // Discarded warm-up so the measured runs exclude the one-time offset index
  // build and report the steady-state cost of displaying a further image.
  await warm.loadLifThumbnail(file, firstId, THUMBNAIL_SIZE);
  const warmThumb = await median(() => warm.loadLifThumbnail(file, firstId, THUMBNAIL_SIZE));
  await warm.loadLifImage(file, firstId);
  const fullImage = await median(() => warm.loadLifImage(file, firstId));
  if ('error' in fullImage.result) {
    throw new Error(`${testCase.label}: ${fullImage.result.error}`);
  }

  if (!keep) {
    await fsp.rm(file, { force: true });
  }

  return {
    label: testCase.label,
    elements: elements.length,
    dimensions: `${testCase.width}x${testCase.height}`,
    fileMB: mb(generated.bytes),
    headerKB: generated.headerBytes / 1024,
    parseMs: warmParse.ms,
    coldParseMs: coldParse.elapsed,
    coldThumbMs: coldThumb.elapsed,
    warmThumbMs: warmThumb.ms,
    fullImageMs: fullImage.ms,
    fullImageMB: mb(fullImage.result.data.byteLength),
    baseRssMB: mb(coldThumb.baseRss),
    coldThumbRssMB: mb(coldThumb.rssDelta),
    warmThumbRssMB: mb(warmThumb.rssDelta),
    imageRssMB: mb(fullImage.rssDelta)
  };
}

// Approximates a saved `.lmd` payload: one metadata row and one cached
// coordinate per cut point, plus session setup and history.
function buildSession(points) {
  const rows = [];
  const coordinates = {};
  for (let i = 0; i < points; i += 1) {
    const plate = Math.floor(i / 96) + 1;
    const well = `${String.fromCharCode(65 + (i % 8))}${(Math.floor(i / 8) % 12) + 1}`;
    const key = `P${plate}-${well}`;
    rows.push({
      plate,
      well,
      cryosection: `CS${(i % 4) + 1}`,
      sampleType: 'P',
      microsample: `MSM${String(i + 1).padStart(4, '0')}`,
      collectionLabel: `L${i + 1}`,
      imageLabels: [`pre_wil_${i + 1}`, `cut_wil_${i + 1}`],
      pixelX: 1200 + (i % 500),
      pixelY: 800 + (i % 400),
      stageX: 10234.5 + i * 12.75,
      stageY: 20345.5 + i * 9.5,
      size: 15000 + (i % 3000),
      status: i % 17 === 0 ? 'warning' : 'ok',
      notes: i % 17 === 0 ? 'Manually assigned orphan image' : '',
      contourDistances: [fmt(i * 0.37, 2), fmt(i * 0.91, 2)]
    });
    coordinates[key] = { x: 10234.5 + i * 12.75, y: 20345.5 + i * 9.5, source: 'calculated' };
  }

  return {
    version: '1.4.6',
    project: {
      sessionName: 'Benchmark session',
      users: ['benchmark'],
      cryosections: ['CS1', 'CS2', 'CS3', 'CS4'],
      plates: 2,
      micronsPerPixel: 0.326137
    },
    sources: [{ type: 'lif', path: 'benchmark.lif' }, { type: 'csv', path: 'benchmark.csv' }],
    metadataRows: rows,
    coordinateCache: coordinates,
    manualEdits: rows.filter((row) => row.status === 'warning').map((row) => ({ plate: row.plate, well: row.well })),
    overview: { scale: 1.0, offsetX: 0, offsetY: 0, contours: [] },
    history: rows.slice(0, 50).map((row, index) => ({ at: `2026-08-24T10:${String(index % 60).padStart(2, '0')}:00Z`, action: 'edit', target: row.microsample }))
  };
}

async function runSessionCase(payload, label, points, dataDir, extension, keep) {
  const file = path.join(dataDir, `benchmark-${label.replace(/\W+/g, '-').toLowerCase()}.${extension}`);
  const save = await median(async () => {
    const data = JSON.stringify(payload, null, 2);
    await fsp.writeFile(file, data, 'utf8');
  });
  const load = await median(async () => {
    const raw = await fsp.readFile(file, 'utf8');
    return JSON.parse(raw);
  });
  const bytes = (await fsp.stat(file)).size;
  if (!keep) {
    await fsp.rm(file, { force: true });
  }
  return { label, points, fileMB: mb(bytes), saveMs: save.ms, loadMs: load.ms };
}

// Each `.lif` case runs in its own Node process so that resident memory is
// measured from a clean baseline instead of accumulating across cases.
function runLifCaseInChild(testCase, dataDir, keep) {
  const payload = JSON.stringify({ testCase, dataDir, keep });
  const stdout = execFileSync(process.execPath, ['--expose-gc', __filename, '--worker', payload], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 1024 * 1024
  });
  const line = stdout.split('\n').find((entry) => entry.startsWith('RESULT:'));
  if (!line) {
    throw new Error(`No result from benchmark worker for ${testCase.label}`);
  }
  return JSON.parse(line.slice('RESULT:'.length));
}

function environmentBlock() {
  const pkg = require(path.join(ROOT, 'package.json'));
  const cpu = os.cpus()[0];
  return [
    `- LMDmapper ${pkg.version}, Electron ${pkg.devDependencies.electron.replace('^', '')}, Node.js ${process.versions.node}`,
    `- ${os.type()} ${os.release()} (${process.arch}), ${cpu ? cpu.model : 'unknown CPU'}, ${os.cpus().length} cores, ${Math.round(mb(os.totalmem()) / 1024)} GB RAM`,
    `- Measured ${new Date().toISOString().slice(0, 10)}`
  ].join('\n');
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.worker) {
    const { testCase, dataDir, keep } = options.worker;
    const result = await runLifCase(testCase, dataDir, keep);
    console.log(`RESULT:${JSON.stringify(result)}`);
    return;
  }

  ensureBuild();

  const dataDir = options.dataDir || path.join(os.tmpdir(), 'lmdmapper-benchmark');
  await fsp.mkdir(dataDir, { recursive: true });

  const lifResults = [];
  for (const testCase of LIF_CASES) {
    const scaled = scaleCase(testCase, options.quick);
    console.error(`Running: ${scaled.label} (${scaled.elements} x ${scaled.width}x${scaled.height})`);
    lifResults.push(runLifCaseInChild(scaled, dataDir, options.keep));
  }

  const sessionResults = [];
  for (const points of SESSION_CASES) {
    console.error(`Running: session file with ${points} cut points`);
    sessionResults.push(
      await runSessionCase(buildSession(points), `${points} cut points`, points, dataDir, 'lmd', options.keep)
    );
  }

  console.error(`Running: workspace with ${WORKSPACE_SESSIONS} sessions`);
  const workspace = {
    version: '1.4.6',
    sessions: Array.from({ length: WORKSPACE_SESSIONS }, (_, i) => ({
      color: `#${(i * 40 + 100).toString(16).padStart(2, '0')}88cc`,
      order: i,
      visible: true,
      session: buildSession(WORKSPACE_POINTS)
    }))
  };
  sessionResults.push(
    await runSessionCase(
      workspace,
      `${WORKSPACE_SESSIONS} sessions (.mlmd)`,
      WORKSPACE_SESSIONS * WORKSPACE_POINTS,
      dataDir,
      'mlmd',
      options.keep
    )
  );

  if (!options.keep) {
    await fsp.rm(dataDir, { recursive: true, force: true });
  }

  const lines = [];
  lines.push('# LMDmapper performance benchmark', '');
  lines.push(environmentBlock(), '');
  lines.push('## `.lif` handling', '');
  lines.push(
    '| Case | Elements | Element size (px) | File (MB) | Header (KB) | List elements (ms) | First thumbnail, cold (ms) | First thumbnail added RSS (MB) | Further thumbnail (ms) | Further thumbnail added RSS (MB) | Full image (ms) | Full image (MB) | Full image added RSS (MB) |'
  );
  lines.push('| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const row of lifResults) {
    lines.push(
      `| ${row.label} | ${row.elements} | ${row.dimensions} | ${fmt(row.fileMB)} | ${fmt(row.headerKB)} | ${fmt(
        row.parseMs
      )} | ${fmt(
        row.coldThumbMs
      )} | ${fmt(row.coldThumbRssMB)} | ${fmt(row.warmThumbMs)} | ${fmt(row.warmThumbRssMB, 2)} | ${fmt(
        row.fullImageMs
      )} | ${fmt(row.fullImageMB, 2)} | ${fmt(row.imageRssMB)} |`
    );
  }
  lines.push('');
  lines.push('## Session files', '');
  lines.push('| Case | Cut points | File (MB) | Save (ms) | Load (ms) |');
  lines.push('| --- | ---: | ---: | ---: | ---: |');
  for (const row of sessionResults) {
    lines.push(`| ${row.label} | ${row.points} | ${fmt(row.fileMB, 2)} | ${fmt(row.saveMs)} | ${fmt(row.loadMs)} |`);
  }
  lines.push('');
  lines.push('Notes');
  lines.push('');
  lines.push(
    `- Times are medians of ${REPEATS} runs with a warm operating-system file cache, except the cold-cache columns, which are single first runs on a freshly loaded module and vary more between repetitions.`
  );
  lines.push(
    '- "List elements" parses the XML header only; image data is never read at this stage.'
  );
  lines.push(
    '- "First thumbnail, cold" is the worst case: the *last* element in the file, with no cached memory-block offsets. For a file with more than one element it includes a one-time scan of the binary section that indexes every memory-block offset, which is what dominates both its time and its transient memory. "Further thumbnail" is the steady-state cost once that index exists.'
  );
  lines.push(
    `- Thumbnails are ${THUMBNAIL_SIZE} px on the long edge, generated by strided row reads, so their memory depends on the thumbnail size and one source row, not on the size of the source image.`
  );
  lines.push(
    `- Each \`.lif\` case runs in its own Node process (baseline resident set ${fmt(
      Math.max(...lifResults.map((row) => row.baseRssMB))
    )} MB or less). "Added RSS" is the peak increase in resident memory during that operation, including the pixel buffer handed back to the caller.`
  );
  lines.push(
    '- Renderer-side work (canvas drawing of cut points, CSV import, coordinate recalculation) is not measured here.'
  );
  lines.push('');

  const report = lines.join('\n');
  if (options.out) {
    await fsp.writeFile(options.out, report, 'utf8');
    console.error(`Wrote ${options.out}`);
  }
  console.log(report);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
