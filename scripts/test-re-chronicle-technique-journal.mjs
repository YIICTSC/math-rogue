import {collectFinisherSeal} from '../src/mini-games/re-chronicle/chronicleFinisherSeals.ts';
import assert from 'node:assert/strict';
import {CHRONICLE_TECHNIQUES,combatProfile} from '../src/mini-games/re-chronicle/chronicleCombat.ts';
import {createChronicle,interactionAt,selectChronicleHero,stepChronicle,neutralInput} from '../src/mini-games/re-chronicle/simulation.ts';
import {newChronicleProgress,readChronicleSave,writeChronicleSave,ROOM_IDS,ROUTE_IDS,CHRONICLE_SAVE_KEY} from '../src/mini-games/re-chronicle/save.ts';
import {TECHNIQUE_JOURNAL_HEROES,hasTechniqueCast,restoreTechniqueJournal,techniquePlateIn,verifiedCastCue} from '../src/mini-games/re-chronicle/chronicleTechniqueJournal.ts';

const kv=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>kv.get(k)??null,setItem:(k,v)=>kv.set(k,v),removeItem:k=>kv.delete(k)}});
const full=()=>{
 const p=newChronicleProgress();for(const k of Object.keys(p))if(typeof p[k]==='boolean')p[k]=true;
 return Object.assign(p,{room:'hall',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('resonanceWalk')+1),
  discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('resonanceGate')+1)});
};
const press=(g,i={})=>stepChronicle(g,{...neutralInput,...i});
const wait=(g,n)=>{for(let i=0;i<n;i++)press(g);};
function cast(g,command,face=1){
 const prev=g.combat.lastCast;
 for(const s of command){
  press(g,{commandDirection:s==='toward'?(face===1?'right':'left'):s==='away'?(face===1?'left':'right'):s});press(g);
 }
 press(g,{technique:true});return prev!==g.combat.lastCast?g.combat.lastCast:null;
}
for(const room of ['hall','marginaliaStudy','teaLanternCourt']){
 const g=createChronicle({...full(),room}),plate=techniquePlateIn(room);
 for(let i=0;i<600&&g.player.x<plate.x-6;i++)press(g,{direction:1});
 assert.equal(interactionAt(g),'studyTechnique',room+' plate must be reachable in play');
 press(g,{interact:true});
 assert.equal(g.notice,'techniqueRead');assert.deepEqual(g.progress.techniqueJournal.scores,['ronin']);
 assert(!g.progress.techniqueJournal.casts.length,'read does not imply the move was used');
 g.saveNeeded=false;press(g,{interact:true});assert(!g.saveNeeded,'a reread does not resave');
}
const original=createChronicle(newChronicleProgress());
assert.equal(cast(original,[]).id,'dawnSigil','first spell is available before reading');
assert(hasTechniqueCast(original.progress,'ronin','dawnSigil'));
assert(!original.progress.techniqueJournal.scores.length);
const pointblank=createChronicle({...full(),room:'library'});
const wisp=pointblank.field.mobs.find(m=>m.id==='library-wisp');assert(wisp);
Object.assign(pointblank.player,{x:wisp.x-12,y:wisp.y,vx:0,vy:0,face:1,grounded:true});
assert.deepEqual(verifiedCastCue(cast(pointblank,[])),{hero:'ronin',cue:'spell',id:'dawnSigil'});
assert.equal(pointblank.combat.cast,null,'the visible spell already resolved before rendering');
const g=createChronicle(full());
for(const h of TECHNIQUE_JOURNAL_HEROES){
 if(g.progress.hero!==h)assert(selectChronicleHero(g,h));
 const p=combatProfile(h);g.player.face=1;g.combat.mp=g.combat.maxMp;g.saveNeeded=false;
 const plain=cast(g,[]);
 assert.deepEqual(verifiedCastCue(plain),{hero:h,cue:'spell',id:p.spell});
 assert.equal(plain.weapon,p.weapon);assert.equal(g.combat.mp,p.maxMp-CHRONICLE_TECHNIQUES[p.spell].cost);
 assert(g.saveNeeded&&hasTechniqueCast(g.progress,h,p.spell));
 const foreign=TECHNIQUE_JOURNAL_HEROES.find(z=>z!==h);
 assert.equal(verifiedCastCue({...plain,caster:foreign}),null);
 assert.equal(verifiedCastCue({...plain,weapon:p.weapon==='staff'?'katana':'staff'}),null);
 wait(g,148);g.combat.mp=g.combat.maxMp;g.player.face=-1;g.saveNeeded=false;
 collectFinisherSeal(g.progress,h);
 const finish=cast(g,p.command,-1);
 assert.deepEqual(verifiedCastCue(finish),{hero:h,cue:'finisher',id:p.finisher});
 assert.equal(g.combat.mp,p.maxMp-CHRONICLE_TECHNIQUES[p.finisher].cost);
 assert(g.saveNeeded&&hasTechniqueCast(g.progress,h,p.finisher));
 wait(g,147);
 assert.deepEqual(verifiedCastCue(finish),{hero:h,cue:'finisher',id:p.finisher});
}
assert.equal(g.progress.techniqueJournal.casts.length,24);
assert(writeChronicleSave(g.progress));assert.deepEqual(readChronicleSave()?.techniqueJournal,restoreTechniqueJournal(g.progress.techniqueJournal));
const failed=createChronicle(full());failed.combat.mp=0;
assert.equal(cast(failed,[]),null);assert.equal(failed.combat.feedback,'lowMp');assert(!failed.progress.techniqueJournal.casts.length);
const invalid=restoreTechniqueJournal({scores:['ren','ren','__proto__'],casts:[{hero:'akari',technique:'dawnSigil'},{hero:'ronin',technique:'dawnSigil'},{hero:'ronin',technique:'dawnSigil'}]});
assert.deepEqual(invalid,{scores:['ren'],casts:[{hero:'ronin',technique:'dawnSigil'}]});
const old=JSON.parse(kv.get(CHRONICLE_SAVE_KEY));delete old.techniqueJournal;old.hero='ren';kv.set(CHRONICLE_SAVE_KEY,JSON.stringify(old));
const migrated=readChronicleSave();assert(migrated);assert.equal(cast(createChronicle(migrated),[]).id,'hushVeil');
console.log('PASS C01: all three real study plates, 24 actual casts, weapon/speaker checks, immediate-impact cast event, old saves and low-MP guard.');
