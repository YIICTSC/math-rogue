import {useEffect,useState} from 'react';
import {HOTEL_GUESTS} from './islandHotelData';
import {islandVisitorPalette} from './islandVisitorVisual';
import {hotelSightseeingMinute,sampleHotelSightseeing,type HotelSightseeingPlan,type HotelSightseeingMoment,type HotelSightseeingVenue} from './islandHotelSightseeing';
import {nearParkSite} from './islandParkActions';
import {movementCell} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';

export function useHotelFacilitySightseeing(s:IslandState,plan:HotelSightseeingPlan|undefined,paused:boolean,venue:HotelSightseeingVenue){
 const [,render]=useState(0);
 const m=sampleHotelSightseeing(plan,hotelSightseeingMinute(s));
 const onTheMove=m?.zone===venue&&m.pose.moving;
 useEffect(()=>{
  if(!onTheMove||paused)return;
  const id=window.setInterval(()=>{if(!document.hidden)render(n=>n+1);},220);
  return ()=>clearInterval(id);
 },[onTheMove,paused]);
 return m?.zone===venue?m:undefined;
}
export function useHotelParkSightseeing(s:IslandState,plan:HotelSightseeingPlan|undefined,paused:boolean){
 return useHotelFacilitySightseeing(s,plan,paused,'park');
}
export function IslandHotelSightseeingPin({moment:{pose},tile=48}:{moment:HotelSightseeingMoment;tile?:number}){
 const paint=islandVisitorPalette[pose.id],p=pose.position;
 return <g transform={`translate(${(p.x+.5)*tile} ${(p.z+.5)*tile})`} data-hotel-sightseer-map={pose.id} aria-hidden="true">
  <ellipse cy="10" rx="10" ry="5" fill="#354c42" opacity=".35"/>
  <circle r="10" fill={paint.coat} stroke="#fff7db" strokeWidth="2"/>
  <circle cy="-8" r="6" fill={paint.skin} stroke={paint.trim} strokeWidth="1.3"/>
 </g>;
}
export function IslandHotelSightseeingPanel({moment,point,lang,paused}:{moment:HotelSightseeingMoment;point:IslandPoint;lang:0|1|2;paused:boolean}){
 const [shown,S]=useState(false),guest=HOTEL_GUESTS[moment.guest],L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const nearby=nearParkSite(point,movementCell(moment.pose.position));
 useEffect(()=>{if(!nearby)S(false);},[nearby]);
 return <section className="island-hotel" data-hotel-sightseer={moment.phase} aria-label={L('公園に来た宿泊客','Hotel guest visiting the park','こうえんに きた おきゃくさん')}>
  <p><strong>{guest.name[lang]}</strong> · {moment.phase==='arriving'?L('公園に着いたところ','Just arrived at the park','こうえんに ついたところ'):moment.phase==='leaving'?L('ホテルへ戻るところ','Heading back to the hotel','ホテルへ もどるところ'):L('池のそばでひと休み','Resting by the pond','いけの そばで ひとやすみ')}</p>
  <button type="button" data-hotel-sightseer-talk disabled={paused||!nearby} onClick={()=>S(v=>!v)}>{L('話しかける','Say hello','はなしかける')}</button>
  {shown&&nearby&&<p role="status" data-hotel-sightseer-line>{moment.phase==='leaving'?
   L('そろそろホテルへ戻るね。また話そう。','I’m heading back to the hotel. See you later.','そろそろ ホテルへ もどるね。また おはなししよう。'):
   L('ホテルから歩いてきたよ。池の水がきらきらしてきれいだね。','I walked here from the hotel. The pond sparkles in the light.','ホテルから あるいてきたよ。いけの みずが きらきらして きれいだね。')}</p>}
 </section>;
}
