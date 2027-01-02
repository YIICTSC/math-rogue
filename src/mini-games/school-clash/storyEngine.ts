import {pairProfile,pairAvailable,tickPair,pairReach,PAIR_COOLDOWN} from './pairAssist.ts';
import {hasTechnique,type PropId,type FoeId} from './schoolRpg.ts';
import type {SchoolRpgState} from './schoolRpg.ts';
import {battleHp,battleFocus,rpgHitDamage,rpgHitConfirmed,rpgReach,rpgDefense,rpgSpeed,rpgCanJump,rpgEnemySpeed,rpgEnemyAttack,rpgTime,rpgFoeDefeat,syncRpgVital,rpgPropThrow,profile,rpgFoe,rpgReachFoe} from './schoolRpgBattle.ts';
import {freshNarrative,rivalOrder,type Narrative} from './rivalCampaign.ts';
import {ROSTER,SPECIALS,MOVES,attackData,chainStep,beginChain,resetChain,canChain,isNormal,observeNormalInput,cancelDash,updateDash,type Move,type Pose,type Fighter} from './engine.ts';
import {newRogue,routeOptions,offerPerks,rank,perm,maxHp,routeDef,ROUTES,PERKS,type RouteId,type PerkId,type Career,type RogueState} from './rogueEngine.ts';
export const STORY_STAGES=[
 {id:'sunset',ja:'夕暮れの通学路',en:'Sunset Road',kana:'ゆうぐれの つうがくろ',boss:['烏丸 レン','Ren Karasuma','からすま レン'],intro:['文化祭の大切な招待状が奪われた。仲間と通学路を突破しよう！','The festival invitations have been taken. Cross the sunset road with your partner!','ぶんかさいの しょうたいじょうが うばわれた。なかまと すすもう！']},
 {id:'arcade',ja:'雨の商店街',en:'Rainy Arcade',kana:'あめの しょうてんがい',boss:['紅月 アヤ','Aya Akatsuki','あかつき アヤ'],intro:['招待状を追って夜の商店街へ。すばやいライバルに注意！','Follow the invitations through the rainy arcade. Watch for fast rivals!','しょうたいじょうを おって しょうてんがいへ。すばやい あいてに ちゅうい！']},
 {id:'academy',ja:'星灯りの旧校舎',en:'Starlit Academy',kana:'ほしあかりの きゅうこうしゃ',boss:['白銀 レイ','Rei Shirogane','しろがね レイ'],intro:['最後の招待状は旧校舎に。全力を合わせ、祭りを取り戻そう！','The last invitation is at the old academy. Bring the festival back!','さいごの しょうたいじょうは きゅうこうしゃに。ちからを あわせよう！']}
] as const;
// Legacy checkpoints keep their original gate distances; a new expedition has
// six real encounters and two scenery sections. Classic receives five encounters.
export const STORY_LENGTH=1840, GATES=[240,840,1460] as const;
export const EXPEDITION_GATES=[200,700,1220,1740,2260,2800] as const;
export const CLASSIC_GATES=[220,720,1240,1780,2340] as const;
export const storyGates=(s:Pick<StoryState,'rogue'>):readonly number[]=>s.rogue?s.rogue.cadence==='expedition'?EXPEDITION_GATES:GATES:CLASSIC_GATES;
export const waveCount=(s:Pick<StoryState,'rogue'>)=>storyGates(s).length;
export const stageLength=(s:Pick<StoryState,'rogue'>)=>s.rogue?s.rogue.cadence==='expedition'?3260:STORY_LENGTH:2800;
export const chapterRoute=(r:RogueState|undefined)=>!!r?.cadence;
export const expansion=(s:Pick<StoryState,'rogue'>)=>!s.rogue||s.rogue.cadence==='expedition';
export const eliteWave=(s:Pick<StoryState,'rogue'>)=>expansion(s)?2:-1;
export const sceneSplit=(s:Pick<StoryState,'rogue'>)=>expansion(s)?storyGates(s)[3]-100:Infinity;
export type StoryInput={left?:boolean;right?:boolean;up?:boolean;down?:boolean;jump?:boolean;light?:boolean;heavy?:boolean;skill?:boolean;assist?:boolean;guard?:boolean;throw?:boolean};
export type StoryActor=Fighter&{pairCover?:number;invuln:number;cooldown:number;lastMask:number;comboIndex:number;grabId?:number;rpgCharge?:number;rpgCharged?:boolean;rpgRecoverUntil?:number;rpgAirTurn?:boolean;};
export type Rival={id:number;kind:0|1|2;hp:number;maxHp:number;x:number;z:number;face:1|-1;pose:'idle'|'walk'|'wind'|'attack'|'hurt'|'down';age:number;cooldown:number;stun:number;dead:number;elite?:boolean;rpgFoe?:FoeId;grabbed?:boolean;height?:number;flight?:{vx:number;vy:number;direction:1|-1;age:number;hitIds:number[]};};
export type StorySignal={id:number;kind:'hit'|'hurt'|'block'|'special'|'assist'|'jump'|'pickup'|'wave'|'boss'|'clear'|'defeat'|'continue'|'parry'|'elite'|'throw'|'throw-hit';x:number;z:number};
export type StoryState={stage:number;wave:number;phase:'opening'|'intro'|'play'|'clear'|'rival'|'ending'|'win'|'lose'|'route'|'reward';tick:number;player:StoryActor;foes:Rival[];drops:{x:number;z:number;kind:'heal'|'meter'}[];lock:boolean;gate:number;score:number;lives:number;combo:number;comboTime:number;event:StorySignal;seed:number;freeze:number;difficulty:number;hero:number;ally:number;continues:number;narrative?:Narrative;rogue?:RogueState;rpg?:SchoolRpgState;rpgSide?:number;rpgProjectile?:{id:PropId;x:number;z:number;y:number;vx:number;remaining:number;damage:number;face:1|-1;age:number}};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function actor(hero:number,ally:number):StoryActor{return {hero,ally,hp:100,meter:50,x:80,z:0.55,y:0,vy:0,face:1,pose:'idle',move:null,age:0,hit:false,skillHitMask:0,stun:0,combo:0,comboUntil:0,guard:false,guardAge:0,queued:null,wins:0,invuln:0,cooldown:0,lastMask:0,comboIndex:0};}
export function createStory(hero:number,ally:number,difficulty=1,narrative=false):StoryState{return {stage:0,wave:0,phase:narrative?'opening':'intro',...(narrative?{narrative:freshNarrative()}:{}),tick:0,player:actor(hero,ally),foes:[],drops:[],lock:false,gate:0,score:0,lives:2,combo:0,comboTime:0,event:{id:0,kind:'wave',x:0,z:0},seed:12837,freeze:0,difficulty:clamp(difficulty,0,2),hero,ally,continues:2};}
export function createRogueStory(hero:number,ally:number,difficulty:number,seed:number,nonce:string,career:Career,narrative=false):StoryState{
 const s=createStory(hero,ally,difficulty,narrative);s.rogue=newRogue(seed,nonce,career);s.seed=seed>>>0;s.player.hp=battleHp(s);s.player.meter=Math.min(battleFocus(s),50+perm(s.rogue,'start')*10);s.lives=perm(s.rogue,'stock');s.continues=0;return s;
}
export function chooseRogueRoute(s:StoryState,id:RouteId){const r=s.rogue;if(!r||s.phase!=='route'||(chapterRoute(r)&&(s.wave!==0||r.route!==null))||!routeOptions(r,s.stage,s.wave).includes(id))return false;const route=ROUTES.find(x=>x.id===id)!;if(route.cost>r.coins)return false;r.route=id;r.coins-=route.cost;s.player.hp=clamp(s.player.hp+route.heal,1,battleHp(s));s.player.meter=clamp(s.player.meter+route.meter,0,battleFocus(s));r.path.push({stage:s.stage,wave:s.wave,route:id});r.guardHeld=false;r.perfectWindow=0;s.phase='play';return true;}
export function chooseRogueReward(s:StoryState,id:PerkId){const r=s.rogue;if(!r||s.phase!=='reward'||!r.offers.includes(id)||!PERKS.some(p=>p.id===id))return false;
 if(id==='snack')s.player.hp=Math.min(battleHp(s),s.player.hp+35);else if(id==='battery')s.player.meter=battleFocus(s);else if(id==='cash')r.coins+=8;else{r.ranks[id]=Math.min(3,rank(r,id)+1);if(id==='heart')s.player.hp=Math.min(battleHp(s),s.player.hp+15);}
 r.offers=[];if(!chapterRoute(r)||s.wave>=waveCount(s))r.route=null;r.guardHeld=false;r.perfectWindow=0;s.combo=s.comboTime=0;s.player.move=null;resetChain(s.player);s.player.stun=0;s.player.guard=false;
 s.phase=s.wave>=waveCount(s)?(s.narrative||s.stage<2?'clear':'win'):chapterRoute(r)?'play':'route';if(s.wave>=waveCount(s))event(s,'clear');return true;
}
function event(s:StoryState,kind:StorySignal['kind'],x=s.player.x,z=s.player.z){s.event={id:s.event.id+1,kind,x,z};}
export function advanceStory(s:StoryState){
 if(s.phase==='opening'){s.phase='intro';return;}
 if(s.phase==='ending'){s.phase='win';return;}
 if(s.phase==='intro'){s.phase=s.rogue?'route':'play';return;}
 if(s.phase==='clear'&&s.narrative){s.phase='rival';return;}
 if(s.phase==='clear'){nextStage(s);return;}
 if(s.phase==='lose'&&s.continues>0){s.continues--;s.wave=0;s.lock=false;delete s.rpgProjectile;s.gate=0;s.foes=[];s.drops=[];s.player=actor(s.hero,s.ally);s.lives=2;s.phase='intro';s.freeze=0;s.combo=s.comboTime=0;event(s,'continue');}
}
function nextStage(s:StoryState){s.stage++;s.wave=0;s.lock=false;delete s.rpgProjectile;s.gate=0;s.foes=[];s.drops=[];s.player={...actor(s.hero,s.ally),hp:Math.min(battleHp(s),s.player.hp+(s.rogue?s.rogue.cadence==='expedition'?25:15:30)),meter:Math.max(s.rogue?25:50,s.player.meter)};s.phase='intro';s.freeze=0;s.combo=s.comboTime=0;}
/** A solo defeat spends reserve stock (or a classic continue) and retries only the duel.
 * Winning is committed once, then chapter transition happens atomically. */
export function resolveRival(s:StoryState,rival:number,winner:0|1|2){
 const n=s.narrative;if(!n||s.phase!=='rival'||n.won!==s.stage||s.wave!==waveCount(s)||s.lock||s.foes.some(e=>e.hp>0)||rivalOrder(s.hero,s.ally)[s.stage]!==rival)return false;
 if(winner===2){n.attempt++;return true;}
 if(winner===1){if(s.lives>0){s.lives--;n.attempt++;return true;}if(!s.rogue&&s.continues>0){s.continues--;n.attempt++;return true;}s.phase='lose';event(s,'defeat');return true;}
 n.won++;n.attempt=0;s.score+=s.stage===2?1200:600;if(s.rogue){s.rogue.coins+=s.stage===2?4:2;s.rogue.earned++;}
 if(s.stage===2){s.phase='ending';event(s,'clear');}else nextStage(s);return true;
}
const random=(s:StoryState)=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;};
function spawn(s:StoryState){
 const w=s.wave,stage=s.stage,g=storyGates(s)[w],last=w===waveCount(s)-1,expanded=expansion(s),elite=w===eliteWave(s);s.gate=g;s.lock=true;
 // Encounter compositions vary by chapter and approach lane. Boss and elite are
 // guaranteed even on a shortcut; the route still changes the regular squad.
 const regular:readonly (readonly (0|1)[])[]=[[0,1,0],[1,0,1],[0,1],[1,0,0],[0,1,0,1]];
 let kinds:(0|1|2)[]=expanded?(last?[0,1,2]:[...regular[w%regular.length],...(elite?[1 as const]:[])]):(last?[0,1,2]:w===0?[0,1,0]:[1,0,1,0]);
 const route=routeDef(s.rogue);
 if(s.rogue){const ordinary=kinds.filter(x=>x!==2).length-(elite?1:0),count=Math.max(1,ordinary+route.count);kinds=Array.from({length:count},(_,i)=>route.id==='rally'?1:expanded&&w===1?(i%2===0?1:0):(random(s)>.48?1:0));if(elite)kinds.push(1);if(last)kinds.push(2);}
 s.foes=kinds.map((kind,i)=>{const captain=elite&&i===kinds.length-1,hp=Math.round((kind===2?110+stage*22:captain?44+stage*7:kind===1?38+stage*5:28+stage*6)*(1+(s.difficulty-1)*.15)*(s.rogue?route.difficulty:1));
  const pattern=expanded?[(w+stage)%3,((w+stage)+1)%3,((w+stage)+2)%3]:[0,1,2],lane=pattern[i%3];
  return {id:stage*100+w*10+i,kind,hp,maxHp:hp,x:clamp(g+(expanded?90:110)+i*(expanded?48:s.rogue?53:65)+(expanded&&w%2===1&&i%2===1?20:0),20,stageLength(s)-40),z:s.rogue?.route?clamp((expanded?.22+lane*.26:.17+(i%4)*.22)+(random(s)-.5)*.10,.12,.88):.24+lane*.24,face:-1,pose:'idle',age:0,cooldown:captain?25:35+i*17,stun:0,dead:0,...(captain?{elite:true}:{}),...(s.rpg?{rpgFoe:kind===2?'champion':captain?'leader':(stage===0?kind===1?'sprinter':'captain':stage===1?kind===1?'performer':'builder':kind===1?'performer':'scholar') as FoeId}:{})};});
 event(s,last?'boss':elite?'elite':'wave',g);
}
const moveCommand=(i:StoryInput):Move|null=>i.skill?'skill':i.assist?'assist':i.throw?'throw':i.heavy?'heavy':i.light?'light':null;
function startMove(s:StoryState,m:Move,chain=0){const p=s.player,pairing=m==='assist'?pairProfile(p.hero,p.ally):null,cost=Math.max(0,(pairing?.cost??MOVES[m].cost)-(m==='skill'?rank(s.rogue,'special')*6:m==='assist'?rank(s.rogue,'partner')*5:0));if(p.meter<cost||m==='assist'&&(!pairing||!pairAvailable(p,cost)||p.y>24))return false;if(pairing){p.pairFace=p.face;p.pairCooldown=pairing.duration+PAIR_COOLDOWN;p.pairCover=2;}p.meter-=cost;beginChain(p,chain);cancelDash(p);p.move=m;p.pose=m;p.age=0;p.lastMask=0;p.hit=false;p.skillHitMask=0;p.guard=false;p.comboIndex=chain;if(s.rpg)p.rpgCharged=chain>0&&!!p.rpgCharged;if(m==='skill'||m==='assist')event(s,m==='skill'?'special':'assist');if(m==='assist')s.freeze=Math.max(s.freeze,22);return true;}
function hitEnemy(s:StoryState,e:Rival,dmg:number,knock:number,direction=s.player.face){if(e.hp<=0)return;const p=s.player;const down=e.pose==='down';dmg=rpgHitDamage(s,e,dmg,down);e.hp=Math.max(0,e.hp-dmg);e.stun=p.move==='assist'?(e.kind===2?22:34):e.kind===2?12:e.elite?18:24;e.pose=e.hp&&!(s.rpg&&hasTechnique(s.rpg,'ground')&&p.move==='heavy'&&chainStep(p)>0&&e.kind!==2)?'hurt':'down';if(e.hp&&e.pose==='down')e.stun=Math.max(e.stun,35);e.age=0;e.x=clamp(e.x+direction*knock,20,stageLength(s)-20);s.combo=s.comboTime>0?s.combo+1:1;s.comboTime=105+rank(s.rogue,'combo')*25;p.meter=Math.min(battleFocus(s),p.meter+3+rank(s.rogue,'focus')*2);s.score+=dmg*10;if(!e.hp){rpgFoeDefeat(s,e);s.score+=e.kind===2?1500:e.elite?500:250;if(s.rogue){s.rogue.coins+=(e.kind===2?6:e.elite?3:1)+rank(s.rogue,'fortune');p.hp=Math.min(battleHp(s),p.hp+rank(s.rogue,'recovery')*3);}e.dead=40;if(e.kind!==2&&(e.id%3===1))s.drops.push({x:e.x,z:e.z,kind:e.id%2===0?'meter':'heal'});}event(s,'hit',e.x,e.z);s.freeze=Math.max(s.freeze,e.kind===2?2:3);}
// Held rivals are genuine actors, and only a released, bounded flight can
// collide with nearby living rivals. A thrown rival can hit each ID once.
function cancelGrab(s:StoryState){const p=s.player,e=s.foes.find(q=>q.id===p.grabId&&q.grabbed);if(e){e.grabbed=false;e.height=0;e.stun=Math.max(12,e.stun);e.pose=e.hp>0?'hurt':'down';}p.grabId=undefined;}
function storyThrow(s:StoryState){
 const p=s.player;
 if(p.age===4&&p.grabId===undefined&&!p.hit&&p.y<24){
  const e=s.foes.filter(e=>e.hp>0&&e.kind!==2&&!e.grabbed&&!e.flight&&Math.abs(e.z-p.z)<.17&&(e.x-p.x)*p.face>=-12&&Math.abs(e.x-p.x)<=67).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  if(e){p.grabId=e.id;e.grabbed=true;e.pose='hurt';e.stun=0;e.age=0;}else if(!s.rpgProjectile){const prop=rpgPropThrow(s);if(prop){p.hit=true;s.rpgProjectile={id:prop.id,x:p.x+p.face*32,z:p.z,y:82,vx:p.face*13,remaining:prop.reach,damage:prop.damage,face:p.face,age:0};event(s,'throw',p.x,p.z);}}
 }
 const e=s.foes.find(q=>q.id===p.grabId&&q.grabbed);if(!e)return;
 e.x=clamp(p.x+p.face*34,20,stageLength(s)-20);e.z=p.z;e.height=Math.min(54,12+Math.max(0,p.age-4)*6);e.face=p.face===1?-1:1;
 if(p.age>=MOVES.throw.wind){
  const direction=p.face;p.hit=true;p.confirmed=true;p.grabId=undefined;e.grabbed=false;
  e.height=54;e.flight={vx:direction*11,vy:5,direction,age:0,hitIds:[]};
  hitEnemy(s,e,Math.round(20*ROSTER[p.hero].power*(1+rank(s.rogue,'drive')*.15+perm(s.rogue,'power')*.05)),0,direction);
  event(s,'throw',e.x,e.z);
 }
}
function updateThrown(s:StoryState,e:Rival){
 const f=e.flight;if(!f)return false;f.age++;
 const next=e.x+f.vx;e.x=clamp(next,20,s.lock?Math.min(stageLength(s)-20,s.gate+340):stageLength(s)-20);e.height=Math.max(0,(e.height||0)+f.vy);f.vy-=.85;
 // Check only the forward flight; no corpse, overlapping flight, or second contact
 // with a previously hit enemy can award another damage event.
 for(const other of s.foes)if(other!==e&&other.hp>0&&!other.grabbed&&!other.flight&&!f.hitIds.includes(other.id)&&Math.abs(other.x-e.x)<46&&Math.abs(other.z-e.z)<.17&&(other.x-e.x)*f.direction>=-28&&(e.height||0)<92){
  f.hitIds.push(other.id);hitEnemy(s,other,Math.round(13*ROSTER[s.hero].power*(1+rank(s.rogue,'drive')*.10)),30,f.direction);event(s,'throw-hit',other.x,other.z);
 }
 if((e.height||0)<=0||next!==e.x||f.age>=28){e.flight=undefined;e.height=0;e.stun=Math.max(e.stun,20);e.pose=e.hp?'hurt':'down';if(!e.hp)e.dead=30;}
 return true;
}
function updateRpgProjectile(s:StoryState){const f=s.rpgProjectile;if(!f)return;const prior=f.x;f.x=clamp(f.x+f.vx,20,stageLength(s)-20);f.y=Math.max(5,f.y-.15*f.age++);f.remaining-=Math.abs(f.vx);const target=s.foes.filter(q=>q.hp>0&&!q.grabbed&&!q.flight&&Math.abs(q.z-f.z)<.20&&q.x>=Math.min(prior,f.x)-19&&q.x<=Math.max(prior,f.x)+19).sort((a,b)=>Math.abs(a.x-prior)-Math.abs(b.x-prior))[0];if(target){hitEnemy(s,target,f.damage,36,f.face);event(s,'throw-hit',target.x,target.z);delete s.rpgProjectile;}else if(f.remaining<=0||f.x===prior)delete s.rpgProjectile;}
function playerAttack(s:StoryState){
 const p=s.player,m=p.move;if(!m||m==='dodge')return;if(m==='throw'){storyThrow(s);return;}
 const md=attackData(p);let strikes:{idx:number,damage:number,reach:number,at:number,window:number,travel?:number}[]=[];
 if(m==='skill')strikes=SPECIALS[p.hero].strikes.map((v,idx)=>({idx,damage:Math.round(v.damage*1.8),reach:v.reach*85,at:v.at,window:v.window,travel:p.hero>=6?v.travel:undefined}));
 else if(m==='assist'){const pair=pairProfile(p.hero,p.ally);if(!pair)return;strikes=pair.strikes.map((v,idx)=>({idx,damage:Math.round(v.damage*1.55),reach:pairReach(v,p.age)*85,at:v.at,window:v.window}));}
 else strikes=[{idx:0,damage:m==='light'?[9,11,16][chainStep(p)]+(p.hero>=6?md.damage-[7,8,12][chainStep(p)]:0):m==='heavy'?[22,30][chainStep(p)]+(p.hero>=6?md.damage-[16,22][chainStep(p)]:0):26,reach:m==='heavy'?100*md.reach/MOVES.heavy.reach:86*md.reach,at:md.wind,window:md.active}];
 for(const st of strikes){if(p.age<st.at||p.age>=st.at+st.window||(p.lastMask&(1<<st.idx)))continue;
  const reach=st.travel?Math.min(st.reach,85*(.8+(p.age-st.at)*st.travel)):st.reach;
  const targets=s.foes.filter(e=>e.hp>0&&!e.grabbed&&!e.flight&&Math.abs(e.z-p.z)<(m==='assist'?(pairProfile(p.hero,p.ally)?.strikes[st.idx].lane??.28):m==='skill'?.35:.22)&&Math.abs(e.x-p.x)<=reach*(1+rank(s.rogue,'reach')*.18)*rpgReach(s)&&(m==='skill'||m==='assist'?((e.x-p.x)*p.face>=-35):((e.x-p.x)*p.face>=-20)));
  if(!targets.length)continue;p.lastMask|=1<<st.idx;p.hit=true;p.confirmed=true;for(const e of targets)hitEnemy(s,e,Math.round(st.damage*(m==='assist'?(ROSTER[p.hero].power+ROSTER[p.ally].power)/2:ROSTER[p.hero].power)*(1+rank(s.rogue,'drive')*.15+perm(s.rogue,'power')*.05+(m==='skill'?rank(s.rogue,'special')*.12:m==='assist'?rank(s.rogue,'partner')*.20:0)+(p.y>0?rank(s.rogue,'air')*.30:0)+(s.combo>=2?rank(s.rogue,'combo')*.09:0))),m==='heavy'?(chainStep(p)?48:25):m==='skill'?12:m==='assist'?Math.round((pairProfile(p.hero,p.ally)?.strikes[st.idx].knock??.1)*85):chainStep(p)===2?29:12);if(m==='skill'&&st.idx===strikes.length-1&&p.hero>=6){const profile=SPECIALS[p.hero];if(profile.heal)p.hp=Math.min(battleHp(s),p.hp+profile.heal);for(const e of targets)if(e.hp>0){if(profile.bonusStun)e.stun+=profile.bonusStun;if(profile.launch){e.height=Math.max(e.height??0,42);e.stun=Math.max(e.stun,25);}}}
  rpgHitConfirmed(s);
 }
}
function updatePlayer(s:StoryState,i:StoryInput,pressed=0,directionTap?:number){
 const p=s.player,r=s.rogue,oldX=p.x,oldZ=p.z,oldFace=p.face;observeNormalInput(p,i,pressed);if(s.rpg)p.guardAge=i.guard?(p.guard?p.guardAge+1:0):0;
 if(r){if(r.perfectWindow>0)r.perfectWindow--;if(i.guard&&!r.guardHeld&&!p.move&&p.stun===0)r.perfectWindow=7+rank(r,'parry')*3;r.guardHeld=!!i.guard;}
 if(p.invuln>0)p.invuln--;i={...i,assist:tickPair(p,!!i.assist)};if(p.move==='assist')p.face=p.pairFace??p.face;
 if(p.stun>0){if(s.rpg&&hasTechnique(s.rpg,'recover')&&i.guard&&p.meter>=8&&s.tick>=(p.rpgRecoverUntil||0)){p.stun=0;p.meter-=8;p.rpgRecoverUntil=s.tick+180;startMove(s,'dodge');p.invuln=Math.max(p.invuln,24);event(s,'parry');}else{p.stun--;resetChain(p);cancelDash(p);cancelGrab(s);p.pose='hurt';}}
 else if(p.move){cancelDash(p);
  if(canChain(p))startMove(s,p.move,chainStep(p)+1);
  else if(p.move==='light'&&p.confirmed&&i.heavy&&p.age>=attackData(p).wind+attackData(p).active&&p.age<attackData(p).wind+attackData(p).active+9)startMove(s,'heavy');
  p.age++;
  if(p.move==='dodge'&&p.age<16)p.x-=p.face*3;
  const m=attackData(p);
  if(p.move==='assist'&&p.age<=(pairProfile(p.hero,p.ally)?.advance??0)&&s.foes.some(e=>e.hp>0&&(e.x-p.x)*p.face>75&&Math.abs(e.z-p.z)<.3))p.x+=p.face*2.4;
  if(isNormal(p.move)&&p.age<=m.wind&&chainStep(p)>0)p.x+=p.face*(p.move==='heavy'?3:2.4);
  playerAttack(s);
  const duration=p.move==='skill'?SPECIALS[p.hero].duration:p.move==='assist'?(pairProfile(p.hero,p.ally)?.duration??0):m.wind+m.active+Math.round(m.recover*(1-rank(r,'tempo')*.12)*(profile(s)?.rapid ? .82 : 1));
  if(p.age>=duration){if(p.move==='throw')cancelGrab(s);p.move=null;delete p.pairCover;if(s.rpg)p.rpgCharged=false;resetChain(p);p.pose='idle';p.age=0;}
 }
 if(!p.move&&p.stun<=0){
  const ready=!!(s.rpg&&hasTechnique(s.rpg,'charge'));if(ready&&i.guard&&i.heavy&&p.y<=0){p.rpgCharge=Math.min(35,(p.rpgCharge||0)+1);p.guard=true;p.pose='guard';cancelDash(p);}else{const charged=ready&&(p.rpgCharge||0)>=24;if(s.rpg)p.rpgCharge=0;const c=charged?'heavy':moveCommand(i);if(c&&startMove(s,c)){if(s.rpg)p.rpgCharged=charged;} 
  else{p.guard=!!i.guard;const dx=Number(!!i.right)-Number(!!i.left),dz=Number(!!i.down)-Number(!!i.up);if(i.jump&&p.y<=0&&rpgCanJump(s)){cancelDash(p);p.vy=8.4*(1+rank(r,'air')*.08);p.pose='jump';event(s,'jump');}
   if(!p.guard){const dash=updateDash(p,dx,dz,s.tick,p.y<=0&&p.vy<=0&&!(i.left&&i.right)&&!(i.up&&i.down),directionTap),boost=dash?1.75:1;if(dx)p.face=dx>0?1:-1;p.x+=dx*(4.1+ROSTER[p.hero].speed*9)*(dz?.78:1)*(1+rank(r,'boots')*.15)*boost*rpgSpeed(s);p.z+=dz*.018*(dx?.78:1)*(1+rank(r,'boots')*.15)*boost*rpgSpeed(s);}else cancelDash(p);if(s.rpg&&hasTechnique(s.rpg,'vault')&&p.y>0&&i.jump&&dx&&!p.rpgAirTurn){p.rpgAirTurn=true;p.vy=Math.max(p.vy,4);p.x+=dx*36;p.invuln=Math.max(p.invuln,8);}p.pose=p.y>0||p.vy>0?'jump':p.guard?'guard':dx||dz?'walk':'idle';}}
 }
 p.y=Math.max(0,p.y+p.vy);if(p.y>0)p.vy-=.57;else{p.vy=0;if(s.rpg)p.rpgAirTurn=false;}
 p.x=clamp(p.x,24,s.lock?Math.min(stageLength(s)-20,s.gate+340):stageLength(s)-20);p.z=clamp(p.z,.10,.90);
 if(p.pose==='walk'&&!p.dashActive){const dist=Math.hypot(p.x-oldX,(p.z-oldZ)*270);if(dist<.001){p.pose='idle';p.walkAge=0;}else p.walkAge=(oldFace===p.face?p.walkAge||0:0)+dist/4.8;}else p.walkAge=0;
}
function updateRival(s:StoryState,e:Rival){const p=s.player;if(e.grabbed||updateThrown(s,e))return;if(e.hp<=0){e.dead=Math.max(0,e.dead-1);return;}if(e.stun>0){e.stun--;if((e.height??0)>0)e.height=Math.max(0,(e.height??0)-4);if(e.pose!=='down')e.pose='hurt';return;}else if(e.pose==='down')e.pose='idle';e.face=e.x<p.x?1:-1;let dx=p.x-e.x;const dz=p.z-e.z,boss=e.kind===2,elite=!!e.elite;
 if(e.pose==='wind'){e.age++;const style=rpgFoe(e)?.style;if(style==='aerial'){e.height=Math.max(0,34*Math.sin(Math.min(1,e.age/19)*Math.PI));}const wind=boss?(s.stage===0?28:s.stage===1?20:34):elite?22:e.kind===1?13:19;if(elite&&e.age>=wind-5&&e.age<wind&&Math.abs(dx)>70&&Math.abs(dx)<155){e.x=clamp(e.x+Math.sign(dx)*6,20,stageLength(s)-20);dx=p.x-e.x;}if(e.age>=wind){e.pose='attack';e.age=0;e.height=0;const reach=rpgReachFoe(e)??(boss?(s.stage===2?178:128):elite?128:86);if(Math.abs(dx)<reach&&Math.abs(dz)<(boss?.29:elite?.24:.18)&&p.y<34&&p.invuln<=0){if(s.rpg&&!s.rogue&&p.guard&&p.guardAge<=5&&hasTechnique(s.rpg,'pin')){p.invuln=24;p.meter=Math.min(battleFocus(s),p.meter+8);e.stun=26;hitEnemy(s,e,12,18);event(s,'parry');return;}if(s.rogue&&p.guard&&s.rogue.perfectWindow>0){const r=s.rogue;r.perfectWindow=0;r.parries++;p.invuln=28;p.meter=Math.min(battleFocus(s),p.meter+12);e.stun=34;e.cooldown=65;hitEnemy(s,e,12+6*rank(r,'parry'),16);for(const q of s.foes)if(q!==e&&q.hp>0&&Math.abs(p.x-q.x)<115&&Math.abs(p.z-q.z)<.24&&rank(r,'burst')>0)hitEnemy(s,q,rank(r,'burst')*9,10);event(s,'parry',p.x,p.z);return;}
 const dmg=Math.max(1,Math.round(rpgEnemyAttack(s,e,boss?16+s.stage*4:elite?10+s.stage*2:7+s.stage*2)*(1+(s.difficulty-1)*.2)*(1-rank(s.rogue,'armor')*.12-perm(s.rogue,'guard')*.05)*rpgDefense(s)));const cover=p.move==='assist'&&!p.guard&&(p.pairCover??0)>0;if(cover){p.pairCover=(p.pairCover??1)-1;p.hp=Math.max(0,p.hp-Math.max(1,Math.round(dmg*.35)));p.invuln=25;event(s,'block');return;}p.hp=Math.max(0,p.hp-(p.guard?Math.max(1,Math.round(dmg*.2)):dmg));p.invuln=p.guard?16:38;if(!p.guard){p.stun=19;p.move=null;delete p.pairCover;resetChain(p);cancelDash(p);cancelGrab(s);p.x=clamp(p.x-e.face*-20,24,stageLength(s)-20);p.pose='hurt';}event(s,p.guard?'block':'hurt');} }return;}
 if(e.pose==='attack'){if(++e.age<15)return;e.pose='idle';e.cooldown=boss?42:elite?35:45+Math.floor(random(s)*35);return;}
 if(e.cooldown>0)e.cooldown--;const want=rpgReachFoe(e)?rpgReachFoe(e)!-20:boss&&s.stage===2?150:elite?110:72;
 if(Math.abs(dx)<want&&Math.abs(dz)<.14&&e.cooldown===0){e.pose='wind';e.age=0;return;}
 const speed=(boss?1.85:elite?3.3:e.kind===1?3.1:2.1)*(1+s.stage*.1)*rpgEnemySpeed(s,e);if(Math.abs(dx)>want-12)e.x+=Math.sign(dx)*speed;if(Math.abs(dz)>.065)e.z+=Math.sign(dz)*(boss?.012:.018);e.x=clamp(e.x,20,stageLength(s)-20);e.z=clamp(e.z,.10,.90);e.pose=Math.abs(dx)>want-12||Math.abs(dz)>.065?'walk':'idle';
 // Give the surrounding rivals room rather than stacking their silhouettes.
 for(const q of s.foes)if(q!==e&&q.hp>0&&!q.grabbed&&!q.flight&&Math.abs(q.x-e.x)<35&&Math.abs(q.z-e.z)<.08){e.z=clamp(e.z+(e.id<q.id?-.014:.014),.10,.90);}
}
export function stepStory(s:StoryState,i:StoryInput={},pressed=0,directionTap?:number){
 if(s.phase!=='play')return;if(s.freeze>0){observeNormalInput(s.player,i,pressed);s.freeze--;return;}s.tick++;rpgTime(s);if(s.comboTime>0)s.comboTime--;else s.combo=0;updatePlayer(s,i,pressed,directionTap);
 if(!s.lock&&s.wave<waveCount(s)&&s.player.x>=storyGates(s)[s.wave])spawn(s);
 updateRpgProjectile(s);for(const e of s.foes)updateRival(s,e);
 for(let j=s.drops.length-1;j>=0;j--){const d=s.drops[j];if(Math.abs(d.x-s.player.x)<44&&Math.abs(d.z-s.player.z)<.17){if(d.kind==='heal')s.player.hp=Math.min(battleHp(s),s.player.hp+25);else s.player.meter=Math.min(battleFocus(s),s.player.meter+35);s.drops.splice(j,1);event(s,'pickup');}}
 if(s.player.hp<=0){delete s.rpgProjectile;if(s.lives>0){s.lives--;s.player.hp=battleHp(s);s.player.meter=50;s.player.invuln=100;s.player.stun=0;s.player.move=null;resetChain(s.player);cancelDash(s.player);cancelGrab(s);s.player.x=Math.max(24,s.gate-100);event(s,'continue');}else{s.phase='lose';event(s,'defeat');syncRpgVital(s);return;}}
 if(s.lock&&s.player.move!=='assist'&&s.foes.every(e=>e.hp<=0&&!e.flight&&!e.grabbed)){
  s.lock=false;delete s.rpgProjectile;s.wave++;const total=waveCount(s),last=s.wave>=total;
  if(s.rogue){const r=s.rogue,route=routeDef(r),chapter=chapterRoute(r),exp=r.cadence==='expedition';
   r.coins+=Math.max(0,(exp?2:4)+(!chapter||last?route.bonus:0));r.earned+=(exp?Number(s.wave%2===0):1)+(route.id==='ambush'&&(!chapter||last)?2:0)+(last?2:0);
   if(!last&&(!exp||[2,3,5].includes(s.wave)))s.drops.push({x:s.gate+225,z:.55,kind:'heal'});
   if(exp&&s.wave===4)s.drops.push({x:s.gate+205,z:.55,kind:'meter'});
   s.player.meter=Math.min(battleFocus(s),s.player.meter+(exp?12:15));
   if(!chapter||last||s.wave===(exp?3:2)){r.offers=offerPerks(r,s.stage,s.wave-1);s.phase='reward';}
   else{r.offers=[];s.phase='play';}
   event(s,'wave');
  }else if(last){s.phase=s.narrative||s.stage<2?'clear':'win';event(s,'clear');}
  else{s.drops.push({x:s.gate+225,z:.55,kind:'heal'});s.player.meter=Math.min(battleFocus(s),s.player.meter+20);event(s,'wave');}
 }
 s.foes=s.foes.filter(e=>e.hp>0||e.dead>0||!!e.flight);syncRpgVital(s);
}
// Player's existing sprite renderer accepts a Fighter-shaped actor, with metres for jump.
export function storyFighter(s:StoryState):Fighter{return {...s.player,y:s.player.y/68,vy:s.player.vy/68};}
