import assert from 'node:assert/strict';
import {INPUT_PROFILE_KEY,changeChronicleBinding,defaultInputProfile,readInputProfile,restoreInputProfile,writeInputProfile}
  from '../src/mini-games/re-chronicle/chronicleInputs.ts';
import {PAD_ACTIONS,PAD_BINDINGS,changePadBinding,padBindingFor,readChroniclePadCommands,restorePadBindings}
  from '../src/mini-games/re-chronicle/chronicleGamepad.ts';
import {chronicleSlotKey} from '../src/mini-games/re-chronicle/chronicleSaveSlots.ts';

// A virtual standard pad sample, not hardware. Verify which real gameplay input is requested each frame.
const frame=(physical=[],edge=physical,more={})=>({active:true,y:0,
  buttons:Array.from({length:17},(_,i)=>physical.includes(i)),pressed:Array.from({length:17},(_,i)=>edge.includes(i)),...more});
const record=Object.fromEntries(['A','B','C'].map(slot=>[chronicleSlotKey(slot),'adventure '+slot]));
const storage=new Map(Object.entries(record));
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),
}});
const defaults=defaultInputProfile();
const legacy={...defaults,pad:undefined,hand:'left',keys:{jump:'KeyZ'},contrast:true,sound:'voice'};
const restored=restoreInputProfile(legacy);
assert.deepEqual(restored.pad,{});
assert.equal(PAD_ACTIONS.length,8,'obsolete manual Study is no longer assignable');
const beforeStudyRemoval=restoreInputProfile({...legacy,keys:{jump:'KeyF',study:'Space'},pad:{jump:5,study:0}});
assert.deepEqual(beforeStudyRemoval.keys,{jump:'KeyF'},'custom KeyF remains on its chosen action');
assert.deepEqual(beforeStudyRemoval.pad,{jump:5},'custom RB assignment survives removal of the Study action');
assert(readChroniclePadCommands(beforeStudyRemoval.pad,frame([5]),false).jump);
assert(!Object.values(readChroniclePadCommands(defaults.pad,frame([5]),false)).some(Boolean),'unassigned RB does not open the obsolete quiz');
assert.equal(padBindingFor(changePadBinding(defaults.pad,'interact',5),'interact'),5,'RB is selectable as a free binding');
assert.equal(restored.keys.jump,'KeyZ');
assert.equal(restored.hand,'left');
assert.equal(restored.sound,'voice');
assert.equal(restored.contrast,true);
for(const action of PAD_ACTIONS) {
  const input=readChroniclePadCommands(defaults.pad,frame([PAD_BINDINGS[action]]),false);
  assert.deepEqual(PAD_ACTIONS.filter(key=>input[key]),[action],action+' must keep its default action');
}
const first=changePadBinding(defaults.pad,'dash',2);
assert.equal(padBindingFor(first,'dash'),2);assert.equal(padBindingFor(first,'attack'),1);
assert.deepEqual(changePadBinding(first,'dash',1),{});
const pad=changePadBinding(first,'jump',11);
assert.equal(padBindingFor(pad,'attack'),1);
assert.equal(padBindingFor(pad,'jump'),11);
assert(!readChroniclePadCommands(pad,frame([0]),false).jump);
assert(readChroniclePadCommands(pad,frame([11]),false).jump);
const held=readChroniclePadCommands(pad,frame([11],[]),false);
assert(held.jumpHeld&&!held.jump,'held jump does not create a repeat edge');
const combo=readChroniclePadCommands(pad,frame([2,11,7]),false);
assert(combo.dash&&combo.jump&&combo.cast&&!combo.attack);
const swim=readChroniclePadCommands(pad,frame([2]),true);
assert(swim.diveHeld&&!swim.dash);
assert(readChroniclePadCommands(pad,frame([],[],{y:-1}),true).jumpHeld);
assert(readChroniclePadCommands(pad,frame([],[],{y:1}),true).diveHeld);
assert(!Object.values(readChroniclePadCommands(pad,frame([2,11],[2,11],{active:false,y:1}),true)).some(Boolean));
for(const bad of [9,12,13,14,15,16,-1,21,NaN,'2']) assert.equal(changePadBinding(pad,'jump',bad),null);
assert.equal(changePadBinding(pad,'system',1),null);
assert.deepEqual(restorePadBindings({attack:1,dash:1,map:16}),{});
assert.deepEqual(restorePadBindings({jump:11,prototype:0,unrelated:3}),{jump:11});

const saved={...changeChronicleBinding(restored,'map','KeyN'),pad};
assert(writeInputProfile(saved));
assert.deepEqual(readInputProfile(),saved);
assert.equal(JSON.parse(storage.get(INPUT_PROFILE_KEY)).version,1);
assert(writeInputProfile({...readInputProfile(),pad:{}}));
assert.deepEqual(readInputProfile(),{...saved,pad:{}},'gamepad reset must leave keyboard, handedness and other device preferences intact');
for(const [key,value] of Object.entries(record))assert.equal(storage.get(key),value,'a gameplay save must never be rewritten');
console.log('PASS standard gamepad defaults, swap/free buttons, held/swim/edge safety, reserved buttons, old profile, per-device reload, retired Study bindings and independent reset.');
