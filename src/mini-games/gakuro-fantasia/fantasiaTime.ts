/** Local game minutes, independent of device time, location and the network. */
export const DAY_MINUTES=1440, MINUTES_PER_SECOND=8;
export const FANTASIA_TIME_CYCLE=DAY_MINUTES*12;
export const FANTASIA_START_MINUTE=600;
export const FANTASIA_DAWN_MINUTE=330;
export type FantasiaPhase='dawn'|'day'|'dusk'|'night';
export type FantasiaWeather='clear'|'cloudy'|'mist';
export type FantasiaSky={
 minute:number; minuteOfDay:number; phase:FantasiaPhase; weather:FantasiaWeather;
 clouds:number; mist:number;
};
const schedule:readonly FantasiaWeather[]=[
 'clear','clear','cloudy','clear','mist','cloudy','clear','mist','cloudy','clear','mist','clear',
 'clear','cloudy','mist','cloudy','mist','clear','cloudy','clear','clear','cloudy','clear','mist',
 'clear','mist','cloudy','clear','mist','clear','clear','cloudy','cloudy','clear','mist','clear',
 'clear','cloudy','mist','clear','mist','clear','cloudy','mist','cloudy','clear','clear','clear',
];
const cloudCover={clear:.27,cloudy:.78,mist:.62};
const mistDensity={clear:0,cloudy:.15,mist:.9};
const smooth=(t:number)=>t*t*(3-2*t);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function validFantasiaMinute(value:unknown):value is number {
 return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<FANTASIA_TIME_CYCLE;
}
export function advanceFantasiaTime(minute:number,dt:number){
 return (minute+Math.max(0,Math.min(dt||0,.05))*MINUTES_PER_SECOND)%FANTASIA_TIME_CYCLE;
}
export function fantasiaSky(minute:number):FantasiaSky {
 const day=minute%DAY_MINUTES, phase=day<FANTASIA_DAWN_MINUTE||day>=1240?'night':day<450?'dawn':day<1065?'day':'dusk';
 const segment=Math.floor(minute/360);
 const weather=schedule[segment],prior=schedule[(segment+schedule.length-1)%schedule.length];
 const blend=smooth(Math.min(1,(minute%360)/55));
 return {minute,minuteOfDay:day,phase,weather,clouds:mix(cloudCover[prior],cloudCover[weather],blend),
  mist:mix(mistDensity[prior],mistDensity[weather],blend)};
}
export function fantasiaClockText(minute:number){
 const m=Math.floor(minute%DAY_MINUTES);
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
