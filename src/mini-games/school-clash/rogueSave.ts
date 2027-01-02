import type {StoryState} from './storyEngine.ts';
import {PERKS,ROUTES,PERMANENTS,type Career,readCareer} from './rogueEngine.ts';
export function readRogueCheckpoint(raw:string|null,career:Career):StoryState|null{
 try{const s=JSON.parse(raw||'null'),r=s?.rogue;
  if(!r||typeof r.nonce!=='string'||career.settled.includes(r.nonce)||r.finished||!['intro','route','reward','clear'].includes(s.phase))return null;
  const numbers=[s.stage,s.wave,s.hero,s.ally,s.player?.hp,s.player?.meter,s.player?.x,s.player?.z,s.score,s.tick,s.lives,s.seed,r.seed,r.coins,r.earned,r.parries];
  if(numbers.some(x=>typeof x!=='number'||!Number.isFinite(x))||s.stage<0||s.stage>2||s.wave<0||s.wave>3||s.hero<0||s.hero>5||s.ally<0||s.ally>5||s.hero===s.ally||r.coins<0||r.earned<0||s.score<0||s.player.hp<1||s.player.z<.1||s.player.z>.9||s.player.meter<0||s.player.meter>100)return null;
  if(!Array.isArray(s.foes)||!Array.isArray(s.drops)||!Array.isArray(r.path)||r.path.length>9||!Array.isArray(r.offers)||r.offers.some((v:unknown)=>!PERKS.some(x=>x.id===v))||new Set(r.offers).size!==r.offers.length)return null;
  if(s.phase==='reward'&&r.offers.length!==3)return null;
  if(!r.ranks||!r.careerRank||Object.entries(r.ranks).some(([k,v])=>!PERKS.some(x=>x.id===k)||typeof v!=='number'||!Number.isInteger(v)||v<0||v>3))return null;
  if(Object.entries(r.careerRank).some(([k,v])=>!PERMANENTS.some(x=>x.id===k)||typeof v!=='number'||!Number.isInteger(v)||v<0||v>(k==='stock'?2:3)))return null;
  if(r.path.some((v:any)=>!ROUTES.some(x=>x.id===v.route)||v.wave<0||v.wave>2||v.stage<0||v.stage>2))return null;
  return s as StoryState;
 }catch{return null;}
}
