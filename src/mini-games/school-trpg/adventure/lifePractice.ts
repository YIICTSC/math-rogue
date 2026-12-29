import type { Text } from './content';
import type { Adventure, LifeActivity } from './state';
import { dayAt } from './world';

export const LIFE_PRACTICE_GOAL=3;
export type PracticeActivity=LifeActivity | 'cook' | 'craft' | 'merchant' | 'farmer' | 'poultry' | 'beekeeper';
export const LIFE_PRACTICE:Record<PracticeActivity,{name:Text;reward:Text;requirement?:Text}>={
 work:{name:['仕事','Work','しごと'],reward:['成功した仕事の報酬 +2 G','Successful shifts pay +2 G','せいこうで ほうしゅう +2 G']},
 gather:{name:['資材採集','Gathering','しざいあつめ'],reward:['成功した採集の主資材 +1','Successful gathering yields +1 main material','せいこうで しざい +1']},
 fish:{name:['釣り','Fishing','つり'],reward:['成功した釣りの魚 +1','Successful fishing yields +1 fish','せいこうで さかな +1']},
 forage:{name:['食材探し','Foraging','しょくざいさがし'],reward:['成功した食材探しの主食材 +1','Successful foraging yields +1 main ingredient','せいこうで しょくざい +1']},
 practice:{name:['研究・修練','Research and training','けんきゅう・しゅうれん'],reward:['成功した修練のひらめき +1（最大5）','Successful study grants +1 inspiration (max 5)','せいこうで ひらめき +1（さいだい5）']},
 survey:{name:['名所調査','Landmark survey','めいしょちょうさ'],reward:['成功した新しい名所調査の遺物 +1','Successful new landmark surveys yield +1 relic','せいこうで いぶつ +1']},
 cook:{name:['料理人','Cook','りょうりにん'],reward:['自分で料理を作ると1食追加（20食まで）','Personally prepared dishes yield one extra portion (cap 20)','じぶんで りょうりを つくると 1しょく ふえる（さいだい20）']},
 craft:{name:['職人','Artisan','しょくにん'],reward:['自分で道具・装備を製作すると経験＋2（委任は対象外）','Personally crafting supplies or gear earns +2 XP (not delegated work)','じぶんで どうぐ・そうびを つくると けいけん＋2（いにんは たいしょうがい）']},
 merchant:{name:['商人','Merchant','しょうにん'],requirement:['別々の3日に自分で市場・露店・自宅の店で販売（納品・委任は対象外）','Sell goods yourself at a market, stall or your shop on three separate days (not deliveries or delegated sales)','べつべつの3にちに じぶんで いちば・ろてん・おみせで うる（はいたつ・いにんは のぞく）'],reward:['翌日以降、毎日の初売却で経験＋2（価格は変わらない）','From the next day, the first personal sale each day grants +2 XP (prices unchanged)','よくじつから、1にちの はじめの うりかいで けいけん＋2（ねだんは おなじ）']},
 farmer:{name:['農家','Farmer','のうか'],requirement:['別々の3日に自分で熟した畑や作物を収穫（委任は対象外）','Harvest mature garden plots or crops yourself on three separate days (not delegated work)','べつべつの3にちに じぶんで そだった はたけや さくもつを しゅうかく（いにんは のぞく）'],reward:['翌日以降、毎日の初収穫で穀物または主作物＋1','From the next day, the first personal harvest each day yields +1 grain or crop','よくじつから、1にちの はじめの しゅうかくで こくもつ または さくもつ＋1']},
 poultry:{name:['養鶏家','Poultry keeper','ようけいか'],requirement:['別々の3日に自分で鶏の卵を集める（委任は対象外）','Collect eggs from your own hens on three separate days (not delegated work)','べつべつの3にちに じぶんで にわとりの たまごを あつめる（いにんは のぞく）'],reward:['翌日以降、毎日の初卵集めで卵＋1','From the next day, the first personal egg collection each day yields +1 egg','よくじつから、1にちの はじめの たまごあつめで たまご＋1']},
 beekeeper:{name:['養蜂家','Beekeeper','ようほうか'],requirement:['別々の3日に自分で蜂蜜を収穫（委任は対象外）','Harvest honey yourself on three separate days (not delegated work)','べつべつの3にちに じぶんで はちみつを とる（いにんは のぞく）'],reward:['翌日以降、毎日の初蜂蜜収穫で蜂蜜＋1','From the next day, the first personal honey harvest each day yields +1 honey','よくじつから、1にちの はじめの はちみつとりで はちみつ＋1']},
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
// Once mastered, consume one bonus per new calendar day. Keeping the
// last used day in the existing record makes reloads and multiple plots safe.
export type DailyPracticeActivity='merchant'|'farmer'|'poultry'|'beekeeper';
export function isDailyPractice(id:PracticeActivity):id is DailyPracticeActivity{
 return id==='merchant'||id==='farmer'||id==='poultry'||id==='beekeeper';
}
export function dailyPracticeBonusReady(s:Adventure,id:DailyPracticeActivity,day=dayAt(s.time)){
 const record=s.lifePractice?.[id];
 return Boolean(record&&record.days===LIFE_PRACTICE_GOAL&&record.lastDay<day);
}
export function consumeDailyPracticeBonus(s:Adventure,id:DailyPracticeActivity,day:number){
 if(!dailyPracticeBonusReady(s,id,day))return false;
 s.lifePractice![id]!.lastDay=day;
 return true;
}
export function validLifePractice(value:unknown,time:number):boolean{
 return value===undefined || Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,record])=>
  Object.hasOwn(LIFE_PRACTICE,key)&&record&&typeof record==='object'&&Number.isSafeInteger(record.days)&&record.days>=1&&record.days<=LIFE_PRACTICE_GOAL&&Number.isSafeInteger(record.lastDay)&&record.lastDay>=record.days&&record.lastDay<=dayAt(time)));
}
