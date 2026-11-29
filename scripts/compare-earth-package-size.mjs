// Run on actual equivalent native/desktop packages. Directory size is logical on-disk bytes, not device filesystem allocation.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';
const [baseline,candidate]=process.argv.slice(2);assert(baseline&&candidate,'Usage: node scripts/compare-earth-package-size.mjs BASELINE_PACKAGE CANDIDATE_PACKAGE');
async function bytes(p){const s=await fs.lstat(p);if(s.isSymbolicLink())return 0;if(s.isFile())return s.size;if(!s.isDirectory())return 0;let n=0;for(const e of await fs.readdir(p))n+=await bytes(path.join(p,e));return n;}
const before=await bytes(baseline),after=await bytes(candidate),added=after-before;console.log(JSON.stringify({baselineBytes:before,candidateBytes:after,addedBytes:added,addedMiB:added/1048576},null,2));assert(added<=5*1048576,'Added package size exceeds 5 MiB');
