import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Clock3,Music2,Search,Shirt,X} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {IslandCraftLookIcon} from './IslandCraftLookIcon';
import {IslandWearPreview} from './IslandWearPreview';
import {CLOTHES_NAME,LOOKS,SEASON_LOOKS,type Look} from './islandClothesData';
import {clothesQuote,clothesRound,type ClothesResult,type ClothesChoice} from './islandClothesActions';
import './islandMuseumDinosaur.css';
import './islandClothes.css';
import {CLOTHES_QUERY_LIMIT,filterIslandClothes} from './islandClothesFilters';
import {clothesPage} from './islandClothesPagination';
import {isBlankDesign,loadIslandDesign} from './islandDesignCanvasData';
import {loadWearableDesigns,updateWearableDesigns,wearableAppearance,wearableKey,WEARABLE_EVENT,type WearableAction,type WearableRecord,type WearableResult} from './islandWearableDesignData';
import {wearableSwatch} from './islandWearableDesignSvg';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};

export function IslandClothes({state,lang,paused,lowQuality,sound,onSave}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onSave:(p:IslandPoint,choice:ClothesChoice)=>ClothesResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=clothesRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const wardrobe=state.clothesWardrobe,wear=wardrobe?.wear;
 const [query,setQuery]=useState(''),[ownedOnly,setOwnedOnly]=useState(false);
 const owned=wardrobe?.owned;
 const shownLooks=useMemo(()=>filterIslandClothes(query,ownedOnly?(owned??[]):undefined),[query,ownedOnly,owned]);
 const [catalogPage,setCatalogPage]=useState(0),catalog=useRef<HTMLDivElement>(null);
 const catalogId=useId();
 const page=useMemo(()=>clothesPage(shownLooks,catalogPage),[shownLooks,catalogPage]);
 const resetCatalogScroll=()=>{if(catalog.current)catalog.current.scrollTop=0;};
 function setFilter(nextQuery:string,nextOwnedOnly:boolean){
  setQuery(nextQuery);setOwnedOnly(nextOwnedOnly);setCatalogPage(0);
  resetCatalogScroll();
 }
 function changeCatalogPage(direction:-1|1){
  const next=page.index+direction;
  if(next<0||next>=page.pages)return;
  setCatalogPage(next);resetCatalogScroll();
 }
 const clearSearch=()=>setFilter('',false);
 const [choice,setChoice]=useState<ClothesChoice>(),[notice,setNotice]=useState<ClothesResult>();
 const draft=choice?.key===round.key&&round.open&&active===1&&!paused?choice:undefined;
 const fittingView=useRef<HTMLDivElement>(null);
 // A tap in the catalog can leave the mirror and purchase actions above the
 // visible portion of this full-screen dialog on short landscape displays.
 useLayoutEffect(()=>{
  const view=fittingView.current,scroller=view?.closest<HTMLElement>('.island-service-scroll');
  if(!draft||!view||!scroller||!window.matchMedia('(orientation: landscape) and (max-height: 480px)').matches)return;
  const box=view.getBoundingClientRect(),area=scroller.getBoundingClientRect();
  const top=area.top+scroller.clientTop,bottom=top+scroller.clientHeight;
  if(box.top<top||box.bottom>bottom){
   // Reveal only the preview pane; do not move page/room scroll or reset the catalog.
   const margin=4;
   scroller.scrollTop+=box.top-top-margin;
  }
 },[draft]);
 const preview=draft?(draft.look==='none'?undefined:draft.look):wear;
 const key=wearableKey(state);
 const readDesign=():WearableRecord=>{try{return loadWearableDesigns(window.localStorage,state);}catch{return {code:'unavailable',raw:null,designs:{patterns:{},umbrellaOpen:false}};}};
 const [design,setDesign]=useState(()=>({key,record:readDesign()})),[designNotice,setDesignNotice]=useState<WearableResult['code']>();
 const [tryUmbrella,setTryUmbrella]=useState(false);
 const record=design.key===key?design.record:readDesign();
 const visual=wearableAppearance(record.designs,preview);
 const umbrellaPreview=active===1&&(tryUmbrella||visual.umbrella);
 const source=useMemo(()=>{try{return loadIslandDesign(window.localStorage,state);}catch{return undefined;}},[key,record.raw,active]);
 const canCopy=source?.code==='loaded'&&!isBlankDesign(source.pixels);
 const canEdit=round.open&&active===1&&!paused&&record.code!=='damaged'&&record.code!=='unavailable';
 const ownedPreview=preview&&wardrobe?.owned.includes(preview)?preview:undefined;
 const changeDesign=(action:WearableAction)=>{
  if(!canEdit||(action.kind!=='umbrella'&&action.target!=='umbrella'&&!wardrobe?.owned.includes(action.target)))return;
  let res:WearableResult;
  try{res=updateWearableDesigns(window.localStorage,state,record.raw,action);}catch{res={code:'save-failed'};}
  setDesignNotice(res.code);
  if('record' in res){setDesign({key,record:res.record});window.dispatchEvent(new Event(WEARABLE_EVENT));}
 };
 const designStatus:Record<WearableResult['code'],string>={
  applied:L('保存済みの絵を写しました。','Copied the saved design.','ほぞんした えを うつしたよ。'),
  removed:L('模様を外しました。','Removed the pattern.','もようを はずしたよ。'),
  opened:L('島で傘をさします。','Carry an open umbrella outdoors.','しまでは かさを さすよ。'),
  closed:L('傘をしまいました。','Umbrella put away.','かさを しまったよ。'),
  'no-design':L('先にマイデザインを保存してください。','Save a drawing in My Design first.','マイデザインで えを ほぞんしてね。'),
  stale:L('別の画面で更新されました。入店し直してください。','Another tab changed the pattern. Reopen the shop.','べつの がめんで かわったよ。はいりなおしてね。'),
  damaged:L('元の記録を読み込めません。上書きはしていません。','The record could not be read. Nothing was overwritten.','もとの きろくは うわがきしていないよ。'),
  unavailable:L('この端末では保存できません。','Saving is unavailable on this device.','この たんまつでは ほぞんできないよ。'),
  'save-failed':L('保存できませんでした。服と傘は変更していません。','Could not save. Your outfit and umbrella did not change.','ほぞん できなかったよ。ふくと かさは そのままだよ。')
 };
 const name=(id:Look|'none')=>id==='none'?L('外す','Remove','はずす'):LOOKS[id].names[lang];
 const status:Record<ClothesResult,string>={
  bought:L('購入して身につけました。','Purchased and equipped.','かって みにつけたよ。'),
  equipped:L('手持ちの服を身につけました。','Equipped from your wardrobe.','もっている ふくを きたよ。'),
  removed:L('服を外しました。','Accessory removed.','ふくを はずしたよ。'),
  unchanged:L('すでに同じ服です。','Already wearing this.','もう おなじ ふくだよ。'),
  'too-far':L('試着鏡の前まで歩いてください。','Walk up to the fitting mirror.','しちゃくの かがみまで あるこう。'),
  money:L('島コインが足りません。','Not enough island coins.','しまコインが たりないよ。'),
  closed:L('営業時間は9:00〜19:00です。','Open 09:00–19:00.','9じから 19じまで あいているよ。'),
  stale:L('試着の内容が変わりました。もう一度選んでください。','The fitting changed. Choose again.','しちゃくが かわったよ。もういちど えらぼう。'),
  unavailable:L('今は試着できません。','Fitting is unavailable.','いまは しちゃく できないよ。'),
  'save-failed':L('保存できませんでした。服もコインも変更していません。','Save failed. Your clothes and coins did not change.','ほぞん できなかったよ。ふくも コインも そのまま。'),
 };
 useEffect(()=>{setChoice(undefined);setNotice(undefined);setTryUmbrella(false);},[active,paused,round.open]);
 function choose(look:Look|'none'){setChoice(clothesQuote(state,look));setNotice(undefined);}
 function apply(){
  if(!draft)return;
  const code=onSave(pos.current,draft);setNotice(code);
  if(code!=='save-failed'&&code!=='money')setChoice(undefined);
 }
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[65,69,72,74,72,79,77,74,69,65],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.25;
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
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,[contenteditable]')))return;e.preventDefault();held.current.add(e.code);};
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

 return <section className="island-dino-wing island-camp island-clothes" data-island-clothes data-clothes-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-clothes-station={active}>
  <div className="island-dino-stage"><b>{CLOTHES_NAME[lang]}</b>
   <IslandRetailRoom3d kind="clothes" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={preview} lookPattern={visual.pattern} umbrella={umbrellaPreview} umbrellaPattern={visual.umbrellaPattern} hair={state.salonStyle?.look} point={point} active={active} lowQuality={lowQuality}
    label={L('鏡と洋服棚のある3D店内','3D outfit shop and fitting mirror','かがみと ふくの たなが ある おみせ')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('洋服店の平面図','Outfit shop floor plan','ようふくやの ちず')}>
     <rect width="350" height="270" rx="14" fill="#edc4a6"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={46} width="50" height="57" rx="8" fill={active===i?'#f3cd78':'#51747b'}/><text x={x*50+25} y={81} textAnchor="middle" fill={active===i?'#3e3022':'#fff7e3'}>{i===1?'◇':'▤'}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
     {preview&&<g data-clothes-fallback-wear={preview}><IslandCraftLookIcon id={preview} x={point.x*50+14} y={point.z*45+14} size={22}/></g>}
     {visual.pattern&&<image data-clothes-fallback-pattern href={wearableSwatch(visual.pattern)} x={point.x*50+35} y={point.z*45+25} width="7" height="5"/>}
     {umbrellaPreview&&<g data-clothes-fallback-umbrella transform={`translate(${point.x*50+26},${point.z*45+7})`}>
      <path d="M5 -1V16q0 4-3 4" fill="none" stroke="#634637" strokeWidth="2"/>
      <path d="M-15 0Q0-20 15 0Z" fill={visual.umbrellaPattern?'#fff0c9':'#608ea6'} stroke="#526b78"/>
      {visual.umbrellaPattern&&<image data-clothes-fallback-umbrella-pattern href={wearableSwatch(visual.umbrellaPattern)} x="-7" y="-8" width="14" height="7"/>}
     </g>}
    </svg>}/>
   <IslandStick disabled={paused} label={L('洋服店を歩く','Walk around the outfit shop','ようふくてんを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>09:00–19:00</b><b><Shirt size={16}/>{state.coins} {L('島コイン','coins','しまコイン')}</b></div>
   <p><b>{SEASON_LOOKS[round.season].names[lang]}</b> · {name(SEASON_LOOKS[round.season].id)} {L('4コイン引き','4 coins off','4コイン びき')}</p>
   <p>{L('店員のみなも：中央の鏡で試着できます。スカーフはそのまま。買った服はいつでも無料で着替えられます。','Minamo: Try something on at the center mirror. Keep your scarf. Switch to an owned look for free.','みなも：まんなかの かがみで しちゃく できるよ。スカーフは そのまま。かった ふくは むりょうで きがえるよ。')}</p></IslandFacilityNotes>
   {!round.open?<p data-clothes-closed>{status.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-clothes-result={notice} role="status">{status[notice]}</p>} lang={lang} rows={[{id:'fitting',label:L('服の試着・購入','Try on and buy clothes','ふくを ためす・かう'),icon:<Shirt size={16}/>}]} closed={!(round.open)}>{()=>
   !round.open?null:active!==1?<p data-clothes-far>{status['too-far']}</p>:<div className="island-dino-card">
    <h3>{L('試着鏡','Fitting mirror','しちゃく かがみ')}</h3>
    <div className="island-clothes-fitting-layout">
     <div className="island-clothes-fitting-view" ref={fittingView}>
      <IslandWearPreview avatar={state.avatar} lang={lang} lowQuality={lowQuality} owner={state} look={preview}
       pattern={visual.pattern} name={L('今の服と試着の比較','Compare current outfit and fitting preview','いまの ふくと しちゃくを くらべる')}/>
    {draft&&<div className="clothes-picks" data-clothes-quote={draft.price}>
     <p>{name(draft.look)} · {draft.price?L(`${draft.price} 島コイン`,`${draft.price} island coins`,`${draft.price} しまコイン`):L('無料','Free','むりょう')}</p>
     <button type="button" data-clothes-confirm onClick={apply}>{draft.price?L('購入して着る','Buy and wear','かって きる'):L('この姿にする','Apply this look','この すがたに する')}</button>
     <button type="button" data-clothes-cancel onClick={()=>{setChoice(undefined);setNotice(undefined);}}>{L('試着をやめる','Cancel preview','しちゃくを やめる')}</button>
    </div>}
     </div>
    <div className="island-clothes-catalog-shell">
     <div className="island-clothes-search">
      <label><Search size={16} aria-hidden="true"/><span>{L('服の名前で探す','Search outfits by name','ふくの なまえで さがす')}</span>
       <input type="search" data-clothes-search maxLength={CLOTHES_QUERY_LIMIT} value={query} onChange={e=>setFilter(e.currentTarget.value,ownedOnly)}
        onFocus={()=>{held.current.clear();stick.current={x:0,z:0};}} autoComplete="off"
        placeholder={L('例：作務衣、パーカ','Example: samue or hoodie','たとえば「さむえ」')}/></label>
      <div>
       <button type="button" data-clothes-owned-only aria-pressed={ownedOnly} onClick={()=>setFilter(query,!ownedOnly)}>{L('持っている服','Owned outfits','もっている ふく')}</button>
       {(query||ownedOnly)&&<button type="button" data-clothes-clear-search onClick={clearSearch}><X size={15} aria-hidden="true"/>{L('絞り込みを解除','Clear filters','しぼりこみを やめる')}</button>}
       <span data-clothes-results={shownLooks.length} aria-live="polite">{L(`${shownLooks.length}着`,shownLooks.length===1?'1 item':`${shownLooks.length} items`,`${shownLooks.length}ちゃく`)}</span>
      </div>
     </div>
     {page.pages>1&&<nav className="island-clothes-pages" aria-label={L('服の一覧のページ','Outfit catalog pages','ふくの いちらんの ページ')}>
      <button type="button" data-clothes-page-prev aria-controls={catalogId} aria-disabled={page.index===0} onClick={()=>changeCatalogPage(-1)}>
       {L('前へ','Previous','まえへ')}
      </button>
      <span data-clothes-page={page.index+1} data-clothes-pages={page.pages} aria-live="polite" aria-atomic="true">
       {L(`${page.index+1} / ${page.pages} ページ`,`Page ${page.index+1} of ${page.pages}`,`${page.index+1} / ${page.pages} ページ`)}
       <small>{L(`${page.first}〜${page.last}着目`,`Items ${page.first}–${page.last}`,`${page.first}〜${page.last}ちゃくめ`)}</small>
      </span>
      <button type="button" data-clothes-page-next aria-controls={catalogId} aria-disabled={page.index===page.pages-1} onClick={()=>changeCatalogPage(1)}>
       {L('次へ','Next','つぎへ')}
      </button>
     </nav>}
     <div ref={catalog} id={catalogId} role="group" className="clothes-picks island-clothes-catalog" aria-label={L('服の一覧','Outfit catalog','ふくの いちらん')}>
     {!shownLooks.length&&<p>{L('該当する服がありません。','No outfits match.','ぴったりの ふくが ないよ。')}</p>}
     {page.items.map(id=><button type="button" key={id} data-clothes-pick={id} disabled={paused} aria-pressed={(draft?.look??wear)===id} onClick={()=>choose(id)}>
      <IslandCraftLookIcon id={id}/> {name(id)} · {wardrobe?.owned.includes(id)?L('所持','Owned','もっている'):clothesQuote(state,id).price}
     </button>)}
     {wear&&<button type="button" data-clothes-pick="none" disabled={paused} aria-pressed={draft?.look==='none'} onClick={()=>choose('none')}>{name('none')}</button>}
    </div>
    </div>
    </div>
    <section className="island-clothes-design" data-clothes-design-controls>
     <h4>{L('服と傘のマイデザイン','My Design: outfit and umbrella','ふくと かさの マイデザイン')}</h4>
     <p>{L('保存済みの絵をコピーします。','Copies the saved drawing.','ほぞんした えを コピーするよ。')}</p>
     {ownedPreview?<div className="clothes-picks" data-clothes-design-target={ownedPreview}>
      <strong>{name(ownedPreview)}</strong>
      <button type="button" data-clothes-design-apply={ownedPreview} disabled={!canEdit||!canCopy} onClick={()=>changeDesign({kind:'apply',target:ownedPreview,expectedDesign:source?.raw??null})}>{L('模様をつける','Apply pattern','もようを つける')}</button>
      <button type="button" data-clothes-design-remove={ownedPreview} disabled={!canEdit||!visual.pattern} onClick={()=>changeDesign({kind:'remove',target:ownedPreview})}>{L('模様を外す','Remove pattern','もようを はずす')}</button>
     </div>:<p>{L('持っている服を試着すると、模様をつけられます。','Try on an owned outfit to apply a pattern.','もっている ふくに もようを つけられるよ。')}</p>}
     <div className="clothes-picks" data-clothes-design-target="umbrella">
      <strong>{L('傘','Umbrella','かさ')}</strong>
      <button type="button" data-clothes-umbrella-preview aria-pressed={tryUmbrella} disabled={paused} onClick={()=>setTryUmbrella(v=>!v)}>{L('傘を試す','Preview umbrella','かさを ためす')}</button>
      <button type="button" data-clothes-design-apply="umbrella" disabled={!canEdit||!canCopy} onClick={()=>changeDesign({kind:'apply',target:'umbrella',expectedDesign:source?.raw??null})}>{L('傘に模様をつける','Pattern the umbrella','かさに もようを つける')}</button>
      <button type="button" data-clothes-design-remove="umbrella" disabled={!canEdit||!visual.umbrellaPattern} onClick={()=>changeDesign({kind:'remove',target:'umbrella'})}>{L('傘の模様を外す','Remove umbrella pattern','かさの もようを はずす')}</button>
      <button type="button" data-clothes-umbrella-toggle aria-pressed={visual.umbrella} disabled={!canEdit} onClick={()=>{setTryUmbrella(false);changeDesign({kind:'umbrella',open:!visual.umbrella});}}>{visual.umbrella?L('傘をしまう','Put away umbrella','かさを しまう'):L('島で傘をさす','Carry umbrella outdoors','しまでは かさを さす')}</button>
     </div>
     <p role="status" data-clothes-design-status={designNotice??record.code}>{designNotice?designStatus[designNotice]:record.code==='damaged'||record.code==='unavailable'?designStatus[record.code]:!canCopy?designStatus['no-design']:''}</p>
    </section>
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-clothes-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('洋服店の曲を聴く','Play the outfit shop theme','ようふくてんの おんがくを きく')}</button>
  </div>
 </section>;
}
