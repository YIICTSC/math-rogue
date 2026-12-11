import {canStepIslandSurface,getConditions,getIslandForState,islandFacilityAt,islandFacilityDoor,type IslandPoint,type IslandState} from './engine';
import {PARK_FACILITY,PARK_HOURS} from './islandParkData';
import {WIND_HALL,WIND_HALL_HOURS} from './islandWindHallData';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed} from './freeMovement';
import {parkWalkable} from './islandParkActions';
import {windWalkable} from './islandWindHallActions';
import {readTownJournal,townOutingKey,TOWN_OUTING_STOPS,TOWN_SEASONS,type TownIdea} from './islandTownHallData';

type Copy=readonly [string,string,string];
type Stop=Readonly<{point:IslandPoint;label:Copy;mark:string}>;
export type OutingVenue=typeof PARK_FACILITY|typeof WIND_HALL;
export const townVenue=(idea:TownIdea):OutingVenue=>idea==='music'?WIND_HALL:PARK_FACILITY;
const stop=(x:number,z:number,mark:string,...label:Copy):Stop=>({point:{x,z},label,mark});
const stops:Record<TownIdea,readonly [Stop,Stop,Stop]>={
 picnic:[stop(2,4,'1','敷物を広げる','Spread the picnic blanket','しきものを ひろげる'),
  stop(6,4,'2','おやつを並べる','Lay out the snacks','おやつを ならべる'),
  stop(4,2,'3','みんなに合図する','Call everyone to the picnic','みんなを よぶ')],
 walk:[stop(1,3,'1','池のそばを観察する','Look beside the pond','いけの そばを みる'),
  stop(7,4,'2','小道のしるしを探す','Find the trail marker','こみちの しるしを さがす'),
  stop(5,2,'3','見つけたものを報告する','Share what you found','みつけた ものを はなす')],
 music:[stop(1,4,'●','ドの風鈴を鳴らす','Ring the C chime','ドの ふうりんを ならす'),
  stop(7,4,'▲','ミの風鈴を鳴らす','Ring the E chime','ミの ふうりんを ならす'),
  stop(4,2,'■','ソの風鈴を鳴らす','Ring the G chime','ソの ふうりんを ならす')],
};
const seasonalObservation:Record<TownIdea,readonly Copy[]>={
 picnic:[['桜色の敷物といちご','Blossom blanket and strawberries','さくらいろの しきものと いちご'],['日陰の敷物と冷たい果物','A shady blanket and chilled fruit','ひかげの しきものと つめたい くだもの'],['落ち葉模様の敷物と焼きいも','Leaf-pattern blanket and roasted yams','おちばの しきものと やきいも'],['あったかいお茶と冬のひざかけ','Warm tea and winter throws','あたたかい おちゃと ひざかけ']],
 walk:[['池の花びらと小道の若葉','Petals by the pond and fresh leaves','いけの はなびらと こみちの わかば'],['池の波紋と木陰の虫','Pond ripples and bugs in the shade','いけの なみと きかげの むし'],['水辺の落ち葉と道の木の実','Leaves by the water and nuts on the path','みずべの おちばと こみちの きのみ'],['水面の薄氷と雪の足あと','Ice on the pond and tracks in the snow','いけの こおりと ゆきの あしあと']],
 music:[['若葉の舞台に、軽やかな三つの音','Three bright notes for the spring stage','わかばの ぶたいに みっつの おと'],['夕凪を待つ三つの風鈴','Three chimes for the evening breeze','ゆうなぎの みっつの ふうりん'],['実りを祝う三つの音','Three notes for the harvest','みのりを いわう みっつの おと'],['冬灯りに重なる三つの風鈴','Three chimes under winter lights','ふゆあかりの みっつの ふうりん']],
};
export function townVenueDoor(state:IslandState,idea:TownIdea){
 const world=getIslandForState(state),venue=townVenue(idea),door=islandFacilityDoor(world,venue);
 if(!door||islandFacilityAt(world,door)!==venue)return;
 const coords=(p:IslandPoint)=>p.x+','+p.z,queue=[state.position],seen=new Set([coords(state.position)]);
 for(let cursor=0;cursor<queue.length;cursor++){
  const p=queue[cursor];if(p.x===door.x&&p.z===door.z)return door;
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const q={x:p.x+dx,z:p.z+dz},id=coords(q);
   if(seen.has(id)||!canStepIslandSurface(state,p,q))continue;
   seen.add(id);queue.push(q);
  }
 }
}
export function townOuting(state:IslandState,venue:OutingVenue){
 const {day,hour,season}=getConditions(state),idea=state.townJournal?.plans[season];
 if(!idea||townVenue(idea)!==venue||!atIslandFacility(state,venue))return;
 const hours=venue===PARK_FACILITY?PARK_HOURS:WIND_HALL_HOURS;
 const key=townOutingKey(season,idea),count=state.townJournal?.outings?.[key]??0;
 return {key:[state.mode,state.seed,state.createdAt,day,key,count].join(':'),open:hour>=hours[0]&&hour<hours[1],
  idea,count,season,spot:count<TOWN_OUTING_STOPS?stops[idea][count]:undefined,detail:seasonalObservation[idea][TOWN_SEASONS.indexOf(season)]};
}
export function nearTownOuting(p:IslandPoint,next:IslandPoint,venue:OutingVenue){
 return freePositionAllowed(p,venue===PARK_FACILITY?parkWalkable:windWalkable)&&Math.hypot(p.x-next.x,p.z-next.z)<=.68;
}
export type OutingResult='step'|'finished'|'unavailable'|'closed'|'far'|'stale'|'save-failed';
export function advanceTownOuting(state:IslandState,venue:OutingVenue,p:IslandPoint,key:string):{code:OutingResult;next?:IslandState}{
 const plan=townOuting(state,venue);
 if(!plan)return {code:'unavailable'};
 if(!plan.open)return {code:'closed'};
 if(plan.key!==key)return {code:'stale'};
 if(!plan.spot)return {code:'unavailable'};
 if(!nearTownOuting(p,plan.spot.point,venue))return {code:'far'};
 const count=plan.count+1;
 const townJournal=readTownJournal({version:1,plans:state.townJournal?.plans,outings:{...state.townJournal?.outings,[townOutingKey(plan.season,plan.idea)]:count}});
 return townJournal?{code:count===TOWN_OUTING_STOPS?'finished':'step',next:{...state,townJournal}}:{code:'unavailable'};
}
