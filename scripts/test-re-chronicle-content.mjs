import assert from 'node:assert/strict';
import { CHRONICLE_SAVE_KEY, ROOM_IDS, ROUTE_IDS, newChronicleProgress, readChronicleSave, writeChronicleSave } from '../src/mini-games/re-chronicle/save.ts';
import { ROOMS, canUsePassage } from '../src/mini-games/re-chronicle/world.ts';
import { getChronicleFieldNotes } from '../src/mini-games/re-chronicle/fieldNotes.ts';

const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)
},configurable:true});
const decode=save=>{memory.set(CHRONICLE_SAVE_KEY,JSON.stringify(save));return readChronicleSave();};
const fresh=newChronicleProgress(), door=ROOMS.rememberedClassroom.passages.find(p=>p.link==='belfryDoor');
assert(door);
assert.equal(door.to,'echoBelfry');
assert.equal(canUsePassage(fresh,door),false);
assert.deepEqual(getChronicleFieldNotes(fresh).map(n=>n.id),['chalk']);
const before={...fresh};
for(const [k,v] of Object.entries(before)) if(typeof v==='boolean')before[k]=true;
Object.assign(before,{version:16,room:'rememberedClassroom',hero:'akari',relays:3,forgeValves:3,boundaryMirrors:3,
  visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('rememberedClassroom')+1),discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('schoolReturn')+1)});
delete before.belfryMemory;delete before.renJoined;
const migrated=decode(before);
assert(migrated);
assert.equal(migrated.belfryMemory,false);
assert.equal(canUsePassage(migrated,door),true);
assert(!getChronicleFieldNotes(migrated).some(n=>n.room==='echoBelfry'));
assert.equal(decode({...before,visited:[...before.visited,'echoBelfry']}),null);
assert.equal(decode({...before,discovered:[...before.discovered,'belfryDoor']}),null);
const arrived={...migrated,room:'echoBelfry',visited:[...migrated.visited,'echoBelfry'],discovered:[...migrated.discovered,'belfryDoor']};
assert(writeChronicleSave(arrived));
assert.deepEqual(readChronicleSave(),arrived);
const notes=getChronicleFieldNotes(arrived), locked=notes.find(n=>n.room==='echoBelfry');
assert(locked&&!locked.unlocked&&locked.text.en===''&&locked.hint.kana);
assert.equal(canUsePassage(arrived,ROOMS.echoBelfry.passages[0]),true);
assert.equal(ROOMS.echoBelfry.passages[0].to,'rememberedClassroom');
const restored=decode({...arrived,version:17,belfryMemory:true});
assert(restored?.belfryMemory);
const completed=getChronicleFieldNotes(restored);
assert.equal(new Set(completed.map(n=>n.id)).size,completed.length);
assert.equal(completed.length,9);
for(const n of completed)for(const locale of ['ja','kana','en'])assert(n.unlocked&&n.title[locale]&&n.text[locale]&&n.hint[locale]);
assert.equal(decode({...arrived,version:17,daybreak:false}),null);
assert.equal(decode({...migrated,version:17,belfryMemory:true}),null);
assert.equal(decode({...arrived,version:17,belfryMemory:1}),null);
console.log('PASS: nine field notes, three locales, spoiler masking, two-way postgame entrance, v16 migration and v17 persistence.');
