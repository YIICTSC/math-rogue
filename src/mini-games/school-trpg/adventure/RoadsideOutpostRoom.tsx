import {RegionalStoryOutpost} from './RegionalStoryPanel';
import { assetUrl } from '../../../utils/assetPaths';
import { CITY_FINISHES, CityProp } from './CityArchitecture';
import { QuarterMaterialDefs, QuarterConstructedPiece, QuarterGroundTile, QuarterRoofTile } from './QuarterMaterials';
import { QuarterResidentSvg } from './quarterActors';
import { FieldPad } from './FieldPad';
import { GOODS, type Good } from './content';
import { dayAt, hourAt, townAt } from './world';
import { quarterHeroFacing, quarterHeroFrame } from './quarterHeroFacing';
import { OUTPOST_ENTRY, OUTPOST_STAFF, outpostStatus, outpostRoomCan, outpostNeighbor, outpostAtWorker, type OutpostAction } from './roadsideOutposts';
import type { Adventure } from './state';
import type { Local, Send } from './ui';

const at=(i:number)=>'translate('+(260+40*(i%5-Math.floor(i/5)))+' '+(96+20*(i%5+Math.floor(i/5)))+')';
const sayTime=(n:number,t:Local)=>t(['第'+dayAt(n)+'日','Day '+dayAt(n),dayAt(n)+'にちめ'])+' '+String(hourAt(n)).padStart(2,'0')+':00';
export function OutpostMarker({s,t,onOpen,opacity=1}:{s:Adventure;t:Local;onOpen:()=>void;opacity?:number}){
 const q=outpostStatus(s),theme=CITY_FINISHES[q.biome];
 return <g data-outpost-pin={q.biome} data-outpost-tile={q.site} role="button" tabIndex={0} aria-label={t(q.spec.title)} onClick={onOpen} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onOpen()}}} style={{cursor:'pointer'}}>
  <QuarterMaterialDefs prefix="road-hut"/>
  <ellipse rx={35} ry={15} fill="#152b2d55" stroke="#ecd194" strokeWidth={2}/>
  <g transform="translate(26 -9) scale(.65)" pointerEvents="none" opacity={opacity}>
   <QuarterConstructedPiece prefix="road-hut" material={theme.wall} shape={2}/>
   <g transform="translate(0 -20)"><QuarterRoofTile prefix="road-hut" material={theme.roof} bank={[true,true,true,true]}/></g>
  </g>
  <g transform="translate(-16 -6)" pointerEvents="none" opacity={opacity}><CityProp id={q.spec.prop} dir={0} size={61}/></g>
  <rect x={-14} y={-63} width={28} height={26} rx={6} fill={q.ready&&q.local?'#45734b':'#3d5661'} stroke="#f7df99" strokeWidth={2}/>
  <path d="M-8 -51H8V-43H-8ZM-8 -51L0-58L8-51" fill="none" stroke="#ffedbd" strokeWidth={2}/>
 </g>;
}
export function RoadsideOutpostRoom({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const q=outpostStatus(s),v=s.outpostVisit!,position=v.room!,theme=CITY_FINISHES[q.biome],near=outpostAtWorker(position);
 const act=(operation:OutpostAction['operation'],direction?:number)=>send({type:'road-outpost',operation,revision:s.revision,direction});
 const cells=Array.from({length:25},(_,i)=>i);
 const goods=Object.entries(q.spec.cost).map(([g,n])=>t(GOODS[g as Good].name)+' ×'+n+' ('+s.goods[g as Good]+')').join(' · ');
 const status=q.pending?(q.local?(q.ready?t(['受取可能','Ready for collection','うけとり できる']):t(['加工中','Processing','かこうちゅう'])+' · '+sayTime(q.batch!.readyAt,t)):t(['別の町で預けています','Stored in another town','べつの まちに あずけています'])+' · '+t(townAt(q.batch!.place).name)):t(['預け入れ受付','Accepting materials','あずけいれ うけつけ']);
 return <section className="sa-outpost-room" data-outpost-room={q.biome} data-outpost-position={position} data-outpost-open={q.open}>
  <header><strong>{t(q.spec.title)}</strong><small>8:00–18:00 · {sayTime(s.time,t)}</small></header>
  <div className="sa-outpost-layout">
   <svg viewBox="10 0 500 286" className="sa-outpost-map" aria-label={t(q.spec.title)}>
    <QuarterMaterialDefs prefix="outpost-room"/>
    {cells.map(i=><g key={i} transform={at(i)}><QuarterGroundTile prefix="outpost-room" material={theme.plaza} variation={i}/>
      {i<5&&<g transform="translate(40 -20)"><QuarterConstructedPiece prefix="outpost-room" material={theme.wall} shape={1} joinStart={i>0} joinEnd={i<4}/></g>}
      {i%5===0&&<g transform="translate(-40 -20)"><QuarterConstructedPiece prefix="outpost-room" material={theme.wall} shape={1} flip joinStart={i>0} joinEnd={i<20}/></g>}
      {i===OUTPOST_ENTRY&&<path d="M-31 1 0-15 31 1 0 17Z" fill="#e9d69a" stroke="#917044" strokeWidth={2}/>}
    </g>)}
    {cells.map(i=><g key={i} transform={at(i)} pointerEvents="none">
     {[0,4,5,9,20,24].includes(i)&&<CityProp id={i===5||i===9?q.spec.prop:32} dir={i<10?0:2} size={60}/>}
     {i===OUTPOST_STAFF&&q.open&&<g data-outpost-worker=""><ellipse rx={17} ry={7} fill="#0b252288" stroke="#ffe394"/><QuarterResidentSvg role={q.spec.role} direction={1} carrier={68}/>
      <rect x={-49} y={-82} width={98} height={18} rx={4} fill="#3c5b50" stroke="#ead596"/><text textAnchor="middle" y={-70} fontSize={10} fill="#fff4d2">{t(q.spec.worker)}</text></g>}
     {i===position&&<g data-outpost-hero={v.facing}><ellipse rx={16} ry={7} fill="#eac684" stroke="#223b33"/><svg x={-38} y={-76} width={76} height={76} viewBox={quarterHeroFrame(quarterHeroFacing(v.facing??0))} overflow="hidden"><image width={2} height={2} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/></svg></g>}
    </g>)}
   </svg>
   <div className="sa-outpost-pad"><FieldPad t={t} tag="outpost-step" move={d=>act('step',d)} can={d=>outpostRoomCan(outpostNeighbor(position,d))}/>
    <button type="button" data-outpost-exit disabled={position!==OUTPOST_ENTRY} onClick={()=>act('exit')}>{t(['外に出る','Exit hut','そとに でる'])}</button>
   </div>
   <aside className="sa-outpost-actions" data-outpost-batch={q.pending?'pending':q.batch?.collectedAt!==undefined?'collected':'none'}>
    <b>{status}</b><small>{q.open?near?t(q.spec.worker):t(['職人の隣へ移動','Walk beside the worker','しょくにんの となりへ']):t(['閉店中・出口へ','Closed · return to the door','へいてんちゅう・でぐちへ'])}</small>
    <small>{goods} · {q.spec.fee} G → {t(GOODS[q.spec.output].name)} ×{q.spec.quantity}</small>
    <button type="button" data-outpost-deposit disabled={!near||!q.deposit} onClick={()=>act('deposit')}>{t(['加工を預ける','Deposit materials','かこうを あずける'])} · {q.spec.fee} G</button>
    <RegionalStoryOutpost s={s} t={t} send={send}/>
    <button type="button" data-outpost-collect disabled={!near||!q.collect} onClick={()=>act('collect')}>{t(['加工品を受け取る','Collect finished goods','かこうひんを うけとる'])}</button>
   </aside>
  </div>
 </section>;
}
