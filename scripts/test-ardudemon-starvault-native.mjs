import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {W,H,SEED,vaultMap,walkRoute,winVault,loseVault,fingerprint} from './fixtures/ardudemon-starvault-tape.mjs';
const [native,wasmPath,src]=process.argv.slice(2),folder='vendor/sublinear-ardudemon/';
const meta=JSON.parse(readFileSync(folder+'UPSTREAM.json','utf8'));
const rules=readFileSync(src+'/dungeon.cpp'),license=readFileSync(src+'/LICENSE.txt');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
assert.equal(blob(rules),meta.rulesBlob);assert.equal(blob(license),meta.licenseBlob);
assert.deepEqual(readFileSync(folder+'COPYING.txt'),license);assert.deepEqual(readFileSync('public/arcade/ardudemon-starvault/COPYING.txt'),license);
assert.equal(readFileSync(folder+meta.slice.file,'utf8'),rules.toString().split('\n').slice(meta.slice.start-1,meta.slice.end).join('\n')+'\n');
assert(!readFileSync(folder+meta.slice.file,'utf8').includes('draw_hline_to_array'));
const module=await WebAssembly.compile(readFileSync(wasmPath));assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:c}=await WebAssembly.instantiate(module);
const won=winVault(c,0,true);assert.equal(won.runes,1);assert(won.hits>=2&&won.ticks<300);
const lost=loseVault(c);assert(lost.length<200);
const full=Array.from({length:9},(_,n)=>winVault(c,n,false));
console.log('Trial wins with real movement, '+won.hits+' sword hits, gate and one star in '+won.ticks+' ticks; loss is actual keeper damage in '+lost.length+' ticks.');
console.log('All nine full vaults solved with real actions in '+full.map(v=>v.ticks).join(', ')+' ticks.');
const unique=new Set();
for(let seed=0;seed<96;seed++)for(let stage=0;stage<9;stage++){
 c.ac_begin(stage,0,seed);const map=vaultMap(c),x=c.ac_get(2),y=c.ac_get(3);
 assert.equal(c.ac_get(23),6);assert(c.ac_get(24)>0&&c.ac_get(25)>0&&c.ac_get(26)>0,'both straight directions plus elbow are present');
 assert(walkRoute(map,x,y,c.ac_get(15),c.ac_get(16))?.length>8,'gate reachable');
 for(let i=0;i<6;i++){
  const dest=Array.from({length:4},(_,k)=>c.ac_room(i,k));
  assert(walkRoute(map,x,y,dest[0]+(dest[2]>>1),dest[1]+(dest[3]>>1)),'all room centers are connected');
 }
 for(let tile=0;tile<map.length;tile++)if(map[tile]===2)assert(walkRoute(map,x,y,tile%W,Math.floor(tile/W)));
 unique.add(map.join(''));
}
assert(unique.size>750);
console.log('Verified walkable gates, room centers and required stars in 864 generated vaults ('+unique.size+' layouts); no raw assets.');
c.ac_begin(0,1,SEED);for(let i=0;i<1200;i++)c.ac_tick(0);
assert.equal(c.ac_get(12),0);assert.equal(c.ac_get(5),3);assert.equal(c.ac_get(9),0);
c.ac_tick(16);assert.equal(c.ac_get(12),0,'attack with nothing in range is not play');
c.ac_tick(32);assert.equal(c.ac_get(12),1);assert.equal(c.ac_get(9),2,'dash advances through two open tiles');
const expected=[],commands=[];
function begin(n,trial,seed){c.ac_begin(n,Number(trial),seed);commands.push('B '+n+' '+Number(trial)+' '+seed);expected.push(fingerprint(c));}
function replay(masks){for(const key of masks){c.ac_tick(key);commands.push('T '+key);expected.push(fingerprint(c));}}
begin(0,true,SEED);replay(won.tape);
begin(0,true,SEED);replay(lost);
for(let i=0;i<full.length;i++){begin(i,false,SEED);replay(full[i].tape);}
for(let i=0;i<3;i++){begin(i*3,false,i*417);let u=193+i;replay(Array.from({length:750},()=>{u=(Math.imul(u,1664525)+1013904223)>>>0;return (u>>>17)&63;}));}
const b=spawnSync(native,{input:commands.join('\n')+'\n',maxBuffer:20e6,encoding:'utf8'});assert.equal(b.status,0,b.stderr);
assert.deepEqual(b.stdout.trimEnd().split('\n'),expected);
console.log('PASS: '+expected.length+' exact C++ and Wasm frame snapshots, including independent floors and authentic trial win/loss');
