import {INDOOR_FURNITURE,buildIndoorFurniture,isIndoorFurniture} from './islandIndoorFurniture';
import {IslandFurnitureBrowse} from './IslandFurnitureBrowse';
import {IslandItemModelPreview} from "./IslandItemModelPreview";
import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandDiningTheme} from './IslandDiningTheme';
import {IslandShopSeason} from './IslandShopSeason';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {memo,useEffect,useRef,useState} from 'react';
import {ArrowLeft,Clock3,Coins,LampDesk,ShoppingBasket} from 'lucide-react';
import {getConditions,ISLAND_ITEMS,type IslandPoint,type IslandState,type Item} from './engine';
import {CROP_CATALOG,DISH_CATALOG} from './farmCatalog';
import {FRUIT,isFruit} from './orchardData';
import {PANTRY_STOCK,isPantryItem} from './islandKitchenFamilies';
import {homeFurnitureCells,type HomeItem,type HomeRotation} from './homeLayout';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {FURNITURE_DISPLAY,GROCERY_DISHES,RETAIL_FURNITURE,RETAIL_NAMES,RETAIL_QUANTITIES,type RetailFacility,type RetailFurnitureItem,type RetailQuantity} from './islandRetailData';
import {atRetailStand,RETAIL_ENTRY,RETAIL_STANDS,retailOpen,retailQuote,retailWalkable,type RetailAction,type RetailCode,type RetailQuote} from './islandRetailActions';
import './islandMuseumDinosaur.css';
import './islandRetail.css';

type Lang=0|1|2;
const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notices:Record<RetailCode,readonly[string,string,string]>={
 bought:['買い物をすませました。持ち物に入りました。','Purchased and added to your bag.','かいもの できたよ。もちものに はいったよ。'],
 full:['持ち物に空きが足りません。','There is not enough room in your bag.','もちものに あきが ないよ。'],
 poor:['島コインが足りません。','You need more island coins.','しまコインが たりないよ。'],
 enough:['必要な食材はもう持っています。','You already have all ingredients.','いる ざいりょうは もう もっているよ。'],
 closed:['営業時間内に買い物できます。','Shop during opening hours.','あいている ときに かいもの できるよ。'],
 far:['売り場の前まで歩いてください。','Walk up to the display.','うりばの まえまで あるこう。'],
 invalid:['今は買い物できません。','Shopping is unavailable now.','いまは かいものできないよ。'],
 stale:['持ち物やコインが変わりました。見積もりを確認し直してください。','Your bag or coins changed. Review a new quote.','もちものや コインが かわったよ。もういちど たしかめよう。'],
 'save-failed':['保存できず、持ち物とコインは変えていません。','Could not save. Your bag and coins are unchanged.','ほぞん できなかったので、もちものも コインも そのままだよ。'],
};
const itemName=(id:Item,lang:Lang)=>Object.hasOwn(RETAIL_FURNITURE,id)?RETAIL_FURNITURE[id as keyof typeof RETAIL_FURNITURE].names[lang]:
 isPantryItem(id)?PANTRY_STOCK[id].names[lang]:isFruit(id)?FRUIT[id].names[lang]:
 CROP_CATALOG[id as keyof typeof CROP_CATALOG]?.names[lang]??ISLAND_ITEMS[id].name;
const FurnitureArt=memo(function FurnitureArt({item}:{item:HomeItem}){
 if(isIndoorFurniture(item)){
  const pieces:{c:string;x:number;y:number;z:number;w:number;h:number;d:number;round:boolean;rotation:{x:number;y:number;z:number}}[]=[];
  const piece=(round:boolean)=>(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
   const p={c,x,y,z,w,h,d,round,rotation:{x:0,y:0,z:0}};pieces.push(p);return p;
  };
  buildIndoorFurniture(item,piece(false),piece(true));
  return <svg width="112" height="66" viewBox="0 0 100 64" aria-hidden="true">
   <ellipse cx="50" cy="57" rx="23" ry="4" fill="#5b614f22"/>
   {pieces.sort((a,b)=>a.z-b.z).map(({c,x,y,w,h,round,rotation},i)=>{
    const u=50+x*53,v=57-y*48,turn=`rotate(${-rotation.z*180/Math.PI} ${u} ${v})`;
    return round?<ellipse key={i} cx={u} cy={v} rx={w*26.5} ry={h*24} fill={c} transform={turn}/>:<rect key={i} x={u-w*26.5} y={v-h*24} width={w*53} height={h*48} rx="1.3" fill={c} transform={turn}/>;
   })}
  </svg>;
 }

 const c=item==='lantern'?'#e4bd65':item==='bed'?'#a7bcc5':item==='studyDesk'?'#cca377':item==='diningTable'?'#bc8b65':'#8eb39e';
 return <svg width="112" height="66" viewBox="0 0 70 44" aria-hidden="true">
  <ellipse cx="35" cy="36" rx="29" ry="5" fill="#5b614f22"/>
  {item==='lantern'?<><path d="M28 13q-1-7 7-7t7 7M26 16l9-4 9 4v18l-9 4-9-4Z" fill="#86634c" stroke="#755641" strokeWidth="2"/><path d="M29 18l6-2 6 2v13l-6 3-6-3Z" fill={c}/></>:
   item==='bed'?<><path d="M11 23 37 10l23 11v9L35 42 11 32z" fill="#916147"/><path d="M11 22 37 9l23 11L34 32z" fill="#f4e5bb"/><path d="M23 19 39 11l21 9-25 12z" fill={c}/><path d="M12 21l10-5 10 5-10 5z" fill="#fff0d5"/></>:
   <><path d="M16 16v20M54 16v20M26 22v18" stroke="#805b42" strokeWidth="4"/><path d="M10 16l24-10 26 10-24 10z" fill={c} stroke="#7d694b"/>
    {item==='bench'&&<path d="M11 16V8L35 1v9Z" fill={c} stroke="#7d694b"/>}
    {item==='studyDesk'&&<path d="M26 12l10-4 9 4-10 4Z" fill="#f5e9c8"/>}</>}
 </svg>;
});
type Props={facility:RetailFacility;state:IslandState;lang:Lang;paused:boolean;lowQuality?:boolean;sound?:boolean;onPurchase:(p:IslandPoint,t:RetailQuote)=>RetailCode;onBack:()=>void};
export function IslandRetail({facility,state,lang,paused,lowQuality,sound,onPurchase,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],furniture=facility==='facility-furniture';
 const [pose,setPose]=useState(RETAIL_ENTRY),pos=useRef(RETAIL_ENTRY),stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [modelStand,setModelStand]=useState<number|null>(null);
 const [item,setItem]=useState<RetailFurnitureItem>(),[rotation,setRotation]=useState<HomeRotation>(0);
 const [servings,setServings]=useState<RetailQuantity>(1),[pending,setPending]=useState<RetailQuote>(),[notice,setNotice]=useState<RetailCode>();
 const cell=movementCell(pose),stand=RETAIL_STANDS.findIndex((_,i)=>atRetailStand(pose,i)),open=retailOpen(state,facility);
 const showModel=modelStand===stand;
 // Keep one viewer while comparing items at this display; walking away still releases it.
 useEffect(()=>{if(modelStand!==null&&modelStand!==stand)setModelStand(null);},[modelStand,stand]);
 const display=stand>=0?FURNITURE_DISPLAY[stand] as readonly RetailFurnitureItem[]:[];
 const chosen=item&&display.includes(item)?item:display[0];
 const dish=GROCERY_DISHES[stand],action:RetailAction|undefined=stand<0?undefined:furniture?
  chosen?{kind:'furniture',item:chosen}:undefined:{kind:'groceries',dish,servings};
 const quote=action&&retailQuote(state,action),frozen=paused||!!pending;
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 useEffect(()=>{
  if(frozen){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;e.preventDefault();pressed.current.add(e.code);};
  const up=(e:KeyboardEvent)=>pressed.current.delete(e.code);
  const tick=(time:number)=>{const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;let x=0,z=0;
   for(const key of pressed.current){x+=keys[key][0];z+=keys[key][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*3.2*dt,v.z*3.2*dt))return;const next=sweepFreeMovement(pos.current,v.x*3.2*dt,v.z*3.2*dt,retailWalkable);
    if(next.x!==pos.current.x||next.z!==pos.current.z){pos.current=next;setPose(next);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[frozen]);
 const plan=chosen?homeFurnitureCells({item:chosen,x:1,z:1,rotation}):[];
 const headings=[L('くつろぎ','Relax','くつろぎ'),L('勉強とおやすみ','Study and rest','べんきょうと おやすみ'),L('食事','Dining','しょくじ')];
 return <section className={'island-dino-wing island-retail '+(furniture?'island-furniture-store':'island-grocery-store')} data-island-retail={facility}
  data-retail-pose={pose.x.toFixed(3)+','+pose.z.toFixed(3)} data-retail-cell={cell.x+','+cell.z}>
  <div className="island-dino-stage">
   <b>{RETAIL_NAMES[facility][lang]}</b>
   <IslandRetailRoom3d kind={furniture?'furniture':'market'} owner={state} avatar={state.avatar} point={pose} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={open} active={stand} lowQuality={lowQuality} label={L('売り場の3D店内','3D shop interior','うりばの 3Dてんない')} fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('売り場の地図','Shop floor','うりばの ちず')}>
    <rect width="350" height="270" rx="14" fill="#517361"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*50+1} y={Math.floor(i/7)*45+1} width="48" height="43" rx="5" fill={(i+Math.floor(i/7))%2?'#c7bd97':'#d2c6a4'}/>)}
    <rect x="20" y="9" width="310" height="19" rx="7" fill={furniture?'#875b48':'#537a4c'}/>
    {open&&<g data-shop-keeper-map><circle cx="175" cy="29" r="10" fill="#e9b894"/><path d="M166 26q9-12 18 0" fill="#654b3f"/></g>}
    <rect x="151" y="224" width="48" height="43" rx="7" fill="#8d9e77"/>
    {RETAIL_STANDS.map((t,i)=><g key={i} transform={`translate(${t.x*50+25} ${t.z*45+23})`}>
     <rect x="-29" y="-19" width="58" height="38" rx="7" fill={stand===i?'#fff0a9':furniture?'#e4ba95':'#aac789'}/>
     {furniture?<svg x="-21" y="-15" width="42" height="30" viewBox="0 0 112 66"><FurnitureArt item={FURNITURE_DISPLAY[i][0]}/></svg>:
      <><path d="M-17-7h34l-4 19h-26z" fill="#9d744d"/><ellipse cx="-6" cy="-5" rx="8" ry="6" fill={i===0?'#e78a49':'#b3cf79'}/><ellipse cx="7" cy="-6" rx="8" ry="7" fill={i===1?'#d9715a':'#78a768'}/></>}
    </g>)}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pose.x*50+25} z={pose.z*45+23}/>
   </svg>}/>
   <IslandStick disabled={frozen} label={L('店内を歩く','Walk in the store','おみせを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><header className="island-dino-count"><b><Clock3 size={14}/> {furniture?9:7}:00–19:00</b><b><Coins size={14}/> {state.coins}</b></header>


   {open&&<p>{furniture?L('店主のもく：見本の売り場へどうぞ。家具の向きと必要な広さを見てから選べます。','Host Moku: Visit a display to preview each item’s orientation and space.','てんしゅの もく：うりばの まえで、かぐの むきと ひろさを たしかめよう。'):
   L('店主のはな：作りたい料理を選ぶと、持っていない食材だけをまとめて買えます。','Host Hana: Choose a dish and buy only the ingredients you’re missing.','てんしゅの はな：つくる りょうりを えらんで、たりない ざいりょうだけ かおう。')}</p>}</IslandFacilityNotes>
   {!open?<p data-retail-closed>{L('営業時間外です。','Closed now.','いまは しまっています。')}</p>:null}
   <IslandFacilityMenu status={notice&&<p role="status" data-retail-result={notice}>{notices[notice][lang]}</p>} lang={lang} rows={[...(furniture?headings:[0,1,2].map(i=>DISH_CATALOG[GROCERY_DISHES[i]].names[lang])),...(open?[{id:'season',label:L('季節のクイズ','Seasonal quiz','きせつの クイズ'),independent:true}]:[])]} nearby={stand} preview={i=>furniture?<section><ul className="island-service-preview">{FURNITURE_DISPLAY[i].slice(0,3).map(id=><li key={id}>{RETAIL_FURNITURE[id].names[lang]}</li>)}</ul>
    <p>{L(`全 ${FURNITURE_DISPLAY[i].length} 点。売り場の前で検索できます。`,`${FURNITURE_DISPLAY[i].length} items. Search when you reach this display.`,`ぜんぶで ${FURNITURE_DISPLAY[i].length} てん。うりばの まえで さがせるよ。`)}</p></section>:<p>{L('足りない材料だけをまとめ買いできます。','Buy just the ingredients you need.','たりない ざいりょうだけ かえるよ。')}</p>} closed={!(open)}>{category=>category===3?<> {open&&<IslandShopSeason kind={furniture?'furniture':'market'} lang={lang} season={getConditions(state).season}/>} </>:
   !open?null:
    stand<0?<p>{L('気になる売り場の前まで歩きましょう。','Walk up to a display.','きになる うりばまで あるこう。')}</p>:
    <article className="island-dino-card" data-retail-stand={stand}>
     <h3>{furniture?headings[stand]:DISH_CATALOG[dish].names[lang]}</h3>
     {furniture&&chosen?<div className="retail-furniture-catalog">
      <section className="retail-furniture-selection" data-retail-preview-item={chosen} aria-label={L('選んだ家具の見本','Selected furniture preview','えらんだ かぐの みほん')}>
       <p className="retail-furniture-selected-name"><small>{L('選択中','Selected','えらんだ かぐ')}</small> <strong>{RETAIL_FURNITURE[chosen].names[lang]}</strong></p>
      <div className="retail-furniture-preview"><FurnitureArt item={chosen}/>
       {isIndoorFurniture(chosen)&&!showModel&&<button type="button" onClick={()=>setModelStand(stand)}>{L('3Dで見る','View in 3D','3Dで みる')}</button>}
       <div className="retail-footprint" aria-label={L('置くときに使うマス','Placement footprint','おくときに つかう マス')} data-retail-footprint={plan.length}>
        {Array.from({length:16},(_,i)=><span key={i} data-retail-covered={plan.some(p=>p.x===i%4&&p.z===Math.floor(i/4))}/>)}
       </div>
       <button type="button" data-retail-rotate onClick={()=>setRotation(r=>((r+1)%4) as HomeRotation)}>{L('向きを変える','Rotate preview','むきを かえる')}</button>
      </div>{showModel&&isIndoorFurniture(chosen)&&<IslandItemModelPreview id={chosen} name={INDOOR_FURNITURE[chosen].names[lang]} lang={lang} lowQuality={Boolean(lowQuality)} scrollOnItemChange={false} onClose={()=>setModelStand(null)}/>}<small>{L('見本のみです。家の家具の位置は変わりません。','Preview only. This does not move furniture at home.','みほん だけ。いえの かぐは うごかないよ。')}</small>
      </section>
      <IslandFurnitureBrowse key={stand} display={display} chosen={chosen} lang={lang} disabled={Boolean(pending)}
       onSearchFocus={stop} onSelect={x=>{setItem(x);if(x!==chosen){setRotation(0);setNotice(undefined);}}}/>
     </div>:<div className="island-path-tools">{RETAIL_QUANTITIES.map(x=><button key={x} type="button" data-retail-servings={x} aria-pressed={x===servings} disabled={Boolean(pending)} onClick={()=>{setServings(x);setNotice(undefined);}}>{x} {L('皿','servings','さら')}</button>)}</div>}
     {quote&&<div className="retail-quote" data-retail-quote={quote.cost}>{!furniture&&<ul>{quote.lines.map(row=><li key={row.item} data-retail-line={row.item}>
      <b>{itemName(row.item,lang)}</b> <small>{L('必要','Need','ひつよう')} {row.required} · {L('手持ち','In bag','もちもの')} {row.inBag} · {L('買う','Buy','かう')} {row.quantity}</small>
     </li>)}</ul>}
      <b><Coins size={15}/> {quote.cost} {L('島コイン','island coins','しまコイン')}</b>
      {!pending&&<button type="button" data-retail-review disabled={paused||!quote.cost} onClick={()=>{stop();setPending(quote);setNotice(undefined);}}>{furniture?<LampDesk size={16}/>:<ShoppingBasket size={16}/>} {L('購入内容を確認','Review purchase','かう ものを かくにん')}</button>}
     </div>}
     {pending&&<div className="retail-confirm">
      <p>{pending.action.kind==='furniture'&&<strong>{RETAIL_FURNITURE[pending.action.item].names[lang]} · </strong>}{L(`${pending.cost} 島コインで購入しますか？`,`Buy for ${pending.cost} island coins?`,`${pending.cost} しまコインで かいますか？`)}</p>
      <button type="button" data-retail-purchase disabled={paused} onClick={()=>{const result=onPurchase(pos.current,pending);setNotice(result);if(result==='bought'||result==='stale')setPending(undefined);}}>{L('購入する','Confirm purchase','かう')}</button>
      <button type="button" data-retail-cancel onClick={()=>{setPending(undefined);setNotice(undefined);}}>{L('やめる','Cancel','やめる')}</button>
     </div>}
    </article>
   }</IslandFacilityMenu>
   <IslandDiningTheme kind={furniture?'furniture':'market'} lang={lang} enabled={Boolean(sound&&open&&!paused)}/>

   <button type="button" data-retail-back onClick={onBack}><ArrowLeft size={17}/>{L('外へ出る','Go outside','そとへ でる')}</button>
  </div>
 </section>;
}
