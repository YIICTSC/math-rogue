import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mosaicSnapshots,tileRoute} from './fixtures/tiles-mosaic-pilot-tape.mjs';
const [native,file,upstream]=process.argv.slice(2);
const prefix='vendor/frank-van-de-ven-tiles/';
const md=JSON.parse(readFileSync(prefix+'UPSTREAM.json','utf8'));
const ino=readFileSync(upstream+'/Tiles.ino'),lic=readFileSync(upstream+'/LICENSE');
function blob(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
assert.equal(blob(ino),md.gameBlob);assert.equal(blob(lic),md.licenseBlob);
assert.deepEqual(readFileSync('public/arcade/tiles-mosaic/COPYING.txt'),lic);assert.deepEqual(readFileSync(prefix+'COPYING.txt'),lic);
for(const [name,[lo,hi]] of Object.entries(md.slices))assert.equal(readFileSync(prefix+name,'utf8'),ino.toString().split('\n').slice(lo-1,hi).join('\n')+'\n');
const wasm=await WebAssembly.compile(readFileSync(file));assert.deepEqual(WebAssembly.Module.imports(wasm),[]);
const {exports:c}=await WebAssembly.instantiate(wasm);
const trial=tileRoute(c,0,true);assert.deepEqual(trial,{tape:[2,5,2,2,4,4,5],score:27,lines:2,mask:0x0808});
const all=Array.from({length:8},(_,i)=>tileRoute(c,i));
console.log('Trial simultaneously clears row and column:',trial,'verified eight new floor routes',all.map(a=>a.tape.length));
c.ti_begin(0,1,28);const idle=mosaicSnapshots(c);
c.ti_input(3);c.ti_input(4);assert.deepEqual(mosaicSnapshots(c),idle);
c.ti_input(2);assert.equal(c.ti_get(11),0,'browsing the tray alone does not qualify');
const placed=mosaicSnapshots(c).slice(22),kept=c.ti_get(5);
c.ti_input(5);c.ti_input(5);assert.equal(c.ti_get(17),1);assert.equal(c.ti_get(5),kept);
assert.deepEqual(mosaicSnapshots(c).slice(22),placed,'overlap preserves board and piece');
c.ti_input(5);for(let n=0;n<10;n++)c.ti_input(2);for(let n=0;n<10;n++)c.ti_input(4);
assert.equal(c.ti_get(1),6);assert.equal(c.ti_get(2),6);
c.ti_input(6);assert.equal(c.ti_get(10),3);
for(let n=0;n<4;n++)c.ti_input(6);
assert.equal(c.ti_get(0),3);assert.equal(c.ti_get(10),0);
const packs=new Set();for(let i=1;i<30;i++){c.ti_begin(8,0,i);packs.add([c.ti_get(4),c.ti_get(5),c.ti_get(6)].join('/'));}
assert(packs.size>8);
const trace=[],expected=[];
function sample(op,a=0,b=0,d=0){trace.push([op,a,b,d].join(' '));
 if(op==='s')c.ti_begin(a,b,d);else c.ti_input(a);
 expected.push(mosaicSnapshots(c).join(',')+',');
}
all.forEach(({tape},i)=>{sample('s',i,0,41+i*17);tape.forEach(m=>sample('m',m));});
sample('s',0,1,28);trial.tape.forEach(m=>sample('m',m));
let seed=99707321;
for(let i=0;i<50;i++){
 sample('s',i%9,i%11===0?1:0,i+1);
 for(let j=0;j<158;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;sample('m',1+(seed>>>24)%6);}
}
const r=spawnSync(native,[],{input:trace.join('\n')+'\n',encoding:'utf8',maxBuffer:5*1024*1024});assert.equal(r.status,0,r.stderr);
assert.deepEqual(r.stdout.trimEnd().split('\n'),expected);
console.log(expected.length,'native/WASM snapshots, pinned notices/excerpts, clean imports; all legal appearances and collisions preserve the rules.');
