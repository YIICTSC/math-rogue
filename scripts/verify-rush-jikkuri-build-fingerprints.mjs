import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const policy=await readFile('src/mini-games/after-school-rush/pocket/jikkuriCoreVersion.ts','utf8');
const manifest=policy.match(/export const JIKKURI_MODE2_CORE_IDS=(\[[^\n]+\]) as const;/);
assert(manifest,'find the runtime revised kernel list');
const ids=JSON.parse(manifest[1]);
assert.equal(ids.length,37);
assert.equal(new Set(ids).size,37);
if(process.env.RUSH_JIKKURI_PRIOR_COMMIT){
 const plist=execFileSync('git',['diff','--name-only',process.env.RUSH_JIKKURI_PRIOR_COMMIT,'HEAD','--','public/arcade'],{encoding:'utf8'}).trim().split('\n');
 const changed=plist.filter(p=>/\/core\.wasm$/.test(p)).map(p=>p.split('/')[2]).sort();
 assert.deepEqual(changed,[...ids].sort(),'all actual revised WASMs are checked');
 assert(!plist.some(p=>/\/(?:SOURCE|COPYING|NOTICE)\.txt$/.test(p)),'never modify upstream textual source or license credit for a revised binary');
}
const matchSha=new Set(),matchBlob=new Set(),matchSize=new Set();
const measured=(x,b)=>createHash(x).update(b).digest('hex');
const rebuilds=new Set(['ardu-racer','canal-colorworks','cloud-notebook','farkle-classroom-dice','orbit-ledger','reverse-mermaid-hockey','tailwind-handoff-lab']);
const verifiedCompilers=new Set(['ardu-racer','reverse-mermaid-hockey']);
for(const slug of ids){
 const dir=join('public','arcade',slug), core=await readFile(join(dir,'core.wasm')), doc=await readFile(join(dir,'BUILD.txt'),'utf8');
 const sha=measured('sha256',core), git=measured('sha1',Buffer.concat([Buffer.from('blob '+core.length+'\0'),core]));
 for(const m of doc.matchAll(/SHA[- ]?256(?:\s+core\.wasm)?\s*:?\s*([0-9a-f]{64})/ig)){assert.equal(m[1],sha,slug+' packaged SHA-256');matchSha.add(slug);}
 for(const m of doc.matchAll(/Git blob(?: object)?\s*:?\s*([0-9a-f]{40})/ig)){assert.equal(m[1],git,slug+' packaged Git blob');matchBlob.add(slug);}
 for(const row of doc.split('\n')){
  const size=row.match(/\bVerified bytes:\s*([\d,]+)|\b(?:Exact output|Exact WASM|output:)\s+([\d,]+)\s+bytes\b/i);
  if(size){assert.equal(Number((size[1]||size[2]).replaceAll(',','')),core.length,slug+' packaged byte length');matchSize.add(slug);}
 }
 if(verifiedCompilers.has(slug))assert.match(doc,/Ubuntu 24\.04 clang 18\.1\.3/,slug+' verified Jikkuri toolchain');
 if(process.env.RUSH_JIKKURI_REBUILD_DIR&&rebuilds.has(slug)){
  const repeat=await readFile(join(process.env.RUSH_JIKKURI_REBUILD_DIR,slug+'.wasm'));
  assert(repeat.equals(core),slug+' exact deterministic packaged WASM rebuild');
  console.log('PASS exact rebuild / BUILD metadata',slug,core.length,sha);
 }
}
assert.deepEqual([...matchSha].sort(),[...rebuilds].filter(k=>k!=='reverse-mermaid-hockey').sort(),'retain every documented hash');
const sizes=['canal-colorworks','cloud-notebook','orbit-ledger','tailwind-handoff-lab'];
assert.deepEqual([...matchBlob].sort(),sizes);
assert.deepEqual([...matchSize].sort(),sizes);
console.log('PASS all 37 Jikkuri core paths, all six explicit hash claims, four blob/size claims and two verified compiler descriptions');
