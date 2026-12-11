import {getConditions,getIslandForState,type IslandState,type IslandPoint,type IslandConditions} from './engine';
import {INSECT_IDS,INSECTS,isWave9Insect,isWave10Insect,isWave11Insect,isWave14Insect,isWave15Insect,isWave16Insect,isWave17Insect,isWave18Insect,type InsectHabitat,type InsectId} from './insectCatalog';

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
   case 'beetle-cloudy-autumn-morning':return season==='autumn'&&hour>=8&&hour<12&&weather==='cloudy';
   case 'rove-damp-spring-dusk':return season==='spring'&&hour>=16&&hour<20&&weather==='rain';
   case 'katydid-clear-autumn-dusk':return season==='autumn'&&hour>=17&&hour<22&&weather==='clear';
   case 'beefly-spring-before-noon':return season==='spring'&&hour>=8&&hour<12&&weather==='clear';
   case 'fritillary-clear-autumn-afternoon':return season==='autumn'&&hour>=12&&hour<17&&weather==='clear';
   case 'fairymoth-spring-cloud-afternoon':return season==='spring'&&hour>=13&&hour<17&&weather==='cloudy';
   case 'treecricket-clear-autumn-night':return season==='autumn'&&hour>=19&&hour<23&&weather==='clear';
   case 'weevil-summer-cloud-morning':return season==='summer'&&hour>=8&&hour<12&&weather==='cloudy';
   case 'termite-spring-damp-morning':return season==='spring'&&hour>=7&&hour<11&&weather==='rain';
   case 'pygmy-cloud-dawn-autumn':return season==='autumn'&&hour>=6&&hour<10&&weather==='cloudy';
   case 'bombardier-summer-rain-night':return season==='summer'&&hour>=19&&hour<23&&weather==='rain';
   case 'carpenter-sunny-summer-noon':return season==='summer'&&hour>=11&&hour<15&&weather==='clear';
   case 'tailedblue-fine-spring-midday':return season==='spring'&&hour>=10&&hour<15&&weather==='clear';
   case 'flowerbug-cloudy-summer-morning':return season==='summer'&&hour>=8&&hour<12&&weather==='cloudy';
   case 'spittlebug-damp-autumn-dawn':return season==='autumn'&&hour>=7&&hour<11&&weather==='rain';
   case 'leafinsect-cloudy-summer-night':return season==='summer'&&hour>=18&&hour<23&&weather==='cloudy';
   case 'waterstrider-calm-summer-morning':return season==='summer'&&hour>=8&&hour<12&&weather==='clear';
   case 'whirligig-autumn-cloud-afternoon':return season==='autumn'&&hour>=13&&hour<17&&weather==='cloudy';
   case 'caddis-spring-damp-afternoon':return season==='spring'&&hour>=12&&hour<16&&(weather==='rain'||weather==='cloudy');
   case 'orchidmantis-summer-cloud-afternoon':return season==='summer'&&hour>=13&&hour<17&&weather==='cloudy';
   case 'damselfly-spring-clear-afternoon':return season==='spring'&&hour>=13&&hour<17&&weather==='clear';
   case 'mantidfly-autumn-clear-morning':return season==='autumn'&&hour>=9&&hour<12&&weather==='clear';
   case 'scale-autumn-cloud-noon':return season==='autumn'&&hour>=11&&hour<15&&weather==='cloudy';
   case 'dobsonfly-summer-cloud-night':return season==='summer'&&hour>=20&&hour<24&&weather==='cloudy';
   case 'shorebug-summer-cloud-morning':return season==='summer'&&hour>=7&&hour<12&&weather==='cloudy';
   case 'waterscorpion-autumn-cloud-noon':return season==='autumn'&&hour>=11&&hour<16&&weather==='cloudy';
   case 'waterpenny-spring-damp-afternoon':return season==='spring'&&hour>=13&&hour<17&&(weather==='rain'||weather==='cloudy');
   case 'paperwasp-summer-clear-afternoon':return season==='summer'&&hour>=13&&hour<18&&weather==='clear';
   case 'vinehawk-autumn-cloud-morning':return season==='autumn'&&hour>=7&&hour<11&&weather==='cloudy';
   case 'carder-spring-clear-morning':return season==='spring'&&hour>=8&&hour<12&&weather==='clear';
   case 'barklouse-summer-damp-morning':return season==='summer'&&hour>=8&&hour<12&&(weather==='rain'||weather==='cloudy');
   case 'clickbeetle-autumn-cloud-evening':return season==='autumn'&&hour>=17&&hour<22&&weather==='cloudy';
   case 'backswimmer-summer-clear-noon':return season==='summer'&&hour>=11&&hour<16&&weather==='clear';
   case 'scavenger-autumn-damp-dawn':return season==='autumn'&&hour>=6&&hour<10&&(weather==='rain'||weather==='cloudy');
   case 'winglessroach-summer-cloud-dusk':return season==='summer'&&hour>=17&&hour<22&&weather==='cloudy';
   case 'skipper-autumn-clear-morning':return season==='autumn'&&hour>=9&&hour<13&&weather==='clear';
   case 'blister-summer-clear-dawn':return season==='summer'&&hour>=7&&hour<11&&weather==='clear';
   case 'cruciferbug-autumn-cloud-noon':return season==='autumn'&&hour>=10&&hour<15&&weather==='cloudy';
   case 'featherwing-spring-damp-morning':return season==='spring'&&hour>=8&&hour<12&&(weather==='rain'||weather==='cloudy');
   case 'sapbeetle-summer-cloud-noon':return season==='summer'&&hour>=11&&hour<15&&weather==='cloudy';
   case 'diving-summer-damp-dawn':return season==='summer'&&hour>=6&&hour<10&&(weather==='rain'||weather==='cloudy');
   case 'wriggler-autumn-damp-afternoon':return season==='autumn'&&hour>=12&&hour<17&&(weather==='rain'||weather==='cloudy');
   case 'tumbling-spring-clear-noon':return season==='spring'&&hour>=11&&hour<15&&weather==='clear';
   case 'handmaiden-summer-cloud-afternoon':return season==='summer'&&hour>=12&&hour<17&&weather==='cloudy';
   case 'caseleaf-autumn-clear-noon':return season==='autumn'&&hour>=10&&hour<15&&weather==='clear';
   case 'barkbeetle-spring-damp-dusk':return season==='spring'&&hour>=16&&hour<21&&(weather==='rain'||weather==='cloudy');
   case 'giantwater-summer-damp-evening':return season==='summer'&&hour>=17&&hour<22&&(weather==='rain'||weather==='cloudy');
   case 'boatman-autumn-damp-noon':return season==='autumn'&&hour>=10&&hour<15&&(weather==='rain'||weather==='cloudy');
   case 'greenbottle-summer-clear-noon':return season==='summer'&&hour>=11&&hour<16&&weather==='clear';
   case 'chalcid-spring-cloud-afternoon':return season==='spring'&&hour>=12&&hour<17&&weather==='cloudy';
   case 'horntail-autumn-clear-afternoon':return season==='autumn'&&hour>=13&&hour<17&&weather==='clear';
   case 'cicadamoth-summer-cloud-morning':return season==='summer'&&hour>=8&&hour<12&&weather==='cloudy';
  }
 });
}
export function nearbyInsect(state:IslandState,range=1):InsectSpot|null{
 const c=getConditions(state),{x,z}=state.position;
 const qualifying={flower:insectsFor('flower',c),rock:insectsFor('rock',c),tree:insectsFor('tree',c)};
 // Keep the original pool and deterministic selection on most site-days.
 // Reserve one quarter for the earlier expansion and one separate site-day out of eight for the latest.
 const pools=Object.fromEntries(Object.entries(qualifying).map(([habitat,ids])=>[habitat,{
  old:ids.filter(id=>!isWave9Insect(id)&&!isWave10Insect(id)&&!isWave11Insect(id)&&!isWave14Insect(id)&&!isWave15Insect(id)&&!isWave16Insect(id)&&!isWave17Insect(id)&&!isWave18Insect(id)),new:ids.filter(isWave9Insect),latest:ids.filter(isWave10Insect),expedition:ids.filter(isWave11Insect),study:ids.filter(isWave14Insect),survey:ids.filter(isWave15Insect),canopy:ids.filter(isWave16Insect),gallery:ids.filter(isWave17Insect),finalists:ids.filter(isWave18Insect),
 }])) as Record<InsectHabitat,{old:InsectId[];new:InsectId[];latest:InsectId[];expedition:InsectId[];study:InsectId[];survey:InsectId[];canopy:InsectId[];gallery:InsectId[];finalists:InsectId[]}>;
 let nearest:InsectSpot|null=null;
 for(const site of getIslandForState(state).entities){
  const habitat=site.kind;
  if(habitat!=='rock'&&habitat!=='tree'&&habitat!=='flower')continue;
  if(state.insectDays[site.id]===c.day)continue;
  const distance=Math.abs(x-site.x)+Math.abs(z-site.z);
  if(distance>range||(nearest&&distance>=nearest.distance))continue;
  const {old,new:added,latest,expedition,study,survey,canopy,gallery,finalists}=pools[habitat];
  const beat=site.x*17+site.z*29+c.day;
  const useAdded=added.length>0&&(!old.length||(beat&3)===0);
  const useLatest=latest.length>0&&(!old.length&&!added.length||!useAdded&&(beat&7)===2);
  // Use a disjoint date residue for the expedition set, never an earlier expansion slot.
  const useExpedition=expedition.length>0&&(!old.length&&!added.length&&!latest.length||!useAdded&&!useLatest&&(beat&15)===6);
  // One disjoint site-day residue, after every earlier expansion pool.
  const useStudy=study.length>0&&!useAdded&&!useLatest&&!useExpedition&&(beat&15)===14;
  const useSurvey=survey.length>0&&!useAdded&&!useLatest&&!useExpedition&&!useStudy&&(beat&15)===9;
  const useCanopy=canopy.length>0&&!useAdded&&!useLatest&&!useExpedition&&!useStudy&&!useSurvey&&(beat&15)===13;
  const useGallery=gallery.length>0&&!useAdded&&!useLatest&&!useExpedition&&!useStudy&&!useSurvey&&!useCanopy&&(beat&15)===11;
  const useFinal=finalists.length>0&&!useAdded&&!useLatest&&!useExpedition&&!useStudy&&!useSurvey&&!useCanopy&&!useGallery&&(beat&15)===7;
  const pool=useFinal?finalists:useGallery?gallery:useCanopy?canopy:useSurvey?survey:useStudy?study:useExpedition?expedition:useLatest?latest:useAdded?added:old;
  if(!pool.length)continue;
  const rawRank=site.x*31+site.z*53+c.day;
  const rank=useFinal?Math.floor(rawRank/16):useGallery?Math.floor(rawRank/16):useCanopy?Math.floor(rawRank/16):useSurvey?Math.floor(rawRank/16):useStudy?Math.floor(rawRank/16):useExpedition?Math.floor(rawRank/16):useLatest?Math.floor(rawRank/8):useAdded?Math.floor(rawRank/4):rawRank;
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
