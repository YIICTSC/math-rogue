import assert from 'node:assert/strict';
import {advancePrologue,prologueCanInspect,prologueProgress} from '../src/mini-games/re-chronicle/chroniclePrologue.ts';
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
assert.equal(ROOMS.hall.floor,300);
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
// Deliberately run under the low ledge and release: the prologue remains
// accessible without synchronized horizontal movement and jump.
while(g.player.x<260)frame({direction:1});
for(let i=0;i<12;i++)frame();
frame({inspect:true});assert.equal(stage,'jump','interacting cannot replace a real jump');
frame({jump:true});assert.equal(stage,'land','a real short jump in place advances');
assert.equal(g.player.grounded,false);
frame({inspect:true});assert.equal(stage,'land','the note cannot be examined in the air');
for(let i=0;i<35&&stage==='land';i++)frame();
assert.equal(stage,'inspect',JSON.stringify(g.player));
assert.equal(g.player.grounded,true);
assert(prologueCanInspect(stage,g.player));
frame({inspect:true});assert.equal(stage,'done');
frame({direction:-1});assert.equal(stage,'done');
assert.deepEqual([...files],before);assert.equal(writes,0);
assert.deepEqual(readChronicleSave(),original);
console.log('RE:CHRONICLE prologue: real movement, jump/landing, misplaced interaction rejected, optional opening has no save state; 100 registered rooms.');
