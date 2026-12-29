import React from 'react';
import {Hammer,Home,MapPin,ArrowLeft} from 'lucide-react';
import {addressKey,townAt} from './world';
import {cityLandReady,cityLandPrice,cityDwelling,cityHomeBuilt} from './cityProperty';
import {HomeVisitPanel} from './HomeVisitPanel';
import {HomeLodgingPanel} from './HomeLodgingPanel';
import {HomeShopPanel} from './HomeShopPanel';
import {PlotBuilder} from './PlotBuilder';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

export function CityPropertyPanel({s,t,send,close}:{s:Adventure;t:Local;send:Send;close:()=>void}){
 const estate=cityDwelling(s),built=cityHomeBuilt(s),town=addressKey(s.location),price=cityLandPrice(s);
 return <section className="sa-panel sa-city-property" data-city-property={estate?built?'home':'owned':'available'} data-city-property-town={town} style={{display:'flex',flexDirection:'column',minHeight:0,flex:'1 1 auto',overflow:'hidden',padding:6,gap:5}}>
  <div className="sa-section-row" style={{flexWrap:'wrap',flex:'0 0 auto',marginBottom:3}}>
   <strong><MapPin size={18}/> {t(townAt(s.location).name)} · {t(['住宅用地','Residential lot','じゅうたく ようち'])}</strong>
   <button type="button" data-city-property-back="" onClick={close}><ArrowLeft size={16}/>{t(['市街へ戻る','Back to city','まちへ もどる'])}</button>
  </div>
  <div data-city-property-body="" style={{minHeight:0,flex:'1 1 auto',overflow:'auto',overscrollBehavior:'contain'}}>
  {!estate?<article className="sa-panel">
   <h2><Home size={18}/>{t(['売地：土地の利権','For sale: land rights','うりち：とちの りけん'])}</h2>
   <p>{t(['この町の土地を一度購入すると、5×5の自由な建築区画を永続的に使えます。資材を集めて、床・壁・扉・家具を組み合わせて自分の家を建築できます。別の町の土地とは独立しています。','Buy this town’s 5×5 plot once and keep it permanently. Gather materials to build your own floors, walls, doors and furnishings. Each town has its own property.','この まちの 5×5 の とちを かって、ゆかや かべを つくろう。ほかの まちの とちとは べつだよ。'])}</p>
   <p className="sa-hint">{t(['所持金','Gold','おかね'])} {s.gold} G · {t(['購入価格','Price','ねだん'])} {price} G</p>
   <button type="button" className="sa-primary" data-city-land-buy="" disabled={!cityLandReady(s)} onClick={()=>send({type:'city-land-buy',town,revision:s.revision,quote:price})}>
    <Home size={17}/>{t(['土地の利権を購入','Buy land rights','とちの りけんを かう'])} · {price} G
   </button>
  </article>:<>
   <div className="sa-inline" role="status" style={{justifyContent:'space-between',gap:6,flexWrap:'wrap'}}>
    <strong><Hammer size={17}/> {t(built?['自宅','Your home','じぶんの いえ']:['所有地・建築中','Owned land · building','じぶんの とち・けんちくちゅう'])}</strong>
    <small>{t(['購入済み：再訪時の料金なし','Owned: free to revisit','こうにゅうずみ：もう はらわなくて いい'])}</small>
   </div>
   {!built&&<p className="sa-hint">{t(['囲い壁・扉を設置して屋根のある部屋を完成させると、市街にも家が表示されます。','Complete a roofed room with walls and doors to reveal your house in the city.','かべや とびらで へやを つくると、まちにも いえが でるよ。'])}</p>}
   {built&&<><HomeVisitPanel s={s} home={estate} t={t} send={send}/><HomeLodgingPanel s={s} home={estate} t={t} send={send}/><HomeShopPanel s={s} home={estate} t={t} send={send}/></>}
   <PlotBuilder key={town} home={estate} s={s} t={t} send={send}/>
   {built&&<div className="sa-inline"><button type="button" onClick={()=>send({type:'rest',rest:'home'})}>{t(['家で眠る','Sleep at home','いえで ねむる'])}</button><button type="button" data-town-wait-hour="" onClick={()=>send({type:'town-wait-hour',revision:s.revision})}>{t(['1時間待つ（回復なし）','Wait one hour (no recovery)','1じかん まつ（かいふくなし）'])}</button></div>}
  </>}
  </div>
 </section>;
}
