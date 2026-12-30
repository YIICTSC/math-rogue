import {RegionalStoryDesk} from './RegionalStoryPanel';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,Clock,MessageCircle,ShoppingBag} from 'lucide-react';
import {assetUrl} from '../../../utils/assetPaths';
import {GOODS,RESIDENT_ROLES} from './content';
import {dayAt} from './world';
import {MarketGuestPanel} from './MarketGuestPanel';
import {marketGuest} from './marketGuests';
import {residentDialogue} from './residentJournal';
import {useResidentConversation} from './ResidentConversation';
import {QuarterMaterialDefs,QuarterConstructedPiece,QuarterGroundTile} from './QuarterMaterials';
import {QuarterResidentSvg} from './quarterActors';
import {CityProp} from './CityArchitecture';
import {FieldPad} from './FieldPad';
import {quarterHeroFacing,quarterHeroFrame,type QuarterHeroFacing} from './quarterHeroFacing';
import {INTERIOR_VIEW_BOX,portraitInteriorViewBox,shortLandscapeInteriorViewBox} from './interiorCamera';
import {cityInteriorLayout,interiorFurnitureCells,interiorFurnitureSpan,cityVenueState,cityVenueTitle,cityVenueHours,cityFacilityName,interiorNeighbor,interiorDistance,interiorRoute,INTERIOR_ENTRY,INTERIOR_DESK,INTERIOR_WIDTH,INTERIOR_HEIGHT,type CityVenue} from './cityVenueModel';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

const interiorTileX=(cell:number)=>290+40*(cell%INTERIOR_WIDTH-Math.floor(cell/INTERIOR_WIDTH));

export function CityInterior({s,t,send,id,direct,exit,services,profile,meetOutside}:{s:Adventure;t:Local;send:Send;id:CityVenue;direct:boolean;exit:()=>void;services:React.ReactNode;profile?:(person:string,meet:(id:string)=>void)=>React.ReactNode;meetOutside?:(id:string)=>void}){
 const layout=cityInteriorLayout(s,id),schedule=cityVenueState(s,id);
 const [position,stand]=useState(direct?INTERIOR_DESK:INTERIOR_ENTRY),[face,turn]=useState<QuarterHeroFacing>(0),[path,follow]=useState<number[]>([]);
 const [selected,choose]=useState<string|null>(null),[showServices,reveal]=useState(direct),[showProfile,viewProfile]=useState(false);
 const actor=layout.actors.find(a=>a.resident.id===selected&&interiorDistance(a.cell,position)<=1);
 const nearby=layout.actors.filter(a=>interiorDistance(a.cell,position)<=1);
 const atDesk=schedule.open&&nearby.some(a=>a.staff);
 const selectedActor=actor??nearby.find(a=>a.staff)??nearby[0];
 const canService=schedule.open&&!!selectedActor?.staff;
 const npcConversation=useResidentConversation(schedule.open?selectedActor?.resident.id:undefined,t);
 const mapRef=useRef<SVGSVGElement>(null),padRef=useRef<HTMLDivElement>(null),hudRef=useRef<HTMLElement>(null);
 const [camera,setCamera]=useState(INTERIOR_VIEW_BOX),[railCollapsed,collapseRail]=useState(false);
 const selectedCell=selectedActor?.cell;
 useLayoutEffect(()=>{
  const map=mapRef.current,pad=padRef.current,hud=hudRef.current;
  if(!map||!pad||!hud)return;
  const portrait=window.matchMedia('(orientation: portrait)'),shortLandscape=window.matchMedia('(orientation: landscape) and (max-height:440px)');
  const update=()=>{
   const m=map.getBoundingClientRect(),d=pad.getBoundingClientRect();hud.style.setProperty('--interior-pad-height',d.height+'px');const u=hud.getBoundingClientRect();
   if(shortLandscape.matches){
    const header=map.closest('.sa-city-interior')?.querySelector('header');
    const isOverlay=header&&getComputedStyle(header).position==='absolute';
    const headerBottom=isOverlay?Math.max(0,header.getBoundingClientRect().bottom-m.top):0;
    setCamera(shortLandscapeInteriorViewBox(map.clientWidth,map.clientHeight,u.left-m.left,d.top-m.top,d.right-m.left,headerBottom));return
   }
   if(!portrait.matches){
    // Desktop keeps the original framing until an interaction actually
    // covers the player or selected resident. Compare the baseline transform
    // independent of the current viewBox so responsive measurements cannot
    // alternate between covered and clear states.
    const matrix=map.getScreenCTM(),scale=Math.min(map.clientWidth/660,map.clientHeight/430),ox=m.left+(map.clientWidth-scale*660)/2-5*scale,oy=m.top+(map.clientHeight-scale*430)/2;
    const targets=selectedCell===undefined?[]:[map.querySelector('[data-interior-hero-face]'),map.querySelector(`[data-interior-cell="${selectedCell}"]`)];
    const covered=matrix&&targets.some(target=>{if(!target)return false;const b=target.getBoundingClientRect();
     const left=(b.left-matrix.e)/matrix.a*scale+ox,right=(b.right-matrix.e)/matrix.a*scale+ox,top=(b.top-matrix.f)/matrix.d*scale+oy,bottom=(b.bottom-matrix.f)/matrix.d*scale+oy;
     return [d,u].some(r=>left<r.right+7&&right>r.left-7&&top<r.bottom+7&&bottom>r.top-7);
    });
    setCamera(covered?shortLandscapeInteriorViewBox(map.clientWidth,map.clientHeight,u.left-m.left,d.top-m.top,d.right-m.left):INTERIOR_VIEW_BOX);return;
   }
   // Both dynamic HUDs live in the two bottom corners. Measure their actual
   // top edge (including wrapping, locale, and the currently open services).
   const safeHeight=Math.min(d.top,u.top)-m.top;
   setCamera(portraitInteriorViewBox(map.clientWidth,map.clientHeight,safeHeight,interiorTileX(position),selectedCell===undefined?undefined:interiorTileX(selectedCell)));
  };
  update();const observer=new ResizeObserver(update);observer.observe(map);observer.observe(pad);observer.observe(hud);
  portrait.addEventListener('change',update);shortLandscape.addEventListener('change',update);window.addEventListener('resize',update);
  return ()=>{observer.disconnect();portrait.removeEventListener('change',update);shortLandscape.removeEventListener('change',update);window.removeEventListener('resize',update)};
 },[position,selectedCell,railCollapsed]);
 function step(d:number){
  follow([]);const next=interiorNeighbor(position,d);
  if(!layout.can(next))return;
  turn(quarterHeroFacing(d));stand(next);choose(null);viewProfile(false);
 }
 function walk(target:number){
  const walk=interiorRoute(layout,position,target).slice(1);if(!walk.length)return;
  choose(null);viewProfile(false);follow(walk);
 }
 useEffect(()=>{
  if(!path.length)return;const next=path[0];
  if(!layout.can(next)){follow([]);return}
  const d=[0,1,2,3].find(d=>interiorNeighbor(position,d)===next);
  if(d===undefined){follow([]);return}
  const timer=setTimeout(()=>{turn(quarterHeroFacing(d));stand(next);follow(p=>p.slice(1))},window.matchMedia('(prefers-reduced-motion: reduce)').matches?18:100);
  return ()=>clearTimeout(timer);
 },[path,position,s.time]);
 useEffect(()=>{if(!canService)reveal(false)},[canService]);
 useEffect(()=>{if(!showServices)return;const frame=requestAnimationFrame(()=>{const hud=hudRef.current,panel=hud?.querySelector<HTMLElement>('[data-interior-service-panel]');if(hud&&panel){const close=hud.querySelector<HTMLElement>('[data-interior-detail-close]');const inset=close&&close.getClientRects().length?close.getBoundingClientRect().height+4:0;hud.scrollTop+=panel.getBoundingClientRect().top-hud.getBoundingClientRect().top-inset;}});return ()=>cancelAnimationFrame(frame)},[showServices]);
 // A room schedule can change while talking. Don't move the actor into a
 // visitor's tile; vacate to the nearest passable neighbor if required.
 useEffect(()=>{if(!layout.can(position)){
  const d=[0,1,2,3].find(d=>layout.can(interiorNeighbor(position,d)));
  if(d!==undefined)turn(quarterHeroFacing(d));
  stand(d===undefined?INTERIOR_ENTRY:interiorNeighbor(position,d));follow([]);choose(null);viewProfile(false);
 }},[s.time,position]);
 const uid='interior-'+React.useId().replace(/[^a-z0-9-]/gi,'');
 const coords=(cell:number)=>({x:interiorTileX(cell),y:92+20*(cell%INTERIOR_WIDTH+Math.floor(cell/INTERIOR_WIDTH))});
 const cells=Array.from({length:INTERIOR_WIDTH*INTERIOR_HEIGHT},(_,i)=>i).sort((a,b)=>coords(a).y-coords(b).y);
 const at=(cell:number)=>{const p=coords(cell);return 'translate('+p.x+' '+p.y+')'};
 const title=t(cityVenueTitle(s,id)),day=dayAt(s.time),functionName=id.startsWith('site-')?cityFacilityName(s,id):undefined;
 const actorMap=new Map(layout.actors.map(a=>[a.cell,a]));
 const propMap=new Map(layout.props.map(p=>[interiorFurnitureCells(p).at(-1)??p.cell,p]));
 const approachable=(cell:number)=>[0,1,2,3].map(d=>interiorNeighbor(cell,d)).filter(layout.can)
  .map(cell=>({cell,length:interiorRoute(layout,position,cell).length})).filter(v=>v.length>0).sort((a,b)=>a.length-b.length)[0]?.cell;
 const target=layout.actors.find(a=>a.staff),targetCell=target?approachable(target.cell):undefined;
 function approachActor(npc:typeof layout.actors[number]){
  const cell=approachable(npc.cell);
  if(cell!==undefined&&cell!==position)walk(cell);
  choose(npc.resident.id);viewProfile(false);collapseRail(false);
 }
 const meet=(person:string)=>{
  const here=layout.actors.find(a=>a.resident.id===person);
  if(here){approachActor(here);reveal(false);}
  else meetOutside?.(person);
 };
 const guest=marketGuest(s),guestSelected=selectedActor?.resident.id===guest?.id&&!!guest;
 const talk=selectedActor?residentDialogue(s,selectedActor.resident)??RESIDENT_ROLES[selectedActor.resident.role].lines[0]:null;
 return <section className="sa-city-interior" data-interior-width={INTERIOR_WIDTH} data-interior-height={INTERIOR_HEIGHT} data-city-interior={id} data-interior-open={schedule.open} data-interior-position={position}>
  <header><strong><span data-city-interior-place-name>{title}</span> <small>{functionName&&<span data-interior-service-name>{t(functionName)} · </span>}{cityVenueHours(s,id,t)} · {layout.actors.length} {t(['人','people','にん'])}</small></strong><button type="button" data-plaza-back="" data-interior-exit="" onClick={exit}><ArrowLeft size={16}/>{t(['市街へ戻る','Return outside','そとへ もどる'])}</button></header>
  <div className="sa-interior-layout">
   <div className="sa-interior-field">
    <svg data-room={id} data-position={position} ref={mapRef} viewBox={camera} className="sa-interior-map" aria-label={title}>
     <QuarterMaterialDefs prefix={uid}/>
     <g opacity={.96}>
      {cells.map(i=><g key={i} transform={at(i)}>
       <QuarterGroundTile prefix={uid} material={layout.theme.floor} variation={i}/>
       {i<INTERIOR_WIDTH&&<g transform="translate(40 -20)"><QuarterConstructedPiece prefix={uid} material={layout.theme.wall} shape={1} joinStart={i>0} joinEnd={i<INTERIOR_WIDTH-1}/></g>}
       {i%INTERIOR_WIDTH===0&&<g transform="translate(-40 -20)"><QuarterConstructedPiece prefix={uid} material={layout.theme.wall} shape={1} flip joinStart={i>0} joinEnd={i<(INTERIOR_HEIGHT-1)*INTERIOR_WIDTH}/></g>}
       {i===INTERIOR_ENTRY&&<path d="M-31 1 0-15 31 1 0 17Z" fill="#e9d69a" stroke="#917044" strokeWidth={2}/>}
      </g>)}
     </g>
     {cells.filter(layout.can).map(i=><polygon key={i} data-floor={i} transform={at(i)} points="0,-20 40,0 0,20 -40,0" fill={path.includes(i)?'#f7e3a766':'transparent'} stroke={i===position?'#ffe8a8':path.includes(i)?'#fff4bc':'transparent'} tabIndex={0} role="button" aria-label={t(['移動','Move','いどう'])+' '+(i%INTERIOR_WIDTH+1)+','+(Math.floor(i/INTERIOR_WIDTH)+1)} onClick={()=>walk(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();walk(i)}}}/>)}
     {cells.map(i=>{
      const p=propMap.get(i),npc=actorMap.get(i),span=p?interiorFurnitureSpan(p):[1,1];
      return <g key={i} transform={at(i)} pointerEvents="none">
       {p&&<g data-interior-furniture={p.id} data-interior-furniture-cell={p.cell} data-interior-furniture-dir={p.dir} data-interior-furniture-front={p.front} data-interior-furniture-wall={p.backWall} data-interior-furniture-head={p.headWall} data-interior-furniture-span={span.join("x")}><CityProp id={p.id} dir={p.dir} size={p.size} offsetX={-(span[0]-span[1])*20} offsetY={-(span[0]+span[1]-2)*10}/></g>}
       {npc&&<g data-interior-resident={npc.resident.id} data-interior-staff={npc.staff} data-market-guest-actor={npc.resident.id===guest?.id||undefined} data-interior-cell={i} pointerEvents="auto" style={{cursor:'pointer'}} role="button" tabIndex={0} aria-label={t(npc.resident.name)} onClick={()=>approachActor(npc)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();approachActor(npc)}}}>
        <rect x={-44} y={-90} width={88} height={98} fill="transparent"/><ellipse rx={17} ry={7} fill="#0b252288" stroke={npc.staff?'#ffe394':'#a4bab0'}/><QuarterResidentSvg role={npc.resident.role} residentId={npc.resident.id} direction={1} carrier={70}/>
        <rect x={-44} y={-88} width={88} height={20} rx={5} fill={npc.staff?'#775328':'#25484b'} stroke="#e4c995"/>
        <text textAnchor="middle" y={-74} fontSize={11} fill="#fff4d2">{t(npc.resident.name)}</text>
       </g>}
       {i===position&&<g><ellipse rx={19} ry={8} fill="#fff0aa" stroke="#3e4d39"/><svg x={-39} y={-75} width={78} height={78} viewBox={quarterHeroFrame(face)} data-interior-hero-face={face} overflow="hidden"><image width={2} height={2} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/></svg></g>}
      </g>;
     })}
    </svg>
    <div ref={padRef} className="sa-interior-pad"><FieldPad t={t} tag="interior-step" can={d=>layout.can(interiorNeighbor(position,d))} move={step}/></div>
   </div>
   <aside ref={hudRef} className="sa-interior-actions" data-interior-rail-collapsed={railCollapsed}>
     {(canService&&showServices&&services||showProfile&&profile)&&<button type="button" data-interior-detail-close className="sa-interior-detail-close" onClick={()=>{reveal(false);viewProfile(false);if(hudRef.current)hudRef.current.scrollTop=0}}>{t(['詳細を閉じる','Close details','くわしくみるのを とじる'])}</button>}
     <button type="button" className="sa-interior-rail-toggle" data-interior-rail-toggle="" aria-expanded={!railCollapsed} onClick={()=>collapseRail(v=>!v)}>{railCollapsed?t(['操作を表示','Show actions','そうさを みる']):t(['盤面を広く','Expand room','へやを ひろく'])}</button>
     <div className="sa-interior-location"><small>{t(['現在地','Position','いまの ばしょ'])} {position%INTERIOR_WIDTH+1},{Math.floor(position/INTERIOR_WIDTH)+1}</small>
      {schedule.open&&targetCell!==undefined&&!atDesk&&<button type="button" data-interior-guide="" onClick={()=>walk(targetCell)}>{t(['店員のそばへ','Walk to counter','みせの ひとの そばへ'])}</button>}
     </div>
    {!schedule.open?<p role="status" data-interior-closed><Clock size={16}/> {cityVenueHours(s,id,t)}. {t(['店員は持ち場を離れました。退出できます。','The staff have left. You can return outside.','みせの ひとは いなくなった。そとへ もどれるよ。'])}</p>:<>
     {!nearby.length&&<p className="sa-hint">{t(['店内を歩いて、店員や来客の隣で話すことができます。','Walk around and stand beside staff or a visitor to interact.','みせを あるいて ひとの となりで はなそう。'])}</p>}
     {canService&&services&&<button type="button" data-interior-service="" className="sa-primary" aria-expanded={showServices} onClick={()=>reveal(v=>!v)}><ShoppingBag size={17}/>{t(['サービスを見る','View services','サービスを みる'])}</button>}

     {nearby.length>0&&<div className="sa-inline" data-interior-nearby>{nearby.map(a=><button type="button" key={a.resident.id} aria-pressed={selectedActor===a} data-interior-select={a.resident.role} onClick={()=>{choose(a.resident.id);reveal(a.staff&&direct);viewProfile(false)}}>{t(a.resident.name)}</button>)}</div>}
     {guestSelected?<MarketGuestPanel s={s} t={t} send={send} id={guest!.id}/>:selectedActor&&<article data-interior-dialogue="">
      <strong>{t(selectedActor.resident.name)} · {t(RESIDENT_ROLES[selectedActor.resident.role].job)} · {t(['親しさ','Trust','したしさ'])} {s.friends[selectedActor.resident.id]?.trust??0}/8</strong>
      {talk&&<blockquote>{t(talk)}</blockquote>}
      <button type="button" data-interior-talk="" disabled={s.friends[selectedActor.resident.id]?.visitedDay===day} onClick={()=>npcConversation.start(s,selectedActor.resident,'talk',()=>send({type:'social',id:selectedActor.resident.id,verb:'talk'}))}><MessageCircle size={16}/>{t(['話す','Talk','はなす'])}</button>
      <button type="button" data-interior-gift="" disabled={s.friends[selectedActor.resident.id]?.offeredDay===day||!s.goods[RESIDENT_ROLES[selectedActor.resident.role].gift]} onClick={()=>npcConversation.start(s,selectedActor.resident,'gift',()=>send({type:'social',id:selectedActor.resident.id,verb:'gift'}))}>{t(['贈り物','Give a gift','おくりもの'])} · {t(GOODS[RESIDENT_ROLES[selectedActor.resident.role].gift].name)} ×1</button>
      {selectedActor.staff&&<button type="button" data-interior-assist="" disabled={s.friends[selectedActor.resident.id]?.offeredDay===day} onClick={()=>npcConversation.start(s,selectedActor.resident,'assist',()=>send({type:'social',id:selectedActor.resident.id,verb:'assist'}))}>{t(['手伝う','Help with work','てつだう'])} · 3h</button>}
      {npcConversation.panel}
      {selectedActor.staff&&selectedActor.resident.role==='reader'&&<RegionalStoryDesk key={selectedActor.resident.id} s={s} t={t} send={send} id={id} cell={position} resident={selectedActor.resident.id}/>}
      {profile&&<button type="button" data-interior-profile="" aria-expanded={showProfile} onClick={()=>viewProfile(v=>!v)}>{t(['詳しい交流','More interactions','もっと はなす'])}</button>}
      {showProfile&&profile&&<div data-interior-profile-panel>{profile(selectedActor.resident.id,meet)}</div>}

     </article>}
     {canService&&showServices&&services&&<div data-interior-service-panel="">{services}</div>}
    </>}
    <small>{t(['内装探索と会話は実際の世界時計・住民状態に連動しています。','The room follows the real clock and resident state.','みせの ひとは じかんに あわせて うごくよ。'])}</small>
   </aside>
  </div>
 </section>;
}
