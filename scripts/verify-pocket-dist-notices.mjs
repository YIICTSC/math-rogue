import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pocketDistributions } from './pocket-dist-notices.mjs';

const [source = 'public', output = 'dist'] = process.argv.slice(2);
const exists = async (p) => (await stat(p).catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return null;
}))?.isFile() === true;

let games = 0;
let notices = 0;
for (const port of pocketDistributions) {
  if (!port.required && !(await exists(join(source, port.core))) && !(await exists(join(output, port.core)))) continue;
  assert(await exists(join(source, port.core)), `Missing source kernel: ${port.core}`);
  assert(await exists(join(output, port.core)), `Missing distribution kernel: ${port.core}`);
  for (const notice of port.notices) {
    const original = await readFile(join(source, notice));
    const distributed = await readFile(join(output, notice)).catch(error => {
      throw new Error(`Missing distribution copyright/notice: ${notice}`, {cause: error});
    });
    assert(original.length > 80, `Empty/truncated copyright or provenance: ${notice}`);
    assert(original.equals(distributed), `Distribution text differs from approved public source: ${notice}`);
    notices++;
  }
  games++;
}
console.log(`PASS: ${notices} exact in-package copyright and provenance files for ${games} Pocket ports`);
