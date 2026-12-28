import React from 'react';
import { GOODS } from './content';
import { courierShifts, dailyBundle, supplyOrder } from './life';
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
   <small>{t(['町で働く友達に1人1日1回（庭・養蜂・養鶏の収穫・加工・販売と共通）。手数料1G、時間経過なし。','Once a day per friend on duty, shared with garden/bee/hen harvests, crafting and sales. Fee 1 G, no time spent.','まちで はたらく ともだちに ひとり いちにち いっかい（にわ・はちみつ・たまごの しゅうかく・かこう・はんばいと おなじ）。1Gで すぐに はいそう。'])}</small>
   {workers.map(({person:worker,time})=>time>s.time?<small key={worker.id} data-next-shift={time}>{t(worker.name)} · {dayAt(time)>dayAt(s.time)?t(['明日','Tomorrow','あした']):t(['今日','Today','きょう'])} {hourAt(time)}:00</small>:<button type="button" key={worker.id} data-worker={worker.id}
    disabled={!s.goods[order.good]} onClick={()=>send({type:'trade',supply:true,good:order.good,sell:true,courier:worker.id})}>
     {t(worker.name)} · +{order.price-1} G
   </button>)}
   {!workers.length&&<small>{t(['同行していない町の友達が必要です。','Befriend a local who is not following you.','まちに のこる ともだちが ひつようです。'])}</small>}
  </div>
 </details>;
}

export function BundleOrder({s,t,send,atStall=false}:{s:Adventure;t:Local;send:Send;atStall?:boolean}){
 const order=dailyBundle(s);
 if(!order.unlocked||(atStall&&!order.stall))return null;
 const {id,good,extra,price,hours,claimed}=order;
 const workers=order.stall?courierShifts(s).filter(w=>w.time===s.time):[];
 const ready=s.goods[good]>0&&s.goods[extra]>0;
 const ship=(courier?:string)=>send({type:'trade',sell:true,supply:true,good,bundleId:id,courier});
 return <details data-bundle="">
  <summary>{t(['本日のセット注文','Daily bundle','きょうの セットちゅうもん'])} · {claimed?t(['納品済み','Delivered','とどけたよ']):t(GOODS[good].name)+' + '+t(GOODS[extra].name)}</summary>
  {claimed?<small>{t(['次の注文は午前0時に届きます。','New order at midnight.','つぎの ちゅうもんは ごぜん0じです。'])}</small>:
   <div className="sa-inline">
    <span>{t(order.name)} · {t(GOODS[good].name)} {s.goods[good]}/1 · {t(GOODS[extra].name)} {s.goods[extra]}/1</span>
    {!atStall&&<button type="button" data-daily-order={price} disabled={!ready} onClick={()=>ship()}>
     {t(['まとめて納品','Deliver both','まとめて とどける'])} · +{price} G · {hours}h
    </button>}
    {workers.map(({person})=><button type="button" key={person.id} data-bundle-worker={person.id} disabled={!ready} onClick={()=>ship(person.id)}>
     {t(person.name)} · +{price-1} G · 0h
    </button>)}
    {atStall&&!workers.length&&<small>{t(['配達の勤務予定を確認しよう。','Check courier hours.','はいたつの じかんを みよう。'])}</small>}
   </div>}
 </details>;
}
