import { GOODS, type Biome, type Good, type ResidentRole, type Text } from './content';
import { dailyEcology } from './ecology';
import { changeStanding } from './factions';
import { worldCell, grid, neighbors, landscape } from './landscape';
import { landmarkCell } from './landmarks';
import { addTrust } from './life';
import { dailySurface, surfaceEncounterMembers, validTrailCell } from './outdoor';
import { advance, awardExperience, note, spendGoods, type Adventure } from './state';
import { addressKey, atOffset, dayAt, hash, residentsAt, townAt, type Address } from './world';

type Tale={title:Text;message:Text;role:ResidentRole;good:Good;prop:number;size:number;anchor:number};
export const TRAVELER_TALES={
 academy:[
  {title:['道中の読書会','Roadside reading','みちの どくしょかい'],message:['旅の司書が書物を運んでいる。包むための糸が足りないという。','A traveling librarian needs thread to secure the books.','ほんを はこぶ ひとが いとを さがしている。'],role:'reader',good:'thread',prop:32,size:82,anchor:.781},
  {title:['鐘楼への伝言','Message for the belfry','しょうろうへの でんごん'],message:['峠から来た見張りが休憩中。旅の灯油が不足している。','A warden from the road is resting and needs lamp oil.','みはりが ひとやすみ。とうゆが たりない。'],role:'keeper',good:'lantern',prop:1,size:94,anchor:.877}],
 grove:[
  {title:['種を分ける旅','Seed-sharing journey','たねを わける たび'],message:['森を巡る栽培家が種を集めている。新しい苗床用の種を求めている。','A gardener is collecting seeds for a new nursery.','そだてやが なえどこに つかう たねを さがしている。'],role:'grower',good:'seed',prop:19,size:82,anchor:.702},
  {title:['森の雨宿り','Shelter from forest rain','もりの あまやどり'],message:['見張りが雨宿りをしている。包帯代わりの薬草が欲しい。','A road warden sheltering from the rain asks for herbs.','あまやどりの みはりが やくそうを さがしている。'],role:'keeper',good:'herb',prop:15,size:82,anchor:.807}],
 coast:[
  {title:['渡し舟の積み荷','Ferry cargo','わたしぶねの にもつ'],message:['仲買人が舟を待っている。積み荷を守る木材が足りない。','A broker awaiting the ferry needs timber to secure cargo.','ふねを まつ なかがいにんが もくざいを さがしている。'],role:'broker',good:'timber',prop:32,size:82,anchor:.781},
  {title:['浜辺の見回り','Shore patrol','はまべの みまわり'],message:['海沿いの見張りが移動中。夕方までの食事が足りない。','A travelling shore warden is short of provisions.','うみべの みはりの しょくじが たりない。'],role:'keeper',good:'ration',prop:62,size:82,anchor:.758}],
 alpine:[
  {title:['雪道の案内人','Snowtrail guide','ゆきみちの あんないにん'],message:['雪道の案内人が荷を置いて休んでいる。温かな弁当が欲しい。','A snowtrail guide is resting and asks for a hot meal.','ゆきみちの あんないにんが おべんとうを さがしている。'],role:'keeper',good:'ration',prop:71,size:82,anchor:.797},
  {title:['峠越えの工匠','Smith crossing the pass','とうげごえの こうしょう'],message:['峠を越える工匠が、荷を直す糸を探している。','A smith crossing the pass needs thread to repair a pack.','とうげを こえる こうしょうが いとを さがしている。'],role:'smith',good:'thread',prop:32,size:82,anchor:.781}],
 ember:[
  {title:['炉から炉へ','From kiln to kiln','ろから ろへ'],message:['旅する工匠が休憩中。見本用の鉱石を一つ譲ってほしい。','An itinerant smith requests a sample of ore.','こうしょうが みほんの こうせきを さがしている。'],role:'smith',good:'ore',prop:70,size:84,anchor:.781},
  {title:['谷の補給便','Valley supply run','たにの ほきゅうびん'],message:['仲買人が谷を越える途中。食材の穀物が不足している。','A broker crossing the valley is short of grain.','たにを こえる なかがいにんが こくもつを さがしている。'],role:'broker',good:'grain',prop:40,size:82,anchor:.749}],
 sky:[
  {title:['風待ちの旅人','Waiting for the wind','かぜまちの たびびと'],message:['見張りが風の変化を待っている。荷物を固定する糸を探している。','A warden waiting for a change of wind needs thread to secure a pack.','かぜを まつ みはりが いとを さがしている。'],role:'keeper',good:'thread',prop:71,size:82,anchor:.797},
  {title:['雲辺の観測便','Cloudshore observer','くもべの かんそくびん'],message:['観測の記録を運ぶ司書が、夜の灯油を求めている。','A traveling librarian carrying observation records needs lamp oil.','かんそくの きろくを はこぶ ひとが とうゆを さがしている。'],role:'reader',good:'lantern',prop:1,size:94,anchor:.877}],
} satisfies Record<Biome,[Tale,Tale]>;
export type TravelerRecord={place:Address;origin:Address;role:ResidentRole;cell:number;day:number;through:number;variant:0|1;choice:'aid'|'guide';helped:number;guided:number};
export type TravelerTrail={location:Address;cell:number;event:boolean;day:number};
export type TravelerAction={type:'traveler';cell:number;event:boolean;day:number;choice:TravelerRecord['choice']};
export const travelerRecord=(s:Adventure)=>s.fieldwork.travelers?.[townAt(s.location).biome];
export const travelerTrailHere=(s:Adventure)=>s.travelerTrail&&addressKey(s.travelerTrail.location)===addressKey(s.location)?s.travelerTrail:undefined;
const variantAt=(location:Address,day:number)=>((hash(addressKey(location)+'/travelers')+day+Math.floor((day-1)/7))%2) as 0|1;
const originAt=(location:Address,day:number)=>atOffset(location,hash(addressKey(location)+'/visitor-origin/'+day)%4);
export function dailyTraveler(s:Adventure){
 const location=s.location,day=dayAt(s.time),biome=townAt(location).biome;
 if((travelerRecord(s)?.through??0)>=day)return null;
 const variant=variantAt(location,day),tale=TRAVELER_TALES[biome][variant],origin=originAt(location,day);
 const resident=residentsAt(origin).find(r=>r.role===tale.role)!;
 // A resident accompanying the party is not a second copy encountered outdoors.
 if(s.followers.includes(resident.id))return null;
 const map=landscape(biome,location.x,location.y),hunt=dailySurface({...s,surfaceClears:undefined}),ecology=dailyEcology({...s,fieldwork:{...s.fieldwork,ecology:undefined}});
 const blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(r=>r.cell):[]),reach=new Set([12]);
 for(const i of reach)for(const n of neighbors(i))if(map.available(n)&&!blocked.has(n))reach.add(n);
 const exclude=new Set([landmarkCell(s),hunt?.cell,ecology?.cell,worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 // Camps are near, but never on, the central town or exits. Prefer open
 // clearings with at least two available neighbors for the visitor and prop.
 const seed=hash(addressKey(location)+'/traveler/'+day);
 const choices=[...reach].flatMap(cell=>{
  const p=grid(cell),distance=Math.abs(p.x-2)+Math.abs(p.y-2);
  if(cell<25||distance<4||distance>8||exclude.has(cell))return [];
  const open=neighbors(cell).filter(n=>reach.has(n)&&!exclude.has(n)).length;
  if(open<2)return [];
  return [{cell,open,tie:hash(seed+'/'+cell)}];
 }).sort((a,b)=>b.open-a.open||a.tie-b.tie);
 if(!choices.length)return null;
 return {location,day,biome,variant,origin,resident,tale,cell:choices[0].cell};
}
export function applyTraveler(s:Adventure,a:TravelerAction){
 if(s.delve||typeof a.event!=='boolean'||!['aid','guide'].includes(a.choice))return false;
 const site=dailyTraveler(s);
 if(!site||site.cell!==a.cell||site.day!==a.day)return false;
 const previous=travelerRecord(s);
 if(a.choice==='aid'){
  if(!spendGoods(s,{[site.tale.good]:1}))return false;
  advance(s,1);addTrust(s,site.resident,2);changeStanding(s,site.biome,1);awardExperience(s,4);
  note(s,[site.resident.name[0]+'に'+GOODS[site.tale.good].name[0]+'を届けた。', 'Delivered '+GOODS[site.tale.good].name[1]+' to '+site.resident.name[1]+'.'],'good');
 }else{
  advance(s,2);addTrust(s,site.resident,1);awardExperience(s,3);
  s.frontier.rumors[addressKey(site.origin)]={...site.origin};
  note(s,[site.resident.name[0]+'と街道を確認した。'+townAt(site.origin).name[0]+'への道を聞いた。','You checked the road with '+site.resident.name[1]+' and learned the route to '+townAt(site.origin).name[1]+'.'],'good');
 }
 (s.fieldwork.travelers??={})[site.biome]={place:{...site.location},origin:{...site.origin},role:site.resident.role,cell:site.cell,day:site.day,through:dayAt(s.time),variant:site.variant,choice:a.choice,helped:(previous?.helped??0)+Number(a.choice==='aid'),guided:(previous?.guided??0)+Number(a.choice==='guide')};
 s.travelerTrail={location:{...site.location},cell:site.cell,day:site.day,event:a.event};
 return true;
}
export function validTravelerRecord(r:TravelerRecord,biome:Biome,day:number,validAddress:(p:Address)=>boolean){
 return Boolean(r&&validAddress(r.place)&&validAddress(r.origin)&&townAt(r.place).biome===biome&&validTrailCell(r.cell)&&r.cell>=25&&Number.isSafeInteger(r.day)&&r.day>=1&&r.day<=day&&
 Number.isSafeInteger(r.through)&&r.through>=r.day&&r.through<=day&&r.variant===variantAt(r.place,r.day)&&r.role===TRAVELER_TALES[biome][r.variant].role&&addressKey(r.origin)===addressKey(originAt(r.place,r.day))&&
 (r.choice==='aid'||r.choice==='guide')&&Number.isSafeInteger(r.helped)&&r.helped>=0&&Number.isSafeInteger(r.guided)&&r.guided>=0&&r.helped+r.guided>=1&&r.helped+r.guided<=r.day&&
 (r.choice==='aid'?r.helped>0:r.guided>0)&&landscape(biome,r.place.x,r.place.y).available(r.cell));
}
