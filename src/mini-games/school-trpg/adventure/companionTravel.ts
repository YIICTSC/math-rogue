// A continuing human companion relationship: a road journey, a shared
// landmark memory and a return to their hometown. Separate from resident
// requests, bond stories, fieldwork and ordinary guild expeditions.
import type {ResidentRole,Text} from './content';
import {landmarkCell} from './landmarks';
import {changeStanding} from './factions';
import {advance,awardExperience,note,spendGoods,type Adventure,type Action,type Friend} from './state';
import {addressKey,atOffset,sameAddress,residentsAt,townAt,type Address} from './world';
export const TRAVEL_MEMORY_HP=2;
export type CompanionTrip={id:string;origin:Address;direction:number;beganAt:number;arrivedAt?:number;viewedAt?:number;returnedAt?:number};
export type CompanionMemory=CompanionTrip&{arrivedAt:number;viewedAt:number;returnedAt:number;completedAt:number};
export type CompanionTravelAction={type:'companion-travel';operation:'begin'|'visit'|'finish'|'cancel';id:string;origin:string;direction:number;beganAt:number;revision:number;cell?:number;event?:boolean};
export const TRAVEL_TALK:Record<ResidentRole,{wish:Text;scene:Text;ending:Text}>={
 host:{wish:['いつか、迎える側ではなく旅人として景色を見たいんだ。','Someday I want to see these places as a traveler, not a host.','いつか むかえる がわじゃなく、たびびととして けしきを みたいんだ。'],scene:['いつも旅人に聞いていた景色だ。帰ったら窓辺の席で、今度は私が話してあげよう。','I have heard travelers describe this view. Back at the window seat, it will be my turn to tell the tale.','いつも たびびとに きいていた けしきだ。かえったら まどべで、こんどは わたしが はなすよ。'],ending:['どんな遠くの道も、帰ってこられる席があれば安心だね。','Even faraway roads feel safer when there is a place to return to.','とおくの みちも、かえれる ばしょが あれば あんしんだね。']},
 broker:{wish:['荷物の値段ではなく、その土地の記憶を持ち帰ってみたい。','I want to carry home a memory of the land, not the price of its goods.','にもつの ねだんではなく、その とちの きおくを もちかえりたい。'],scene:['ここで出会った景色には値札を付けられないね。次に来る旅人には道の話をしよう。','You cannot put a price on this view. I will tell the next traveler about the road instead.','ここには ねふだを つけられないね。つぎの たびびとに みちの はなしを しよう。'],ending:['帳面の最後の一行は、今日の旅のために取っておくよ。','I will save the final line in my ledger for today’s journey.','ちょうめんの さいごの いちぎょうは、きょうの たびの ために。']},
 smith:{wish:['遠い町の道具や建物を見て、自分の工房の仕事を考え直したい。','I want to see another town’s tools and buildings, and rethink my craft.','とおい まちの どうぐや たてものを みて、こうぼうの しごとを かんがえたい。'],scene:['風や雨を受けても残る造りには、職人の工夫がある。きみと見られてよかった。','There is skill in a structure that endures wind and rain. I am glad we saw it together.','かぜや あめにも のこる つくりには、しょくにんの くふうが ある。いっしょに みて よかった。'],ending:['次の作品には、この旅で見た工夫を少し入れてみるよ。','My next work will carry a little of what we saw.','つぎの さくひんに、この たびで みた くふうを いれるよ。']},
 keeper:{wish:['ほかの地域の道を見て、守るべきものについて話してみたい。','I want to see other roads and talk about what deserves protecting.','ほかの ちいきの みちを みて、まもる ものの はなしが したい。'],scene:['景色を守ることは、ここに生きる人の明日を守ることでもある。きみと覚えていよう。','Protecting this landscape also protects the people who live here. Let us remember that.','けしきを まもるのは、ここで いきる ひとの あしたを まもること。いっしょに おぼえていよう。'],ending:['旅で感じたことを、この町の見回りにも役立てたい。','What we learned on the road will guide my patrols at home.','たびで かんじたことを、この まちの みまわりに いかしたい。']},
 reader:{wish:['本に書かれた名所を、自分の目で確かめたい。','I would like to see a place from the books with my own eyes.','ほんに かかれた めいしょを、じぶんの めで たしかめたい。'],scene:['文字ではわからなかった音や光があるね。この景色を新しい一ページにしたい。','The sounds and light never fit on the printed page. Let us add a page of our own.','もじでは わからない おとや ひかりが あるね。じぶんたちの ページを つくりたい。'],ending:['帰ったら、この記憶を見聞録に書き足しておこう。','At home I will add this memory to the travel chronicle.','かえったら、この きおくを けんぶんろくに かこう。']},
 grower:{wish:['うちの庭と違う土地で、植物がどう暮らしているか見たい。','I want to see how plants live in a place unlike my garden.','うちの にわと ちがう とちで、しょくぶつが どう そだつか みたい。'],scene:['土も風も違うのに、ここでも命が育っている。次の季節は少し違った庭にしてみよう。','Even with different soil and winds, life grows here. Next season my garden will be a little different.','つちも かぜも ちがうけど、ここでも いのちが そだつ。つぎの きせつは すこし ちがう にわに。'],ending:['きみと歩いた道のことを、新しい芽が出るたび思い出すよ。','Every new sprout will remind me of the road we walked together.','あたらしい めが でるたび、いっしょに あるいた みちを おもいだすよ。']},
};
export function companionDestinations(origin:Address){
 const all=[0,1,2,3].map(direction=>({direction,address:atOffset(origin,direction)})).filter(({address})=>Number.isSafeInteger(address.x)&&Number.isSafeInteger(address.y));
 const different=all.filter(({address})=>townAt(address).biome!==townAt(origin).biome);
 return different.length?different:all;
}
export const companionTarget=(r:CompanionTrip)=>atOffset(r.origin,r.direction);
const available=(s:Adventure)=>s.hp>0&&s.fallenAt===null&&!s.delve&&!s.regionExpedition&&!s.surfaceTrip&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!s.riverTrail&&!s.journey.expedition;
export function companionStartReady(s:Adventure,id:string){
 const f=s.friends[id],person=residentsAt(s.location).find(r=>r.id===id);
 return available(s)&&!s.landmarkTrail&&!s.companionTrip&&!!person&&!!f&&!f.travelMemory&&f.creature===undefined&&f.trust>=4&&(f.memories??0)>=1&&s.followers.includes(id)&&s.goods.ration>=1;
}
export function companionTravelStage(s:Adventure){
 const r=s.companionTrip;
 return !r?undefined:r.returnedAt!==undefined?'report':r.viewedAt!==undefined?'return':r.arrivedAt!==undefined?'landmark':'outbound';
}
export function companionTravelGoal(s:Adventure){
 const r=s.companionTrip;
 return r?(r.viewedAt!==undefined?r.origin:companionTarget(r)):undefined;
}
export function companionTrailResume(s:Adventure){const r=s.companionTrip;return !!r&&r.viewedAt!==undefined&&sameAddress(s.location,companionTarget(r));}
export function companionTravelAtSite(s:Adventure){
 const r=s.companionTrip;
 return !!r&&r.arrivedAt!==undefined&&r.viewedAt===undefined&&sameAddress(s.location,companionTarget(r))&&s.followers.includes(r.id)&&available(s);
}
export function companionTravelAction(s:Adventure,operation:CompanionTravelAction['operation'],id?:string,direction?:number,cell?:number,event?:boolean):CompanionTravelAction|undefined{
 let r=s.companionTrip;
 if(operation==='begin'){
  if(!id||direction===undefined||!companionStartReady(s,id)||!companionDestinations(s.location).some(d=>d.direction===direction))return undefined;
  r={id,origin:s.location,direction,beganAt:s.time};
 }
 if(!r)return undefined;
 const a:CompanionTravelAction={type:'companion-travel',operation,id:r.id,origin:addressKey(r.origin),direction:r.direction,beganAt:r.beganAt,revision:s.revision};
 return operation==='visit'?{...a,cell,event}:a;
}
export function applyCompanionTravel(s:Adventure,a:CompanionTravelAction){
 if(!['begin','visit','finish','cancel'].includes(a.operation)||!available(s))return false;
 const e=companionTravelAction(s,a.operation,a.id,a.direction,a.cell,a.event);
 if(!e||(['id','origin','direction','beganAt','revision','cell','event'] as const).some(k=>a[k]!==e[k]))return false;
 const f=s.friends[a.id];
 if(a.operation==='begin'){
  if(!spendGoods(s,{ration:1}))return false;
  s.companionTrip={id:a.id,origin:{...s.location},direction:a.direction,beganAt:s.time};
  advance(s,1);note(s,TRAVEL_TALK[f.resident.role].wish,'story');return true;
 }
 const r=s.companionTrip!;
 if(a.operation==='cancel'){
  if(companionTrailResume(s)&&!s.fieldwork.landmarks?.[townAt(s.location).biome])delete s.landmarkTrail;
  delete s.companionTrip;note(s,['旅の約束を取り消した。','Cancelled the companionship journey.','たびの やくそくを とりけした。'],'risk');return true;
 }
 if(!f||!s.followers.includes(r.id)||f.travelMemory)return false;
 if(a.operation==='visit'){
  if(!companionTravelAtSite(s)||a.cell!==landmarkCell(s)||typeof a.event!=='boolean')return false;
  r.viewedAt=s.time;
  s.landmarkTrail={location:{...s.location},cell:a.cell,event:a.event};
  advance(s,1);note(s,TRAVEL_TALK[f.resident.role].scene,'story');return true;
 }
 if(s.landmarkTrail||r.returnedAt===undefined||r.arrivedAt===undefined||r.viewedAt===undefined||!sameAddress(s.location,r.origin))return false;
 f.travelMemory={...r,arrivedAt:r.arrivedAt,viewedAt:r.viewedAt,returnedAt:r.returnedAt,completedAt:s.time};
 f.trust=Math.min(8,f.trust+1);delete s.companionTrip;
 changeStanding(s,townAt(r.origin).biome,1);awardExperience(s,5);advance(s,1);
 note(s,TRAVEL_TALK[f.resident.role].ending,'story');
 note(s,['二人の旅の思い出を記録した。仲間の最大HP +2・地域の評判 +1。','Recorded a shared travel memory. Companion max HP +2; local standing +1.','ふたりの たびを きろくした。なかまの さいだいHP +2・ひょうばん +1。'],'good');
 return true;
}
// Only successful actual road transitions advance the travel promise, never
// gate/return-home teleports, a rescue, or simply possessing a known town.
export function observeCompanionTravel(before:Adventure,after:Adventure,a:Action){
 const r=after.companionTrip;if(!r)return;
 if(!after.followers.includes(r.id)){if(companionTrailResume(after)&&!after.fieldwork.landmarks?.[townAt(after.location).biome])delete after.landmarkTrail;delete after.companionTrip;note(after,['別行動のため旅の約束を取り消した。','Cancelled the travel promise when the companion left.','べつこうどうで たびの やくそくが とりけされた。'],'risk');return;}
 if(a.type!=='travel'||after.defeats!==before.defeats||!sameAddress(after.location,atOffset(before.location,a.direction)))return;
 if(r.arrivedAt===undefined&&sameAddress(after.location,companionTarget(r)))r.arrivedAt=after.time;
 else if(r.viewedAt!==undefined&&r.returnedAt===undefined&&sameAddress(after.location,r.origin))r.returnedAt=after.time;
}
export function validCompanionRecord(value:unknown,id:string,f:Friend,known:Adventure['knownTowns'],time:number,complete:boolean){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const r=value as CompanionMemory,integer=(n:unknown,min=0,max=time):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(Object.keys(r).some(k=>!['id','origin','direction','beganAt','arrivedAt','viewedAt','returnedAt',...(complete?['completedAt']:[])].includes(k))||
 r.id!==id||f.creature!==undefined||!integer(f.trust,complete?5:4,8)||!integer(f.memories,1,2)||!r.origin||!integer(r.origin.x,Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER)||!integer(r.origin.y,Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER)||typeof r.origin.world!=='string'||!Object.hasOwn(known,addressKey(r.origin))||!sameAddress(known[addressKey(r.origin)],r.origin)||
 !integer(r.direction,0,3)||!companionDestinations(r.origin).some(o=>o.direction===r.direction)||!integer(r.beganAt,0,time-1))return false;
 const origin=known[addressKey(r.origin)],person=residentsAt(origin).find(p=>p.id===id);
 if(!person||f.resident?.id!==id||f.resident.role!==person.role||f.resident.name?.[0]!==person.name[0])return false;
 if(r.arrivedAt!==undefined&&(!integer(r.arrivedAt,r.beganAt+2,time)||!Object.hasOwn(known,addressKey(companionTarget(r)))))return false;
 if(r.viewedAt!==undefined&&(r.arrivedAt===undefined||!integer(r.viewedAt,r.arrivedAt,time-1)))return false;
 if(r.returnedAt!==undefined&&(r.viewedAt===undefined||!integer(r.returnedAt,r.viewedAt+2,time)))return false;
 return !complete||r.arrivedAt!==undefined&&r.viewedAt!==undefined&&r.returnedAt!==undefined&&integer(r.completedAt,r.returnedAt,time-1);
}
export function validCompanionTravel(s:Adventure){
 if(s.companionTrip===undefined)return true;
 const r=s.companionTrip,f=r&&Object.hasOwn(s.friends,r.id)?s.friends[r.id]:undefined;
 return !!f&&!f.travelMemory&&s.followers.includes(r.id)&&validCompanionRecord(r,r.id,f,s.knownTowns,s.time,false);
}
