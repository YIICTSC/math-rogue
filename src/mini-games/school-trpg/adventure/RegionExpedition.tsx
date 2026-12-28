import React,{useState} from 'react';
import ScreenDialog from './ScreenDialog';
import {Compass} from 'lucide-react';
import {assetUrl} from '../../../utils/assetPaths';
import {type Local,type Send} from './ui';
import {GOODS,type Text} from './content';
import type {Adventure} from './state';
import {REGION_DEFS,REGION_IDS,REGION_ENTRY,canDepartRegion,regionAllowedAt,regionCanStep,regionCell,regionHarvestReady,regionLowTide,regionVentHot,regionVisible,type RegionId} from './expeditionRegions';

export function RegionDeparture({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const choices=REGION_IDS.filter(k=>regionAllowedAt(s,k));
 const blocked:Text=['進行中の探索を終了してから出発できます。','Finish the current expedition before departing.','いまの たんけんを おえてから しゅっぱつ。'];
 if(!choices.length)return null;
 return <section className="sa-region-departure" aria-label={t(['特別探検地','Special expeditions','とくべつ たんけんち'])}>{choices.map(k=><div key={k} data-region={k}><strong>{t(REGION_DEFS[k].name)}</strong><span>{t(REGION_DEFS[k].guide)}{!canDepartRegion(s,k)&&<small className="sa-region-blocked">{t(k==='cave'&&s.goods.lantern===0?['灯油が必要です。','Lamp oil is required.','とうゆが ひつよう。']:blocked)}</small>}</span><button type="button" disabled={!canDepartRegion(s,k)} onClick={()=>send({type:'region-enter',kind:k})}>{t(k==='cave'?['灯油1個で出発','Depart with 1 lamp oil','とうゆ 1こで しゅっぱつ']:k==='desert'?['砂丘へ出発','Depart for dunes','さきゅうへ しゅっぱつ']:k==='wetland'?['湿原へ出発','Depart for marsh','しつげんへ しゅっぱつ']:['噴気原へ出発','Depart for fumaroles','ふんきげんへ しゅっぱつ'])}</button></div>)}</section>;
}
export function RegionDepartureButton({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const [open,setOpen]=useState(false);
 if(!REGION_IDS.some(k=>regionAllowedAt(s,k)))return null;
 const title=t(['特別探検地','Special expeditions','とくべつ たんけんち']);
 return <><button type="button" data-region-open onClick={()=>setOpen(true)}><Compass size={19}/>{title}</button>{open&&<ScreenDialog title={title} t={t} close={()=>setOpen(false)}><RegionDeparture s={s} t={t} send={send}/></ScreenDialog>}</>;
}
const TILE_LABEL:Record<string,Text>={'.':['通路','Path','つうろ'],h:['熱い砂','Hot sand','あつい すな'],o:['泉','Spring','いずみ'],p:['滑る水たまり','Slippery pool','すべる みずたまり'],m:['泥道 · 2時間','Mud · 2 hrs','どろみち・2じかん'],w:['潮の浅瀬','Tidal ford','しおの あさせ'],v:['噴気孔','Vent','ふんきこう'],c:['冷岩の陰','Rock shelter','いわかげ'],g:['採集地','Gathering site','さいしゅうち'],e:['町への入口','Town entrance','まちへの いりぐち']};
const quarterRoot='sprites/frontier-quarter/';
const reliefAtlas=assetUrl(quarterRoot+'ruins.webp');
const regionAtlas=assetUrl(quarterRoot+'regions.webp');
const rockProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000036.webp');
const cactusProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000037.webp');
const reedProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000043.webp');
const basaltProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000044.webp');
type RegionProp='cactus'|'rock'|'reed'|'basalt';
// Explicit parent-coordinate clipping avoids Chromium leaking nested atlas viewBoxes
// at narrow, fractional-scale viewports.
function AtlasCrop({id,src,x,y,w,h,sx,sy,sw,sh,aw,ah,opacity=1,prop,player=false}:{id:string;src:string;x:number;y:number;w:number;h:number;sx:number;sy:number;sw:number;sh:number;aw:number;ah:number;opacity?:number;prop?:RegionProp;player?:boolean}){
 const kx=w/sw,ky=h/sh,clip='region-atlas-'+id;
 return <g pointerEvents="none" data-region-prop={prop}>
  <defs><clipPath id={clip} clipPathUnits="userSpaceOnUse"><rect x={x} y={y} width={w} height={h}/></clipPath></defs>
  <g clipPath={`url(#${clip})`} opacity={opacity}><image href={src} x={x-sx*kx} y={y-sy*ky} width={aw*kx} height={ah*ky} preserveAspectRatio="none" data-region-player={player?'':undefined}/></g>
 </g>;
}
function RelicProp({x,y,size,kind,frame}:{x:number;y:number;size:number;kind:RegionProp;frame:number}){
 const foot=kind==='cactus'?.79:kind==='rock'?.69:kind==='reed'?[.91,.91,.86,.86][frame]:[.89,.88,.85,.86][frame];
 const anchor=kind==='reed'?[.46,.54,.48,.47][frame]:kind==='basalt'?[.48,.5,.53,.48][frame]:.5;
 return <AtlasCrop id={`prop-${kind}-${x}-${y}`} src={kind==='cactus'?cactusProp:kind==='rock'?rockProp:kind==='reed'?reedProp:basaltProp} x={x-size*anchor} y={y-size*foot} w={size} h={size} sx={frame%2} sy={Math.floor(frame/2)} sw={1} sh={1} aw={2} ah={2} prop={kind}/>;
}
function FloorTexture({x,y,kind,heat,wall}:{x:number;y:number;kind:RegionId;heat:boolean;wall:boolean}){
 const desert=kind==='desert',volcano=kind==='volcano',wet=kind==='wetland';
 const atlas=desert||volcano?reliefAtlas:regionAtlas,sw=desert?298:volcano?300:256,sh=desert||volcano?178:128;
 return <AtlasCrop id={`floor-${x}-${y}`} src={atlas} x={x-34} y={y-17} w={68} h={34} sx={desert?634:volcano?10:wet?256:0} sy={desert||volcano?65:wet?0:128} sw={sw} sh={sh} aw={desert||volcano?1254:768} ah={desert||volcano?1254:256} opacity={desert?(wall?.22:heat?.44:.63):volcano?.84:wet?.65:wall?.66:.91}/>;
}
const project=(i:number)=>[260+(i%7-Math.floor(i/7))*34,42+(i%7+Math.floor(i/7))*17];
export function RegionExpeditionView({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const trip=s.regionExpedition!;
 const desert=trip.kind==='desert',cave=trip.kind==='cave',wet=trip.kind==='wetland',volcano=trip.kind==='volcano',def=REGION_DEFS[trip.kind],here=regionCell(trip.kind,trip.cell);
 const step=(cell:number)=>send({type:'region-step',from:trip.cell,cell});
 const allowed=(cell:number)=>regionCanStep(s,cell);
 const low=regionLowTide(s.time),hot=regionVentHot(s.time);
 const phase=wet?(low?t(['干潮：浅瀬を渡れる','Low tide · ford open','かんちょう：わたれる']):t(['満潮：浅瀬は通れない','High tide · ford closed','まんちょう：わたれない'])):volcano?(hot?t(['噴気中：進入でHP−3','Vents active · entry: −3 HP','ふんきちゅう：HP−3']):t(['噴気停止中：安全','Vents dormant · safe','ふんきは おやすみ'])):'';
 const directions:readonly (readonly [number,Text])[]=[[-7,['北','North','きた']],[-1,['西','West','にし']],[1,['東','East','ひがし']],[7,['南','South','みなみ']]];
 const cells=Array.from({length:49},(_,i)=>i).sort((a,b)=>a%7+Math.floor(a/7)-(b%7+Math.floor(b/7)));
 const [baseX,hy]=project(trip.cell),hx=baseX+(here==='g'?9:0);
 return <section className="sa-region-view" data-region={trip.kind}>
 <header><strong>{t(def.name)}</strong><span aria-live={wet||volcano?'polite':undefined} data-region-phase={wet?(low?'low':'high'):volcano?(hot?'active':'dormant'):undefined}>{desert?t(['熱砂：疲労と渇き','Hot sand: fatigue and thirst','あつい すな：つかれと のどの かわき']):cave?t(['明かり','Lamplight','あかり'])+' '+trip.light+'/18':phase+' ('+(wet?3-s.time%3:2-s.time%2)+'h)'}</span></header>
 <div className="sa-region-board"><svg viewBox="0 0 520 310" role="group" aria-label={t(def.name)}>
 <defs>
 <linearGradient id="region-sand" x1="0" y1="0" x2=".9" y2="1"><stop stopColor="#e2bd75"/><stop offset="1" stopColor="#bc8048"/></linearGradient>
 <linearGradient id="region-rock"><stop stopColor="#596780"/><stop offset="1" stopColor="#34384d"/></linearGradient>
 <linearGradient id="region-sandwall"><stop stopColor="#c5975d"/><stop offset="1" stopColor="#856044"/></linearGradient>
 <linearGradient id="region-stonewall"><stop stopColor="#635d76"/><stop offset="1" stopColor="#232b44"/></linearGradient>
 <pattern id="region-grit" patternUnits="userSpaceOnUse" width="29" height="19">
 {Array.from({length:36},(_,i)=><circle key={i} cx={(i*17+5)%29} cy={(i*11+3)%19} r={i%4===0?.9:.42} fill={i%3===0?'#f9e3b2':'#302c36'} opacity={i%3===0?.35:.22}/>)}
 <path d="M3 11q3-1 6 0M19 4q3-2 7-1" stroke="#fcdb9e" strokeWidth=".5" opacity=".37" fill="none"/>
 </pattern>
 <pattern id="region-strata" patternUnits="userSpaceOnUse" width="55" height="18"><path d="M-1 5l14 1 6-2 12 3 14-1 13 2M-1 12l12 3 15-2 10 1 11-4 12 2" stroke="#111723" opacity=".36" strokeWidth="1.2" fill="none"/><path d="M0 8l14 1 6-2 12 3 14-1 13 2" stroke="#f2dabc" opacity=".14" strokeWidth=".9" fill="none"/></pattern>
 <radialGradient id="region-spring"><stop stopColor="#40c3be"/><stop offset=".6" stopColor="#459c9e"/><stop offset="1" stopColor="#27455b"/></radialGradient>
 <linearGradient id="region-marshwater" x2=".4" y2="1"><stop stopColor="#395f58"/><stop offset="1" stopColor="#172f43"/></linearGradient>
 <linearGradient id="region-mud"><stop stopColor="#776448"/><stop offset="1" stopColor="#504637"/></linearGradient>
 <linearGradient id="region-volcano"><stop stopColor="#564044"/><stop offset="1" stopColor="#242831"/></linearGradient>
 <radialGradient id="region-vent-glow"><stop stopColor="#ee6b30" stopOpacity=".57"/><stop offset="1" stopColor="#8d3226" stopOpacity="0"/></radialGradient>
 <radialGradient id="region-vent"><stop stopColor={hot?'#fff2a1':'#50434a'}/><stop offset=".45" stopColor={hot?'#ef762f':'#3d383f'}/><stop offset="1" stopColor="#251d21"/></radialGradient>
 <radialGradient id="region-lamp"><stop stopColor="#ffcf73" stopOpacity=".3"/><stop offset="1" stopColor="#ffcf73" stopOpacity="0"/></radialGradient>
 <radialGradient id="region-shadow"><stop stopColor="#000" stopOpacity=".62"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
 </defs>
 <ellipse cx="260" cy="249" rx="236" ry="30" fill="url(#region-shadow)" pointerEvents="none"/>

 {cells.map(i=>{
  const tile=regionCell(trip.kind,i),[x,y]=project(i),visible=regionVisible(trip,i),movable=allowed(i);
  const top=wet?(tile==='#'||tile==='w'&&!low?'url(#region-marshwater)':tile==='m'?'url(#region-mud)':'#698357'):volcano?'url(#region-volcano)':tile==='#'?(desert?'#b98b53':'#3b3b53'):tile==='h'?'#d99744':tile==='o'||tile==='p'?'#37899b':desert?'url(#region-sand)':'url(#region-rock)';
  const ridge=tile==='#'&&!wet?(desert?13:volcano?18:23):0,yy=y-ridge;
  return <g key={i} data-region-cell={i} data-tile={tile} data-visible={visible} data-movable={movable} role={movable?'button':undefined} tabIndex={movable?0:undefined} aria-label={movable?t(tile==='v'?(hot?['噴気孔：HP−3','Hot vent: −3 HP','ふんきこう：HP−3']:['噴気孔：安全','Dormant vent: safe','ふんきこう：あんぜん']):TILE_LABEL[tile]):undefined} onClick={()=>movable&&step(i)} onKeyDown={e=>{if(movable&&(e.key==='Enter'||e.key===' ')){e.preventDefault();step(i);}}} className={movable?'sa-region-step':''}>
   <path d={`M${x-34} ${yy}l34 17 34-17v${9+ridge}l-34 17-34-17Z`} fill={wet?'#314c3f':volcano?'#392b36':desert?'url(#region-sandwall)':'url(#region-stonewall)'}/>
   {visible&&<path d={`M${x-34} ${yy}l34 17 34-17v${9+ridge}l-34 17-34-17Z`} fill="url(#region-strata)"/>}
   <path d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill={visible?top:'#1a2031'} stroke={movable?'#fff3b5':wet?'#344b3f':volcano?'#6c4e49':desert?'#95723e':'#3a425b'} strokeWidth={movable?2:1}/>
   {visible&&<>
   {(!wet||tile!=='#'&&(tile!=='w'||low))&&<FloorTexture x={x} y={yy} kind={trip.kind} heat={tile==='h'} wall={tile==='#'}/>}
   {volcano&&<path d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill="#8a4634" opacity=".37"/>}
   <path d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill="url(#region-grit)" opacity={desert?1:.28}/>
   {desert&&tile==='h'&&<><path d={`M${x-27} ${yy+1}q12-9 25-6t25 5M${x-21} ${yy+6}q10-7 19-5t20 3`} fill="none" stroke="#e25f35" strokeWidth="1.4" opacity=".66"/><path d={`M${x-19} ${yy-2}q8-4 17-4t15 2`} fill="none" stroke="#ffe09c" strokeWidth="1.2" opacity=".9"/></>}
   {desert&&tile==='#'&&<><path d={`M${x-30} ${yy+1}Q${x-16} ${yy-20} ${x+3} ${yy-9}l22 12-27 13Z`} fill="#bf8d52" opacity=".83"/><path d={`M${x-28} ${yy+1}Q${x-16} ${yy-19} ${x+3} ${yy-9}l22 12M${x-18} ${yy+2}q8-10 18-5t12 3`} fill="none" stroke="#e9c786" strokeWidth="1.1" strokeOpacity=".86"/>{[0,14,20,42,48].includes(i)&&<RelicProp x={x} y={yy+1} size={37} kind="cactus" frame={i%4}/>}</>}
   {cave&&tile==='#'&&<><path d={`M${x-28} ${yy+1}l12-13 7 5 12-7 12 9 13 5-19 12-19-2Z`} fill="#52586d" stroke="#88899a" strokeWidth=".7"/><path d={`M${x-12} ${yy-7}l8 5-2 9 12 4m-18-2 6-9m17-13-8 10 12 7`} stroke="#232d4b" fill="none" strokeWidth="1.4"/>{i%3===0&&<RelicProp x={x} y={yy+2} size={50} kind="rock" frame={i%4}/>}</>}
   {(tile==='o'||tile==='p')&&<g pointerEvents="none"><path d={`M${x-29} ${yy}q7-10 19-10 22-1 34 10-5 9-21 10-23 2-32-10Z`} fill={desert?'#7a7251':'#293b4e'} stroke={desert?'#e4c687':'#55758a'} strokeWidth="1.4"/><ellipse cx={x} cy={yy} rx="24" ry="10.5" fill="url(#region-spring)"/><ellipse cx={x-3} cy={yy-1} rx="14" ry="5.3" fill="none" stroke="#9ed7cb" strokeWidth=".65" opacity=".56"/><path d={`M${x-19} ${yy-2}q11-4 19 0t18 1M${x-8} ${yy+4}q8-2 15 0`} fill="none" stroke="#d7f4dd" strokeWidth=".65"/>{desert&&<path d={`M${x-23} ${yy-1}l-2-8m2 8v-9m2 10 3-7m35 13 3-8m-1 7 3-6`} stroke="#556f45" strokeWidth="1.3" fill="none"/>}</g>}
   {wet&&(tile==='#'||tile==='w')&&<g pointerEvents="none">
    <path d={`M${x-31} ${yy}l31-15 31 15-31 15Z`} fill={tile==='w'&&low?'#8f976f':'url(#region-marshwater)'} opacity={tile==='w'&&low?.85:.94}/>
    {tile==='w'&&low?<><path d={`M${x-26} ${yy-1}l13-6 13 6-13 6Zm14 6 12-6 13 6-13 6Zm12-12 12-6 13 6-13 6Z`} fill="#b2a983" stroke="#555d4d" strokeWidth="1.1"/><path d={`M${x-19} ${yy-2}l12 6m9-8 11 5`} stroke="#ddd4a3" opacity=".8"/></>:<><path d={`M${x-20} ${yy-1}q10-3 18 0t20 0M${x-9} ${yy+6}q8-2 14 0t11 0`} fill="none" stroke="#8bb0a0" strokeWidth=".9" opacity=".64"/>{[0,14,20,28,40,48].includes(i)&&<RelicProp x={x} y={yy+4} size={44} kind="reed" frame={i%4}/>}</>}
   </g>}
   {wet&&tile==='m'&&<><path d={`M${x-30} ${yy}q18-11 31-8t28 10l-27 12Z`} fill="url(#region-mud)" opacity=".87"/><path d={`M${x-14} ${yy+3}q6-6 12-2t12 1M${x-7} ${yy-4}l6-2 5 2`} fill="none" stroke="#c39e68" opacity=".74" strokeWidth="1.2"/></>}
   {volcano&&<g pointerEvents="none">
    <path d={`M${x-30} ${yy+2}l13-7 9 3 10-8 8 4 14 8`} stroke={tile==='v'&&hot?'#f27339':'#895044'} fill="none" strokeWidth={tile==='v'&&hot?2.1:.85} opacity=".85"/>
    {tile==='#'&&[0,7,14,21,23,28,34,42,48].includes(i)&&<RelicProp x={x} y={yy+3} size={58} kind="basalt" frame={i%4}/>}
    {tile==='v'&&<>{hot&&<ellipse cx={x} cy={yy} rx="32" ry="15" fill="url(#region-vent-glow)"/>}<ellipse cx={x} cy={yy+1} rx="23" ry="9" fill="url(#region-vent)" stroke="#8b5243" strokeWidth="1.3"/>
     {hot&&<g opacity=".85"><path d={`M${x-12} ${yy}q-12-10 0-18t0-14M${x+2} ${yy}q15-13 3-21t5-13M${x+12} ${yy}q-6-6 0-12`} fill="none" stroke="#f7a566" strokeWidth="3" strokeLinecap="round"/><circle cx={x-7} cy={yy-22} r="2" fill="#ffe5a6"/></g>}</>}
    {tile==='c'&&<><RelicProp x={x-10} y={yy+2} size={54} kind="basalt" frame={3}/><ellipse cx={x+9} cy={yy+4} rx="9" ry="4" fill="#87b3b6" opacity=".75"/></>}
   </g>}
   {tile==='g'&&<RelicProp x={x-12} y={yy+2} size={desert?63:wet?75:69} kind={desert?'cactus':wet?'reed':volcano?'basalt':'rock'} frame={0}/>}
   {volcano&&tile==='g'&&<path d={`M${x-12} ${yy-9}l7-14 8 10-4 12Z`} fill="#ffd47a" stroke="#a94f33" strokeWidth="1.4"/>}
   {tile==='e'&&<AtlasCrop id="entrance" src={reliefAtlas} x={x-27} y={yy-39} w={54} h={54} sx={629} sy={588} sw={306} sh={298} aw={1254} ah={1254}/>}
   </>}
   {movable&&<path data-region-hit="" d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill="transparent" pointerEvents="all"/>}
  </g>;
 })}
 {cave&&trip.light>0&&<ellipse cx={hx} cy={hy-13} rx="88" ry="50" fill="url(#region-lamp)" pointerEvents="none"/>}
 <g pointerEvents="none"><ellipse cx={hx} cy={hy+3} rx="12" ry="5" fill="#000" opacity=".5"/>
 <AtlasCrop id="player" src={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')} x={hx-29} y={hy-53} w={58} h={58} sx={0} sy={0} sw={1} sh={1} aw={2} ah={2} player/>
 {cave&&trip.light>0&&<circle cx={hx+12} cy={hy-3} r={4} fill="#ffd674"/>}</g>
 </svg></div>
 <div className="sa-region-instructions"><span>{t(TILE_LABEL[here])}</span><span>{t(def.guide)}</span></div>
 <div className="sa-region-controls">
 <div className="sa-region-directions">{directions.map(([delta,label])=>{const cell=trip.cell+delta;return <button key={delta} type="button" disabled={!allowed(cell)} onClick={()=>step(cell)}>{t(label)}</button>;})}</div>
 <div className="sa-region-actions">
 {desert?<button type="button" disabled={here!=='o'||trip.rested} onClick={()=>send({type:'region-rest'})}>{t(['泉で水を補給','Drink at spring','いずみで みずを のむ'])}</button>:cave?<button type="button" disabled={trip.light>8||s.goods.lantern<1} onClick={()=>send({type:'region-refill'})}>{t(['灯油を補給','Refill lamp','とうゆを たす'])} ({s.goods.lantern})</button>:<button data-region-wait type="button" onClick={()=>send({type:'region-wait'})}>{t(['1時間待つ','Wait 1 hr','1じかん まつ'])}</button>}
 {volcano&&<button data-region-cool type="button" disabled={here!=='c'||trip.rested} onClick={()=>send({type:'region-rest'})}>{t(['冷岩で休む','Cool at shelter','いわかげで やすむ'])}</button>}
 <button data-region-gather type="button" disabled={!regionHarvestReady(s)} onClick={()=>send({type:'region-gather'})}>{t(['採集','Gather','さいしゅう'])} {t(GOODS[def.good].name)} ×{def.quantity}</button>
 <button data-region-return type="button" disabled={trip.cell!==REGION_ENTRY} onClick={()=>send({type:'region-return'})}>{t(['町へ帰る','Return to town','まちへ かえる'])}</button>
 </div></div>
 {cave&&!trip.light&&<p role="status">{t(['灯りが消えた。通った道を戻れる。','Lamp out. Retrace explored tiles to the entrance.','あかりが きえた。きた みちを もどろう。'])}</p>}
 </section>;
}
