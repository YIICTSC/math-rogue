// Three stable independent visiting traders per town. No guest is a copy of a
// local staff member or a follower; they use a temporary shared role portrait.
import {BIOMES,BIOME_IDS,RESIDENT_ROLE_IDS,GOODS,type Biome,type Good,type Text,type ResidentRole} from './content';
import {addressKey,dayAt,hourAt,hash,residentsAt,residentRoutine,townAt,type Address,type Resident} from './world';
import {advance,note,type Adventure} from './state';
import {residentIdentity} from './residentIdentity';
const names:readonly Text[]=[['アステル','Aster','あすてる'],['リュネ','Lune','りゅね'],['カイラ','Kaira','かいら'],['ソラト','Sorato','そらと'],['エルナ','Elna','えるな'],['ニーヴ','Nieve','にーゔ'],['ミスト','Mist','みすと'],['オルカ','Orca','おるか'],['タリア','Talia','たりあ'],['ネリ','Neri','ねり'],['ヴェル','Vel','ゔぇる'],['レナト','Renato','れなと']];
const occupations:readonly {role:ResidentRole;job:Text}[]=[
 {role:'smith',job:['巡回修繕師','Traveling repairer','たびの しゅうぜんし']},{role:'grower',job:['種苗商','Seed merchant','たねや']},{role:'reader',job:['地図商','Map merchant','ちずや']},{role:'broker',job:['港の仲買人','Harbor trader','みなとの なかがいにん']},{role:'host',job:['香辛料商','Spice merchant','こうしんりょうや']},{role:'keeper',job:['街道の行商人','Road peddler','かいどうの ぎょうしょうにん']}
];
const goods:Record<Biome,Good>={academy:'grain',grove:'herb',coast:'fish',alpine:'ore',ember:'thread',sky:'berry'};
export type GuestContact={first:number;lastTalk?:number;lastTrade?:number;talks:number;trades:number};
export type GuestContacts=Record<string,GuestContact>;
export type GuestAction={type:'market-guest';id:string;operation:'talk'|'trade';revision:number;quote?:number};
type Quote=(s:Adventure,good:Good,sell:boolean)=>number;
export function marketGuestAt(address:Address,slot:number){
 const id=addressKey(address)+'/market-guest/'+slot,seed=hash(id),local=townAt(address).biome;
 const origin=BIOME_IDS[(BIOME_IDS.indexOf(local)+1+slot)%BIOME_IDS.length]!;
 const profession=occupations[hash(id+'/profession')%occupations.length]!;
 const name=names[(hash(addressKey(address)+'/guest-name')+slot)%names.length]!;
 const resident:Resident={id,name,role:profession.role,art:RESIDENT_ROLE_IDS.indexOf(profession.role),site:['交易所','Trading post','こうえきじょ'],shift:'day'};
 const profile=residentIdentity(resident,address,origin);
 return {id,slot,resident,origin,profession:profession.job,profile,good:goods[origin],seed};
}
export function guestOpenAt(s:Adventure,time=s.time){
 const broker=residentsAt(s.location).find(r=>r.role==='broker')!;
 const hour=hourAt(time);
 return dayAt(time)>=2&&Object.keys(s.knownTowns).length>=2&&hour>=8&&hour<16&&residentRoutine(broker,time).working&&!s.followers.includes(broker.id);
}
export function marketGuest(s:Adventure,time=s.time){
 if(!guestOpenAt(s,time))return undefined;
 const day=dayAt(time);
 const guest=marketGuestAt(s.location,(day-1+hash(addressKey(s.location)+'/visitor-cycle'))%3);
 // A traveler currently booked into this town's home is not also at the stall.
 const stay=s.workshop[addressKey(s.location)]?.lodging?.at(-1);
 return stay&&!stay.close&&stay.guest===guest.id&&dayAt(stay.arrival)===day&&time>=stay.arrival?undefined:guest;
}
export function guestView(s:Adventure,quote:Quote){
 const guest=marketGuest(s);if(!guest)return undefined;
 const r=s.guestContacts?.[guest.id],day=dayAt(s.time),trust=Math.min(8,(r?.talks??0)+(r?.trades??0));
 const buy=quote(s,guest.good,false),sell=quote(s,guest.good,true);
 // Never yield risk-free resale profit. Familiarity unlocks a bounded discount.
 const price=Math.max(sell+1,buy-Number(trust>=2));
 return {guest,r,trust,price,canTalk:!s.delve&&s.fallenAt===null&&(!r?.lastTalk||dayAt(r.lastTalk)!==day),canTrade:!s.delve&&s.fallenAt===null&&(!r?.lastTrade||dayAt(r.lastTrade)!==day)&&s.gold>=price};
}
export function applyMarketGuest(s:Adventure,a:GuestAction,quote:Quote){
 const v=guestView(s,quote);if(!v||a.id!==v.guest.id||a.revision!==s.revision)return false;
 if(a.operation==='talk'?!v.canTalk:a.operation==='trade'?(!v.canTrade||a.quote!==v.price):true)return false;
 const r=(s.guestContacts??={})[a.id]??={first:s.time,talks:0,trades:0};
 if(a.operation==='talk'){
  r.lastTalk=s.time;r.talks++;advance(s,1);
  note(s,[v.guest.resident.name[0]+'と旅の話をした。','You shared travel stories with '+v.guest.resident.name[1]+'.',(v.guest.resident.name[2]??v.guest.resident.name[0])+'と たびの はなしを したよ。'],'good');
 }else{
  r.lastTrade=s.time;r.trades++;s.gold-=v.price;s.goods[v.guest.good]++;s.counters.trades++;
  note(s,[v.guest.resident.name[0]+'から'+GOODS[v.guest.good].name[0]+'を買った。','Purchased '+GOODS[v.guest.good].name[1]+' from '+v.guest.resident.name[1]+'.','たびびとから しなを かったよ。'],'good');
 }
 return true;
}
export function validGuestContacts(value:unknown,towns:Record<string,Address>,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 for(const [key,unknownRecord] of Object.entries(value)){
  const match=key.match(/^(.*)\/market-guest\/([0-2])$/);if(!match||!Object.hasOwn(towns,match[1]))return false;
  const home=towns[match[1]],slot=Number(match[2]),record=unknownRecord as GuestContact;
  if(addressKey(home)!==match[1]||!record||typeof record!=='object'||Array.isArray(record)||!Object.keys(record).every(k=>['first','lastTalk','lastTrade','talks','trades'].includes(k)))return false;
  const hour=(at:number)=>hourAt(at),validAt=(at:number)=>Number.isSafeInteger(at)&&at>=24&&at<=time&&hour(at)>=8&&hour(at)<16&&hour(at)!==12&&(dayAt(at)-1+hash(addressKey(home)+'/visitor-cycle'))%3===slot;
  if(!validAt(record.first)||!Number.isSafeInteger(record.talks)||record.talks<0||!Number.isSafeInteger(record.trades)||record.trades<0||record.talks+record.trades<1)return false;
  for(const [count,last] of [[record.talks,record.lastTalk],[record.trades,record.lastTrade]] as const){
   if(count===0?last!==undefined:last===undefined||!validAt(last)||last<record.first||count>1+Math.floor((dayAt(last)-dayAt(record.first))/3))return false;
  }
 }
 return true;
}
