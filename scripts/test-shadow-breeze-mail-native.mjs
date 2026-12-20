import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {steering} from './fixtures/shadow-breeze-mail-plan.mjs';
const [exe,wasm,up]=process.argv.slice(2), root='public/arcade/shadow-breeze-mail/';
const rules=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(rules),[]);
const q=(await WebAssembly.instantiate(rules)).exports;
const sent=[],log=[];
function frame(){return Array.from({length:21},(_,i)=>q.sr_get(i));}
function go(cmd,a=0,b=0){
 sent.push([cmd,a,b].join(' '));
 if(cmd==='S')q.sr_begin(a,b);else if(cmd==='T')q.sr_tick(a);else if(cmd==='X')q.sr_cancel();
 const s=frame();log.push(cmd==='M'?String(q.sr_mark(a,b)):s.join(','));return s;
}
const marks=()=>Array.from({length:q.sr_get(15)},(_,i)=>Array.from({length:6},(_,j)=>{go('M',i,j);return q.sr_mark(i,j);}));
const draw=(skip=new Set())=>{
 const m=marks();let seen=0,s=frame();
 for(let t=1;t<=s[18]&&s[0]===0;t++){s=go('T',steering(m,t,skip));if(s[5]>0)seen=s[5];}
 return [s,seen,m];
};
let s=go('S',0,1);s=go('T',32);assert.equal(s[3],1);assert.equal(s[6],1);
 s=go('T',16);assert.equal(s[3],1);assert.equal(s[7],0,'airborne courier cannot duck');
 for(let t=0;t<29;t++)s=go('T',0);
 assert.equal(s[3],0);s=go('T',16);assert.equal(s[3],2);assert.equal(s[7],1);
 s=go('T',32);assert.equal(s[3],2);assert.equal(s[6],1,'crouching courier does not enter both poses');
 assert.equal(s[5],0,'empty gestures do not count as a clean dodge');
const paths=new Set();
for(const trial of [0,1])for(let i=0;i<(trial?1:8);i++){
 go('S',i,trial);const [done,count,m]=draw();
 assert(done[0]===1&&done[1]===done[18],JSON.stringify({trial,i,done}));
 assert.equal(count,m.filter(p=>p[1]!==3).length);assert.equal(done[8],0);
 assert(done[4]===128&&done[6]>0&&done[7]>0&&done[9]>0&&done[13]>0&&done[19]>0);
 const tag=JSON.stringify(m.map(x=>x[3]));assert(!paths.has(tag));paths.add(tag);
 assert.deepEqual(go('T',32),done,'terminal win does not run or score twice');
}
go('S',0,1);const [mix]=draw(new Set([0,1]));
 assert.equal(mix[0],1,'perfect route is not required after a refill');
 assert(mix[8]>0&&mix[9]===1&&mix[4]===128&&mix[5]===3,'two deliberate impacts, actual refill and three recovered gates');
let trace=go('S',0,1);
while(trace[1]<88)trace=go('T',0);assert.equal(trace[5],0);assert.equal(128-trace[4],trace[8]*4);
const before=trace;
while(trace[1]<153)trace=go('T',0);assert.equal(before[4]-trace[4],(trace[8]-before[8])*2);
while(trace[1]<220)trace=go('T',0);assert.equal(trace[9],1);assert.equal(trace[4],128);
while(trace[0]===0)trace=go('T',0);assert.equal(trace[0],3);assert.equal(trace[5],0);assert.equal(trace[1],450);
for(let i=0,n=43;i<2500;i++){
 if(i%81===0)go('S',i%8,i%3===0?1:0);
 n=(Math.imul(n,1664525)+1013904223)>>>0;go('T',n>>>26);if(i%71===0)go('X');
}
const proc=spawnSync(exe,[],{input:sent.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(proc.status,0,proc.stderr);assert.deepEqual(proc.stdout.trimEnd().split('\n'),log);
assert.deepEqual(await readFile(root+'COPYING.txt'),await readFile(up+'/license.txt'));
const note=await readFile(root+'SOURCE.txt','utf8');
for(const x of ['TEAM a.r.g.','10518018f08458376445b1af8355561918d66a9f','L140-L159','L179-L222','No original ROM'])assert(note.includes(x));
console.log('PASS Shadow Breeze Mail '+log.length+' exact native/WASM frames; all 8 routes + short; exclusive input, different contact cost, real refill, positive and non-qualified completion');
