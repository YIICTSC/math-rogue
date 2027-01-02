import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/mini-games/school-clash/schoolRpg.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const R=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
let checks=0;function check(a,msg){assert.ok(a,msg);checks++}function equal(a,b,msg){assert.deepEqual(a,b,msg);checks++}
const round=s=>JSON.parse(JSON.stringify(s));
function restore(s){const r=R.readSchoolRpg(round(s));check(r);equal(r,s);return r;}
for(const mode of ['story','rogue'])for(let seed=0;seed<30;seed++){
 let s=R.createSchoolRpg(mode,seed);
 equal(s,R.createSchoolRpg(mode,seed));
 check(!R.moveRpg(s,'arcade'));check(!R.moveRpg(s,'station','rail'));check(!R.completeChapter(s,1));check(!R.buyRpgGear(s,'wing'));
 const before=round(s);check(!R.useRpgArt(s,'starburst'));equal(s,before);
 check(R.acceptQuest(s,'posters',seed%2?'help':'practice'));
 check(!R.claimQuest(s,'posters'));
 for(let n=0;n<2;n++){const e=R.startEncounter(s,'quest','posters');check(e&&e.foes.length===1);check(!R.moveRpg(s,'road'));check(!R.startEncounter(s,'practice'));check(!R.finishEncounter(s,e.id+1,true));s=restore(s);check(R.finishEncounter(s,e.id,true));check(!R.finishEncounter(s,e.id,true));}
 check(R.claimQuest(s,'posters'));check(!R.claimQuest(s,'posters'));check(s.xp>0);
 check(R.buyRpgGear(s,'foam'));check(R.equipRpgGear(s,'foam'));check(R.rpgStats(s).power>1);
 check(R.moveRpg(s,'road'));check(!R.restRpg(s));check(R.pickupProp(s,'flag'));check(!R.canRpgJump(s));check(!R.propAttack(s,true));for(let i=0;i<5;i++)check(R.propAttack(s));equal(s.prop,null);check(R.canRpgJump(s));
 check(R.pickupProp(s,'ball'));check(R.propAttack(s,true)?.thrown);equal(s.prop,null);
 check(R.setRpgVital(s,60,49));check(R.useRpgItem(s,'tea'));equal(s.hp,75);
 const e=R.startEncounter(s,'practice');check(e);check(R.finishEncounter(s,e.id,false));equal(s.area,'club');equal(s.hp,R.rpgStats(s).maxHp);
 check(R.moveRpg(s,'road'));check(R.completeChapter(s,0));check(!R.completeChapter(s,0));check(R.moveRpg(s,'station'));check(R.saveRpgAt(s));equal(s.checkpointArea,'station');
 check(R.acceptQuest(s,'show','help'));for(let n=0;n<2;n++){const e=R.startEncounter(s,'quest','show');check(e);check(R.finishEncounter(s,e.id,true));}check(R.claimQuest(s,'show'));
 check(R.moveRpg(s,'arcade'));check(R.startRpgArcade(s,'sequence'));check(!R.moveRpg(s,'station'));check(!R.stepRpgArcade(s,0));check(R.hideRpgArcadePattern(s));for(const value of s.arcade.pattern)check(R.stepRpgArcade(s,value));equal(s.arcade.hits,5);check(!R.stepRpgArcade(s,0));s=restore(s);check(R.closeRpgArcade(s));
 check(R.startRpgArcade(s,'prize'));for(const goal of s.arcade.pattern){while(s.arcade.current!==goal)check(R.advanceRpgArcadeMarker(s));check(R.stepRpgArcade(s,goal));}equal(s.arcade.hits,5);check(s.items.capsule>=1);check(R.closeRpgArcade(s));check(R.startRpgArcade(s,'reflection'));for(const goal of s.arcade.pattern)check(R.stepRpgArcade(s,goal));check(R.rpgStats(s).luck>.3);check(R.closeRpgArcade(s));R.advanceRpgTime(s,901);check(R.rpgStats(s).luck<.01);
 check(R.completeChapter(s,1));check(R.moveRpg(s,'garden'));check(s.travelKey);check(R.moveRpg(s,'club','express'));check(R.moveRpg(s,'garden','express'));check(!R.moveRpg(s,'academy','express'));check(R.moveRpg(s,'academy'));check(R.completeChapter(s,2));equal(s.completed,[0,1,2]);
 for(let i=0;i<50;i++)check(R.awardStoryFoe(s,'champion','test:'+i));check(!R.awardStoryFoe(s,'champion','test:1'));equal(s.level,12);
 check(R.setRpgVital(s,60,90));check(R.useRpgArt(s,'breathe'));equal(s.hp,80);const focus=s.focus;check(R.useRpgArt(s,'brace'));check(R.rpgStats(s).defense<1);check(s.focus<focus);check(R.useRpgArt(s,'insight'));equal(s.effects.guard.value,.58);check(R.rpgStats(s).defense>=.25);
 R.advanceRpgTime(s,601);check(!s.effects.guard);check(R.hasTechnique(s,'master'));check(R.rpgCombatProfile(s,{airborne:true,combo:3,charged:true,perfect:true}).damage>R.rpgCombatProfile(s,{}).damage);
 check(R.moveRpg(s,'garden'));check(R.restRpg(s));check(R.useRpgArt(s,'nap'));check(s.effects.rest);R.advanceRpgTime(s,240,true);check(!s.effects.rest);check(R.setRpgVital(s,20,100));check(R.useRpgArt(s,'nap'));R.advanceRpgTime(s,240);equal(s.hp,R.rpgStats(s).maxHp);
 s.items.capsule=7;for(let n=0;n<5;n++)check(R.useRpgItem(s,'capsule'));check(R.rpgWish(s,'credits'));check(!R.rpgWish(s,'growth'));
 s=restore(s);for(const z of [null,{},'{}',{...s,area:'unknown'},{...s,unlocked:0},{...s,encounter:{id:9999999,area:s.area,foes:['sprinter'],source:'practice'}}])equal(R.readSchoolRpg(z),null);
}
let seedRuns=0,events=0;for(let seed=0;seed<100;seed++){const a=R.createSchoolRpg('rogue',seed),b=R.createSchoolRpg('rogue',seed);R.moveRpg(a,'road');R.moveRpg(b,'road');for(let i=0;i<10;i++){equal(R.exploreRpg(a),R.exploreRpg(b));if(a.encounter){events++;equal(a.encounter,b.encounter);R.finishEncounter(a,a.encounter.id,true);R.finishEncounter(b,b.encounter.id,true);}equal(a,b);}seedRuns++;}
console.log(JSON.stringify({checks,fullRuns:60,seedRuns,events,areas:R.RPG_AREAS.length,gear:R.RPG_GEAR.length,items:R.RPG_ITEMS.length,props:R.RPG_PROPS.length,arts:R.RPG_ARTS.length,techniques:R.RPG_TECHNIQUES.length,quests:R.RPG_QUESTS.length,foes:R.RPG_FOES.length}));
