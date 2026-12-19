import {collectFinisherSeal} from '../src/mini-games/re-chronicle/chronicleFinisherSeals.ts';
import assert from 'node:assert/strict';
import {ABYSS_HEROES} from '../src/components/school-dungeon/dungeons2/roster.ts';
import {DUNGEONS2_HERO_IDS,dungeons2Profile} from '../src/mini-games/re-chronicle/dungeons2Guests.ts';
import {CHRONICLE_TECHNIQUES,combatProfile} from '../src/mini-games/re-chronicle/chronicleCombat.ts';
import {createChronicle,selectChronicleHero,stepChronicle,neutralInput} from '../src/mini-games/re-chronicle/simulation.ts';
import {newChronicleProgress,readChronicleSave,writeChronicleSave,ROOM_IDS,ROUTE_IDS} from '../src/mini-games/re-chronicle/save.ts';

const kv=new Map();Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>kv.get(k)??null,setItem:(k,v)=>kv.set(k,v)}});
const makeValid=()=>{
  const p=newChronicleProgress();
  for(const k of Object.keys(p))if(typeof p[k]==='boolean')p[k]=true;
  return Object.assign(p,{room:'resonanceWalk',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('resonanceWalk')+1),
    discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('resonanceGate')+1)});
};
assert.deepEqual(DUNGEONS2_HERO_IDS,ABYSS_HEROES.map(h=>h.id));
assert.equal(new Set(DUNGEONS2_HERO_IDS.map(id=>dungeons2Profile(id).sheet)).size,9);
const movement=(g,edges)=>{for(const edge of edges){
  const commandDirection=edge==='toward'?'right':edge==='away'?'left':edge;
  stepChronicle(g,{...neutralInput,commandDirection});stepChronicle(g,neutralInput);
}};
const original=createChronicle(newChronicleProgress());
assert(!selectChronicleHero(original,DUNGEONS2_HERO_IDS[0]));
assert(!selectChronicleHero(original,'akari'));assert(!selectChronicleHero(original,'ren'));
const range=new Set(),recovery=new Set();
for(const id of DUNGEONS2_HERO_IDS){
  const g=createChronicle(makeValid(),640), {design,canon}=dungeons2Profile(id);
  const effective=combatProfile(id);
  assert(selectChronicleHero(g,id));assert(g.saveNeeded);
  assert(writeChronicleSave(g.progress));
  assert.equal(readChronicleSave().hero,id);
  assert.equal(readChronicleSave().belfryMemory,true);
  const x=g.player.x;stepChronicle(g,{...neutralInput,direction:1});assert(g.player.x>x,'moves using actual tick');
  stepChronicle(g,{...neutralInput,attack:true});assert.equal(g.player.attack,design.recovery);
  recovery.add(g.player.attack);range.add(design.normalRange);
  for(let n=0;n<10;n++)stepChronicle(g,neutralInput);
  if(design.ranged){assert.equal(g.star?.guestColor,dungeons2Profile(id).color);assert.equal(g.star?.vx,design.ranged[0]);}
  for(let n=0;n<35;n++)stepChronicle(g,neutralInput);
  stepChronicle(g,{...neutralInput,technique:true});assert.equal(g.combat.cast?.id,effective.spell);
  assert.equal(CHRONICLE_TECHNIQUES[effective.spell].label[0],canon.skills[0].name);
  for(let n=0;n<140;n++)stepChronicle(g,neutralInput);
  g.combat.mp=g.combat.maxMp;
 collectFinisherSeal(g.progress,id);
  movement(g,effective.command);
  stepChronicle(g,{...neutralInput,technique:true});assert.equal(g.combat.cast?.id,effective.finisher);
  assert.equal(CHRONICLE_TECHNIQUES[effective.finisher].label[0],canon.skills[2].name);
  for(let n=0;n<120;n++)stepChronicle(g,neutralInput);
  stepChronicle(g,{...neutralInput,swap:true});assert.equal(g.progress.hero,'ronin');
  stepChronicle(g,{...neutralInput,swap:true});assert.equal(g.progress.hero,'akari');
  stepChronicle(g,{...neutralInput,swap:true});assert.equal(g.progress.hero,'ren');
}
assert(range.size>=5&&recovery.size>=6);
console.log('PASS Dungeons 2: nine canonical guests, actual movement/normal attack/two techniques, save roundtrip, legacy cycle');
