import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const manifest=JSON.parse(await readFile('vendor/breakout-v/source-manifest.json','utf8'));
const source=await readFile('vendor/breakout-v/Breakout-v.core.inc','utf8');
const license=await readFile('vendor/breakout-v/LICENSE','utf8');
const digest=s=>createHash('sha256').update(s).digest('hex');
if(digest(source)!==manifest.coreSha256||digest(license)!==manifest.licenseSha256)
  throw Error('Pinned Breakout-V provenance changed');
if(Math.max(0, source.match(/boolean exist\[NBLOCKS\];/g)?.length??0)!==1)
  throw Error('Cannot prove the original block array location');
// The last-column probe can evaluate index 50 in native arithmetic.
// Add one zero sentinel outside the RAM board. All functions stay byte-exact.
const out=source.replace('boolean exist[NBLOCKS];','boolean exist[NBLOCKS + 1];');
if(!process.argv[2])throw Error('Pass an output include filename');
await writeFile(process.argv[2],out);
