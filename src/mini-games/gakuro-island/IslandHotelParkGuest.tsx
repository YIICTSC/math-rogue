import {useState} from 'react';
import {HOTEL_GUESTS,HOTEL_THEMES} from './islandHotelData';
import {HOTEL_PARK_MEETING,type HotelParkResult,type ParkTourGuest} from './islandHotelParkTour';
import {nearParkSite} from './islandParkActions';
import type {IslandPoint} from './engine';

export function IslandHotelParkPin({guest}:{guest:ParkTourGuest}){
 const p=HOTEL_PARK_MEETING;
 return <g transform={`translate(${p.x*48+24} ${p.z*48+24})`} data-hotel-park-guest-map={guest} aria-hidden="true">
  <ellipse cy="10" rx="10" ry="5" fill="#354c42" opacity=".35"/>
  <circle r="11" fill={HOTEL_THEMES[HOTEL_GUESTS[guest].theme].color} stroke="#fff7db" strokeWidth="2"/>
  <circle cy="-8" r="6" fill="#e9b48b" stroke="#624f3e" strokeWidth="1.4"/>
 </g>;
}
export function IslandHotelParkGuest({guest,point,paused,lang,onVisit}:{guest:ParkTourGuest;point:IslandPoint;paused:boolean;lang:0|1|2;onVisit:()=>HotelParkResult}){
 const [result,R]=useState<HotelParkResult>();
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 return <section className="island-hotel" data-hotel-park-visit>
  <b>{HOTEL_GUESTS[guest].name[lang]} · {L('公園の散策','Park visit','こうえんの さんぽ')}</b>
  <p>{L('池のそばの小道まで歩いて、景色について話そう。','Walk to the path by the pond and talk about the park.','いけの そばの こみちまで あるいて、おはなし しよう。')}</p>
  <button type="button" data-hotel-park-complete disabled={paused||result==='done'||!nearParkSite(point,HOTEL_PARK_MEETING)} onClick={()=>R(onVisit())}>
   {L('公園の景色について話す','Talk about the park','こうえんの けしきについて はなす')}
  </button>
  {result&&<p role="status" data-hotel-park-result={result}>{result==='done'?L('公園の散策をホテルの記録に残しました。','Saved this park visit in the hotel log.','こうえんの さんぽを きろくしたよ。'):L('散策を記録できませんでした。','The park visit was not saved.','さんぽを きろく できなかったよ。')}</p>}
 </section>;
}
