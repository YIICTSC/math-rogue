// Restoration is a local, repeatable three-visit project, not the naturally
// appearing rare patch. Daily ecology actions share a single slot.
import {BIOMES,GOODS,type Biome,type Good,type Text} from './content';
import {advance,awardExperience,note,spendGoods,type Adventure} from './state';
import {changeStanding} from './factions';
import {addressKey,dayAt,townAt,weatherIndexAt,type Address} from './world';
type Habitat={name:Text;method:Text;material:Good;output:Good;weather:number;weatherName:Text;season:number};
export const HABITATS={
 academy:{name:['野花の里','Wildflower reserve','のばなの さと'],method:['種をまき、踏み荒らされない道を作る','Sow seeds and mark a path around the flowers','たねを まき、はなを ふまない みちを つくる'],material:'seed',output:'seed',weather:1,weatherName:['小雨','Drizzle','こさめ'],season:0},
 grove:{name:['野苺の森','Berry woodland','のいちごの もり'],method:['若い実を残し、落ち枝を集めて覆う','Leave young berries and shelter them with fallen branches','わかい みを のこし、おちえだで まもる'],material:'timber',output:'berry',weather:2,weatherName:['通り雨','Showers','とおりあめ'],season:1},
 coast:{name:['葦辺の産卵場','Reed spawning ground','あしべの さんらんば'],method:['流木で浅瀬の保護柵を補修する','Repair the shallows’ protective driftwood fence','りゅうぼくで あさせの さくを なおす'],material:'timber',output:'fish',weather:1,weatherName:['曇り','Overcast','くもり'],season:1},
 alpine:{name:['雪解けの針葉林','Snowmelt spruce grove','ゆきどけの しんようじゅりん'],method:['雪に傷んだ幼木を糸で支える','Support snow-damaged young trees with moonthread','ゆきで いたんだ わかぎを いとで ささえる'],material:'thread',output:'timber',weather:0,weatherName:['快晴','Clear','かいせい'],season:0},
 ember:{name:['峡谷の薬草地','Canyon herb reserve','きょうこくの やくそうち'],method:['乾いた斜面に種をまき、雨水を受ける溝を作る','Sow the dry slope and shape channels for rainwater','かわいた ところに たねを まき、あまみずの みぞを つくる'],material:'seed',output:'herb',weather:1,weatherName:['夕立','Sudden rain','ゆうだち'],season:2},
 sky:{name:['風渡りの柳林','Windborne willow grove','かぜわたりの やなぎばやし'],method:['細い若木を糸で結び、強い風から守る','Tie the young willows to shelter them from strong winds','わかい やなぎを いとで まもる'],material:'thread',output:'timber',weather:0,weatherName:['青空','Blue skies','あおぞら'],season:2},
} satisfies Record<Biome,Habitat>;
export type HabitatChoice='habitat-start'|'habitat-tend'|'habitat-harvest'|'habitat-preserve';
export type HabitatRecord={place:Address;startedAt:number;tendedAt?:number;finishedAt?:number;outcome?:'harvest'|'preserve';cycles:number};
export const HABITAT_GOAL=4;
export const HABITAT_YIELD=2;
export const habitatChoices:readonly HabitatChoice[]=['habitat-start','habitat-tend','habitat-harvest','habitat-preserve'];
export const isHabitatChoice=(id:string):id is HabitatChoice=>habitatChoices.includes(id as HabitatChoice);
export const habitatRecord=(s:Adventure)=>s.fieldwork.habitats?.[townAt(s.location).biome];
export function habitatGrowth(place:Address,tendedAt:number,day:number){
 const spec=HABITATS[townAt(place).biome],first=dayAt(tendedAt)+1;
 let points=0,readyDay=first;
 for(let d=first;points<HABITAT_GOAL;d++){
  const weather=weatherIndexAt(place,(d-1)*24+9),season=Math.floor((d-1)/7)%4;
  points+=1+Number(weather===spec.weather)+Number(season===spec.season);
  readyDay=d;
 }
 let current=0,today=0;
 for(let d=first;d<=Math.min(day,readyDay);d++){
  const increment=1+Number(weatherIndexAt(place,(d-1)*24+9)===spec.weather)+Number(Math.floor((d-1)/7)%4===spec.season);
  if(d===day)today=Math.min(HABITAT_GOAL-current,increment);current+=increment;
 }
 return {points:Math.min(HABITAT_GOAL,current),today,readyDay};
}
export function habitatView(s:Adventure){
 const biome=townAt(s.location).biome,spec=HABITATS[biome],record=habitatRecord(s),day=dayAt(s.time);
 const local=!record||addressKey(record.place)===addressKey(s.location),growth=record?.tendedAt===undefined?null:habitatGrowth(record.place,record.tendedAt,day);
 const phase=!record?'new':record.finishedAt!==undefined?'complete':record.tendedAt===undefined?'observe':growth!.points>=HABITAT_GOAL?'ready':'growing';
 const active=!s.delve&&!s.regionExpedition&&s.fallenAt===null&&s.hp>0;
 return {biome,spec,record,day,local,growth,phase,
  start:active&&(!record||record.finishedAt!==undefined&&day>dayAt(record.finishedAt)),
  tend:active&&local&&phase==='observe'&&day>dayAt(record!.startedAt)&&s.goods[spec.material]>=1,
  finish:active&&local&&phase==='ready'};
}
export function applyHabitat(s:Adventure,choice:HabitatChoice){
 const v=habitatView(s);
 if(choice==='habitat-start'){
  if(!v.start)return false;
  (s.fieldwork.habitats??={})[v.biome]={place:{...s.location},startedAt:s.time,cycles:v.record?.cycles??0};
  advance(s,1);note(s,['保全計画を記録した。別の日に手入れしよう。','Recorded a habitat recovery plan. Return on another day to tend it.','ほぜんの けいかくを きろく。べつの ひに ていれしよう。'],'good');return true;
 }
 if(choice==='habitat-tend'){
  if(!v.tend||!spendGoods(s,{[v.spec.material]:1}))return false;
  v.record!.tendedAt=s.time;advance(s,1);
  note(s,['手入れを終えた。天候と季節の力で再生するのを待とう。','Habitat tended. Weather and the season now drive recovery.','ていれを おわった。てんきと きせつで しげんが もどるのを まとう。'],'good');return true;
 }
 if(!v.finish||choice!=='habitat-harvest'&&choice!=='habitat-preserve')return false;
 const r=v.record!;r.finishedAt=s.time;r.cycles++;r.outcome=choice==='habitat-harvest'?'harvest':'preserve';
 if(r.outcome==='harvest'){s.goods[v.spec.output]+=HABITAT_YIELD;note(s,['再生した'+GOODS[v.spec.output].name[0]+'を'+HABITAT_YIELD+'個だけ持ち帰った。','Collected only '+HABITAT_YIELD+' regenerated '+GOODS[v.spec.output].name[1]+'.','もどった しげんを すこしだけ もってかえった。'],'good');}
 else{changeStanding(s,v.biome,2);note(s,['再生した自然をそのまま残した。地域評判＋2。','Left the restored habitat intact. Regional standing +2.','しぜんを そのまま のこした。ちいきの ひょうばん＋2。'],'good');}
 advance(s,1);awardExperience(s,2);return true;
}
export function validHabitats(value:unknown,s:Adventure,validAddress:(a:Address)=>boolean){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const int=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
 return Object.entries(value as Record<string,HabitatRecord>).every(([id,r])=>{
  if(!Object.hasOwn(BIOMES,id)||!r||typeof r!=='object'||Array.isArray(r)||!Object.keys(r).every(k=>['place','startedAt','tendedAt','finishedAt','outcome','cycles'].includes(k))||
   !validAddress(r.place)||townAt(r.place).biome!==id||!Object.hasOwn(s.knownTowns,addressKey(r.place))||!int(r.startedAt,0,s.time-1)||!int(r.cycles,0,Math.floor((dayAt(s.time)-1)/3))||!s.fieldwork.ecology?.[id as Biome])return false;
  const eco=s.fieldwork.ecology[id as Biome]!;
  const consumed=r.finishedAt!==undefined?0:r.tendedAt!==undefined?2:1;
  if(eco.through<dayAt(r.startedAt)||eco.observed<r.cycles*3+consumed)return false;
  if(r.tendedAt===undefined)return r.finishedAt===undefined&&r.outcome===undefined;
  if(!int(r.tendedAt,r.startedAt+1,s.time-1)||dayAt(r.tendedAt)<=dayAt(r.startedAt)||eco.through<dayAt(r.tendedAt))return false;
  if(r.finishedAt===undefined)return r.outcome===undefined;
  return int(r.finishedAt,r.tendedAt+1,s.time-1)&&dayAt(r.finishedAt)>=habitatGrowth(r.place,r.tendedAt,dayAt(r.finishedAt)).readyDay&&eco.through>=dayAt(r.finishedAt)&&
   (r.outcome==='harvest'||r.outcome==='preserve')&&r.cycles>=1;
 });
}
