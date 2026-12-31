import {FRONTIER_FURNITURE_GAMES,frontierRecreationGameNames} from './frontierRecreationCatalog';
import type {LanguageMode} from '../../../types';
import {CITY_HOME_ID,cityDwelling,cityHomeBuilt,cityLandPrice} from './cityProperty';
import React,{useLayoutEffect,useMemo,useRef,useState} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {addressKey,atOffset,DIRECTIONS,hourAt,isNight,pointKey,townAt,type Point} from './world';
import type {Adventure} from './state';
import type {Local} from './ui';
import type {townDistricts} from './TownDistrictView';
import {QuarterResidentSvg} from './quarterActors';
import {FieldPad} from './FieldPad';
import {CityMapLabels,type CityMapLabel} from './CityMapLabels';
import {quarterHeroFacing,quarterHeroFrame,type QuarterHeroFacing} from './quarterHeroFacing';
import {CITY_EXTENT,cityDistance,cityEntryGate,cityLayout,cityRoute,cityUtilitySites,cityUtilityNear,type CityUtility} from './cityLayout';
import {QuarterMaterialDefs} from './QuarterMaterials';
import {cityPeople,cityVenueState,cityVenueHours,cityFacilityName,isCityVenue,type CityVenue} from './cityVenueModel';
import {CityGround,CityBuilding,CityEstatePlot,CityProp,cityHomeFinish,cityDecoration,cityCottage} from './CityArchitecture';

const base='sprites/frontier-quarter/';
const gx=(p:Point)=>(p.x-p.y)*36,gy=(p:Point)=>(p.x+p.y)*18;
const block='M-36 0 0 -18 36 0 0 18Z';
// Material patterns and the ground artwork depend only on the immutable
// city layout, tile, and material prefix. Keep their existing SVG subtrees
// stable during camera/route updates; the route overlay, people, label fit
// and hero remain live on every step. Coordinate values are compared because
// CityField recreates its visible point objects when the player moves.
const CityMaterialDefs=React.memo(QuarterMaterialDefs);
const CityStaticGround=React.memo(CityGround,(a,b)=>a.prefix===b.prefix&&a.map===b.map&&a.kind===b.kind&&a.p.x===b.p.x&&a.p.y===b.p.y);
const CityStaticProp=React.memo(CityProp);


export function CityField({s,t,groups,visit,shop,home,exit,pos,setPos,face,turn,arrival,road,back,backLabel,initialDestination,hobby,utility,performance,homestead}:{
 s:Adventure;t:Local;groups:ReturnType<typeof townDistricts>;visit:(id:string)=>void;
 shop:(id:CityVenue)=>void;home:()=>void;exit:()=>void;pos:Point;setPos:(p:Point)=>void;face:QuarterHeroFacing;turn:(p:QuarterHeroFacing)=>void;arrival?:boolean;road?:()=>void;back?:()=>void;backLabel?:string;initialDestination?:string;hobby?:()=>void;utility?:(id:CityUtility)=>void;performance?:()=>void;homestead?:()=>void;
}){
 const [overview,zoom]=useState(false),[destination,pick]=useState(initialDestination??'');
 const mapRef=useRef<SVGSVGElement>(null),guideRef=useRef<HTMLDivElement>(null),controlsRef=useRef<HTMLDivElement>(null);
 const [safeShift,shift]=useState(0);
 // The wide desktop camera stays unchanged. On small touch viewports, an expanded
 // district/entry guide can cover the lower half of the large player sprite.
 // Measure its actual bound (including atlas overhang) and move the camera
 // only as far up as needed; never alter logical coordinates or projection size.
 useLayoutEffect(()=>{
  const map=mapRef.current,guide=guideRef.current,pad=controlsRef.current?.querySelector('.sa-field-pad');
  if(!map||!guide||!pad)return;
  const media=window.matchMedia('(orientation: portrait) and (max-width:430px), (orientation: landscape) and (max-height:540px)');
  const measure=()=>{
   if(overview||!media.matches){shift(0);return}
   const sprite=map.querySelector('[data-city-hero-face]'),matrix=map.getScreenCTM();
   if(!sprite||!matrix||matrix.d<=0)return;
   const r=sprite.getBoundingClientRect(),m=map.getBoundingClientRect();
   const applied=(map.viewBox.baseVal.y-(gy(pos)-225))*matrix.d;
   // Recover the original projected sprite bounds from the shifted viewBox
   // so resize/translation cannot oscillate between covered and clear.
   const obstacles=[guide,pad].map(e=>e.getBoundingClientRect()).filter(b=>r.left<b.right+5&&r.right>b.left-5);
   const limit=Math.min(m.bottom-5,...obstacles.map(b=>b.top-6));
   const pixels=Math.min(Math.max(0,r.bottom+applied-limit),Math.max(0,r.top+applied-m.top-6));
   const next=pixels/matrix.d;shift(old=>Math.abs(old-next)<.15?old:next);
  };
  measure();const observer=new ResizeObserver(measure);observer.observe(map);observer.observe(guide);observer.observe(pad);
  media.addEventListener('change',measure);return ()=>{observer.disconnect();media.removeEventListener('change',measure)};
 },[pos.x,pos.y,overview,destination,s.time]);

 const key=addressKey(s.location),map=useMemo(()=>cityLayout(s.location),[key]);
 const {tile,can:passable}=map,night=isNight(s.time);
 const prefix='city-'+React.useId().replace(/[^a-z0-9-]/gi,'');
 const owned=!!cityDwelling(s),built=cityHomeBuilt(s),homeFinish=cityHomeFinish(cityDwelling(s));
 const sites=map.sites.map(site=>{
  const group=groups.find(g=>g.id===site.id);
  const title=site.id===CITY_HOME_ID?t(built?['自宅','Your home','じぶんの いえ']:owned?['所有地','Owned land','じぶんの とち']:['売地','Land for sale','うりち']):group?t(group.title):site.id==='market'?t(['交易所','Trading post','こうえきじょ']):t(['月灯りの宿','Moonlit Inn','つきあかりの やど']);
  const service=isCityVenue(site.id)&&site.id.startsWith('site-')?cityFacilityName(s,site.id):undefined;
  return {...site,title,group,service:service?t(service):undefined};
 });
 const utilities=utility?cityUtilitySites().map(u=>({...u,title:t(u.id==='landmark'?townAt(s.location).landmark:u.title)})):[];
 const nearbyUtility=utilities.find(u=>cityUtilityNear(pos,u.id));
 const nearest=sites.slice().sort((a,b)=>cityDistance(a.point,pos)-cityDistance(b.point,pos))[0];
 const near=cityDistance(nearest.point,pos)<=1;
 const schedule=isCityVenue(nearest.id)?cityVenueState(s,nearest.id):null;
 const roster=cityPeople(s);
 const gates=[0,1,2,3].map(direction=>{const point=cityEntryGate(direction);return {id:"gate-"+direction,point,door:point,title:t(DIRECTIONS[(direction+2)%4])+t(["門"," gate","もん"]),direction};});
 const gate=gates.find(g=>cityDistance(g.point,pos)<=1);
 const destinations=[...sites,...utilities,...gates];
 // A map annotation is a short proper place name. Wayfinding is a different
 // surface: it also names the actual local service without crowding the map.
 const recreation=FRONTIER_FURNITURE_GAMES[map.biome];
 const recreationNames=hobby?frontierRecreationGameNames(map.biome,t(['JAPANESE','ENGLISH','HIRAGANA']) as LanguageMode):[];
 const recreationGuideNames=recreationNames.map((name,i)=>recreation.games[i]==='snowboard'?'FROSTLINE ('+name+')':name);
 const guideService=(a:typeof destinations[number])=>a.id==='square'&&hobby?[t(recreation.name),...recreationNames].join(' · '):'service' in a?a.service:undefined;
 const guideTitle=(a:typeof destinations[number])=>a.title+(guideService(a)?' · '+guideService(a):'');
 const goal=destinations.find(a=>a.id===destination);
 const route=goal?cityRoute(map,pos,goal.door):[];
 const routeKeys=new Set(route.map(pointKey));
 const tiles=[];
 // Continue the approach road and surrounding landscape beyond the city gate
 // visually. Outside scenery has no collision, services, travel or save state.
 const extent=overview?CITY_EXTENT:CITY_EXTENT+8;
 for(let x=-extent;x<=extent;x++)for(let y=-extent;y<=extent;y++){
  const p={x,y},u=gx(p),v=gy(p);
  if(!overview&&(Math.abs(u-gx(pos))>465||Math.abs(v-gy(pos))>350))continue;
  const outer=Math.max(Math.abs(x),Math.abs(y))>CITY_EXTENT;
  tiles.push({p,u,v,kind:outer?x===0||y===0?'road' as const:'garden' as const:tile(p),outer});
 }
 tiles.sort((a,b)=>a.v-b.v);
 const nearHobby=cityDistance(pos,{x:0,y:0})<=1;
 const hobbyClick=()=>{if(nearHobby)hobby?.();else pick('square')};
 const campaign=t(['市街を歩く','Walk the city','まちを あるく']);
 const view=overview?'-900 -554 1800 1080':[gx(pos)-342,gy(pos)-225+safeShift,684,420].join(' ');
 function can(d:number){return passable(atOffset(pos,d))}
 function move(d:number){if(can(d)){turn(quarterHeroFacing(d));setPos(atOffset(pos,d))}}
 const labels:CityMapLabel[]=destinations.map(a=>{
  const distance=cityDistance(a.point,pos),isGate=a.id.startsWith('gate-'),accent=gate?.id===a.id||near&&a.id===nearest.id;
  return {id:a.id,title:a.title,x:gx(a.point),y:gy(a.point)-(isGate?80:a.id==='square'?56:a.id.startsWith('site-')?108:86),groundY:gy(a.point),priority:a.id===destination?3:accent?2:0,distance,accent:accent||a.id===destination};
 });
 const siteAt=new Map(sites.flatMap(site=>site.footprint.map(p=>[pointKey(p),site] as const)));
 const actorTile=new Map(sites.map(site=>[pointKey(site.door),site]));
 return <div data-city-field="" data-city-at-gate={gate?.direction} className="sa-city-field">
  <header className="sa-city-head">
   <h1>{t(townAt(s.location).name)} <small>{pos.x}, {pos.y} · {hourAt(s.time)}:00</small></h1>
   <button type="button" onClick={()=>zoom(!overview)} data-city-overview aria-pressed={overview}>{overview?campaign:t(['全景','Overview','ぜんけい'])}</button>
   {(!arrival||cityDistance(pos,{x:0,y:0})<=1)&&<button type="button" data-city-square="" onClick={exit}>{t(['広場へ','Town square','ひろばへ'])}</button>}
   {gate&&road&&<button type="button" data-city-road-exit="" onClick={road}>{t(['街道へ','Road map','かいどうへ'])}</button>}
   {back&&<button type="button" data-plaza-back="" onClick={back}>{backLabel}</button>}
  </header>
  <div className="sa-city-stage">
   <svg ref={mapRef} data-city-biome={map.biome} viewBox={view} preserveAspectRatio={overview?"xMidYMid meet":"xMidYMid slice"} className="sa-city-map" aria-label={campaign} data-city-position={pointKey(pos)}>
    <CityMaterialDefs prefix={prefix}/>
    <defs><linearGradient id="city-sky" x2="0" y2="1"><stop stopColor={night?'#193345':'#315965'}/><stop offset="1" stopColor={night?'#10252b':'#527b72'}/></linearGradient></defs>
    <rect x={-1600} y={-1000} width={3200} height={2000} fill="url(#city-sky)"/>
    <g opacity={night?.78:1}>
    {tiles.map(({p,u,v,kind,outer})=><g key={pointKey(p)} data-city-outer-land={outer||undefined} transform={'translate('+u+' '+v+')'}>
     <CityStaticGround prefix={prefix} map={map} p={p} kind={kind}/>
     {routeKeys.has(pointKey(p))&&<circle r={4} fill="#fff4b6" stroke="#94703d" strokeWidth={1.5}/>}
     {goal&&pointKey(goal.door)===pointKey(p)&&<path d={block} fill="none" stroke="#ffe493" strokeWidth={4}/>}
    </g>)}
    </g>
    {tiles.map(({p,u,v,kind,outer})=>{
     if(outer)return null;
     const site=siteAt.get(pointKey(p)),actor=actorTile.get(pointKey(p)),player=pointKey(p)===pointKey(pos);
     const cottage=cityCottage(map,p,kind);
     const civic=utilities.find(u=>pointKey(u.point)===pointKey(p));
     const decoration=cottage||civic?null:cityDecoration(map,p,kind,actor);
     return <g key={pointKey(p)} transform={'translate('+u+' '+v+')'}>
      {kind==='estate'&&!built&&<g data-city-estate-marker={owned?'owned':'sale'}><CityEstatePlot prefix={prefix} map={map} p={p} owned={owned}/>{site&&pointKey(site.point)===pointKey(p)&&<g><path d="M0 0v-31" stroke="#503d30" strokeWidth={3}/><rect x={-16} y={-38} width={32} height={20} rx={3} fill={owned?'#496b58':'#7a5138'} stroke="#f7dfb4"/><text y={-25} textAnchor="middle" fill="#fff2d2" fontSize={9}>{owned?'✓':'G'}</text></g>}</g>}
      {(kind==='foundation'||kind==='estate'&&built)&&site&&<CityBuilding prefix={prefix} map={map} p={p} site={site} night={night} homeFinish={kind==='estate'?homeFinish:undefined}/>}
      {civic&&<g data-city-utility-marker={civic.id}><CityStaticProp id={civic.prop} size={80}/></g>}
      {cottage&&!civic&&<CityBuilding prefix={prefix} map={map} p={p} site={cottage} night={night}/>}
      {decoration&&<CityStaticProp id={decoration.id} size={decoration.size} offsetX={decoration.x} offsetY={decoration.y}/>}
      {actor?.group?.people.filter(person=>person.available&&roster.some(p=>p.resident.id===person.resident.id&&p.place===actor.id&&!isCityVenue(actor.id))).map((npc,i)=><g key={npc.resident.id} transform={`translate(${i%2?20:-20} ${Math.floor(i/2)*12-4})`} data-city-resident={npc.resident.id}><QuarterResidentSvg role={npc.resident.role} residentId={npc.resident.id} direction={1} carrier={49}/></g>)}
      {gates.filter(g=>pointKey(g.point)===pointKey(p)).map(g=><g key={g.id} data-city-gate={g.direction} pointerEvents="none"><path d="M-28 4V-64H28V4" fill="none" stroke="#4b3a2e" strokeWidth={12}/><path d="M-28 4V-64H28V4" fill="none" stroke="#c2a374" strokeWidth={7}/><path d="M-35 -64H35" stroke="#765546" strokeWidth={8}/></g>)}
      {hobby&&p.x===0&&p.y===0&&<g data-city-furniture-marker="" transform="translate(-34 -34)" role="button" tabIndex={0} aria-label={t(recreation.name)} onClick={hobbyClick} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();hobbyClick()}}} style={{cursor:'pointer'}}>
       <path d="M0 28V-8" stroke="#715039" strokeWidth={6}/><rect x={-30} y={-38} width={60} height={34} rx={5} fill="#314c4f" stroke="#f6d8a5" strokeWidth={2}/>
       {recreation.games.map((game,i)=><image key={game} href={assetUrl('sprites/rpg/furniture/'+game+'.webp')} x={-28+i*28} y={-36} width={28} height={28}/>)}
       <circle r={4} cy={-8} fill="#e8db9c"/>
      </g>}
      {player&&<g><ellipse rx={18} ry={8} fill="#fff1a9" stroke="#29443a" strokeWidth={2}/><svg x={-35} y={-65} width={70} height={70} viewBox={quarterHeroFrame(face)} data-city-hero-face={face} overflow="hidden"><image width={2} height={2} href={assetUrl(base+s.character.portrait+'.webp')}/></svg></g>}
     </g>
    })}
   </svg>
   <CityMapLabels labels={labels} view={view} overview={overview}/>
  </div>
  <div ref={controlsRef} className="sa-city-controls">
   <FieldPad tag="city-step" t={t} can={can} move={move}/>
   <div ref={guideRef} className="sa-city-guide" aria-live="polite">
    <label>{t(['案内する地区','Guide to district','あんない する ちく'])}<select data-city-guide aria-label={t(['案内する地区','Guide to district','あんない する ちく'])} value={destination} title={goal?guideTitle(goal):undefined} onChange={e=>pick(e.target.value)}><option value="">{t(['指定なし','No destination','していなし'])}</option>{destinations.map(a=><option key={a.id} value={a.id} data-city-guide-place={a.title} data-city-guide-service={guideService(a)}>{guideTitle(a)}</option>)}</select></label>
    {goal&&<small data-city-route={route.length-1}>{route.length===1&&(near&&goal.id===nearest.id||gate?.id===goal.id||nearbyUtility?.id===goal.id)?t(['到着','Arrived','とうちゃく']):<>{goal.title} · {Math.max(0,route.length-1)} {t(['歩','steps','ほ'])}</>}</small>}
    {goal?.id==='square'&&hobby&&<small data-city-guide-games style={{overflowWrap:'anywhere'}}>{recreationGuideNames.join(' / ')}</small>}
    <div className="sa-city-near"><strong>{gate?gate.title:nearbyUtility?.title??nearest.title}</strong>
    {gate&&homestead&&<button type="button" data-city-homestead className="sa-primary" onClick={homestead}>{t(['自分の拠点へ','Return to homestead','じぶんの きょてんへ'])}</button>}
    {gate?<small data-city-arrival-hint="" title={t(['町の入口です。十字キーで街を歩きましょう。','Town entrance. Walk into town using the direction pad.','まちの いりぐち。じゅうじキーで あるこう。'])}>{t(['十字キーで入町','Use arrows to enter','じゅうじキーで あるく'])}</small>:nearbyUtility?<button type="button" data-city-utility-open={nearbyUtility.id} className="sa-primary" onClick={()=>utility?.(nearbyUtility.id)}>{nearbyUtility.title}</button>:near?<div className="sa-inline" style={{flexWrap:'wrap'}}>
     {performance&&nearHobby&&<button type="button" data-city-performance onClick={performance}>{t(['広場の演奏','Square performance','ひろばの えんそう'])}</button>}
     {hobby&&nearHobby&&<button type="button" data-city-furniture-enter="" className="sa-primary" onClick={hobbyClick}>🎲 {t(recreation.name)}</button>}
     {nearest.id===CITY_HOME_ID?<button type="button" data-city-land-enter="" className="sa-primary" onClick={home}>{t(owned?['自宅を建築・編集','Build / edit home','いえを つくる']:['土地の利権を見る','View land rights','とちの りけんを みる'])}{!owned&&' · '+cityLandPrice(s)+' G'}</button>:schedule&&isCityVenue(nearest.id)?<>
       {nearest.service&&<small data-city-service-name>{nearest.service}</small>}<small data-city-hours={schedule.open?'open':'closed'}>{cityVenueHours(s,nearest.id,t)} · {schedule.staff.length+schedule.patrons.length} {t(['人','people','にん'])}</small>
       <button type="button" data-city-enter="" data-city-venue={nearest.id} disabled={!schedule.open} className="sa-primary" onClick={()=>{if(isCityVenue(nearest.id)&&cityVenueState(s,nearest.id).open)shop(nearest.id)}}>{t(['入る','Enter','はいる'])}</button>
     </>:nearest.group?.people.length?nearest.group.people.filter(p=>roster.some(r=>r.resident.id===p.resident.id&&r.place===nearest.id)).map(p=><button key={p.resident.id} data-city-visit={p.resident.id} type="button" disabled={!p.available} onClick={()=>visit(p.resident.id)}>{t(p.resident.name)}</button>):<small>{t(['今は誰もいません','Nobody here now','いまは だれも いません'])}</small>}
    </div>:<small>{t(['施設の隣で入店・会話','Stand beside a site to enter or chat','となりで はなす'])}</small>}
    </div>
   </div>
  </div>
 </div>
}
