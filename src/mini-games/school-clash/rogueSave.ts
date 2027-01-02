import {isClashHero} from './roster.ts';
import {readSchoolRpg} from './schoolRpg.ts';
import {battleHp,battleFocus} from './schoolRpgBattle.ts';
import {chapterRoute,storyGates,waveCount,stageLength,type StoryState} from './storyEngine.ts';
import {rivalOrder} from './rivalCampaign.ts';
import {PERKS,ROUTES,PERMANENTS,type Career,readCareer} from './rogueEngine.ts';
export function readRogueCheckpoint(raw:string|null,career:Career):StoryState|null{
 try{const s=JSON.parse(raw||'null'),r=s?.rogue;
  if(!r||typeof r.nonce!=='string'||career.settled.includes(r.nonce)||r.finished||!['opening','intro','route','reward','clear','rival','ending','play'].includes(s.phase)||!validNarrative(s))return null;
  const numbers=[s.stage,s.wave,s.hero,s.ally,s.player?.hp,s.player?.meter,s.player?.x,s.player?.z,s.score,s.tick,s.lives,s.seed,r.seed,r.coins,r.earned,r.parries];
  if(numbers.some(x=>typeof x!=='number'||!Number.isFinite(x))||s.stage<0||s.stage>2||s.wave<0||s.wave>waveCount(s)||!isClashHero(s.hero)||!isClashHero(s.ally)||s.hero===s.ally||s.player.hero!==s.hero||s.player.ally!==s.ally||r.coins<0||r.earned<0||s.score<0||s.player.hp<1||s.player.z<.1||s.player.z>.9||s.player.meter<0||s.player.meter>battleFocus(s))return null;
  if(!Array.isArray(s.foes)||!Array.isArray(s.drops)||!Array.isArray(r.path)||r.path.length>9||!Array.isArray(r.offers)||r.offers.some((v:unknown)=>!PERKS.some(x=>x.id===v))||new Set(r.offers).size!==r.offers.length)return null;
  if(r.cadence!==undefined&&r.cadence!=='chapter'&&r.cadence!=='expedition')return null;
  if(chapterRoute(r)&&(r.path.length>3||r.path.some((v:any,i:number)=>v.wave!==0||v.stage!==i)))return null;
  if(s.phase==='reward'&&(r.offers.length!==3||(chapterRoute(r)&&s.wave!==(r.cadence==='expedition'?3:2)&&s.wave!==waveCount(s))))return null;
  if(chapterRoute(r)&&s.phase==='route'&&(s.wave!==0||r.route!==null||r.path.length!==s.stage))return null;
  if(s.phase==='play'&&(!chapterRoute(r)||s.lock||s.wave<1||s.wave>=waveCount(s)||!ROUTES.some(x=>x.id===r.route)||r.path.length!==s.stage+1||r.path[s.stage]?.route!==r.route||r.offers.length!==0||s.foes.some((e:any)=>e.hp>0)||s.player.x<24||s.player.x>=storyGates(s)[s.wave]))return null;
  if(!r.ranks||!r.careerRank||Object.entries(r.ranks).some(([k,v])=>!PERKS.some(x=>x.id===k)||typeof v!=='number'||!Number.isInteger(v)||v<0||v>3))return null;
  if(Object.entries(r.careerRank).some(([k,v])=>!PERMANENTS.some(x=>x.id===k)||typeof v!=='number'||!Number.isInteger(v)||v<0||v>(k==='stock'?2:3)))return null;
  if(r.path.some((v:any)=>!ROUTES.some(x=>x.id===v.route)||v.wave<0||v.wave>=waveCount(s)||v.stage<0||v.stage>2))return null;
  return s as StoryState;
 }catch{return null;}
}

/** New story checkpoints are deliberately only written between encounters. Legacy
 * roguelite states lack a narrative object, and retain their original cadence. */
function validNarrative(s:StoryState){
 if(s.player?.pairCooldown!==undefined&&(!Number.isInteger(s.player.pairCooldown)||s.player.pairCooldown<0||s.player.pairCooldown>300))return false;
if(s.rpgSide!==undefined||!isClashHero(s.hero)||!isClashHero(s.ally)||s.hero===s.ally||s.player?.hero!==s.hero||s.player?.ally!==s.ally)return false;
 if(s.rpg!==undefined){const r=readSchoolRpg(s.rpg);if(!r||r.encounter||r.mode!==(s.rogue?'rogue':'story')||s.narrative&&r.completed.length!==s.narrative.won)return false;s.rpg=r;}
 const n=s.narrative;
 if(!n)return !['opening','rival','ending'].includes(s.phase);
 if(n.version!==1||!Number.isInteger(n.won)||n.won<0||n.won>3||!Number.isInteger(n.attempt)||n.attempt<0||!rivalOrder(s.hero,s.ally).length)return false;
 if(s.phase==='ending')return s.stage===2&&s.wave===waveCount(s)&&n.won===3&&n.attempt===0;
 if(s.phase==='opening')return s.stage===0&&s.wave===0&&n.won===0&&n.attempt===0;
 if(s.phase==='rival'||s.phase==='clear')return s.wave===waveCount(s)&&n.won===s.stage&&!s.lock&&s.foes.every(e=>e.hp<=0);
 return n.won===s.stage&&n.attempt===0;
}
export const CLASSIC_CHECKPOINT_KEY='school-clash-classic-run:v1';
export function readClassicCheckpoint(raw:string|null):StoryState|null{
 try{
  const s:StoryState=JSON.parse(raw||'null');
  if(!s||s.rogue||!s.narrative||!['intro','clear','rival','ending','play'].includes(s.phase)||!validNarrative(s))return null;
  if(![s.stage,s.wave,s.hero,s.ally,s.lives,s.continues,s.difficulty,s.score,s.player.hp,s.player.meter,s.player.x,s.player.z].every(Number.isFinite)||s.stage<0||s.stage>2||s.wave<0||s.wave>waveCount(s)||s.player.hp<1||s.player.hp>battleHp(s)||s.lives<0||s.continues<0||s.score<0||s.player.x<0||s.player.x>stageLength(s)||s.player.z<.1||s.player.z>.9||s.player.meter<0||s.player.meter>battleFocus(s)||!Array.isArray(s.foes)||!Array.isArray(s.drops))return null;
  if(s.phase==='play'&&(s.lock||s.wave<1||s.wave>=waveCount(s)||s.foes.some(e=>e.hp>0)||s.player.x>=storyGates(s)[s.wave]))return null;
  return s;
 }catch{return null;}
}
