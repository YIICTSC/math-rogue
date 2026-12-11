import type {IslandState} from './engine';
import {DESIGN_SIZE} from './islandDesignCanvasData';
type Words=readonly[string,string,string];
const card=(title:Words,idea:Words)=>({title,idea});
export const CARE_AREAS={
 nature:card(['自然との出会い','Explore nature','しぜんとの であい'],['材料や生き物を見つける。','Find a material or a wild creature.','ざいりょうや いきものを みつける。']),
 neighbor:card(['住民との交流','Meet the neighbors','じゅうみんと はなす'],['会話や贈り物で、住民と仲よくなる。','Get to know a resident through conversation or a gift.','おはなしや プレゼントで なかよく なる。']),
 services:card(['島の施設','Use an island service','しまの しせつ'],['図書館で本を借りる、銀行を使う、または給食を配膳する。','Borrow a book, use the bank, or serve lunch.','ほんを かりる、ぎんこうを つかう、きゅうしょくを はいぜんする。']),
 routes:card(['道をつなぐ','Connect places','みちを つなぐ'],['自分で橋か坂を作る。','Build a bridge or a ramp.','じぶんで はしか さかを つくる。']),
 landscape:card(['島の景色','Shape the landscape','しまの けしき'],['道と屋外設備を組み合わせる、または池や高台を作る。','Pair paths with fixtures, or build a pond or highland.','みちと そとの どうぐを おくか、いけや たかだいを つくる。']),
 cleanup:card(['公園の片付け','Tidy the park','こうえんの かたづけ'],['波音ポケット公園で1日分のお片付けを終える。','Finish one cleanup at Wavefront Pocket Park.','なみおと こうえんの おかたづけを 1にちぶん おえる。']),
 museum:card(['展示と発見','Visit the museum','てんじと はっけん'],['標本を寄贈するか、展示の観察カードを作る。','Donate a specimen or save an exhibit observation.','ひょうほんを おくるか、かんさつカードを つくる。']),
 garden:card(['育てる楽しみ','Grow things','そだてる たのしみ'],['畑に水をやるか、温室で作物を育てる。','Water a crop or tend a plant in the greenhouse.','はたけに みずを やるか、おんしつで そだてる。']),
 travel:card(['島の旅','Take a trip','しまの たび'],['船で離島を訪ねるか、島の宿に泊まる。','Visit an islet or stay at the island lodge.','ふねで こじまへ いくか、しまの やどに とまる。']),
 learning:card(['学びの時間','Learn about the island','まなびの じかん'],['学校でカードを記録するか、天文台で月を観察する。','Save a school discovery card or a moon observation.','がっこうの カードか、つきの かんさつを きろくする。']),
 style:card(['島らしさ','Make it your own','しまらしさ'],['住まいに好きな家具を2つ置く。','Place two pieces of furniture in your home.','すまいに すきな かぐを ふたつ おく。']),
} as const;
export type CareArea=keyof typeof CARE_AREAS;
export const CARE_IDS=Object.keys(CARE_AREAS) as CareArea[];
export const CARE_FLAGS={
 leaf:{need:3,names:['芽吹きの旗','Sprout flag','めぶきの はた']},
 wave:{need:6,names:['潮風の旗','Sea-breeze flag','しおかぜの はた']},
 star:{need:9,names:['星あかりの旗','Starlight flag','ほしあかりの はた']},
} as const;
export type CareFlag=keyof typeof CARE_FLAGS;
export const CARE_FLAG_IDS=Object.keys(CARE_FLAGS) as CareFlag[];
export const isCareFlag=(x:unknown):x is CareFlag=>typeof x==='string'&&Object.hasOwn(CARE_FLAGS,x);
const isArea=(x:unknown):x is CareArea=>typeof x==='string'&&Object.hasOwn(CARE_AREAS,x);
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export type IslandCare=Readonly<{version:1;seen:readonly CareArea[];display?:CareFlag}>;
export function parseIslandCare(x:unknown):IslandCare|undefined{
 if(!object(x)||x.version!==1||Object.keys(x).some(k=>!['version','seen','display'].includes(k))||
 !Array.isArray(x.seen)||x.seen.length<1||x.seen.length>CARE_IDS.length||!x.seen.every(isArea)||new Set(x.seen).size!==x.seen.length)return;
 const seen=Object.freeze(CARE_IDS.filter(id=>(x.seen as CareArea[]).includes(id)));
 const display=x.display;
 if(display!==undefined&&(!isCareFlag(display)||CARE_FLAGS[display].need>seen.length))return;
 return Object.freeze({version:1,seen,...(isCareFlag(display)?{display}:{})});
}
export const sameIslandCare=(a:IslandCare|undefined,b:IslandCare|undefined)=>a?.seen.join()===b?.seen.join()&&a?.display===b?.display;

export function careEvidence(s:IslandState):Readonly<Record<CareArea,boolean>>{
 return {
  nature:[s.gathered,s.fishLog,s.insectLog,s.seaLog].some(e=>Object.values(e).some(n=>n>0)),
  neighbor:Object.values(s.friendships).some(p=>p.points>=3),
  services:Boolean(s.library||s.bank||s.lunchReceipt),
  routes:s.customBridges.length>0||Boolean(s.highlandRamp),
  landscape:Boolean(s.customPonds?.length||s.raisedTerrain?.length||s.outdoorFixtures?.length&&Object.keys(s.customPaths).length),
  cleanup:(s.parkLedger?.finishedDays??0)>0,
  museum:[s.fishDonations,s.insectDonations,s.seaDonations,s.fossilDonations].some(e=>Object.values(e).some(v=>v===true))||
    Boolean(s.dinoLedger?.observed.length||s.museumArt?.studied.length||s.hometown?.observed.length),
  garden:Object.values(s.farmWatered).some(n=>n>0)||Boolean(s.greenhouse&&Object.keys(s.greenhouse.plants).length),
  travel:Boolean(s.bambooExpedition.lastDay||s.lodgeStay),
  learning:Boolean(s.campusLedger?.stamps.length||s.skyLedger?.recorded.length||s.windHall?.programs.length),
  style:s.homeFurnishings.length>=2,
 };
}
export type CareAction={kind:'record'}|{kind:'display';flag:CareFlag|'none'};
export type CareCode='recorded'|'displayed'|'hidden'|'unchanged'|'locked'|'stale'|'unavailable'|'save-failed';
export function applyIslandCare(s:IslandState,a:CareAction):{code:CareCode;next?:IslandState}{
 if(s.bambooExpedition.active||s.islandCare&&!parseIslandCare(s.islandCare))return {code:'unavailable'};
 const old=s.islandCare,prior=old?.seen??[];
 if(a.kind==='record'){
  const now=careEvidence(s),seen=CARE_IDS.filter(id=>prior.includes(id)||now[id]);
  if(seen.length===prior.length)return {code:'unchanged'};
  return {code:'recorded',next:{...s,islandCare:{version:1,seen,...(old?.display?{display:old.display}:{})}}};
 }
 if(a.kind!=='display'||!old)return {code:'locked'};
 if(a.flag==='none'){
  if(!old.display)return {code:'unchanged'};
  return {code:'hidden',next:{...s,islandCare:{version:1,seen:prior}}};
 }
 if(!isCareFlag(a.flag)||prior.length<CARE_FLAGS[a.flag].need)return {code:'locked'};
 if(a.flag===old.display)return {code:'unchanged'};
 return {code:'displayed',next:{...s,islandCare:{version:1,seen:prior,display:a.flag}}};
}

/** Original 32×32 pixel art. Reuses the hall's existing flag mount. */
export function commemorativeFlag(flag:CareFlag):string{
 const background=flag==='star'?'0':flag==='wave'?'5':'7';
 return Array.from({length:DESIGN_SIZE*DESIGN_SIZE},(_,index)=>{
  const x=index%DESIGN_SIZE,y=Math.floor(index/DESIGN_SIZE);
  if(x<=2||x>=29||y<=2||y>=29)return flag==='star'?'6':flag==='wave'?'0':'4';
  if(flag==='leaf'){
   const ax=x-16,ay=y-16,u=(ax-ay)*.71,v=(ax+ay)*.71;
   if((u/10)**2+(v/5.1)**2<=1)return Math.abs(v)<.85?'3':'4';
   if(x>=7&&x<=16&&Math.abs(y-(28-x*.68))<.8)return '4';
  }else if(flag==='wave'){
   const foam=16+Math.sin(x*.27)*3;
   if(Math.abs(y-foam)<1.35)return '7';
   if(y>foam+1.1)return y>25?'5':'4';
   if((x-22)**2+(y-8)**2<8)return '3';
  }else{
   const rx=Math.abs(x-16),ry=Math.abs(y-16);
   if(rx+ry<7||(rx<=1&&ry<=11)||(ry<=1&&rx<=11))return rx+ry<4?'7':'3';
   if([[7,8],[24,9],[8,24],[23,24]].some(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<2))return '7';
  }
  return background;
 }).join('');
}
export const COMMEMORATIVE_FLAGS:Readonly<Record<CareFlag,string>>=Object.freeze({leaf:commemorativeFlag('leaf'),wave:commemorativeFlag('wave'),star:commemorativeFlag('star')});
export function displayIslandFlag(userFlag:string|undefined,commemorative:CareFlag|undefined){
 return userFlag??(commemorative?COMMEMORATIVE_FLAGS[commemorative]:undefined);
}
