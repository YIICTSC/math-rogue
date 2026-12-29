import React,{useMemo,useState} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {addressKey,atOffset,hourAt,isNight,pointKey,townAt,type Point} from './world';
import type {Adventure} from './state';
import type {Local} from './ui';
import type {townDistricts} from './TownDistrictView';
import {QuarterResidentSvg} from './quarterActors';
import {FieldPad} from './FieldPad';
import {CITY_EXTENT,CITY_PALETTES,cityDistance,cityLayout,cityRoute} from './cityLayout';

const base='sprites/frontier-quarter/';
const gx=(p:Point)=>(p.x-p.y)*36,gy=(p:Point)=>(p.x+p.y)*18;
const block='M-36 0 0 -18 36 0 0 18Z';

export function CityField({s,t,groups,visit,shop,exit,pos,setPos}:{
 s:Adventure;t:Local;groups:ReturnType<typeof townDistricts>;visit:(id:string)=>void;
 shop:(id:'inn'|'market')=>void;exit:()=>void;pos:Point;setPos:(p:Point)=>void;
}){
 const [face,turn]=useState(1),[overview,zoom]=useState(false),[destination,pick]=useState('');
 const key=addressKey(s.location),map=useMemo(()=>cityLayout(s.location),[key]);
 const {biome,seed,tile,can:passable}=map,night=isNight(s.time),palette=CITY_PALETTES[biome];
 const sites=map.sites.map(site=>{
  const group=groups.find(g=>g.id===site.id);
  const title=group?t(group.title):site.id==='market'?t(['交易所','Trading post','こうえきじょ']):t(['月灯りの宿','Moonlit Inn','つきあかりの やど']);
  return {...site,title,group};
 });
 const nearest=sites.slice().sort((a,b)=>cityDistance(a.point,pos)-cityDistance(b.point,pos))[0];
 const near=cityDistance(nearest.point,pos)<=1;
 const goal=sites.find(a=>a.id===destination);
 const route=goal?cityRoute(map,pos,goal.door):[];
 const routeKeys=new Set(route.map(pointKey));
 const tiles=[];
 for(let x=-CITY_EXTENT;x<=CITY_EXTENT;x++)for(let y=-CITY_EXTENT;y<=CITY_EXTENT;y++){
  const p={x,y},u=gx(p),v=gy(p);
  if(!overview&&(Math.abs(u-gx(pos))>465||Math.abs(v-gy(pos))>350))continue;
  tiles.push({p,u,v,kind:tile(p)});
 }
 tiles.sort((a,b)=>a.v-b.v);
 const campaign=t(['市街を歩く','Walk the city','まちを あるく']);
 const view=overview?'-900 -554 1800 1080':[gx(pos)-342,gy(pos)-225,684,420].join(' ');
 function can(d:number){return passable(atOffset(pos,d))}
 function move(d:number){if(can(d)){turn([3,0,1,2][d]);setPos(atOffset(pos,d))}}
 const siteAt=new Map(sites.flatMap(site=>site.footprint.map(p=>[pointKey(p),site] as const)));
 const actorTile=new Map(sites.map(site=>[pointKey(site.door),site]));
 return <div data-city-field="" className="sa-city-field">
  <header className="sa-city-head">
   <strong>{t(townAt(s.location).name)} <small>{pos.x}, {pos.y} · {hourAt(s.time)}:00</small></strong>
   <button type="button" onClick={()=>zoom(!overview)} data-city-overview aria-pressed={overview}>{overview?campaign:t(['全景','Overview','ぜんけい'])}</button>
   <button type="button" onClick={exit}>{t(['広場に戻る','Return to square','ひろばに もどる'])}</button>
  </header>
  <div className="sa-city-stage">
   <svg viewBox={view} preserveAspectRatio={overview?"xMidYMid meet":"xMidYMid slice"} className="sa-city-map" aria-label={campaign} data-city-position={pointKey(pos)}>
    <defs><linearGradient id="city-sky" x2="0" y2="1"><stop stopColor={night?'#193345':'#315965'}/><stop offset="1" stopColor={night?'#10252b':'#527b72'}/></linearGradient></defs>
    <rect x={-1600} y={-1000} width={3200} height={2000} fill="url(#city-sky)"/>
    <g opacity={night?.78:1}>
    {tiles.map(({p,u,v,kind})=><g key={pointKey(p)} transform={'translate('+u+' '+v+')'}>
     <path d={block} fill={kind==='water'?palette.water:kind==='bridge'?'#af8761':kind==='road'?palette.road:kind==='plaza'?'#e3cba5':kind==='foundation'?'#9f9a87':palette.land} stroke="#203d3d40"/>
     {kind==='water'?<path d="M-24 0l16 5 12-6m5-4 9 3" stroke="#d0f3e68a" strokeWidth={2} fill="none"/>:
      kind==='bridge'?<path d="M-25 -5l34 17m-23-22 34 17M-35 0 0 -18 35 0 0 18Z" fill="none" stroke="#745038" strokeWidth={2}/>:
      kind==='road'||kind==='plaza'?<path d="M-18 -9l18 9 18 -9M-18 9 0 0 18 9M0 0v18" fill="none" stroke="#83705744"/>:
      kind==='garden'?<g stroke="#4e7658" strokeWidth={2} fill="#ead69b"><path d="M-14 7v-9M4 10V1M16 2v-9"/><circle cx={-14} cy={-3} r={3}/><circle cx={4} cy={0} r={3}/><circle cx={16} cy={-8} r={3}/></g>:
      kind==='grass'?<path stroke="#325d4f88" strokeWidth={1.5} d="M-8 4l-4-6m4 6 2-8m-2 8 6-4"/>:null}
     {routeKeys.has(pointKey(p))&&<circle r={4} fill="#fff4b6" stroke="#94703d" strokeWidth={1.5}/>}
     {goal&&pointKey(goal.door)===pointKey(p)&&<path d={block} fill="none" stroke="#ffe493" strokeWidth={4}/>}
    </g>)}
    </g>
    {tiles.map(({p,u,v,kind})=>{
     const site=siteAt.get(pointKey(p)),actor=actorTile.get(pointKey(p)),player=pointKey(p)===pointKey(pos);
     const primary=site&&pointKey(site.point)===pointKey(p);
     // Each footprint cell is physically blocked, and its house rises from exactly that cell.
     const tall=primary&&site?.id==='inn'?72:primary&&site?.id.startsWith('site-')?62:42;
     const roof=site?.id==='market'?'#b97742':palette.roof;
     return <g key={pointKey(p)} transform={'translate('+u+' '+v+')'}>
      {kind==='foundation'&&<g data-city-building={site?.id}>
       <ellipse rx={32} ry={15} fill="#24393a44"/>
       <path d={`M-30 -2 0 13 0 ${13-tall} -30 ${-2-tall}Z`} fill={palette.wall} stroke="#69594d"/>
       <path d={`M0 13 30 -2 30 ${-2-tall} 0 ${13-tall}Z`} fill="#9f927c" stroke="#69594d"/>
       <path d={`M-35 ${-1-tall} 0 ${-18-tall} 35 ${-1-tall} 0 ${16-tall}Z`} fill={roof} stroke="#493f3c" strokeWidth={1.5}/>
       <path d={`M-35 ${-1-tall} 0 ${16-tall} 0 ${-15-tall} -5 ${-31-tall}Z`} opacity=".23" fill="#f9e0ae"/>
       {primary&&site?.id==='market'&&<g><path d="M0 -12 30 -27 39 -14 9 2Z" fill="#e1b67f" stroke="#684e43"/><path d="M4-14 13-18 22-4 13 0Z M21-23 29-27 38-14 30-10Z" fill="#ad633f"/><path d="M10 2v16M38-14V2" stroke="#574235" strokeWidth={2}/></g>}
       {primary&&site?.id==='inn'&&<g><path d={`M17 ${-tall-5}v-20l9-4v20Z`} fill="#84705f" stroke="#5e5046"/><rect x={-33} y={-36} width={15} height={13} rx={2} fill="#ccad62" stroke="#443b2e"/><path d="M-30-28h9m-9 0v-4" stroke="#6d5937" strokeWidth={2}/></g>}
       {primary&&site?.id==='dining'&&<g><path d="M19 12l15-8 20 10-15 8Z" fill="#ac8050" stroke="#514735"/><path d="M20 11v7m20 4v7m14-15v7" stroke="#5d4832" strokeWidth={2}/><ellipse cx={36} cy={13} rx={5} ry={2.5} fill="#f9edc6"/></g>}
       {primary&&site?.id.startsWith('site-')&&<g><path d={`M0 ${-tall-14}v-22m0 0 20 5-20 9`} fill="#efd07b" stroke="#645443" strokeWidth={2}/><circle cx={0} cy={-tall-38} r={2.5} fill="#fce8a4"/></g>}
       {primary?<><path d="M6 10V-11L19-17V3Z" fill="#483b40"/><path d="M-24 -15l12 6v-12l-12-6Z" stroke="#674f3d" fill={night?'#ffd582':'#547c87'}/></>:<path d="M5-17l16-8v-9L5-26Z" fill={night?'#ffd582':'#547c87'} stroke="#674f3d"/>}
      </g>}
      {kind==='tree'&&<g><ellipse rx={20} ry={8} fill="#24393a66"/><path d="M-3 4v-33h6V5Z" fill="#825e45"/><path d="M-24-20 0-59 25-20 17-11-14-10Z" fill={palette.tree} stroke="#264b4577"/><path d="M-19-31 0-59 1-15Z" fill="#ffffff17"/></g>}
      {actor?.id==='square'&&<g><ellipse cy={-4} rx={27} ry={12} fill="#6b9998"/><ellipse cy={-6} rx={23} ry={9} fill="#91d4d0"/><path d="M0-24v14m-12 0 12-14 12 14" stroke="#c3f2dd" strokeWidth={2} fill="none"/></g>}
      {kind==='road'&&((p.x*31+p.y*17+seed)%13===0)&&<g><path d="M0 4v-27" stroke="#493f3c" strokeWidth={3}/><rect x={-4} y={-27} width={8} height={9} rx={2} fill={night?'#ffe3a0':'#ddaf6b'}/></g>}
      {actor?.group?.people.filter(person=>person.available).map((npc,i)=><g key={npc.resident.id} transform={`translate(${i%2?20:-20} ${Math.floor(i/2)*12-4})`} data-city-resident={npc.resident.id}><QuarterResidentSvg role={npc.resident.role} direction={1} carrier={49}/></g>)}
      {player&&<g><ellipse rx={18} ry={8} fill="#fff1a9" stroke="#29443a" strokeWidth={2}/><svg x={-35} y={-65} width={70} height={70} viewBox={[face%2,Math.floor(face/2),1,1].join(' ')} overflow="hidden"><image width={2} height={2} href={assetUrl(base+s.character.portrait+'.webp')}/></svg></g>}
     </g>
    })}
    {sites.map(a=><g key={a.id} transform={'translate('+gx(a.point)+' '+(gy(a.point)-(a.id==='square'?78:122))+')'} opacity={overview||Math.abs(gx(a.point)-gx(pos))<320&&Math.abs(gy(a.point)-gy(pos))<185?1:0}>
     <rect x={-79} y={-18} width={158} height={28} rx={7} fill={near&&a.id===nearest.id?'#785218':'#17343d'} stroke="#f0d69d"/>
     <text textAnchor="middle" y={1} fontSize={Math.min(16,146/Math.max(1,a.title.replace(/[ -~]/g,'').length+(a.title.match(/[ -~]/g)?.length??0)*.54))} fill="#fff4d8">{a.title}</text>
    </g>)}
   </svg>
  </div>
  <div className="sa-city-controls">
   <FieldPad tag="city-step" t={t} can={can} move={move}/>
   <div className="sa-city-guide" aria-live="polite">
    <label>{t(['案内する地区','Guide to district','あんない する ちく'])}<select data-city-guide value={destination} onChange={e=>pick(e.target.value)}><option value="">{t(['指定なし','No destination','していなし'])}</option>{sites.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
    {goal&&<small data-city-route={route.length-1}>{goal.title} · {Math.max(0,route.length-1)} {t(['歩','steps','ほ'])}</small>}
    <div className="sa-city-near"><strong>{nearest.title}</strong>
    {near?<div className="sa-inline" style={{flexWrap:'wrap'}}>
     {nearest.id==='market'||nearest.id==='inn'?<button type="button" data-city-enter="" className="sa-primary" onClick={()=>shop(nearest.id==='market'?'market':'inn')}>{t(['入る','Enter','はいる'])}</button>:
     nearest.group?.people.length?nearest.group.people.map(p=><button key={p.resident.id} data-city-visit={p.resident.id} type="button" disabled={!p.available} onClick={()=>visit(p.resident.id)}>{t(p.resident.name)}</button>):<small>{t(['今は誰もいません','Nobody here now','いまは だれも いません'])}</small>}
    </div>:<small>{t(['施設の隣で入店・会話','Stand beside a site to enter or chat','となりで はなす'])}</small>}
    </div>
   </div>
  </div>
 </div>
}
