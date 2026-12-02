// Word Tide — entrypoint.
//
// Stages the playable game and its screenshots into the output directory,
// then asks the dossier-house library to describe that directory as
// dossier.json. The scorer re-runs the same library on what we hand in,
// so the dossier we write here must be exactly what it would write.
//
// Run with:  node main.ts
// Output goes to $MAKEFUN_OUTPUT_DIR, or /output when that is unset.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// Where this file lives is the repo root: game/ and screenshots/ sit beside it.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The caps come from the bounty's gate: text budget, at most four shots of
// at most 256 KiB each, and the game tree bounded so the whole output stays
// under the platform's 1000-entry ceiling (993 game entries + game/ itself
// + screenshots/ + its files + dossier.json).
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_HEAD = [0xff, 0xd8, 0xff];
const INDEX_LIMIT = 1024 * 1024;

/** True when `bytes` opens with every byte of `magic`. */
function opensWith(bytes: Buffer, magic: readonly number[]): boolean {
  return magic.every((b, i) => bytes[i] === b);
}

/**
 * Walk `dir` depth-first, calling `see` for every entry found (files and
 * directories alike, paths relative to `dir`, '/'-joined). Symlinks are
 * reported as-is rather than followed.
 */
function walkTree(dir: string, see: (rel: string, abs: string) => void): void {
  const queue: string[] = [''];
  while (queue.length > 0) {
    const rel = queue.pop()!;
    const abs = rel === '' ? dir : join(dir, rel);
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      see(childRel, join(abs, entry.name));
      if (entry.isDirectory()) queue.push(childRel);
    }
  }
}

/**
 * Every refusal the caps would raise against the staged output, found by
 * walking game/ and screenshots/ ourselves. Returns [] when nothing is off.
 * Used only to explain a DossierError — the library itself is the authority.
 */
function findRefusals(staged: string): string[] {
  const problems: string[] = [];
  const gameDir = join(staged, 'game');
  const shotsDir = join(staged, 'screenshots');

  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    problems.push('game/: no such directory');
  } else {
    let entries = 0;
    let bytes = 0;
    walkTree(gameDir, (rel, abs) => {
      entries++;
      if (entries > dossierCaps.game_max_files) {
        problems.push(`game/: more than ${dossierCaps.game_max_files} files and directories (game_max_files)`);
      }
      if (Buffer.byteLength(rel, 'utf8') > dossierCaps.game_path_max_bytes) {
        problems.push(`game/${rel}: path over ${dossierCaps.game_path_max_bytes} bytes (game_path_max_bytes)`);
      }
      const st = lstatSync(abs);
      if (st.isSymbolicLink() || (!st.isFile() && !st.isDirectory())) {
        problems.push(`game/${rel}: a symbolic link or special file`);
      } else if (st.isFile()) {
        bytes += st.size;
        if (bytes > dossierCaps.game_max_bytes) {
          problems.push(`game/: files total more than ${dossierCaps.game_max_bytes} bytes (game_max_bytes)`);
        }
      }
    });
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) {
      problems.push('game/index.html: no such file');
    } else if (statSync(indexPath).size > INDEX_LIMIT) {
      problems.push(`game/index.html: over the ${INDEX_LIMIT} bytes a page may be`);
    }
  }

  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('screenshots/: no such directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/: holds no image');
    if (shots.length > dossierCaps.screenshots.max) {
      problems.push(`screenshots/: ${shots.length} images, more than the ${dossierCaps.screenshots.max} allowed (screenshots.max)`);
    }
    for (const name of shots) {
      const data = readFileSync(join(shotsDir, name));
      if (data.length > dossierCaps.screenshots.max_bytes) {
        problems.push(`screenshots/${name}: ${data.length} bytes, over the ${dossierCaps.screenshots.max_bytes} allowed (screenshots.max_bytes)`);
      }
      if (!opensWith(data, PNG_HEAD) && !opensWith(data, JPEG_HEAD)) {
        problems.push(`screenshots/${name}: neither PNG nor JPEG`);
      }
    }
  }

  return [...new Set(problems)];
}

/** Copy one tree (game/ or screenshots/) from the repo into the output dir. */
function stageTree(name: 'game' | 'screenshots'): void {
  const from = join(repoRoot, name);
  const to = join(outDir, name);
  if (!existsSync(from)) throw new Error(`${name}/: no such directory beside main.ts`);
  cpSync(from, to, { recursive: true });
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  stageTree('game');
  stageTree('screenshots');

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, dossierCaps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      for (const refusal of findRefusals(outDir)) console.error(`refusal: ${refusal}`);
      process.exit(1);
    }
    throw err;
  }

  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
