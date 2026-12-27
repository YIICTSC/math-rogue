export const batch201NaturalSeeds=Object.freeze({"yard/pocket-restoring-floor-courier":{"0":1856582,"1":107199,"2":988512,"3":115985,"4":288602,"5":118179,"6":334212,"7":173605},"yard/pocket-trolley-brake-trial":{"0":897774,"1":1578887,"2":131568,"3":1048561,"4":58066,"5":456491,"6":276276,"7":302733}});
import assert from 'node:assert/strict';
import {unpackSoilAttrs,oracleSoil,assertSoil,PLANS,BOARDS,beginSoil} from './soil-link-survey-driver.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function soilAdapter(o){
 const read=k=>o.host.getAttribute('data-soil-'+k.toLowerCase()),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'soil '+k+'='+v);
 // Single DOM read: all 43 scalars and 4×84 board arrays belong to one rendered native state.
 const snapshot=()=>o.host.evaluate(el=>Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-soil-')).map(a=>[a.name.slice('data-soil-'.length),a.value]))).then(unpackSoilAttrs);
 async function tap(k){const off=await o.hold(k);await off();}
 async function advanceTo(goal){
  for(let i=0;i<1500;i++){
   const s=await snapshot();if(s.ticks===goal)return s;
   assert(s.ticks<goal&&!s.phase,'exact native soil frame '+s.ticks+'/'+goal+' phase '+s.phase);
   await o.advance(Math.max(17,Math.min(1400,100*(goal-s.ticks-1))));
  }throw Error('no native soil clock progress '+goal);
 }
 async function step(k){
  const before=await snapshot();assert.equal(before.phase,0);
  if(k)await tap(k);
  const after=await advanceTo(before.ticks+1);
  assert.deepEqual(after,oracleSoil(before,k),'exact native geometry/settlement for real input '+k+' at '+before.ticks);
  assertSoil(after,assert);return after;
 }
 async function press(k){
  if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);}else return step(k);
 }
 async function settle(k){
  let s=await step(k);
  for(let i=0;s.motion&&!s.phase;i++){assert(i<16,'bounded complete soil and crawler settlement');s=await step(0);}
  return s;
 }
 async function stream(seq){let s;for(const k of seq)s=await settle(k);return s??await snapshot();}
 function assertPartial(s){
  assert.equal(s.level,0);assert.equal(s.motion,0);assert.equal(s.phase,0);assert.equal(s.moves,1);assert.equal(s.committed,1);
  assert.equal(s.got,0);assert.equal(s.head,s.exit);assert.equal(s.head,58);assert.equal(s.tail,44);
  assert.equal(s.detach,1);assert.equal(s.fallRounds,2);assert.equal(s.fallCells,14);assert.equal(s.crawlerFalls,2);
  assert.equal(s.started,1);return s;
 }
 async function partial(){const s=await snapshot();return assertPartial(s.moves===0?await settle(8):s);}
 async function win(index){
  const s=await snapshot(),level=s.level;
  if(!s.trial&&Number.isInteger(index))assert.equal(level,index);
  let moves=PLANS[level];assert(moves?.length);
  if(s.moves){assertPartial(s);moves=moves.slice(1);}
  const f=await stream(moves);assert.equal(f.phase,1);assert.equal(f.got,3);assert.equal(f.sampleCount,2);assert.equal(f.head,f.exit);assert(f.detach>0&&f.fallRounds>0&&f.crawlerFalls>0);
  assert.equal(f.moves,PLANS[level].length);assert.equal(f.score,Math.max(100,1000-20*f.moves));return f;
 }
 async function lose(kind='crush'){
  if(kind==='budget'){
   for(let i=0;i<BOARDS[0].limit;i++)await settle(i%2?1:2);
   const s=await snapshot();assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.moves,24);assert.equal(s.got,0);assert.equal(s.detach,0);return s;
  }
  const initial=await snapshot();const held=await stream([2,2]);assert.deepEqual(held.earth,initial.earth);assert.equal(held.detach,0);
  await settle(2);const pred=await step(16);assert.equal(pred.predict[20],2);assert.equal(pred.predict[6],1);assert.equal(pred.previewCount,1);assert.equal(pred.moves,3);assert.equal(pred.detach,0);
  const cut=await step(2);assert.equal(cut.head,20);assert.equal(cut.looseCount,1);assert.equal(cut.motion,1);assert.equal(cut.phase,0);assert.equal(cut.crawlerFalls,0);
  const lost=await step(0);assert.equal(lost.phase,2);assert.equal(lost.reason,1);assert.equal(lost.earth[lost.head],1);assert.equal(lost.crawlerFalls,0);assert.equal(lost.moves,4);return lost;
 }
 async function negative(kind){
  if(kind==='partial')return partial();
  if(kind==='preview'){
   const initial=await snapshot();let s=await step(32);assert.equal(s.overlay,1);s=await step(16);assert.equal(s.preview,1);assert.equal(s.previewCount,0);
   await step(32);s=await step(16);assert.equal(s.overlay,0);assert.equal(s.preview,0);assert.equal(s.started,0);assert.equal(s.moves,0);assert.equal(s.detach,0);assert.equal(s.phase,0);
   assert.deepEqual(s.earth,initial.earth);assert.deepEqual(s.support,initial.support);return s;
  }
  if(kind==='blocked'){
   const initial=await stream([1,1]);assert.equal(initial.head%14,0);await step(1);const s=await step(8);
   assert.equal(s.phase,0);assert.equal(s.moves,2);assert.equal(s.blocked,2);assert.equal(s.head,initial.head);assert.equal(s.tail,initial.tail);assert.deepEqual(s.earth,initial.earth);assert.equal(s.got,0);return s;
  }
  throw Error('unknown soil negative '+kind);
 }
 async function lateHold(){
  await partial();const s=await snapshot();await o.advance(49000);const f=await snapshot();assertPartial(f);assert(f.ticks>s.ticks);assert.equal(f.left,-1);assert.equal(f.untimed,1);return f;
 }
 async function canonicalFrame(){
  const start=await snapshot();assert.equal(start.level,0);assert.equal(start.trial,1);assert.equal(start.untimed,1);assert.equal(start.moves,0);assert.equal(start.motion,0);assert.equal(start.started,0);
  await advanceTo(start.ticks+8);
  for(const k of [32,16,32,16])await step(k);
  const cut=await step(8);assert.equal(cut.lastCut,30);assert.equal(cut.head,30);assert.equal(cut.tail,16);assert.equal(cut.looseGroups,1);assert.equal(cut.looseCount,7);assert.equal(cut.fallRounds,0);
  const shot=await step(0);
  let exact=beginSoil(0,1,1);for(const k of [...Array(8).fill(0),32,16,32,16,8,0])exact=oracleSoil(exact,k);
  assert.deepEqual({...shot,ticks:14},exact,'real canonical moving group witness; only pre-input idle ticks may differ');
  assert.equal(shot.motion,1);assert.equal(shot.fallRounds,1);assert.equal(shot.fallCells,7);assert.equal(shot.crawlerFalls,0);assert.equal(shot.got,0);assert.equal(shot.head,30);assert.equal(shot.tail,16);assert.equal(shot.detach,1);assert.equal(shot.moves,1);return shot;
 }
 async function finishCanonical(){let s=await snapshot();assert.equal(s.motion,1);assert.equal(s.fallRounds,1);while(s.motion&&!s.phase)s=await step(0);assertPartial(s);return win(0);}
 return {read,n,want,press,step,snapshot,settle,stream,advanceTo,partial,win,lose,negative,lateHold,canonicalFrame,finishCanonical,assertPartial};
}
export const soilMode={
 shell:'.soil-link-survey',attr:'data-soil-',control:'data-soil-control',title:'[data-soil-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'lab/pocket-soil-link-survey',type:'soillink',titleName:'Onychophora (rules reference)',author:'Renato Grottesi',titleDisplay:'Soil Link Survey',
 driver:soilAdapter,save:'learning-rogue:soil-link-survey:v1',shortMs:30_000,lateMs:49_000,fullKind:'soil',progressBeforeWait:true,
 trials:['crush','budget','partial','preview','blocked','host-clock'],nativeFails:['crush','budget'],qualifiedTests:['crush','budget','partial','blocked','host-clock'],
 ready:async g=>{await g.want('stage',8);await g.want('level',0);await g.want('phase',0);await g.want('motion',0);await g.want('moves',0);await g.want('started',0);},
 quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),lateHold:g=>g.lateHold()
};
export function assertSoilPartialSave(save,s){
 assert.equal(save.v,1);assert.equal(save.open,1);assert.equal(save.best,0);assert.deepEqual(save.records,Array(8).fill(0));
 assert.deepEqual(save.resume,{stage:s.level,head:s.head,tail:s.tail,moves:s.moves,got:s.got,detach:s.detach,dug:s.dug,fallRounds:s.fallRounds,fallCells:s.fallCells,crawlerFalls:s.crawlerFalls,face:s.face,detachGroups:s.detachGroups,earth:s.earth});
}
export function assertSoilFullSave(save,s){
 assert.equal(save.v,1);assert.equal(save.open,2);assert.equal(save.best,s.score);assert.deepEqual(save.records,[s.moves,...Array(7).fill(0)]);assert.equal(save.resume,null);
}
export function assertSoilRestored(s,committed){
 assert.equal(s.resumed,1);assert.equal(s.phase,0);assert.equal(s.motion,0);
 for(const k of ['head','tail','moves','committed','got','detach','dug','fallRounds','fallCells','crawlerFalls','face','detachGroups'])assert.equal(s[k],committed[k],k);
 assert.deepEqual(s.earth,committed.earth);assert.deepEqual(s.support,committed.support);
}


import {floorDriver} from './restoring-floor-driver.mjs';
import {planFloor} from './restoring-floor-reference.mjs';
function restoringFloorAdapter(o){
 const d=floorDriver(o.page,o.host,{touch:o.touch}),read=d.attr,n=d.val,want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'floor '+k+'='+v);
 const cargo=async()=> (await read('markers')).split(';').map(x=>x.split(',').map(Number));
 const variant=()=>n('variant');
 const parameters=seed=>want('variant',(seed+2)&7);
 async function win(i){const trial=!!await n('trial'),s=await d.win(trial?0:i,await variant(),trial);
  assert.equal((await cargo())[2][2],2,'original carried marker is collected, not recreated');assert.equal(await n('released'),1);assert.equal(await n('carry'),1);return s;}
 async function lose(k='collision'){return d.loss(0,await variant(),true,{trap:k==='closure'});}
 const useful=async()=>await n('dropx')<await n('startx')?16:32;
 async function partial(){await d.play([[await useful(),1]]);await want('digs',1);await want('engaged',1);await want('phase',0);}
 async function noExit(){const age=await n('age'),plan=planFloor(1,0,await variant(),{late:age,stopAfterAll:true}),commands=plan.commands.map(x=>[...x]);if(age){assert.equal(commands[0][0],0);commands[0][1]-=age;if(!commands[0][1])commands.shift();}await d.play(commands);await want('collected',await n('count'));await want('carry',1);await want('released',1);await want('phase',0);assert.equal((await cargo())[2][2],2);}
 async function twoTimers(){const good=await useful(),bad=good===16?32:16;const old=(await cargo())[2];assert.equal(old[2],1);
  await d.play([[bad,1],[0,4],[good,1],[0,48]]);await want('digs',2);await want('released',1);await want('botfall',1);const holes=(await read('holes')).split(',').map(Number).filter(Boolean);assert.equal(await n('opena'),1);assert.equal(await n('openb'),1);assert(holes.length===2&&Math.abs(holes[0]-holes[1])===5&&holes.every(t=>t>0),'two genuine independent restoring apertures');const marker=(await cargo())[2];assert.equal(marker[2],0);assert.equal(await n('collected'),0);await want('phase',0);}
 return {...d,read,n,want,press:d.action,win,lose,partial,noExit,twoTimers,parameters};
}
const floorMode={
 shell:'.restoring-floor-courier',attr:'data-floor-',control:'data-floor-control',title:'[data-floor-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'yard/pocket-restoring-floor-courier',type:'restoringfloor',titleName:'Lode Runner FX (rules reference)',author:'Press Play On Tape',titleDisplay:'Restoring Floor Courier',driver:restoringFloorAdapter,save:'learning-rogue:restoring-floor-courier:v1',
 seeded:true,shortMs:20_000,lateMs:43_500,fullKind:'floor',progressBeforeWait:false,
 trials:['collision','closure','all-noexit','timers','idle','host-clock'],nativeFails:['collision','closure'],qualifiedTests:['collision','closure','all-noexit','timers','host-clock'],
 ready:async g=>{await g.want('phase',0);await g.want('trial',1);await g.want('stage',0);await g.want('released',0);await g.want('engaged',0);},
 quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},
 play:(g,s)=>g.win(s),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
 negative:async(g,k)=>{if(k==='all-noexit')await g.noExit();else if(k==='timers')await g.twoTimers();else await g.want('engaged',0);await g.want('phase',0);}
};

// #200 independent adapter for the actual Rush and Jikkuri host controls.
// Insert/import this in the integration fixture; do not change the product cabinet.
import {fields} from './foliage-album-reference.mjs';
import {makeAlbumDriver,sub,shot,controls} from './foliage-album-driver.mjs';

export function foliageAlbumAdapter(o){
 const read=k=>o.host.getAttribute('data-album-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'album '+k+'='+v);
 const probe=()=>o.host.evaluate((el,fs)=>Object.fromEntries(fs.map(k=>[k,Number(el.getAttribute('data-album-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
 async function tap(k){const off=await o.hold(k);await off();}
 async function tick(held=0,edge=0){
  const off=held?await o.hold(held):null;
  try{
   if(edge)await tap(edge);
   const before=await probe();
   for(let j=0;j<5;j++){
    await o.advance(17);const s=await probe();
    if(s.age!==before.age||s.phase!==before.phase||s.stage!==before.stage||s.review!==before.review||s.reviewIndex!==before.reviewIndex||s.shots!==before.shots){
     assert(s.age<=before.age+1||s.stage!==before.stage,'actual one native observation tick');return s;
    }
   }
   return probe();
  }finally{if(off)await off();}
 }
 const d=makeAlbumDriver(probe,tick);
 const press=async k=>{await tap(k);await o.advance(68);};
 async function win(){
  const s=await d.finish();assert.equal(s.phase,1);
  assert.equal(s.marks,s.goal);assert.equal(s.markBits,(1<<s.count)-1);assert(s.score>0&&s.film>=0);
  assert.equal(Array.from({length:s.shots},(_,i)=>shot(s,i,'NewBits')).reduce((a,b)=>a|b,0),s.markBits,'recorded exposures contain each distinct subject');
  assert.equal(s.maxFilm-s.film,s.shots,'each actual exposure used one frame of film');
 }
 async function partial(){const before=await probe();await d.collect(0);const s=await probe();assert.equal(s.phase,0);assert.equal(s.marks,1);assert.equal(s.film,before.film-1);assert.equal(s.markBits&1,1);return s;}
 async function lose(k='film'){
  if(k==='duplicate-hold'){
   await d.collect(0);let s=await probe();const film=s.film,score=s.score,shots=s.shots;
   const release=await o.hold(32);try{await o.advance(300);}finally{await release();}
   s=await probe();assert.equal(s.shots,shots+1,'actual held shutter is precisely one edge');assert.equal(s.film,film-1);assert.equal(s.marks,1);assert.equal(s.score,score);
   while(!s.phase){await d.shutter();s=await probe();assert.equal(s.marks,1,'duplicate cannot replace a second target');assert.equal(s.score,score);assert.equal(shot(s,s.shots-1,'NewBits'),0);}
   assert.equal(s.markBits,1);
  }else{
   const s=await d.missAll();assert.equal(s.marks,0);assert.equal(s.score,0);
   for(let i=0;i<s.shots;i++)assert.equal(shot(s,i,'Flags'),0,'missed exposures recorded');
  }
  const s=await probe();assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.film,0);assert.equal(s.shots,s.maxFilm);
 }
 async function partialPixels(){
  await d.aim(0);let s=await d.wait(q=>sub(q,0,'State')===1&&sub(q,0,'Qual')>0&&sub(q,0,'Qual')<35,60);
  const whole=sub(s,0,'Total'),film=s.film;
  await d.shutter();s=await probe();assert.equal(s.film,film-1);assert.equal(s.marks,0);assert.equal(s.phase,0);assert.equal(s.shots,1);
  const visible=shot(s,0,'V0');assert(visible>0&&visible<whole);assert.equal(shot(s,0,'Q0'),Math.floor(100*visible/whole));assert(shot(s,0,'Q0')<s.threshold);
  await tick(0,16);await want('review',1);
  // Real captured crop, not an artificial reading of an attribute; support both shipped palettes.
  const drawn=await o.host.locator('canvas').evaluate(c=>{const ctx=c.getContext('2d'),bg=ctx.getImageData(0,0,1,1).data,p=ctx.getImageData(5,16,37,25).data;const ink=bg[0]===229&&bg[1]===232&&bg[2]===219?[49,68,62]:[49,92,75];let total=0;for(let i=0;i<p.length;i+=4)if(p[i]===ink[0]&&p[i+1]===ink[1]&&p[i+2]===ink[2]&&p[i+3]===255)total++;return total;});
  assert.equal(drawn,visible,'actual visible pixels in the recorded picture equal native mask measurement');
  const paused=await probe();await o.advance(250);const later=await probe();assert.equal(later.age,paused.age);assert.equal(later.film,paused.film);
  await tick(0,16);await want('review',0);await want('phase',0);await want('marks',0);
 }
 async function retreat(k='move'){
  let s=await d.observe(0);const before=s,position=sub(s,0,'X');
  if(k==='move'){
   for(const key of [2,1,2])s=await tick(key);
   assert.equal(sub(s,0,'State'),3,'actual moving viewfinder frightens the emerged subject');
  }else s=await d.wait(q=>sub(q,0,'State')===3,40);
  s=await d.wait(q=>sub(q,0,'State')===0,25);assert.notEqual(sub(s,0,'X'),position);assert(sub(s,0,'Cool')>0);
  assert.equal(s.phase,0);assert.equal(s.film,before.film);assert.equal(s.marks,before.marks);
 }
 return {...d,read,n,want,probe,tick,press,win,lose,partial,partialPixels,retreat,waitMs:o.advance};
}
export const foliageMode={
 shell:'.foliage-observation-album',attr:'data-album-',control:'data-album-control',title:'[data-album-scene="title"]',
 id:'yard/pocket-foliage-observation-album',type:'foliagealbum',titleName:'Cryptid Cam (rules reference)',author:'Jay Chugstein',
 titleDisplay:'Foliage Observation Album',driver:foliageAlbumAdapter,save:'learning-rogue:foliage-observation-album:v1',
 keys:controls,audioSilent:true,cut:'cut',shortMs:25_000,lateMs:53_500,fullKind:'album',discoverOnReady:true,progressBeforeWait:true,
 trials:['film','duplicate-hold','partial-pixel-review','move-retreat','gaze-retreat','host-clock'], nativeFails:['film','duplicate-hold'],qualifiedTests:[],
 ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('film',4);await g.want('marks',0);await g.want('goal',2);await g.want('threshold',68);await g.want('shots',0);await g.want('review',0);},
 quiet:g=>g.want('host',1),ordinaryQuiet:g=>g.want('host',1),play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
 lateHold:async g=>{const s=await g.partial();await g.waitMs(53_500);await g.want('phase',0);await g.want('marks',1);await g.want('film',s.film);assert(await g.n('age')>1500,'genuine late unlimited after native standalone threshold');},
 negative:async(g,k)=>{if(k==='partial-pixel-review')await g.partialPixels();else if(k==='move-retreat')await g.retreat('move');else if(k==='gaze-retreat')await g.retreat('gaze');else throw Error('Unknown foliage trial '+k);await g.want('phase',0);}
};
export function assertFoliageFullSave(save,pts,age,shots,goal){
 const zeros=Array(7).fill(0);assert.equal(save.open,2);assert.equal(save.best,pts);assert.deepEqual(save.scores,[pts,...zeros]);assert.deepEqual(save.ticks,[age,...zeros]);
 assert.equal(save.albums.length,8);assert.equal(save.albums[0].length,shots);assert(save.albums.slice(1).every(a=>Array.isArray(a)&&a.length===0));
 assert.equal(save.albums[0].reduce((bits,a)=>bits|a.newBits,0),(1<<goal)-1);
 assert(save.albums[0].every(a=>a.quality.length===goal&&a.visible.length===goal&&a.positions.length===goal*2));
}

import {trolleyDriver,trolleyKeys,trolleySave} from './trolley-brake-trial-driver.mjs';
import {tick,vector,planFrom} from './trolley-brake-trial-reference.mjs';

/* A real contact is held for exactly the intended sequence of native samples.
 * Chromium's current InputHandler permits a nonempty touchEnd specifying the
 * contact to release, unlike the older published protocol wording. An omitted
 * contact in touchMove is NOT a release. Use actual CDP events, never JS events.
 * The real pointer-event trace in the isolated proof establishes this behavior.
 */
export function trolleyHeld(o){
 const keys=Object.fromEntries(Object.entries(trolleyKeys).map(([n,k])=>[k,+n])),active=new Map();
 let cdp;
 return async key=>{
  const bit=keys[key];assert.ok(bit,'known physical trolley input '+key);
  if(!o.touch){
   await o.page.keyboard.down(key);return async()=>o.page.keyboard.up(key);
  }
  assert.ok(!active.has(bit),'no duplicate held contact for '+bit);
  const ctl=o.host.locator('[data-trolley-control="'+bit+'"]'),box=await ctl.boundingBox();
  assert.ok(box&&box.width>=44-0.1&&box.height>=44-0.1,'physical trolley touch target >=44px');
  assert(await ctl.isEnabled());assert(await ctl.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'touch target is actual/hit-testable');
  cdp??=await o.page.context().newCDPSession(o.page);
  const point={x:box.x+box.width/2,y:box.y+box.height/2,id:bit};
  // Start only the new contact, preserving other currently held identities.
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});active.set(bit,point);
  return async()=>{
   assert.equal(active.get(bit),point,'released contact was genuinely held');
   // When other contacts remain, release the actual selected contact, not the remaining ones.
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:active.size===1?[]:[point]});active.delete(bit);
  };
 };
}

export function trolley(o){
 const input=trolleyHeld(o),wait=async(fn,label,delta=8)=>{
  for(let i=0;i<260;i++){if(await fn())return;await o.advance(delta);}
  throw Error('trolley never reached '+label);
 };
 const d=trolleyDriver({host:o.host,advance:o.advance,hold:input,reach:wait});
 const read=k=>o.host.getAttribute('data-trolley-'+k),snapshot=d.read;
 // The product deliberately exposes host-discoverability qualified only for a short trial; in full mode native qualified=1 is projected to DOM zero. All 38 exposed fields must agree with this documented view.
 const view=s=>vector({...s,qualified:s.trial?s.qualified:0});
 // Independent reference must agree with each genuine real control sample, not merely the final screen.
 async function run(options={}){
  const begin=await snapshot();
  // One real weak brake, separated from ride's previously held A by a real released sample.
  // planFrom's old weak option could leave A held at the boundary and create no brake edge.
  let plan;
  if(options.weak){
   const model={...begin,rails:[...begin.rails]},events=[];
   const step=k=>{events.push(k);tick(model,k);};
   for(const k of planFrom(begin,{noBrake:true}).events){if(model.phase===2)break;step(k);}
   assert.equal(model.phase,2,'physically reaches brake segment');
   step(0);step(16);assert.equal(model.brakes,1,'actual new brake edge');
   while(model.phase===2)step(0);
   assert.equal(model.phase,4);assert.equal(model.reason,2);
   plan={events,state:model};
  }else plan=planFrom(begin,options);
  let expected={...begin,rails:[...begin.rails]},coupled=0,partialRelease=0,launchTransfer=0,brakeEdges=0;
  try{
   for(const mask of plan.events){
    const prev={...expected};
    tick(expected,mask);await d.act(mask);
    const actual=await snapshot();assert.deepEqual(vector(actual),view(expected),'real trolley mask='+mask+' age='+actual.age);
    if(prev.phase===0&&actual.phase===1){assert.equal(actual.launchv,actual.v);assert(actual.launchv>0);launchTransfer++;}
    if(actual.phase===1&&mask===48)coupled++;
    if(prev.phase===1&&prev.prev===48&&mask===16){assert.equal(actual.prev,16);partialRelease++;}
    if(prev.phase===2&&actual.brakes>prev.brakes){assert(actual.v<prev.v);brakeEdges++;}
   }
  } finally {await d.release();}
  const got=await snapshot();assert.deepEqual(vector(got),view(plan.state),'terminal whole real route');if(!got.trial)assert.equal(got.qualified,0,'complete-cabinet presentation never sets short discovery');
  return {got,proof:{coupled,partialRelease,launchTransfer,brakeEdges}};
 }
 async function win(){
  const {got:s,proof}=await run();
  assert.equal(s.phase,3);assert.equal(s.v,0);assert.equal(s.token,3);assert.equal(s.passed,(1<<s.gaps)-1);
  assert.ok(s.launchpress>1&&s.launchv>0&&s.jumps>0&&s.heldticks>0&&s.brakes>1);
  assert.ok(s.x>=16*(s.finish+s.brmin)&&s.x<=16*(s.finish+s.brmax));
  assert.equal(proof.launchTransfer,1);assert.ok(proof.coupled>0&&proof.partialRelease>0&&proof.brakeEdges===s.brakes);
  console.log('TROLLEY REAL CONTROLS '+JSON.stringify({...proof,level:s.level,age:s.age,stop:(s.x/16)-s.finish,launch:s.launchv,brakes:s.brakes,touch:!!o.touch}));
  return s;
 }
 async function lose(k='noBrake'){
  const options=k==='gap'?{noJump:true}:k==='weak'?{weak:true}:k==='early'?{early:true}:{noBrake:true};
  const {got:s}=await run(options);
  assert.equal(s.phase,4);assert.equal(s.reason,k==='gap'?1:k==='early'?3:2);assert.equal(s.score,0);
  if(k==='gap')assert.ok(s.y<(-14*16));
  else if(k==='early'){assert.equal(s.v,0);assert(s.x<16*(s.finish+s.brmin));}
  else{assert(s.x>16*(s.finish+s.brmax));if(k==='noBrake')assert.equal(s.brakes,0);else assert.equal(s.brakes,1,'genuine weak single brake, not a duplicate no-brake test');}
  return s;
 }
 // Ordinary host-clock test is exercised in the final 1.4s before deadline:
 // one actual accepted push, then no fake freeze while the host clock continues.
 async function partial(){await d.act(16);await d.release();await d.want('phase',0);await d.want('launchpress',1);await d.want('qualified',1);}
 const parameters=s=>d.want('level',(s+2)&7);
 return {...d,read,snapshot,win,lose,partial,parameters,waitMs:o.advance};
}
export const trolleyMode={
 shell:'.trolley-brake-trial',attr:'data-trolley-',control:'data-trolley-control',title:'[data-trolley-scene="title"]',
 audioSilent:true,keys:trolleyKeys,cut:'cut',id:'yard/pocket-trolley-brake-trial',type:'trolleybrake',
 titleName:'Minecart Mayhem (rules reference)',author:'Jay Chugstein',titleDisplay:'Trolley Brake Trial',driver:trolley,save:trolleySave,
 seeded:true,shortMs:18_000,lateMs:46_000,fullKind:'trolley',winPhase:3,lossPhase:4,cutPhase:5,
 discoverOnReady:false,progressBeforeWait:false,
 trials:['gap','noBrake','weak','early','idle','host-clock'],nativeFails:['gap','noBrake','weak','early'],qualifiedTests:['gap','noBrake','weak','early','host-clock'],
 ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('trial',1);await g.want('age',0);await g.want('launchpress',0);await g.want('qualified',0);await g.want('v',0);await g.want('token',0);},
 quiet:async g=>{await g.want('cut',0);await g.want('phase',0);await g.want('age',0);await g.want('qualified',0);},
 ordinaryQuiet:g=>g.want('cut',0),
 play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
 negative:async (g,k)=>{assert.equal(k,'idle');await g.press(32);await g.press(4);await g.want('age',0);await g.want('phase',0);await g.want('qualified',0);await g.want('launchpress',0);}
};


export const batch201Modes=[
 {...soilMode,canonical:g=>g.canonicalFrame()},
 {...floorMode,canonical:g=>g.twoTimers()},
 {...foliageMode,canonical:async g=>{await g.partial();await g.observe(1);await g.want('marks',1);}},
 {...trolleyMode,fullPhase:3,canonical:async g=>{
   await g.act(16);await g.release();const begin=await g.snapshot(),plan=await g.plan();
   let expected={...begin,rails:[...begin.rails]};
   try{for(const mask of plan.events){tick(expected,mask);await g.act(mask);const actual=await g.snapshot();assert.deepEqual(vector(actual),vector(expected));if(actual.phase===1&&actual.y>=80&&actual.x>=actual.rails[0]*16){assert(actual.jumps>0);return;}}}finally{await g.release();}
   throw Error('actual trolley canonical mid-flight not reached');
 }}
];
export function batch201Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch201Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch201Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,!!mode.discoverOnReady||(!!mode.tickQualification&&await g.n('ticks')>0));
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){
  if(mode.progressBeforeWait)await mode.progress(g);
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));if(!mode.progressBeforeWait)await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'partial real action has not finished');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch201Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}


export async function enterBatch201Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');
 const field=mode.fullKind==='floor'?'selected':'stage';
 for(let i=0;i<8&&await g.n(field)!==index;i++)await g.press(2);await g.want(field,index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch201Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch201Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const zeros=[0,0,0,0,0,0,0],save=await record(),pts=await g.n('score');assert(pts>0);
 assert.equal(save.open,2);assert.equal(save.best,pts);
 if(mode.fullKind==='soil')assertSoilFullSave(save,await g.snapshot());
 if(mode.fullKind==='floor'){assert.deepEqual(save.scores,[pts,...zeros]);assert.equal(save.draft,null);}
 if(mode.fullKind==='album')assertFoliageFullSave(save,pts,await g.n('age'),await g.n('shots'),await g.n('goal'));
 if(mode.fullKind==='trolley'){assert.deepEqual(save.scores,[pts,...zeros]);assert.deepEqual(save.stars,[await g.n('stars'),...zeros]);assert.deepEqual(save.times,[await g.n('age'),...zeros]);}
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch201Full(mode,g,host,1);
 if(mode.fullKind==='floor'){await g.frame(120);const after=await record();assert.deepEqual({...after,draft:null},save);assert.equal(after.draft?.stage,1);}
 else assert.deepEqual(await record(),save);
 await proof('actual-full-cabinet-resume');
}
