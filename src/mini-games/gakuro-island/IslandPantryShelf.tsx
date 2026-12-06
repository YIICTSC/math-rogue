import {useEffect,useRef,useState} from 'react';
import {Coins,ShoppingBasket} from 'lucide-react';
import type {IslandState} from './engine';
import {PANTRY_IDS,PANTRY_STOCK} from './islandKitchenFamilies';
import {PANTRY_QUANTITIES,type PantryCode,type PantryPurchase} from './islandPantryActions';
const copy:Record<PantryCode,readonly [string,string,string]>={
 bought:['食材を買いました。料理台で使えます。','Ingredients purchased. Use them at the cooking station.','しょくざいを かったよ。りょうりだいで つかえるよ。'],
 'no-money':['島コインが足りません。','Not enough Island coins.','しまコインが たりないよ。'],
 'need-shop':['商店のそばで買えます。','Shop beside the island market.','おみせの そばで かえるよ。'],
 full:['持ち物に空きがありません。','Your bag has no space.','もちものに あきが ないよ。'],
 invalid:['この内容では買えません。','This purchase is unavailable.','この かずでは かえないよ。'],
 stale:['島の記録が変わりました。島を開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できなかったため、コインも食材もそのままです。','Could not save. Coins and ingredients are unchanged.','ほぞんできなかったので、コインも しょくざいも そのままだよ。'],
};
export function IslandPantryShelf({state,lang,onBuy}:{state:IslandState;lang:0|1|2;onBuy:(t:PantryPurchase)=>PantryCode}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [quantity,setQuantity]=useState<PantryPurchase['quantity']>(1),[draft,setDraft]=useState<PantryPurchase>(),[notice,report]=useState<PantryCode>();
 const abort=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(draft)abort.current?.focus();},[draft]);
 return <section className="island-pantry" data-island-pantry aria-label={L('商店の食材棚','Market pantry','おみせの しょくざいだな')}>
  <h3><ShoppingBasket size={18}/>{L('商店の食材棚','Market pantry','おみせの しょくざいだな')}</h3>
  <p>{L('お米やだし、お茶の材料を買えます。','Buy rice, stock and tea ingredients here.','おこめや だし、おちゃの ざいりょうが かえるよ。')}</p>
  <p className="island-pantry-coins"><Coins size={16}/>{state.coins} {L('島コイン','Island coins','しまコイン')}</p>
  <div className="island-pantry-quantity" role="group" aria-label={L('まとめ買いの個数','Purchase quantity','まとめがいの かず')}>
   {PANTRY_QUANTITIES.map(n=><button type="button" key={n} data-pantry-quantity={n} aria-pressed={quantity===n} disabled={Boolean(draft)} onClick={()=>setQuantity(n)}>{n} {L('個','units','こ')}</button>)}
  </div>
  <ul className="island-list island-pantry-list">{PANTRY_IDS.map(id=>{
   const info=PANTRY_STOCK[id];
   return <li key={id}><span><b>{info.names[lang]}</b><small>{L('持ち物','In bag','もちもの')} {state.inventory[id]}</small></span>
    <button type="button" data-pantry-buy={id} disabled={Boolean(draft)} onClick={()=>{report(undefined);setDraft({item:id,quantity,coins:state.coins,stock:state.inventory[id],revision:state.pantryRevision??0});}}>{L('購入を確認','Review purchase','かう かくにん')} · {info.price*quantity}</button></li>;
  })}</ul>
  {draft&&<div className="island-pantry-review">
   <p>{PANTRY_STOCK[draft.item].names[lang]} × {draft.quantity} · {PANTRY_STOCK[draft.item].price*draft.quantity} {L('島コイン','Island coins','しまコイン')}</p>
   <button type="button" data-pantry-confirm onClick={()=>{const result=onBuy(draft);report(result);if(result!=='save-failed')setDraft(undefined);}}>{L('この内容で買う','Confirm purchase','この かずで かう')}</button>
   <button type="button" ref={abort} data-pantry-cancel onClick={()=>{setDraft(undefined);report(undefined);}}>{L('やめる','Cancel','やめる')}</button>
  </div>}
  <p className="island-pantry-status" role="status" data-pantry-status={notice??'idle'}>{notice&&copy[notice][lang]}</p>
 </section>;
}
