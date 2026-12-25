import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {Compass,Flag,MapPin,Check,Lock,ShipWheel,Eye} from 'lucide-react';
import {REGIONS,type Climate} from './campaign';
import {nextWorldGoal,type Adventure} from './adventure';
import {Tile,WORLD_ID,area,regionAt,tileAt} from './world';
import {atlasPosition,atlasRegion,atlasSite,atlasSites,atlasVisits,atlasVista,chartBounds,siteLocked,siteStatus,siteTravel,TYPE_NAMES} from './atlasNavigation';
import {drawSiteGlyph} from './atlasArt';
import {useWords} from './presentation';

const BIOME:Record<Climate,readonly [string,string,string,string,string,string]>={
 meadow:['#6e9c75','#3f6a53','#779080','#b7a86d','#d4b582','#8ac2af'],
 machine:['#a18d58','#676f4d','#85847c','#c9b274','#dbbd8e','#8ec0b4'],
 crystal:['#788d99','#536e84','#9c8fb6','#b3b9bd','#c1b5b1','#9fc7e0'],
 tide:['#74a88b','#467e72','#7faba7','#d3bd89','#dfc090','#8fc9cd'],
 sky:['#98b7bb','#6b96a9','#b7c3d7','#d6d7bd','#ded4a9','#b8d8e6'],
 ruin:['#938278','#625967','#a29aab','#b69e8a','#c9af92','#a69cce'],
 night:['#66749b','#475884','#929bc4','#9993bc','#b6a7c6','#a2a9e2'],
};
const CW=750,CH=492;
function projection(region?:number){
 const b=chartBounds(region),scale=Math.floor(Math.min(CW/b.width,CH/b.height));
 return {...b,scale,ox:Math.floor((CW-b.width*scale)/2),oy:Math.floor((CH-b.height*scale)/2)};
}
function tileColor(tile:Tile,climate:Climate){
 const [land,forest,hill,sand,path,river]=BIOME[climate];
 if(tile===Tile.Deep)return climate==='sky'?'#34536d':'#213953';
 if(tile===Tile.Sea)return climate==='sky'?'#557b93':'#35596e';
 if(tile===Tile.Shallow)return '#537d85';
 if(tile===Tile.Water||tile===Tile.Waterfall||tile===Tile.Ice)return river;
 if(tile===Tile.Forest)return forest;
 if(tile===Tile.Hill||tile===Tile.Rock)return hill;
 if(tile===Tile.Path||tile===Tile.Bridge)return path;
 if(tile===Tile.Sand)return sand;
 return land;
}
export function WorldAtlas({state,focusGoal=false}:{state:Adventure;focusGoal?:boolean}){
 const {l,t}=useWords(),ref=useRef<HTMLCanvasElement>(null);
 const goal=nextWorldGoal(state);
 const [region,setRegion]=useState(()=>focusGoal&&goal?goal.region:atlasRegion(state)),[zoom,setZoom]=useState(Boolean(focusGoal&&goal)),[selected,setSelected]=useState<number|undefined>(()=>focusGoal?goal?.site:undefined);
 const where=atlasPosition(state),total=atlasVisits(state),regional=atlasVisits(state,region);
 const allVistas=REGIONS.map((_,r)=>atlasVista(state,r)).filter(Boolean),vista=atlasVista(state,region);
 const selectedSite=selected!==undefined?atlasSite(region,selected):undefined;
 const route=REGIONS[region];
 useEffect(()=>{
  const c=ref.current?.getContext('2d');if(!c)return;
  const w=area(WORLD_ID),p=projection(zoom?region:undefined),scale=p.scale;
  const pos=(x:number,y:number)=>[p.ox+(x-p.left+.5)*scale,p.oy+(y-p.top+.5)*scale] as const;
  c.imageSmoothingEnabled=false;c.fillStyle='#192d42';c.fillRect(0,0,CW,CH);
  for(let y=p.top;y<p.top+p.height;y++)for(let x=p.left;x<p.left+p.width;x++){
   c.fillStyle=tileColor(tileAt(w,{x,y}),REGIONS[regionAt({x,y})].climate);c.fillRect(p.ox+(x-p.left)*scale,p.oy+(y-p.top)*scale,scale,scale);
  }
  c.strokeStyle='#adc3ca35';c.lineWidth=1;
  const stride=zoom?4:10;
  for(let x=p.left;x<p.left+p.width;x+=stride){const cx=p.ox+(x-p.left)*scale;c.beginPath();c.moveTo(cx,p.oy);c.lineTo(cx,p.oy+p.height*scale);c.stroke();}
  for(let y=p.top;y<p.top+p.height;y+=stride){const cy=p.oy+(y-p.top)*scale;c.beginPath();c.moveTo(p.ox,cy);c.lineTo(p.ox+p.width*scale,cy);c.stroke();}
  const markers=atlasSites().filter(site=>!zoom||site.region===region);
  for(const site of markers){
   const [x,y]=pos(site.point.x,site.point.y),locked=siteLocked(state,site.region,site.site),visited=state.visits.includes(site.id);
   const targeted=goal?.region===site.region&&goal.site===site.site,focused=site.region===region&&site.site===selected;
   const r=zoom?11:6;
   if(targeted||focused){c.strokeStyle=targeted?'#ffdf90':'#e5f0eb';c.lineWidth=targeted?3:2;c.beginPath();c.arc(x,y,r+5,0,Math.PI*2);c.stroke();}
   drawSiteGlyph(c,site.location.type,x,y,r,locked?'#9895a3':visited?'#b3dfc9':'#ead2a5','#283345');
   if(visited){c.fillStyle='#182f38';c.fillRect(x+r-1,y-r-1,6,6);c.strokeStyle='#d4f0c6';c.lineWidth=1.5;c.beginPath();c.moveTo(x+r,y-r+1);c.lineTo(x+r+2,y-r+3);c.lineTo(x+r+5,y-r);c.stroke();}
   if(zoom){c.fillStyle='#172836';c.fillRect(x+r+4,y-8,15,16);c.font='bold 13px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f4e6c6';c.fillText(String(site.site+1),x+r+11,y);}
  }
  for(let r=0;r<REGIONS.length;r++){
   if(zoom&&r!==region)continue;
   const v=atlasVista(state,r);if(!v?.seen)continue;
   const [x,y]=pos(v.point.x,v.point.y);
   c.fillStyle='#f4cc85';c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.fill();
   c.strokeStyle='#3c374a';c.lineWidth=1;c.stroke();
  }
  if(!zoom){
   for(let i=0;i<REGIONS.length;i++){
    const [x,y]=pos(REGIONS[i].place[0],REGIONS[i].place[1]);
    c.fillStyle=i===region?'#f4dca2':'#253849';c.strokeStyle='#f1dfb2';c.lineWidth=1.5;c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle=i===region?'#253849':'#f0e9d5';c.textBaseline='middle';c.textAlign='center';c.font='bold 11px sans-serif';c.fillText(String(i+1),x,y+1);
   }
  }
  if(where.x>=p.left&&where.x<p.left+p.width&&where.y>=p.top&&where.y<p.top+p.height){
   const [x,y]=pos(where.x,where.y);c.strokeStyle='#172d43';c.lineWidth=5;c.beginPath();c.arc(x,y,zoom?8:9,0,Math.PI*2);c.stroke();
   c.strokeStyle='#fff6d6';c.lineWidth=2.5;c.beginPath();c.arc(x,y,zoom?8:9,0,Math.PI*2);c.stroke();c.fillStyle='#fff6d6';c.fillRect(x-1,y-1,3,3);
  }
 },[state.stage,state.flags,state.visits,state.map,where.x,where.y,region,zoom,selected,goal?.region,goal?.site]);
 const chooseRegion=(r:number)=>{setRegion(r);setSelected(undefined);setZoom(true);};
 const chooseSite=(r:number,s:number)=>{setRegion(r);setSelected(s);setZoom(true);};
 const clickMap=(e:MouseEvent<HTMLCanvasElement>)=>{
   const b=e.currentTarget.getBoundingClientRect(),p=projection(zoom?region:undefined);
   const x=((e.clientX-b.left)*CW/b.width-p.ox)/p.scale+p.left-.5,y=((e.clientY-b.top)*CH/b.height-p.oy)/p.scale+p.top-.5;
   const candidates=atlasSites().filter(s=>!zoom||s.region===region).map(s=>({s,d:Math.hypot(x-s.point.x,y-s.point.y)})).sort((a,b)=>a.d-b.d);
   if(candidates[0]&&candidates[0].d<=Math.max(1.35,10/p.scale)){const s=candidates[0].s;chooseSite(s.region,s.site);return;}
   if(!zoom&&x>=0&&y>=0&&x<125&&y<82)chooseRegion(regionAt({x,y}));
 };
 return <section className="pr-atlas" data-pr-atlas data-pr-atlas-region={region} data-pr-atlas-zoom={zoom?'region':'world'}>
  <div className="pr-atlas-toolbar">
   <div className="pr-atlas-toggle" role="group" aria-label={t('地図の範囲','Chart scope')}>
    <button aria-pressed={!zoom} onClick={()=>setZoom(false)}>{t('全体図','World')}</button>
    <button aria-pressed={zoom} onClick={()=>setZoom(true)}>{t('大陸詳細','Region')}</button>
   </div>
   <label><span>{t('大陸','Continent')}</span><select aria-label={t('大陸','Continent')} value={region} onChange={e=>chooseRegion(Number(e.target.value))}>{REGIONS.map((r,i)=><option key={i} value={i}>{i+1}. {l(r.name)}</option>)}</select></label>
   {goal&&<button className="pr-atlas-goal" onClick={()=>chooseSite(goal.region,goal.site)}><Flag size={14}/>{t('目的地','Goal')}</button>}
  </div>
  <canvas ref={ref} width={CW} height={CH} className="pr-world-chart" aria-label={t('全35地点と現在地を示す地図','Chart with all 35 destinations and current position')} onClick={clickMap}/>
  <div className="pr-atlas-legend"><span><i className="pr-atlas-symbol town"/>{t('町','Town')}</span><span><i className="pr-atlas-symbol wild"/>{t('探索','Wilds')}</span><span><i className="pr-atlas-symbol sanctuary"/>{t('聖域','Shrine')}</span><span><i className="pr-atlas-symbol dungeon"/>{t('迷宮','Dungeon')}</span><span><Compass size={14}/>{t('現在地','You')}</span><span><Flag size={13}/>{t('目的','Goal')}</span><span><Check size={13}/>{t('訪問済','Visited')}</span><span><Lock size={13}/>{t('未解禁','Locked')}</span></div>
  <div className="pr-atlas-progress"><span>{t('訪れた場所','Sites visited')} <b>{total.visited}/{total.total}</b></span><span><Eye size={14}/>{t('旅の見聞','Observations')} <b>{allVistas.filter(v=>v?.seen).length}/{allVistas.length}</b></span></div>
  <div className="pr-atlas-site-panel">
   <h3>{l(route.name)} <small>{regional.visited}/{regional.total}</small></h3>
   <ul className="pr-atlas-sites" aria-label={l(route.name)}>
    {route.sites.map((loc,i)=>{const p=atlasSite(region,i);if(!p)return null;const locked=siteLocked(state,region,i),visited=state.visits.includes(p.id),targeted=goal?.region===region&&goal.site===i;
      return <li key={p.id}><button data-pr-site={p.id} aria-pressed={i===selected} onClick={()=>chooseSite(region,i)}>
        <i className={'pr-atlas-symbol '+loc.type} aria-hidden="true"/><span><b>{i+1}. {l(loc.name)}</b><small>{l(TYPE_NAMES[loc.type])} · {p.point.x}E {p.point.y}S</small></span>
        {targeted?<Flag size={15}/>:locked?<Lock size={14}/>:visited?<Check size={15}/>:<MapPin size={14}/>}
      </button></li>;
    })}
   </ul>
   {selectedSite&&<div className="pr-atlas-site-detail" data-pr-site-detail={selectedSite.id}>
    <b>{l(selectedSite.location.name)}</b><p>{l(selectedSite.detail)}</p>
    <div><span>{l(siteStatus(state,region,selectedSite.site))}</span><span><ShipWheel size={14}/>{l(siteTravel(state,region,selectedSite.site))}</span></div>
   </div>}
   {vista?.seen&&<article className="pr-atlas-vista" data-pr-vista={region}><Eye size={17}/><span><b>{l(vista.name)}</b><small>{l(vista.line)}</small></span></article>}
   {!vista?.seen&&<p className="pr-atlas-hint">{t('まだ見ぬ景色を、実際に歩いて探そう。','Walk this land to record its unseen scenery.')}</p>}
  </div>
 </section>;
}
