import {lazy,Suspense,useId,useState} from 'react';
import {islandVisitTerrainPaths,VISIT_TERRAIN_COLORS} from './islandVisitPanelState';
import type {IslandVisitPreview,IslandVisitTerrain} from './islandVisitPreview';

type Direction='up'|'down'|'left'|'right';
type Point=Readonly<{x:number;z:number}>;
type View=Readonly<{self:number;players:readonly Readonly<Point&{slot:number}>[];plots:readonly Readonly<Point&{style:'mint'|'cedar'|'navy'}>[]}>;
const SharedScene=lazy(()=>import('./IslandVisitSharedScene').then(m=>({default:m.IslandVisitSharedScene})));
const controls=[['up','↑','上','Up','うえ'],['left','←','左','Left','ひだり'],['down','↓','下','Down','した'],['right','→','右','Right','みぎ']] as const;
const keys:Partial<Record<string,Direction>>={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};
const playerColors=['#164941','#822482','#1558a3','#8a3d13'];
const plotColors={mint:'#21a487',cedar:'#a55038',navy:'#173cb7'} as const;

export function IslandVisitLiveWalkPanel({lang,map,view,move,onBack}:{lang:0|1|2;map:IslandVisitPreview;view:View;move:(direction:Direction)=>boolean;onBack:(position?:Point)=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const title=useId(),instructions=useId();
 const [mapOnly,setMapOnly]=useState(false),[low,setLow]=useState(false);
 const local=view.players.find(p=>p.slot===view.self);
 const terrain=islandVisitTerrainPaths(map);
 const label=L('みんなで歩く島の風景','Shared island scenery','みんなで あるく しまの ふうけい');
 const styles3d=!mapOnly&&!low;
 return <section className="island-housing-live" tabIndex={0} aria-labelledby={title} aria-describedby={instructions} data-island-live-walk="" data-island-live-self={view.self} data-island-live-x={local?.x} data-island-live-z={local?.z}
  onKeyDown={event=>{if(event.altKey||event.ctrlKey||event.metaKey||event.target instanceof HTMLButtonElement&&['Enter',' '].includes(event.key))return;
   const direction=keys[event.key]??keys[event.key.toLowerCase()];if(!direction)return;event.preventDefault();event.stopPropagation();move(direction);}}>
  <header><h3 id={title}>{L('いっしょに島を歩く','Walk the island together','いっしょに しまを あるく')}</h3>
   <span>{view.players.length} {L('人','players','にん')}</span></header>
  {styles3d?<Suspense fallback={<p role="status">{L('島を表示中…','Loading island…','しまを ひょうじ ちゅう…')}</p>}>
    <SharedScene map={map} view={view} label={label} onUnavailable={()=>setLow(true)}/>
  </Suspense>:terrain&&<svg className="island-housing-map" viewBox={local?[
    Math.max(0,Math.min(map.width-Math.min(11,map.width),local.x-5)),
    Math.max(0,Math.min(map.height-Math.min(9,map.height),local.z-4)),Math.min(11,map.width),Math.min(9,map.height)].join(' '):`0 0 ${map.width} ${map.height}`} aria-label={label} role="img">
   {Object.entries(terrain.paths).map(([tag,d])=><path key={tag} d={d} fill={VISIT_TERRAIN_COLORS[tag as IslandVisitTerrain]}/>)}
   {view.plots.map(p=><path key={p.x+','+p.z} d={`M${p.x+.1} ${p.z+.41}l.4-.31.4.31v.44h-.8z`} fill={plotColors[p.style]} stroke="#fff" strokeWidth=".09"/>)}
   {view.players.map(p=><circle key={p.slot} cx={p.x+.5} cy={p.z+.5} r={p.slot===view.self ? .34 : .25} fill={playerColors[p.slot%playerColors.length]} stroke={p.slot===view.self?'#ffe779':'#fff'} strokeWidth=".1"/>)}
  </svg>}
  <ul className="island-housing-live-legend" aria-label={L('散策中の人','Players walking','さんさく ちゅうの ひと')}>{view.players.map(p=>
    <li data-island-live-player={p.slot} data-x={p.x} data-z={p.z} key={p.slot}><i aria-hidden="true" style={{background:playerColors[p.slot%playerColors.length]}}/>{p.slot===0?L('ホスト','Host','ホスト'):L('参加者','Guest','さんかしゃ')+' '+p.slot}{p.slot===view.self?' · '+L('あなた','you','あなた'):''}</li>)}</ul>
  {view.plots.length>0&&<small>{L('島にある家','Homes on the island','しまに ある いえ')}：{view.plots.length}</small>}
  <p id={instructions}>{L('矢印キー・WASD、または方向ボタンで移動。','Move with arrows, WASD or the direction buttons.','やじるしキー・WASD、または ボタンで うごけるよ。')}</p>
  <div className="island-housing-live-controls">
   {controls.map(([direction,icon,...s])=><button key={direction} type="button" data-island-live-move={direction} aria-label={s[lang]} onClick={()=>move(direction)}>{icon}</button>)}
   {!low&&<button type="button" onClick={()=>setMapOnly(value=>!value)}>{mapOnly?L('3Dにする','Use 3D','3Dに する'):L('地図表示','Map view','ちず ひょうじ')}</button>}
   <button type="button" onClick={()=>onBack(local)}>{L('部屋メニューへ','Back to room','へやの メニューへ')}</button>
  </div>
 </section>;
}
