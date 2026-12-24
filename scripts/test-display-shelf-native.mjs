import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {lossRows,tapTarget,imperfect} from './fixtures/display-shelf-rush-driver.mjs';
const cases=JSON.parse(await readFile('vendor/learning-rogue-display-shelf/shelves.json','utf8'));
const temp=await mkdtemp(join(tmpdir(),'shelf-parity-'));
try{
 const work='scripts/build-display-shelf.sh',wasm=join(temp,'build.wasm'),again=join(temp,'next.wasm'),native=join(temp,'native');
 execFileSync('sh',[work,wasm]);execFileSync('sh',[work,again]);execFileSync('sh',[work,native],{env:{...process.env,SHELF_NATIVE:'1'}});
 const bytes=await readFile(wasm);assert.deepEqual(bytes,await readFile(again));assert.deepEqual(bytes,await readFile('public/arcade/display-shelf/core.wasm'));
 const module=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(module),[]);
 const {shelf_begin:begin,shelf_tick:tick,shelf_get:g}=(await WebAssembly.instantiate(module)).exports;
 const lines=[],expected=[];
 function state(){expected.push(Array.from({length:92},(_,i)=>g(i)).join(','));}
 function start(i,slow){lines.push('0 '+i+' '+slow);begin(i,slow);state();assert.equal(g(7),0);}
 function tap(bit,cut=0){lines.push('1 '+bit+' '+cut);assert.equal(tick(bit,cut),g(0));state();}
 function fill(a){for(let i=0;i<a.length;i++){while(g(6)!==i)tap(2);while(g(16+i)!==a[i])tap(4);}assert.deepEqual(a,Array.from({length:g(3)},(_,i)=>g(16+i)));}
 function submit(a){fill(a);tap(16);}
 function expectedGrade(a,b){
  const exact=a.filter((x,i)=>x===b[i]).length;const count=x=>Array.from({length:6},(_,j)=>a.filter(i=>i===j+1).length);
  const q=count(a),w=Array.from({length:6},(_,j)=>b.filter(i=>i===j+1).length);
  return [exact,q.reduce((s,n,i)=>s+Math.min(n,w[i]),0)-exact];
 }
 function all(n,max,repeat){let p=[[]];for(let i=0;i<n;i++)p=p.flatMap(a=>Array.from({length:max},(_,j)=>j+1).filter(x=>repeat||!a.includes(x)).map(x=>[...a,x]));return p;}
 let matchTrials=0;
 for(let i=0;i<cases.length;i++){
  const c=cases[i];start(i,1);
  assert.deepEqual(c.notes,[[g(36),g(37)],[g(42),g(43)]]);
  assert.equal(g(3),c.sockets);assert.equal(g(4),c.shapes);assert.equal(g(11),+c.repeats);
  assert.equal(all(c.sockets,c.shapes,c.repeats).filter(t=>c.probes.every((p,j)=>expectedGrade(t,p).join()===c.notes[j].join())).length,c.count);
  for(const guess of all(c.sockets,c.shapes,c.repeats)){
   if(c.probes.some(p=>p.join()===guess.join()))continue;
   start(i,1);submit(guess);assert.equal(g(7),1);const real=[g(48),g(49)];assert.deepEqual(real,expectedGrade(c.target,guess));
   assert.equal(g(0),c.target.join()===guess.join()?1:0);assert.ok(real[0]+real[1]<=c.sockets);matchTrials++;
  }
  start(i,0);submit(c.target);assert.equal(g(0),1);assert.equal(g(8),300);
 }
 start(8,1);
 for(let i=0;i<2610;i++){tap(0,1);assert.equal(g(0),0);}
 submit(imperfect);assert.deepEqual([g(48),g(49)],[1,1]);
 submit(imperfect);assert.deepEqual([g(7),g(9)],[1,4]);
 submit([2,2,4]);assert.deepEqual([g(7),g(9)],[1,5]);submit(tapTarget);
 assert.equal(g(0),1);assert.equal(g(8),280);
 start(8,1);
 lossRows.forEach(a=>submit(a));assert.equal(g(0),2);assert.equal(g(7),4);assert.equal(g(8),0);
 assert.deepEqual([g(20),g(21),g(22)],tapTarget);
 start(6,1);submit([5,5,5,5]);assert.deepEqual([g(48),g(49)],[2,0]);submit([2,5,5,6]);assert.deepEqual([g(54),g(55)],[0,4]);
 tap(32);assert.equal(g(10),1);tap(32);assert.equal(g(10),0);
 start(8,0);tap(0,1);assert.deepEqual([g(0),g(7)],[3,0]);
 const got=execFileSync(native,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:72*1024*1024}).trim().split('\n');
 assert.equal(got.length,expected.length);
 for(let i=0;i<got.length;i++)assert.equal(got[i],expected[i],'native/WASM state '+i);
 console.log('PASS '+got.length+' native/WASM states; '+matchTrials+' legal analyses vs separate multiset oracle, 9 valid clue ladders, real alternate history and failure, repeated mark double-count excluded, untimed and host deadlines.');
}finally{await rm(temp,{recursive:true,force:true});}
