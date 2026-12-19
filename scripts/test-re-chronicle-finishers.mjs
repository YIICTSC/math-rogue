import assert from 'node:assert/strict';
import {combatProfile,CHRONICLE_TECHNIQUES} from '../src/mini-games/re-chronicle/chronicleCombat.ts';
import {FINISHER_SEALS,FINISHER_ART_DIR,finisherArtId,finisherLearned} from '../src/mini-games/re-chronicle/chronicleFinisherSeals.ts';
import {TECHNIQUE_JOURNAL_HEROES} from '../src/mini-games/re-chronicle/chronicleTechniqueJournal.ts';
import {createChronicle,interactionAt,neutralInput,ROOMS,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {decodeChronicleSave,newChronicleProgress,readChronicleSave,ROOM_IDS,ROUTE_IDS,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {existsSync,readFileSync} from 'node:fs';

const kv=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:key=>kv.get(key)??null,setItem:(key,value)=>kv.set(key,value)}});
const press=(g,i={})=>stepChronicle(g,{...neutralInput,...i});
const wait=(game,n)=>{for(let i=0;i<n;i++)press(game);};
const faceCommand=(g,key)=>key==='toward'?(g.player.face===1?'right':'left'):key==='away'?(g.player.face===1?'left':'right'):key;
const cast=(g,command=[])=>{
 const before=g.combat.lastCast;
 for(const key of command){press(g,{commandDirection:faceCommand(g,key)});press(g);}
 press(g,{technique:true});return g.combat.lastCast===before?null:g.combat.lastCast;
};
const complete=()=>{
 const p=newChronicleProgress();
 for(const flag of Object.keys(p))if(typeof p[flag]==='boolean')p[flag]=true;
 return Object.assign(p,{room:'resonanceWalk',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('resonanceWalk')+1),
  discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('resonanceGate')+1)});
};
assert.deepEqual(Object.keys(FINISHER_SEALS),TECHNIQUE_JOURNAL_HEROES);
assert.equal(new Set(Object.values(FINISHER_SEALS).map(s=>s.room)).size,12);
assert.equal(new Set(TECHNIQUE_JOURNAL_HEROES.map(finisherArtId)).size,12);
for(const [hero,seal] of Object.entries(FINISHER_SEALS)){
 const room=ROOMS[seal.room], support=room.platforms.concat(room.oneWayPlatforms??[]);
 assert(support.some(([x,y,w])=>seal.x>=x+10&&seal.x<=x+w-10&&seal.y===y),hero+' seal should stand on a visible, solid foothold');
 assert(room.passages.every(p=>Math.abs(p.at.x-seal.x)>=63||Math.abs(p.at.y-seal.y)>=42),hero+' seal must not steal an exit');
 const file='public/'+FINISHER_ART_DIR+finisherArtId(hero)+'.webp';
 if(process.env.REQUIRE_FINISHER_ART==='1'||existsSync(file)){
   const image=readFileSync(file);assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP');assert(image.length<400_000);
 }
 const p=complete(), profile=combatProfile(hero);
 const encounter=createChronicle({...p,hero});
 assert(!finisherLearned(encounter.progress,hero));
 assert.equal(cast(encounter,profile.command),null);
 assert.equal(encounter.combat.feedback,'locked');
 assert.equal(encounter.combat.mp,profile.maxMp);
 assert.equal(encounter.finisherFx,null,'a locked ability cannot emit a cue');
 assert.equal(cast(encounter).id,profile.spell);
 assert.equal(encounter.finisherFx,null,'ordinary spells do not emit a finisher cue');
 const exploration=createChronicle({...p,hero,room:seal.room});
 // Every endpoint is tested through the real use input and simulation, not a synthetic unlock API.
 Object.assign(exploration.player,{x:seal.x,y:seal.y,vx:0,vy:0,grounded:true});
 assert.equal(interactionAt(exploration),'finisherSeal',hero);
 press(exploration,{interact:true});
 assert.equal(exploration.notice,'finisherLearned');assert.equal(exploration.finisherReward,hero);
 assert(finisherLearned(exploration.progress,hero)&&exploration.saveNeeded);
 assert.equal(interactionAt(exploration),null);
 exploration.saveNeeded=false;press(exploration,{interact:true});assert(!exploration.saveNeeded);
 // Roundtrip from a valid progress checkpoint via the documented save interface.
 assert(writeChronicleSave({...encounter.progress,techniqueJournal:exploration.progress.techniqueJournal}));
 const restored=readChronicleSave();assert(restored&&finisherLearned(restored,hero));
 const g=createChronicle(restored);
 wait(g,2);g.combat.mp=0;
 assert.equal(cast(g,profile.command),null);assert.equal(g.finisherFx,null);assert.equal(g.combat.feedback,'lowMp');
 g.combat.mp=g.combat.maxMp;
 assert.equal(cast(g,profile.command)?.id,profile.finisher);
 const event=g.finisherFx;assert.equal(event?.hero,hero);
 assert.equal(g.combat.mp,g.combat.maxMp-CHRONICLE_TECHNIQUES[profile.finisher].cost);
 assert.equal(cast(g,profile.command),null,'cooldown rejects repeated finisher');
 assert.equal(g.finisherFx,event,'rejected retry does not replay the sequence');
 wait(g,150);assert.equal(g.finisherFx,null,'one-shot event expires');
}
for(const viewWidth of [640,336]){
 // Physical traversal from the default checkpoint to the early optional shelf.
 const g=createChronicle(newChronicleProgress(),viewWidth);
 for(let i=0;i<350&&g.player.x<717;i++)press(g,{direction:1});
 press(g,{direction:1,jump:true,heldJump:true});
 for(let i=0;i<75&&g.player.x<774;i++)press(g,{direction:1,heldJump:true});
 wait(g,30);
 assert.equal(interactionAt(g),'finisherSeal','early physical reward reachable at '+viewWidth);
 press(g,{interact:true});
 assert(writeChronicleSave(g.progress));
 const restored=readChronicleSave();assert(restored&&finisherLearned(restored,'ronin'));
 // Room and combat rules remain real. Put the player at the combat test's approach point.
 const combat=createChronicle({...restored,room:'court'},viewWidth); const target=combat.guardian;
 assert(target);Object.assign(combat.player,{x:target.x-50,y:target.y,face:1,vx:0,vy:0,grounded:true});
 assert.equal(cast(combat,['down','toward'])?.id,'dawnCleave');
 wait(combat,25);assert.equal(target.hp,2,'Ronin finisher must deal its actual 2 damage once');
}
const guard=createChronicle({...complete(),hero:'dungeons2-flora',techniqueJournal:{casts:[],scores:[],seals:['dungeons2-flora']}});
assert.equal(cast(guard,combatProfile(guard.progress.hero).command)?.id,'dungeons2-flora-finisher');
assert(guard.player.invulnerable>60,'Flora unlock must still create its actual shield');
const legacyProgress={...complete(),techniqueJournal:{scores:['akari'],casts:[{hero:'ronin',technique:'dawnCleave'}]}};
const legacy=decodeChronicleSave(JSON.stringify({...legacyProgress,version:24}));
assert(legacy&&finisherLearned(legacy,'ronin'));assert(!finisherLearned(legacy,'akari'),'a vague score does not falsely award a seal');
const v1=decodeChronicleSave(JSON.stringify({...newChronicleProgress(),version:1}));
assert(v1&&!finisherLearned(v1,'ronin'));
const invalid=decodeChronicleSave(JSON.stringify({...complete(),version:24,techniqueJournal:{seals:['constructor','ronin','ronin'],casts:[],scores:[]}}));
assert.deepEqual(invalid.techniqueJournal.seals,['ronin']);
const training=createChronicle(newChronicleProgress(),640,false,true);
assert.equal(cast(training,['down','toward'])?.id,'dawnCleave');
assert(!training.saveNeeded&&!finisherLearned(training.progress,'ronin'),'practice cannot unlock a campaign art');
console.log('PASS: 12 real seal interactions + roster variants, early physical route at both view widths, HP/guard, cooldown/one-shot, slot save + legacy + practice.');

