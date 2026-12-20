import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {solveLibrary} from './fixtures/library-book-relay-driver.mjs';
const [native,path,licensePath,inoPath]=process.argv.slice(2);
assert.equal(await readFile(licensePath,'utf8'),await readFile('public/arcade/library-book-relay/COPYING.txt','utf8'));
const ino=(await readFile(inoPath,'utf8')).split('\n');
assert.match(ino[407],/g\.r0==g\.job.*i==/);
assert.match(ino.slice(427,444).join('\n'),/g\.curcargo<g\.cargo\[MAXCARGO\]/);
const bytes=await readFile(path),mod=new WebAssembly.Module(bytes);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=new WebAssembly.Instance(mod,{}).exports;
const commands=[],states=[];
function take(cmd){
 commands.push(cmd);const [op,a,b]=cmd.split(' ');
 if(op==='s')w.ll_start(+a,+b);else if(op==='t')w.ll_tick(+a);else w.ll_cancel();
 states.push(Array.from({length:20},(_,i)=>w.ll_get(i)).join(',')+','+map());
}
const map=()=>Array.from({length:60},(_,i)=>String.fromCharCode(w.ll_cell(i))).join('');
const press=k=>{take('t '+k);take('t 0')};
const n=i=>w.ll_get(i);
const unique=new Set();let routes=0;
for(const trial of [1,0])for(let room=0;room<(trial?1:8);room++){
 take('s '+room+' '+trial);const m=map();unique.add(m);
 const route=solveLibrary(m,n(8));assert(route.cost<=n(7),'solve fits budget');
 let step=0;for(const key of route.path){press(key);if(key<16)step++;}
 assert.equal(n(0),1);assert.equal(n(5),n(6));assert.equal(n(4),0);assert.equal(n(9),step);assert(n(13)>50);routes++;
}
assert.equal(unique.size,9);
// Actual wrong desk does not consume the only held book and doesn't qualify.
take('s 0 1');press(2);press(16);assert.equal(n(4),1);assert.equal(n(5),0);
press(8);press(8);press(2);press(2);press(16);assert.equal(n(4),1);assert.equal(n(5),0);assert(n(11)>0);
// B returns to the original shelf and allows pickup again.
take('s 0 1');press(2);press(16);press(32);assert.equal(n(4),0);assert.equal(n(18),1);press(16);assert.equal(n(4),1);
// Capacity-first decision: single-slot room does not allow a second held book.
take('s 1 0');press(2);press(16);press(8);press(8);press(8);press(1);press(16);
assert.equal(n(4),1);assert.equal(n(10),1);assert(n(11)>0);
// Timeout and allowed directional hold are trace-matched as well.
take('s 0 1');for(let i=0;i<751;i++)take('t 0');assert.equal(n(0),3);assert.equal(n(1),750);
take('s 0 1');for(let i=0;i<10;i++)press(i%2?1:2);for(let i=0;i<7;i++)press(i%2?1:2);assert.equal(n(0),2);
for(let room=0;room<8;room++){
 take('s '+room+' 0');let rand=room+17;
 for(let i=0;i<604;i++){rand=(Math.imul(rand,1664525)+1013904223)>>>0; if(i%73===0)take('r'); else take('t '+((rand>>>25)&63));}
}
const result=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:4*1024*1024});
assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trimEnd().split('\n'),states);console.log(JSON.stringify({routes,frames:states.length,byteLength:bytes.length,imports:0}));
