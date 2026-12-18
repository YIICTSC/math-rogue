import assert from 'node:assert/strict';
import {createChronicle,selectChronicleHero,stepChronicle,neutralInput} from '../src/mini-games/re-chronicle/simulation.ts';
import {ROOM_IDS,ROUTE_IDS,newChronicleProgress,readChronicleSave,writeChronicleSave,decodeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {selectChronicleSlot,previewFileAction,confirmFileAction} from '../src/mini-games/re-chronicle/chronicleSaveSlots.ts';
import {DUNGEONS2_HERO_IDS} from '../src/mini-games/re-chronicle/dungeons2Guests.ts';
function memory(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
globalThis.localStorage=memory();globalThis.sessionStorage=memory();
const done=newChronicleProgress();for(const k in done)if(typeof done[k]==='boolean')done[k]=true;
Object.assign(done,{visited:[...ROOM_IDS],discovered:[...ROUTE_IDS],room:'bellHomeLanding',forgeValves:3,relays:3,boundaryMirrors:3,
 companions:{owned:['leaflight','cinderwing'],active:'leaflight'},surveyKit:{calibrated:true,reserve:1,opened:['chalkFold'],mode:'manual'},mirrorPosts:['school','archive','forge']});
assert(selectChronicleSlot('B'));const b=createChronicle(done,390);assert(selectChronicleHero(b,DUNGEONS2_HERO_IDS[4]));assert(writeChronicleSave(b.progress));
const saved=readChronicleSave();assert.equal(saved.hero,DUNGEONS2_HERO_IDS[4]);assert.equal(saved.visited.length,100);assert.equal(saved.mirrorPosts.length,3);assert.equal(saved.surveyKit.reserve,1);assert.equal(saved.companions.active,'leaflight');
const valid=s=>!!decodeChronicleSave(s);const copy=previewFileAction({kind:'copy',from:'B',to:'C'},valid);assert(copy);assert.equal(confirmFileAction(copy,valid),'ok');
assert(selectChronicleSlot('C'));const g=createChronicle(readChronicleSave(),640);assert.deepEqual(g.progress,saved);assert(selectChronicleHero(g,DUNGEONS2_HERO_IDS[1]));stepChronicle(g,{...neutralInput,technique:true});assert(g.combat.cast);assert(writeChronicleSave(g.progress));assert(selectChronicleSlot('B'));assert.deepEqual(readChronicleSave(),saved);
assert(selectChronicleSlot('A'));assert.equal(readChronicleSave(),null);
console.log('PASS: 100-room endgame save, guest spell, active companion, calibrated reserve and three registered mirrors survive slot copy/reload; independent guest and blank primary slot unchanged.');
