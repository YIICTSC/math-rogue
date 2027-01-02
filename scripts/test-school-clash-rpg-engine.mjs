import assert from 'node:assert/strict';
import {createStory,stepStory} from '../src/mini-games/school-clash/storyEngine.ts';
import {createRunRpg,makeRpgSide,settleRpgSide,activeRpg,syncBattleVital,battleHp} from '../src/mini-games/school-clash/schoolRpgBattle.ts';
import {startEncounter,acceptQuest,claimQuest,buyRpgGear,equipRpgGear,pickupProp,addRpgXp,createSchoolRpg,hasTechnique} from '../src/mini-games/school-clash/schoolRpg.ts';
let ticks=0;
function fight(b,noSkill=false){for(let i=0;i<7000&&b.phase==='play';i++){const p=b.player,e=b.foes.filter(x=>x.hp>0).sort((a,c)=>Math.abs(a.x-p.x)-Math.abs(c.x-p.x))[0];let input={};if(e){const d=e.x-p.x,z=e.z-p.z;input={left:d< -43,right:d>43,up:z<-.04,down:z>.04,heavy:Math.abs(d)<90&&Math.abs(z)<.18&&i%25!==0,light:Math.abs(d)<80&&Math.abs(z)<.18&&i%25===0,skill:!noSkill&&p.meter>=36&&Math.abs(d)<110&&Math.abs(z)<.3};}stepStory(b,input);ticks++;}assert.ok(['clear','win'].includes(b.phase),b.phase);}
const main=createStory(0,1,0,true),r=createRunRpg(main);
assert.equal(r.xp,0);assert.equal(main.phase,'opening');assert.equal(acceptQuest(r,'posters','help'),true);
for(let i=0;i<2;i++){assert.ok(startEncounter(r,'quest','posters'));const b=makeRpgSide(main);assert.ok(b);fight(b);assert.equal(settleRpgSide(main,b),true);assert.equal(settleRpgSide(main,b),false);}
assert.equal(r.quests.posters.progress,2);assert.equal(claimQuest(r,'posters'),true);assert.ok(r.xp>0);
assert.ok(buyRpgGear(r,'foam'));assert.ok(equipRpgGear(r,'foam'));assert.ok(pickupProp(r,'softbat'));assert.ok(startEncounter(r,'practice'));
const side=makeRpgSide(main);fight(side,true);assert.ok(!r.prop||r.prop.durability<6);assert.ok(settleRpgSide(main,side));assert.equal(main.phase,'opening');
assert.ok(r.level>=2);assert.ok(hasTechnique(r,'finish'));assert.ok(battleHp(main)>100);
const old=createStory(0,1,0);assert.equal(activeRpg(old),undefined);assert.equal(battleHp(old),100);
console.log(JSON.stringify({realStoryEngine:true,sideEncounters:3,ticks,level:r.level,xp:r.xp,quest:r.quests.posters,legacyHp:battleHp(old)}));
// A third-chapter player may revisit earlier districts; battle backdrop uses
// the actual district, not the suspended campaign chapter.
const travel=createStory(0,1,0,true),t=createRunRpg(travel);
const {RPG_AREAS,completeChapter,rpgStats,setRpgVital}=await import('../src/mini-games/school-clash/schoolRpg.ts');
completeChapter(t,0);completeChapter(t,1);addRpgXp(t,99999);travel.stage=2;
for(const area of RPG_AREAS){t.area=area.id;setRpgVital(t,rpgStats(t).maxHp,rpgStats(t).maxFocus);startEncounter(t,'practice');const b=makeRpgSide(travel);assert.equal(b.stage,area.chapter,area.id);fight(b);assert.ok(settleRpgSide(travel,b));assert.equal(travel.stage,2);}
console.log('9 district-specific side battle backdrops and suspended third-chapter restoration PASS');
