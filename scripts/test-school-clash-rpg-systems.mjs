import assert from 'node:assert/strict';
import * as R from '../src/mini-games/school-clash/schoolRpg.ts';
import {createStory,stepStory} from '../src/mini-games/school-clash/storyEngine.ts';
import {createRunRpg,makeRpgSide,syncBattleVital} from '../src/mini-games/school-clash/schoolRpgBattle.ts';
let arts=0,gear=0,items=0,props=0,foes=0,quests=0,restore=0;
for(const a of R.RPG_ARTS){
 const s=R.createSchoolRpg('story',9);assert.equal(R.useRpgArt(s,a.id),false);R.addRpgXp(s,99999);R.setRpgVital(s,20,100);const before=R.rpgStats(s),old=s.focus;
 assert.ok(R.useRpgArt(s,a.id),a.id);if(a.kind!=='exchange')assert.equal(s.focus,old-a.cost);
 if(a.kind==='heal')assert.equal(s.hp,Math.min(before.maxHp,20+a.amount));
 else if(a.kind==='exchange'){assert.ok(s.hp>20);assert.ok(s.focus<old);}
 else if(a.kind==='rest'){assert.ok(s.effects.rest);R.advanceRpgTime(s,a.duration);assert.equal(s.hp,before.maxHp);}
 else{assert.equal(s.effects[a.kind].until,a.duration);R.advanceRpgTime(s,a.duration-1);assert.ok(s.effects[a.kind]);R.advanceRpgTime(s,1);assert.equal(s.effects[a.kind],undefined);}
 assert.deepEqual(R.readSchoolRpg(JSON.stringify(s)),s);restore++;arts++;
}
for(const g of R.RPG_GEAR){
 const s=R.createSchoolRpg('rogue',7);R.addRpgXp(s,99999);s.credits=1000;if(g.cost)assert.ok(R.buyRpgGear(s,g.id));assert.ok(R.equipRpgGear(s,g.id));assert.equal(s.gear[g.slot],g.id);assert.deepEqual(R.readSchoolRpg(JSON.stringify(s)),s);restore++;gear++;
}
for(const i of R.RPG_ITEMS){
 const s=R.createSchoolRpg('story',7);s.credits=1000;assert.ok(R.buyRpgItem(s,i.id));R.setRpgVital(s,10,10);
 if(i.kind==='repair'){R.pickupProp(s,'ball');R.propAttack(s);}
 if(i.kind==='return'){R.moveRpg(s,'road');}
 assert.ok(R.useRpgItem(s,i.id),i.id);assert.deepEqual(R.readSchoolRpg(JSON.stringify(s)),s);restore++;items++;
}
for(const p of R.RPG_PROPS){
 const s=R.createSchoolRpg('story',2);assert.ok(R.pickupProp(s,p.id));assert.equal(R.canRpgJump(s),p.hands===1);const original=s.prop.durability;
 if(!p.throwable){assert.equal(R.propAttack(s,true),null);assert.equal(s.prop.durability,original);}
 for(let i=0;i<p.durability;i++)assert.ok(R.propAttack(s));assert.equal(s.prop,null);props++;
}
for(const f of R.RPG_FOES){
 const main=createStory(0,1,1,true),s=createRunRpg(main);const e=R.startEncounter(s,'practice');e.foes=[f.id];const b=makeRpgSide(main);assert.equal(b.foes[0].rpgFoe,f.id);assert.equal(b.foes[0].hp,f.hp);b.foes[0].cooldown=99999;b.player.x=b.foes[0].x-40;b.player.z=b.foes[0].z;for(let i=0;i<80;i++)stepStory(b,{heavy:true});assert.ok(b.foes[0]?.hp<f.hp||!b.foes.length);foes++;
}
for(const q of R.RPG_QUESTS)for(const branch of ['help','practice']){
 const s=R.createSchoolRpg('story',11);R.completeChapter(s,0);R.completeChapter(s,1);s.area=q.area;s.visited.push(q.area);const before=s.relationship;assert.ok(R.acceptQuest(s,q.id,branch));assert.equal(s.relationship,before+(branch==='help'?2:0));
 for(let n=0;n<q.target;n++){const e=R.startEncounter(s,'quest',q.id);assert.ok(e);assert.ok(R.finishEncounter(s,e.id,true));}assert.ok(R.claimQuest(s,q.id));assert.equal(R.claimQuest(s,q.id),false);quests++;
}
const social=R.createSchoolRpg('story',44);assert.equal(R.talkRpgResident(social),true);assert.equal(R.talkRpgResident(social),false);assert.equal(social.relationship,1);assert.equal(R.rpgPrice(social,20),20);R.acceptQuest(social,'posters','help');R.startEncounter(social,'quest','posters');R.finishEncounter(social,social.encounter.id,true);R.startEncounter(social,'quest','posters');R.finishEncounter(social,social.encounter.id,true);R.claimQuest(social,'posters');assert.equal(R.rpgPrice(social,20),18);R.completeChapter(social,0);R.completeChapter(social,1);for(const area of ['road','gym','club','road','station','arcade','gallery','garden','academy','roof']){if(area!==social.area)assert.ok(R.moveRpg(social,area));R.talkRpgResident(social);}assert.equal(social.talked.length,9);assert.equal(R.rpgPrice(social,20),16);assert.deepEqual(R.readSchoolRpg(JSON.stringify(social)),social);console.log(JSON.stringify({arts,gear,items,props,foes,questBranches:quests,exactRestore:restore+1,residentTalks:9,realDiscounts:[20,18,16]}));
