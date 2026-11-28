// DealSieve's hand-in program (Node 22, standard library only).
//
// The site is this directory's app/ folder: plain static files, opened at
// app/index.html, its 27 deals held in its own files. Nothing it runs,
// styles or shows loads over the network; each deal links out to its store.
// This program hands it in: it copies app/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the
// judge reads (the screenshots, the first load's files and bytes, and the
// source), with the vendored make.fun library. Leave
// vendor/makefun-frontend.ts as it is: the scorer requires dossier.json to
// be byte for byte what its own copy writes.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, openSync, closeSync, readSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';
import { APP_PATH_MAX_BYTES, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The site, then its screenshots, then the dossier the judge reads.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json). Only text_max_bytes shapes
// the dossier's bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal, so print every refusal this
  // entry carries and exit 1. The grader keeps a run's output from you, so
  // a local run is where you read this before you submit.
  for (const line of listRefusals(out, caps)) console.error(`  ${line}`);
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// ---- local diagnostics: every refusal buildDossier would make ----

const fmt = (v: number): string => v.toLocaleString('en-US');

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Every refusal of `dir` under `caps`, one line each, in plain words. */
function listRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  // Walk app/ the way buildDossier does: every file, directory and link is
  // an entry, and the files' sizes are summed.
  const appDir = join(dir, 'app');
  const maxEntries = caps.app_max_files ?? Infinity;
  const maxBytes = caps.app_max_bytes ?? Infinity;
  const maxPath = caps.app_path_max_bytes ?? APP_PATH_MAX_BYTES;
  if (!isDir(appDir)) {
    found.push('dossier: app/ is missing or not a directory');
  } else {
    const files: { path: string; bytes: number }[] = [];
    let entries = 0;
    const queue = [''];
    while (queue.length > 0) {
      const rel = queue.pop()!;
      const shown = rel === '' ? 'app/' : `app/${rel}/`;
      for (const entry of readDir(rel === '' ? appDir : join(appDir, rel), shown, found)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > maxPath) {
          found.push(`dossier cap: app/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPath)})`);
        }
        entries++;
        const stat = lstatSync(join(appDir, path));
        if (stat.isDirectory()) queue.push(path);
        else if (stat.isFile()) files.push({ path, bytes: stat.size });
        else found.push(`dossier: app/${path} is a link or special file, not a plain file`);
      }
    }
    if (entries > maxEntries) {
      found.push(`dossier cap: app/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxBytes) {
      const biggest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3);
      found.push(`dossier cap: app/'s files come to ${fmt(total)} bytes (max ${fmt(maxBytes)}); the largest: ${biggest.map((f) => `app/${f.path} (${fmt(f.bytes)} bytes)`).join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) found.push('dossier: app/index.html is missing');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: app/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain files whose names do not start with '.', in order.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readDir(shotsDir, 'screenshots/', found)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}
