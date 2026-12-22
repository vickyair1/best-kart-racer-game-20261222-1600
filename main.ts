// Kart racer hand-in: stage the static game plus its screenshots, then let
// the kit library describe exactly what landed in the output folder.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const LABEL = '[kart-racer]';
// Scorer caps for this bounty: 160 KiB of source text, at most four shots of
// 256 KiB each, and the game tree bounded so output stays under its ceiling.
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

function demandDirectory(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`${what} is missing or is not a directory: ${path}`);
  }
}

function demandFile(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new Error(`${what} is missing or is not a regular file: ${path}`);
  }
}

function shotNames(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.') && /\.(?:jpe?g|png)$/i.test(name))
    .sort();
}

function stageFolder(from: string, to: string): void {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true, dereference: false, errorOnExist: false });
}

function handIn(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const out = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
  if (out === here) throw new Error('output folder must differ from the entry folder');

  const gameFrom = join(here, 'game');
  const shotsFrom = join(here, 'screenshots');
  demandDirectory(gameFrom, 'game folder');
  demandFile(join(gameFrom, 'index.html'), 'game page');
  demandDirectory(shotsFrom, 'screenshots folder');
  const shots = shotNames(shotsFrom);
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`expected 3 or 4 screenshots, found ${shots.length}`);
  }

  mkdirSync(out, { recursive: true });
  stageFolder(gameFrom, join(out, 'game'));
  stageFolder(shotsFrom, join(out, 'screenshots'));
  console.log(`${LABEL} staged game/ and screenshots/ (${shots.join(', ')}) into ${out}`);

  // Build from the staged copies, never the sources, so the dossier bytes
  // describe the output tree itself and repeat runs stay identical.
  const dossier = buildDossier(out, CAPS);
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  console.log(`${LABEL} wrote dossier.json (${dossier.byteLength} bytes)`);
}

try {
  handIn();
} catch (err) {
  const detail = err instanceof Error ? err.message : String(err);
  console.error(`${LABEL} hand-in failed: ${detail}`);
  process.exit(1);
}
