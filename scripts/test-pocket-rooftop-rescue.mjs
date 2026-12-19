import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const [native,wasm,authorDir]=process.argv.slice(2);
const path='vendor/rooftop-rescue/';
const manifest=JSON.parse(await readFile(path+'UPSTREAM.json','utf8'));
for(const [file,{source,lines,sha256}] of Object.entries(manifest.extracts)){
 const data=await readFile(path+file,'utf8');
 assert.equal(createHash('sha256').update(data).digest('hex'),sha256,file);
 if(authorDir){
   const sourceText=await readFile(authorDir+'/'+source,'utf8');
   const src=sourceText.split('\n');
   assert.equal(data,lines?lines.flatMap(([a,b])=>src.slice(a-1,b)).join('\n')+'\n':sourceText,file);
 }
}
assert.equal(await readFile(path+'LICENSE','utf8'),await readFile('public/licenses/bert-veer-rooftop-rescue-MIT.txt','utf8'));
const module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const m=(await WebAssembly.instantiate(module)).exports;
const flags={up:1,left:2,down:4,right:8,a:16};
const read=Array.from({length:144},(_,i)=>i), inputs=[], snapshots=[];
const frame=()=>read.map(i=>m.rr_read(i));
const boot=(seed,best=0)=>{inputs.push('-1 '+seed+' '+best);m.rr_boot(seed,best);const f=frame();snapshots.push(f);return f;};
const tick=(mask=0)=>{inputs.push(String(mask));m.rr_tick(mask);const f=frame();snapshots.push(f);return f;};
let current=boot(3);
assert.equal(current[0],2);
for(const [i,x,y] of [[0,7,44],[1,29,52],[2,52,40],[3,75,49],[4,105,28]]){
  assert.deepEqual(current.slice(32+6*i,34+6*i),[x,y],'true source gameplay anchors');
}
current=tick(flags.a);assert.equal(current[0],3);
const first=[{at:'foreplay',frame:1}];
let tookHold=false,roping=false,loaded=false,roofSpawns=0,paidPoints=0;
for(let i=0;i<1700&&current[1]<3;i++){
 const stop=current[8],length=current[14],occupied=current[17],aboard=current[18],moving=current[9];
 const dudeTargets=Array.from({length:16},(_,j)=>64+j*5)
  .filter(j=>current[j]&&(current[j+3]===0||current[j+3]===3)).map(j=>current[j+4]);
 const dest=dudeTargets[0];
 let mask=0;
 if(current[0]===4){
  if(occupied)mask=flags.up;
  else if(aboard)mask=stop<4?flags.right:0;
  else if(current[15])mask=dest===stop?0:flags.up;
  else if(dest!=null)mask=dest<stop?flags.left:dest>stop?flags.right:!moving?flags.down:0;
 }
 const probing=!tookHold&&length===1&&current[15]>0;
 if(probing){mask=flags.left;tookHold=true;}
 const next=tick(mask);
 if(probing){assert.equal(next[8],stop,'direction lock with line deployed');assert.equal(next[14],2,'release does not cancel half-pixel-per-frame rope');roping=true;}
 if(next[23]===3)roofSpawns++;
 if(!occupied&&next[17])first.push({at:'grabbed',frame:next[4],roof:next[8],length:next[14]/2});
 if(!aboard&&next[18]){loaded=true;assert.equal(next[14],0);first.push({at:'aboard',frame:next[4]});}
 if(next[1]>current[1]){
  assert.equal(next[8],4);assert.equal(next[5],101);assert.equal(next[23],2);
  first.push({at:'scored',frame:next[4],score:next[1]});
  paidPoints++;
 }
 current=next;
}
assert(roofSpawns>=3&&roping&&loaded&&paidPoints===3,'real fly/place/reel/deliver happened');
assert.equal(current[3],2,'native level quotas 1 then 2');
assert.equal(first.find(x=>x.at==='scored').frame,557,'fixed seed input timing');

current=boot(11,3);assert.equal(current[2],3);
current=tick(flags.a);
let seenShake=false,seenCollapse=false,seenGameover=false,seenReset=false;
for(let j=0;j<3000;j++){
 current=tick();
 for(let i=0;i<4;i++){
  const n=32+6*i;
  if(current[n+3]===3){seenShake=true;assert(current[n+4]>=1320);}
  if(current[n+3]===5)seenCollapse=true;
 }
 if(current[0]===6)seenGameover=true;
 if(current[0]===2&&seenGameover){seenReset=true;break;}
}
assert(seenShake&&seenCollapse&&seenGameover&&seenReset,'original roof timer, collapse, result, title');
assert.equal(current[2],3,'a losing run does not erase the supplied best');

const p=spawnSync(native,{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:20*1024*1024});
assert.equal(p.status,0,p.stderr);
const actual=p.stdout.trim().split('\n');
assert.equal(actual.length,snapshots.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],snapshots[i].join(' '),'native ↔ Wasm mismatch at '+i);
console.log('PASS: exact source; three rescues through real inputs at 60 Hz; deployed line lock, roof collapse and restart; '+actual.length+' native ↔ WASM snapshots.');
console.log('Seed 3: '+JSON.stringify(first));
