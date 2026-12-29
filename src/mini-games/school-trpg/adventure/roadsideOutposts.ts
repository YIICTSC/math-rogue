import { BIOMES, type Biome, type Good, type Goods, type ResidentRole, type Text } from './content';
import { dailySurface, surfaceEncounterMembers } from './outdoor';
import { landscape, worldCell } from './landscape';
import { advance, note, spendGoods, type Adventure } from './state';
import { addressKey, dayAt, hash, hourAt, townAt, type Address } from './world';

export const OUTPOSTS = {
 academy:{title:['鐘灯の灯油小屋','Belfry lamp-oil hut','かねあかりの とうゆごや'],worker:['油搾りの番人','Lamp press keeper','あぶらしぼりの ばんにん'],role:'smith',prop:10000132,cost:{thread:1,timber:1},fee:4,output:'lantern',quantity:2},
 grove:{title:['木陰の薬草乾燥所','Woodland herb dryer','こかげの やくそう かんそうじょ'],worker:['薬草を干す職人','Herb drying artisan','やくそうを ほす しょくにん'],role:'grower',prop:10000024,cost:{herb:5},fee:4,output:'tonic',quantity:2},
 coast:{title:['浜風の保存食小屋','Shore provisions shed','はまかぜの ほぞんしょくごや'],worker:['浜の食料職人','Coastal food artisan','はまの しょくりょうしょくにん'],role:'host',prop:10000236,cost:{fish:2,grain:2},fee:2,output:'ration',quantity:2},
 alpine:{title:['雪笛の道具修繕所','Snowflute kit workshop','ゆきぶえの どうぐしゅうぜんじょ'],worker:['峠の道具職人','Mountain kit artisan','とうげの どうぐしょくにん'],role:'smith',prop:10000120,cost:{ore:1,timber:1},fee:3,output:'fieldKit',quantity:1},
 ember:{title:['火花の調薬工房','Spark Valley distillery','ひばなの ちょうやくこうぼう'],worker:['谷の調薬職人','Valley distiller','たにの ちょうやくしょくにん'],role:'smith',prop:10000120,cost:{ore:1,herb:3},fee:5,output:'strongTonic',quantity:1},
 sky:{title:['風待ちの旅装工房','Windwatch packing workshop','かぜまちの りょそうこうぼう'],worker:['空路の縫い職人','Sky-route stitcher','そらじの ぬいしょくにん'],role:'broker',prop:20000228,cost:{thread:2,timber:1},fee:6,output:'fieldKit',quantity:2},
} as const satisfies Record<Biome,{title:Text;worker:Text;role:ResidentRole;prop:number;cost:Partial<Goods>;fee:number;output:Good;quantity:number}>;

export const OUTPOST_OPEN=8,OUTPOST_CLOSE=18,OUTPOST_ENTRY=22,OUTPOST_STAFF=7;
const candidates=[worldCell(2,-1),worldCell(5,2),worldCell(2,5),worldCell(-1,2)];
const tileCache=new Map<string,number|undefined>();
export function outpostTile(place:Address,field?:ReturnType<typeof landscape>){
 const key=addressKey(place);if(tileCache.has(key))return tileCache.get(key);
 field??=landscape(townAt(place).biome,place.x,place.y);
 const seed=hash(key+'/fixed-road-outpost');
 let cell:number|undefined;
 for(let i=0;i<candidates.length;i++){const candidate=candidates[(seed+i)%candidates.length]!;if(field.available(candidate)&&field.path(12,candidate).length){cell=candidate;break;}}
 // The ordinary 5x5 perimeter remains connected; fallback does not alter any tile.
 cell??=[0,4,20,24,1,5,9,15,19,21,23].find(cell=>field!.available(cell)&&field!.path(12,cell).length);
 if(tileCache.size>=128)tileCache.delete(tileCache.keys().next().value!);tileCache.set(key,cell);return cell;
}
export type OutpostBatch={place:Address;cell:number;submittedAt:number;readyAt:number;collectedAt?:number;visits:number};
export type OutpostVisit={place:Address;cell:number;event:boolean;room?:number;facing?:number};
export type OutpostAction={type:'road-outpost';operation:'enter'|'step'|'deposit'|'collect'|'exit'|'leave';revision:number;cell?:number;event?:boolean;direction?:number};
export const outpostOpen=(time:number)=>hourAt(time)>=OUTPOST_OPEN&&hourAt(time)<OUTPOST_CLOSE;
export const outpostReadyAt=(time:number)=>dayAt(time)*24+OUTPOST_OPEN;
export const outpostRecord=(s:Adventure)=>s.fieldwork.outposts?.[townAt(s.location).biome];
export const outpostVisitHere=(s:Adventure)=>s.outpostVisit&&addressKey(s.outpostVisit.place)===addressKey(s.location)?s.outpostVisit:undefined;
export const outpostRoomCan=(i:number)=>Number.isSafeInteger(i)&&i>=0&&i<25&&![0,4,5,7,9,20,24].includes(i);
export function outpostNeighbor(i:number,d:number){if(!Number.isInteger(d)||d<0||d>3)return -1;const x=i%5+[0,1,0,-1][d]!,y=Math.floor(i/5)+[-1,0,1,0][d]!;return x>=0&&x<5&&y>=0&&y<5?y*5+x:-1}
export const outpostAtWorker=(i:number)=>[2,6,8,12].includes(i);
export function outpostStatus(s:Adventure){
 const site=outpostTile(s.location),biome=townAt(s.location).biome,spec=OUTPOSTS[biome],batch=outpostRecord(s),local=!!batch&&addressKey(batch.place)===addressKey(s.location);
 const pending=!!batch&&batch.collectedAt===undefined,ready=pending&&s.time>=batch!.readyAt,open=outpostOpen(s.time);
 return {site,biome,spec,batch,local,pending,ready,open,
  deposit:open&&Number.isSafeInteger(outpostReadyAt(s.time))&&!pending&&(!batch||dayAt(batch.submittedAt)<dayAt(s.time))&&s.gold>=spec.fee&&Object.entries(spec.cost).every(([g,n])=>s.goods[g as Good]>=n),
  collect:open&&local&&ready};
}
export function applyOutpost(s:Adventure,a:OutpostAction){
 if(s.delve||s.regionExpedition||s.fallenAt!==null||s.hp<=0||a.revision!==s.revision)return false;
 const v=outpostVisitHere(s),q=outpostStatus(s);
 if(a.operation==='enter'){
  const hunt=dailySurface(s),cargo=s.fieldwork.freights?.[q.biome];
  if(hunt&&surfaceEncounterMembers(hunt).some(foe=>foe.cell===q.site)||cargo?.status==='carrying'&&addressKey(cargo.place)===addressKey(s.location))return false;
  if(v?.room!==undefined||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.riverTrail||q.site===undefined||a.cell!==q.site||typeof a.event!=='boolean'||!q.open)return false;
  s.outpostVisit={place:{...s.location},cell:q.site,event:a.event,room:OUTPOST_ENTRY,facing:0};return true;
 }
 if(!v)return false;
 if(a.operation==='leave'){if(v.room!==undefined)return false;delete s.outpostVisit;return true;}
 if(v.room===undefined)return false;
 if(a.operation==='exit'){
  if(v.room!==OUTPOST_ENTRY)return false;
  delete v.room;delete v.facing;return true;
 }
 if(a.operation==='step'){
  const cell=outpostNeighbor(v.room,a.direction??-1);
  if(!outpostRoomCan(cell))return false;
  v.room=cell;v.facing=a.direction;return true;
 }
 if(!outpostAtWorker(v.room))return false;
 if(a.operation==='deposit'){
  if(!q.deposit||!spendGoods(s,q.spec.cost))return false;
  s.gold-=q.spec.fee;
  const submittedAt=s.time;
  (s.fieldwork.outposts??={})[q.biome]={place:{...s.location},cell:v.cell,submittedAt,readyAt:outpostReadyAt(submittedAt),visits:(q.batch?.visits??0)+1};
  advance(s,1);note(s,['加工をお願いした。次の日の開店後に、同じ小屋へ受け取りに来よう。','Your materials are in the outpost’s care. Return to this exact hut after tomorrow’s opening.','かこうを おねがいした。あした みせが あいたら、おなじ こやへ とりに こよう。'],'good');return true;
 }
 if(a.operation==='collect'){
  if(!q.collect||!q.batch)return false;
  q.batch.collectedAt=s.time;s.goods[q.spec.output]+=q.spec.quantity;
  note(s,['街道の工房で預けた品を受け取った。','Collected your processed goods from the roadside workshop.','かいどうの こうぼうで あずけた しなを うけとった。'],'good');return true;
 }
 return false;
}
export function validOutposts(s:Adventure,validAddress:(p:Address)=>boolean){
 const book=s.fieldwork.outposts,validPlace=(place:Address,cell:number)=>{if(!validAddress(place))return false;const key=addressKey(place),known=s.knownTowns[key];return Object.hasOwn(s.knownTowns,key)&&validAddress(known)&&addressKey(known)===key&&outpostTile(place)===cell;};
 if(book!==undefined&&(!book||typeof book!=='object'||Array.isArray(book)||Object.entries(book).some(([key,r])=>
   !Object.hasOwn(BIOMES,key)||!r||typeof r!=='object'||!validPlace(r.place,r.cell)||townAt(r.place).biome!==key||
   !Number.isSafeInteger(r.submittedAt)||r.submittedAt<0||r.submittedAt>=s.time||!outpostOpen(r.submittedAt)||
   r.readyAt!==outpostReadyAt(r.submittedAt)||!Number.isSafeInteger(r.visits)||r.visits<1||r.visits>dayAt(r.submittedAt)||
   r.collectedAt!==undefined&&(!Number.isSafeInteger(r.collectedAt)||r.collectedAt<r.readyAt||r.collectedAt>s.time||!outpostOpen(r.collectedAt)))))return false;
 const v=s.outpostVisit,cargo=s.fieldwork.freights?.[townAt(s.location).biome];
 if(v&&cargo?.status==='carrying'&&addressKey(cargo.place)===addressKey(s.location))return false;
 return v===undefined||Boolean(v&&typeof v==='object'&&validPlace(v.place,v.cell)&&addressKey(v.place)===addressKey(s.location)&&typeof v.event==='boolean'&&
  !s.delve&&!s.regionExpedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!s.riverTrail&&s.fallenAt===null&&
  (v.room===undefined?v.facing===undefined:outpostRoomCan(v.room)&&Number.isInteger(v.facing)&&v.facing!>=0&&v.facing!<4));
}
