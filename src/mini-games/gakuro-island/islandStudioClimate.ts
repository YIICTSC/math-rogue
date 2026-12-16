import {STUDIO_OPTIONS,type StudioPlan} from './islandDesignStudio.ts';
const SKY=['#d7efec','#f1b4a3','#384465'];
const SEASON_FOLIAGE=['#ebb5c8','#75b482','#d7945d','#d6edf1'];
const EARTH=['#9cb982','#7bb48e','#be9f73','#e2edef'];
const CLOUD=['#a4c0ce','#ac8f9a','#65768f'];
export function studioClimate({season,time,weather,site}:StudioPlan['options']){
 return {
  sky:weather===1?CLOUD[time]:SKY[time],
  foliage:SEASON_FOLIAGE[season],
  ground:site===1&&season!==3?'#84bcce':EARTH[season],
  sun:time===2?'#f8edd4':time===1?'#ffe3a3':'#fff5c3',
  drops:weather===1?'#c6e7eb':'#fff',
  precipitation:weather===1?'rain':weather===2?'snow':'clear',
  brightness:[2,1.65,.70][time]*(weather===1?.78:1),
 } as const;
}
export function studioClimateLabels(plan:StudioPlan,lang:0|1|2){
 const {season,time,weather}=plan.options;
 return [STUDIO_OPTIONS.season[season][lang],STUDIO_OPTIONS.time[time][lang],STUDIO_OPTIONS.weather[weather][lang]];
}
