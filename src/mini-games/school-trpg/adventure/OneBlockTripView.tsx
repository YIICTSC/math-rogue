import {FieldPad} from './FieldPad';
import React,{useEffect,useState} from 'react';
import { Backpack, Cloud, Compass, LocateFixed, Maximize, Pickaxe, Route, Ship, Sparkles, Ticket, ZoomIn, ZoomOut } from 'lucide-react';
import { assetUrl } from '../../../utils/assetPaths';
import { trails } from './trails';
import { useIslandCamera } from './useIslandCamera';
import type { Local } from './ui';
import { MATERIALS,MATERIAL_NAMES,nearFixture,stockLimit,kitchenReserve,pantryBusinessReserve,type OneBlock,type IslandAction,type Stock,type Material } from './oneBlockState';
import { LANDING,TRAVEL_REGIONS,TRAVEL_ROUTES,SUPPLY_PRIORITIES,expeditionSupplyPlan,type SupplyPriority,TICKET_RECIPES,expeditionOpen,routeBetween,expeditionNodes,remainingWindow,returnDistance,tripCargo,destinationNeighbors,type TravelRegion,type ExpeditionNode,type TicketMaterial } from './oneBlockExpedition';

import {surveyMask,surveyCount,surveyDone,travelTicketCost} from './oneBlockSurvey';

type Shared={s:OneBlock;t:Local;act:(a:IslandAction)=>boolean;allowed:(a:IslandAction)=>boolean};
const materialCopy=(goods:Partial<Stock>,t:Local)=>MATERIALS.filter(key=>goods[key]).map(key=>t(MATERIAL_NAMES[key])+' '+goods[key]).join(' · ')||t(['なし','None','なし']);
const visualData:Record<TravelRegion,{frame:number;tree:string;treeSize:number;anchor:number}>={
 grove:{frame:7,tree:'wt-000063',treeSize:100,anchor:.847},
 coast:{frame:1,tree:'wt-000075',treeSize:77,anchor:.736},
 alpine:{frame:6,tree:'wt-000069',treeSize:100,anchor:.861},
};
const iconArt:Partial<Record<Material,{file:string;size:number;anchor:number}>>={
 wood:{file:'revisions/wt-000029-v2',size:72,anchor:.744},
 seed:{file:'wt-000073',size:57,anchor:.734},
 soil:{file:'wt-000040',size:66,anchor:.75},
 grain:{file:'revisions/wt-000041-v2',size:72,anchor:.725},
};
const point=(cell:number)=>({x:40*(cell%5-Math.floor(cell/5)),y:20*(cell%5+Math.floor(cell/5))});
function Prop({file,size,anchor,x=0}:{file:string;size:number;anchor:number;x?:number}){
 return <svg x={x-size/2} y={-size*anchor} width={size} height={size} viewBox="0 0 1 1" overflow="hidden" pointerEvents="none">
  <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/'+file+'.webp')}/>
 </svg>;
}
function NodeArt({node,here}:{node:ExpeditionNode;here:boolean}){
 const art=iconArt[node.kind];
 return <g transform={here?'translate(-18 5)':undefined} pointerEvents="none">
  <ellipse cy="0" rx="24" ry="10" fill="#e8d77e" opacity=".4"/>
  {art?<Prop {...art}/>:<svg x="-29" y="-45" width="58" height="56" viewBox="326 291 283 279" overflow="hidden"><image width={1254} height={1254} href={assetUrl('sprites/frontier-quarter/ruins.webp')}/></svg>}
  <path d="M-3 -43l3 -6 3 6-3 6z" fill="#ffeeb0" stroke="#ad7e3d" strokeWidth=".6"/>
 </g>;
}
export function TravelDesk({s,t,act,allowed}:Shared){
 const [region,setRegion]=useState<TravelRegion>('grove');
 const [priority,setPriority]=useState<SupplyPriority>();
 const reserve=kitchenReserve(s),stored=s.provisions?.stored??0,batches=Math.ceil(Math.max(0,reserve-stored)/3);
 const workshop=Object.entries(s.tiles).find(([,tile])=>tile.fixture==='skyshop')?.[0];
 const dock=Object.entries(s.tiles).find(([,tile])=>tile.fixture==='dock')?.[0];
 const latest=s.receipts.at(-1);
 return <section className="ob-task ob-travel-desk" data-ob-travel-desk>
  <h2><Ship size={18}/>{t(['地上への限定遠征','Ground excursions','ちじょうへの えんせい'])}</h2>
  {!workshop?<small>{t(['島12マス・初収穫・住人の仕事1件で航路工房を建設できます。','Build the workshop at twelve tiles, first harvest and one completed resident job.','12マス・はつしゅうかく・じゅうにんのしごと1けんで こうぼうを つくれる。'])}</small>:<>
   <div className="ob-ticket-count"><Ticket size={18}/><b>{t(['航路券','Travel tickets','こうろけん'])}</b><strong data-ob-tickets>{s.tickets}</strong></div>
   {!nearFixture(s,'skyshop')&&<button type="button" data-ob-travel-near="skyshop" disabled={!allowed({type:'approach',cell:workshop})} onClick={()=>act({type:'approach',cell:workshop})}>{t(['航路工房へ移動','Go to workshop','こうろ こうぼうへ いどう'])}</button>}
   <small>{t(['工房のそばで余った資材を券に交換できます。','Recycle surplus materials beside the workshop for tickets.','こうぼうの となりで ざいりょうを けんに かえられる。'])}</small>
   <div className="ob-ticket-recipes">{(Object.keys(TICKET_RECIPES) as TicketMaterial[]).map(material=><button key={material} type="button" data-ob-ticket={material} disabled={!allowed({type:'ticket',material})} onClick={()=>act({type:'ticket',material})}>{t(MATERIAL_NAMES[material])} {TICKET_RECIPES[material]} → +1</button>)}</div>
   {!dock?<small>{t(['島14マス以上で発着桟橋を建設すると地上へ出発できます。','Build a landing pier at fourteen tiles to depart.','14マスから はっちゃくさんばしを つくって しゅっぱつ。'])}</small>:<>
    <h3>{t(['行き先を選ぶ','Choose your destination','いきさきを えらぶ'])}</h3>
    <div className="ob-route-list">{TRAVEL_REGIONS.map(key=><button type="button" key={key} data-ob-region={key} aria-pressed={region===key} onClick={()=>setRegion(key)}>
      <span><b>{t(TRAVEL_ROUTES[key].name)}</b><small>{t(TRAVEL_ROUTES[key].hint)}</small></span><strong><Ticket size={15}/>{travelTicketCost(s,key)}</strong>
    </button>)}</div>
    <section className="ob-task" data-ob-supply-planner>
     <h3>{t(['補給の航路計画','Supply route planning','ほきゅうの こうろ けいかく'])}</h3>
     {reserve>0&&<small data-ob-supply-reserve>{t(['夕食・宿の保存食目安（所持/目標）','Supper & inn provisions (have/target)','ゆうごはん・やどの ほぞんしょく'])} {stored}/{reserve} · {t(['自分で焼く場合に必要な穀物・木材','Grain & wood needed for manual baking','じぶんで やく こくもつ・もくざい'])} {batches*2}/{batches} · {t(['所持','Have','もっている'])} {s.stock.grain}/{s.stock.wood}</small>}
     <small>{t(['補給する資材を選び、帰路を含む最大回収見込みを比べよう。往路2時間・乗船1時間は別。','Choose a supply to compare the most you can safely bring back. The outbound flight (2h) and boarding (1h) are additional.','ほきゅうする ざいりょうを えらび、かえる までの みこみを くらべよう。いき2じかん・のる1じかんは べつ。'])}</small>
     {s.pantryPolicy&&<small data-ob-supply-policy>{t(['夕食優先・予約分 / 事業利用分','Supper first: reserve / business stock','ゆうごはん ゆうせん・よやく / しごと'])} {pantryBusinessReserve(s)} / {Math.max(0,stored-pantryBusinessReserve(s))}</small>}
     <div className="ob-ticket-recipes">{SUPPLY_PRIORITIES.map(k=><button type="button" key={k} data-ob-supply-priority={k} aria-pressed={priority===k} onClick={()=>setPriority(k)}>{t(MATERIAL_NAMES[k])}</button>)}</div>
     {priority&&<><small>{t(['保管できる残り','Free storage','ほかんの あき'])} {stockLimit(s)-s.stock[priority]} · {t(['選ぶと行き先を変更','Choose to change destination','えらぶと いきさきを かえる'])}</small>
      <div className="ob-supply-routes">{TRAVEL_REGIONS.map(r=>{const plan=expeditionSupplyPlan(r,s.tripSerial+1,priority,stockLimit(s)-s.stock[priority]);return <button type="button" data-ob-supply-route={r} data-ob-supply-gain={plan.gain} data-ob-supply-hours={plan.hours} key={r} aria-pressed={region===r} onClick={()=>setRegion(r)}>{t(TRAVEL_ROUTES[r].name)} · +{plan.gain} · {plan.hours}h {t(['（帰路込）','(walk back included)','（かえりも）'])} · {travelTicketCost(s,r)} {t(['枚','tickets','まい'])}</button>})}</div>
      <button type="button" data-ob-supply-clear onClick={()=>setPriority(undefined)}>{t(['計画なしで出発する','Travel without a plan','けいかくなしで しゅっぱつ'])}</button></>}
    </section>
    <section className="ob-survey-card" data-ob-survey={region}><h3>{t(['航路の調査手帳','Route survey journal','こうろの ちょうさてちょう'])} · {surveyCount(surveyMask(s,region))}/{TRAVEL_ROUTES[region].nodes.length}</h3><small>{t(['資材の組み合わせ4種類を回収して帰島すると、以降この地域の必要な航路券が1枚減ります。','Recover all four distinct resource mixtures and return home to reduce this region’s ticket cost by one.','4しゅるいの ざいりょうを とって しまに もどると、けんが1まい すくなくなる。'])}</small>
     {TRAVEL_ROUTES[region].nodes.map((node,i)=><div data-ob-survey-slot={i} data-ob-registered={!!(surveyMask(s,region)&(1<<i))} key={i}><span>{materialCopy(node.goods,t)}</span><b>{surveyMask(s,region)&(1<<i)?t(['調査済み','Recorded','ちょうさずみ']):t(['未調査','Unrecorded','まだ'])}</b></div>)}
     {surveyDone(s,region)&&<strong>{t(['航路調査完了！ 必要な券 −1','Route surveyed! Ticket cost −1','ちょうさ かんりょう！けん −1'])}</strong>}
    </section>
    {!nearFixture(s,'dock')&&<button type="button" data-ob-travel-near="dock" disabled={!allowed({type:'approach',cell:dock})} onClick={()=>act({type:'approach',cell:dock})}>{t(['桟橋へ移動','Go to landing pier','さんばしへ いどう'])}</button>}
    <small>{t(['券と体力1を消費。地上では指定地域以外へ移動できません。','Consumes tickets and 1 energy. Travel is limited to the selected region.','けんと たいりょく1を つかう。えらんだ ちいきで えんせい。'])}</small>
    <button className="sa-primary" type="button" data-ob-depart disabled={!allowed({type:'depart',region,priority})} onClick={()=>act({type:'depart',region,priority})}><Cloud size={17}/>{t(['出発','Depart','しゅっぱつ'])} · {travelTicketCost(s,region)} {t(['枚','tickets','まい'])}</button>
   </>}
  </>}
  {latest&&<div className="ob-trip-receipt" data-ob-trip-receipt><b>{t(['最新の遠征記録','Latest expedition receipt','さいしんの えんせいきろく'])} · #{latest.serial}</b><span>{t(TRAVEL_ROUTES[latest.region].name)}</span><small>{t(['回収地点','Gathered sites','とった ばしょ'])} {latest.collected.length} · {t(['保管した資材','Delivered materials','ほかんした ざいりょう'])}</small><strong>{materialCopy(latest.delivered,t)}</strong><small>{t(['回収した総量','Total recovered','とった りょう'])} · {materialCopy(tripCargo(latest.region,latest.serial,latest.collected),t)} · {t(['保管上限を超える分は持ち帰れません。','Cargo exceeding storage capacity cannot be delivered.','ほかんの じょうげんを こえると もってかえれない。'])}</small></div>}
 </section>;
}
export default function OneBlockTripView({s,t,act,allowed,saveText}:Shared&{saveText:string}){
 const trip=s.activeTrip!;
 const route=TRAVEL_ROUTES[trip.region],terrain=trails[trip.region],visual=visualData[trip.region];
 const [selected,select]=useState(trip.cell);
 useEffect(()=>select(trip.cell),[trip.cell]);
 const nodes=expeditionNodes(trip.region,trip.serial),cargo=tripCargo(trip.region,trip.serial,trip.collected);
 const registered=surveyMask(s,trip.region);
 const selectedNode=nodes.find(n=>n.cell===selected),hereNode=nodes.find(n=>n.cell===trip.cell);
 const path=routeBetween(trip.region,trip.cell,selected);
 const safeReturn=returnDistance(trip.region,trip.cell);
 const supplyPlan=trip.priority?expeditionSupplyPlan(trip.region,trip.serial,trip.priority,stockLimit(s)-s.stock[trip.priority],trip):undefined;
 const camera=useIslandCamera({left:-208,right:208,top:-78,bottom:192},point(trip.cell));
 const canWalk=allowed({type:'expedition-move',cell:selected});
 return <div className="ob-workspace ob-expedition" data-ob-expedition={trip.region} data-ob-trip-cell-now={trip.cell}>
  <section className="ob-scene">
   <div className={'ob-sky ob-ground-trip ob-trip-'+trip.region}>
    <div className="ob-map-badge"><Compass size={17}/><b>{t(route.name)}</b></div>
    <div className="ob-camera">
     <button type="button" data-ob-trip-camera="in" aria-label={t(['拡大','Zoom in','かくだい'])} onClick={()=>camera.zoom(1.35)}><ZoomIn size={17}/></button>
     <button type="button" data-ob-trip-camera="out" aria-label={t(['縮小','Zoom out','しゅくしょう'])} onClick={()=>camera.zoom(1/1.35)}><ZoomOut size={17}/></button>
     <button type="button" data-ob-trip-camera="locate" aria-label={t(['現在地','Locate','げんざいち'])} onClick={camera.locate}><LocateFixed size={17}/></button>
     <button type="button" data-ob-trip-camera="fit" aria-label={t(['全景','Show region','ぜんけい'])} onClick={camera.reset}><Maximize size={17}/></button>
    </div>
    <svg {...camera.bindings} data-ob-trip-map tabIndex={0} aria-label={t(['遠征の地形','Expedition terrain','えんせいの ちけい'])}>
     <defs>
      {[visual.frame,2,4].map(id=><pattern key={id} id={'ob-trip-texture-'+id} patternUnits="userSpaceOnUse" width="384" height="192">
       {[0,1,2,3].map(k=><g key={k} transform={`translate(${k%2?384:0} ${k>1?192:0}) scale(${k%2?-1:1} ${k>1?-1:1})`}>
        <svg width="192" height="96" preserveAspectRatio="none" overflow="hidden" viewBox={`${id%2*627+5} ${Math.floor(id%4/2)*627+5} 617 617`}>
         <image href={assetUrl('sprites/frontier-quarter/codex/webp/'+(id>=4?'joins.webp':'codex/cx-000001.webp'))} width={1254} height={1254}/>
        </svg>
       </g>)}
      </pattern>)}
     </defs>
     <path d={Array.from({length:25},(_,i)=>{const p=point(i);return `M${p.x-40} ${p.y}l40 -20 40 20 -40 20Z`;}).join(' ')} fill={'url(#ob-trip-texture-'+visual.frame+')'} stroke="#5a786b" strokeWidth=".6" pointerEvents="none"/>
     <polyline points={terrain.road.map(cell=>{const p=point(cell);return p.x+','+p.y;}).join(' ')} fill="none" stroke="url(#ob-trip-texture-2)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="27" pointerEvents="none"/>
     <path d={terrain.pond.map(i=>{const p=point(i);return `M${p.x-40} ${p.y}l40 -20 40 20 -40 20Z`;}).join(' ')} fill="url(#ob-trip-texture-4)" stroke="#91d2c4" strokeWidth="1.1" pointerEvents="none"/>
     {path&&path.length>0&&<polyline points={[trip.cell,...path].map(c=>{const p=point(c);return p.x+','+p.y;}).join(' ')} fill="none" pointerEvents="none" stroke={canWalk?'#ffedac':'#fa9b8b'} strokeWidth="3" strokeDasharray="5 4" strokeLinecap="round"/>}
     {Array.from({length:25},(_,i)=>i).sort((a,b)=>point(a).y-point(b).y||a-b).map(i=>{
      const p=point(i),tree=terrain.trees.includes(i),water=terrain.pond.includes(i),node=nodes.find(n=>n.cell===i),collected=trip.collected.includes(i);
      const label=i===LANDING?t(['発着地点','Landing','はっちゃくてん']):tree?t(['障害物','Obstacle','しょうがいぶつ']):water?t(['水辺','Water','みずべ']):node?t(MATERIAL_NAMES[node.kind]):t(['道','Trail','みち']);
      return <g key={i} data-ob-trip-tile={i} transform={`translate(${p.x} ${p.y})`}>
       {tree&&<Prop file={visual.tree} size={visual.treeSize} anchor={visual.anchor}/>}
       {i===LANDING&&<g pointerEvents="none"><ellipse cy="0" rx="25" ry="12" fill="#b8f0c8" opacity=".5"/><Prop file="wt-000062" size={73} anchor={.758} x={trip.cell===i?-20:0}/><text y="-45" textAnchor="middle" fontSize="10" fontWeight="bold" stroke="#1e4c50" strokeWidth="3" paintOrder="stroke fill" fill="#edf6cf">{t(['着地点','Landing','はっちゃくてん'])}</text></g>}
       {node&&!collected&&<NodeArt node={node} here={trip.cell===i}/>}
       {node&&!collected&&!(registered&(1<<nodes.indexOf(node)))&&<g pointerEvents="none" data-ob-survey-new={i}><rect x="-19" y="-61" width="38" height="14" rx="4" fill="#26465b" stroke="#f4dc9d"/><text textAnchor="middle" y="-51" fontSize="9" fill="#fff1ba">{t(['未調査','New','まだ'])}</text></g>}
       {node&&collected&&<g transform="translate(-10 0)" pointerEvents="none"><circle r="8" fill="#24594f"/><path d="m-4 0 3 3 6-7" stroke="#bae5b1" strokeWidth="2" fill="none"/></g>}
       {trip.cell===i&&<g data-ob-trip-player={i} pointerEvents="none"><ellipse cy="2" rx="15" ry="6" fill="#25473d" opacity=".5"/><svg x="-34" y="-61" width="68" height="68" viewBox={`${trip.facing%2*256} ${Math.floor(trip.facing/2)*256} 256 256`} overflow="hidden"><image width={512} height={512} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/></svg></g>}
       <polygon data-ob-trip-select={i} aria-label={label+' '+i} aria-pressed={selected===i} role="button" tabIndex={0} points="-40,0 0,-20 40,0 0,20" fill="transparent" stroke={selected===i?'#ffdf8a':'transparent'} strokeWidth="2" className={expeditionOpen(trip.region,i)?'ob-reachable':'ob-far'} onClick={()=>{if(camera.canSelect())select(i);}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i);}}}/>
      </g>;
     })}
    </svg>
    <div className="ob-map-legend">{t(['光る資材を採取、着地点まで戻る','Gather glowing resources · return to landing','ひかる ざいりょうを とって もどる'])}</div>
   </div>
   <div className="ob-notice" aria-live="polite"><Sparkles size={17}/>{t(s.log)}</div>
   <div className="ob-move"><div><b>{t(['移動','Move','いどう'])}</b><small>{t(['帰還できる時間を残します','Return time is reserved','もどる じかんを のこす'])}</small></div><FieldPad t={t} tag="ob-trip-step" repeat={false} index={d=>(d+3)%4} can={d=>allowed({type:'expedition-move',cell:destinationNeighbors(trip.cell)[(d+3)%4]})} move={d=>act({type:'expedition-move',cell:destinationNeighbors(trip.cell)[(d+3)%4]})}/></div>
  </section>
  <aside className="ob-controls ob-trip-controls">
   <div className="ob-control-body">
    <section className="ob-task ob-trip-window"><h2><Route size={18}/>{t(['航路が開いている時間','Flight window','こうろの じかん'])}</h2><strong data-ob-trip-window>{remainingWindow(trip)} / {route.budget}h</strong><progress value={remainingWindow(trip)} max={route.budget}/><small>{t(['着地点への帰路','Return path','もどる みち'])} {safeReturn}h · {t(['自由行動','Free time','つかえる じかん'])} {remainingWindow(trip)-safeReturn}h</small></section>
    {supplyPlan&&trip.priority&&<section className="ob-task" data-ob-supply-active={trip.priority} data-ob-supply-gain={supplyPlan.gain} data-ob-supply-hours={supplyPlan.hours}>
     <h2>{t(['補給の航路計画','Supply route plan','ほきゅうの こうろ けいかく'])} · {t(MATERIAL_NAMES[trip.priority])}</h2>
     <small>{t(['遠征袋の資材','Cargo in your bag','ふくろの ざいりょう'])} {cargo[trip.priority]??0} · {t(['帰還時の回収見込み','Projected delivery','かえったときの みこみ'])} +{supplyPlan.gain} · {supplyPlan.hours}h {t(['（帰路込）','(walk back included)','（かえりも）'])}</small>
     <small>{t(['出航1時間分は別。実際に歩いて回収します。','Boarding takes an additional hour. Walk and collect normally.','ふねにのる1じかんは べつ。あるいて とろう。'])}</small>
     {supplyPlan.cells.length?<button type="button" data-ob-supply-next={supplyPlan.cells[0]} onClick={()=>select(supplyPlan.cells[0])}>{t(['次の回収地点を選択','Select next collection site','つぎに とる ばしょを えらぶ'])} · {supplyPlan.cells[0]}</button>:<small>{t(['これ以上の補給は不要、または時間・保管場所が不足。','No more planned cargo, or time/storage is limited.','これいじょう とれないか、ひつようない。'])}</small>}
    </section>}
    <section className="ob-task"><h2><Compass size={18}/>{t(['選んだ区画','Selected tile','えらんだ くかく'])} · {selected}</h2>
     <small>{selectedNode?t(MATERIAL_NAMES[selectedNode.kind])+' · '+(trip.collected.includes(selected)?t(['回収済み','Collected','かいしゅうずみ']):materialCopy(selectedNode.goods,t)):selected===LANDING?t(['着地点','Landing','はっちゃくてん']):expeditionOpen(trip.region,selected)?t(['歩ける道','Walkable trail','あるける みち']):t(['通行できません','Blocked terrain','あるけない'])}</small>
     {selectedNode&&<small data-ob-survey-target={nodes.indexOf(selectedNode)}>{registered&(1<<nodes.indexOf(selectedNode))?t(['手帳に記録済み','Already recorded','てちょうに きろくずみ']):trip.collected.includes(selected)?t(['新しい資料：帰島後に登録','New evidence: records on return','しまに もどったら きろく']):t(['未調査の資料','Unrecorded evidence','まだ ちょうさしていない'])}</small>}
     <button type="button" data-ob-trip-walk disabled={!canWalk} onClick={()=>act({type:'expedition-move',cell:selected})}>{t(['ここへ移動','Walk here','ここへ いどう'])}{path?.length?' · '+path.length+'h':''}</button>
     <button className="sa-primary" type="button" data-ob-trip-gather disabled={!allowed({type:'expedition-collect'})} onClick={()=>act({type:'expedition-collect'})}><Pickaxe size={17}/>{t(['資材を回収','Gather resources','ざいりょうを とる'])}{hereNode&&!trip.collected.includes(trip.cell)?' · '+materialCopy(hereNode.goods,t):''} · 2h</button>
    </section>
    <section className="ob-task"><h2><Backpack size={18}/>{t(['遠征袋','Expedition bag','えんせいぶくろ'])}</h2><small>{t(['帰還まで島の持ち物に入りません。','Cargo is delivered only upon return.','しまに もどるまで もちものに はいらない。'])}</small>
     <strong data-ob-trip-cargo>{materialCopy(cargo,t)}</strong><small>{t(['回収地点','Collected sites','とった ばしょ'])} {trip.collected.length}/{nodes.length}</small></section>
    <section className="ob-task"><small>{t(['発着した島の区画へ戻ります。別の地域には出られません。','Return to the same island tile. Other regions are not accessible.','しゅっぱつした しまの ばしょへ もどる。'])}</small></section>
   </div>
   <div className="ob-trip-returnbar">
    <button type="button" data-ob-trip-home disabled={!allowed({type:'expedition-move',cell:LANDING})} onClick={()=>act({type:'expedition-move',cell:LANDING})}>{t(['着地点へ移動','Walk to landing','はっちゃくてんへ'])} · {safeReturn}h</button>
    <button type="button" className="sa-primary" data-ob-trip-return disabled={!allowed({type:'expedition-return'})} onClick={()=>act({type:'expedition-return'})}><Ship size={16}/>{t(['乗船して帰還','Board and return','のって かえる'])}</button>
   </div>
   <footer className="ob-save">{saveText} · {t(['遠征の進行も保存','Expedition progress saved','えんせいも ほぞん'])}</footer>
  </aside>
 </div>;
}
