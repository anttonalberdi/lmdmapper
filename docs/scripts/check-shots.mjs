import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(path.join(docs, 'scripts/shots.json'), 'utf8'));
const shots = new Map(manifest.shots.map(shot => [shot.id, shot]));
const references = new Map();
const findings = { missing: new Set(), placeholder: new Set(), unused: new Set(), unknown: new Set(), page: new Set() };

async function markdownFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !['scripts', 'node_modules', '.vitepress'].includes(entry.name)) {
      files.push(...await markdownFiles(path.join(dir, entry.name)));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

async function checkFile(src) {
  const file = path.join(docs, 'public', src.replace(/^\/+/, ''));
  try {
    const info = await stat(file);
    if (!info.isFile()) findings.missing.add(src);
    else if (info.size <= 200) findings.placeholder.add(src);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    findings.missing.add(src);
  }
}

for (const file of (await markdownFiles(docs)).sort()) {
  const page = path.relative(docs, file).split(path.sep).join('/').replace(/\.md$/, '');
  const text = await readFile(file, 'utf8');
  for (const match of text.matchAll(/<Shot\b(?:[^>"']|"[^"]*"|'[^']*')*>/gs)) {
    const srcMatch = match[0].match(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/);
    const src = srcMatch?.[1] ?? srcMatch?.[2] ?? srcMatch?.[3];
    const id = src?.match(/^\/screens\/([^/]+)\.webp$/)?.[1];
    if (!id) {
      findings.unknown.add(`${page}: ${src ?? '(missing src)'}`);
      continue;
    }
    if (!references.has(id)) references.set(id, new Set());
    references.get(id).add(page);
    if (!shots.has(id)) findings.unknown.add(`${page}: ${id}`);
    else if (shots.get(id).page !== page) findings.page.add(`${id}: ${page} (manifest: ${shots.get(id).page})`);
    await checkFile(src);
    if (shots.get(id)?.themes?.includes('light')) await checkFile(src.replace(/\.webp$/, '-light.webp'));
  }
}

for (const shot of manifest.shots) {
  if (!references.has(shot.id)) findings.unused.add(shot.id);
}

if (process.argv.includes('--list')) {
  console.log('id\tpage\tstatus');
  for (const shot of manifest.shots) {
    const paths = [`/screens/${shot.id}.webp`, ...(shot.themes?.includes('light') ? [`/screens/${shot.id}-light.webp`] : [])];
    const status = !references.has(shot.id) ? 'unused'
      : paths.some(p => findings.missing.has(p)) ? 'missing'
        : paths.some(p => findings.placeholder.has(p)) ? 'placeholder' : 'ok';
    console.log(`${shot.id}\t${shot.page}\t${status}`);
  }
}

for (const [key, label] of Object.entries({ missing: 'Missing files', placeholder: 'Placeholder files', unused: 'Unused manifest IDs', unknown: 'Unknown references', page: 'Page mismatches (warning)' })) {
  if (findings[key].size) console.log(`${label}:\n${[...findings[key]].sort().map(item => `  ${item}`).join('\n')}`);
}
if (!Object.values(findings).some(items => items.size)) console.log('Screenshot references: OK');
if (!process.argv.includes('--warn') && ['missing', 'placeholder', 'unused', 'unknown'].some(key => findings[key].size)) process.exitCode = 1;
