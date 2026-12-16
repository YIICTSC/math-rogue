import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,ShoppingBasket} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {PANTRY_STOCK} from './islandKitchenFamilies';
import {SUPER_NAME,SUPER_SHELVES,SUPER_SPECIALS,SUPER_STANDS,superPrice,type SuperItem} from './islandSupermarketData';
import {superQuote,superRound,type SuperCart,type SuperQuote,type SuperResult} from './islandSupermarketActions';
import './islandMuseumDinosaur.css';
import './islandSupermarket.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};

export function IslandSupermarket({state,lang,paused,lowQuality,sound,onBuy}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onBuy:(p:IslandPoint,ticket:SuperQuote)=>SuperResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=superRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const [cart,setCart]=useState<SuperCart>({}),[ticket,setTicket]=useState<SuperQuote>(),[notice,setNotice]=useState<SuperResult>();
 const quote=superQuote(state,cart), count=quote?.lines.reduce((sum,l)=>sum+l.quantity,0)??0;
 const itemName=(id:SuperItem)=>PANTRY_STOCK[id].names[lang];
 const change=(id:SuperItem,delta:number)=>{
  const n=(cart[id]??0)+delta;
  if(n<0||n>6||count+delta>12)return;
  const next={...cart};if(n===0)delete next[id];else next[id]=n;
  setCart(next);setTicket(undefined);setNotice(undefined);
 };
 const pay=()=>{
  if(paused||!ticket||active!==2)return;
  const code=onBuy(pos.current,ticket);setNotice(code);
  if(code==='bought'){setTicket(undefined);setCart({});}
  else if(code==='stale'||code==='closed'||code==='too-far')setTicket(undefined);
 };
 useEffect(()=>{setTicket(undefined);setNotice(undefined);},[active,round.key,round.open]);
 const messages:Record<SuperResult,string>={
  bought:L('お会計が完了しました。材料は持ち物に入っています。','Paid. The ingredients are in your bag.','おかいけい できたよ。ざいりょうは もちものに あるよ。'),
  poor:L('島コインが足りません。品数を減らせます。','Not enough island coins. You can remove items.','コインが たりないよ。かう かずを へらせるよ。'),
  full:L('持ち物がいっぱいです。','There is not enough room in your bag.','もちものが いっぱいだよ。'),
  'too-far':L('レジの前に立ってください。','Stand at the checkout.','レジの まえに たとう。'),
  closed:L('営業時間は8:00〜20:00です。','The shop is open from 08:00 to 20:00.','おみせは 8じから 20じまで。'),
  stale:L('金額か島の記録が変わりました。明細を確認し直してください。','Prices or island records changed. Review the basket again.','ねだんか しまの きろくが かわったよ。もういちど かごを みてね。'),
  unavailable:L('このレジでは会計できません。','Checkout is unavailable.','ここでは おかいけい できないよ。'),
  'save-failed':L('保存できませんでした。支払いはされていません。','Could not save. You were not charged.','ほぞん できなかったよ。コインは へっていないよ。'),
 };
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[60,64,67,72,71,67,64,65,69,65,62,60],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.23;
    o.type=i%3===0?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.042,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.48);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.50);
    if(i===notes.length-1)o.onended=()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}});
  }catch{stopTheme();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();if(paused)return;
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const loop=(time:number)=>{
   const dt=Math.min(.045,(time-last)/1000);last=time;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.05,v.z*dt*3.05))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.05,v.z*dt*3.05,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 const special=SUPER_SPECIALS[round.season],receipt=state.superReceipt;
 const addLabel=(id:SuperItem)=>L(itemName(id)+'を1点追加','Add one '+itemName(id),itemName(id)+'を ひとつ ふやす');
 const removeLabel=(id:SuperItem)=>L(itemName(id)+'を1点戻す','Remove one '+itemName(id),itemName(id)+'を ひとつ もどす');
 const countButtons=(id:SuperItem,allowAdd:boolean)=><div className="super-quantity">
  <button data-super-remove={id} disabled={paused||!(cart[id]??0)} aria-label={removeLabel(id)} onClick={()=>change(id,-1)}>−</button>
  <output>{cart[id]??0}</output>
  <button data-super-add={id} disabled={paused||!allowAdd||count>=12||(cart[id]??0)>=6} aria-label={addLabel(id)} onClick={()=>change(id,1)}>＋</button>
 </div>;
 return <section className="island-dino-wing island-camp island-supermarket" data-island-supermarket data-super-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-super-station={active} data-super-quantity={count}>
  <div className="island-dino-stage"><b>{SUPER_NAME[lang]}</b>
   <IslandRetailRoom3d kind="supermarket" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={notice==='bought'?2:ticket?1:0} lowQuality={lowQuality}
    label={L('食材の棚・冷蔵ケース・レジの3D売り場','3D shop with pantry shelves, a chilled case and checkout','しょくざいの たな・れいぞうケース・レジの うりば')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('売り場の平面図','Supermarket floor plan','うりばの ちず')}>
     <rect width="350" height="270" rx="14" fill="#f3eddb"/><path d="M5 140H345v60H5zM145 47h60v223h-60z" fill="#c7d7b8"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={46} width="50" height="57" rx="8" fill={active===i?'#f3cd78':'#478771'}/><text x={x*50+25} y={83} textAnchor="middle" fill={active===i?'#423629':'#fff7e3'}>{['1','2','✓'][i]}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('スーパーの中を歩く','Walk around the supermarket','スーパーの なかを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>08:00–20:00</b><b><ShoppingBasket size={16}/>{L('かご','Basket','かご')} {count}/12 · {L('合計','Total','ごうけい')} {quote?.total??0}</b></div>
   <p className="super-fair"><b>{special.label[lang]}</b><span>{itemName(special.item)} · −3 {L('島コイン','island coins','しまコイン')}</span></p>
   <p>{L('店員のこはる：棚から必要な数を選んだら、レジへどうぞ。朝市と違って、好きな食材だけ買えます。','Koharu: Choose your own quantities from the shelves, then bring your basket to checkout.','てんいんの こはる：たなで ほしい かずを えらんで、レジへ きてね。')}</p>
   <ol className="island-camp-steps">{SUPER_STANDS.map((label,i)=><li key={label[1]} aria-current={active===i?'step':undefined}><span>{i+1}</span>{label[lang]}</li>)}</ol></IslandFacilityNotes>
   {!round.open?<p data-super-closed>{messages.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-super-result={notice} role="status">{messages[notice]}</p>} lang={lang} rows={SUPER_STANDS.map(label=>label[lang])} nearby={active} preview={i=>i<2?<ul className="island-service-preview">{SUPER_SHELVES[i as 0|1].map(id=><li key={id}>{itemName(id)} · {superPrice(id,round.season)} {L('島コイン','island coins','しまコイン')}</li>)}</ul>:<p>{L('かご','Basket','かご')} {count}/12 · {L('合計','Total','ごうけい')} {quote?.total??0}</p>} closed={!(round.open)}>{()=>
   !round.open?null:active<0?<p>{L('売り場の前へ歩こう。','Walk up to a shelf or the checkout.','うりばの まえまで あるこう。')}</p>:<div className="island-dino-card">
    <h3>{SUPER_STANDS[active][lang]}</h3>
    {active<2?<ul className="super-list">{SUPER_SHELVES[active as 0|1].map(id=><li key={id}>
     <span><b>{itemName(id)}</b><small>{L('1点','Each','ひとつ')} {superPrice(id,round.season)} · {L('在庫（持ち物）','In your bag','もちもの')} {state.inventory[id]}</small></span>
     {countButtons(id,true)}
    </li>)}</ul>:<>
     {quote?<ul className="super-list">{quote.lines.map(({id,quantity,unit})=><li key={id}>
      <span><b>{itemName(id)}</b><small>{quantity} × {unit} = {quantity*unit}</small></span>
      {!ticket&&countButtons(id,true)}
     </li>)}</ul>:<p>{L('かごは空です。','Your basket is empty.','かごに なにも ないよ。')}</p>}
     <p data-super-summary>{L('所持','You have','もっている コイン')} <b>{state.coins}</b> · {L('お会計','To pay','おかいけい')} <b>{quote?.total??0}</b> {L('島コイン','island coins','しまコイン')}</p>
     {ticket?<div className="super-checkout">
      <button data-super-cancel disabled={paused} onClick={()=>{setTicket(undefined);setNotice(undefined);}}>{L('かごに戻る','Back to basket','かごに もどる')}</button>
      <button data-super-pay disabled={paused} onClick={pay}>{L('支払う','Pay','しはらう')} · {ticket.total}</button>
     </div>:<button data-super-review disabled={paused||!quote} onClick={()=>{setTicket(quote);setNotice(undefined);}}>{L('明細を確認','Review basket','かごの なかを かくにん')}</button>}
     {receipt&&<details className="super-receipt" data-super-receipt={receipt.total} open={notice==='bought'||undefined}>
      <summary>{L('前回のレシート','Last receipt','まえの レシート')} · {receipt.total}</summary>
      <ul>{receipt.lines.map(l=><li key={l.id}>{itemName(l.id)} × {l.quantity} · {l.quantity*l.unit}</li>)}</ul>
     </details>}
    </>}
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-super-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('スーパーの曲を聴く','Play the shop theme','スーパーの おんがくを きく')}</button>
  </div>
 </section>;
}
