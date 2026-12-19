import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {MOTH_COLUMN,MOTH_LANTERNS,MOTH_ROOM} from '../src/mini-games/re-chronicle/lanternMoth.ts';
import {atEighty} from './re-chronicle-era-fixtures.mjs';

const all=newChronicleProgress();
for(const k in all)if(typeof all[k]==='boolean')all[k]=true;
const progress={...all,room:MOTH_ROOM,forgeValves:3,relays:3,boundaryMirrors:3,visited:[...atEighty.rooms],discovered:[...atEighty.routes]};
const rig=(save=progress,width=824)=>{
 const g=createChronicle(save,width);
 const tap=(input={})=>stepChronicle(g,{...neutralInput,...input});
 const wait=(pred,ticks,input={})=>{
  for(let i=0;i<ticks&&!pred();i++)tap(input);
  assert(pred(),JSON.stringify([g.progress.room,g.player.x,g.player.y,g.player.vy,g.player.grounded]));
 };
 const walk=(x,ticks=230)=>{
  for(let i=0;i<ticks&&Math.abs(g.player.x-x)>4;i++)tap({direction:Math.sign(x-g.player.x)});
  assert(Math.abs(g.player.x-x)<7,'walk to '+x+': '+g.player.x);
  for(let i=0;i<6;i++)tap();
 };
 const borrow=()=>{
  walk(MOTH_LANTERNS[0].x);assert.equal(interactionAt(g),'mobilityBench');
  tap({interact:true});assert(g.lanternMoth.borrowed);
  assert(!g.mobility.folded&&!g.mobility.ready,'the small paper form is not reused');
 };
 const jumpTo=(x,y)=>{
  tap({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});
  for(let i=0;i<90;i++){
   tap({heldJump:i<34,direction:Math.abs(g.player.x-x)>4?Math.sign(x-g.player.x):0});
   if(Math.abs(g.player.x-x)<11&&g.player.y===y&&g.player.grounded)return;
  }
  assert.fail('jump to '+x+','+y+': '+g.player.x+','+g.player.y);
 };
 return {g,tap,wait,walk,borrow,jumpTo};
};

const locked=rig({...progress,belfryMemory:false});locked.walk(MOTH_LANTERNS[0].x);
assert.notEqual(interactionAt(locked.g),'mobilityBench');locked.tap({interact:true,heldJump:true});
assert(!locked.g.lanternMoth.borrowed&&!locked.g.lanternMoth.lifting);

const usual=rig();usual.walk(MOTH_LANTERNS[0].x);usual.tap({jump:true,heldJump:true});
let usualTop=usual.g.player.y;
for(let i=0;i<110;i++){usual.tap({heldJump:true});usualTop=Math.min(usual.g.player.y,usualTop);}
assert(usualTop>=746,'ordinary jumping does not substitute for 600px of ascent');

for(const t of [14,50,86]){
 const fall=rig(progress,336);fall.borrow();
 for(let i=0;i<t;i++)fall.tap({heldJump:true});
 assert(fall.g.player.y<850&&fall.g.lanternMoth.lifting);
 fall.tap();assert(!fall.g.lanternMoth.lifting);
 fall.wait(()=>fall.g.player.grounded&&fall.g.player.y===850,110);
 assert(fall.g.lanternMoth.borrowed);
 fall.tap({interact:true});assert(!fall.g.lanternMoth.borrowed,'second interaction at the floor lantern returns the form');
}

for(const width of [336,824]){
 const q=rig(progress,width);q.borrow();
 q.wait(()=>q.g.player.y<=MOTH_COLUMN.top+.01,177,{heldJump:true});
 for(let i=0;i<50;i++)q.tap({heldJump:true});
 assert.equal(q.g.player.y,MOTH_COLUMN.top,'holding jump cannot pierce the bounded chimney');
 assert(q.g.cameraY<=130);
 q.walk(353);
 q.wait(()=>q.g.player.grounded&&q.g.player.y===258,90);
 assert(!q.g.lanternMoth.borrowed,'wing form drops away on leaving the light column');
 q.walk(482);q.wait(()=>q.g.player.grounded&&q.g.player.y===278,50);
 q.walk(611);q.jumpTo(685,249);q.walk(739);q.jumpTo(790,223);
 q.walk(845);assert.equal(interactionAt(q.g),'passage');q.tap({interact:true});
 assert.equal(q.g.progress.room,'enamelArchive');
 assert(!q.g.lanternMoth.borrowed&&!q.g.lanternMoth.lifting);
 q.walk(80);q.tap({interact:true});assert.equal(q.g.progress.room,MOTH_ROOM);
 assert.equal(q.g.player.y,223,'old upper return landing preserved');
 assert(!q.g.lanternMoth.borrowed);
 q.walk(76);q.wait(()=>q.g.player.grounded&&q.g.player.y===850,180);
 assert.equal(interactionAt(q.g),'passage');q.tap({interact:true});assert.equal(q.g.progress.room,'papercutRun');
}

const retry=rig();retry.borrow();
for(let i=0;i<40;i++)retry.tap({heldJump:true});
retry.g.player.hearts=0;retry.wait(()=>retry.g.notice==='defeat',20);
assert.equal(retry.g.player.y,850);assert.equal(retry.g.player.x,203);assert(!retry.g.lanternMoth.borrowed);
retry.borrow();

let wire;
globalThis.localStorage={setItem:(key,value)=>{if(key===CHRONICLE_SAVE_KEY)wire=value;},getItem:key=>key===CHRONICLE_SAVE_KEY?wire:null};
assert(writeChronicleSave(progress));
assert(!JSON.stringify(JSON.parse(wire)).includes('lanternMoth'),'borrowed forms are never saved');
assert.equal(readChronicleSave()?.room,MOTH_ROOM,'current workshop checkpoint still reads');
const previous={...JSON.parse(wire),version:23};wire=JSON.stringify(previous);
assert.equal(readChronicleSave()?.room,MOTH_ROOM,'pre-existing workshop checkpoint remains valid');
assert(!createChronicle(readChronicleSave()).lanternMoth.borrowed);
wire=JSON.stringify({version:1,room:'hall',cleared:false,leap:false,recovered:false,studied:false});
assert.equal(readChronicleSave()?.room,'hall');
assert.equal(createChronicle(readChronicleSave()).lanternMoth.borrowed,false);
console.log('PASS lantern moth: intentional borrow/release; physical updraft and held ceiling; full new route and return at both view widths; failed attempts and death recover safely; old v1/v23 and current saves.');

