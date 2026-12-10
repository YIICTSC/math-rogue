import {FISH_CATALOG,FISH_IDS,isWave11Fish,isWave12Fish,isWave13Fish,type FishId,type Water} from './fishCatalog';
import {getConditions,getIslandForState,getTile,type IslandConditions,type IslandPoint,type IslandState,type IslandWorld} from './engine';

export interface FishingSpot extends IslandPoint {water:Water;habitat?:'pond'}
export interface FishingCast {
 spot:FishingSpot;from:IslandPoint;seed:string;fish:FishId;biteAt:number;endsAt:number;
}
export const fishingSpot=(state:IslandState):FishingSpot|null=>{
 const {x,z}=state.position,world=getIslandForState(state);
 for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
  const tile=getTile(world,x+dx,z+dz);
  if(tile&&(tile.terrain==='sea'||tile.terrain==='river'))return {x:tile.x,z:tile.z,water:tile.terrain};
 }
 // Pond overlays are not river tiles; natural fishing stays first and unchanged.
 for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
  const x1=x+dx,z1=z+dz;
  if(state.customPonds?.some(p=>p.x===x1&&p.z===z1))return {x:x1,z:z1,water:'river',habitat:'pond'};
 }
 return null;
};
export function fishInWater(water:Water,{season,hour,weather}:IslandConditions,habitat:'natural'|'pond'|'connected'|'sheltered'='natural'):FishId[]{
 return FISH_IDS.filter(id=>{
   const f=FISH_CATALOG[id];if(f.water!==water||isWave11Fish(id)!==(habitat==='pond')||isWave12Fish(id)!==(habitat==='connected')||isWave13Fish(id)!==(habitat==='sheltered'))return false;
   switch(f.rule){
    case 'always':return true;
    case 'warm':return season==='spring'||season==='summer';
    case 'cold':return season==='autumn'||season==='winter';
    case 'night':return hour<6||hour>=18;
    case 'day':return hour>=6&&hour<18;
    case 'wet':return weather==='rain'||weather==='snow';
   }
 });
}
// Connected river reaches have water continuing on two sides; the open
// coast has at least three. Use the natural map, never a pond/channel overlay.
export function connectedFishingWater(world:IslandWorld,spot:FishingSpot):boolean{
 if(spot.habitat==='pond')return false;
 if(getTile(world,spot.x,spot.z)?.terrain!==spot.water)return false;
 const neighbors=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dz])=>getTile(world,spot.x+dx,spot.z+dz)?.terrain===spot.water).length;
 return neighbors>=(spot.water==='river'?2:3);
}
// Edges of natural coves and quiet river ends. Do not reclassify the old
// connected-water channel, and never use constructed pond overlays.
export function shelteredFishingWater(world:IslandWorld,spot:FishingSpot):boolean{
 return spot.habitat!=='pond'&&getTile(world,spot.x,spot.z)?.terrain===spot.water&&!connectedFishingWater(world,spot);
}
function unit(n:number){return Number.isFinite(n)?Math.max(0,Math.min(.999999,n)):0;}
export function castLine(state:IslandState,now:number,waitRoll:number,speciesRoll:number):FishingCast|null{
 const spot=fishingSpot(state);
 if(!spot||!state.inventory.rod||!Number.isFinite(now))return null;
 const conditions=getConditions(state),wait=unit(waitRoll);
 const ordinary=fishInWater(spot.water,conditions,spot.habitat);
 // Only the top 7% of wait rolls can use either habitat bonus.
 // The two habitats are disjoint; connected draws keep the old pool.
 let bonus:FishId[]=[];
 if(wait>=.93&&spot.habitat!=='pond'){
  const world=getIslandForState(state);
  if(connectedFishingWater(world,spot))bonus=fishInWater(spot.water,conditions,'connected');
  else if(shelteredFishingWater(world,spot))bonus=fishInWater(spot.water,conditions,'sheltered');
 }
 const pool=bonus.length?bonus:ordinary;
 if(!pool.length)return null;
 const fish=pool[Math.floor(unit(speciesRoll)*pool.length)];
 const biteAt=now+1400+Math.floor(wait*1500);
 return {spot,from:{...state.position},seed:state.seed,fish,biteAt,endsAt:biteAt+1800};
}
export function reelLine(state:IslandState,cast:FishingCast,now:number){
 const {fish,spot}=cast;
 if(!Number.isFinite(now)||cast.seed!==state.seed||state.position.x!==cast.from.x||state.position.z!==cast.from.z||!state.inventory.rod)
   return {code:'canceled' as const,state};
 if(now<cast.biteAt)return {code:'early' as const,state};
 if(now>=cast.endsAt)return {code:'late' as const,state};
 if(state.inventory[fish]>=999)return {code:'full' as const,state};
 const caught=Math.min(999999,(state.fishLog[fish]??0)+1);
 return {code:'caught' as const,state:{...state,inventory:{...state.inventory,[fish]:state.inventory[fish]+1},
   fishLog:{...state.fishLog,[fish]:caught}},fish,spot};
}
