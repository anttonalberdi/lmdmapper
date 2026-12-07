// Screenshot capture harness: drives the real LMDmapper (production build) with Playwright's Electron
// support and writes docs/public/screens/<id>.webp. Normally started by capture.sh, which sets:
//   LMD_HOME      fake home directory (HOME for Electron; also holds the demo dataset)
//   LMD_DEMO      directory with demo.lmd, demo.lif, CSVs, overview PNGs (inside LMD_HOME)
//   LMD_WORK      scratch dir for PNG masters and Electron user-data dirs
// Usage: node capture.mjs [--only id,id] [--list]
import { readFile, mkdir, rm, mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron } from 'playwright';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const dest = process.env.LMD_DEST ?? path.join(root, 'docs/public/screens');
const manifestArg = process.argv.indexOf('--manifest');
const manifestFile = manifestArg >= 0 ? path.resolve(process.argv[manifestArg + 1]) : path.join(here, 'shots.json');
const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
const { width, height } = manifest.viewport;
const SCALE = 2;
const TIMEOUT = 15000;

const argv = process.argv.slice(2);
const onlyArg = argv.indexOf('--only');
const only = onlyArg >= 0 ? (argv[onlyArg + 1] ?? '').split(',').filter(Boolean) : null;
const withSteps = manifest.shots.filter((s) => s.steps?.length);

if (argv.includes('--list')) {
  for (const s of manifest.shots) console.log(`${s.id}\t${s.steps?.length ? 'ready' : 'no steps yet'}`);
  process.exit(0);
}
if (only) {
  const unknown = only.filter((id) => !manifest.shots.some((s) => s.id === id));
  if (unknown.length) { console.error(`Unknown shot id(s): ${unknown.join(', ')}`); process.exit(2); }
}
const todo = only ? manifest.shots.filter((s) => only.includes(s.id)) : withSteps;
const skipped = only ? todo.filter((s) => !s.steps?.length) : [];
if (skipped.length) { console.error(`Shots without steps: ${skipped.map((s) => s.id).join(', ')}`); process.exit(2); }

const home = process.env.LMD_HOME;
const demo = process.env.LMD_DEMO;
if (!home || !demo) { console.error('LMD_HOME and LMD_DEMO must be set (use capture.sh).'); process.exit(2); }
const work = process.env.LMD_WORK ?? await mkdtemp(path.join(os.tmpdir(), 'lmd-shots-'));
await mkdir(dest, { recursive: true });
await mkdir(work, { recursive: true });
const electronPath = createRequire(path.join(root, 'package.json'))('electron');

// Replace {demo} in step paths with the neutral demo directory.
const sub = (value) => String(value).replaceAll('{demo}', demo);

const rootOf = (page, step) => (step.within ? page.locator(step.within) : page);
function target(page, step) {
  const scope = rootOf(page, step);
  let loc;
  if (step.selector) loc = scope.locator(step.selector);
  else if (step.name) loc = scope.getByRole(step.role ?? 'button', { name: step.name, exact: step.exact ?? true });
  else if (step.label) loc = scope.getByLabel(step.label, { exact: true });
  else if (step.placeholder) loc = scope.getByPlaceholder(step.placeholder);
  else if (step.text) loc = scope.getByText(step.text, { exact: step.exact ?? true });
  else throw new Error(`step needs name, label, placeholder, text or selector: ${JSON.stringify(step)}`);
  return step.nth !== undefined ? loc.nth(step.nth) : loc.first();
}

async function canvasBox(page, step) {
  const loc = step.selector ? page.locator(step.selector).first()
    : page.locator(step.canvas === 'overview' ? '.overview-canvas, canvas' : 'canvas').nth(step.index ?? 0);
  await loc.waitFor({ state: 'visible', timeout: TIMEOUT });
  const box = await loc.boundingBox();
  if (!box) throw new Error(`canvas has no bounding box: ${JSON.stringify(step)}`);
  return box;
}

const verbs = {
  async click(ctx, s) { await target(ctx.page, s).click({ timeout: TIMEOUT }); },
  async dblclick(ctx, s) { await target(ctx.page, s).dblclick({ timeout: TIMEOUT }); },
  async fill(ctx, s) { await target(ctx.page, s).fill(sub(s.value), { timeout: TIMEOUT }); },
  async press(ctx, s) { await ctx.page.keyboard.press(s.key); },
  async tab(ctx, s) { await ctx.page.locator('.tab-button', { hasText: new RegExp(`^${s.name}$`) }).click({ timeout: TIMEOUT }); },
  async wait(ctx, s) {
    if (s.ms) { await ctx.page.waitForTimeout(s.ms); return; }
    const loc = s.selector ? ctx.page.locator(s.selector).first() : ctx.page.getByText(s.text, { exact: s.exact ?? false }).first();
    await loc.waitFor({ state: s.gone ? 'hidden' : 'visible', timeout: s.timeout ?? TIMEOUT });
  },
  async ipc(ctx, s) {
    await ctx.app.evaluate(({ BrowserWindow }, { channel, args }) => {
      BrowserWindow.getAllWindows()[0].webContents.send(channel, ...args);
    }, { channel: s.channel, args: (s.args ?? []).map((a) => (typeof a === 'string' ? sub(a) : a)) });
  },
  async stubOpen(ctx, s) {
    const filePaths = s.paths.map(sub);
    await ctx.app.evaluate(({ dialog }, filePaths) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths }); }, filePaths);
  },
  async stubSave(ctx, s) {
    const filePath = sub(s.path);
    await ctx.app.evaluate(({ dialog }, filePath) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath }); }, filePath);
  },
  async drag(ctx, s) {
    const box = await canvasBox(ctx.page, s);
    const pt = ([fx, fy]) => ({ x: box.x + box.width * fx, y: box.y + box.height * fy });
    const a = pt(s.from); const b = pt(s.to);
    await ctx.page.mouse.move(a.x, a.y);
    await ctx.page.mouse.down();
    await ctx.page.mouse.move(b.x, b.y, { steps: s.steps ?? 12 });
    await ctx.page.mouse.up();
  },
  // Drag from one element to another (e.g. plate wells): {"selector":".plate-cell","from":0,"to":5}.
  async dragWells(ctx, s) {
    const cells = ctx.page.locator(s.selector);
    const centre = async (i) => {
      const b = await cells.nth(i).boundingBox();
      if (!b) throw new Error(`no element ${i} for ${s.selector}`);
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const a = await centre(s.from); const b = await centre(s.to);
    await ctx.page.mouse.move(a.x, a.y);
    await ctx.page.mouse.down();
    await ctx.page.mouse.move(b.x, b.y, { steps: 10 });
    await ctx.page.mouse.up();
  },
  // Scroll wheel over a canvas point (zoom): {"canvas":"overview","at":[fx,fy],"dy":-300,"times":3}.
  async wheel(ctx, s) {
    const box = await canvasBox(ctx.page, s);
    await ctx.page.mouse.move(box.x + box.width * s.at[0], box.y + box.height * s.at[1]);
    for (let i = 0; i < (s.times ?? 1); i++) { await ctx.page.mouse.wheel(0, s.dy ?? -120); await ctx.page.waitForTimeout(80); }
  },
  async clickCanvas(ctx, s) {
    const box = await canvasBox(ctx.page, s);
    await ctx.page.mouse.click(box.x + box.width * s.at[0], box.y + box.height * s.at[1]);
  },
  // Custom plate mode: select a brush (cryosection name or "None"), then click 1-based columns.
  async paint(ctx, s) {
    const strip = ctx.page.locator('.project-column-painter').nth(s.plate ?? 0);
    await strip.getByRole('group', { name: 'Column brush' }).or(strip.locator('[aria-label="Column brush"]'))
      .getByRole('button', { name: s.brush ?? 'None', exact: true }).first().click({ timeout: TIMEOUT });
    for (const col of s.columns) {
      await strip.locator('.project-column-cell').nth(col - 1).click({ timeout: TIMEOUT });
    }
  },
  // Authoring aid: print the visible buttons, inputs and canvases (optionally within a selector).
  async dump(ctx, s) {
    const out = await ctx.page.evaluate((scope) => {
      const root = scope ? document.querySelector(scope) : document.body;
      if (!root) return 'no such scope';
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const rows = [];
      root.querySelectorAll('button,input,select,canvas,textarea,[role=button]').forEach((e) => {
        if (!vis(e)) return;
        const r = e.getBoundingClientRect();
        rows.push(`${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).trim().split(/\s+/).join('.') : ''} | ${(e.getAttribute('aria-label') || e.placeholder || e.value || e.textContent || '').trim().slice(0, 50)} | ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}${e.disabled ? ' DISABLED' : ''}`);
      });
      return rows.join('\n');
    }, s.selector ?? null);
    console.log(`--- dump ${s.selector ?? ''}\n${out}`);
  },
  async text(ctx, s) { console.log('--- text\n' + (await ctx.page.evaluate((sel) => (document.querySelector(sel || 'body')?.innerText ?? ''), s.selector ?? null)).slice(0, 3000)); },
  async snap(ctx, s) { await ctx.page.screenshot({ path: path.join(work, `${s.name ?? 'snap'}.png`) }); console.log(`snap ${path.join(work, `${s.name ?? 'snap'}.png`)}`); },
  // Scroll so the element's top edge sits at the top of its scroll container, minus `offset` CSS px.
  async align(ctx, s) {
    const el = await target(ctx.page, s).elementHandle({ timeout: TIMEOUT });
    await el.evaluate((node, offset) => {
      node.scrollIntoView({ block: 'start' });
      let p = node.parentElement;
      while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      if (p) p.scrollTop -= offset;
    }, s.offset ?? 0);
    await ctx.page.waitForTimeout(150);
  },
  async hover(ctx, s) { await target(ctx.page, s).hover({ timeout: TIMEOUT }); },
  async scrollTo(ctx, s) { await target(ctx.page, s).scrollIntoViewIfNeeded({ timeout: TIMEOUT }); },
};

async function checkNoInstance() {
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync('ps', ['-axo', 'pid=,comm='], { encoding: 'utf8' });
  // comm= is the executable path only, so other programs that merely mention the project do not match.
  const hits = out.split('\n').filter((l) => /\/LMDmapper\.app\/|\/lmdmapper\/node_modules\/electron\//i.test(l));
  if (hits.length) throw new Error(`Another LMDmapper/Electron instance of this project is running:\n${hits.join('\n')}\nQuit it and retry.`);
}

async function runShot(shot) {
  const profile = await mkdtemp(path.join(work, 'profile-'));
  const args = [root, `--user-data-dir=${profile}`];
  if (shot.launch === 'argv') args.push(path.join(demo, 'demo.lmd'));
  const env = { ...process.env, HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: path.join(home, '.config'), ELECTRON_DISABLE_SECURITY_WARNINGS: '1' };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  let app; let page; let step = null;
  try {
    app = await electron.launch({ executablePath: electronPath, args, cwd: root, env, timeout: 30000 });
    page = await app.firstWindow({ timeout: 30000 });
    await page.waitForLoadState('domcontentloaded');
    // Fixed viewport, true 2x pixels, window content only (never the desktop).
    await app.evaluate(({ BrowserWindow }, { w, h }) => {
      const win = BrowserWindow.getAllWindows()[0];
      win.setContentSize(w, h);
    }, { w: width, h: height });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: SCALE, mobile: false });
    await page.waitForSelector('.modal-card', { timeout: TIMEOUT }).catch(() => {
      throw new Error('Start session modal did not appear within 15 s');
    });
    const ctx = { app, page };
    const expand = (list) => list.flatMap((s) => {
      if (s.do !== 'macro') return [s];
      const body = manifest.macros?.[s.name];
      if (!body) throw new Error(`unknown macro "${s.name}"`);
      return expand(body);
    });
    for (const s of expand(shot.steps)) {
      step = s;
      const fn = verbs[s.do];
      if (!fn) throw new Error(`unknown verb "${s.do}"`);
      await fn(ctx, s);
    }
    step = null;
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300); // let CSS transitions settle
    const opts = {};
    if (shot.kind === 'detail') {
      if (!shot.crop) throw new Error('detail shot has no "crop" (CSS selector string or {x,y,width,height})');
      if (typeof shot.crop === 'string') {
        const loc = page.locator(shot.crop).first();
        await loc.waitFor({ state: 'visible', timeout: TIMEOUT });
        const b = await loc.boundingBox();
        const pad = shot.pad ?? 12;
        opts.clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: Math.min(width, b.width + 2 * pad), height: Math.min(height, b.height + 2 * pad) };
      } else if (shot.crop.union) {
        const pad = shot.pad ?? 12;
        const boxes = [];
        for (const sel of shot.crop.union) {
          const loc = page.locator(sel).first();
          await loc.waitFor({ state: 'visible', timeout: TIMEOUT });
          boxes.push(await loc.boundingBox());
        }
        const x0 = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
        const y0 = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
        const x1 = Math.min(width, Math.max(...boxes.map((b) => b.x + b.width)) + pad);
        const y1 = Math.min(height, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
        opts.clip = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
      } else opts.clip = shot.crop;
    }
    // CDP capture under the DSF-2 metrics override yields true 2x pixels (clip.scale stays 1; a second scale would multiply).
    const clip = { ...(opts.clip ?? { x: 0, y: 0, width, height }), scale: 1 };
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip, fromSurface: true });
    const png = Buffer.from(data, 'base64');
    await sharp(png).toFile(path.join(work, `${shot.id}.png`));
    const meta = await sharp(png).metadata();
    const file = path.join(dest, `${shot.id}.webp`);
    await sharp(png).webp({ nearLossless: true, quality: 60, effort: 6 }).toFile(file);
    const out = await sharp(file).metadata();
    console.log(`ok  ${shot.id}  ${out.width}x${out.height}px  (png ${meta.width}x${meta.height})`);
  } catch (error) {
    let debug = '';
    if (page) {
      debug = path.join(os.tmpdir(), `lmd-shot-fail-${shot.id}.png`);
      await page.screenshot({ path: debug }).catch(() => { debug = '(debug screenshot failed)'; });
    }
    throw new Error(`${shot.id}: ${error.message.split('\n')[0]}${step ? `\n  at step ${JSON.stringify(step)}` : ''}${debug ? `\n  debug screenshot: ${debug}` : ''}`);
  } finally {
    if (app) {
      await Promise.race([app.close().catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
      try { app.process().kill('SIGKILL'); } catch { /* already gone */ }
    }
    await rm(profile, { recursive: true, force: true });
  }
}

await checkNoInstance();
const failures = [];
for (const shot of todo) {
  try { await runShot(shot); } catch (error) { failures.push(error.message); console.error(`FAIL ${error.message}`); }
}
if (failures.length) { console.error(`\n${failures.length} of ${todo.length} shot(s) failed.`); process.exit(1); }
console.log(`${todo.length} shot(s) captured to ${dest}`);
