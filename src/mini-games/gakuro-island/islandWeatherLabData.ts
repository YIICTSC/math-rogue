import type {Weather} from './engine';
export const LAB='facility-weather-lab' as const;
export const LAB_NAME=['雲見気象研究所','Cloudwatch Weather Lab','くもみ きしょう けんきゅうじょ'] as const;
export const LAB_LOTS=[[13,-4],[11,-5],[14,3],[12,-4],[13,3],[11,4],[6,-5],[13,-3],[10,-5],[12,2],[4,4],[7,4],[3,-4],[5,-3],[7,3],[14,2],[2,3]] as const;
export type WeatherLabSite=number|'deferred';
export const validWeatherLabSite=(x:unknown):x is WeatherLabSite=>x==='deferred'||typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<LAB_LOTS.length;
export const LAB_WEATHERS=['clear','cloudy','rain','snow'] as const satisfies readonly Weather[];
export const LAB_LABELS={
 clear:['晴れ','Clear','はれ'],cloudy:['くもり','Cloudy','くもり'],rain:['雨','Rain','あめ'],snow:['雪','Snow','ゆき'],
} as const;
export const LAB_SLUGS=['sky','wind','rain'] as const;
export type LabStation=typeof LAB_SLUGS[number];
export const LAB_STATIONS=[
 {id:'sky',x:1,z:2,label:['空の窓','Sky window','そらの まど']},
 {id:'wind',x:3,z:2,label:['風向計','Wind vane','ふうこうけい']},
 {id:'rain',x:5,z:2,label:['雨量計','Rain gauge','うりょうけい']},
] as const;
export type LabReading={day:number;block:number;weather:Weather;wind:number;rain:number};
export type WeatherLabLog={version:1;readings:LabReading[]};
export const sameWeatherLabLog=(a:WeatherLabLog|undefined,b:WeatherLabLog|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const isWeather=(x:unknown):x is Weather=>LAB_WEATHERS.some(w=>w===x);
const digit=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=max;
export function parseWeatherLabLog(raw:unknown):WeatherLabLog|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const {version,readings} =raw as Record<string,unknown>;
 if(version!==1||!Array.isArray(readings)||readings.length>8)return;
 const clean:LabReading[]=[];let last=0;
 for(const x of readings){
  if(!x||typeof x!=='object'||Array.isArray(x))return;
  const {day,block,weather,wind,rain}=x as Record<string,unknown>;
  if(!digit(day,last+1,100000000)||!digit(block,0,5)||!isWeather(weather)||!digit(wind,0,3)||!digit(rain,0,9))return;
  if(weather==='rain'?(rain===0):rain!==0)return;
  clean.push({day,block,weather,wind,rain});last=day;
 }
 return {version:1,readings:clean};
}
