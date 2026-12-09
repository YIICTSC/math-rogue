import {useEffect,useState} from 'react';
import {DISH_CATALOG} from './farmCatalog';
import type {IslandPoint,IslandState} from './engine';
import {HOTEL_GUESTS,HOTEL_STAFF} from './islandHotelData';
import {hotelCafeOffer,nearHotelCafeGuest,type HotelTastingResult} from './islandHotelCafeTasting';
import type {HotelTastingGuest} from './islandHotelCafeTastingData';
import type {HotelSightseeingMoment} from './islandHotelSightseeing';

export type HotelTastingHandler=(point:IslandPoint,guest:HotelTastingGuest,key:string)=>HotelTastingResult;
export function IslandHotelCafeTasting({state,moment,point,paused,lang,onServe}:{state:IslandState;moment:HotelSightseeingMoment;point:IslandPoint;paused:boolean;lang:0|1|2;onServe:(key:string)=>HotelTastingResult}){
 const [confirm,C]=useState<string>(),[result,R]=useState<HotelTastingResult>();
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const offer=hotelCafeOffer(state,moment.guest),near=nearHotelCafeGuest(point),isSeated=moment.phase==='visiting';
 const key=offer?.key;
 useEffect(()=>{if(!near||!isSeated||paused)C(undefined);},[near,isSeated,paused]);
 useEffect(()=>{C(undefined);},[key]);
 if(!offer)return null;
 const ready=isSeated&&offer.open&&!offer.served&&!paused&&near&&offer.stock>=1;
 const dish=DISH_CATALOG[offer.dish].names[lang],guest=HOTEL_GUESTS[moment.guest].name[lang],staff=state.hotel?HOTEL_STAFF[state.hotel.staff].label[lang]:undefined;
 return <section className="island-hotel island-hotel-tasting" data-hotel-cafe-guest={moment.phase}>
  <h3>{L('ホテルのお客さまの試食','Tasting for a hotel guest','ホテルの おきゃくさんの ししょく')}</h3>
  <p><b>{guest}</b> · {dish} · {L('持ち物','In your bag','もちもの')} {offer.stock}</p>
  <p>{staff} · {L('今日の喫茶メニューから1皿を試食に。通常の注文とは別で、島コインは動きません。','Offer one serving from today’s café menu. This is separate from normal orders, with no coin transaction.','きょうの メニューから 1さら。いつもの ちゅうもんとは べつで、コインは かわらないよ。')}</p>
  {offer.served?<p data-hotel-tasting-served>{L('今日の試食を記録しました。','Today’s tasting is recorded.','きょうの ししょくを きろくしたよ。')}</p>:!near?
   <p>{L('お客さまの席の隣まで歩こう。','Walk up to the guest’s table.','おきゃくさんの せきの となりまで あるこう。')}</p>:
   !isSeated?<p>{L('席に着いてから渡せます。','Wait until the guest is at the table.','すわってから わたそう。')}</p>:
   offer.stock<1?<p>{L('この料理を1皿作って持ってきてね。','Prepare one serving first.','さきに この りょうりを 1さら つくろう。')}</p>:
   confirm!==key?<button type="button" data-hotel-tasting-review disabled={!ready} onClick={()=>{R(undefined);C(key);}}>{L('試食を提案する','Offer a tasting','ししょくを すすめる')}</button>:
   <div>
    <p>{L('持ち物の料理を1皿使います。','This uses one serving from your bag.','もちものの りょうりを 1さら つかうよ。')}</p>
    <button type="button" data-hotel-tasting-confirm disabled={!ready} onClick={()=>{if(!confirm||!ready)return;const r=onServe(confirm);R(r);if(r!=='save-failed')C(undefined);}}>{L('1皿を渡す','Give one serving','1さら わたす')}</button>
    <button type="button" data-hotel-tasting-cancel onClick={()=>C(undefined)}>{L('やめる','Cancel','やめる')}</button>
   </div>}
  {result&&<p role="status" data-hotel-tasting-result={result}>{result==='done'?L('試食と感想をホテルの記録に残しました。','Saved the tasting and feedback in the hotel log.','ししょくと かんそうを ホテルに きろくしたよ。'):L('渡せませんでした。料理は減っていません。','Could not serve. Your food is unchanged.','わたせなかったよ。りょうりは へっていないよ。')}</p>}
 </section>;
}
