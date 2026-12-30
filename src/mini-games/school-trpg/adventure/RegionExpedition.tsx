import {regionFollowupTarget,regionFollowupCopy,regionFollowupCanSurvey,regionFollowupGuide} from './expeditionRegions';
import {FieldPad} from './FieldPad';
import React,{useMemo,useState} from 'react';
import ScreenDialog from './ScreenDialog';
import {Compass} from 'lucide-react';
import {assetUrl} from '../../../utils/assetPaths';
import {type Local,type Send} from './ui';
import {dayAt,hourAt,weatherAt,townAt} from './world';
import {SEASONS,seasonAt} from './journeyContent';
import {GOODS,type Text} from './content';
import type {Adventure} from './state';
import {supportsRegionWork,REGION_WORK_COPY,REGION_WORK_TITLE,localRegionWork,activeRegionWork,regionWorkChoiceAt,regionWorkCost,regionWorkCanBuild,regionWorkCanUse,type RegionWorkChoice,type RegionWorkMethod} from './expeditionRegions';
import {REGION_DEFS,REGION_IDS,SKY_SITES,AQUEDUCT_SITES,AQUEDUCT_TARGETS,CANOPY_HABITATS,CANOPY_TARGETS,canopyBridgeOpen,canopyHarvestPlan,canopyNextHarvest,canopyRoute,canopyStepHours,regionCanopyCanWait,regionCanopyCanDrink,aqueductRoute,aqueductStepHours,regionAqueductCanOpen,regionAqueductCanDrink,MAX_GLACIER_WARMTH,MAX_SPORE_FILTER,MAX_REEF_AIR,reefReturnAir,reefAirCost,regionReefCanWait,regionSporeFilterReady,regionGlacierWarmReady,canDepartRegion,regionAllowedAt,regionAdjacency,regionCanStep,regionCell,regionEntry,regionHarvestReady,regionCampReady,regionObserveReady,regionSecureReady,regionSide,regionLowTide,regionVentHot,regionVisible,type RegionId} from './expeditionRegions';

export function RegionDeparture({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const choices=REGION_IDS.filter(k=>regionAllowedAt(s,k));
 const blocked:Text=['進行中の探索を終了してから出発できます。','Finish the current expedition before departing.','いまの たんけんを おえてから しゅっぱつ。'];
 if(!choices.length)return null;
 return <section className="sa-region-departure" aria-label={t(['特別探検地','Special expeditions','とくべつ たんけんち'])}>{choices.map(k=><div key={k} data-region={k}><strong>{t(REGION_DEFS[k].name)}</strong><span>{t(REGION_DEFS[k].guide)}{!canDepartRegion(s,k)&&<small className="sa-region-blocked">{t(k==='cave'&&s.goods.lantern===0?['灯油が必要です。','Lamp oil is required.','とうゆが ひつよう。']:blocked)}</small>}</span><button type="button" disabled={!canDepartRegion(s,k)} onClick={()=>send({type:'region-enter',kind:k})}>{t(k==='cave'?['灯油1個で出発','Depart with 1 lamp oil','とうゆ 1こで しゅっぱつ']:k==='desert'?['砂丘へ出発','Depart for dunes','さきゅうへ しゅっぱつ']:k==='wetland'?['湿原へ出発','Depart for marsh','しつげんへ しゅっぱつ']:k==='volcano'?['噴気原へ出発','Depart for fumaroles','ふんきげんへ しゅっぱつ']:k==='glacier'?['氷河へ出発','Depart for glacier','ひょうがへ しゅっぱつ']:k==='sporegrove'?['地下森へ出発','Depart for underforest','ちかもりへ しゅっぱつ']:k==='reef'?['珊瑚礁へ出発','Depart for reef','さんごしょうへ しゅっぱつ']:k==='aqueduct'?['大水路へ出発','Depart for aqueduct','だいすいろへ しゅっぱつ']:k==='canopy'?['樹冠原へ出発','Depart for canopy','じゅかんげんへ しゅっぱつ']:['雲上へ出発','Depart for Cloudridge','うんじょうへ しゅっぱつ'])}</button></div>)}</section>;
}
export function RegionDepartureButton({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const [open,setOpen]=useState(false);
 if(!REGION_IDS.some(k=>regionAllowedAt(s,k)))return null;
 const title=t(['特別探検地','Special expeditions','とくべつ たんけんち']);
 return <><button type="button" data-region-open onClick={()=>setOpen(true)}><Compass size={19}/>{title}</button>{open&&<ScreenDialog title={title} t={t} close={()=>setOpen(false)}><RegionDeparture s={s} t={t} send={send}/></ScreenDialog>}</>;
}
const TILE_LABEL:Record<string,Text>={H:CANOPY_HABITATS[170].name,J:CANOPY_HABITATS[49].name,K:CANOPY_HABITATS[86].name,z:['丸木橋','Canopy crossing','まるきばし'],A:AQUEDUCT_SITES[241].name,B:AQUEDUCT_SITES[161].name,C:AQUEDUCT_SITES[47].name,k:['水門','Sluice gate','すいもん'],l:['外縁階段 · 2時間','Rim stairs · 2 hours','そとの かいだん・2じかん'],j:['潮の浅瀬','Tidal shallows','しおの あさせ'],d:['深場 · 息−2','Deep water · air −2','ふかば・いき−2'],f:['光る胞子 · 集中−2','Glowing spores · focus −2','ひかる ほうし・しゅうちゅう−2'],i:['青い氷 · 体温−3','Blue ice · warmth −3','あおい こおり・たいおん−3'],'.':['通路','Path','つうろ'],h:['熱い砂','Hot sand','あつい すな'],o:['泉','Spring','いずみ'],p:['滑る水たまり','Slippery pool','すべる みずたまり'],m:['泥道 · 2時間','Mud · 2 hrs','どろみち・2じかん'],w:['潮の浅瀬','Tidal ford','しおの あさせ'],v:['噴気孔','Vent','ふんきこう'],c:['冷岩の陰','Rock shelter','いわかげ'],b:['板橋','Footbridge','いたばし'],r:['野営地','Camp','やえいち'],s:['泉の野営地','Spring camp','いずみの やえいち'],q:SKY_SITES[34].name,a:SKY_SITES[38].name,n:SKY_SITES[63].name,g:['採集地','Gathering site','さいしゅうち'],e:['町への入口','Town entrance','まちへの いりぐち']};
const quarterRoot='sprites/frontier-quarter/';
const reliefAtlas=assetUrl(quarterRoot+'ruins.webp');
const regionAtlas=assetUrl(quarterRoot+'regions.webp');
const rockProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000036.webp');
const cactusProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000037.webp');
const reedProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000043.webp');
const basaltProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000044.webp');
const spruceProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000050.webp');
const cairnProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000048.webp');
const scopeProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000012.webp');
const juniperProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000051.webp');
const crystalProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000049.webp');
const compassProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000052.webp');
const iceBoulderProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000054.webp');
const iceStoolProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000053.webp');
const sporeProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000058.webp');
const springShrineProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000059.webp');
const campTentProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000064.webp');
const coralProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000067.webp');
const clamProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000068.webp');
const sluiceProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000069.webp');
const steleProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000070.webp');
const canopyPlumProp=assetUrl(quarterRoot+'codex/webp/wataame/wt-000020.webp');
const canopyMapleProp=assetUrl(quarterRoot+'codex/webp/wataame/wt-000064.webp');
const canopyWillowProp=assetUrl(quarterRoot+'codex/webp/wataame/wt-000063.webp');
const canopyBerryProp=assetUrl(quarterRoot+'codex/webp/wataame/wt-000019.webp');
const canopyFlowerProp=assetUrl(quarterRoot+'codex/webp/wataame/wt-000066.webp');
const canopyMushroomProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000045.webp');
const canopyHerbBankProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000079.webp');
const canopyAutumnThicketProp=assetUrl(quarterRoot+'codex/webp/codex/cx-000080.webp');
type RegionProp='canopymaple'|'canopywillow'|'canopyherbbank'|'canopyautumnthicket'|'canopyplum'|'canopyberry'|'canopyflower'|'canopymushroom'|'sluice'|'stele'|'cactus'|'rock'|'reed'|'basalt'|'spruce'|'cairn'|'scope'|'juniper'|'crystal'|'compass'|'iceboulder'|'icestool'|'sporemushroom'|'springshrine'|'campTent'|'coral'|'clam';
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
 const foot=kind==='canopymaple'||kind==='canopywillow'?.829:kind==='canopyherbbank'?[.85,.84,.83,.82][frame]:kind==='canopyautumnthicket'?[.82,.82,.82,.82][frame]:kind==='canopyplum'?.83:kind==='canopyberry'?.70:kind==='canopyflower'?.84:kind==='canopymushroom'?[.84,.87,.84,.84][frame]:kind==='sluice'?[.90,.90,.91,.92][frame]:kind==='stele'?[.96,.95,.94,.94][frame]:kind==='cactus'?.79:kind==='rock'?.69:kind==='reed'?[.91,.91,.86,.86][frame]:kind==='basalt'?[.89,.88,.85,.86][frame]:kind==='spruce'?[.84,.84,.89,.89][frame]:kind==='cairn'?[.83,.85,.86,.88][frame]:kind==='juniper'?[.91,.92,.93,.94][frame]:kind==='crystal'?[.87,.86,.87,.89][frame]:kind==='compass'?[.88,.87,.90,.91][frame]:kind==='iceboulder'?[.92,.92,.92,.93][frame]:kind==='icestool'?[.91,.91,.86,.86][frame]:kind==='sporemushroom'?[.87,.87,.85,.84][frame]:kind==='springshrine'?[.83,.84,.82,.81][frame]:kind==='campTent'?[.84,.84,.83,.83][frame]:kind==='coral'?[.80,.80,.80,.79][frame]:kind==='clam'?[.81,.81,.80,.81][frame]:[.77,.77,.75,.76][frame];
 const anchor=kind==='canopyherbbank'?[.50,.48,.50,.49][frame]:kind==='canopyautumnthicket'?[.51,.49,.49,.52][frame]:kind==='canopymushroom'?[.50,.49,.51,.51][frame]:kind==='sluice'?[.51,.49,.50,.50][frame]:kind==='stele'?[.50,.50,.50,.49][frame]:kind==='reed'?[.46,.54,.48,.47][frame]:kind==='basalt'?[.48,.5,.53,.48][frame]:kind==='spruce'?[.38,.63,.53,.45][frame]:kind==='cairn'?[.47,.53,.49,.54][frame]:kind==='juniper'?[.35,.67,.61,.44][frame]:kind==='crystal'?[.49,.51,.49,.53][frame]:kind==='compass'?[.50,.49,.51,.50][frame]:kind==='iceboulder'?[.50,.47,.46,.51][frame]:kind==='icestool'?[.52,.46,.43,.56][frame]:kind==='sporemushroom'?[.51,.40,.47,.56][frame]:kind==='springshrine'?[.54,.47,.48,.52][frame]:kind==='campTent'?[.54,.45,.46,.53][frame]:kind==='coral'?[.49,.50,.49,.50][frame]:kind==='clam'?[.48,.48,.44,.50][frame]:.5;
 return <AtlasCrop id={`prop-${kind}-${x}-${y}`} src={kind==='canopymaple'?canopyMapleProp:kind==='canopywillow'?canopyWillowProp:kind==='canopyherbbank'?canopyHerbBankProp:kind==='canopyautumnthicket'?canopyAutumnThicketProp:kind==='canopyplum'?canopyPlumProp:kind==='canopyberry'?canopyBerryProp:kind==='canopyflower'?canopyFlowerProp:kind==='canopymushroom'?canopyMushroomProp:kind==='sluice'?sluiceProp:kind==='stele'?steleProp:kind==='cactus'?cactusProp:kind==='rock'?rockProp:kind==='reed'?reedProp:kind==='basalt'?basaltProp:kind==='spruce'?spruceProp:kind==='cairn'?cairnProp:kind==='juniper'?juniperProp:kind==='crystal'?crystalProp:kind==='compass'?compassProp:kind==='iceboulder'?iceBoulderProp:kind==='icestool'?iceStoolProp:kind==='sporemushroom'?sporeProp:kind==='springshrine'?springShrineProp:kind==='campTent'?campTentProp:kind==='coral'?coralProp:kind==='clam'?clamProp:scopeProp} x={x-size*anchor} y={y-size*foot} w={size} h={size} sx={frame%2} sy={Math.floor(frame/2)} sw={1} sh={1} aw={2} ah={2} prop={kind}/>;
}
function FloorTexture({x,y,kind,heat,wall,high=false}:{x:number;y:number;kind:RegionId;heat:boolean;wall:boolean;high?:boolean}){
 const desert=kind==='desert',volcano=kind==='volcano',wet=kind==='wetland',sky=kind==='skyreach';
 const atlas=desert||volcano?reliefAtlas:regionAtlas,sw=desert?298:volcano?300:256,sh=desert||volcano?178:128;
 return <AtlasCrop id={`floor-${x}-${y}`} src={atlas} x={x-34} y={y-17} w={68} h={34} sx={desert?634:volcano?10:wet||sky&&!high?256:0} sy={desert||volcano?65:wet||sky&&!high?0:128} sw={sw} sh={sh} aw={desert||volcano?1254:768} ah={desert||volcano?1254:256} opacity={desert?(wall?.22:heat?.44:.63):volcano?.84:wet||sky&&!high?.65:wall?.66:.91}/>;
}
const project=(i:number,size:number)=>[size*34+22+(i%size-Math.floor(i/size))*34,42+(i%size+Math.floor(i/size))*17];
function RegionWorkDialog({s,t,send,close,returnGuide,setReturnGuide}:{s:Adventure;t:Local;send:Send;close:()=>void;returnGuide:boolean;setReturnGuide:(v:boolean)=>void}){
 const trip=s.regionExpedition!;
 if(!supportsRegionWork(trip.kind))return null;
 const kind=trip.kind,spec=REGION_WORK_COPY[kind],record=s.regionWorks?.[kind],local=localRegionWork(s,kind),active=activeRegionWork(s);
 const current=regionWorkChoiceAt(kind,trip.cell);
 const methodCopy:Record<RegionWorkMethod,Text>={expert:['専門技能・仲間','Expertise / ally','せんもんわざ・なかま'],kit:['道具袋で整備','Use a field kit','どうぐぶくろで せいび'],materials:['資材で補修','Repair with materials','しざいで なおす']};
 return <ScreenDialog title={t(REGION_WORK_TITLE)} t={t} close={close}>
  <div data-region-work-panel={record?(local?(active?'active':'pending'):'other-town'):'new'} style={{display:'grid',gap:8,minWidth:0,overflowWrap:'anywhere'}}>
  {record?<><strong>{t(spec[record.choice].title)} · {t(townAt(record.place).name)}</strong><p>{t(spec[record.choice].benefit)}</p>
   <p>{t(!local?['別の町からの探検地で整備済み。元の町へ戻ると使えます。','Built from another town. Return there to use it.','べつの まちで せいびした。もとの まちへ もどると つかえる。']:active?['整備が有効です。地図の緑の印を目印に。','Work is active. Look for the green marker on the map.','せいびは ゆうこう。ちずの みどりの しるしへ。']:['翌日以降、町に戻ってから再出発すると利用可能。','Return to town and depart again on a later day.','あすから まちに もどり、もういちど しゅっぱつすると つかえる。'])}</p>
   {local&&<small data-region-market-status={record.certifiedAt!==undefined?"confirmed":"unconfirmed"}>{t(record.certifiedAt!==undefined?['町の市場に物流改善が反映済み。','Local market supply improved.','まちの いちばの しいれが よくなった。']:['翌日以降に実際に利用し、町へ帰ると物流改善が始まる。','Use it on a later expedition and return to town to improve market supply.','あすから つかい、まちに かえると しいれが よくなる。'])}</small>}{local?.followup?.publishedAt!==undefined&&<section data-region-followup-guide style={{display:'grid',gap:5}}>
    <strong>{t(regionFollowupCopy(kind,local))}</strong><small>{t(['金色の点線は道筋。自動移動ではありません。','Gold dashes mark the route; walk it yourself.','きんいろの てんせんは みち。じぶんで あるこう。'])} · {regionFollowupGuide(s,returnGuide).length} {t(['歩','steps','ほ'])}</small>
    <button type="button" data-region-followup-toggle aria-pressed={returnGuide} onClick={()=>setReturnGuide(!returnGuide)}>{t(returnGuide?['目的地への案内に切替','Guide to destination','もくてきちへ あんない']:['町への帰路に切替','Guide back to town','まちへの かえりみち'])}</button>
   </section>}{local?.report&&!local.followup&&<section data-region-followup-panel style={{display:'grid',gap:5}}>
    <strong>{t(regionFollowupCopy(kind,local))}</strong>
    <small>{t(trip.followupAt!==undefined?['調査済み。町に帰還して報告しよう。','Survey done. Return and report.','ちょうさずみ。まちへ かえって ほうこくしよう。']:['報告日の翌日以降、地図の金色の印まで歩いて調査しよう。','On a later day, walk to the gold marker and survey.','ほうこくの あすから、きんいろの しるしまで あるいて ちょうさしよう。'])}</small>
    <button type="button" data-region-followup-survey disabled={!regionFollowupCanSurvey(s)} onClick={()=>send({type:'region-followup-survey',cell:trip.cell,revision:s.revision})}>{t(['現地を調査する','Survey the site','げんちを ちょうさする'])} · 1h</button>
   </section>}{record.choice==='station'&&local&&<><button type="button" data-region-work-use disabled={!regionWorkCanUse(s)} onClick={()=>send({type:'region-use-work',cell:trip.cell,revision:s.revision})}>{t(['整備した補給所を使う','Use prepared station','せいびした ほきゅうじょを つかう'])} · 1h</button><small>{t(['補給は同じ日に一度だけ。補給が必要な時に使えます。','One supply per day, only when you need it.','ほきゅうは 1にち1かい。ほきゅうが いるときに つかえる。'])}</small></>}
  </>:<>
   <p>{t(['どちらか一つを永久に選択。整備した場所と出発した町を記録し、翌日以降の再訪に役立てます。','Choose one permanent work. Its tile and departure town are saved; it helps on later expeditions.','どちらか ひとつを えらぼう。ばしょと まちを きろくし、あすからの たんけんに やくだつ。'])}</p>
   {(['route','station'] as const).map(choice=><section key={choice} data-region-work-option={choice} style={{border:'1px solid #78978c',borderRadius:8,padding:8,display:'grid',gap:5}}>
    <strong>{t(spec[choice].title)}</strong><p>{t(spec[choice].benefit)}</p><small>{t(choice==='route'?['実地確認後、町の野営道具が最大1G安くなる。','Once tested and returned, local camp kits cost up to 1G less.','つかって かえると やえいどうぐが さいだい1Gやすい。']:['実地確認後、町の弁当が最大1G安くなる。','Once tested and returned, local hot meals cost up to 1G less.','つかって かえると べんとうが さいだい1Gやすい。'])}</small>
    <small>{t(choice==='route'?['青い氷・光る胞子の上で整備。斥候や案内役が道具袋を節約します。','Build on blue ice or glowing spores. Scouts or guides save a field kit.','あおい こおり・ひかる ほうしで せいび。せっこう・あんないやくは どうぐを せつやく。']:['風除け・泉で整備。工匠や鍛冶の仲間が資材を節約します。','Build at a windbreak or spring. Gearwrights or smith allies save material.','かぜよけ・いずみで せいび。こうしょう・かじの なかまは しざいを せつやく。'])}</small>
    {current!==choice&&<small data-region-work-location={choice}>{t(['対応する場所まで歩いてください。','Walk to a matching tile.','あう ばしょまで あるこう。'])}</small>}
    {(['expert',choice==='route'?'kit':'materials'] as RegionWorkMethod[]).map(method=>{
     const cost=regionWorkCost(kind,choice,method)!;
     return <button key={method} type="button" data-region-work-build={choice+'-'+method} disabled={!regionWorkCanBuild(s,choice,method)} onClick={()=>send({type:'region-improve',cell:trip.cell,choice,method,revision:s.revision})}>
      {t(methodCopy[method])} · {Object.entries(cost).map(([good,n])=>t(GOODS[good as keyof typeof GOODS].name)+' ×'+n).join(' / ')} · 2h
     </button>;
    })}
   </section>)}
  </>}
  </div>
 </ScreenDialog>;
}
export function RegionExpeditionView({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const trip=s.regionExpedition!;
 const [overview,setOverview]=useState(false);
 const [routeTarget,setRouteTarget]=useState<number>(trip.kind==='canopy'?170:241);
 const [wide,setWide]=useState(false);
 const [workOpen,setWorkOpen]=useState(false);
 const work=localRegionWork(s,trip.kind),workActive=activeRegionWork(s);
 const [returnGuide,setReturnGuide]=useState(false);
 const followTarget=supportsRegionWork(trip.kind)&&work?.report&&!work.followup?regionFollowupTarget(trip.kind,work):undefined;
 const guide=regionFollowupGuide(s,returnGuide);

 const desert=trip.kind==='desert',cave=trip.kind==='cave',wet=trip.kind==='wetland',volcano=trip.kind==='volcano',sky=trip.kind==='skyreach',ice=trip.kind==='glacier',fungal=trip.kind==='sporegrove',reef=trip.kind==='reef',aqueduct=trip.kind==='aqueduct',canopy=trip.kind==='canopy',guided=aqueduct||canopy,large=sky||ice||fungal||reef||guided,size=regionSide(trip.kind),def=REGION_DEFS[trip.kind],here=regionCell(trip.kind,trip.cell);
 const step=(cell:number)=>send({type:'region-step',from:trip.cell,cell});
 const allowed=(cell:number)=>regionCanStep(s,cell);
 const low=regionLowTide(s.time),hot=regionVentHot(s.time);
 const phase=wet?(low?t(['干潮：浅瀬を渡れる','Low tide · ford open','かんちょう：わたれる']):t(['満潮：浅瀬は通れない','High tide · ford closed','まんちょう：わたれない'])):volcano?(hot?t(['噴気中：進入でHP−3','Vents active · entry: −3 HP','ふんきちゅう：HP−3']):t(['噴気停止中：安全','Vents dormant · safe','ふんきは おやすみ'])):'';
 const neighbor=(d:number)=>trip.cell+[-size,1,size,-1][d];
 const allCells=Array.from({length:size*size},(_,i)=>i).sort((a,b)=>a%size+Math.floor(a/size)-(b%size+Math.floor(b/size)));
 const secureTargets=sky?[trip.cell-size,trip.cell-1,trip.cell+1,trip.cell+size].filter(c=>regionAdjacency(trip.kind,trip.cell,c)&&regionCell(trip.kind,c)==='b'&&!trip.secured?.includes(c)):[];
 const visitedSites=s.regionDiscoveries?.skyreach?.length??0;
 const aqueductSites=s.regionDiscoveries?.aqueduct?.length??0;
 const aqueductGates=aqueduct?[trip.cell-size,trip.cell-1,trip.cell+1,trip.cell+size].filter(c=>regionAdjacency(trip.kind,trip.cell,c)&&regionCell(trip.kind,c)==='k'&&!trip.secured?.includes(c)):[];
 const bridgeOpen=canopy&&canopyBridgeOpen(s,s.time),season=canopy?SEASONS.indexOf(seasonAt(s.time)):0;
 const canopyPlan=canopy?canopyHarvestPlan(s,trip.cell,s.time):null;
 const route=useMemo(()=>aqueduct?aqueductRoute(trip.cell,routeTarget,trip.secured??[]):canopy?canopyRoute(trip.cell,routeTarget,bridgeOpen):null,[aqueduct,canopy,bridgeOpen,trip.cell,trip.secured,routeTarget]);
 const routeSet=new Set(route??[]),routeHours=route?.reduce((total,cell)=>total+(canopy?canopyStepHours(cell):aqueductStepHours(cell)),0)??0;
 const forecast=canopy&&canopyHarvestPlan(s,routeTarget,s.time)?canopyNextHarvest(s,routeTarget):null;
 const forecastPlan=forecast!==null?canopyHarvestPlan(s,routeTarget,forecast):null;
 const point=(i:number)=>{const [x,y]=project(i,size);return [x,y-(aqueduct?(Math.floor(i/size)<6?14:Math.floor(i/size)===6?10:Math.floor(i/size)<12?7:Math.floor(i/size)===12?3:0):canopy?(Math.floor(i/size)<7?13:Math.floor(i/size)===7?6:0):0)]};
 const [baseX,hy]=point(trip.cell),hx=baseX+(here==='g'?9:0);
 const fullWidth=size*68+44,fullHeight=guided?size*34+68:sky?446:large?378:310,topMargin=guided?42:fungal?28:reef?22:0;
 const cameraW=guided&&wide?740:520,cameraH=guided&&wide?420:310;
 const vx=Math.max(0,Math.min(fullWidth-cameraW,baseX-cameraW/2)),vy=Math.max(-topMargin,Math.min(fullHeight-cameraH,hy-cameraH/2+10));
 const cells=guided&&!overview?allCells.filter(i=>{const [x,y]=point(i);return x>=vx-52&&x<=vx+cameraW+52&&y>=vy-24&&y<=vy+cameraH+60}):allCells;
 const viewBox=large?(overview?`0 ${-topMargin} ${fullWidth} ${fullHeight+topMargin}`:`${vx} ${vy} ${cameraW} ${cameraH}`):'0 0 520 310';
 return <section className="sa-region-view" data-region={trip.kind} data-region-size={size} data-region-rendered={guided?cells.length:undefined} data-canopy-season={canopy?season:undefined} data-canopy-crossings={canopy?(bridgeOpen?'open':'closed'):undefined} data-overview={large?overview:undefined}>
 <header><strong>{t(def.name)}</strong><span aria-live={wet||volcano||large?'polite':undefined} data-region-phase={wet?(low?'low':'high'):volcano?(hot?'active':'dormant'):ice?(trip.warmth===0?'freezing':'warm'):fungal?(trip.filter?'filtered':'spores'):reef?(low?'low':'high'):undefined}>{desert?t(['熱砂：疲労と渇き','Hot sand: fatigue and thirst','あつい すな：つかれと のどの かわき']):cave?t(['明かり','Lamplight','あかり'])+' '+trip.light+'/18':ice?t(['体温','Warmth','たいおん'])+' '+trip.warmth+'/'+MAX_GLACIER_WARMTH+(trip.warmth===0?' · '+t(['集中−1/歩','Focus −1 / step','しゅうちゅう−1/ほ']):''):fungal?t(['防護','Filter','ぼうご'])+' '+trip.filter+'/'+MAX_SPORE_FILTER+' · '+t(['集中','Focus','しゅうちゅう'])+' '+s.focus:reef?t(['息','Air','いき'])+' '+trip.air+'/'+MAX_REEF_AIR+' · '+t(low?['干潮','Low tide','かんちょう']:['満潮','High tide','まんちょう'])+' '+(3-s.time%3)+'h':canopy?t(seasonAt(s.time).name)+' · '+t(weatherAt(s.location,s.time))+' · '+t(bridgeOpen?['橋開通','Crossings open','はしが とおれる']:['橋閉鎖','Crossings closed','はしが とじた']):aqueduct?t(['碑の調査','Stele surveys','せきひ ちょうさ'])+' '+aqueductSites+'/3 · '+t(['水門','Sluices','すいもん'])+' '+(trip.secured?.length??0)+'/2':sky?t(['観測','Surveys','かんそく'])+' '+visitedSites+'/3':phase+' ('+(wet?3-s.time%3:2-s.time%2)+'h)'}</span></header>
 <div className="sa-region-board"><svg viewBox={viewBox} role="group" aria-label={t(def.name)}>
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
 <linearGradient id="canopy-grass"><stop stopColor={['#a3af70','#78a98d','#d2aa71','#c6d6d2'][season]}/><stop offset="1" stopColor={['#67855c','#3e746c','#9b7751','#879f9f'][season]}/></linearGradient>
 <linearGradient id="canopy-cliff"><stop stopColor="#6f806b"/><stop offset="1" stopColor="#374e4d"/></linearGradient>
 <linearGradient id="canopy-ravine"><stop stopColor="#4a918c"/><stop offset="1" stopColor="#244e5c"/></linearGradient>
 <linearGradient id="aqueduct-stone"><stop stopColor="#c0ac86"/><stop offset="1" stopColor="#827968"/></linearGradient>
 <linearGradient id="aqueduct-channel"><stop stopColor="#499a9d"/><stop offset="1" stopColor="#235b72"/></linearGradient>
 <linearGradient id="aqueduct-wall"><stop stopColor="#968b77"/><stop offset="1" stopColor="#534f51"/></linearGradient>
 <linearGradient id="reef-deep"><stop stopColor="#236889"/><stop offset="1" stopColor="#18405f"/></linearGradient>
 <linearGradient id="reef-shallow"><stop stopColor={low?"#c6c994":"#69d9d4"}/><stop offset="1" stopColor={low?"#8ab8a0":"#368da9"}/></linearGradient>
 <linearGradient id="reef-cliff"><stop stopColor="#529391"/><stop offset="1" stopColor="#17465e"/></linearGradient>
 <radialGradient id="reef-glimmer"><stop stopColor="#86e8df" stopOpacity=".65"/><stop offset="1" stopColor="#86e8df" stopOpacity="0"/></radialGradient>
 <radialGradient id="spore-halo"><stop stopColor="#a2ff9b" stopOpacity=".75"/><stop offset="1" stopColor="#46d2ad" stopOpacity="0"/></radialGradient>
 <linearGradient id="spore-moss"><stop stopColor="#315d54"/><stop offset="1" stopColor="#163a41"/></linearGradient>
 <linearGradient id="spore-cliff"><stop stopColor="#375357"/><stop offset="1" stopColor="#142938"/></linearGradient>
 <linearGradient id="glacier-snow"><stop stopColor="#e4f5ff"/><stop offset="1" stopColor="#88bac9"/></linearGradient>
 <linearGradient id="glacier-ice"><stop stopColor="#67e5f2"/><stop offset="1" stopColor="#367ca8"/></linearGradient>
 <linearGradient id="glacier-cliff"><stop stopColor="#6796b0"/><stop offset="1" stopColor="#24445d"/></linearGradient>
 <linearGradient id="sky-ground"><stop stopColor="#7eaa86"/><stop offset="1" stopColor="#4b6e64"/></linearGradient>
 <linearGradient id="sky-high"><stop stopColor="#d4e4e8"/><stop offset="1" stopColor="#879aa8"/></linearGradient>
 <linearGradient id="sky-cliff"><stop stopColor="#657d87"/><stop offset="1" stopColor="#2c506d"/></linearGradient>
 <radialGradient id="sky-cloud"><stop stopColor="#eafaff" stopOpacity=".67"/><stop offset="1" stopColor="#cceaff" stopOpacity="0"/></radialGradient>
 <radialGradient id="region-shadow"><stop stopColor="#000" stopOpacity=".62"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
 </defs>
 {!large?<ellipse cx="260" cy="249" rx="236" ry="30" fill="url(#region-shadow)" pointerEvents="none"/>:sky?<g pointerEvents="none"><ellipse cx={142} cy={200} rx={170} ry={45} fill="url(#sky-cloud)"/><ellipse cx={596} cy={325} rx={175} ry={42} fill="url(#sky-cloud)"/></g>:<ellipse cx={fullWidth/2} cy={fullHeight-27} rx={fullWidth*.43} ry={20} fill="url(#region-shadow)" pointerEvents="none"/>}

 {cells.map(i=>{
  const tile=regionCell(trip.kind,i),[x,y]=point(i),visible=regionVisible(trip,i),movable=allowed(i);
  const reefBlocked=reef&&tile!=='#'&&regionAdjacency(trip.kind,trip.cell,i)&&!movable;
  const high=sky&&Math.floor(i/size)<=3,secured=sky&&trip.secured?.includes(i);
  if(sky&&(tile==='#'||tile==='b'&&!secured))return <g key={i} data-region-cell={i} data-tile={tile} data-visible="true" data-movable="false" data-region-bridge={tile==='b'?'unsecured':undefined} pointerEvents="none">
   <ellipse cx={x} cy={y+11} rx="32" ry="13" fill="url(#sky-cloud)" opacity={tile==='#'?.54:.85}/>
   {tile==='b'&&<><path d={`M${x-25} ${y+2}l13-7m24 1 13 7`} stroke="#9c754a" strokeWidth="5" strokeLinecap="round"/><path d={`M${x-27} ${y-4}l-2 10m58-8 1 10`} stroke="#e5c597" strokeWidth="2.7"/></>}
  </g>;
  const top=canopy?(tile==='~'?'url(#canopy-ravine)':tile==='#'?'#59705b':tile==='z'?(bridgeOpen?'#b4a16e':'#687b7a'):'url(#canopy-grass)'):aqueduct?(tile==='~'?'url(#aqueduct-channel)':tile==='#'?'#6e6d62':tile==='k'&&!trip.secured?.includes(i)?'#597c82':'url(#aqueduct-stone)'):reef?(tile==='j'?'url(#reef-shallow)':tile==='r'||tile==='e'?'#b1bf8e':tile==='#'?'#355c65':'url(#reef-deep)'):fungal?(tile==='f'?'#497954':tile==='#'?'#324755':'url(#spore-moss)'):ice?(tile==='i'?'url(#glacier-ice)':tile==='#'?'#40677c':'url(#glacier-snow)'):sky?(high?'url(#sky-high)':'url(#sky-ground)'):wet?(tile==='#'||tile==='w'&&!low?'url(#region-marshwater)':tile==='m'?'url(#region-mud)':'#698357'):volcano?'url(#region-volcano)':tile==='#'?(desert?'#b98b53':'#3b3b53'):tile==='h'?'#d99744':tile==='o'||tile==='p'?'#37899b':desert?'url(#region-sand)':'url(#region-rock)';
  const ridge=tile==='#'&&!wet?(canopy?7:aqueduct?7:reef?0:fungal?9:ice?7:desert?13:volcano?18:23):0,yy=y-ridge;
  return <g key={i} data-region-cell={i} data-tile={tile} data-visible={visible} data-movable={movable} data-region-bridge={sky&&tile==='b'?'secured':undefined} role={movable?'button':undefined} tabIndex={movable?0:undefined} data-region-air-cost={reef&&tile!=='#'?reefAirCost(tile,low):undefined} aria-label={movable?t(reef&&tile==='j'?low?['干潮の浅瀬 · 息回復','Low shallows · refill air','かんちょう・いき かいふく']:['満潮の浅瀬 · 息−1','High shallows · air −1','まんちょう・いき−1']:reef&&tile==='r'?['呼吸の足場','Breathing platform','いきつぎの あしば']:workActive?.choice==='route'&&workActive.cell===i&&supportsRegionWork(trip.kind)?REGION_WORK_COPY[trip.kind].route.title:fungal&&tile==='f'&&(trip.filter??0)>0?['胞子を防護','Spores · protected','ほうし・ぼうごあり']:tile==='v'?(hot?['噴気孔：HP−3','Hot vent: −3 HP','ふんきこう：HP−3']:['噴気孔：安全','Dormant vent: safe','ふんきこう：あんぜん']):TILE_LABEL[tile]):undefined} onClick={()=>movable&&step(i)} onKeyDown={e=>{if(movable&&(e.key==='Enter'||e.key===' ')){e.preventDefault();step(i);}}} className={movable?'sa-region-step':''}>
   <path d={`M${x-34} ${yy}l34 17 34-17v${sky?15:9+ridge}l-34 17-34-17Z`} fill={canopy?'url(#canopy-cliff)':aqueduct?'url(#aqueduct-wall)':reef?'url(#reef-cliff)':fungal?'url(#spore-cliff)':ice?'url(#glacier-cliff)':sky?'url(#sky-cliff)':wet?'#314c3f':volcano?'#392b36':desert?'url(#region-sandwall)':'url(#region-stonewall)'}/>
   {visible&&<path d={`M${x-34} ${yy}l34 17 34-17v${sky?15:9+ridge}l-34 17-34-17Z`} fill="url(#region-strata)"/>}
   <path d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill={visible?top:'#1a2031'} stroke={movable?'#fff3b5':canopy?'#668071':aqueduct?'#716d60':reef?'#589b9a':fungal?'#427879':ice?'#739db1':sky?'#78978e':wet?'#344b3f':volcano?'#6c4e49':desert?'#95723e':'#3a425b'} strokeWidth={movable?2:1}/>
   {visible&&<>
   {!canopy&&!aqueduct&&!reef&&!ice&&!fungal&&(!wet||tile!=='#'&&(tile!=='w'||low))&&<FloorTexture x={x} y={yy} kind={trip.kind} heat={tile==='h'} wall={tile==='#'} high={high}/>}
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
   {canopy&&<g pointerEvents="none">
    {tile==='~'&&<><path d={`M${x-26} ${yy-1}q13-5 25-1t25 1m-31 6q11-5 23-2`} stroke="#9ee0db" strokeWidth="1.25" fill="none" opacity=".65"/><path d={`M${x-32} ${yy}l32 16 32-16`} stroke="#165266" fill="none" opacity=".65"/></>}
    {tile==='#'&&<><path d={`M${x-25} ${yy}q12-11 25-7t25 7l-25 13Z`} fill="#4e695a" stroke="#779180"/>{(i+Math.floor(i/15)*2)%4===0&&<RelicProp x={x} y={yy+3} size={62+(i%2)*8} kind={season===0?(i%5?'canopyplum':'juniper'):season===1?(i%5?'canopywillow':'juniper'):season===2?(i%5?'canopymaple':'juniper'):'spruce'} frame={i%4}/>}</>}
    {tile==='z'&&<g data-canopy-bridge={bridgeOpen?'open':'closed'}><path d={`M${x-29} ${yy-2}l29-13 29 13-29 13Z`} fill="#9f8a62" stroke="#695f49" strokeWidth="1.5"/><path d={`M${x-22} ${yy-4}l27 13m-17-18 27 13m-17-18 27 13`} stroke="#6a5b43" strokeWidth="1.4"/>{!bridgeOpen&&<path d={`M${x-9} ${yy-7}l18 14m0-14-18 14`} stroke="#ffe6b7" strokeWidth="2.7" strokeLinecap="round"/>}</g>}
    {tile==='l'&&<><path d={`M${x-25} ${yy-1}l25-12 25 12-25 12Z`} fill="#c7b994" stroke="#7b6e5a"/>{[-9,-4,1,6].map(k=><path key={k} d={`M${x-16+k} ${yy-8+k*.5}l32 16`} stroke="#726859" strokeWidth="1.5"/>)}</>}
    {tile==='r'&&<><ellipse cx={x} cy={yy+2} rx="23" ry="11" fill="#779a83" stroke="#d5dbc1" strokeWidth="1.6"/><ellipse cx={x} cy={yy} rx="17" ry="7" fill="url(#region-spring)"/><path d={`M${x-12} ${yy}q10-5 20 0`} stroke="#baece3" strokeWidth="1" fill="none"/></>}
    {tile==='H'&&<g data-canopy-habitat="herbs">{season===3?<path d={`M${x-17} ${yy+5}l4-12m-1 7 6-5m12 9 4-14m-2 8-6-5`} stroke="#b6a78c" strokeWidth="2" fill="none"/>:<RelicProp x={x-8} y={yy+2} size={60} kind="canopyherbbank" frame={i%4}/>}</g>}
    {tile==='J'&&<g data-canopy-habitat="thicket">{season===3?<path d={`M${x-12} ${yy+6}l7-18 4 18m-4-12-8-4m8 6 10-8m0 16 5-12`} stroke="#9b8b70" strokeWidth="2" fill="none"/>:<RelicProp x={x-8} y={yy+2} size={60} kind={season===2?'canopyautumnthicket':season===1?'canopymushroom':'canopyflower'} frame={i%4}/>}</g>}
    {tile==='K'&&<g data-canopy-habitat="fish"><ellipse cx={x} cy={yy+1} rx="25" ry="12" fill={season===3?'#b8d2ce':'url(#region-spring)'} stroke="#d2e2d1" strokeWidth="1.5"/><path d={`M${x-17} ${yy}q12-6 26 0`} stroke="#b9e4de" strokeWidth="1.2" fill="none"/><path d={`M${x-7} ${yy+2}l-7-5v9l7-4q8-7 15 0-7 7-15 0Z`} fill="#d7e6b3" stroke="#4f7f78"/></g>}
    {tile==='.'&&i%7===0&&<path d={`M${x-13} ${yy-3}l6-3 7 2m5 8 8-3`} stroke={season===3?'#f0f9ef':'#6d845e'} strokeWidth="1.3" fill="none"/>}
   </g>}
   {aqueduct&&<g pointerEvents="none">
    {tile==='~'&&<><path d={`M${x-26} ${yy-1}q13-5 25-1t25 1m-31 6q11-5 23-2`} stroke="#9ee0db" strokeWidth="1.25" fill="none" opacity=".65"/><path d={`M${x-32} ${yy}l32 16 32-16`} stroke="#165266" fill="none" opacity=".65"/></>}
    {tile==='#'&&<><path d={`M${x-22} ${yy+1}l22-11 22 11v8l-22 11-22-11Z`} fill="#615d55" stroke="#b4a78b" strokeWidth="1"/><path d={`M${x-22} ${yy+1}l22 11 22-11m-22 11v8`} fill="none" stroke="#9c9281" strokeWidth=".8"/></>}
    {!['#','~'].includes(tile)&&<path d={`M${x-33} ${yy}l33 16 33-16M${x-16} ${yy-8}l33 16m-16 8 33-16M${x} ${yy-16}v32`} stroke="#706f60" strokeWidth=".75" opacity=".62" fill="none"/>}
    {tile==='l'&&<><path d={`M${x-25} ${yy-1}l25-12 25 12-25 12Z`} fill="#c7b994" stroke="#7b6e5a"/>{[-9,-4,1,6].map(k=><path key={k} d={`M${x-16+k} ${yy-8+k*.5}l32 16`} stroke="#726859" strokeWidth="1.5"/>)}</>}
    {tile==='k'&&<g data-aqueduct-sluice={trip.secured?.includes(i)?'open':'closed'}>{!trip.secured?.includes(i)?<RelicProp x={x} y={yy+3} size={75} kind="sluice" frame={0}/>:<><path d={`M${x-18} ${yy+4}v-26l18-10 18 10v26M${x-18} ${yy-22}l18 9 18-9`} fill="none" stroke="#c3aa79" strokeWidth="5" strokeLinejoin="round"/><path d={`M${x-16} ${yy+3}l16-8 16 8`} fill="none" stroke="#86efc8" strokeWidth="2.2"/></>}</g>}
    {tile==='r'&&<><ellipse cx={x} cy={yy+2} rx="23" ry="11" fill="#778d83" stroke="#d3c19e" strokeWidth="1.6"/><ellipse cx={x} cy={yy} rx="17" ry="7" fill="url(#region-spring)"/><path d={`M${x-12} ${yy}q10-5 20 0`} stroke="#baece3" strokeWidth="1" fill="none"/></>}
    {['A','B','C'].includes(tile)&&<><RelicProp x={x-8} y={yy+2} size={tile==='A'?69:60} kind={tile==='A'?'stele':tile==='B'?'compass':'crystal'} frame={0}/><circle cx={x+16} cy={yy-5} r="8" fill={s.regionDiscoveries?.aqueduct?.includes(i)?'#8de6b4':'#f3d688'} stroke="#594d3d" strokeWidth="1.2"/><text x={x+16} y={yy-2} fontSize="8" textAnchor="middle" fill="#40362d" fontWeight="bold">{tile}</text></>}
    {tile==='g'&&<RelicProp x={x-9} y={yy+2} size={58} kind="rock" frame={0}/>}
   </g>}
   {reef&&<g pointerEvents="none">
    {tile==='#'&&<><ellipse cx={x} cy={yy} rx="29" ry="13" fill="#3b6870" stroke="#597e83" strokeWidth="1.1"/>
     {(i+Math.floor(i/9)*2)%3===0?<RelicProp x={x} y={yy+3} size={65} kind="coral" frame={i%4}/>:(i+Math.floor(i/9)*2)%3===1?<RelicProp x={x} y={yy+3} size={57} kind="clam" frame={i%4}/>:<g><path d={`M${x-20} ${yy+3}q5-15 12-10t12-6 13 17Z`} fill="#709b89" stroke="#9da987"/><path d={`M${x-9} ${yy-3}q-9-16-3-19m15 18q9-12 4-19m6 24q12-4 8-12`} stroke="#67b4a3" strokeWidth="2.6" fill="none"/></g>}
    </>}
    {tile==='j'&&<><path d={`M${x-25} ${yy}q12-6 25 0t24 0m-33 6q9-5 21-2`} stroke={low?'#e8d9a5':'#a4e7de'} strokeWidth="1.4" opacity=".7" fill="none"/>{low&&<path d={`M${x-12} ${yy-4}l5 2-4 3Zm19 8 5-2 5 2-5 3Z`} fill="#f8e6bc" stroke="#a2a87c" strokeWidth=".7"/>}</>}
    {(tile==='d'||tile==='g')&&<><ellipse cx={x} cy={yy} rx="26" ry="12" fill="url(#reef-glimmer)" opacity=".42"/><path d={`M${x-23} ${yy-2}q12-5 21-2t23 2m-28 7 12-3`} fill="none" stroke="#81c6cd" strokeWidth="1.1" opacity=".5"/>{(i+Math.floor(i/9)*2)%3===0&&<circle cx={x+11} cy={yy-5} r="2.5" stroke="#b9e8e8" fill="none"/>}</>}
    {tile==='r'&&<><path d={`M${x-26} ${yy}l26-12 26 12-26 12Z`} fill="#e6dda8" stroke="#a2b896" strokeWidth="1.3"/><path d={`M${x} ${yy+4}v-24l10 2-10 8`} fill="#f5b56b" stroke="#f3e3b5" strokeWidth="1.5"/><circle cx={x-11} cy={yy+3} r="4.5" stroke="#2e998f" strokeWidth="2.2" fill="none"/></>}
    {tile==='g'&&<>{[-12,7,18].map((o,j)=><g key={o} transform={`translate(${x+o} ${yy-8+j%2*10})`}><path d="M-8 0l-7-5v10l7-5q8-9 17 0-9 9-17 0Z" fill={j===0?'#f0bd79':j===1?'#b3d7ed':'#f6df9c'} stroke="#395e70" strokeWidth="1"/><circle cx="5" cy="-1" r="1.1" fill="#274251"/></g>)}</>}
   </g>}
   {fungal&&<g pointerEvents="none">
    {tile==='#'&&<><path d={`M${x-28} ${yy+3}l9-13 13 2 8-8 25 15-25 12Z`} fill="#2c5559" stroke="#63877c" strokeWidth=".7"/><path d={`M${x-14} ${yy}q8-10 20-6t17 6M${x-6} ${yy+6}q9-5 14-4`} fill="none" stroke="#77a386" strokeWidth="1.2"/>{i%3===0&&<><ellipse cx={x} cy={yy-2} rx="23" ry="13" fill="url(#spore-halo)"/><RelicProp x={x} y={yy+4} size={65} kind="sporemushroom" frame={i%4}/></>}</>}
    {tile==='f'&&<><ellipse cx={x} cy={yy} rx="32" ry="15" fill="url(#spore-halo)"/><path d={`M${x-20} ${yy+7}l6-10 6 4 9-6 8 5 10-5 4 10`} fill="none" stroke="#c6e68d" strokeWidth="1.3"/>{Array.from({length:9},(_,j)=><circle key={j} cx={x-21+(j*17)%43} cy={yy-7-(j*13)%18} r={j%3===0?2.2:1} fill={j%2?'#d8ff9a':'#a8f6dd'} opacity={.65+(j%3)*.1}/>)}</>}
    {tile==='r'&&<><ellipse cx={x} cy={yy+1} rx="25" ry="12" fill="#40696a" stroke="#a2c6ac" strokeWidth="1.4"/><ellipse cx={x} cy={yy-1} rx="20" ry="8" fill="url(#region-spring)"/><path d={`M${x-14} ${yy}q12-6 22 0m-15 4 12-2`} fill="none" stroke="#d9f8c7" strokeWidth="1.1"/><RelicProp x={x-13} y={yy+1} size={61} kind="springshrine" frame={0}/></>}
    {tile==='g'&&<><ellipse cx={x-10} cy={yy} rx="27" ry="15" fill="url(#spore-halo)"/>{[-17,-7,4,15].map((o,j)=><g key={o}><path d={`M${x+o} ${yy+5}v-${15+j%2*5}`} stroke="#c2da96" strokeWidth="2"/><path d={`M${x+o-8} ${yy-10-j%2*5}q8-11 16 0Z`} fill="#9edc75" stroke="#f0fbb0" strokeWidth=".8"/></g>)}</>}
    {tile==='.'&&<><path d={`M${x-21} ${yy-1}l9-4 11 3m8 8 12-5`} stroke="#6c9984" opacity=".6" strokeWidth="1.1" fill="none"/>{i%4===0&&<circle cx={x+14} cy={yy-2} r="2" fill="#91d7a0"/>}</>}
   </g>}
   {ice&&<g pointerEvents="none">
    {tile==='i'&&<><path d={`M${x-26} ${yy-2}l13 3 8-10 8 10 17 4m-25-4-4 10m4-10 15-3`} fill="none" stroke="#c2faff" strokeWidth="1.5"/><path d={`M${x-17} ${yy-8}l13-5m12 15 13-5`} stroke="#effcff" strokeWidth="2" opacity=".7"/></>}
    {tile==='#'&&<><path d={`M${x-34} ${yy}l17-12 17 2 9-8 25 18-34 17Z`} fill="#749bb1" stroke="#c9e8ee"/><path d={`M${x-17} ${yy-12}l17 2 9-8 11 8-11-3-9 6-13-1-10 4Z`} fill="#d8eff6"/>{i%5===0&&<RelicProp x={x} y={yy+1} size={47} kind={i%2===0?'iceboulder':'spruce'} frame={i%4}/>}</>}
    {tile==='r'&&<><path d={`M${x-25} ${yy+5}v-18l25-13 24 12v19l-24-12Z`} fill="#7894a2" stroke="#cee2e8" strokeWidth="1.5"/><ellipse cx={x+7} cy={yy+4} rx="11" ry="6" fill="#45505b" stroke="#ebe2c8"/><path d={`M${x+7} ${yy+3}q-7 0-4-8l3-6 3 6 3 2q5 8-5 6`} fill="#ff9b53" stroke="#fff0ae"/><RelicProp x={x-13} y={yy+7} size={37} kind="icestool" frame={i%4}/></>}
    {tile==='.'&&<path d={`M${x-22} ${yy}q10-5 18-3m12 9 9-4`} fill="none" stroke="#fff" opacity=".8" strokeWidth="1.1"/>}
   </g>}
   {sky&&<g pointerEvents="none">
    {tile==='b'&&<><path d={`M${x-34} ${yy}l34-17 34 17-34 17Z`} fill="#a48560" stroke="#d4c3a5" strokeWidth="1.3"/><path d={`M${x-25} ${yy-4}l34 17m-24-22 34 17m-24-22 34 17M${x-30} ${yy-1}l34 17m-5-32 34 17`} stroke="#684f3f" strokeWidth="1.7"/><path d={`M${x-34} ${yy-7}l34-17 34 17M${x-34} ${yy+7}l34 17 34-17`} stroke="#e0c9a0" strokeWidth="2" fill="none"/></>}
    {tile==='r'&&<><RelicProp x={x-11} y={yy+3} size={56} kind="campTent" frame={i%4}/><ellipse cx={x+16} cy={yy+4} rx="9" ry="4" fill="#68534a" stroke="#c79e73"/><circle cx={x+16} cy={yy+2} r="3" fill="#ffe299"/></>}
    {tile==='s'&&<><ellipse cx={x-11} cy={yy+3} rx="18" ry="8" fill="url(#region-spring)" stroke="#a4d6dd" strokeWidth="1.2"/><path d={`M${x-23} ${yy+2}q9-4 18 0m-12 4 7 0`} fill="none" stroke="#d8faf2" strokeWidth=".8"/><RelicProp x={x+11} y={yy+4} size={47} kind="spruce" frame={i%4}/></>}
    {tile==='q'&&<RelicProp x={x-10} y={yy+3} size={63} kind="cairn" frame={0}/>}
    {tile==='a'&&<RelicProp x={x-10} y={yy+3} size={72} kind="scope" frame={0}/>}
    {tile==='n'&&<><RelicProp x={x-10} y={yy+3} size={53} kind="compass" frame={2}/><path d={`M${x+5} ${yy-1}v-28l12 2-12 7`} stroke="#e8e1c9" strokeWidth="1.6" fill="#bd8438"/><path d={`M${x+12} ${yy-18}q5-4 10 0m-14 4q7-3 12 1`} stroke="#f1f7dc" fill="none" strokeWidth=".9"/></>}
    {['q','a','n'].includes(tile)&&<circle cx={x+18} cy={yy-4} r="4" fill={s.regionDiscoveries?.skyreach?.includes(i)?'#8fe2b0':'#ffd879'} stroke="#263c44" strokeWidth="1.5"/>}
    {tile==='.'&&[15,25,45,56,67,75,86,95,109].includes(i)&&<RelicProp x={x-18} y={yy-1} size={38} kind={i%2===0?"spruce":"juniper"} frame={i%4}/>}
   </g>}
   {tile==='g'&&!fungal&&!reef&&!aqueduct&&<RelicProp x={x-12} y={yy+2} size={desert?63:wet?75:69} kind={desert?'cactus':wet?'reed':volcano?'basalt':ice?'iceboulder':sky?'crystal':'rock'} frame={0}/>}
   {sky&&tile==='g'&&<path d={`M${x-15} ${yy-10}q10-13 22-6t-8 10q-17 3-9 10m5-20 9-5`} fill="none" stroke="#eaf9ff" strokeWidth="2.8"/>}
   {volcano&&tile==='g'&&<path d={`M${x-12} ${yy-9}l7-14 8 10-4 12Z`} fill="#ffd47a" stroke="#a94f33" strokeWidth="1.4"/>}
   {tile==='e'&&<AtlasCrop id="entrance" src={reliefAtlas} x={x-27} y={yy-39} w={54} h={54} sx={629} sy={588} sw={306} sh={298} aw={1254} ah={1254}/>}
   </>}
   {(followTarget===i||guide.includes(i))&&<g data-region-followup-marker={followTarget===i?'survey':'guide'} pointerEvents="none">
    <path d={`M${x} ${yy-12}l23 12-23 12-23-12Z`} fill="none" stroke="#ffdc78" strokeWidth={followTarget===i?3:2} strokeDasharray={followTarget===i?undefined:"4 3"}/>
   </g>}
   {work?.cell===i&&<g data-region-work-marker={work.choice} data-region-work-active={!!workActive} pointerEvents="none">
     <path d={`M${x} ${yy-15}l29 15-29 15-29-15Z`} fill="none" stroke={workActive?"#8af1ad":"#ffdeb0"} strokeWidth="2.5" strokeDasharray={workActive?undefined:"4 2"}/>
     <path d={`M${x+19} ${yy+2}v-23l11 3-11 8`} fill={work.choice==='route'?"#8af1ad":"#ffd38a"} stroke="#263d38" strokeWidth="1.4"/>
    </g>}
   {guided&&routeSet.has(i)&&<circle data-region-route-dot={i} cx={x} cy={yy+3} r={route?.[0]===i?5:2.4} fill="#8ff3c9" stroke="#245c57" strokeWidth=".8" pointerEvents="none"/>}
   {reefBlocked&&<g data-region-air-blocked pointerEvents="none"><path d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill="#6e5552" opacity=".30" stroke="#f6b98e" strokeWidth="1.8" strokeDasharray="3 2"/><path d={`M${x-5} ${yy-5}l10 10m0-10-10 10`} stroke="#ffd5b1" strokeWidth="2.5" strokeLinecap="round"/></g>}
   {movable&&<path data-region-hit="" d={`M${x} ${yy-17}l34 17-34 17-34-17Z`} fill="transparent" pointerEvents="all"/>}
  </g>;
 })}
 {cave&&trip.light>0&&<ellipse cx={hx} cy={hy-13} rx="88" ry="50" fill="url(#region-lamp)" pointerEvents="none"/>}
 <g pointerEvents="none"><ellipse cx={hx} cy={hy+3} rx="12" ry="5" fill="#000" opacity=".5"/>
 <AtlasCrop id="player" src={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')} x={hx-29} y={hy-53} w={58} h={58} sx={0} sy={0} sw={1} sh={1} aw={2} ah={2} player/>
 {reef&&reefAirCost(here,low)>0&&<><ellipse cx={hx} cy={hy+1} rx="23" ry="9" fill="#2b8da3" opacity=".28"/><path d={`M${hx-20} ${hy-5}q10-3 20 0t20 0`} stroke="#a7e8e4" strokeWidth="1.3" fill="none" opacity=".85"/><circle cx={hx+13} cy={hy-19} r="3" fill="none" stroke="#d3f9ed"/><circle cx={hx+18} cy={hy-27} r="2" fill="none" stroke="#d3f9ed"/></>}
 {cave&&trip.light>0&&<circle cx={hx+12} cy={hy-3} r={4} fill="#ffd674"/>}</g>
 </svg></div>
 <div className="sa-region-instructions"><span>{t(canopy&&here==='r'?['森林の泉','Forest spring','もりの いずみ']:aqueduct&&here==='r'?['水路の泉','Aqueduct spring','すいろの いずみ']:reef&&here==='r'?['呼吸の足場','Breathing platform','いきつぎの あしば']:reef&&here==='g'?['魚の群れ · 採集は息1','Fish shoal · gather costs 1 air','さかなの むれ・さいしゅうは いき1']:ice&&here==='r'?['風除け','Windbreak','かぜよけ']:fungal&&here==='r'?['澄み水の泉','Clearwater spring','すみみずの いずみ']:workActive?.choice==='route'&&workActive.cell===trip.cell&&supportsRegionWork(trip.kind)?REGION_WORK_COPY[trip.kind].route.title:TILE_LABEL[here])}</span><span>{t(canopy?['橋は天候で変化 · 採集は1日1地点','Crossings change · one habitat per day','はしは てんきで かわる・さいしゅうは 1にち1かしょ']:aqueduct?['碑3 · 水門は刻字か補修 · 外縁2h · 泉と弁当','3 steles · read or repair sluices · rim 2h · springs and meals','せきひ3・すいもんは もじか しゅうり・そと2じかん・いずみと おべんとう']:def.guide)}</span></div>
 <div className="sa-region-toolbar">
 {supportsRegionWork(trip.kind)&&<button type="button" data-region-work-open onClick={()=>setWorkOpen(true)}>{t(REGION_WORK_TITLE)}{work?' ✓':''}</button>}
 {workOpen&&supportsRegionWork(trip.kind)&&<RegionWorkDialog s={s} t={t} send={send} close={()=>setWorkOpen(false)} returnGuide={returnGuide} setReturnGuide={setReturnGuide}/>}

 {large&&<div className="sa-region-skybar"><button type="button" data-region-overview aria-pressed={overview} onClick={()=>setOverview(v=>!v)}>{t(overview?['足元へ拡大','Follow player','あしもとを かくだい']:['全体地図','Overview','ぜんたい ちず'])}</button><span>{t(guided?['弁当','Meals','べんとう']:reef?['帰路用の息','Return air','かえりの いき']:fungal?['薬草','Herbs','やくそう']:ice?['薪','Firewood','まき']:['橋材','Timber','はしざい'])} {guided?s.goods.ration:reef?reefReturnAir(trip.cell):fungal?s.goods.herb:s.goods.timber}{sky&&' · '+t(['弁当','Meals','べんとう'])+' '+s.goods.ration}</span>{guided&&!overview&&<button type="button" data-region-zoom aria-pressed={wide} onClick={()=>setWide(v=>!v)}>{t(wide?['近く','Zoom in','ちかく']:['広く','Zoom out','ひろく'])}</button>}</div>}
 {guided&&<div className="sa-aqueduct-route"><label htmlFor="aqueduct-target">{t(['目的地','Waypoint','もくてきち'])}</label><select id="aqueduct-target" data-region-target value={routeTarget} onChange={e=>setRouteTarget(Number(e.target.value))}>{(canopy?CANOPY_TARGETS:AQUEDUCT_TARGETS).map(target=><option key={target.cell} value={target.cell}>{t(target.name)}</option>)}</select><span data-region-distance aria-live="polite">{route===null?t(['道なし','No route','みちなし']):route.length?t(['残り','Remaining','のこり'])+' '+route.length+t(['歩',' steps','ほ'])+' / '+routeHours+'h':t(['到着','Arrived','とうちゃく'])}</span><button data-region-next type="button" disabled={!route?.length||!allowed(route[0])} onClick={()=>route?.length&&step(route[0])}>{t(['次の1歩','Next step','つぎの1ほ'])}</button></div>}
 {canopy&&forecastPlan&&forecast!==null&&<small data-canopy-plan>{t(['見込み','Forecast','みこみ'])} {t(GOODS[forecastPlan.good].name)} ×{forecastPlan.quantity} · {forecast===s.time?t(['今','Now','いま']):t(['日','Day','ひ'])+dayAt(forecast)+' '+String(hourAt(forecast)).padStart(2,'0')+':00'}</small>}
 </div>
 <div className="sa-region-directions"><FieldPad t={t} tag="region-step" can={d=>allowed(neighbor(d))} move={d=>step(neighbor(d))} repeat={false}/></div>
 <div className="sa-region-controls">
 <div className="sa-region-actions">
 {desert?<button type="button" disabled={here!=='o'||trip.rested} onClick={()=>send({type:'region-rest'})}>{t(['泉で水を補給','Drink at spring','いずみで みずを のむ'])}</button>:cave?<button type="button" disabled={trip.light>8||s.goods.lantern<1} onClick={()=>send({type:'region-refill'})}>{t(['灯油を補給','Refill lamp','とうゆを たす'])} ({s.goods.lantern})</button>:large?null:<button data-region-wait type="button" onClick={()=>send({type:'region-wait'})}>{t(['1時間待つ','Wait 1 hr','1じかん まつ'])}</button>}
 {canopy&&<><button data-region-canopy-wait type="button" disabled={!regionCanopyCanWait(s)} onClick={()=>send({type:'region-wait'})}>{t(['泉・入口で1h待機','Wait 1h at spring / entrance','いずみ・いりぐちで 1じかん まつ'])}</button><button data-region-canopy-drink type="button" disabled={!regionCanopyCanDrink(s)} onClick={()=>send({type:'region-rest'})}>{t(['泉で水補給','Drink at spring','いずみで みず'])}</button><button data-region-camp type="button" disabled={!regionCampReady(s)} onClick={()=>send({type:'region-camp'})}>{t(['弁当で休息','Camp meal','べんとうで やすむ'])} ×1</button></>}
 {aqueduct&&<>
 {aqueductGates.map(cell=><React.Fragment key={cell}><button type="button" data-region-gate-study={cell} disabled={!regionAqueductCanOpen(s,cell,'study')} onClick={()=>send({type:'region-secure',cell,method:'study'})}>{t(['刻字：知恵4・集中2','Read · Insight 4, Focus 2','もじ・ちえ4 しゅうちゅう2'])}</button><button type="button" data-region-gate-materials={cell} disabled={!regionAqueductCanOpen(s,cell,'materials')} onClick={()=>send({type:'region-secure',cell,method:'materials'})}>{t(['補修：鉱石2','Repair · ore 2','なおす・こうせき2'])}</button></React.Fragment>)}
 <button data-region-observe type="button" disabled={!regionObserveReady(s)} onClick={()=>send({type:'region-observe'})}>{t(s.regionDiscoveries?.aqueduct?.includes(trip.cell)?['調査済','Surveyed','ちょうさずみ']:['碑を調査','Survey stele','せきひ ちょうさ'])}</button>
 <button data-region-aqueduct-drink type="button" disabled={!regionAqueductCanDrink(s)} onClick={()=>send({type:'region-rest'})}>{t(['泉で水補給','Drink at spring','いずみで みず'])}</button>
 <button data-region-camp type="button" disabled={!regionCampReady(s)} onClick={()=>send({type:'region-camp'})}>{t(['弁当で休息','Camp meal','べんとうで やすむ'])} ×1</button>
 </>}
 {reef&&<button data-region-reef-wait type="button" disabled={!regionReefCanWait(s)} onClick={()=>send({type:'region-wait'})}>{t(['足場で潮待ち','Wait for tide on platform','あしばで しおを まつ'])}</button>}
 {fungal&&<><button data-region-filter type="button" disabled={!regionSporeFilterReady(s)} onClick={()=>send({type:'region-refill'})}>{t(['薬草で防護×3','Herb filter ×3','やくそうで ぼうご×3'])} (1)</button><button data-region-spore-rest type="button" disabled={here!=='r'||trip.rested} onClick={()=>send({type:'region-rest'})}>{t(['泉で休息','Rest at spring','いずみで やすむ'])}</button></>}
 {ice&&<button data-region-warm type="button" disabled={!regionGlacierWarmReady(s)} onClick={()=>send({type:'region-rest'})}>{t(trip.rested?['薪で暖まる（1個）','Warm with timber ×1','まき1こで あたたまる']:['風除けで暖まる','Warm at windbreak','かぜよけで あたたまる'])}</button>}
 {volcano&&<button data-region-cool type="button" disabled={here!=='c'||trip.rested} onClick={()=>send({type:'region-rest'})}>{t(['冷岩で休む','Cool at shelter','いわかげで やすむ'])}</button>}
 {sky&&<>
 {secureTargets.map(cell=><button key={cell} data-region-secure={cell} type="button" disabled={!regionSecureReady(s,cell)} onClick={()=>send({type:'region-secure',cell})}>{t(['仮の板橋','Lay footbridge','かりの はし'])} ({t(['木材','Timber','もくざい'])} ×1)</button>)}
 <button data-region-observe type="button" disabled={!regionObserveReady(s)} onClick={()=>send({type:'region-observe'})}>{t(s.regionDiscoveries?.skyreach?.includes(trip.cell)?['観測済','Surveyed','かんそくずみ']:['観測する','Survey','かんそくする'])}{SKY_SITES[trip.cell as keyof typeof SKY_SITES]&&!s.regionDiscoveries?.skyreach?.includes(trip.cell)?' +'+SKY_SITES[trip.cell as keyof typeof SKY_SITES].xp+' XP':''}</button>
 <button data-region-camp type="button" disabled={!regionCampReady(s)} onClick={()=>send({type:'region-camp'})}>{t(['弁当で野営','Camp meal','べんとうで やえい'])} ×1</button>
 {here==='s'&&<button data-region-spring type="button" disabled={trip.rested} onClick={()=>send({type:'region-rest'})}>{t(['泉で水を補給','Drink at spring','いずみで みずを のむ'])}</button>}
 </>}
 <button data-region-gather type="button"  disabled={!regionHarvestReady(s)} onClick={()=>send({type:'region-gather'})}>{t(['採集','Gather','さいしゅう'])} {canopy?canopyPlan?t(GOODS[canopyPlan.good].name)+' ×'+canopyPlan.quantity+' '+(canopyPlan.reason?t(canopyPlan.reason):s.regionHistory?.canopy===dayAt(s.time)?t(['済','Done','すみ']):''):t(['採集地点','Habitat','さいしゅうち']):t(GOODS[def.good].name)+' ×'+def.quantity}</button>
 </div>
 <button data-region-return type="button" disabled={trip.cell!==regionEntry(trip.kind)} onClick={()=>send({type:'region-return'})}>{t(['町へ帰る','Return to town','まちへ かえる'])}</button>
 </div>
 {cave&&!trip.light&&<p role="status">{t(['灯りが消えた。通った道を戻れる。','Lamp out. Retrace explored tiles to the entrance.','あかりが きえた。きた みちを もどろう。'])}</p>}
 </section>;
}
