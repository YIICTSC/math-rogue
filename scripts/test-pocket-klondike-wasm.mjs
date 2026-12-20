import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {seeds,solutions} from './pocket-klondike-deals.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[2]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const p=(await WebAssembly.instantiate(module)).exports,r=p.kc_read;
const act=(bit)=>{p.kc_cmd(bit);return r(0);};
const unique=()=>{const c=[];for(let i=0;i<13;i++)for(let j=0;j<p.kc_len(i);j++)c.push(p.kc_card(i,j));assert.equal(c.length,52);assert.equal(new Set(c).size,52);assert(c.every(x=>x>=0&&x<52));};
const mask=(1n<<64n)-1n;
function snap(){
 let a=17n;const add=k=>{a=((a^BigInt((k+3)>>>0))*1099511628211n)&mask;};
 for(let i=0;i<18;i++)add(r(i));for(let i=0;i<7;i++)add(p.kc_hidden(i));
 for(let i=0;i<13;i++){const n=p.kc_len(i);add(n);add(p.kc_legal(i));for(let j=0;j<n;j++)add(p.kc_card(i,j));}
 return a.toString();
}
const calls=[],answers=[];
const move=bit=>{calls.push(String(bit));const phase=act(bit);answers.push(snap());return phase;};
const init=(m,trial=0,variant=0)=>{calls.push(String(-1-m)+' '+trial+' '+variant);p.kc_reset(m,trial,variant);answers.push(snap());};
const xc=i=>i>=6?i-6:i>=2?i+1:i;
function select(pile,dep=0){
 for(let k=0;k<24;k++){
  const cur=r(16),depth=r(4),lane=r(3);
  if(cur===pile&&depth===dep)return;
  if(depth>0&&cur!==pile||cur===pile&&depth>dep){move(4);continue;}
  const x=r(2),want=xc(pile),diff=(want-x+7)%7;
  if(lane&&pile<6){move(4);continue;}
  if(!lane&&pile>=6){move(8);continue;}
  if(diff){move(diff>3?1:2);continue;}
  if(cur===pile&&depth<dep){move(8);continue;}
 }
 throw Error('Cursor stuck target='+pile+' depth='+dep+' actual='+r(16)+' '+r(4));
}
function apply(f,c,t,d){
 for(let j=0;j<d;j++){select(0);move(16);}
 const src=f===11?1:6+f,dst=t>=7?2+t-7:6+t;
 select(src,c-1);move(16);assert.equal(r(5),src);
 assert.equal(p.kc_legal(dst),1,'expected independently solved target legal');
 select(dst);const turns=r(11);move(16);assert.equal(r(11),turns+1);
}
const deckKeys=[];
for(let index=0;index<solutions.length;index++){
 init(index);assert.equal(move(16),1);assert.equal(move(16),2);unique();
 assert.equal(p.kc_len(0),24);
 for(let x=0;x<7;x++){assert.equal(p.kc_len(6+x),x+1);assert.equal(p.kc_hidden(x),x);}
 deckKeys.push(Array.from({length:24},(_,i)=>p.kc_card(0,i)).join(','));
 const plan=solutions[index];for(let i=0;i<plan.length;i++){
  apply(...plan[i]);unique();if(i===5&&index===0){
   assert.equal(p.kc_dump(),1);
   const bytes=new Uint8Array(p.memory.buffer,p.kc_data(),p.kc_saved()),saved=bytes.slice(),a=snap();
   bytes[33]=bytes[32];assert.equal(p.kc_restore(),0,'corrupt duplicate card fails without losing current game');
   assert.equal(snap(),a);bytes.set(saved);
   const independent=(await WebAssembly.instantiate(module)).exports;independent.kc_reset(0,0,0);
   new Uint8Array(independent.memory.buffer,independent.kc_data(),independent.kc_saved()).set(saved);
   assert.equal(independent.kc_restore(),1,'a genuine ongoing game survives fresh core');
   for(let p1=0;p1<13;p1++)for(let j=0;j<independent.kc_len(p1);j++)assert.equal(independent.kc_card(p1,j),p.kc_card(p1,j));
   assert.equal(independent.kc_read(11),r(11));
  }
 }
 assert.equal(r(0),4);assert.equal(r(14),52);assert.equal(r(8),0);assert.equal(r(13),21);
}
assert.equal(new Set(deckKeys).size,seeds.length);
for(const variant of [0,1]){
 init(0,1,variant);assert.equal(move(16),2);unique();assert.equal(r(14),46);
 const l=variant?9:6,rr=variant?11:8;
 select(l);move(16);select(rr);assert.equal(p.kc_legal(rr),0);move(16);assert.equal(r(9),6);assert.equal(r(8),0);assert.equal(r(11),0);move(32);
 select(0);move(16);assert.equal(r(8),0,'empty stock is not a real move');
 select(l);move(16);select(l+1);assert.equal(p.kc_legal(l+1),1);move(16);assert.equal(r(8),1);assert.equal(r(13),1);
 select(l);move(32);assert.equal(r(14),47);
 select(rr);move(16);select(rr+1);move(16);assert.equal(r(13),2);
 select(rr);move(32);select(rr+1);move(32);select(l+1);move(32);move(32);select(rr+1);move(32);
 assert.equal(r(14),52);assert.equal(r(0),4);assert.equal(p.kc_dump(),0);unique();
}
if(process.argv[3]){
 const check=spawnSync(process.argv[3],[],{input:calls.join('\n')+'\n',encoding:'utf8',maxBuffer:4e6});
 assert.equal(check.status,0,check.stderr);
 assert.deepEqual(check.stdout.trimEnd().split('\n'),answers,'every move matches the independently compiled native state');
}
console.log('PASS 16 distinct full 52-card deals, both short tableaux, corruption refusal + true cross-instance resume, '+answers.length+' native/WASM states');
