// Compare build output against a baseline built with the same platform/options.
// No remote data or generated map assets may be included in an Earth World release.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const [base,current='dist']=process.argv.slice(2);
assert(base,'Usage: node scripts/verify-earth-world-budget.mjs BASELINE_DIST [CURRENT_DIST]');
async function scan(dir){let bytes=0,files=0;async function walk(folder){for(const e of await fs.readdir(folder,{withFileTypes:true})){const p=path.join(folder,e.name);if(e.isDirectory())await walk(p);else if(e.isFile()){bytes+=(await fs.stat(p)).size;files++;}}}await walk(dir);return {bytes,files};}
const before=await scan(base),after=await scan(current),added=after.bytes-before.bytes;
assert(added<=5*1024*1024,'Earth World build exceeds +5 MiB budget: '+added);
const manifest=JSON.parse(await fs.readFile(path.join(current,'.vite/manifest.json'),'utf8'));
const visited=new Set();function walk(k){if(visited.has(k)||!manifest[k])return;visited.add(k);for(const child of manifest[k].imports??[])walk(child);}
const entry=Object.keys(manifest).find(k=>manifest[k].isEntry&&k.endsWith('index.html'));assert(entry,'Missing startup entry');walk(entry);const title=Object.keys(manifest).find(k=>manifest[k].name==='App'&&manifest[k].isDynamicEntry);assert(title,'Missing title entry');walk(title);
assert(![...visited].some(k=>/earthWorld\//i.test(k)),'Earth World must not be eagerly loaded by game title');
console.log(JSON.stringify({before,after,added,startupEntries:visited.size},null,2));
