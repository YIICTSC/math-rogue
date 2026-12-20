import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {microOpen,microRelease,microPrepareSecond} from './fixtures/microtd-garden-trial.mjs';

const [file,native,source]=process.argv.slice(2);
const s=readFileSync(source,'utf8').split('\n');
assert.match(s.slice(0,14).join('\n'),/Miloslav "drummyfish" Ciz, 2018, license: CC0/);
const start=s.findIndex(line=>/^\s*void gameMenuConfirm\(\)/.test(line));
const end=s.findIndex((line,i)=>i>start&&/^\s*MainMenuItem getMainMenuItem\(/.test(line));
assert.ok(start>0&&end>start&&end-start<100,'scoped functions in the exact source');
const upstream=s.slice(start,end).join('\n');
console.log('Primary source exact physical scoped lines: '+(start+1)+'–'+end);
assert.match(upstream,/mMoney >= cost/);
assert.match(upstream,/mMoney -= cost/);
assert.match(upstream,/mState = STATE_PLAYING_WAVE/);
assert.match(upstream,/tt.mPrice > mMoney/);
assert.match(upstream,/mMoney -= tt.mPrice/);
assert.match(upstream,/mPlayground.setTile\(mCursor,Tile\(TILE_TOWER/);
const w=await WebAssembly.compile(readFileSync(file));
assert.deepEqual(WebAssembly.Module.imports(w),[]);
const c=(await WebAssembly.instantiate(w,{})).exports,r=c.mt_read;
const log=[],result=[];
function line(){
 const arr=Array.from({length:31},(_,i)=>r(i));
 for(let i=0;i<84;++i)for(let j=0;j<5;++j)arr.push(c.mt_cell(i,j));
 for(let i=0;i<13;++i)for(let j=0;j<8;++j)arr.push(c.mt_ink(i,j));
 return arr.join(' ');
}
function call(...command){
 const [op,a,b,d]=command;
 if(op===0)c.mt_reset(a,b,d);
 if(op===1)c.mt_input(a);
 if(op===2)c.mt_clock(a);
 if(op===3)c.mt_clear();
 if(op===4)c.mt_pace(a);
 log.push(command.join(' '));result.push(line());
}
const key=bit=>{call(1,bit);call(1,0);};
const keys=bits=>bits.forEach(key);
function wait(target,max=700){
 for(let i=0;i<max&&r(0)!==target&&r(0)!==5&&r(0)!==6;i++)call(2,20);
 assert.equal(r(0),target,'phase after wave, stage '+r(1)+' wave '+r(8)+' tag '+r(16)+' defense '+r(7)+' score '+r(14));
}
function move(x,y){
 while(r(4)<x)key(2);while(r(4)>x)key(1);while(r(5)<y)key(8);while(r(5)>y)key(4);
}
function place(x,y,t){
 move(x,y);key(16);for(let j=0;j<t;++j)key(2);key(16);
}
function launch(){keys(microRelease);assert.equal(r(0),3);}
const hex=()=>new Array(84).fill(0).map((_,i)=>c.mt_cell(i,1)).join('');
// All original routes are continuous, bounded, and unique.
const routes=new Set();
for(let stage=0;stage<6;++stage){
 call(0,6,0,0);for(let i=0;i<stage;++i)key(2);key(16);
 const q=Array.from({length:r(21)},(_,i)=>[c.mt_path(i,0),c.mt_path(i,1)]);
 assert.equal(q[0][0],0);assert.equal(q.at(-1)[0],13);
 assert.ok(q.length>=14&&q.length<32);assert.equal(new Set(q.map(a=>''+a)).size,q.length);
 for(let i=1;i<q.length;++i)assert.equal(Math.abs(q[i][0]-q[i-1][0])+Math.abs(q[i][1]-q[i-1][1]),1);
 routes.add(JSON.stringify(q));
}
assert.equal(routes.size,6);
// Table check: each priced action only changes budget/cell after passing its guard.
call(0,0,0,1);const old=r(6);move(3,2);keys([16,16]);
assert.equal(r(0),2);assert.equal(r(6),old);assert.equal(r(13),0);
key(32);move(3,1);keys([16,16]);
assert.equal(r(6),old-4);assert.equal(r(13),1);assert.equal(r(15),0);
keys([16,16]);assert.equal(r(13),1);assert.equal(r(6),old-4);key(32);
keys([16,2,2,2,16]);assert.equal(c.mt_cell(17,2),1);assert.equal(r(6),old-7);
key(16);assert.equal(r(6),old-7);key(2);key(16);
assert.equal(c.mt_cell(17,3),1);assert.equal(r(6),0);assert.equal(r(25),10);key(32);
place(7,1,2);assert.equal(r(13),1);assert.equal(r(6),0);
assert.equal(r(20),0);assert.equal(r(15),0);key(32);
// Untouched, steering/menu and placement-only cannot qualify at timeout.
for(const mode of [0,1,2]){
 call(0,0,0,1);
 if(mode===1)keys([2,1,16,32]);
 if(mode===2)keys([16,16]);
 call(2,26000);assert.equal(r(0),6);assert.equal(r(15),0);
}
call(0,0,0,1);launch();wait(5);assert.equal(r(15),0);assert.equal(r(13),0);
// Genuine short: actual placement, released wave, catches, and independent clear.
call(0,0,0,1);keys(microOpen);
assert.equal(r(13),2);assert.equal(r(6),2);assert.equal(r(15),0);launch();
wait(1);assert.ok(r(16)>0);assert.equal(r(15),1);assert.equal(r(8),1);assert.equal(r(2),0);
keys(microPrepareSecond);assert.equal(c.mt_cell(17,2),1);
launch();wait(4);assert.ok(r(16)>=10);assert.ok(r(18)>0);assert.equal(r(2),0);
console.log('PASS short clear; idle, placement-only, menu-only, no-fund, occupied and empty-wave checks');
function plannedBuild(){
 const points=Array.from({length:r(21)},(_,i)=>[c.mt_path(i,0),c.mt_path(i,1)]);
 while(r(6)>=4&&r(13)<38){
  const options=[];
  for(let y=0;y<6;++y)for(let x=0;x<14;++x){
   const i=y*14+x;if(c.mt_cell(i,0)||c.mt_cell(i,1))continue;
   let quality=0;
   for(let j=0;j<points.length;++j){
    const [ax,ay]=points[j],dx=ax-x,dy=ay-y;if(dx*dx+dy*dy>4.6)continue;
    let cover=0;
    for(let k=0;k<84;++k){if(!c.mt_cell(k,1))continue;const dx=ax-k%14,dy=ay-Math.floor(k/14);if(dx*dx+dy*dy<=5)++cover;}
    quality+=(1.35-j/(points.length*3))/(1+cover*.55);
   }
   options.push({x,y,quality});
  }
  options.sort((a,b)=>b.quality-a.quality);
  if(!options.length||options[0].quality<=0)break;
  const {x,y}=options[0];place(x,y,r(6)>=6&&r(13)%4===2?2:0);
 }
}
call(0,0,0,0);key(16);
for(let stage=0;stage<6;stage++){
 const limit=r(9);assert.equal(r(1),stage);
 for(let i=1;i<=limit;i++){
  const before=hex();plannedBuild();assert.notEqual(hex(),before);
  launch();
  wait(i===limit?4:1);
 }
 assert.equal(r(2),stage+1);assert.ok(r(15));assert.ok(r(14)>0);
 key(16);
}
assert.equal(r(0),7);key(32);call(4,1);assert.equal(r(3),1);
assert.equal(r(2),6);key(2);key(16);assert.equal(r(0),1);assert.equal(r(1),0);
// Whole-program exact native/WASM equivalence after each real user event or 20ms motion step.
const run=spawnSync(native,{input:log.join('\n')+'\n',maxBuffer:48*1024*1024,encoding:'utf8'});
assert.equal(run.status,0,run.stderr);
const actual=run.stdout.trimEnd().split('\n');assert.equal(actual.length,result.length);
for(let i=0;i<actual.length;++i)assert.equal(actual[i],result[i],'native/WASM divergence at '+i);
console.log('PASS 6 unique full districts and complete progression; '+actual.length+' native/WASM equivalent input and timing states');
