import type { Text } from './content';
import type { Adventure, LifeActivity } from './state';
import { dayAt } from './world';

export const LIFE_PRACTICE_GOAL=3;
export type PracticeActivity=LifeActivity | 'cook' | 'craft';
export const LIFE_PRACTICE:Record<PracticeActivity,{name:Text;reward:Text}>={
 work:{name:['仕事','Work','しごと'],reward:['成功した仕事の報酬 +2 G','Successful shifts pay +2 G','せいこうで ほうしゅう +2 G']},
 gather:{name:['資材採集','Gathering','しざいあつめ'],reward:['成功した採集の主資材 +1','Successful gathering yields +1 main material','せいこうで しざい +1']},
 fish:{name:['釣り','Fishing','つり'],reward:['成功した釣りの魚 +1','Successful fishing yields +1 fish','せいこうで さかな +1']},
 forage:{name:['食材探し','Foraging','しょくざいさがし'],reward:['成功した食材探しの主食材 +1','Successful foraging yields +1 main ingredient','せいこうで しょくざい +1']},
 practice:{name:['研究・修練','Research and training','けんきゅう・しゅうれん'],reward:['成功した修練のひらめき +1（最大5）','Successful study grants +1 inspiration (max 5)','せいこうで ひらめき +1（さいだい5）']},
 survey:{name:['名所調査','Landmark survey','めいしょちょうさ'],reward:['成功した新しい名所調査の遺物 +1','Successful new landmark surveys yield +1 relic','せいこうで いぶつ +1']},
 cook:{name:['料理人','Cook','りょうりにん'],reward:['自分で料理を作ると1食追加（20食まで）','Personally prepared dishes yield one extra portion (cap 20)','じぶんで りょうりを つくると 1しょく ふえる（さいだい20）']},
 craft:{name:['職人','Artisan','しょくにん'],reward:['自分で道具・装備を製作すると経験＋2（委任は対象外）','Personally crafting supplies or gear earns +2 XP (not delegated work)','じぶんで どうぐ・そうびを つくると けいけん＋2（いにんは たいしょうがい）']},
 performance:{name:['演奏','Performance','えんそう'],reward:['成功した演奏の報酬 +2 G','Successful performances pay +2 G','せいこうで ほうしゅう +2 G']},
};
export type LifePractice=Partial<Record<PracticeActivity,{days:number;lastDay:number}>>;
export const lifePracticeCount=(s:Adventure,id:PracticeActivity)=>s.lifePractice?.[id]?.days??0;
export const lifePracticeMastered=(s:Adventure,id:PracticeActivity)=>lifePracticeCount(s,id)>=LIFE_PRACTICE_GOAL;
export function earnLifePractice(s:Adventure,id:PracticeActivity,day:number){
 const previous=s.lifePractice?.[id];
 if(previous?.lastDay===day || lifePracticeMastered(s,id))return false;
 const days=lifePracticeCount(s,id)+1;
 (s.lifePractice??={})[id]={days,lastDay:day};
 return days===LIFE_PRACTICE_GOAL;
}
export function validLifePractice(value:unknown,time:number):boolean{
 return value===undefined || Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,record])=>
  Object.hasOwn(LIFE_PRACTICE,key)&&record&&typeof record==='object'&&Number.isSafeInteger(record.days)&&record.days>=1&&record.days<=LIFE_PRACTICE_GOAL&&Number.isSafeInteger(record.lastDay)&&record.lastDay>=record.days&&record.lastDay<=dayAt(time)));
}
