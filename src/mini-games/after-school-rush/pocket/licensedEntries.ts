import type { Entry } from '../catalog';
import { loc } from '../originals/model';
import { SPIRE_ENTRY, SPIRE_KEY } from './spire/spireEntry';

export const BREAKOUT_KEY='gym/pocket-breakout-v' as const;
export const HOLLOW_KEY='lab/pocket-hollow-seeker' as const;
export const HOLLOW_TRIAL_SCORE=12;
export const FLAPPY_KEY='roof/pocket-flappy-ball' as const;
export const FLAPPY_TRIAL_SEED=3;
export type WavePocketKey=typeof BREAKOUT_KEY|typeof HOLLOW_KEY|typeof FLAPPY_KEY;
export type LicensedPocketKey=typeof SPIRE_KEY|WavePocketKey;
export const LICENSED_POCKET_ENTRIES:readonly Entry[]=[
 SPIRE_ENTRY,
 {key:BREAKOUT_KEY,chapter:6,game:{id:'pocket-breakout-v',
  title:loc('魔法科のクリスタルラリー','Crystal Rally','まほうかの クリスタルラリー'),
  cue:loc('上下でラケットを動かし、ブロックを1個こわそう！','Move the racket up and down. Break one block!','うえ・したで うごかし、ブロックを1こ こわそう！'),
  genre:'motion',icon:'crystal',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:HOLLOW_KEY,chapter:5,game:{id:'pocket-hollow-seeker',
  title:loc('放課後の標本回廊','After-school Specimen Hollow','ほうかごの ひょうほんかいろう'),
  cue:loc('12点を取り、くぼみで最初の閉鎖をしのげ！','Reach 12 points and shelter through the first collapse!','12てんを とり、くぼみで さいしょの とじこみを しのごう！'),
  genre:'motion',icon:'books',seconds:32,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FLAPPY_KEY,chapter:8,game:{id:'pocket-flappy-ball',
  title:loc('魔法科の風渡り','Spellwing Courier','まほうかの かぜわたり'),
  cue:loc('A・B・上下で羽ばたき、門を1つくぐろう！','Flap with A, B, Up or Down and clear one gate!','A・B・うえ・したで はばたき、もんを1つ くぐろう！'),
  genre:'motion',icon:'wind',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
];
export const isLicensedPocketKey=(key:string):key is LicensedPocketKey=>LICENSED_POCKET_ENTRIES.some(entry=>entry.key===key);

const SAVE_KEY='learning-rogue:licensed-pocket-wave:v1';
export type WavePocketProgress=Partial<Record<WavePocketKey,{best:number}>>;
export function readWavePocket():WavePocketProgress {
 try {
  const v=JSON.parse(localStorage.getItem(SAVE_KEY)??'null');
  const result:WavePocketProgress={};
  if(v?.v!==1)return result;
  for(const key of [BREAKOUT_KEY,HOLLOW_KEY,FLAPPY_KEY]) {
   const best=v.entries?.[key]?.best;
   if(Number.isSafeInteger(best)&&best>=0&&best<=10_000_000)result[key]={best};
  }
  return result;
 } catch {return {};}
}
export function saveWavePocket(entries:WavePocketProgress){
 try {localStorage.setItem(SAVE_KEY,JSON.stringify({v:1,entries}));} catch {/* In-session play remains available. */}
}
