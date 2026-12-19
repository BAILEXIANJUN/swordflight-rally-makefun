// Swordflight Rally ships its playable modules verbatim. No install or build at hand-in.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('./', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const flightLimits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

mkdirSync(destination, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(entryRoot, folder), join(destination, folder), { recursive: true });
}
const dossier = buildDossier(destination, flightLimits);
if (dossier.byteLength > 1536 * 1024) {
  throw new RangeError('Flight dossier exceeds 1.5 MiB. Check screenshot sizes.');
}
writeFileSync(join(destination, 'dossier.json'), dossier);
console.log('Swordflight Rally • dossier written (%d bytes)', dossier.byteLength);
