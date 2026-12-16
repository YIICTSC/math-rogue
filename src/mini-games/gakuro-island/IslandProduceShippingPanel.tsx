import {useState} from 'react';
import {Package,RotateCcw} from 'lucide-react';
import {CROP_CATALOG,CROP_IDS,type CropId} from './farmCatalog';
import {inspectProduceShipping,type ProduceShippingAction,type ProduceShippingCode,type ProduceShippingTicket} from './islandProduceShipping';
import type {IslandState} from './engine';

type Result=ProduceShippingCode|'save-failed';
export function IslandProduceShippingPanel({state,lang,onApply,featuredCrop}:{state:IslandState;lang:0|1|2;featuredCrop?:CropId;
 onApply:(ticket:ProduceShippingTicket,action:ProduceShippingAction)=>Result;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [crop,setCrop]=useState<CropId|null>(()=>featuredCrop&&state.inventory[featuredCrop]>0?featuredCrop:null),[review,setReview]=useState<{crop:CropId;ticket:ProduceShippingTicket}|null>(null);
 const [notice,setNotice]=useState<Result|null>(null);
 const view=inspectProduceShipping(state);
 if(view.code==='unavailable')return null;
 const parcel=view.parcel;
 const submit=(ticket:ProduceShippingTicket,action:ProduceShippingAction)=>{
  const result=onApply(ticket,action);
  setNotice(result);
  if(result!=='save-failed')setReview(null);
 };
 const labels:Partial<Record<Result,string>>={
  shipped:L('出荷を記録しました。','Shipment saved.','しゅっかを きろくしたよ。'),
  recalled:L('取り消して、作物を持ち物へ戻しました。','Cancelled. The crop returned to your bag.','とりけして、さくもつを もちものに もどしたよ。'),
  collected:L('島コインを受け取りました。','Island coins collected.','しまコインを うけとったよ。'),
  'save-failed':L('保存できなかったため、何も変更していません。','Could not save. Nothing changed.','ほぞんできなかったから、なにも かわっていないよ。'),
  'coin-cap':L('島コインに空きがありません。出荷記録は残っています。','There’s no room for the coins. The shipment is still pending.','しまコインに あきが ないよ。しゅっかの きろくは のこっているよ。'),
  'bag-full':L('持ち物に空きがありません。出荷記録は残っています。','Your bag is full. The shipment is still pending.','もちものが いっぱいだよ。しゅっかの きろくは のこっているよ。'),
  'not-enough':L('持っている作物を選んでください。','Choose a crop you have.','もっている さくもつを えらんでね。'),
 };
 return <section data-island-produce-shipping={view.code} className="island-home-upgrade">
  <h3><Package size={18} aria-hidden="true"/> {L('島の出荷台','Island shipping counter','しまの しゅっかだい')}</h3>
  <p>{L('作物を1つ預けると、島の翌日から商店と同じ額の島コインを受け取れます。現実の取引ではありません。',
   'Send one crop. Starting the next island day, collect the same number of island coins as at the market. No real transaction takes place.',
   'さくもつを ひとつ あずけると、しまの つぎの ひから、おみせと おなじ しまコインを うけとれるよ。ほんとうの とりひきは しないよ。')}</p>
  {parcel&&<div data-island-shipping-receipt={parcel.status}>
   <strong>{CROP_CATALOG[parcel.crop].names[lang]} × 1 · {CROP_CATALOG[parcel.crop].price} {L('島コイン','island coins','しまコイン')}</strong>
   <p>{L(parcel.day+'日目の出荷','Sent on island day '+parcel.day,parcel.day+'にちめの しゅっか')} · {
    parcel.status==='paid'?L('受け取り済み','Collected','うけとりずみ'):parcel.status==='recalled'?L('取り消し済み','Cancelled','とりけしずみ'):
     view.code==='ready'?L('受け取れます','Ready to collect','うけとれるよ'):L('受け取り前','Pending','うけとり まえ')}</p>
  </div>}
  {view.code==='rollback'&&<p role="status">{L('島の日付が前に戻っています。出荷記録はそのままです。','The island date moved back. The shipment is unchanged.','しまの ひづけが もどったよ。しゅっかの きろくは そのままだよ。')}</p>}
  {view.code==='pending'&&<button type="button" data-island-shipping-recall onClick={()=>submit(view.ticket,{kind:'recall'})}>
   <RotateCcw size={17} aria-hidden="true"/>{L('出荷を取り消す','Cancel shipment','しゅっかを とりけす')}</button>}
  {view.code==='ready'&&<button type="button" data-island-shipping-collect onClick={()=>submit(view.ticket,{kind:'collect'})}>
   {L('島コインを受け取る','Collect island coins','しまコインを うけとる')}</button>}
  {view.code==='available'&&!review&&<div className="island-villa-actions">
   {(featuredCrop?[featuredCrop]:CROP_IDS).map(id=><button key={id} type="button" data-island-shipping-crop={id} aria-pressed={crop===id}
    disabled={state.inventory[id]<1} onClick={()=>{setCrop(id);setNotice(null);}}>
    {CROP_CATALOG[id].names[lang]} · {CROP_CATALOG[id].price}</button>)}
   <button type="button" data-island-shipping-review disabled={!crop||state.inventory[crop]<1} onClick={()=>{
    if(crop){setNotice(null);setReview({crop,ticket:view.ticket});}
   }}>{L('出荷内容を確認','Review shipment','しゅっかを かくにん')}</button>
  </div>}
  {view.code==='available'&&review&&<div className="island-villa-actions" role="group" aria-label={L('出荷の確認','Confirm shipment','しゅっかの かくにん')}>
   <p>{CROP_CATALOG[review.crop].names[lang]} × 1 · {CROP_CATALOG[review.crop].price} {L('島コイン','island coins','しまコイン')}</p>
   <button type="button" data-island-shipping-cancel-review onClick={()=>{setReview(null);setNotice(null);}}>{L('やめる','Cancel','やめる')}</button>
   <button type="button" data-island-shipping-confirm onClick={()=>submit(review.ticket,{kind:'ship',crop:review.crop})}>
    {L('出荷して保存','Send and save','しゅっかして ほぞん')}</button>
  </div>}
  {notice&&<p role="status" data-island-shipping-status={notice}>{labels[notice]??L('島の状態が変わりました。出荷台を開き直してください。','The island changed. Reopen the shipping counter.','しまの ようすが かわったよ。しゅっかだいを ひらきなおしてね。')}</p>}
 </section>;
}
