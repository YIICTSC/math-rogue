import {getDistrictPosition} from './districtWorld.ts';
import {type SchoolRpgState,type FoeId,RPG_AREAS,RPG_FOES,RPG_PROPS,rpgStats,rpgCombatProfile,advanceRpgTime,setRpgVital,awardStoryFoe,finishEncounter,propAttack,createSchoolRpg,completeChapter} from './schoolRpg.ts';
import {type StoryState,type Rival,createStory,waveCount,stageLength} from './storyEngine.ts';
import {maxHp} from './rogueEngine.ts';
export type RpgBattleState=StoryState&{rpg?:SchoolRpgState;rpgSide?:number};
export type RpgRival=Rival&{rpgFoe?:FoeId};
export const activeRpg=(s:StoryState)=> (s as RpgBattleState).rpg;
export const createRunRpg=(s:StoryState)=>{const r=createSchoolRpg(s.rogue?'rogue':'story',s.seed);(s as RpgBattleState).rpg=r;syncBattleVital(s);return r;};
export const battleHp=(s:StoryState)=>activeRpg(s)?rpgStats(activeRpg(s)!).maxHp+Math.max(0,maxHp(s.rogue)-100):maxHp(s.rogue);
export const battleFocus=(s:StoryState)=>activeRpg(s)?rpgStats(activeRpg(s)!).maxFocus:100;
export function syncBattleVital(s:StoryState){const r=activeRpg(s);if(!r)return;s.player.hp=Math.round(r.hp/rpgStats(r).maxHp*battleHp(s));s.player.meter=Math.min(battleFocus(s),r.focus);}
export function syncRpgVital(s:StoryState){const r=activeRpg(s);if(!r)return;setRpgVital(r,Math.round(s.player.hp/battleHp(s)*rpgStats(r).maxHp),s.player.meter);}
export function profile(s:StoryState){const r=activeRpg(s);return r?rpgCombatProfile(r,{airborne:s.player.y>0,combo:s.combo,charged:!!s.player.rpgCharged,grapple:s.player.move==='throw',throwing:s.player.move==='throw',perfect:s.event.kind==='parry'}):null;}
export function rpgHitDamage(s:StoryState,e:Rival,dmg:number,down=false){const r=activeRpg(s);if(!r)return dmg;const p=rpgCombatProfile(r,{...{airborne:s.player.y>0,combo:s.combo,charged:!!s.player.rpgCharged,grapple:s.player.move==='throw',throwing:s.player.move==='throw',perfect:s.event.kind==='parry'},downed:down}),foe=RPG_FOES.find(f=>f.id===(e as RpgRival).rpgFoe);return Math.max(1,Math.round((rpgFoeGuard(s,e)&&s.player.move!=='throw'?.42:1)*(dmg*p.damage+(s.player.move==='light'||s.player.move==='heavy'?RPG_PROPS.find(p=>p.id===r.prop?.id)?.power||0:0)-(foe?.guard||0)*.35)));}
export function rpgHitConfirmed(s:StoryState){const r=activeRpg(s);if(!r)return;if(s.player.move==='light'||s.player.move==='heavy')propAttack(r);if(profile(s)?.strained)s.player.hp=Math.max(1,s.player.hp-1);}
export const rpgReach=(s:StoryState)=>{const r=activeRpg(s);return r?(profile(s)?.reach??1)*(RPG_PROPS.find(p=>p.id===r.prop?.id)?.reach??1):1;};
export const rpgDefense=(s:StoryState)=>profile(s)?.defense??1;
export const rpgSpeed=(s:StoryState)=>profile(s)?.speed??1;
export const rpgCanJump=(s:StoryState)=>profile(s)?.canJump??true;
export const rpgFoe=(e:Rival)=>RPG_FOES.find(f=>f.id===(e as RpgRival).rpgFoe);
export const rpgReachFoe=(e:Rival)=>rpgFoe(e)?.style==='focus'?155:rpgFoe(e)?.style==='prop'?108:rpgFoe(e)?.style==='aerial'?100:null;
export const rpgFoeGuard=(s:StoryState,e:Rival)=>rpgFoe(e)?.style==='guard'&&e.pose==='idle'&&e.cooldown>12&&(s.tick+e.id)%95<22&&(e.x-s.player.x)*s.player.face>0;
export const rpgEnemySpeed=(s:StoryState,e:Rival)=>{const p=profile(s),f=RPG_FOES.find(f=>f.id===(e as RpgRival).rpgFoe);return (p?.enemySpeed??1)*(f?.speed??1);};
export const rpgEnemyAttack=(s:StoryState,e:Rival,base:number)=>{const f=RPG_FOES.find(f=>f.id===(e as RpgRival).rpgFoe);return f?f.attack:base;};
export function rpgTime(s:StoryState){const r=activeRpg(s);if(r)advanceRpgTime(r,1,true);}
export function rpgFoeDefeat(s:StoryState,e:Rival){const r=activeRpg(s);if(!r||(s as RpgBattleState).rpgSide!==undefined)return;const f:FoeId=(e as RpgRival).rpgFoe??(e.kind===2?'champion':e.elite?'leader':e.kind===1?'captain':'sprinter');syncRpgVital(s);if(awardStoryFoe(r,f,'chapter:'+s.stage+':enemy:'+e.id))syncBattleVital(s);}
export function rpgChapterWon(s:StoryState,chapter:number){const r=activeRpg(s);if(!r)return false;syncRpgVital(s);const ok=completeChapter(r,chapter);if(ok)syncBattleVital(s);return ok;}
export function makeRpgSide(s:StoryState):RpgBattleState|null{const r=activeRpg(s),enc=r?.encounter;if(!r||!enc)return null;const side=createStory(s.hero,s.ally,s.difficulty,false) as RpgBattleState;side.rpg=r;side.rpgSide=enc.id;side.stage=RPG_AREAS.find(a=>a.id===enc.area)?.chapter??Math.min(2,s.stage);side.phase='play';side.wave=waveCount(side)-1;side.lock=true;side.gate=220;side.seed=r.seed;side.lives=0;side.continues=0;side.player.x=160;side.player.z=.55;const local=r.district?getDistrictPosition(r.district,enc.area):null;if(local){side.player.x=Math.min(stageLength(side)-430,Math.max(70,local.x));side.player.z=Math.max(.13,Math.min(.87,local.z/100));side.player.face=local.face;side.gate=Math.max(80,side.player.x-100);}const originX=side.player.x,originZ=side.player.z;side.foes=enc.foes.map((id,i)=>{const f=RPG_FOES.find(x=>x.id===id)!;const hp=Math.round(f.hp*(1+(s.difficulty-1)*.15));return {id:9000+i,kind:f.style==='boss'?2:f.style==='rush'||f.style==='aerial'?1:0,rpgFoe:id,hp,maxHp:hp,x:Math.min(stageLength(side)-45,originX+90+i*48),z:Math.max(.15,Math.min(.85,local?originZ+(i-1)*.16:.3+i*.22)),face:-1,pose:'idle',age:0,cooldown:28+i*12,stun:0,dead:0,elite:f.style==='elite'} as RpgRival;});syncBattleVital(side);return side;}
export function settleRpgSide(main:StoryState,side:RpgBattleState){const r=activeRpg(main);if(!r||side.rpg!==r||side.rpgSide===undefined||!['clear','win','lose'].includes(side.phase))return false;syncRpgVital(side);const result=finishEncounter(r,side.rpgSide,side.phase!=='lose');if(result)syncBattleVital(main);return result;}

/** A safely padded held prop can be spent when a throw has no grapple target. */
export function rpgPropThrow(s:StoryState){const r=activeRpg(s),p=r?.prop&&RPG_PROPS.find(v=>v.id===r.prop?.id);if(!r||!p?.throwable)return null;const result=propAttack(r,true);if(!result)return null;return {id:p.id,damage:result.power+9,reach:Math.round(150*result.reach)};}
