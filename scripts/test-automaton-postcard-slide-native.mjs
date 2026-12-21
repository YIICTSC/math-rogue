import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Postcard,postcardGoal} from './fixtures/automaton-postcard-slide.mjs';
const [native,wasm]=process.argv.slice(2),mod=await WebAssembly.compile(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:{postcard_begin:boot,postcard_tick:input,postcard_get:at}}=await WebAssembly.instantiate(mod);
const commands=[],states=[];
function rec(cmd,r){commands.push(cmd);states.push([r,...Array.from({length:32},(_,i)=>at(i))].join(','));return r;}
function begin(r,t=0,host=0){boot(r,t,host);rec(`0 ${r} ${t} ${host}`,0);}
const tick=k=>rec('1 '+k,input(k)), snap=()=>Array.from({length:at(3)**2},(_,i)=>at(16+i));
function slide(a,n,k){
 const coords={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]}, delta=coords[k];if(!delta)return a;
 const blank=a.indexOf(0),x=blank%n+delta[0],y=Math.floor(blank/n)+delta[1];
 if(x<0||x>=n||y<0||y>=n)return a;
 const b=a.slice(),p=x+y*n;b[blank]=a[p];b[p]=0;return b;
}
for(let i=0;i<=8;i++){
 const short=i===8,v=short?Postcard.short:Postcard.full[i];
 begin(i,+short,+short);assert.deepEqual(snap(),v.grid);assert.equal(at(3),v.side);
 let moves=0;
 for(const k of v.route){
  const expected=slide(snap(),v.side,k);
  assert.notDeepEqual(snap(),expected);assert.equal(tick(k),++moves===v.route.length?1:0);
  assert.deepEqual(snap(),expected);
 }
 assert.deepEqual(snap(),postcardGoal(v.side));
 assert.equal(at(0),1);assert.equal(at(8),(short?130:140+i*30)-moves*4);assert.equal(tick(32),0);
}
begin(0,1,1);tick(32);assert.equal(at(9),1);tick(8);tick(2);assert.deepEqual(snap(),Postcard.short.grid,'reference does not execute moves');
tick(32);assert.equal(at(9),0);tick(8);assert.equal(at(2),7);assert.equal(at(5),1);tick(16);assert.deepEqual(snap(),Postcard.short.grid);assert.equal(at(5),0);
tick(32);for(let k=0;k<420;k++)tick(0);assert.equal(at(0),0);assert.equal(at(4),-1);tick(32);tick(8);assert.equal(tick(2),1);
begin(0,1,0);for(let k=0;k<299;k++)assert.equal(tick(0),0);assert.equal(tick(0),-1);assert.equal(at(0),3);
begin(7,0,1);assert.equal(at(4),3600);for(let k=0;k<3599;k++)tick(0);assert.equal(tick(0),-1);
let seed=611338;
for(let s=0;s<28;s++){
 begin(s%8,s%2,1);
 for(let i=0;i<490;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const k=[0,0,1,2,4,8,16,32][seed>>>29];
  const a=snap(),n=at(3),after=at(0)||at(9)?a:slide(a,n,k);tick(k);
  if(k===1||k===2||k===4||k===8)assert.deepEqual(snap(),after);
  assert.equal(at(2),snap().indexOf(0));assert.equal(new Set(snap()).size,n*n);
 }
}
const nativeResult=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(nativeResult.status,0,nativeResult.stderr);const lines=nativeResult.stdout.trim().split('\n');assert.equal(lines.length,states.length);
for(let n=0;n<states.length;n++)assert.equal(lines[n],states[n],'native/WASM difference at '+n);
console.log(`9 verified legal postcards, ${states.length} exact native/WASM transitions`);
