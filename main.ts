// Solstice Crown v2: 4-Mode 3D Open-World Archipelago & Cartographer
// Deterministic Node 22 packager for make.fun best-open-world-game-20261224-0000.
// Copies static offline game/ (On Foot + 4x4 Rover + Sail-Skiff + Wingsail Glider across 5 biomes)
// and 4 real 1280x800 browser renders in screenshots/ to /output (or MAKEFUN_OUTPUT_DIR locally),
// emitting canonical /output/dossier.json via vendored makefun-game.ts.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isSupportedScreenshotFile(filePath: string): boolean {
  const header = Buffer.alloc(8);
  const fd = openSync(filePath, 'r');
  try {
    readSync(fd, header, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isPng =
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47;
  return isJpeg || isPng;
}

function copyDirectoryDeterministically(
  sourceDir: string,
  targetDir: string,
  onlyScreenshots = false
): void {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  for (const entry of entries) {
    const srcPath = join(sourceDir, entry.name);
    const dstPath = join(targetDir, entry.name);
    const stat = lstatSync(srcPath);
    if (stat.isDirectory()) {
      if (!onlyScreenshots) copyDirectoryDeterministically(srcPath, dstPath, false);
    } else if (stat.isFile()) {
      if (onlyScreenshots && !isSupportedScreenshotFile(srcPath)) continue;
      cpSync(srcPath, dstPath);
    }
  }
}

function stageSubmissionOutput(): void {
  const sourceGameDir = join(REPO_ROOT, 'game');
  const sourceShotsDir = join(REPO_ROOT, 'screenshots');
  const outGameDir = join(OUTPUT_ROOT, 'game');
  const outShotsDir = join(OUTPUT_ROOT, 'screenshots');

  mkdirSync(OUTPUT_ROOT, { recursive: true });
  if (existsSync(outGameDir)) rmSync(outGameDir, { recursive: true, force: true });
  if (existsSync(outShotsDir)) rmSync(outShotsDir, { recursive: true, force: true });

  copyDirectoryDeterministically(sourceGameDir, outGameDir, false);
  mkdirSync(outShotsDir, { recursive: true });
  if (existsSync(sourceShotsDir)) {
    copyDirectoryDeterministically(sourceShotsDir, outShotsDir, true);
  }

  try {
    const dossierJson = buildDossier(OUTPUT_ROOT, SCORER_DOSSIER_CAPS);
    writeFileSync(join(OUTPUT_ROOT, 'dossier.json'), dossierJson);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Solstice Crown dossier build refused (${error.limit ?? 'rule'}): ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

stageSubmissionOutput();
