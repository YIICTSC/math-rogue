// Sealed workshop samples travel separately from ordinary inventory. The lesson
// is completed only by reaching the other region and paying the trial materials.
import {BIOMES,GOODS,RECIPES,type Biome,type Goods,type Recipe,type Text} from './content';
import {advance,affordable,awardExperience,note,spendGoods,type Adventure} from './state';
import {addressKey,residentRoutine,residentsAt,townAt,type Address} from './world';

type Lesson={source:Biome;destination:Biome;name:Text;cost:Partial<Goods>};
export const EXCHANGE_LESSONS={
 tonic:{source:'academy',destination:'grove',name:['蜂蜜の調合薬','Honey-brewed tonic','はちみつの ちょうごうやく'],cost:{herb:1,honey:1}},
 ration:{source:'coast',destination:'alpine',name:['卵の温かな弁当','Warm egg meal','たまごの あたたかな べんとう'],cost:{grain:1,egg:1}},
 lantern:{source:'grove',destination:'coast',name:['木脂の灯油','Wood-resin lamp oil','きの あぶらの とうゆ'],cost:{herb:1,timber:2}},
 seed:{source:'alpine',destination:'academy',name:['木苺から種を採る','Save berry seeds','きいちごから たねを とる'],cost:{berry:1}},
} satisfies Record<Recipe,Lesson>;
export type ExchangeReceipt={source:Address;sampleAt:number;destination?:Address;learnedAt?:number};
export type ArtisanExchange=Partial<Record<Recipe,ExchangeReceipt>>;
export type ArtisanExchangeAction={type:'artisan-exchange';operation:'sample'|'learn'|'cancel'|'craft';id:Recipe;revision:number};
export const EXCHANGE_IDS=Object.keys(EXCHANGE_LESSONS) as Recipe[];
const smithAt=(a:Address)=>residentsAt(a).find(p=>p.role==='smith')!;
const working=(s:Adventure)=>{const smith=smithAt(s.location);return !s.followers.includes(smith.id)&&residentRoutine(smith,s.time).working;};
export const learnedExchange=(s:Adventure,id:Recipe)=>s.journey.artisanExchange?.[id]?.learnedAt!==undefined;
export const activeExchange=(s:Adventure)=>EXCHANGE_IDS.find(id=>s.journey.artisanExchange?.[id]&& !learnedExchange(s,id));
export function exchangePartner(s:Adventure,id:Recipe){
 const l=EXCHANGE_LESSONS[id],receipt=s.journey.artisanExchange?.[id];
 if(!receipt||receipt.learnedAt!==undefined||receipt.source.world!==s.location.world)return null;
 for(let radius=0;radius<=8;radius++)for(let x=-radius;x<=radius;x++){
  const y=radius-Math.abs(x);
  for(const offset of y===0?[0]:[-y,y]){
   const place={...s.location,x:s.location.x+x,y:s.location.y+offset};
   if(Number.isSafeInteger(place.x)&&Number.isSafeInteger(place.y)&&townAt(place).biome===l.destination)return place;
  }
 }
 return null;
}
export function exchangeView(s:Adventure,id:Recipe){
 const lesson=EXCHANGE_LESSONS[id],receipt=s.journey.artisanExchange?.[id],active=activeExchange(s),biome=townAt(s.location).biome;
 const ordinary=!s.delve&&!s.regionExpedition&&!s.surfaceTrip&&!s.ecologyTrail&&!s.landmarkTrail&&!s.travelerTrail&&!s.shelterTrail&&s.fallenAt===null;
 const source=biome===lesson.source,destination=biome===lesson.destination&&receipt?.source.world===s.location.world;
 const available=working(s),learned=learnedExchange(s,id);
 return {lesson,receipt,active,source,destination,available,learned,partner:exchangePartner(s,id),
  sample:ordinary&&!active&&!receipt&&source&&available&&affordable(s,RECIPES[id].cost),
  learn:ordinary&&active===id&&destination&&available&&affordable(s,lesson.cost),
  craft:ordinary&&learned&&affordable(s,lesson.cost),cancel:ordinary&&active===id};
}
export function applyArtisanExchange(s:Adventure,a:ArtisanExchangeAction){
 if(a.revision!==s.revision||!Object.hasOwn(EXCHANGE_LESSONS,a.id))return false;
 const v=exchangeView(s,a.id),id=a.id;
 if(a.operation==='sample'){
  if(!v.sample||!spendGoods(s,RECIPES[id].cost))return false;
  (s.journey.artisanExchange??={})[id]={source:{...s.location},sampleAt:s.time};
  s.counters.crafted++;advance(s,1);
  note(s,['工房で見本を製作して封をした。'+BIOMES[v.lesson.destination].name[0]+'の鍛冶師を訪ねよう。','Sealed a workshop sample. Visit a smith in '+BIOMES[v.lesson.destination].name[1]+'.','こうぼうで みほんを つくった。べつの ちいきの かじしを たずねよう。'],'good');return true;
 }
 if(a.operation==='learn'){
  if(!v.learn||!spendGoods(s,v.lesson.cost))return false;
  v.receipt!.destination={...s.location};v.receipt!.learnedAt=s.time;
  s.goods[id]++;s.counters.crafted++;advance(s,1);awardExperience(s,5);
  note(s,['現地材料で試作に成功！新しい製法を持ち帰れる。','Trial successful! The alternate recipe is yours to keep.','げんちの ざいりょうで しさく せいこう！あたらしい つくりかたを おぼえた。'],'good');return true;
 }
 if(a.operation==='cancel'){
  if(!v.cancel)return false;
  delete s.journey.artisanExchange![id];if(!Object.keys(s.journey.artisanExchange!).length)delete s.journey.artisanExchange;
  note(s,['見本品を処分し、技術交流を取り消した。','Discarded the sealed sample and canceled the exchange.','みほんを すてて、こうりゅうを とりやめた。']);return true;
 }
 if(a.operation==='craft'){
  if(!v.craft||!spendGoods(s,v.lesson.cost))return false;
  s.goods[id]++;s.counters.crafted++;advance(s,1);awardExperience(s,5);
  note(s,[GOODS[id].name[0]+'を別製法で作った。','Made '+GOODS[id].name[1]+' using the alternate recipe.','べつの つくりかたで せいさくした。'],'good');return true;
 }
 return false;
}
export function validArtisanExchange(value:unknown,time:number,validAddress:(a:Address)=>boolean){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 let pending=0;const sampleHours=new Set<number>(),lessonHours=new Set<number>();
 const int=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
 for(const [id,r] of Object.entries(value as ArtisanExchange)){
  if(!Object.hasOwn(EXCHANGE_LESSONS,id)||!r||typeof r!=='object'||Array.isArray(r)||!Object.keys(r).every(k=>['source','sampleAt','destination','learnedAt'].includes(k)))return false;
  const l=EXCHANGE_LESSONS[id as Recipe];
  if(!validAddress(r.source)||townAt(r.source).biome!==l.source||!int(r.sampleAt,0,time-1)||!residentRoutine(smithAt(r.source),r.sampleAt).working||sampleHours.has(r.sampleAt)||lessonHours.has(r.sampleAt))return false;
  sampleHours.add(r.sampleAt);
  if(r.learnedAt===undefined){if(r.destination!==undefined||++pending>1)return false;continue;}
  if(!r.destination||!validAddress(r.destination)||r.destination.world!==r.source.world||addressKey(r.destination)===addressKey(r.source)||townAt(r.destination).biome!==l.destination||
   !int(r.learnedAt,r.sampleAt+2,time-1)||!residentRoutine(smithAt(r.destination),r.learnedAt).working||sampleHours.has(r.learnedAt)||lessonHours.has(r.learnedAt))return false;
  lessonHours.add(r.learnedAt);
 }
 const records=Object.values(value as ArtisanExchange).sort((a,b)=>a!.sampleAt-b!.sampleAt);
 return records.every((r,i)=>i===records.length-1||r!.learnedAt!==undefined&&r!.learnedAt<records[i+1]!.sampleAt);
}
