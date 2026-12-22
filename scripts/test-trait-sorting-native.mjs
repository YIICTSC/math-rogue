import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {traitRoutes,traitShort} from './fixtures/trait-sorting-rush-driver.mjs';
const [bin,wasm]=process.argv.slice(2);
const core=new WebAssembly.Module(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(core),[]);
const w=new WebAssembly.Instance(core).exports;
const ts=await readFile('src/mini-games/after-school-rush/pocket/trait-sorting-desk/traitCore.ts','utf8');
const desks=JSON.parse(/^export const rooms=(.+) as const;/m.exec(ts)[1]);assert.equal(desks.length,9);
assert.equal(new Set(desks.map(t=>JSON.stringify([t.pairs,t.pool]))).size,9);
const fields=["phase","age","row","token","left","ink","event","serial","score","room","groups","assigned","valid","used","fault","inserts","checks","tray0","tray1","tray2","tag0","tag1","tag2","shared0","shared1","shared2"];
let m,d;const tape=[],all=[];
const attrs=(v,j)=>Math.floor(v/Math.pow(2,j))%2;
function observe(){
 const assigned=m.trays.map((t,i)=>t>=0?2**i:0).reduce((a,b)=>a+b,0);
 const same=m.trays.map((t,i)=>t<0||i>=d.pairs.length?0:[0,1,2].reduce((r,k)=>r+([d.pool[t],...d.pairs[i]].every(n=>attrs(n,k)===attrs(d.pool[t],k))?2**k:0),0));
 const valid=same.reduce((a,v,i)=>a+((v&2**m.tags[i])?2**i:0),0),used=m.trays.filter(x=>x>=0).reduce((a,n)=>a+2**n,0);
 return [...fields.slice(0,11).map(k=>m[k]),assigned,valid,used,m.fault,m.inserts,m.checks,...m.trays,...m.tags,...same];
}
function snap(cmd,value){
 const row=[value,...observe()];assert.deepEqual(fields.map((_,i)=>w.trait_get(i)),row.slice(1),cmd+' #'+all.length);all.push(row);tape.push(cmd);
}
function start(stage,brief,host){
 const room=brief?8:stage;d=desks[room];m={phase:0,age:0,row:0,token:0,left:brief&&!host?360:-1,ink:3,event:0,serial:0,score:0,room,groups:d.pairs.length,fault:0,inserts:0,checks:0,trays:[-1,-1,-1],tags:[0,0,0]};
 w.trait_begin(stage,+brief,+host);snap('B '+stage+' '+(+brief)+' '+(+host),0);
}
function signal(n){m.event=n;m.serial++;}
function model(k){
 if(m.phase)return 0;
 m.age++;
 if(m.left>=0){m.left--;if(m.left===0){signal(10);return m.phase=3;}}
 if(k===1||k===2){m.token=(m.token+(k===2?1:5))%6;signal(1);}
 else if(k===4||k===8){m.row=(m.row+(k===8?1:m.groups))%(m.groups+1);signal(1);}
 else if(k===32&&m.row!==m.groups){m.tags[m.row]=(m.tags[m.row]+1)%3;m.fault=0;signal(2);}
 else if(k===16){
  if(m.row===m.groups){
   const submitted=m.trays.slice(0,m.groups),labels=m.tags.slice(0,m.groups);m.checks++;
   if(submitted.some(i=>i<0))m.fault=1;
   else if(submitted.some((n,i)=>[...d.pairs[i],d.pool[n]].some(v=>attrs(v,labels[i])!==attrs(d.pool[n],labels[i]))))m.fault=2;
   else if(new Set(labels).size!==submitted.length)m.fault=3;
   else m.fault=0;
   if(m.fault){m.ink--;signal(5+m.fault);if(!m.ink)return m.phase=2;}
   else{m.score=m.groups*75+15*m.ink;signal(9);return m.phase=1;}
  }else if(m.trays[m.row]===m.token){m.trays[m.row]=-1;m.fault=0;signal(4);}
  else if(m.trays.includes(m.token))signal(5);
  else{m.trays[m.row]=m.token;m.inserts++;m.fault=0;signal(3);}
 }
 return 0;
}
function step(k){const expected=model(k),got=w.trait_tick(k);assert.equal(got,expected);snap('T '+k,got);}
function walk(attr,value,dir){for(let i=0;m[attr]!==value&&i<8;i++)step(dir);assert.equal(m[attr],value);}
function place(row,id,label){walk('row',row,8);walk('token',id,2);step(16);while(m.tags[row]!==label)step(32);assert.equal(m.trays[row],id);}
function inspect(){walk('row',m.groups,8);step(16);}
function round(list){for(const [i,[id,label]] of list.entries())place(i,id,label);walk('row',m.groups,8);assert.equal(m.checks,0);assert.equal(m.phase,0);step(16);assert.equal(m.phase,1);}
for(const [i,plan] of traitRoutes.entries()){start(i,false,false);round(plan);assert.equal(m.score,270);assert.equal(w.trait_get(12),7);}
start(0,true,false);round(traitShort);assert.equal(m.score,195);assert.equal(w.trait_get(12),3);
start(0,true,true);
place(0,2,0);walk('row',1,8);step(16);assert.equal(m.event,5);assert.equal(m.trays[1],-1);assert.equal(m.ink,3);
place(1,1,0);assert.equal(w.trait_get(12),3,'Both separate local predicates really pass');
inspect();assert.equal(m.fault,3);assert.equal(m.ink,2);assert.equal(m.phase,0);
place(0,0,2);inspect();assert.equal(m.fault,2);assert.equal(m.ink,1);
place(0,2,2);walk('row',1,8);step(32);inspect();assert.equal(m.phase,1);assert.equal(m.score,165);assert.equal(m.checks,3);
start(0,true,true);for(let i=0;i<1500;i++)step(0);assert.equal(m.left,-1);round(traitShort);
start(0,true,true);walk('row',2,8);step(16);step(16);step(16);assert.equal(m.phase,2);assert.equal(m.score,0);
start(0,true,false);for(let i=0;i<359;i++)step(0);assert.equal(m.phase,0);step(0);assert.equal(m.phase,3);
let seed=0x55ba3;for(let i=0;i<54;i++){start(i%8,i%4===0,(i&1)===0);
 for(let j=0;j<360;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  step([0,0,0,1,2,4,8,16,16,32,33,18,34,64][(seed>>>20)%14]);
 }
}
const run=spawnSync(bin,[],{encoding:'utf8',input:tape.join('\n')+'\n',maxBuffer:12e6});assert.equal(run.status,0,run.stderr);
const output=run.stdout.trim().split('\n');assert.equal(output.length,all.length);
for(let i=0;i<all.length;i++)assert.deepEqual(output[i].split(' ').map(Number),all[i],'native '+i);
console.log('PASS '+all.length+' exact independent interpreter/native/WASM frames, eight desks, inventory ownership, shared-but-duplicate trait veto, mixed-trait mismatch, explicit successful inspection and true deadlines.');
