import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const [native,wasm,upstream]=process.argv.slice(2);
assert(native&&wasm,'Provide native harness and portable core');
const m=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(m),[]);
const h=new WebAssembly.Instance(m).exports,solutions=JSON.parse(readFileSync('scripts/fixtures/pocket-montana-solutions.json'));
const U=1,L=2,D=4,R=8,A=16,B=32,gap=98,rows=[],commands=[];
const all=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const g=i=>h.mt_get(i),cells=()=>all(52,h.mt_card);
function send(kind,a,b=0,c=0,d=0){
 commands.push([kind,a,b,c,d].join(' '));
 if(kind==='r')h.mt_start(a,b,c,d);else h.mt_press(a);
 rows.push([...all(12,h.mt_get),...cells(),...all(52,h.mt_hint)].join(',')+',');
}
const tap=x=>send('p',x);
function visit(slot){
 while(Math.floor(g(3)/13)<Math.floor(slot/13))tap(D);
 while(Math.floor(g(3)/13)>Math.floor(slot/13))tap(U);
 while(g(3)%13<slot%13)tap(R);
 while(g(3)%13>slot%13)tap(L);
}
function distinct(){
 const b=cells();assert.equal(b.filter(x=>x===gap).length,4);
 const c=b.filter(x=>x!==gap);assert.equal(new Set(c).size,48);assert(!c.some(i=>i%13===0));
 const suits=all(4,n=>c.filter(i=>Math.floor(i/13)===n).length);
 assert.deepEqual(suits,[12,12,12,12]);
}
function solve(f){
 assert.equal(g(3),f.start);
 for(const [p,q] of f.moves){
  visit(p);const card=h.mt_card(p),prior=g(4);
  assert.equal(h.mt_card(q),gap);
  tap(A);
  assert.equal(g(8),p);assert.equal(g(9),q);
  assert.equal(h.mt_card(q),card);assert.equal(h.mt_card(p),gap);assert.equal(g(4),prior+1);
 }
 assert.equal(g(2),1);assert.equal(g(7),48);distinct();
}
send('r',2,0,45,1);
assert.equal(g(7),36);assert.equal(g(10),6);
const original=cells();tap(B);assert.deepEqual(cells(),original,'Rush retains its authored deck');
tap(A);assert.equal(g(9),0,'any 2 may enter the first-column gap');
visit(13);tap(A);
assert.equal(g(4),1,'a two cannot move into the gap following a king');assert.equal(g(6),1);
assert.equal(h.mt_hint(38),1);assert.equal(h.mt_hint(51),0,'a fourth rank waits for its genuine predecessor');
tap(A);assert.equal(g(6),0);visit(38);tap(A);visit(51);tap(A);assert.equal(g(2),1);
for(const f of solutions){send('r',0,f.id-1,1,1);solve(f);}
send('r',2,5,123,1);solve(solutions[0]); // same representative board even with another seed or index.
send('r',0,0,1,0);visit(13);tap(A);assert.equal(g(6),0,'hints disabled');
send('r',1,0,69,3);distinct();assert.equal(g(5),3);
const originalDeck=cells();tap(B);distinct();assert.notDeepEqual(cells(),originalDeck);assert.equal(g(5),2);
tap(B);distinct();assert.equal(g(5),1);
tap(B);assert.equal(g(5),0);assert.equal(g(2),2,'three deals: original, two reshuffles');
send('r',1,0,11,1);distinct();assert.equal(g(5),-1);
for(let i=0;i<9;i++){tap(B);distinct();assert.equal(g(5),-1);assert.equal(g(2),0);}
let seed=78902;
for(let id=1;id<=70;id++){
 send('r',1,0,id,id%4);
 const b=cells();
 const anchors=b.map((_,i)=>i).filter(i=>{
   const row=Math.floor(i/13)*13,first=b[row];return first!==gap&&first%13===1
     && b.slice(row,i+1).every((v,j)=>v===first+j);
 });
 tap(B);distinct();for(const i of anchors)assert.equal(h.mt_card(i),b[i],'preserve correct prefix on redeal');
 for(let j=0;j<22;j++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;tap(1<<((seed>>>24)%6));
  assert(g(3)>=0&&g(3)<52);distinct();
 }
}
const p=spawnSync(native,{encoding:'utf8',input:commands.join('\n')+'\n',timeout:20000,maxBuffer:18000000});
assert.equal(p.status,0,p.stderr);const actual=p.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],rows[i],commands[i]+' #'+i);
if(upstream){
 const manifest=JSON.parse(readFileSync('vendor/montana/UPSTREAM.json','utf8'));
 const src=readFileSync(join(upstream,manifest.source.path),'utf8').split('\n');
 assert.equal(src.slice(manifest.source.firstLine-1,manifest.source.lastLine).join('\n')+'\n',readFileSync('vendor/montana/move.inc','utf8'));
 console.log('PASS byte-exact original Montana movement (no assets included)');
}
console.log(`PASS original card movement, all six authored boards, classic hints and reshuffle rules, ${rows.length} native/WASM states`);
