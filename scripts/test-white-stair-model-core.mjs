import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const bytes=process.env.STAIR_WASM?Buffer.from(process.env.STAIR_WASM,'base64'):readFileSync(process.argv[2]??'public/arcade/white-stair-model-room/core.wasm');
const w=new WebAssembly.Module(bytes), e=new WebAssembly.Instance(w,{}).exports;
assert.deepEqual(WebAssembly.Module.imports(w),[]);
const rooms=[
[[0,1,2,1,2,2,3],[0,0,1,0,1,0,0],1,2,2,4,4,[[2,2],[5,2],[6,3]]],
[[3,2,1,2,2,1,0],[0,0,0,1,1,0,0],5,3,2,4,4,[[4,2],[2,2],[0,3]]],
[[1,1,2,2,1,2,2],[0,2,1,0,2,0,0],0,1,1,4,4,[[1,2],[4,2],[6,2]]],
[[2,2,2,3,2,3,3],[0,0,2,0,2,1,0],1,4,2,5,4,[[2,3],[5,3],[6,3]]],
[[1,1,2,1,2,1,2],[0,2,1,0,1,2,0],0,5,1,5,5,[[1,2],[3,2],[5,2]]],
[[1,1,2,1,2,1,2],[0,2,0,2,0,2,0],0,3,1,5,5,[[1,2],[3,2],[6,2]]],
[[0,1,0,1,0,1,2],[0,0,3,1,3,0,0],1,2,2,4,4,[[2,1],[4,1],[6,2]]],
[[3,2,3,2,3,2,2],[0,2,0,2,0,2,0],6,5,1,5,5,[[5,3],[3,3],[0,3]]],
[[0,1,1,2,1,2,2],[0,0,2,0,2,0,0],1,3,2,4,3,[[2,2],[5,2]]]
];
const actions=[1,2,4,8,16,32];
function initial(course){const[f,c,x,a,lo,hi,s,goals]=rooms[course];
 return {model:f.map((h,i)=>'.'.repeat(h)+'#'.repeat(c[i])),x,a,lo,hi,s,goals,mark:0,ink:3,clear:0,phase:0};}
function act(before,k){
 if(before.phase)return before;
 let z={...before,model:[...before.model]};
 if(k===1||k===2){let n=z.x+(k===1?-1:1);if(z.model[n]!==undefined&&Math.abs(z.model[z.x].length-z.model[n].length)<=1)z.x=n;}
 else if(k===4||k===8){const steps=z.hi-z.lo+1;z.a=z.lo+((z.a-z.lo+(k===4?1:-1)+steps)%steps);}
 else if(k===16&&z.s&&z.model[z.a].length<5){
  z.s--;z.model[z.a]+='#';
  // Simulate actual slot occupancy (independent array/string model).
  for(let y=0;y<5;){
   const deck=z.model.slice(z.lo,z.hi+1);
   if(deck.every(slot=>slot[y]==='#')){
    deck.forEach((slot,i)=>{z.model[z.lo+i]=slot.slice(0,y)+slot.slice(y+1);});z.clear++;
    y=0;
   }else y++;
  }
 }else if(k===32){
  const [col,height]=z.goals[z.mark];
  if(z.clear&&col===z.x&&height===z.model[z.x].length){z.mark++;if(z.mark===z.goals.length)z.phase=1;}
  else {z.ink--;if(!z.ink)z.phase=2;}
 }return z;
}
const key=z=>[z.model.join('/'),z.x,z.a,z.s,z.mark,z.ink,z.clear,z.phase].join(';');
let cases=0,tapes=[];
const actual=key=>e.stair_get(key);
function check(z){
 assert.deepEqual([actual(0),actual(1),actual(2),actual(3),actual(4),actual(5),actual(6),actual(11),actual(12),actual(13),actual(14)],
   [z.phase,z.x,z.a,z.s,z.mark,z.ink,z.clear,z.goals.length,z.lo,z.hi,z.model[z.x].length]);
 z.model.forEach((slot,c)=>{assert.equal(actual(20+c),slot.replaceAll('#','').length);assert.equal(actual(30+c),slot.replaceAll('.','').length);});
 z.goals.forEach(([x,y],i)=>{assert.equal(actual(40+i),x);assert.equal(actual(50+i),y);});
 if(z.phase===1)assert.equal(actual(15),190+20*z.mark+5*z.s+3*z.ink+4*z.clear);
 assert.equal(actual(9),-1);
}
for(let i=0;i<9;i++){
 const first=initial(i),visited=new Set([key(first)]),search=[{z:first,tape:[]}];
 let best, won=0;
 for(let j=0;j<search.length;j++){
  const {z,tape}=search[j];
  e.stair_begin(i,+(i===8),1);check(first);let m=first;
  for(const k of tape){m=act(m,k);e.stair_tick(k);e.stair_tick(0);check(m);cases++;}
  if(z.phase===1){won++;best??=tape;continue;}
  if(z.phase===2)continue;
  for(const k of actions){const next=act(z,k),tag=key(next);if(!visited.has(tag)){visited.add(tag);search.push({z:next,tape:[...tape,k]});}}
 }
 assert(best,'native board '+i+' genuinely demonstrates complete route');
 assert(best.length>5,'no trivial completion');assert(won>0);tapes[i]=best;
 console.log('Room '+i+': '+visited.size+' distinct positions, '+won+' wins; shortest actual held/release proof '+best.join(','));
}
const short=tapes[8];
const step=k=>{e.stair_tick(k);e.stair_tick(0);};
e.stair_begin(0,1,1);
step(2);assert.equal(actual(1),1);assert.equal(actual(7),2,'actual uphill blocker');
e.stair_tick(16);for(let i=0;i<70;i++)e.stair_tick(16);
assert.equal(actual(3),2);assert.equal(actual(6),1,'hold places only one, actual full row drops');
e.stair_tick(0);step(2);assert.equal(actual(1),2);assert.equal(actual(14),2);
step(32);assert.equal(actual(4),1);assert.equal(actual(0),0,'one confirmed point never unlocks');
e.stair_begin(0,1,1);
for(let i=0;i<1400;i++)e.stair_tick(0);
assert.equal(actual(0),0);assert.equal(actual(9),-1);short.forEach(step);
assert.equal(actual(0),1);assert.equal(actual(4),2);assert(actual(10)>1400);
e.stair_begin(0,1,1);[32,32,32].forEach(step);
assert.equal(actual(0),2);assert.equal(actual(5),0);
e.stair_begin(0,1,0);
for(let i=0;i<284;i++)e.stair_tick(0);
assert.equal(actual(0),0);assert.equal(actual(9),1);
e.stair_tick(0);assert.equal(actual(0),3);
e.stair_begin(6,0,1);for(const k of tapes[6])step(k);assert.equal(actual(0),1);assert(actual(6)>=2,'at least one real physical cascade');
console.log('PASS '+cases+' genuine WASM/independent model transitions, eight full rooms and short. '+JSON.stringify(tapes));
console.log('Raw WASM '+bytes.length+'B SHA256 '+createHash('sha256').update(bytes).digest('hex'));
