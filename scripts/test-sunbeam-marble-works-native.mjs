import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Marble} from './fixtures/sunbeam-marble-works.mjs';
const [bin,wasm]=process.argv.slice(2),bytes=readFileSync(wasm),unit=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(unit),[]);
const w=new WebAssembly.Instance(unit).exports,commands=[],rows=[],eventSet=new Set();
let s;
function observe(value){
 const data=Array(76).fill(0);
 data.splice(0,21,s.phase,s.room,s.entry,s.placed,s.ticks,s.balls,s.event,s.serial,s.score,s.row,s.col,+s.flying,s.cup,s.x,s.y,s.sub,s.via,s.strikes,s.turns,s.spec.goals.length,s.old);
 for(let i=0;i<35;i++)data[i+24]='.lrstc'.indexOf(s.peg[i]);
 for(let i=0;i<3;i++)data[i+64]=s.spec.goals[i]??-1;
 rows.push([value,...data]);eventSet.add(s.event);
}
function start(i,trial=0,host=0){
 const spec=trial?Marble.short:Marble.full[i]; const e=spec.lane;
 s={spec,phase:0,room:trial?-1:i,entry:e,placed:0,ticks:trial?host?-1:300:3600,balls:spec.budget,event:0,serial:0,score:0,row:-1,col:e,flying:false,cup:-1,x:e,
 y:-1,sub:0,via:0,strikes:0,turns:0,old:e,prior:0,peg:[...spec.peg.join('')]};
 commands.push('0 '+i+' '+trial+' '+host);observe(0);
}
function evolve(raw){
 if(s.phase)return 0;
 const note=e=>{s.event=e;s.serial++};
 const lose=()=>{s.phase=3;note(9);return 2;};
 if(s.ticks!==-1){s.ticks--;if(!s.ticks)return lose();}
 const v=raw&63,edge=raw>=128;
 const k=edge?v:v&(~s.prior);s.prior=edge?0:v;
 if(s.flying){
  s.sub=(s.sub+1)%6;
  if(s.sub)return 0;
  s.y++;
  if(s.y===5){
   s.flying=false;s.cup=s.x;
   const match=s.via>0&&s.cup===s.spec.goals[s.placed];
   if(match){s.placed++;note(5);}
   else{s.strikes++;note(6);}
   if(s.placed===s.spec.goals.length){
    s.phase=1;s.score=108+27*s.placed+8*s.balls-6*s.strikes;note(7);return 1;
   }
   return s.balls===0?lose():0;
  }
  const ix=s.y*7+s.x,type=s.peg[ix];
  s.old=s.x;
  const [offset,deep,stamp] = {'s':[-1,1,3],'t':[1,1,3],'c':[0,1,4],'l':[-1,0,2],'r':[1,0,2],'.':[0,0,0]}[type];
  s.x=[0,s.x+offset,6].sort((a,b)=>a-b)[1];
  if(deep){s.peg[ix]='c';s.via++;}
  if(stamp)note(stamp);
  return 0;
 }
 if(k&16){
  Object.assign(s,{balls:s.balls-1,flying:true,x:s.entry,old:s.entry,y:-1,sub:0,via:0,cup:-1});note(1);return 0;
 }
 if(k&32){
  const at=s.row*7+s.col;
  const reversed={s:'t',t:'s'}[s.peg[at]];
  if(reversed){s.peg[at]=reversed;s.turns++;note(8);}else if(s.peg[at]==='c')note(4);
  return 0;
 }
 if(k&4){s.row=Math.max(-1,s.row-1);if(s.row<0)s.col=s.entry;}
 else if(k&8)s.row=Math.min(4,s.row+1);
 else if(k&3){
  s.col=Math.min(6,Math.max(0,s.col+(k&1?-1:1)));if(s.row===-1)s.entry=s.col;
 }
 return 0;
}
function step(raw){commands.push('1 '+raw);observe(evolve(raw));}
function edge(k){step(k+128);}
function route(keys){for(const k of keys)edge(k);}
function settle(){for(let i=0;i<36;i++)step(0);assert.equal(s.flying,false);}
for(let n=-1;n<8;n++){
 start(Math.max(0,n),+(n<0),1);const r=s.spec;
 assert.equal(new Set(r.goals).size,r.goals.length);
 for(const [j,e] of r.events.entries()){
  route(e.route);
  assert.equal(s.flying,true);assert.equal(s.placed,j);
  assert.equal(r.peg.length,5);
  settle();assert.equal(s.cup,r.goals[j],r.en);assert.equal(s.via,e.contact,r.en);assert.equal(s.placed,j+1,r.en);
 }
 assert.equal(s.phase,1,r.en);assert.equal(s.score,r.score);
}
start(0,1,1);route([2,2,16]);settle();assert.equal(s.cup,4);assert.equal(s.via,0);assert.equal(s.placed,0);assert.equal(s.peg[3],'s');
start(0,1,1);edge(16);settle();assert.equal(s.cup,2);assert.equal(s.via,1);assert.equal(s.strikes,1);assert.equal(s.placed,0);
start(0,1,1);route([8,32,16,32,16,2]);assert.equal(s.turns,1);assert.equal(s.balls,2);
for(let i=0;i<36;i++)step(0);assert.equal(s.cup,4);assert.equal(s.placed,1);assert.equal(s.peg[3],'c');
edge(32);assert.equal(s.turns,1);assert.equal(s.peg[3],'c');route([4,16]);settle();assert.equal(s.cup,2);assert.equal(s.placed,2);
start(0,1);for(let i=0;i<300;i++)step(0);assert.equal(s.phase,3);
start(0,1,1);for(let i=0;i<400;i++)step(0);assert.equal(s.phase,0);
let seed=776231;
const actions=[0,0,0,1,2,4,8,16,32,129,130,132,136,144,160];
for(let run=0;run<71;run++){
 start(run%8,run%5===0?1:0,run%2);
 for(let frame=0;frame<233;frame++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;step(actions[(seed>>>15)%actions.length]);
 }
}
assert([...Array(10).keys()].every(x=>eventSet.has(x)));
const p=spawnSync(bin,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(p.status,0,p.stderr);
const out=p.stdout.trim().split('\n');assert.equal(out.length,rows.length);
for(let i=0;i<commands.length;i++){
 const [op,...args]=commands[i].split(' ').map(Number);let code=0;
 if(op===0)w.marble_begin(...args);else code=w.marble_tick(args[0]);
 assert.deepEqual([code,...Array.from({length:76},(_,n)=>w.marble_get(n))],rows[i],'WASM '+i);
 assert.deepEqual(out[i].split(',').map(Number),rows[i],'GNU native '+i);
}
console.log(JSON.stringify({states:rows.length,boards:9,bytes:bytes.length,imports:[],priorCompression:true,wrongCupAndBypass:true}));
