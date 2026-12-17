import type {FantasiaPosition,FantasiaSnapshot} from './fantasiaScene';
import type {FantasiaRegion} from './fantasiaRegions';
import {DAY_MINUTES,FANTASIA_TIME_CYCLE,validFantasiaMinute} from './fantasiaTime';

export const TRANSIT_FARE=8;
export const TRANSIT_TRAVEL_MINUTES=35;
const timetable=[360,480,600,720,840,960,1080,1200,1320] as const;
export const TRANSIT_STOPS={
  heartland:{x:-12,z:-30},
  'salt-marsh':{x:5,z:19},
} as const;
type StopRegion=keyof typeof TRANSIT_STOPS;
export function transitStop(region:FantasiaRegion) {
  return region==='heartland'||region==='salt-marsh'?TRANSIT_STOPS[region]:null;
}
export function nearTransit(region:FantasiaRegion,s:FantasiaSnapshot) {
  const p=transitStop(region);
  return Boolean(p&&s.grounded&&!s.mounted&&Math.hypot(s.position.x-p.x,s.position.z-p.z)<=2.35);
}
export function transitQuote(region:FantasiaRegion, minute:number) {
  if((region!=='heartland'&&region!=='salt-marsh')||!validFantasiaMinute(minute))return null;
  const destination:StopRegion=region==='heartland'?'salt-marsh':'heartland';
  const local=minute%DAY_MINUTES;
  const day=minute-local;
  const next=timetable.find(t=>t>=local)??DAY_MINUTES+timetable[0];
  const later=day+next;
  const stop=TRANSIT_STOPS[destination];
  const position:FantasiaPosition={x:stop.x,z:stop.z+1.4,yaw:Math.PI,pitch:-.1};
  return {destination,position,departure:later%FANTASIA_TIME_CYCLE,arrival:(later+TRANSIT_TRAVEL_MINUTES)%FANTASIA_TIME_CYCLE,wait:Math.ceil(later-minute),tomorrow:next>=DAY_MINUTES};
}
