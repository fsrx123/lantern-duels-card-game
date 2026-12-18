// main.ts — hands Lantern Duels in: copies game/ and screenshots/ from
// beside this file to /output (MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's buildDossier.
//
// Local check:  mkdir -p /tmp/out-card && MAKEFUN_OUTPUT_DIR=/tmp/out-card node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: only text_max_bytes shapes the
// dossier bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots')).length;
  console.log(`dossier.json written to ${out} (game/ + ${shots} screenshots)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: buildDossier refuses this entry: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
