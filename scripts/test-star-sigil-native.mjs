import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {plans} from './fixtures/star-sigil-atelier-driver.mjs';
const [native,wasm]=process.argv.slice(2);
const m=await WebAssembly.instantiate(await readFile(wasm),{}),w=m.instance.exports;
const names=['phase','age','stage','short','host','mode','shape','size','rot','x','y','ink','maxInk','stamped','correct','extra','total','score','reason','count','undo','previewAdd','previewExtra','placedMask'];
const commands=[], expected=[];let s,history,target,drawing,preview;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
function shapeSet([shape,r,rot,x,y]){
 const nodes=[
 [[-r,-r],[r,-r],[r,r],[-r,r],[-r,-r]],
 [[0,-r],[r,r],[-r,r],[0,-r]],
 [[0,-r],[r,0],[0,r],[-r,0],[0,-r]],
 [[-r,0],[r,0]],
 [[-r,-r],[-r,r],[r,r]]
 ][shape].map(([a,b])=>{const v=[[a,b],[-b,a],[-a,-b],[b,-a]][rot];return [x+v[0],y+v[1]];});
 const cells=new Set();
 for(let i=1;i<nodes.length;i++){const [ax,ay]=nodes[i-1],[bx,by]=nodes[i],dx=bx-ax,dy=by-ay,n=Math.max(Math.abs(dx),Math.abs(dy));
  for(let step=0;step<=n;step++){
   const round=v=>Math.sign(v)*Math.floor(Math.abs(v)+.5);
   const cx=ax+round(dx*step/n),cy=ay+round(dy*step/n);assert.ok(cx>=0&&cx<13&&cy>=0&&cy<13);cells.add(cy*13+cx);
  }
 }return cells;
}
function union(parts){const a=new Set();for(const p of parts)for(const c of shapeSet(p))a.add(c);return a;}
const rows=set=>Array.from({length:13},(_,y)=>Array.from(set).filter(v=>Math.floor(v/13)===y).reduce((m,v)=>m|(1<<(v%13)),0));
const diff=(a,b)=>Array.from(a).filter(v=>!b.has(v)).length;
function resetDraft(){Object.assign(s,{mode:0,shape:0,size:2,rot:0,x:6,y:6});}
function recompute(){
 drawing=union(history);preview=s.mode===4?new Set():shapeSet([s.shape,s.size,s.rot,s.x,s.y]);
 Object.assign(s,{stamped:history.length,total:target.size,correct:drawing.size-diff(drawing,target),extra:diff(drawing,target),previewAdd:diff(preview,drawing),previewExtra:diff(preview,target),placedMask:rows(drawing).reduce((a,r,i)=>r?a|(1<<i):a,0)});
}
function snapshot(){const values=Array(77).fill(-1);names.forEach((n,i)=>values[i]=s[n]);for(const [a,o] of [[target,32],[drawing,48],[preview,64]])rows(a).forEach((r,i)=>values[o+i]=r);return values;}
function compare(){const a=Array.from({length:77},(_,i)=>w.sigil_get(i)),b=snapshot();assert.deepEqual(a,b,'WASM/reference divergence at '+commands.length);expected.push(b.join(','));}
function begin(stage,short,host){
 stage=clamp(stage,0,7);s=Object.fromEntries(names.map(k=>[k,0]));const p=plans[short?8:stage];history=[];target=union(p);
 Object.assign(s,{stage,short:+!!short,host:+!!host,count:p.length,ink:p.length+2,maxInk:p.length+2});resetDraft();recompute();
 commands.push('b '+[stage,short,host].join(' '));w.sigil_begin(stage,short,host);compare();
}
function model(edge){
 if(s.phase)return;edge&=63;s.age++;
 if(edge&32)s.mode=(s.mode+1)%(history.length?5:4);
 let inc=edge&6?1:edge&9?-1:0;
 if(s.mode===0){if(edge&1)s.x=clamp(s.x-1,3,9);else if(edge&2)s.x=clamp(s.x+1,3,9);else if(edge&4)s.y=clamp(s.y-1,3,9);else if(edge&8)s.y=clamp(s.y+1,3,9);}
 else if(s.mode===1)s.shape=(s.shape+5+inc)%5;
 else if(s.mode===2)s.size=clamp(s.size+inc,1,3);
 else if(s.mode===3)s.rot=(s.rot+4+inc)%4;
 if(edge&16){
  if(s.mode===4&&history.length){history=history.slice(0,-1);s.undo++;s.ink--;resetDraft();}
  else if(s.mode!==4&&s.ink>0&&history.length<8){history=history.concat([[s.shape,s.size,s.rot,s.x,s.y]]);s.ink--;resetDraft();}
 }
 recompute();if(history.length&&s.correct===s.total&&!s.extra){s.phase=1;s.score=100+7*s.total+50*s.ink;}
 else if(!s.ink){s.phase=2;s.reason=1;}
}
function step(held=0,edge=held,n=1){for(let i=0;i<n;i++){const k=i?0:edge;model(k);commands.push('t '+held+' '+k);assert.equal(w.sigil_tick(held,k),s.phase);compare();}}
function mode(n){for(let i=0;i<6&&s.mode!==n;i++)step(32);assert.equal(s.mode,n);}
function delta(k,to,inc,dec){for(let i=0;i<10&&s[k]!==to;i++)step(s[k]<to?inc:dec);assert.equal(s[k],to);}
function draft([shape,size,rot,x,y]){mode(0);delta('x',x,2,1);delta('y',y,8,4);if(s.shape!==shape){mode(1);delta('shape',shape,2,1);}if(s.size!==size){mode(2);delta('size',size,4,8);}if(s.rot!==rot){mode(3);delta('rot',rot,2,1);}}
function stamp(p){draft(p);step(16);}
function win(stage,short,late=0,reverse=false){begin(stage,short,1);if(late)step(0,0,late);const parts=[...plans[short?8:stage]];if(reverse)parts.reverse();for(let i=0;i<parts.length;i++){assert.equal(s.phase,0,'redundant target part at '+stage+'/'+i);draft(parts[i]);assert.equal(s.phase,0,'preview cannot finish');step(16);}assert.equal(s.phase,1);assert.equal(s.correct,s.total);assert.equal(s.extra,0);assert.equal(s.ink,2);assert.equal(s.stamped,parts.length);assert.ok(s.score>0);return s.age;}
for(let stage=0;stage<8;stage++){win(stage,0);win(stage,0,0,true);}
assert.ok(win(0,1)<600);assert.ok(win(0,1,1200)>1200);
begin(0,1,1);draft(plans[8][0]);assert.equal(s.correct,0);assert.equal(s.stamped,0);assert.ok(s.previewAdd>0);assert.equal(s.ink,4);
stamp(plans[8][0]);assert.equal(s.phase,0);assert.ok(s.correct>0&&s.correct<s.total);const first=rows(drawing);
stamp(plans[8][0]);assert.equal(s.phase,0);assert.deepEqual(rows(drawing),first);assert.equal(s.ink,2);
begin(0,1,1);stamp([4,1,0,3,3]);assert.ok(s.extra>0);mode(4);step(16);assert.equal(s.undo,1);assert.equal(s.stamped,0);assert.equal(s.correct,0);assert.equal(s.extra,0);assert.equal(s.ink,2);
stamp(plans[8][0]);stamp(plans[8][1]);assert.equal(s.phase,1);assert.equal(s.ink,0);
begin(0,1,1);while(!s.phase)step(16);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.ink,0);const frozen=snapshot();step(32,32,10);assert.deepEqual(snapshot(),frozen);
let rng=0x2172ccee;const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
for(let i=0;i<72;i++){begin(i%8,i%3===0?1:0,i%2);for(let j=0;j<240;j++){let k=rand()%10;let edge=[0,1,2,4,8,16,32,32,0,0][k];step(edge,edge);}}
const n=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:48*1024*1024});assert.equal(n.status,0,n.stderr);
assert.deepEqual(n.stdout.trim().split('\n'),expected,'native differs');
console.log('Verified',commands.length,'states × 77 fields (24 state fields + 39 cell masks + reserved bounds), full8 both orders, true preview/undo/ink loss, short late Jikkuri');
