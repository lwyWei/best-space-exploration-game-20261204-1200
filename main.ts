// Starlight Cartographer — a space exploration game for make.fun's
// "Make the best space exploration game" bounty (Node 22, standard library
// only). The game is plain static files under game/ (game/index.html and its
// ES modules, no library, no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces on /output: the dossier text cap shapes the
// bytes; the rest refuse an entry the scorer would refuse (too many or too
// big screenshots, too many game files, game/ too big, a path too long).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written:');
  for (const line of listDossierProblems(out)) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}

// Every problem buildDossier could refuse this entry for, one line each,
// from the directory listings and the screenshots' first bytes alone.
// buildDossier stops at the first; this lists them all so one run shows
// everything to fix.
function listDossierProblems(dir) {
  const problems = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const walk = (path) => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      entries++;
      const full = join(path, e.name);
      const rel = full.slice(gameDir.length + 1);
      if (Buffer.byteLength(rel) > 1000) problems.push(`dossier cap: game/${rel} is a path over 1000 bytes`);
      if (e.isDirectory()) walk(full);
      else if (e.isFile()) {
        const size = lstatSync(full).size;
        bytes += size;
        if (rel === 'index.html') indexBytes = size;
      } else {
        problems.push(`dossier: game/${rel} is a link or special file (game/ holds plain files only)`);
      }
    }
  };
  try {
    walk(gameDir);
  } catch {
    problems.push('dossier: game/ is missing or not a directory');
  }
  if (entries > 993) problems.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`dossier cap: game/ files come to ${bytes} bytes (max 50331648)`);
  if (indexBytes === -1) problems.push('dossier: game/index.html is missing');
  else if (indexBytes > 1048576) problems.push(`dossier cap: game/index.html is ${indexBytes} bytes (max 1048576)`);
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > 262144) problems.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name} has a bad name (letters, digits and . _ -, not starting with . or -)`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  } catch {
    problems.push('dossier: screenshots/ is missing or not a directory');
  }
  return problems;
}
