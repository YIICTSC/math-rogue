import assert from 'node:assert/strict';
import {ROOMS,createChronicle,stepChronicle,neutralInput,interactionAt} from '../src/mini-games/re-chronicle/simulation.ts';
import {canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {ROOM_IDS,ALL_ROOM_IDS,ROUTE_IDS,CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {ECHO_TRAIL_ROOMS,ECHO_TRAIL_ROUTES,echoTrailDecks,ECHO_TRAIL_MIRRORS,ECHO_TRAIL_SEAL,ECHO_TRAIL_CONNECTIONS,isEchoRoom} from '../src/mini-games/re-chronicle/echoTrail.ts';
import {atlasLayout} from '../src/mini-games/re-chronicle/atlasGeometry.ts';
const kv=new Map();Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>kv.get(k)??null,setItem:(k,v)=>kv.set(k,v),removeItem:k=>kv.delete(k)}});
const base=()=>{
 const p=newChronicleProgress();for(const k of Object.keys(p))if(typeof p[k]==='boolean')p[k]=true;
 return Object.assign(p,{room:'bellHomeLanding',relays:3,forgeValves:3,boundaryMirrors:3,visited:[...ROOM_IDS],discovered:[...ROUTE_IDS]});
};
assert.equal(ROOM_IDS.length,100);assert.equal(ALL_ROOM_IDS.length,103);
assert(writeChronicleSave(base()));assert.deepEqual(readChronicleSave().visited,[...ROOM_IDS]);
assert(!readChronicleSave().echoTrail);
const dirs=new Set();
function run(g,hero){
 const pos=()=>g.progress.room+'('+Math.round(g.player.x)+','+Math.round(g.player.y)+')';
 const tick=(i={})=>{stepChronicle(g,{...neutralInput,...i});assert(g.player.y<(ROOMS[g.progress.room].height??360)+19,'fall out '+pos());};
 const walk=(x)=>{for(let n=0;n<950&&Math.abs(g.player.x-x)>3;n++)tick({direction:Math.sign(x-g.player.x)});assert(Math.abs(g.player.x-x)<6,'walk '+x+' '+pos());for(let n=0;n<7;n++)tick();};
 const land=y=>{for(let n=0;n<140&&!(g.player.grounded&&g.player.y===y);n++)tick();assert(g.player.grounded&&g.player.y===y,'land '+y+' '+pos());};
 const hop=(start,end,y)=>{
  walk(start);tick({jump:true,heldJump:true,direction:Math.sign(end-g.player.x)});
  for(let n=0;n<95;n++){
   tick({direction:Math.abs(g.player.x-end)>3?Math.sign(end-g.player.x):0,heldJump:n<27});
   if(Math.abs(g.player.x-end)<8&&g.player.grounded&&g.player.y===y)return;
  }
  assert.fail('hop '+start+'→'+end+','+y+' '+pos());
 };
 const steps=list=>list.forEach(p=>hop(...p));
 const action=(q,type)=>{walk(q.x);land(q.y);assert.equal(interactionAt(g),type,pos());tick({interact:true});};
 const door=(link)=>{
  const from=g.progress.room,d=ROOMS[from].passages.find(d=>d.link===link);assert(d);
  action(d.at,'passage');assert.equal(g.progress.room,d.to,link+' '+pos());dirs.add(from+':'+link);
 };
 const rest=()=>{action(ROOMS[g.progress.room].save,'rest');assert(g.saveNeeded);assert(writeChronicleSave(g.progress));const saved=readChronicleSave();assert(saved&&saved.room===g.progress.room,pos()+' save failed');assert.deepEqual(saved.echoTrail,g.progress.echoTrail);};
 const mirror=()=>{
  const id=g.progress.room,q=ECHO_TRAIL_MIRRORS[id],before=echoTrailDecks(g.progress);
  action(q,'echoTrailTurn');const after=echoTrailDecks(g.progress);assert.notDeepEqual(after,before);
 };
 door('echoTrailEntry'); rest();
 mirror();mirror();mirror();rest();
 steps([[143,198,513],[251,316,467],[372,438,421],[500,562,374],[644,708,332],[794,850,289],[934,996,246],[1091,1151,203]]);
 door('echoTypeStair');rest();mirror();rest();
 steps([[360,414,803],[495,550,756],[622,684,710],[629,574,664],[649,713,618],[789,850,572],[919,976,526],[914,877,480],[972,1027,434]]);
 door('echoGaugeCrest');rest();mirror();rest();
 // The return portal is physically present in geometry but not usable or discovered without the wax mark.
 const locked=ROOMS.echoWaxRidge.passages.find(d=>d.link==='echoWaxReturn');
 walk(locked.at.x);assert.equal(interactionAt(g),null);assert(!g.progress.discovered.includes('echoWaxReturn'));
 steps([[365,423,559],[489,550,513],[626,685,467],[768,827,421],[909,976,375],[1053,1112,329],[1183,1244,285]]);
 action(ECHO_TRAIL_SEAL,'echoTrailStamp');assert.equal(g.progress.echoTrail.seal,true);
 walk(1530);land(605);door('echoWaxReturn');
 assert(writeChronicleSave(g.progress));assert.equal(readChronicleSave()?.echoTrail.seal,true);
 door('echoWaxReturn');door('echoGaugeCrest');
 walk(1188);land(850);door('echoTypeStair');
 walk(1496);land(560);door('echoTrailEntry');
 assert.equal(g.progress.room,'bellHomeLanding');assert(canUsePassage(g.progress,ROOMS.bellHomeLanding.passages.find(d=>d.link==='walkwayHome')));
 assert(writeChronicleSave(g.progress));assert.equal(readChronicleSave()?.hero,hero);
 return g;
}
const locked=createChronicle({...base(),daybreak:false});
assert(!canUsePassage(locked.progress,ECHO_TRAIL_CONNECTIONS.bellHomeLanding));
const g=run(createChronicle(base(),336),'ronin');
run(createChronicle({...base(),hero:'akari'},640),'akari');
run(createChronicle({...base(),hero:'ren'},800),'ren');
assert.equal(dirs.size,ECHO_TRAIL_ROUTES.length*2);
for(const bad of [
 {...g.progress,visited:g.progress.visited.filter(id=>id!=='echoGaugeWell')},
 {...g.progress,discovered:g.progress.discovered.filter(id=>id!=='echoTypeStair')},
 {...g.progress,echoTrail:{turned:['echoWaxRidge']}},
]){
 assert(writeChronicleSave(bad));assert.equal(readChronicleSave(),null,'forged or detached optional trail must not produce a working slot');
}
kv.set(CHRONICLE_SAVE_KEY,JSON.stringify({...g.progress,version:23}));assert.equal(readChronicleSave(),null);
const current=g.progress,edges=ALL_ROOM_IDS.flatMap(from=>ROOMS[from].passages.filter(d=>current.discovered.includes(d.link)).map(d=>({id:d.link,from,to:d.to})));
const chart=atlasLayout(ALL_ROOM_IDS,[...ROOM_IDS],[]);
assert(!ECHO_TRAIL_ROOMS.some(id=>chart.places.has(id)),'unexplored side rooms never appear');
const opened=atlasLayout(ALL_ROOM_IDS,current.visited,edges);
assert(ECHO_TRAIL_ROOMS.every(id=>opened.places.has(id)));assert(ECHO_TRAIL_ROUTES.every(id=>opened.paths.has(id)));
console.log('PASS E14: 100 core + 3 reflected rooms; 3 player types; 4 real reciprocal passages, grounded mirrors and stamp; v24 saves, old 100-room slot, unearned trails fail, undiscovered rooms absent from atlas.');
