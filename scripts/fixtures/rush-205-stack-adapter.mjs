import assert from 'node:assert/strict';
import {fields as stackFields,Reference as StackReference} from './stack-leap-reference.mjs';
import {makeStackDriver,recommended,distance} from './stack-leap-driver.mjs';
const stackKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};

export function stackLeapAdapter(o){
 const read=k=>o.host.getAttribute('data-stack-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'stack '+k+'='+v);
 const probe=()=>o.page.evaluate(fs=>{const el=document.querySelector('.stack-leap-relay');if(!el)throw Error('Actual Stack cabinet is not mounted');return Object.fromEntries(fs.map(k=>[k,Number(el.getAttribute('data-stack-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))]));},stackFields);
 const tap=async k=>{const release=await o.hold(k);await release();};
 const vector=s=>stackFields.map(k=>s[k]);
 // Independently re-evaluate each actual 20-Hz native state transition.
 // The current observed state is the input; never set model/game state.
 function oracleStep(before,held,edge){
  const r=new StackReference();r.begin(before.stage,+(before.stage===8),before.host);
  for(const k of stackFields.slice(0,27))r.s[k]=before[k];
  for(let i=0;i<4;i++)for(const k of ['X','Feet','V','Support','Alive','Origin','Clears','Kind'])r.bots[i][k]=before['r'+i+k];
  r.tick(held,edge);return r.values();
 }
 function physical(s){
  for(let i=0;i<4;i++){const j=s['r'+i+'Support'];if(s['r'+i+'Alive']&&j>=0){
   assert(s['r'+j+'Alive']);assert.equal(s['r'+i+'Feet'],s['r'+j+'Feet']+40);assert(Math.abs(s['r'+i+'X']-s['r'+j+'X'])<=18);
  }}
 }
 async function tick(held=0,edge=0){
  const before=await probe(),keep=held?await o.hold(held|edge):null;
  try{
   if(edge&&!held)await tap(edge);
   for(let j=0;j<9;j++){await o.advance(17);const s=await probe();
    if(s.age!==before.age||s.phase!==before.phase){assert.equal(s.age,before.age+1,'exact one real stack tick');
     assert.deepEqual(vector(s),oracleStep(before,held|edge,held|edge),'actual native cooperative support transition');physical(s);return s;
    }
   }
   assert.fail('Native stack frame did not advance at '+before.age+' phase='+before.phase);
  }finally{if(keep)await keep();}
 }
 const d=makeStackDriver(probe,tick);
 // Menu and next change are checked by actual marker, not a fixed timeout
 // (native loop deliberately resets elapsed time on scene transitions).
 async function press(k){
  const before=[await read('scene'),await read('stage'),await read('phase')].join('/');
  await tap(k);for(let i=0;i<12;i++){
   await o.advance(17);
   const after=[await read('scene'),await read('stage'),await read('phase')].join('/');
   if(after!==before)return;
  }
  // A clamped D-pad on an already selected list entry is legal, but never
  // silently accept a missed A menu/next input.
  if(k===16||k===32)assert.fail('Actual stack menu action did not change the scene: '+before);
 }
 function supported(s){
  assert.equal(s.phase,0);assert.equal(s.passed,1);assert.equal(s.alive,4);
  assert.equal(s.supportCount,2);assert.equal(s.r1Support,0);assert.equal(s.r3Support,2);
  assert.equal(s.r1Feet,40);assert.equal(s.r3Feet,40);assert.equal(s.supportedJumps,0);assert.equal(s.landings,2);return s;
 }
 async function partial(){const s=await probe();return supported(s.passed===1&&s.supportCount===2?s:await d.first());}
 async function secondAt(limit=108){
  const s=await d.wait(q=>q.gate===1&&!q.delay&&!q.ready&&distance(q)<=limit);
  assert.equal(s.supportCount,2);const q=await d.leap();
  assert.equal(q.launches,8);assert.equal(q.supportedJumps,2);assert.equal(q.highestOrigin,40);return q;
 }
 async function win(){
  let s=await probe();
  if(s.passed===0){await partial();s=await probe();}
  if(!s.supportedJumps)await secondAt();
  const e=await d.wait(q=>q.phase!==0);
  assert.equal(e.phase,1);assert.equal(e.alive,2);assert.equal(e.passed,2);
  assert.equal(e.supportedJumps,2);assert.equal(e.score,240);assert.equal(e.maxAltitude,130);assert.equal(e.isolatedMax,90);
  assert(e.maxAltitude>e.isolatedMax&&e.gateHeight>e.isolatedMax);
  assert.equal(e.r1Alive,1);assert.equal(e.r3Alive,1);assert.equal(e.r1Clears,2);assert.equal(e.r3Clears,2);
  return e;
 }
 async function lose(kind='all-lost'){
  if(kind==='insufficient'){await partial();await secondAt(48);}
  else assert.equal(kind,'all-lost');
  const e=await d.wait(q=>q.phase!==0);
  assert.equal(e.phase,2);assert.equal(e.score,0);
  if(kind==='insufficient'){assert.equal(e.reason,2);assert.equal(e.alive,1);assert.equal(e.supportedJumps,2);assert(e.maxAltitude>e.isolatedMax);assert.equal(e.passed,1);}
  else{assert.equal(e.reason,1);assert.equal(e.alive,0);assert.equal(e.supportedJumps,0);assert.equal(e.launches,0);assert.equal(e.passed,0);}
  return e;
 }
 let inspection=null;
 async function releaseInspection(){if(inspection){const release=inspection;inspection=null;await release();}}
 async function inspect(){if(!inspection)inspection=await o.hold(32);return inspection;}
 async function safeHold(ms,release=true){
  const before=await probe();assert(before.ready||before.delay||distance(before)>=128,'B is legal only in safe phase');
  await inspect();
  try{await o.advance(ms);const s=await probe();assert.equal(s.phase,0);assert.equal(s.preview,1);
   assert.equal(s.ready,before.ready);assert.equal(s.delay,before.delay);assert.equal(s.gateX,before.gateX);
   assert.equal(s.passed,before.passed);assert.equal(s.supportedJumps,before.supportedJumps);return s;
  }finally{if(release)await releaseInspection();}
 }
 async function lateHold(){const before=await probe(),s=await safeHold(62_500,true);
  assert(s.age-before.age>=1200,'real late Jikkuri crosses native fallback');assert.equal(s.passed,0);assert.equal(s.launches,0);assert.equal(s.supportedJumps,0);return s;
 }
 // Ordinary negative scenarios leave a real B hold active so natural gates
 // cannot accidentally turn an intended host-clock test into a native loss.
 // Release once the host verdict has been asserted, or on test cleanup.
 async function negative(kind){
  if(kind==='partial'){
   const s=await partial();assert(s.delay||distance(s)>=128);await safeHold(150,false);return s;
  }
  if(kind==='held-edge'){
   const before=await probe(),release=await o.hold(16|32);
   try{await o.advance(1500);const s=await probe();assert.equal(s.phase,0);assert.equal(s.launches,before.launches+4);assert.equal(s.supportedJumps,0);assert.equal(s.ready,before.ready);assert.equal(s.gateX,before.gateX);}
   finally{await release();}
   return safeHold(100,false);
  }
  if(kind==='direction-only'){
   const before=await probe(),release=await o.hold(2|32);
   try{await o.advance(350);const s=await probe();assert(s.offset>before.offset);assert.equal(s.launches,0);assert.equal(s.supportedJumps,0);assert.equal(s.phase,0);}
   finally{await release();}
   return safeHold(100,false);
  }
  if(kind==='host-clock')return safeHold(100,false);
  throw Error('Unknown Stack negative '+kind);
 }
 async function canonicalFrame(){
  const start=await probe();assert.equal(start.stage,8);assert.equal(start.host,1);assert.equal(start.offset,0);assert.equal(start.launches,0);
  await partial();await secondAt();const s=await d.wait(q=>q.maxAltitude>q.isolatedMax&&q.gateX<=q.r3X+25);
  const ref=new StackReference();ref.begin(0,1,1);const snap=()=>Object.fromEntries(stackFields.map((k,i)=>[k,ref.values()[i]]));
  while(!recommended(snap()))ref.tick();ref.tick(16,16);
  while(!(snap().gate===1&&recommended(snap())))ref.tick();ref.tick(16,16);
  while(!(snap().maxAltitude>snap().isolatedMax&&snap().gateX<=snap().r3X+25))ref.tick();
  assert.deepEqual(vector(s),ref.values(),'exact state of actual canonical official short capture');
  assert.equal(s.age,126);assert.equal(s.passed,1);assert.equal(s.gate,1);assert.equal(s.alive,4);
  assert.equal(s.supportedJumps,2);assert.equal(s.r1Feet,124);assert.equal(s.r3Feet,124);assert.equal(s.gateX,260);assert.equal(s.phase,0);
  return s;
 }
 return {...d,read,n,want,press,probe,snapshot:probe,tick,partial,win,lose,negative,lateHold,inspect,releaseInspection,canonicalFrame};
}
export const stackLeapMode={
 shell:'.stack-leap-relay',attr:'data-stack-',control:'data-stack-control',title:'[data-stack-scene="title"]',
 id:'yard/pocket-stack-leap-relay',type:'stackleap',titleName:'Survivor (rules reference)',author:'OBONO / Kenta Cho (ABA Games)',
 titleDisplay:'Stack Leap Relay',driver:stackLeapAdapter,save:'learning-rogue:stack-leap-relay:v1',
 keys:stackKeys,audioSilent:true,cut:'cut',shortMs:20_000,lateMs:62_500,fullKind:'stackleap',progressBeforeWait:false,
 trials:['all-lost','insufficient','held-edge','partial','direction-only','host-clock'],nativeFails:['all-lost','insufficient'],qualifiedTests:['insufficient'],
 ready:async g=>{await g.want('stage',8);await g.want('phase',0);await g.want('gate',0);await g.want('passed',0);await g.want('alive',4);await g.want('launches',0);await g.want('supportedJumps',0);},
 quiet:g=>g.want('host',1),ordinaryQuiet:g=>g.want('host',1),play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
 lateHold:g=>g.lateHold(),negative:(g,k)=>g.negative(k),canonical:g=>g.canonicalFrame()
};
export function assertStackLeapFullSave(save,pts,age,survivors){
 const zeros=Array(7).fill(0);assert.equal(save.open,2);assert.equal(save.best,pts);
 assert.deepEqual(save.scores,[pts,...zeros]);assert.deepEqual(save.ticks,[age,...zeros]);assert.deepEqual(save.survivors,[survivors,...zeros]);
 assert.equal(pts,240);assert.equal(survivors,2);
}

