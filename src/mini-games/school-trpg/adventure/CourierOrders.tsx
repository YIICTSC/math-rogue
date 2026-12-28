import React from 'react';
import { GOODS } from './content';
import { courierShifts, supplyOrder } from './life';
import { dayAt, hourAt } from './world';
import type { Adventure } from './state';
import type { Local, Send } from './ui';

export function CourierOrders({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const order=supplyOrder(s);
 if(!order.stall||!order.unlocked)return null;
 const workers=courierShifts(s);
 return <details data-dispatch="">
  <summary>{t(['露店から配達を頼む','Dispatch from stall','みせから はいたつを たのむ'])} · {workers.filter(w=>w.time===s.time).length}/{workers.length}</summary>
  <div className="sa-inline">
   <span>{t(order.name)} · {t(GOODS[order.good].name)} {s.goods[order.good]}/1</span>
   <small>{t(['町で働く友達に1人1日1回。手数料1G、時間経過なし。','Once a day per friend on duty. Fee 1 G, no time spent.','まちで はたらく ともだちに ひとり いちにち いっかい。1Gで すぐに はいそう。'])}</small>
   {workers.map(({person:worker,time})=>time>s.time?<small key={worker.id} data-next-shift={time}>{t(worker.name)} · {dayAt(time)>dayAt(s.time)?t(['明日','Tomorrow','あした']):t(['今日','Today','きょう'])} {hourAt(time)}:00</small>:<button type="button" key={worker.id} data-worker={worker.id}
    disabled={!s.goods[order.good]} onClick={()=>send({type:'trade',supply:true,good:order.good,sell:true,courier:worker.id})}>
     {t(worker.name)} · +{order.price-1} G
   </button>)}
   {!workers.length&&<small>{t(['同行していない町の友達が必要です。','Befriend a local who is not following you.','まちに のこる ともだちが ひつようです。'])}</small>}
  </div>
 </details>;
}
