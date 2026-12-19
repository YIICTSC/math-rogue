import type { Entry } from '../../catalog';
import {loc} from '../../originals/model';
export const SPIRE_KEY='roof/hopper-spire-pilot' as const;
export const SPIRE_TRIAL_SCORE=2;
export const SPIRE_SAVE='learning-rogue:hopper-spire:v1';
export type SpireProgress={encountered:true;best:number};
export function readSpireProgress():SpireProgress|null{
 try{const data=JSON.parse(localStorage.getItem(SPIRE_SAVE)??'null');return data?.v===1&&data.encountered===true&&Number.isSafeInteger(data.best)&&data.best>=0&&data.best<=10000000?{encountered:true,best:data.best}:null;}catch{return null;}
}
export function saveSpireProgress(value:SpireProgress){try{localStorage.setItem(SPIRE_SAVE,JSON.stringify({v:1,...value}));}catch{/* Current visit remains playable. */}}
export const SPIRE_ENTRY:Entry={
 key:SPIRE_KEY,chapter:8,game:{
  id:'hopper-spire-pilot',title:loc('放課後の読書塔','After-school Reading Spire','ほうかごの どくしょとう'),
  cue:loc('十字キーで踏み板へ。2点を目指そう！','Steer to the panels. Reach 2 points!','じゅうじキーで あしばへ。2てんを めざそう！'),
  genre:'motion',icon:'books',seconds:20,
  mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined},
 }
};
