import {createRunRpg,rpgChapterWon,syncBattleVital,makeRpgSide,settleRpgSide,battleHp} from '../src/mini-games/school-clash/schoolRpgBattle.ts';
import {MAIN_AREAS,moveRpg,acceptQuest,startEncounter,claimQuest,buyRpgGear,equipRpgGear,restRpg,readSchoolRpg,RPG_ARTS,useRpgArt,advanceRpgTime,RPG_GEAR} from '../src/mini-games/school-clash/schoolRpg.ts';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMatch,createSoloMatch,step,ROSTER,chainWindow,walkFrame} from '../src/mini-games/school-clash/engine.ts';
import {rivalOrder,rivalRelation,portraitPairPath,pairVoicePath,RIVAL_IDS} from '../src/mini-games/school-clash/rivalCampaign.ts';
import {createStory,createRogueStory,advanceStory,resolveRival,chooseRogueRoute,chooseRogueReward,stepStory,waveCount} from '../src/mini-games/school-clash/storyEngine.ts';
import {emptyCareer,rank,maxHp} from '../src/mini-games/school-clash/rogueEngine.ts';
import {readRogueCheckpoint,readClassicCheckpoint} from '../src/mini-games/school-clash/rogueSave.ts';
const expanded=process.env.CLASH_EXPANDED_CAMPAIGN==='1';
const scripts={...JSON.parse(readFileSync('src/mini-games/school-clash/pairDialogue.json','utf8')),...JSON.parse(readFileSync('src/mini-games/school-clash/pairDialogueExpansion.json','utf8'))},c=emptyCareer(),images=new Set(),voices=new Set(),lines=new Set();
function ai(s){const [a,b]=s.fighters,d=Math.abs(a.x-b.x),dir=b.x<a.x?{left:true}:{right:true},reach=ROSTER[a.hero].reach;
 if(a.stun||a.grabbed||a.throwVelocity)return{};
 if(a.move){if(chainWindow(a))return a.normalHeld?{}:{[a.move]:true};return{};}
 if(b.guard&&d<=.75)return{throw:true};
 if(b.move&&b.move!=='throw'&&d<reach*1.3&&b.age<12&&a.hp<45)return{guard:true};
 if(a.meter>=40&&d<1.5&&Math.abs(b.z)<.4)return{skill:true};
 if(d>reach*.89||Math.abs(b.z-a.z)>.4)return dir;
 return{light:true};
}
function play(s){const before=structuredClone(s);let n=0;for(;n++<22000&&s.phase!=='result';){step(s,{...ai(s),assist:true});assert.ok(s.fighters.every(f=>f.move!=='assist'));}assert.equal(s.phase,'result');assert.equal(s.round,1);assert.ok(s.event.id>4);return s.winner;}
function belt(s){const p=s.player,foes=s.foes.filter(x=>x.hp>0);if(!foes.length)return{right:true};const e=foes.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)*170-(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)*170))[0],dx=e.x-p.x,dz=e.z-p.z;if(p.move||p.stun>0)return{};const dir=dx<0?{left:true}:{right:true};if(Math.abs(dz)>.105)return{...(Math.abs(dx)>75?dir:{}),[dz>0?'down':'up']:true};if(Math.abs(dx)>73||((dx<0&&p.face>0)||(dx>0&&p.face<0)))return dir;if(e.pose==='wind'&&p.hp<35)return{guard:true};if(p.meter>=40&&foes.length>1)return{skill:true};return{light:true};}
let duelWins=0,duels=0,fullRuns=0,restore=0,lossRetry=0;
for(let hero=expanded?6:0;hero<(expanded?12:6);hero++)for(let ally=0;ally<(expanded?12:6);ally++){if(hero===ally||expanded&&ally!==hero-6&&ally!==(hero===11?6:hero+1))continue;
 const order=rivalOrder(hero,ally);assert.equal(order.length,3);assert.equal(new Set(order).size,3);assert.ok(order.every(x=>x!==hero&&x!==ally&&rivalRelation(hero,x).length===3));
 for(const scene of ['opening','ending']){images.add(portraitPairPath(hero,ally,scene));const entry=scripts[RIVAL_IDS[hero]+'-'+RIVAL_IDS[ally]][scene];assert.equal(entry.length,2);for(let j=0;j<2;j++){assert.ok(entry[j].length===3&&entry[j].every(x=>typeof x==='string'&&x.length>8));voices.add(pairVoicePath(hero,ally,scene,j));lines.add(entry[j][0]);}}
 for(let chapter=0;chapter<3;chapter++){const m=createSoloMatch(hero,order[chapter],0,chapter,12837+hero*13+ally*31);assert.equal(m.solo,true);assert.equal(m.fighters[0].hero,hero);assert.equal(m.fighters[1].hero,order[chapter]);const result=play(m);duels++;if(result===0)duelWins++;}
 for(const rogue of [false,true]){
  const s=rogue?createRogueStory(hero,ally,0,12837+hero*71+ally*31,'rival-'+hero+'-'+ally,c,true):createStory(hero,ally,0,true);
  const rpg=createRunRpg(s);assert.ok(acceptQuest(rpg,'posters','help'));for(let i=0;i<2;i++){assert.ok(startEncounter(rpg,'quest','posters'));const side=makeRpgSide(s);assert.ok(side);for(let n=0;n<16000&&side.phase==='play';n++)stepStory(side,belt(side));assert.ok(settleRpgSide(s,side));assert.ok(side.phase==='clear'||side.phase==='win');}assert.ok(claimQuest(rpg,'posters'));assert.ok(buyRpgGear(rpg,'foam'));assert.ok(equipRpgGear(rpg,'foam'));assert.ok(restRpg(rpg));syncBattleVital(s);
  const decode=()=>rogue?readRogueCheckpoint(JSON.stringify(s),c):readClassicCheckpoint(JSON.stringify(s));
  const receipt=[];let frames=0,waves=0,routes=0,perks=0;
  assert.equal(s.phase,'opening');advanceStory(s);
  while(frames++<60000&&s.phase!=='win'&&s.phase!=='lose'){
   if(s.phase==='route'){assert.ok(chooseRogueRoute(s,'street'));routes++;continue;}
   if(s.phase==='reward'){assert.ok(chooseRogueReward(s,s.rogue.offers.includes('snack')&&s.player.hp<65?'snack':s.rogue.offers.find(x=>['drive','special','recovery','heart','armor'].includes(x))||s.rogue.offers[0]));perks++;continue;}
   if(s.phase==='intro'||s.phase==='clear'||s.phase==='ending'){if(s.phase==='intro'){for(const step of (s.stage===0?['road']:s.stage===1?['station','arcade']:['garden','academy']))assert.ok(moveRpg(rpg,step));syncBattleVital(s);}if(s.phase==='clear')receipt.push('stage'+s.stage);const resumed=decode();assert.deepEqual(resumed,JSON.parse(JSON.stringify(s)));restore++;advanceStory(s);continue;}
   if(s.phase==='rival'){const n=order[s.stage],old=s.score,oldHp=s.player.hp,oldLives=s.lives;assert.deepEqual(decode(),JSON.parse(JSON.stringify(s)));restore++;assert.equal(resolveRival(s,hero,0),false);assert.equal(resolveRival(s,ally,0),false);
    if(s.stage===0&&!rogue){assert.ok(resolveRival(s,n,1));assert.equal(s.phase,'rival');assert.equal(s.lives,oldLives-1);assert.equal(s.score,old);assert.equal(s.player.hp,oldHp);assert.deepEqual(decode(),JSON.parse(JSON.stringify(s)));lossRetry++;}
    const chapter=s.stage;const actual=createSoloMatch(hero,n,s.difficulty,s.stage,(s.seed+s.stage*31+s.narrative.attempt*101)>>>0);assert.equal(play(actual),0,JSON.stringify({hero,ally,rogue,stage:s.stage}));assert.ok(resolveRival(s,n,actual.winner));assert.ok(rpgChapterWon(s,chapter));assert.equal(s.narrative.won,receipt.filter(x=>x.startsWith('stage')).length);assert.equal(resolveRival(s,n,0),false);assert.ok(s.score>old);receipt.push('rival'+n);continue;}
   const w=s.wave;stepStory(s,belt(s));if(s.wave>w)waves++;
  }
  assert.equal(s.phase,'win',JSON.stringify({hero,ally,rogue,stage:s.stage,wave:s.wave}));assert.equal(s.narrative.won,3);assert.deepEqual(s.rpg.completed,[0,1,2]);assert.ok(s.rpg.level>=5);assert.ok(s.rpg.xp>200);assert.deepEqual(receipt,['stage0','rival'+order[0],'stage1','rival'+order[1],'stage2','rival'+order[2]]);assert.equal(waves,rogue?18:15);assert.equal(routes,rogue?3:0);assert.equal(perks,rogue?6:0);fullRuns++;
 }
}
assert.equal(images.size,expanded?24:30);assert.equal(voices.size,expanded?48:120);assert.equal(lines.size,expanded?48:120);assert.equal(fullRuns,expanded?24:60);
assert.ok(duelWins>=(expanded?30:75),'easy CPU should be beatable: '+duelWins+'/'+duels);
const malformed=createRogueStory(0,1,0,42,'bad',c,true);malformed.phase='rival';assert.equal(readRogueCheckpoint(JSON.stringify(malformed),c),null);
const defeat=createRogueStory(0,1,0,42,'defeat',c,true);defeat.phase='rival';defeat.wave=waveCount(defeat);assert.ok(resolveRival(defeat,rivalOrder(0,1)[0],1));assert.equal(defeat.phase,'lose');
for(let hero=expanded?6:0;hero<(expanded?12:6);hero++){
 const duel=createMatch([hero,(hero+1)%6],[(hero+2)%6,(hero+3)%6],0,true);for(let i=0;i<90;i++)step(duel);
 const frames=new Set();for(let i=0;i<200;i++){step(duel,{left:true});if(duel.fighters[0].pose==='walk'){frames.add(walkFrame(duel.fighters[0].walkAge));assert.equal(duel.fighters[0].walkFace,-1);}}assert.equal(duel.fighters[0].pose,'idle');assert.equal(duel.fighters[0].walkAge,0);
 for(let i=0;i<200;i++){step(duel,{right:true});if(duel.fighters[0].pose==='walk'){frames.add(walkFrame(duel.fighters[0].walkAge));assert.equal(duel.fighters[0].walkFace,1);}}assert.equal(frames.size,8);
 const s=createStory(hero,(hero+1)%6,0);advanceStory(s);const beltFrames=new Set();for(let i=0;i<200;i++){stepStory(s,{right:true});if(s.player.pose==='walk'&&!s.player.dashActive)beltFrames.add(walkFrame(s.player.walkAge));}assert.equal(beltFrames.size,8);
}
for(const cadence of [undefined,'chapter','expedition']){const old=createRogueStory(0,1,0,42,'old',c);old.rogue.cadence=cadence;advanceStory(old);assert.deepEqual(readRogueCheckpoint(JSON.stringify(old),c),JSON.parse(JSON.stringify(old)));}
console.log('PASS',fullRuns,'full belt campaigns with exact three rival phases,',restore,'exact checkpoint restores,',lossRetry,'loss/retry deductions,',duelWins+'/'+duels,'actual deterministic solo CPU victories.',images.size,'distinct scene images,',voices.size,'voices,',lines.size,'unique JA lines; old saves preserved.');
