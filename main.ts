// The competition runner only needs Node 22. The browser ships no build tools.
import { copyFileSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('./', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function checkCameraRoll() {
  const folder = join(root, 'screenshots');
  const shots: {name: string, query: string}[] = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  const names = readdirSync(folder).sort();
  if (names.length !== 4 || shots.length !== names.length) throw Error('Expected four browser captures.');
  names.forEach((name, index) => {
    const file = join(folder, name);
    if (name !== shots[index].name || shots[index].query !== '?shot=' + (index + 1) ||
        !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,123}\.jpg$/.test(name) || !lstatSync(file).isFile()) {
      throw Error('Capture is missing or out of order in shots.json: ' + name);
    }
    const image = readFileSync(file);
    if (image.length > 262144 || image.readUInt16BE(0) !== 0xffd8 ||
        image.readUInt16BE(image.length - 2) !== 0xffd9) throw Error('Invalid or oversized JPEG: ' + name);
    // The browser produces baseline or progressive JPEG. Walk its segments
    // through SOF and check the actual dimensions before copying the game.
    for (let at = 2; at + 9 < image.length && image[at] === 255;) {
      const marker = image[at + 1], size = image.readUInt16BE(at + 2);
      if (size < 2 || at + 2 + size > image.length || marker === 0xda) break;
      if (marker === 0xc0 || marker === 0xc2) {
        const h = image.readUInt16BE(at + 5), w = image.readUInt16BE(at + 7);
        if (Math.max(w, h) > 1280 || Math.min(w, h) < 480) break;
        return;
      }
      at += 2 + size;
    }
    throw Error('Invalid JPEG size or header: ' + name);
  });
}

// A second run in the same directory must not collect stale assets. Only
// overwrite matching, regular output files. Never walk a symbolic link.
function copyTree(from: string, to: string) {
  mkdirSync(to, { recursive: true });
  if (!lstatSync(to).isDirectory()) throw Error('Invalid destination ' + to);
  const files = readdirSync(from).sort();
  const present = new Set(readdirSync(to));
  for (const name of present) {
    if (!files.includes(name)) throw Error('Unexpected output file ' + join(to, name));
  }
  for (const name of files) {
    const file = join(from, name), destination = join(to, name);
    const info = lstatSync(file);
    if (info.isDirectory()) copyTree(file, destination);
    else if (info.isFile() && (!present.has(name) || lstatSync(destination).isFile())) {
      copyFileSync(file, destination);
    } else throw Error('Not a regular file ' + name);
  }
}

function handIn() {
  checkCameraRoll();
  const top = relative(root, output).split(sep)[0].toLowerCase();
  if (!top || top === 'game' || top === 'screenshots') {
    throw Error('Output must be separate from source directories.');
  }
  mkdirSync(output, { recursive: true });
  for (const entry of readdirSync(output, { withFileTypes: true })) {
    if (entry.name === 'dossier.json' && entry.isFile()) continue;
    if (['game', 'screenshots'].includes(entry.name) && entry.isDirectory()) continue;
    throw Error('Choose a separate MAKEFUN_OUTPUT_DIR. Unexpected path ' + entry.name);
  }
  for (const folder of ['game', 'screenshots']) {
    copyTree(join(root, folder), join(output, folder));
  }
  const dossier = buildDossier(output, limits);
  if (dossier.byteLength > 1536 * 1024) throw RangeError('Dossier exceeds 1.5 MiB.');
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log('Swordflight Rally · 4 captures · %d dossier bytes', dossier.byteLength);
}

handIn();
