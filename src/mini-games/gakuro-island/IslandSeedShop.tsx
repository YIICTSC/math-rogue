import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Coins,Music2,Sprout} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {CROP_CATALOG,type CropId} from './farmCatalog';
import {FARM_SEASON_NAMES,ISLAND_CROP_SEASON} from './islandFarmSeasons';
import {atRetailStand,RETAIL_ENTRY,RETAIL_STANDS,retailWalkable} from './islandRetailActions';
import {SEED_SHOP_NAME,SEED_SHELVES,SEED_PACK_SIZES,SEED_SHOP_HOURS,SEED_SHOP_KEEPER,type SeedPackSize} from './islandSeedShopData';
import {seedQuote,seedShopOpen,type SeedQuote,type SeedResult} from './islandSeedShopActions';
import './islandMuseumDinosaur.css';

const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
const notices:Record<SeedResult,readonly [string,string,string]>={
 bought:['種が持ち物に入りました。畑や温室にまけます。','Seeds added to your bag. Sow them in the field or greenhouse.','たねが もちものに はいったよ。はたけや おんしつに まけるよ。'],
 closed:['営業時間外です。','The shop is closed.','いまは しまっているよ。'],
 far:['売り場の前まで歩いてください。','Walk up to the display.','うりばまで あるこう。'],
 stale:['価格や持ち物が変わりました。もう一度確認してください。','Your bag or the prices changed. Check a new quote.','ねだんや もちものが かわったよ。もういちど みよう。'],
 full:['持ち物に空きが足りません。','There is not enough room in your bag.','もちものに あきが ないよ。'],
 poor:['島コインが足りません。','You need more island coins.','しまコインが たりないよ。'],
 invalid:['今は買い物できません。','Shopping is unavailable now.','いまは かいもの できないよ。'],
 'save-failed':['保存できませんでした。種とコインは変わっていません。','Could not save. Seeds and coins are unchanged.','ほぞん できなかったよ。たねも コインも そのままだよ。'],
};

export function IslandSeedShop({state,lang,lowQuality,paused,sound,onPurchase}:{state:IslandState;lang:0|1|2;lowQuality?:boolean;paused:boolean;sound:boolean;onPurchase:(p:IslandPoint,q:SeedQuote)=>SeedResult}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY),stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const [selection,select]=useState<CropId>(),[quantity,setQuantity]=useState<SeedPackSize>(1);
 const [pending,confirm]=useState<SeedQuote>(),[status,setStatus]=useState<SeedResult>();
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const index=RETAIL_STANDS.findIndex((_,i)=>atRetailStand(point,i)),shelf:readonly CropId[]=SEED_SHELVES[index]??[];
 const crop=selection&&shelf.includes(selection)?selection:shelf[0],open=seedShopOpen(state),frozen=paused||!!pending;
 const quote=crop?seedQuote(state,{crop,quantity}):undefined,season=getConditions(state).season;
 useEffect(()=>{if(!open)confirm(undefined);},[open]);
 const closeMusic=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(!sound||paused||!open){closeMusic();setPlaying(false);}return closeMusic;},[sound,paused,open]);
 const play=()=>{
  if(playing){closeMusic();setPlaying(false);return;}
  if(!open||!sound||paused)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const melody=[65,69,72,74,72,69,67,65],start=ctx.currentTime+.05;
   melody.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.26;
    o.type=i%2?'sine':'triangle';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.039,t+.04);g.gain.exponentialRampToValueAtTime(.001,t+.42);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.44);
    if(i===melody.length-1)o.onended=()=>{if(audio.current===ctx){closeMusic();setPlaying(false);}};
   });void ctx.resume().catch(()=>{if(audio.current===ctx){closeMusic();setPlaying(false);}});
  }catch{closeMusic();setPlaying(false);}
 };
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();if(frozen)return;
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const step=(now:number)=>{
   const dt=Math.min(.045,(now-last)/1000);last=now;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.15,v.z*dt*3.15))return;const p=sweepFreeMovement(pos.current,v.x*dt*3.15,v.z*dt*3.15,retailWalkable);if(p!==pos.current){pos.current=p;setPoint(p);}}
   frame=requestAnimationFrame(step);
  };
  frame=requestAnimationFrame(step);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[frozen]);
 return <section className="island-dino-wing" data-island-seed-shop data-seed-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-seed-stand={index}>
  <div className="island-dino-stage"><b>{SEED_SHOP_NAME[lang]}</b>
   <IslandRetailRoom3d kind="seedShop" owner={state} avatar={state.avatar} point={point} wear={state.wardrobe?.wear} lowQuality={lowQuality} active={index} staffVisible={open}
    label={L('種と苗が並ぶ3D園芸店','3D nursery with seed and plant displays','たねと なえが ならぶ 3Dのおみせ')} fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('園芸店の平面図','Nursery floor plan','おみせの ちず')}>
     <rect width="350" height="270" rx="12" fill="#d4ddba"/><rect x="9" y="9" width="332" height="21" rx="7" fill="#728959"/>
     {RETAIL_STANDS.map((p,i)=><g key={i}><rect x={p.x*50+2} y={p.z*45+3} width="46" height="40" rx="8" fill={i===index?'#f4c551':'#639477'}/>
     <text x={p.x*50+25} y={p.z*45+28} textAnchor="middle" fill="#233c28" fontSize="15">{i+1}</text></g>)}
     {open&&<g data-seed-keeper transform={'translate('+(SEED_SHOP_KEEPER.x*50+25)+' '+(SEED_SHOP_KEEPER.z*45+23)+')'}>
      <title>{L('店主のなえ','Nae, the gardener','てんしゅの なえ')}</title>
      <ellipse cy="7" rx="9" ry="5" fill="#523c26" opacity=".28"/>
      <rect x="-7" y="-2" width="14" height="11" rx="4" fill={SEED_SHOP_KEEPER.color} stroke="#314c31"/>
      <circle cy="-6" r="6" fill="#f2c39a" stroke="#634538"/>
     </g>}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={frozen} label={L('園芸店を歩く','Walk in the nursery','おみせを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b>{SEED_SHOP_HOURS[0]}:00–{SEED_SHOP_HOURS[1]}:00</b><b><Coins size={15}/>{state.coins}</b></div>
   <p>{L('店主のなえ：種を選んで畑へ。島の旬には収穫が増えるよ。','Nae, the gardener: Pick seeds for your plot. Crops yield more in their island season.','てんしゅの なえ：たねを えらんで はたけへ。しまの しゅんには たくさん とれるよ。')}</p>
   <p><Sprout size={16}/> {L('季節の種フェア：','Seasonal seed fair: ','きせつの たねフェア：')}{FARM_SEASON_NAMES[season][lang]} · {L('旬の種は1つ2コイン引き','In-season seeds are 2 coins off each','しゅんの たねは 2コインびき')}</p></IslandFacilityNotes>
   {!open?<p data-seed-closed>{notices.closed[lang]}</p>:null}
   <IslandFacilityMenu status={status&&<p role="status" data-seed-result={status}>{notices[status][lang]}</p>} lang={lang} rows={[L('実のなる野菜・果物','Fruiting crops','みの なる やさい・くだもの'),L('根菜・葉野菜','Roots and greens','ねっこ・はっぱの やさい'),L('大きく育つ野菜','Tall and trailing crops','おおきく そだつ やさい')]} nearby={index} preview={i=><ul className="island-service-preview">{SEED_SHELVES[i].map(id=><li key={id}>{CROP_CATALOG[id].names[lang]}</li>)}</ul>} closed={!(open)}>{()=>
   !open?null:!quote?<p>{notices.far[lang]}</p>:<div className="island-dino-card">
    <h3>{[L('実のなる野菜・果物','Fruiting crops','みの なる やさい・くだもの'),L('根菜・葉野菜','Roots and greens','ねっこ・はっぱの やさい'),L('大きく育つ野菜','Tall and trailing crops','おおきく そだつ やさい')][index]}</h3>
    <div className="island-path-tools">{shelf.map(c=><button type="button" key={c} data-seed-crop={c} aria-pressed={c===crop} disabled={frozen} onClick={()=>{select(c);setStatus(undefined);}}>{CROP_CATALOG[c].names[lang]}</button>)}</div>
    <p>{L('収穫が増える季節：','Best harvest season: ','たくさん とれる きせつ：')}{FARM_SEASON_NAMES[ISLAND_CROP_SEASON[crop]][lang]} · {L('持っている種：','Seeds in bag: ','もっている たね：')}{quote.stock}</p>
    <div className="island-path-tools">{SEED_PACK_SIZES.map(n=><button type="button" key={n} data-seed-quantity={n} disabled={frozen} aria-pressed={quantity===n} onClick={()=>setQuantity(n)}>{n}{L('個',' seeds','こ')}</button>)}</div>
    {pending?<div className="island-path-tools">
     <button type="button" data-seed-confirm disabled={paused} onClick={()=>{setStatus(onPurchase(pos.current,pending));confirm(undefined);}}>{L('購入を確定','Confirm purchase','かう')} · {pending.total}</button>
     <button type="button" data-seed-cancel onClick={()=>confirm(undefined)}>{L('取り消す','Cancel','やめる')}</button>
    </div>:<button type="button" data-seed-quote disabled={paused} onClick={()=>{setStatus(undefined);confirm(quote);}}>{L('購入を確認','Review purchase','かう まえに みる')} · {quote.total} {L('コイン','coins','コイン')}</button>}
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-seed-music disabled={!open||paused||!sound} aria-pressed={playing} onClick={play}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('若葉のテーマを聴く','Play the Greenleaf theme','わかばの おんがくを きく')}</button>
  </div>
 </section>;
}
