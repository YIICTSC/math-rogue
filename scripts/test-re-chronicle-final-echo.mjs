import assert from 'node:assert/strict';
import {FINAL_ECHO_POINTS,FINAL_ECHO_LEDGES,finalEchoAction,canExploreFinalEcho,paperBirdAt} from '../src/mini-games/re-chronicle/finalEcho.ts';
import {CHRONICLE_SAVE_KEY,ROOM_IDS,ROUTE_IDS,readChronicleSave,writeChronicleSave,newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
import {selectChronicleSlot,chronicleSlotKey} from '../src/mini-games/re-chronicle/chronicleSaveSlots.ts';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';

const kv=new Map();Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>kv.get(k)??null,setItem:(k,v)=>kv.set(k,v)}});
const flags=newChronicleProgress();
for(const k of Object.keys(flags))if(typeof flags[k]==='boolean')flags[k]=true;
const p={...flags,room:'bellHomeLanding',visited:[...ROOM_IDS],discovered:ROUTE_IDS.filter(id=>id!=='walkwayHome'),relays:3,boundaryMirrors:3,forgeValves:3};
const g=createChronicle(p,336);
const tick=(input={})=>stepChronicle(g,{...neutralInput,...input});
const pos=()=>[g.progress.room,g.player.x,g.player.y];
const walk=(t)=>{
 for(let n=0;n<650&&Math.abs(g.player.x-t)>4;n++)tick({direction:Math.sign(t-g.player.x)});
 assert(Math.abs(g.player.x-t)<5,'walk '+t+' got '+pos());
 for(let i=0;i<8;i++)tick();
};
const jump=(x,y)=>{
 tick({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});
 for(let n=0;n<110;n++){
   tick({heldJump:n<26,direction:Math.abs(x-g.player.x)>3?Math.sign(x-g.player.x):0});
   if(g.player.grounded&&g.player.y===y&&Math.abs(x-g.player.x)<7)return;
 }
 assert.fail('jump '+x+'/'+y+' got '+pos());
};
const interact=(action)=>{
  assert.equal(interactionAt(g),action,pos().join('/'));
  g.saveNeeded=false;tick({interact:true});
};
const before={room:p.room,daybreak:true,endEcho:true,visits:p.visited.length,roster:p.hero};
assert(!canExploreFinalEcho({...p,belfryMemory:false}));
assert(!canExploreFinalEcho({...p,visited:p.visited.filter(v=>v!=='turntableLoft')}));
assert(!finalEchoAction({...p,daybreak:false},undefined,FINAL_ECHO_POINTS.mirror,true));
assert(writeChronicleSave(g.progress));const slotA=kv.get(CHRONICLE_SAVE_KEY);assert(!readChronicleSave().finalEcho);
assert(selectChronicleSlot('B'));

walk(418);interact('echoMirror');assert(g.finalEchoScene?.active);assert(!g.saveNeeded);
walk(609);interact('echoWatch');assert(g.saveNeeded);assert(g.progress.finalEcho.guided);
const flight1=paperBirdAt(g.finalEchoScene,g.tick,g.player,g.progress.finalEcho);
for(let i=0;i<52;i++)tick();
const flight2=paperBirdAt(g.finalEchoScene,g.tick,g.player,g.progress.finalEcho);
assert(flight2.x>flight1.x+180&&flight2.y<flight1.y-80);
walk(970);interact('echoWindow');assert.equal(g.progress.finalEcho.epilogue,'quiet');assert(g.saveNeeded);
assert(writeChronicleSave(g.progress));assert.equal(readChronicleSave().finalEcho.epilogue,'quiet');

// Move from old ground using actual controls, then land on every newly activated echo ledge.
walk(390);jump(433,395);walk(508);jump(559,352);
jump(590,FINAL_ECHO_LEDGES[0][1]);walk(646);jump(705,FINAL_ECHO_LEDGES[1][1]);
walk(767);jump(824,FINAL_ECHO_LEDGES[2][1]);walk(881);jump(947,FINAL_ECHO_LEDGES[3][1]);
walk(1022);jump(1080,FINAL_ECHO_LEDGES[4][1]);walk(1135);
interact('echoRescue');assert(g.finalEchoScene.carrying);
assert.equal(g.progress.finalEcho.epilogue,'quiet','carrying alone does not overwrite the file');
assert(!g.saveNeeded);
walk(1280);for(let f=0;f<70&&!g.player.grounded;f++)tick();assert(g.player.grounded&&g.player.y===438,'safe descent reaches the ordinary floor');walk(970);interact('echoWindow');
assert.deepEqual(g.progress.finalEcho,{guided:true,rescued:true,epilogue:'letter'});
assert(g.saveNeeded);assert(writeChronicleSave(g.progress));assert.equal(readChronicleSave().finalEcho.epilogue,'letter');
assert.equal(kv.get(CHRONICLE_SAVE_KEY),slotA);
const b=readChronicleSave();assert.equal(b.visited.length,before.visits);
assert(b.daybreak&&b.endEcho&&b.room===before.room&&b.hero===before.roster);
assert(!createChronicle(b).finalEchoScene,'the safe checkpoint reloads normal geometry without a carried bird');
interact('echoWindow');assert(!g.saveNeeded,'the optional ending can be reread without writing');
walk(418);interact('echoMirror');assert(!g.finalEchoScene);assert(!g.saveNeeded);
walk(1172);interact('passage');assert.equal(g.progress.room,'hall');
assert(g.progress.daybreak&&g.progress.endEcho&&g.progress.finalEcho.epilogue==='letter');
assert(writeChronicleSave(g.progress));assert.equal(readChronicleSave().room,'hall');

// Invalid optional payload is discarded; it never invalidates a valid campaign save.
const bKey=chronicleSlotKey('B'),raw=JSON.parse(kv.get(bKey));
kv.set(bKey,JSON.stringify({...raw,finalEcho:{wrong:1}}));const old=readChronicleSave();
assert(old&&old.daybreak&&!old.finalEcho&&old.room==='hall');
assert(selectChronicleSlot('A'));assert.equal(kv.get(CHRONICLE_SAVE_KEY),slotA);
console.log('PASS final echo: real phase, guide, all echo ledge collisions, optional rescue, two epilogues, save slot isolation and unmodified original ending');
