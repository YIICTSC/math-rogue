// Joint exhibition of two already-completed oral histories. No duplicate
// grants, deliveries, currency, reputation or passive resource production.
// Each stage is a local consultation, with the same staffed desk guard used
// by the existing oral histories.
import {BIOME_IDS,type Biome,type Text} from './content';
import {REGIONAL_STORIES,regionalStoryDeskAvailable,storyReader,type RegionalStory} from './regionalStories';
import {addressKey,dayAt,residentRoutine,townAt,type Address} from './world';
import {advance,note,type Adventure} from './state';
import type {CityVenue} from './cityVenueModel';

export const EXCHANGE_AGENDAS=['compare','apply'] as const;
export type ExchangeAgenda=typeof EXCHANGE_AGENDAS[number];
export const EXCHANGE_COPY:Record<ExchangeAgenda,{title:Text;description:Text}>={
 compare:{title:['暮らしの知恵を比べる','Compare everyday wisdom','くらしの ちえを くらべる'],description:['2地域の記録を並べ、似た工夫と違う理由を共同展示する。','Display both accounts side by side, with similarities and reasons for differences.','ふたつの きろくを ならべ、にた くふうと ちがう わけを かざる。']},
 apply:{title:['暮らしの知恵をつなぐ','Share wisdom in practice','くらしの ちえを つなぐ'],description:['相手の工夫を自分の町でどう使えるか、双方の学び手が現代の実践案を示す。','Both readers propose how to use their partner’s wisdom in their own town today.','あいての くふうを じぶんの まちで どう つかうか、ふたりが かんがえる。']}
};
type Reply={compare:Text;apply:Text};
export const EXCHANGE_LOCAL_REPLY:Record<Biome,Reply>={
 academy:{compare:['鐘楼の合図と相手の目印を比べ、伝え合う順序を図にしました。','We diagrammed the order of our bell signals beside the other town’s signs.','かねの あいずと あいての めじるしを くらべ、つたえる じゅんを ずに したよ。'],apply:['学び舎では相手の知恵を使い、次の人に引き継ぐ当番の練習を始めました。','Our study room now practices passing the duty to the next person, using the other town’s lesson.','まなびやで あいての ちえを つかい、つぎの ひとへ とうばんを わたす れんしゅうを はじめたよ。']},
 grove:{compare:['種籠の空き区画と相手の余りを残す工夫を見比べる展示です。','Our seed basket’s empty square is displayed beside the other town’s way of leaving a reserve.','たねかごの あきと あいての のこす くふうを くらべて かざったよ。'],apply:['乾燥所では初めての家にもわかるよう、共有籠の使い方を教える場を設けました。','The drying shed now has a shared-basket lesson that new households can join.','ごやで あたらしい いえも わかるよう、みんなの かごの つかいかたを おしえるよ。']},
 coast:{compare:['濡れた配給板と相手の備えを並べ、待つ人のための余白を調べました。','We compared the harbor ration board with the other town’s reserves for people still waiting.','はいきゅうばんと あいての そなえを くらべ、まつ ひとの ぶんを しらべたよ。'],apply:['港では相手の工夫を取り入れ、帰りの遅い人の分を考える配給の練習をします。','The harbor now practices provisioning for late arrivals using the other town’s idea.','みなとで あいての くふうを つかい、おそく かえる ひとの ぶんを かんがえるよ。']},
 alpine:{compare:['雪道の記録と相手の旅支度を比べ、寒さに備える順番を示しました。','We compared snow-road records with the other town’s travel preparations, showing the order of precautions.','ゆきみちの きろくと あいての たびじたくを くらべ、そなえる じゅんを しめしたよ。'],apply:['峠では相手の経験を学び、出発前に互いの備えを確かめる練習をします。','At the pass, we now practice checking one another’s preparations before departure.','とうげで あいての けいけんを まなび、しゅっぱつまえに そなえを たしかめるよ。']},
 ember:{compare:['炉の順番と相手の分け合いの記録を比べ、少ない物を無駄にしない理由を記しました。','We compared the furnace rota with the other town’s sharing record and explained how both avoid waste.','ろの じゅんばんと あいての わけあいを くらべ、むだに しない わけを かいたよ。'],apply:['工房では相手の知恵を参考に、道具の貸し借りを交代で練習する会を開きます。','Our workshop now rehearses taking turns with borrowed tools, inspired by the other town.','こうぼうで あいての ちえを もとに、どうぐを こうたいで かす れんしゅうを するよ。']},
 sky:{compare:['風を読む記録と相手の合図を並べ、遠くの仲間へ知らせる方法を比べました。','We set our wind observations beside the other town’s signals to compare ways of informing distant neighbors.','かぜの きろくと あいての あいずを ならべ、とおくの なかまへの しらせかたを くらべたよ。'],apply:['広場では相手の知恵を使い、安全な知らせを次の仲間に渡す練習を行います。','The plaza now practices passing a safe message to the next neighbor using the other town’s wisdom.','ひろばで あいての ちえを つかい、つぎの なかまへ あんぜんな しらせを わたすよ。']}
};
export type RegionalExchange={source:Address;destination:Address;agenda:ExchangeAgenda;proposedAt:number;reviewedAt?:number;publishedAt?:number;sourceSeenAt?:number;destinationSeenAt?:number};
type Desk={resident:string;venue:CityVenue;cell:number;revision:number};
export type RegionalExchangeAction=Desk&({type:'regional-exchange';operation:'propose';target:Address;agenda:ExchangeAgenda}|{type:'regional-exchange';operation:'review'|'publish'|'visit';pair:string});
const same=(a:Address,b:Address)=>addressKey(a)===addressKey(b);
const plainAddress=(p:unknown):p is Address=>!!p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===3&&Object.hasOwn(p,'world')&&Object.hasOwn(p,'x')&&Object.hasOwn(p,'y')&&typeof (p as Address).world==='string'&&Number.isSafeInteger((p as Address).x)&&Number.isSafeInteger((p as Address).y);
const position=(p:Address):Address=>({world:p.world,x:p.x,y:p.y});
const biome=(p:Address)=>townAt(p).biome;
export const exchangePair=(a:Address,b:Address)=>[biome(a),biome(b)].sort().join(':');
export const completedStory=(s:Adventure,p:Address):RegionalStory|undefined=>{
 const r=s.fieldwork.regionalStories?.[biome(p)];
 return r&&r.finishedAt!==undefined&&same(r.place,p)&&!!s.knownTowns[addressKey(p)]?r:undefined;
};
export function exchangeTargets(s:Adventure,place:Address=s.location){
 if(!completedStory(s,place))return [];
 return BIOME_IDS.flatMap(b=>{
  const r=s.fieldwork.regionalStories?.[b];
  return r&&b!==biome(place)&&completedStory(s,r.place)&&!s.fieldwork.regionalExchanges?.[exchangePair(place,r.place)]?[r.place]:[];
 });
}
export function exchangeOrigins(s:Adventure){return BIOME_IDS.flatMap(b=>{const p=s.fieldwork.regionalStories?.[b]?.place;return p&&exchangeTargets(s,p).length?[p]:[]})}
export function localExchanges(s:Adventure){return Object.entries(s.fieldwork.regionalExchanges??{}).filter(([,r])=>same(r.source,s.location)||same(r.destination,s.location));}
export function exchangeStage(s:Adventure,r:RegionalExchange){
 if(r.reviewedAt===undefined)return same(r.destination,s.location)&&dayAt(s.time)>dayAt(r.proposedAt)?'review':undefined;
 if(r.publishedAt===undefined)return same(r.source,s.location)&&dayAt(s.time)>dayAt(r.reviewedAt)?'publish':undefined;
 if(dayAt(s.time)<=dayAt(r.publishedAt))return;
 if(same(r.source,s.location)&&r.sourceSeenAt===undefined||same(r.destination,s.location)&&r.destinationSeenAt===undefined)return 'visit';
}
export function exchangeReady(s:Adventure,a:RegionalExchangeAction){
 if(a.revision!==s.revision||!regionalStoryDeskAvailable(s,a.resident,a.venue,a.cell))return false;
 if(a.operation==='propose')return plainAddress(a.target)&&EXCHANGE_AGENDAS.includes(a.agenda)&&exchangeTargets(s).some(p=>same(p,a.target));
 if(!['review','publish','visit'].includes(a.operation)||typeof a.pair!=='string'||!Object.hasOwn(s.fieldwork.regionalExchanges??{},a.pair))return false;
 const r=s.fieldwork.regionalExchanges?.[a.pair];
 return !!r&&exchangeStage(s,r)===a.operation;
}
export function exchangeCaption(s:Adventure,r:RegionalExchange,place:Address):Text{
 const own=biome(place),other=biome(same(place,r.source)?r.destination:r.source),ourStory=completedStory(s,place),theirStory=s.fieldwork.regionalStories?.[other],reply=EXCHANGE_LOCAL_REPLY[own][r.agenda];
 const local=REGIONAL_STORIES[own],remote=REGIONAL_STORIES[other];
 const branch=ourStory?.choice==='archive'?local.archiveEnding:local.practiceEnding;
 const paired=theirStory?.choice==='archive'?remote.archive:remote.practice;
 return [reply[0]+' '+branch[0]+' 相手の決定：'+paired[0],reply[1]+' '+branch[1]+' Their choice: '+paired[1],reply[2]+' '+(branch[2]??branch[0])+' あいての えらび：'+(paired[2]??paired[0])];
}
export function applyRegionalExchange(s:Adventure,a:RegionalExchangeAction){
 if(!exchangeReady(s,a))return false;
 if(a.operation==='propose'){
  const key=exchangePair(s.location,a.target);
  (s.fieldwork.regionalExchanges??={})[key]={source:position(s.location),destination:position(a.target),agenda:a.agenda,proposedAt:s.time};
  advance(s,1);note(s,['地域の共同展示を提案した。翌日以降、相手の町の学び手と相談しよう。','Proposed a joint regional exhibition. Consult the other town’s reader tomorrow or later.','きょうどうてんじを ていあん。つぎの ひから あいての まなびてに そうだん しよう。'],'good');return true;
 }
 const r=s.fieldwork.regionalExchanges![a.pair];
 if(a.operation==='review'){
  r.reviewedAt=s.time;advance(s,1);note(s,['相手の学び手が展示案に同意した。翌日以降、最初の町へ戻ろう。','The partner reader approved the exhibition. Return to the first town tomorrow or later.','あいての まなびてが てんじに さんせい。つぎの ひから もとの まちへ もどろう。'],'good');return true;
 }
 if(a.operation==='publish'){
  r.publishedAt=s.time;advance(s,1);note(s,['両方の町で共同展示を公開した。翌日以降に双方の学び手から感想を聞ける。','Both towns have opened the exhibition. Hear each reader’s response tomorrow or later.','ふたつの まちで てんじを こうかい。つぎの ひから ふたりの まなびてに はなしを きけるよ。'],'good');return true;
 }
 if(same(r.source,s.location))r.sourceSeenAt=s.time;else r.destinationSeenAt=s.time;
 advance(s,1);note(s,exchangeCaption(s,r,s.location),'good');return true;
}
export function validRegionalExchanges(s:Adventure,validAddress:(p:Address)=>boolean){
 const v=s.fieldwork.regionalExchanges;if(v===undefined)return true;
 if(!v||typeof v!=='object'||Array.isArray(v)||!Object.keys(v).length||Object.keys(v).length>15)return false;
 const at=(x:unknown,place:Address):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<s.time&&residentRoutine(storyReader(place),x).working;
 return Object.entries(v).every(([key,r])=>{
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['source','destination','agenda','proposedAt','reviewedAt','publishedAt','sourceSeenAt','destinationSeenAt'].includes(k))||!plainAddress(r.source)||!plainAddress(r.destination)||!validAddress(r.source)||!validAddress(r.destination)||biome(r.source)===biome(r.destination)||key!==exchangePair(r.source,r.destination)||!EXCHANGE_AGENDAS.includes(r.agenda))return false;
  const source=completedStory(s,r.source),destination=completedStory(s,r.destination);
  if(!source||!destination||!at(r.proposedAt,r.source)||r.proposedAt<=Math.max(source.finishedAt!,destination.finishedAt!))return false;
  if(r.reviewedAt===undefined)return r.publishedAt===undefined&&r.sourceSeenAt===undefined&&r.destinationSeenAt===undefined;
  if(!at(r.reviewedAt,r.destination)||dayAt(r.reviewedAt)<=dayAt(r.proposedAt))return false;
  if(r.publishedAt===undefined)return r.sourceSeenAt===undefined&&r.destinationSeenAt===undefined;
  if(!at(r.publishedAt,r.source)||dayAt(r.publishedAt)<=dayAt(r.reviewedAt))return false;
  if(r.sourceSeenAt!==undefined&&r.sourceSeenAt===r.destinationSeenAt)return false;
  return (r.sourceSeenAt===undefined||at(r.sourceSeenAt,r.source)&&dayAt(r.sourceSeenAt)>dayAt(r.publishedAt))&&
    (r.destinationSeenAt===undefined||at(r.destinationSeenAt,r.destination)&&dayAt(r.destinationSeenAt)>dayAt(r.publishedAt));
 });
}
