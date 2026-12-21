import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Glaze} from './fixtures/glaze-stamp-guild.mjs';
const [binary,wasm]=process.argv.slice(2);
const bytes=readFileSync(wasm);const wmodule=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(wmodule),[]);
const w=new WebAssembly.Instance(wmodule).exports, cmd=[], rows=[];
let expected,events=new Set();
const observable=(result=0)=>{
 const v=Array(76).fill(0),s=expected;
 v.splice(0,15,s.phase,s.room,s.pos,s.stamps,s.ticks,s.moves,s.event,s.serial,s.score,s.locks,s.guide,s.armed,s.glints,s.r.goals.length,s.recent);
 for(let i=0;i<25;i++)v[i+16]=+s.b[i];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)v[48+3*i+j]=s.r.goals[i]?.[j]??-1;
 rows.push([result,...v]);events.add(s.event);
};
function begin(n,t=0,h=0){
 const r=t?Glaze.short:Glaze.full[n];
 expected={r,pos:r.pos,b:r.board.split(''),phase:0,room:t?-1:n,stamps:0,ticks:t?(h?-1:300):3600,moves:r.credit,event:0,serial:0,score:0,locks:0,guide:0,armed:0,glints:0,recent:0,pressed:0};
 cmd.push('0 '+n+' '+t+' '+h);observable();
}
function rules(raw){
 const s=expected, emit=x=>{s.event=x;s.serial++};
 if(s.phase)return 0;
 if(s.ticks>0&&!--s.ticks){s.phase=3;emit(8);return 2;}
 const bits=raw&63, pulse=!!(raw&128);
 const k=pulse?bits:bits&~s.pressed;s.pressed=pulse?0:bits;
 if(k&16){s.guide=1-s.guide;s.armed=0;emit(7);return 0;}
 if(k&32){
  if(s.guide){s.guide=0;emit(7);return 0;}
  if((1<<s.pos)&s.locks){emit(6);return 0;}
  s.armed=1-s.armed;emit(1);return 0;
 }
 const delta=k&1?[-1,0]:k&2?[1,0]:k&4?[0,-1]:k&8?[0,1]:null;
 if(!delta)return 0;
 s.guide=0;
 const x=s.pos%5+delta[0],y=Math.floor(s.pos/5)+delta[1];
 if(Math.min(x,y)<0||Math.max(x,y)>4)return 0;
 const p=s.pos,q=y*5+x;
 if(!s.armed){s.pos=q;s.recent=0;return 0;}
 s.armed=0;
 if(((1<<p)|(1<<q))&s.locks){emit(6);return 0;}
 if(s.b[p]===s.b[q]){emit(2);return 0;}
 const changed=(1<<p)|(1<<q), previous=s.b.slice();
 [s.b[p],s.b[q]]=[s.b[q],s.b[p]];
 const [target,axis,want]=s.r.goals[s.stamps];
 let made=0,fired=0;
 for(const d of [0,1])for(let l=0;l<5;l++){
  const ids=Array.from({length:5},(_,i)=>d?i*5+l:l*5+i);
  const str=ids.map(i=>s.b[i]).join('');
  for(const match of str.matchAll(/(.)\1{2,}/g)){
   const run=ids.slice(match.index,match.index+match[0].length);
   const group=run.reduce((mask,i)=>mask|(1<<i),0);
   if(group&changed)made|=group;
  }
 }
 // Find contiguous run including the target, containing the changed tile and
 // incident same-colour triples, independently from the production ray step.
 fired=0;
 for(const moved of [p,q]){
  if(+s.b[moved]!==want)continue;
  const indices=[];
  for(let j=0;j<5;j++)indices.push(axis?j*5+moved%5:Math.floor(moved/5)*5+j);
  const serial=indices.map(i=>s.b[i]).join('');
  for(const match of serial.matchAll(new RegExp(String(want)+'{3,}','g'))){
   const run=indices.slice(match.index,match.index+match[0].length);
   if(run.includes(target)&&run.includes(moved))fired=run.reduce((mask,i)=>mask|(1<<i),0);
  }
 }
 if(!made){s.b=previous;emit(2);return 0;}
 s.moves--;s.recent=made;
 if(fired){
  s.locks|=fired;s.stamps++;emit(4);
  if(s.stamps===s.r.goals.length){s.phase=1;s.score=130+25*s.stamps+9*s.moves-7*s.glints;emit(5);return 1;}
 }else{s.glints++;emit(3);}
 if(!s.moves){s.phase=3;emit(8);return 2;}
 return 0;
}
function step(raw){cmd.push('1 '+raw);observable(rules(raw));}
function key(k){step(k);step(0);}
function seq(list){for(const k of list)key(k);}
for(let i=-1;i<8;i++){
 begin(Math.max(0,i),+(i<0),+(i<0));const {r}=expected;
 for(let j=0;j<25;j++){
  const b=r.board;assert(!(j%5<3&&b[j]===b[j+1]&&b[j]===b[j+2]));assert(!(j<15&&b[j]===b[j+5]&&b[j]===b[j+10]));
 }
 seq(r.route);
 assert.equal(expected.phase,1,'literal route '+i);assert.equal(expected.stamps,r.goals.length);assert.equal(expected.score,r.score);
}
begin(0,1,1);seq([1,8,32,8]);assert.equal(expected.pos,12);assert.equal(expected.b[7],expected.b[12]);assert.equal(expected.b[2],expected.b[12]);
assert.equal(expected.glints,1);assert.equal(expected.stamps,0);assert.equal(expected.score,0);assert.equal(expected.locks,0);
begin(0,1,1);seq([32,4,1,8]);assert.equal(expected.stamps,1);assert.equal(expected.locks,448);
const locked=expected.b.join('');seq([32,4]);assert.equal(expected.b.join(''),locked);assert.equal(expected.moves,2);assert.equal(expected.event,6);
seq([32,8]);assert.equal(expected.phase,1);assert.equal(expected.score,189);
begin(0,1,0);for(let j=0;j<301;j++)step(0);assert.equal(expected.phase,3);
begin(0,1,1);for(let j=0;j<420;j++)step(0);assert.equal(expected.phase,0);assert.equal(expected.ticks,-1);
begin(0,0,1);step(130);step(130);assert.equal(expected.pos,8,'two adjacent application packets both move');
begin(0,0,1);step(2);step(2);assert.equal(expected.pos,7,'held native button still moves only once');
let seed=104112;const inputs=[0,0,0,1,2,4,8,16,32,5,6,9,10,32,32,0,130,130,160,136];
for(let i=0;i<68;i++){
 begin(i%8,i%5===0?1:0,i%2);
 for(let j=0;j<236;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;step(inputs[(seed>>>16)%inputs.length]);}
}
assert([...Array(9).keys()].every(x=>events.has(x)));
const actual=spawnSync(binary,{input:cmd.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(actual.status,0,actual.stderr);const native=actual.stdout.trim().split('\n');assert.equal(native.length,rows.length);
for(let i=0;i<cmd.length;i++){
 const [op,...args]=cmd[i].split(' ').map(Number);let out=0;
 if(op===0)w.glaze_begin(...args);else out=w.glaze_tick(args[0]);
 const wasmRow=[out,...Array.from({length:76},(_,j)=>w.glaze_get(j))];
 assert.deepEqual(wasmRow,rows[i],'WASM vs oracle '+i);
 assert.deepEqual(native[i].split(',').map(Number),rows[i],'native vs oracle '+i);
}
console.log(JSON.stringify({exactStates:rows.length,rooms:9,frozenRouteVerified:true,wrongAxisVerified:true,bytes:bytes.length,imports:[]}));
