import assert from 'node:assert/strict';
import {PROLOGUE_BENCH,advancePrologue,prologueCanInspect,prologueProgress} from '../src/mini-games/re-chronicle/chroniclePrologue.ts';
import {createChronicle,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave,ROOM_IDS} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS} from '../src/mini-games/re-chronicle/world.ts';

const old=JSON.stringify({...newChronicleProgress(),version:2,room:'basement',leap:true,cleared:true,unrecognized:'do not rewrite'});
let writes=0;
const files=new Map([[CHRONICLE_SAVE_KEY,old],['gakuro.other-mode','unrelated progress']]);
globalThis.localStorage={getItem:k=>files.get(k)??null,setItem(k,v){writes++;files.set(k,v);}};
const before=[...files];const original=readChronicleSave();assert.equal(original.room,'basement');
const progress=prologueProgress();
assert.deepEqual(progress,newChronicleProgress(),'prologue is independent of the active save');
const g=createChronicle(progress,390);
assert.equal(g.progress.room,'hall');
assert.equal(g.field.mobs.length,0);assert.equal(g.guardian,null);
assert.equal(ROOM_IDS.length,100);
assert.deepEqual(ROOMS.hall.platforms[0],PROLOGUE_BENCH);
let stage='move';
function frame(keys={}){
 const {inspect=false,...gameInputs}=keys;
 stepChronicle(g,{...neutralInput,...gameInputs,interact:false});
 stage=advancePrologue(stage,g.player,inspect);
}
frame({inspect:true});assert.equal(stage,'move');
for(let i=0;i<18;i++)frame({direction:-1});
assert.equal(stage,'move','walking away cannot complete move');
for(let i=0;i<100&&g.player.x<197;i++)frame({direction:1});
assert.equal(stage,'jump');
while(g.player.x<268)frame({direction:1});
frame({inspect:true});assert.equal(stage,'jump','pressing beneath the bench is not inspection');
while(g.player.x>190)frame({direction:-1});
for(let i=0;i<7;i++)frame();
let sawAir=false;
for(let i=0;i<45&&stage==='jump';i++){
 frame({direction:g.player.x<266?1:0,heldJump:true,jump:i===0});
 if(!g.player.grounded)sawAir=true;
}
assert(sawAir);
assert.equal(stage,'inspect',JSON.stringify(g.player));
assert.equal(g.player.y,PROLOGUE_BENCH[1]);assert.equal(g.player.grounded,true);
assert(prologueCanInspect(stage,g.player));
for(let i=0;i<26;i++)frame({direction:-1});
frame({inspect:true});assert.equal(stage,'inspect','walking away disables inspection');
for(let i=0;i<10;i++)frame();
for(let i=0;i<45&&!prologueCanInspect(stage,g.player);i++)frame({direction:g.player.x<265?1:0,heldJump:true,jump:i===0});
assert(prologueCanInspect(stage,g.player),JSON.stringify(g.player));
frame({inspect:true});assert.equal(stage,'done');
frame({direction:-1});assert.equal(stage,'done');
assert.deepEqual([...files],before);assert.equal(writes,0);
assert.deepEqual(readChronicleSave(),original);
console.log('RE:CHRONICLE prologue: real movement, jump/landing, misplaced interaction rejected, optional opening has no save state; 100 registered rooms.');
