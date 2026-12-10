import {getConditions,getIslandForState,type IslandState,type IslandPoint,type IslandConditions} from './engine';
import {INSECT_IDS,INSECTS,isWave9Insect,type InsectHabitat,type InsectId} from './insectCatalog';

export interface InsectSpot extends IslandPoint {spotId:string; insect:InsectId;distance:number}
export function insectsFor(habitat:InsectHabitat,{season,hour,weather}:IslandConditions){
 const day=hour>=6&&hour<18;
 return INSECT_IDS.filter(id=>{
  const insect=INSECTS[id];if(insect.habitat!==habitat)return false;
  switch(insect.rule){
   case 'all':return true;
   case 'mild':return season!=='winter';
   case 'mild-day':return season!=='winter'&&day&&weather!=='rain'&&weather!=='snow';
   case 'summer-day':return season==='summer'&&day&&weather!=='rain';
   case 'summer-night':return season==='summer'&&!day&&weather!=='rain';
   case 'autumn-night':return season==='autumn'&&!day;
   case 'autumn':return season==='autumn';
   case 'late-day':return (season==='summer'||season==='autumn')&&day&&weather!=='rain';
   case 'spring-day':return season==='spring'&&day&&weather!=='rain';
   case 'mild-night':return season!=='winter'&&!day;
   case 'warm-morning':return (season==='spring'||season==='summer')&&hour>=6&&hour<12&&weather!=='rain';
   case 'sunny-afternoon':return (season==='spring'||season==='summer')&&hour>=12&&hour<18&&weather==='clear';
   case 'damp-night':return season!=='winter'&&!day&&weather==='rain';
   case 'mild-twilight':return season!=='winter'&&(hour>=16&&hour<21)&&weather!=='rain';
   case 'summer-evening':return season==='summer'&&hour>=18&&hour<24&&weather!=='rain';
   case 'autumn-morning':return season==='autumn'&&hour>=6&&hour<12&&weather!=='rain';
   case 'sunny-midday':return season==='summer'&&hour>=10&&hour<16&&weather==='clear';
   case 'mild-evening':return (season==='summer'||season==='autumn')&&hour>=17&&hour<23&&weather!=='rain';
   case 'firefly-dusk':return season==='summer'&&hour>=19&&hour<22&&weather!=='rain';
   case 'spring-overcast-morning':return season==='spring'&&hour>=8&&hour<12&&weather!=='clear';
   case 'dry-sand-day':return (season==='spring'||season==='summer')&&hour>=9&&hour<16&&weather==='clear';
   case 'autumn-flower-afternoon':return season==='autumn'&&hour>=12&&hour<18&&weather!=='rain';
   case 'cool-overcast-day':return (season==='spring'||season==='autumn')&&day&&weather==='cloudy';
   case 'damp-autumn-day':return season==='autumn'&&day&&weather!=='clear';
   case 'summer-afternoon':return season==='summer'&&hour>=13&&hour<18&&weather!=='rain';
   case 'cool-stream':return (season==='spring'||season==='autumn')&&hour>=6&&hour<16&&weather!=='clear';
   case 'cool-humid-dusk':return (season==='spring'||season==='autumn')&&hour>=16&&hour<22&&weather!=='clear';
   case 'autumn-dark':return season==='autumn'&&hour>=18&&hour<23&&weather!=='rain';
   case 'cool-flower-day':return (season==='spring'||season==='autumn')&&hour>=8&&hour<17&&weather!=='rain';
   case 'sunny-spring-late-morning':return season==='spring'&&hour>=9&&hour<15&&weather==='clear';
   case 'cool-morning':return (season==='spring'||season==='autumn')&&hour>=6&&hour<12&&weather!=='rain';
   case 'spring-twilight-cloud':return season==='spring'&&hour>=17&&hour<22&&weather==='cloudy';
   case 'spring-autumn-cloud-morning':return (season==='spring'||season==='autumn')&&hour>=7&&hour<12&&weather==='cloudy';
   case 'summer-rain-dawn':return season==='summer'&&hour>=6&&hour<10&&weather==='rain';
   case 'spring-summer-sun-late':return (season==='spring'||season==='summer')&&hour>=13&&hour<17&&weather==='clear';
   case 'summer-clear-afternoon':return season==='summer'&&hour>=14&&hour<18&&weather==='clear';
   case 'spring-autumn-sun-morning':return (season==='spring'||season==='autumn')&&hour>=8&&hour<12&&weather==='clear';
   case 'summer-cloud-evening':return season==='summer'&&hour>=17&&hour<22&&weather==='cloudy';
   case 'spring-clear-noon':return season==='spring'&&hour>=11&&hour<16&&weather==='clear';
  }
 });
}
export function nearbyInsect(state:IslandState,range=1):InsectSpot|null{
 const c=getConditions(state),{x,z}=state.position;
 const qualifying={flower:insectsFor('flower',c),rock:insectsFor('rock',c),tree:insectsFor('tree',c)};
 // Keep the original pool and deterministic selection on most site-days.
 // Reserve one quarter of otherwise eligible site-days for new observations.
 const pools=Object.fromEntries(Object.entries(qualifying).map(([habitat,ids])=>[habitat,{old:ids.filter(id=>!isWave9Insect(id)),new:ids.filter(isWave9Insect)}])) as Record<InsectHabitat,{old:InsectId[];new:InsectId[]}>;
 let nearest:InsectSpot|null=null;
 for(const site of getIslandForState(state).entities){
  const habitat=site.kind;
  if(habitat!=='rock'&&habitat!=='tree'&&habitat!=='flower')continue;
  if(state.insectDays[site.id]===c.day)continue;
  const distance=Math.abs(x-site.x)+Math.abs(z-site.z);
  if(distance>range||(nearest&&distance>=nearest.distance))continue;
  const {old,new:added}=pools[habitat];
  const useAdded=added.length>0&&(!old.length||((site.x*17+site.z*29+c.day)&3)===0);
  const pool=useAdded?added:old;
  if(!pool.length)continue;
  const rank=useAdded?Math.floor((site.x*31+site.z*53+c.day)/4):site.x*31+site.z*53+c.day;
  const index=((rank%pool.length)+pool.length)%pool.length;
  nearest={x:site.x,z:site.z,spotId:site.id,insect:pool[index],distance};
 }
 return nearest;
}
export function catchInsect(state:IslandState){
 const spot=nearbyInsect(state);
 if(!spot)return {code:'too-far' as const,state};
 if(!state.inventory.net)return {code:'need-net' as const,state};
 const {insect,spotId}=spot;
 if(state.inventory[insect]>=999)return {code:'full' as const,state};
 const count=Math.min(999999,(state.insectLog[insect]??0)+1);
 return {code:'caught' as const,insect,state:{...state,inventory:{...state.inventory,[insect]:state.inventory[insect]+1},
  insectLog:{...state.insectLog,[insect]:count},insectDays:{...state.insectDays,[spotId]:getConditions(state).day}}};
}
