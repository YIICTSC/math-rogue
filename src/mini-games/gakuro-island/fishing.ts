import {FISH_CATALOG,FISH_IDS,isWave11Fish,isWave12Fish,isWave13Fish,isWave14Fish,isWave15Fish,isWave20Fish,type FishId,type Water} from './fishCatalog';
import {canWalk,getConditions,getIslandForState,getTile,type IslandConditions,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {getIslandTraversal} from './islandBridgeTopology';
import {islandChannelWaterfall} from './islandWaterfall';

export interface FishingSpot extends IslandPoint {water:Water;habitat?:'pond'|'survey-channel'|'survey-estuary'|'platform-river'|'platform-pier'|'waterline-waterfall'|'waterline-rockpool'}
export type FishingMethod='ordinary'|'survey'|'platform'|'waterline';
const surveyHabitat=(spot:FishingSpot)=>spot.habitat==='survey-channel'||spot.habitat==='survey-estuary';
const platformHabitat=(spot:FishingSpot)=>spot.habitat==='platform-river'||spot.habitat==='platform-pier';
const waterlineHabitat=(spot:FishingSpot)=>spot.habitat==='waterline-waterfall'||spot.habitat==='waterline-rockpool';
const neighbors=(p:IslandPoint)=>[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}));
const samePoint=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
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
// An opt-in survey cast only works alongside the middle of a real, continuous
// player-dug channel, or in the narrow natural river-mouth mixing zone.
export function surveyFishingSpot(state:IslandState):FishingSpot|null{
 if(state.bambooExpedition.active)return null;
 const world=getIslandForState(state),position=state.position;
 const channel=state.customChannel;
 if(!canWalk(world,position)||channel?.some(p=>samePoint(p,position))||state.customPonds?.some(p=>samePoint(p,position)))return null;
 const nearby=neighbors(position);
 if(channel&&channel.length>=3&&channel.length<=5&&new Set(channel.map(p=>p.x+','+p.z)).size===channel.length&&
  channel.every((p,i)=>getTile(world,p.x,p.z)?.terrain==='grass'&&(!i||neighbors(channel[i-1]).some(c=>samePoint(c,p))))){
  const middle=nearby.find(p=>channel.slice(1,-1).some(c=>samePoint(c,p)));
  if(middle)return {...middle,water:'river',habitat:'survey-channel'};
 }
 // River water must touch the cast sea cell, or its immediate sea neighbor.
 // Stop after that one marine step: no wide radius through land, ponds or sea.
 const terrain=(p:IslandPoint)=>getTile(world,p.x,p.z)?.terrain;
 for(const p of nearby)if(terrain(p)==='sea'&&neighbors(p).some(c=>
  terrain(c)==='river'||(terrain(c)==='sea'&&neighbors(c).some(r=>terrain(r)==='river'))))
  return {...p,water:'sea',habitat:'survey-estuary'};
 return null;
}
// Platforms are physical map objects. Ordinary beaches, banks,
// ornamental structures and the approach tiles cannot use this cast.
export function platformFishingSpot(state:IslandState):FishingSpot|null{
 if(state.bambooExpedition.active)return null;
 const world=getIslandForState(state),position=state.position;
 const terrain=(p:IslandPoint)=>getTile(world,p.x,p.z)?.terrain,under=terrain(position);
 if(under==='river'||under==='bridge'){
  const walk=getIslandTraversal(state);
  if(getTile(walk,position.x,position.z)?.terrain!=='bridge'||!canWalk(walk,position))return null;
  // The underlying river stays natural on constructed bridges. Older
  // built-in crossings replace the center tile; cast to their river side.
  const river=under==='river'?position:neighbors(position).find(p=>terrain(p)==='river');
  if(river)return {...river,water:'river',habitat:'platform-river'};
 }
 if(under==='sand'&&world.entities.some(e=>e.id==='dock'&&e.kind==='dock'&&samePoint(e,position))&&canWalk(world,position)){
  const sea=neighbors(position).find(p=>terrain(p)==='sea');
  if(sea)return {...sea,water:'sea',habitat:'platform-pier'};
 }
 return null;
}
// Separate opt-in cast for a real constructed waterfall lip or a natural
// rocky coast. A generic channel, plain beach, or artificial rock doesn't qualify.
export function waterlineFishingSpot(state:IslandState):FishingSpot|null{
 if(state.bambooExpedition.active)return null;
 const world=getIslandForState(state),position=state.position,channel=state.customChannel;
 const terrain=(p:IslandPoint)=>getTile(world,p.x,p.z)?.terrain,under=terrain(position);
 if((under!=='grass'&&under!=='sand')||!canWalk(world,position)||channel?.some(p=>samePoint(p,position))||
   state.customPonds?.some(p=>samePoint(p,position)))return null;
 const fall=islandChannelWaterfall(channel,state.customWaterfall),nearby=neighbors(position);
 if(fall&&terrain(fall)==='grass'&&nearby.some(p=>samePoint(p,fall)))
  return {x:fall.x,z:fall.z,water:'river',habitat:'waterline-waterfall'};
 if(under==='sand'&&world.entities.some(e=>e.kind==='rock'&&Math.abs(e.x-position.x)+Math.abs(e.z-position.z)<=2)){
  const sea=nearby.find(p=>terrain(p)==='sea');
  if(sea)return {...sea,water:'sea',habitat:'waterline-rockpool'};
 }
 return null;
}
export function fishInWater(water:Water,{season,hour,weather}:IslandConditions,habitat:'natural'|'pond'|'connected'|'sheltered'|'survey-channel'|'survey-estuary'|'platform-river'|'platform-pier'|'waterline-waterfall'|'waterline-rockpool'='natural'):FishId[]{
 return FISH_IDS.filter(id=>{
   const f=FISH_CATALOG[id];if(f.water!==water||(habitat==='waterline-waterfall'&&water!=='river')||(habitat==='waterline-rockpool'&&water!=='sea')||isWave20Fish(id)!==(habitat==='waterline-waterfall'||habitat==='waterline-rockpool')||(habitat==='platform-river'&&water!=='river')||(habitat==='platform-pier'&&water!=='sea')||isWave15Fish(id)!==(habitat==='platform-river'||habitat==='platform-pier')||(habitat==='survey-channel'&&water!=='river')||(habitat==='survey-estuary'&&water!=='sea')||isWave14Fish(id)!==(habitat==='survey-channel'||habitat==='survey-estuary')||isWave11Fish(id)!==(habitat==='pond')||isWave12Fish(id)!==(habitat==='connected')||isWave13Fish(id)!==(habitat==='sheltered'))return false;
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
 if(spot.habitat)return false;
 if(getTile(world,spot.x,spot.z)?.terrain!==spot.water)return false;
 const neighbors=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dz])=>getTile(world,spot.x+dx,spot.z+dz)?.terrain===spot.water).length;
 return neighbors>=(spot.water==='river'?2:3);
}
// Edges of natural coves and quiet river ends. Do not reclassify the old
// connected-water channel, and never use constructed pond overlays.
export function shelteredFishingWater(world:IslandWorld,spot:FishingSpot):boolean{
 return !spot.habitat&&getTile(world,spot.x,spot.z)?.terrain===spot.water&&!connectedFishingWater(world,spot);
}
function unit(n:number){return Number.isFinite(n)?Math.max(0,Math.min(.999999,n)):0;}
export function castLine(state:IslandState,now:number,waitRoll:number,speciesRoll:number,method:FishingMethod='ordinary'):FishingCast|null{
 const spot=method==='waterline'?waterlineFishingSpot(state):method==='platform'?platformFishingSpot(state):method==='survey'?surveyFishingSpot(state):fishingSpot(state);
 if(!spot||!state.inventory.rod||!Number.isFinite(now))return null;
 const conditions=getConditions(state),wait=unit(waitRoll);
 const ordinary=fishInWater(spot.water,conditions,spot.habitat);
 // Only the top 7% of wait rolls can use either habitat bonus.
 // The two habitats are disjoint; connected draws keep the old pool.
 let bonus:FishId[]=[];
 if(wait>=.93&&!spot.habitat){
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
 if(surveyHabitat(spot)||platformHabitat(spot)||waterlineHabitat(spot)){
  const current=waterlineHabitat(spot)?waterlineFishingSpot(state):platformHabitat(spot)?platformFishingSpot(state):surveyFishingSpot(state);
  if(!current||!samePoint(current,spot)||current.habitat!==spot.habitat)return {code:'canceled' as const,state};
 }
 if(now<cast.biteAt)return {code:'early' as const,state};
 if(now>=cast.endsAt)return {code:'late' as const,state};
 if(state.inventory[fish]>=999)return {code:'full' as const,state};
 const caught=Math.min(999999,(state.fishLog[fish]??0)+1);
 return {code:'caught' as const,state:{...state,inventory:{...state.inventory,[fish]:state.inventory[fish]+1},
   fishLog:{...state.fishLog,[fish]:caught}},fish,spot};
}
