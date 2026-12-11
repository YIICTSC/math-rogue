import './islandTownOuting.css';
import {useEffect,useState} from 'react';
import {Check,MapPin} from 'lucide-react';
import {nearTownOuting,townOuting,type OutingResult,type OutingVenue} from './islandTownOutingActions';
import {TOWN_IDEAS,TOWN_OUTING_STOPS,TOWN_SEASONS} from './islandTownHallData';
import type {IslandPoint,IslandState} from './engine';

export type OutingAction=(p:IslandPoint,key:string)=>OutingResult;
type Plan=NonNullable<ReturnType<typeof townOuting>>;
const colors=['#e79bad','#e5b856','#df8d65','#9ecadb'];
export const outingColor=(plan:Plan)=>colors[TOWN_SEASONS.indexOf(plan.season)];

export function OutingMarker({plan,tile}:{plan:Plan|undefined;tile:number}){
 if(!plan?.open||!plan.spot)return null;
 const {x,z}=plan.spot.point;
 return <g transform={`translate(${(x+.5)*tile} ${(z+.5)*tile})`} data-town-outing-marker>
   <circle r={tile*.34} fill={outingColor(plan)} stroke="#fff7df" strokeWidth="3"/>
   <text y={tile*.13} textAnchor="middle" fill="#382a46" fontWeight="800" fontSize={tile*.39}>{plan.spot.mark}</text>
 </g>;
}
export function IslandTownOuting({state,venue,point,paused,lang,onAction,play}:{
 state:IslandState;venue:OutingVenue;point:IslandPoint;paused:boolean;lang:0|1|2;
 onAction:OutingAction;play?:(index:0|1|2)=>void;
}){
 const plan=townOuting(state,venue),[notice,setNotice]=useState<OutingResult>();
 const slot=plan?.key.slice(0,plan.key.lastIndexOf(':'));
 useEffect(()=>setNotice(undefined),[slot]);
 if(!plan)return null;
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const near=plan.spot&&nearTownOuting(point,plan.spot.point,venue);
 const messages:Partial<Record<OutingResult,string>>={
  step:L('記録しました。次のしるしへ進もう。','Stamp saved. Follow the next marker.','きろく したよ。つぎの しるしへ。'),
  far:L('しるしの近くまで歩いてね。','Walk closer to the marker.','しるしの そばまで あるこう。'),
  'save-failed':L('保存できませんでした。もう一度試せます。','Could not save. You can try again.','ほぞん できなかったよ。もういちど ためせるよ。'),
  stale:L('記録が変わりました。島を開き直してください。','The record changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'),
  closed:L('開館中に参加できます。','Join during opening hours.','あいて いる ときに できるよ。'),
 };
 return <article className="island-dino-card island-town-outing" data-town-outing={plan.idea} data-town-outing-count={plan.count}>
  <h3>{TOWN_IDEAS[plan.idea][TOWN_SEASONS.indexOf(plan.season)][lang]} <b>{plan.count}/{TOWN_OUTING_STOPS}</b></h3>
  <p>{plan.detail[lang]}</p>
  {!plan.spot?<p data-town-outing-complete><Check size={16}/>{L('季節の思い出を記録しました。','Seasonal memory saved.','きせつの おもいでを きろくしたよ。')}</p>
   :!plan.open?<p>{messages.closed}</p>:<>
    <p><MapPin size={16}/>{near?L('しるしに着きました。','You reached the marker.','しるしに ついたよ。'):L('色つきのしるしまで歩こう。','Walk up to the colored marker.','いろの しるしまで あるこう。')} <strong>{plan.spot.mark}</strong></p>
    <button type="button" className="island-primary" data-town-outing-step={plan.count} disabled={paused||!near} onClick={()=>{
     const result=onAction(point,plan.key);setNotice(result);
     if((result==='step'||result==='finished')&&plan.idea==='music')play?.(plan.count as 0|1|2);
    }}>{plan.spot.label[lang]}</button>
   </>}
  {notice&&messages[notice]&&<p role="status" data-town-outing-result={notice}>{messages[notice]}</p>}
 </article>;
}
