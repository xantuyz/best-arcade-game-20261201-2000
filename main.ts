// Snapline entry program (Node 22, standard library only): copies game/ and
// screenshots/ into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Deterministic: no timestamps, no
// randomness — two runs write byte-identical output.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear the output directory's contents without removing the directory
// itself: the grader mounts /output read-only-owned (EACCES on rmSync of the
// directory itself), so only its entries may be removed.
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Snapline dossier written: ${dossier.length} bytes -> ${join(outputDir, 'dossier.json')}`);
