import { cpSync, lstatSync, mkdirSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = realpathSync(fileURLToPath(new URL('.', import.meta.url)));
const target = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const folders = ['game', 'screenshots'];
function verifyTarget(path: string) {
  if (path === root || folders.some(folder => path === join(root, folder) || path.startsWith(join(root, folder) + sep))) {
    throw new Error('The output directory overlaps the entry files.');
  }
}
verifyTarget(target);
mkdirSync(target, { recursive: true });
const output = realpathSync(target);
verifyTarget(output);
for (const name of [...folders, 'dossier.json']) {
  const destination = join(output, name);
  if (lstatSync(destination, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(destination);
}
for (const folder of folders) {
  const destination = join(output, folder);
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(root, folder), destination, { recursive: true });
}
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
});
writeFileSync(join(output, 'dossier.json'), dossier);
