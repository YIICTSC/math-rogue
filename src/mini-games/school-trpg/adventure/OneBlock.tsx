import {FacilityArt,facilityFacing,islandSheets} from './FacilityArt';
import {FurniturePreview} from './FurnitureCatalog';
import {FieldPad} from './FieldPad';
import {OneBlockVoiceSettings} from './OneBlockVoiceSettings';
import {useFrontierHeroVoiceRuntime} from './battleHeroVoice';
import {heroVoiceFor} from './frontierHeroVoice';
import {oneBlockDefenseVoiceCue} from './oneBlockDefenseVoice';
import type {BattleCue} from './battleFeedback';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Backpack, BookOpen, Check, Cloud, Compass, Hammer, Leaf, LocateFixed, Handshake, House, Moon, Pickaxe, Sparkles, Users, Wheat, ZoomIn, ZoomOut, Maximize, Volume2 } from 'lucide-react';
import AdventureProblemSheet from '../../shared/AdventureProblemSheet';
import type { AnswerMode, AssignmentAnswerResult, AssignmentPayload, GameMode, LanguageMode } from '../../../types';
import type { FrontierBgmScene } from '../frontierSoundtrack';
import { audioService } from '../../../services/audioService';
import { assetUrl } from '../../../utils/assetPaths';
import { FOES,creatureArt,type Text } from './content';
import { Portrait, art, type Local } from './ui';
import { QuarterGroundTile, QuarterMaterialDefs } from './QuarterMaterials';
import { useIslandCamera } from './useIslandCamera';
import OneBlockTripView,{TravelDesk} from './OneBlockTripView';
import ArchitecturePanel,{IslandEdgeArt} from './OneBlockArchitectureView';
import {edgeAt,islandNear,hasHome,roomForBed,type EdgeDirection,type EdgeKind} from './oneBlockArchitecture';
import OneBlockMarketView,{ResidentRequestCard} from './OneBlockMarketView';
import {useResidentConversation} from './ResidentConversation';
import {islandResidentSubject,islandResidentVoice,islandResidentLines,islandResidentReading,isIslandResidentVoiceAction} from './islandResidentVoice';
import './oneBlockResidentVoice.css';
import {DefenseDesk,DefensePanel} from './OneBlockDefenseView';
import {TRAVEL_ROUTES} from './oneBlockExpedition';
import {DEFENSE_FOES} from './oneBlockDefense';
import {creatureProfile,QuarterResidentSvg} from './quarterActors';
import { CORE, MATERIAL_NAMES, MATERIALS, FIXTURE_NAMES, FIXTURE_COST, TOOL_COST, WORKSHOP_UPGRADES, boardYield, gardenHours,
  PROVISION_RECIPE, provisionCapacity, CERAMIC_TILES, CERAMIC_CAP, CERAMIC_HOURS, CERAMIC_RECIPE, PANTRY_COST, ceramicStartedToday, canBuildCeramics, canBuildOven, BAKERY_LICENSE, bakeryConditions, bakeryStaffedToday, canBuildCanteen, mealGuests, mealPrepaid, mealServedToday, CANTEEN_TILES, ORCHARD_TILES, FRUIT_CAP, FRUIT_BATCH, FRUIT_HOURS, canBuildOrchard, orchardStartedToday, PARCEL_REWARDS, parcelAvailable, NURSERY_COST, NURSERY_SEEDS, NURSERY_HOURS, nurseryWorkers, nurseryStartedToday, SEED_CONTRACT_REWARDS, seedContractBatchAvailable, seedContractSentToday, freightPactCompleted,freightPactWorkers,FREIGHT_PACT_HOURS, INN_TILES, INN_HOURS, INN_REWARDS, canBuildInn, innServedToday, innMealCost, innHosts, innRegions, COOP_TILES, EGG_CAP, EGGS_PER_BATCH, COOP_HOURS, canBuildCoop, coopFedToday, CISTERN_COST, WATER_CAP, WATER_BATCH, WATER_HOURS, waterStartedToday, RESIDUE_CAP, COMPOST_CAP, COMPOST_SEASON, canBuildComposter, FREIGHT_CARGO, freightHours, FREIGHT_EXPANSION, freightCargo, canBuildFreightpost, MAX_ENERGY, hasFixture, coord, xy, near, neighbors, frontierCells, ISLAND_RESIDENTS, RESIDENT_IDS, residentRoutine, residentPortrait, residentJobChoices, islandDay, kitchenSupply, kitchenReserve, pantryBusinessReserve, KITCHEN_PLAN, type KitchenSupplyStatus,
  milestones, oneBlockTransition, saveOneBlock, stockLimit, tileLimit,
  type OneBlock as Island, type IslandAction, type IslandSave, type WorkshopUpgrade, type Stock, type Tile, type ResidentId } from './oneBlockState';
import {islandGuide,type GuideRoute,type GuideTab} from './oneBlockGuide';
import {OneBlockGuide,GuideShortcut} from './IslandJournal';
import './oneBlock.css';

const TITLE:Text=['ワンブロック','One Block','ワンブロック'];

const SAVE_TEXT: Record<IslandSave,Text>={saved:['保存済み','Saved','ほぞんずみ'],changed:['別の画面の記録が更新されました。ここでは一時的に遊べます。','The save changed in another window. This progress is temporary.','べつの がめんで きろくが かわりました。'],unavailable:['保存できません。再試行してください。','Could not save. Please retry.','ほぞんできません。もういちど ためしてね。']};
const displayPoint = (cell: string) => {const [x,y]=xy(cell);return {x:40*(x-y),y:20*(x+y)};};
const fixtureArt = {workbench:{file:'wt-000005',size:88,anchor:.766},chest:{file:'wt-000032',size:78,anchor:.781},garden:{file:'revisions/wt-000014-v2',size:82,anchor:.686},bed:{file:'wt-000046',size:88,anchor:.750},skyshop:{file:'wt-000054',size:88,anchor:.839},dock:{file:'wt-000062',size:88,anchor:.758},lookout:{file:'wt-000001',size:88,anchor:.74},oven:{file:'wt-000028',size:83,anchor:.7974481658692185},composter:{file:'wt-000017',size:83,anchor:.8133971291866029},freightpost:{file:'wt-000002',size:83,anchor:.8452950558213717},canteen:{file:'revisions/wt-000048-v2',size:84,anchor:.7974481658692185},ceramics:{file:'codex/cx-000066',size:91,anchor:.84},coop:{file:'wt-000038',size:83,anchor:.8213716108452951},inn:{file:'wt-000045',size:83,anchor:.7814992025518341},orchard:{file:'wt-000013',size:90,anchor:.8771929824561403}} as const;
const costCopy=(cost: Partial<Stock>,t:Local)=>MATERIALS.filter(k=>cost[k]).map(k=>`${t(MATERIAL_NAMES[k])} ${cost[k]}`).join(' · ');
function BakeryLicense({s,t,act,allowed,openTrade}:{s:Island;t:Local;act:(a:IslandAction)=>boolean;allowed:(a:IslandAction)=>boolean;openTrade:()=>void}){
 const checks=bakeryConditions(s);
 if(s.bakery)return <div data-ob-bakery-license className="ob-workshop-option">
   <b>{t(['共同パン窯・出荷営業中','Cooperative bakery · Open','きょうどうパンがま・えいぎょうちゅう'])}</b>
   <small>{t(['出荷件数','Orders shipped','しゅっかけんすう'])} {s.bakery.shipped} · {t(['出荷した保存食','Provisions sold','しゅっかした ほぞんしょく'])} {s.bakery.used}</small>
   <small data-ob-bakery-staff>{t(['住人の製造','Resident batches','じゅうにんの せいぞう'])} {s.bakery.staffed?.batches??0} · {bakeryStaffedToday(s)?'1/1':'0/1'}</small>
   <small>{t(['初出荷後、住人メニューから定期パン製造を登録できます。','After the first shipment, schedule resident bakery work from the Residents menu.','はつしゅっかの あと、じゅうにんから ていきパンづくりを とうろくできる。'])}</small>
   <button type="button" data-ob-bakery-market onClick={openTrade}>{t(['地上からのパン注文へ','View ground bakery orders','ちじょうの パンちゅうもんへ'])}</button>
 </div>;
 return <div data-ob-bakery-license className="ob-workshop-option">
   <b>{t(['共同パン窯の出荷営業','Cooperative bakery export','きょうどうパンがまの しゅっか'])}</b>
   <small>{t(['窯で焼いた保存食を、桟橋で一日一件だけ出荷。荷造りに板材を使い、地域の資材を受け取る。','Export baked provisions at the pier once per day, using packing boards to receive regional supplies.','やいた ほぞんしょくを 1にち1けん、さんばしから おくる。いたで にづくりして ざいりょうを もらおう。'])}</small>
   <div className="ob-bakery-checks">
    {([[checks.tiles,['足場','Tiles','あしば'],Object.keys(s.tiles).length+'/'+BAKERY_LICENSE.tiles],
       [checks.regions,['交易先','Contacts','こうえきさき'],s.market.known.length+'/'+BAKERY_LICENSE.regions],
       [checks.trades,['交易回数','Trades','こうえきかいすう'],s.market.trades+'/'+BAKERY_LICENSE.trades],
       [checks.baked,['焼いた数','Baked','やいた かず'],(s.provisions?.baked??0)+'/'+BAKERY_LICENSE.baked],
       [checks.resident,['絆3・住まいのある住人','Housed resident, bond 3+','きずな3・すまいのある じゅうにん'],''],
       [checks.oven,['窯と桟橋','Oven & pier','かまと さんばし'],'']] as [boolean,Text,string][]).map(([ok,label,count])=><small key={label[1]} data-ob-bakery-check={ok?'done':'missing'}>{ok?'✓':'○'} {t(label)} {count}</small>)}
   </div>
   <button type="button" data-ob-bakery-open disabled={!allowed({type:'bakery-open'})} onClick={()=>act({type:'bakery-open'})}>{t(['出荷設備を整える','Prepare bakery export','しゅっかせつびを ととのえる'])} · {costCopy(BAKERY_LICENSE.cost,t)} · {BAKERY_LICENSE.hours}h</button>
 </div>;
}
function Fixture({tile,time,x,y}:{tile:Tile;time:number;x:number;y:number}) {
 const kind=tile.fixture!;
 const sheet=islandSheets[kind];
 // Face the star core, independent of player movements and camera zoom.
 if(sheet!==undefined)return <g data-ob-fruit-press-art={kind==='orchard'||undefined}>
   <FacilityArt sheet={sheet} facing={facilityFacing(-x,-y)} size={kind==='dock'?90:82}/>
 </g>;
 const {file,size,anchor}=fixtureArt[kind];
 return <g pointerEvents="none">
  <svg x={-size/2} y={-size*anchor} width={size} height={size} viewBox="0 0 1 1" overflow="hidden">
   <image width={2} height={2} href={assetUrl(`sprites/frontier-quarter/codex/webp/${file.startsWith('codex/')?file:'wataame/'+file}.webp`)}/>
  </svg>
  {kind==='garden'&&tile.readyAt!==undefined&&<g transform="translate(22 -21)"><circle r="10" fill={tile.readyAt<=time?'#ffe5a0':'#a7d3bc'} stroke="#536e50"/><path d="M-4 3v-5m4 6v-9m4 6v-5" stroke="#517542" strokeWidth="1.7" strokeLinecap="round"/></g>}
 </g>;
}
function IslandMap({s,selected,select,t,preview}:{s:Island;selected:string;select:(cell:string)=>void;t:Local;preview?:{direction:EdgeDirection;kind:EdgeKind;valid:boolean}}){
 const prefix='sky'+useId().replace(/[^a-zA-Z0-9]/g,'');
 const defense=s.activeDefense;
 const creature=defense?creatureArt(FOES[DEFENSE_FOES[defense.wave]]):null;
 const creatureOutline=creature?creatureProfile(creature).silhouette:undefined;
 const edges=useMemo(()=>defense?[]:frontierCells(s),[s.tiles,Boolean(defense)]);
 const visible=Object.keys(s.tiles);
 const positions=[...visible,...edges].map(displayPoint);
 const left=Math.min(...positions.map(p=>p.x))-48,right=Math.max(...positions.map(p=>p.x))+48;
 const top=Math.min(...positions.map(p=>p.y))-82,bottom=Math.max(...positions.map(p=>p.y))+64;
 const camera=useIslandCamera({left,right,top,bottom},displayPoint(s.player));
 const {view}=camera;
 const spots=defense?[]:RESIDENT_IDS.flatMap(id=>{const routine=residentRoutine(s,id);return routine?[{id,...routine}]:[];});
 const drawCells=[...visible,...edges].filter(cell=>{const p=displayPoint(cell);return p.x>=view.left-100&&p.x<=view.right+100&&p.y>=view.top-100&&p.y<=view.bottom+120;}).sort((a,b)=>displayPoint(a).y-displayPoint(b).y || displayPoint(a).x-displayPoint(b).x);
 const skyId=prefix+'-sun';
 const playerFrame=[0,1,2,3][s.facing];
 const roomCells=new Set(s.architecture.homes.flatMap(bed=>roomForBed(s,bed)?.cells??[]));
 const proposedRoom=preview&&s.tiles[selected]?.fixture==='bed'?roomForBed(s,selected):null;
 return <div className={'ob-sky '+(defense?'ob-defense-map':'')} aria-label={t(['天空の島','Sky island','てんくうの しま'])}>
  <div className="ob-map-badge"><Cloud size={17}/><b>{defense?t(['防衛戦','Defense','ぼうえいせん']):t(['空の拠点','Sky settlement','そらの きょてん'])}</b><span>{defense?('WAVE '+(defense.wave+1)+'/2'):(visible.length+'/'+tileLimit(s))}</span></div>
  <div className="ob-camera" aria-label={t(['地図カメラ','Map camera','ちずカメラ'])}>
   <button type="button" data-ob-camera="in" aria-label={t(['拡大','Zoom in','かくだい'])} onClick={()=>camera.zoom(1.35)}><ZoomIn size={17}/></button>
   <button type="button" data-ob-camera="out" aria-label={t(['縮小','Zoom out','しゅくしょう'])} onClick={()=>camera.zoom(1/1.35)}><ZoomOut size={17}/></button>
   <button type="button" data-ob-camera="locate" aria-label={t(['現在地','Locate player','げんざいち'])} onClick={camera.locate}><LocateFixed size={17}/></button>
   <button type="button" data-ob-camera="fit" aria-label={t(['全景','Show entire island','ぜんけい'])} onClick={camera.reset} aria-pressed={camera.fit}><Maximize size={17}/></button>
  </div>
  <svg data-ob-map {...camera.bindings} tabIndex={0} aria-label={t(['島の区画','Island tiles','しまの くかく'])}>
   <defs>
    <radialGradient id={skyId}><stop offset="0" stopColor="#fff6c9" stopOpacity=".85"/><stop offset="1" stopColor="#ffedbc" stopOpacity="0"/></radialGradient>
    {creatureOutline&&<clipPath id={prefix+'-creature'}><path d={creatureOutline} transform="translate(-39 -72) scale(.78)"/></clipPath>}
   </defs>
   <QuarterMaterialDefs prefix={prefix}/>
   <circle cx={left+24} cy={top+35} r="65" fill={`url(#${skyId})`} pointerEvents="none"/>
   {drawCells.map(cell=>{
    const p=displayPoint(cell),tile=s.tiles[cell];
    const chosen=selected===cell,possible=islandNear(s,s.player,cell),[cx,cy]=xy(cell);
    const label=cell===CORE?t(['星核','Star core','ほしの かく']):tile?.fixture?t(FIXTURE_NAMES[tile.fixture]):tile?t(['足場','Platform','あしば']):t(['空き区画','Empty tile','あき くかく']);
    const side=(d:EdgeDirection)=>{
      if(!tile)return null;
      const other=neighbors(cell)[d],edge=edgeAt(s,cell,other);
      if(!edge||s.tiles[other]&&displayPoint(other).y>p.y)return null;
      return <IslandEdgeArt key={d} prefix={prefix} side={d} edge={edge}/>;
    };
    return <g key={cell} transform={`translate(${p.x} ${p.y})`} data-ob-cell={cell} data-ob-floor={tile?.surface??'air'}>
      {tile?<QuarterGroundTile prefix={prefix} material={tile.surface==='soil'?'grass':'timber'} variation={(cx+8)*17+cy+8} depthLeft={s.tiles[coord(cx,cy+1)]?0:25} depthRight={s.tiles[coord(cx+1,cy)]?0:25}/>:null}
      {tile&&(roomCells.has(cell)||proposedRoom?.cells.includes(cell))&&<polygon points="-39,0 0,-19 39,0 0,19" fill="#a5d5af66" stroke="#d6f4c9" strokeWidth="1.2" pointerEvents="none"/>}
      {side(2)}{side(3)}
      {!tile&&<polygon points="-40,0 0,-20 40,0 0,20" fill={chosen?'#eadcaa60':'#8ec3b933'} stroke={chosen?'#fff0a7':'#608984'} strokeWidth={chosen?'2.1':'.8'} strokeDasharray={chosen?undefined:'3 3'} pointerEvents="none"/>}
      {tile&&cell===CORE&&<g pointerEvents="none" transform={s.player===CORE?'translate(-17 3)':undefined}>
       <ellipse cy="1" rx="28" ry="12" fill="#fff0bd" opacity=".34"/>
       <svg x="-28" y="-43" width="56" height="48" viewBox="326 291 283 279" preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href={assetUrl('sprites/frontier-quarter/ruins.webp')} width={1254} height={1254}/></svg>
       <path d="M-29 0l5-5 5 5-5 5zM24 -17l3-5 3 5-3 5z" fill="#fff0c8"/>
      </g>}
      {tile?.fixture&&<Fixture tile={tile} time={s.time} x={cx} y={cy}/>}
      {!defense&&((tile?.fixture==='workbench'&&s.workshop?.mill)||(tile?.fixture==='garden'&&s.workshop?.irrigation))&&<g data-ob-production={tile.fixture} pointerEvents="none" transform="translate(13 -37)"><rect x="-17" y="-9" width="34" height="14" rx="4" fill="#305c4b" stroke="#d4ecb0"/><text textAnchor="middle" y="1" fontSize="8.8" fill="#ecf7cc">{tile.fixture==='workbench'?'×3':'2h'}</text></g>}
      {!defense&&tile?.fixture==='freightpost'&&<g data-ob-freightpost pointerEvents="none" transform="translate(14 -39)"><rect x="-20" y="-9" width="40" height="15" rx="4" fill="#29546d" stroke="#f6dfaa"/><text textAnchor="middle" y="1" fontSize="9" fill="#fff1c8">{s.freight?.pending?(s.freight.pending.readyAt<=s.time?'✓':Math.max(0,s.freight.pending.readyAt-s.time)+'h'):s.freight?.expanded?'×2':t(['貨物','Cargo','かもつ'])}</text></g>}
      {!defense&&tile?.fixture==='ceramics'&&<g data-ob-ceramics pointerEvents="none" transform="translate(14 -39)"><rect x="-20" y="-9" width="40" height="15" rx="4" fill="#725a43" stroke="#efcf98"/><text textAnchor="middle" y="1" fontSize="9" fill="#fff1cb">{s.ceramics?.readyAt!==undefined?(s.ceramics.readyAt<=s.time?'✓':Math.max(0,s.ceramics.readyAt-s.time)+'h'):(s.ceramics?.stored??0)+'/'+CERAMIC_CAP}</text></g>}
      {!defense&&tile?.fixture==='ceramics'&&s.cistern&&<g data-ob-cistern-art pointerEvents="none">
       <defs><clipPath id={prefix+'-cistern-'+cell.replace(/[^a-zA-Z0-9]/g,'_')} clipPathUnits="userSpaceOnUse"><rect x={-38} y={-32} width={38} height={38}/></clipPath></defs>
       <g clipPath={'url(#'+prefix+'-cistern-'+cell.replace(/[^a-zA-Z0-9]/g,'_')+')'}><image href={assetUrl('sprites/frontier-quarter/codex/webp/codex/cx-000057.webp')} x={-38} y={-32} width={76} height={76} preserveAspectRatio="none"/></g>
      </g>}
      {!defense&&tile?.fixture==='ceramics'&&s.cistern&&<g data-ob-water-cistern pointerEvents="none" transform="translate(-22 -47)"><rect x="-15" y="-8" width="30" height="14" rx="4" fill="#245e7d" stroke="#9adff3"/><text textAnchor="middle" y="1" fill="#e9faff" fontSize="9">{s.cistern.readyAt!==undefined?(s.cistern.readyAt<=s.time?'✓':Math.max(0,s.cistern.readyAt-s.time)+'h'):s.cistern.stored+'/'+WATER_CAP}</text></g>}
      {!defense&&tile?.fixture==='garden'&&tile.watered&&<g data-ob-watered-tile={cell} pointerEvents="none" transform="translate(23 -20)"><circle r="9" fill="#2475a3" stroke="#b9f1ff"/><path d="M0 -7Q-10 4 0 6Q10 4 0 -7Z" fill="#b3ecff"/><text y="-10" fill="#fff" textAnchor="middle" fontSize="9">+1</text></g>}
      {!defense&&tile?.fixture==='inn'&&s.inn?.pending&&<g data-ob-inn-visitor={s.inn.pending.region} pointerEvents="none" transform="translate(-18 9)">
       <ellipse cy="1" rx="12" ry="5" fill="#203d3a" opacity=".42"/>
       <QuarterResidentSvg role={s.inn.pending.region==='grove'?'grower':s.inn.pending.region==='coast'?'broker':'smith'} direction={(s.facing+2)%4} carrier={60}/>
      </g>}
      {!defense&&tile?.fixture==='orchard'&&<g data-ob-orchard pointerEvents="none" transform="translate(14 -40)"><rect x="-22" y="-9" width="44" height="15" rx="4" fill="#79543b" stroke="#f4d29c"/><text textAnchor="middle" y="1" fontSize="9" fill="#ffedba">{s.orchard?.readyAt!==undefined?(s.orchard.readyAt<=s.time?'✓':Math.max(0,s.orchard.readyAt-s.time)+'h'):(s.orchard?.stored??0)+'/'+FRUIT_CAP}</text></g>}
      {!defense&&tile?.fixture==='inn'&&<g data-ob-inn pointerEvents="none" transform="translate(14 -40)"><rect x="-21" y="-9" width="42" height="15" rx="4" fill="#4d5c95" stroke="#d9deff"/><text textAnchor="middle" y="1" fontSize="9" fill="#f3f4ff">{s.inn?.pending?(s.inn.pending.readyAt<=s.time?'✓':Math.max(0,s.inn.pending.readyAt-s.time)+'h'):innServedToday(s)?'1/1':'0/1'}</text></g>}
      {!defense&&tile?.fixture==='coop'&&<g data-ob-coop pointerEvents="none" transform="translate(13 -40)"><rect x="-20" y="-9" width="40" height="15" rx="4" fill="#805c35" stroke="#f6d9aa"/><text textAnchor="middle" y="1" fontSize="9" fill="#fff1cb">{s.coop?.readyAt!==undefined?(s.coop.readyAt<=s.time?'✓':Math.max(0,s.coop.readyAt-s.time)+'h'):(s.coop?.stored??0)+'/'+EGG_CAP}</text></g>}
      {!defense&&tile?.fixture==='canteen'&&<g data-ob-canteen pointerEvents="none" transform="translate(14 -39)"><rect x="-20" y="-9" width="40" height="15" rx="4" fill="#90603b" stroke="#f2dda9"/><text textAnchor="middle" y="1" fontSize="9" fill="#fff1cb">{mealServedToday(s)?'✓':t(['夕食','Supper','ゆうごはん'])}</text></g>}
      {!defense&&tile?.fixture==='composter'&&<g data-ob-composter pointerEvents="none" transform="translate(14 -39)"><rect x="-20" y="-9" width="40" height="15" rx="4" fill="#536e32" stroke="#d4ecb0"/><text textAnchor="middle" y="1" fontSize="9" fill="#ecf7cc">{s.compost?.readyAt!==undefined?(s.compost.readyAt<=s.time?'✓':Math.max(0,s.compost.readyAt-s.time)+'h'):(s.compost?.residue??0)+'/'+RESIDUE_CAP}</text></g>}
      {!defense&&tile?.fixture==='garden'&&tile.fertilized&&<g data-ob-fertilized={cell} pointerEvents="none" transform="translate(-21 -25)"><circle r="10" fill="#345c26" stroke="#e2eab1"/><path d="M-6 1Q-4 -8 5 -6Q6 2 -2 4L-5 7" fill="#a7d08a" stroke="#e2eab1" strokeWidth="1"/><text fill="#fff7c7" y="-11" textAnchor="middle" fontSize="9">+2</text></g>}
      {!defense&&tile?.fixture==='oven'&&<g data-ob-oven pointerEvents="none" transform="translate(14 -39)"><rect x="-18" y="-9" width="36" height="15" rx="4" fill="#8f4a2e" stroke="#f1d69a"/><text textAnchor="middle" y="1" fontSize="9" fill="#fff1cb">{s.provisions?.stored??0}/{provisionCapacity(s)}</text></g>}
      {tile?.fixture==='bed'&&hasHome(s,cell)&&<g pointerEvents="none" transform="translate(11 -32)"><rect x="-19" y="-9" width="38" height="14" rx="4" fill="#305c4b" stroke="#d4ecb0"/><text textAnchor="middle" y="1" fontSize="8.8" fill="#ecf7cc">{t(['住まい','Home','すまい'])}</text></g>}
      {tile?.fixture==='dock'&&s.market.known.length>0&&!defense&&<g pointerEvents="none" transform="translate(-17 -39)"><rect x="-18" y="-9" width="36" height="15" rx="4" fill="#24564d" stroke="#f1d69a"/><text textAnchor="middle" y="1" fontSize="9" fill="#fff1cb">{t(['交易','Trade','こうえき'])}</text></g>}
      {tile&&<polygon points="-40,0 0,-20 40,0 0,20" fill="none" stroke={chosen?'#ffe091':'transparent'} strokeWidth="1.8" pointerEvents="none"/>}
      {spots.filter(r=>r.position===cell).map((r,i)=><g key={r.id} data-ob-resident={r.id} pointerEvents="none" transform={`translate(${s.player===cell?-21:(i*24-5)} 0)`}>
       {r.present?<><ellipse cy="2" rx="15" ry="6" fill="#203d3a" opacity=".42"/>
        <svg x="-32" y="-58" width="64" height="64" viewBox="0 0 256 256" overflow="hidden">
         <image href={assetUrl(`sprites/frontier-quarter/${residentPortrait(s,r.id)}.webp`)} width={512} height={512}/>
        </svg>
        <rect x="-20" y="-68" width="40" height="13" fill="#173d46" stroke="#a9d1c6" rx="5"/>
        <text textAnchor="middle" y="-59" fontSize="9" fill="#eef8da">{t(ISLAND_RESIDENTS[r.id].name)}</text>
       </>:<g transform="translate(15 -26)"><circle r="10" fill="#20374d" stroke="#b5d3ee"/><text textAnchor="middle" y="3" fill="#ffe4a6" fontSize="11">Z</text></g>}
      </g>)}
      {tile&&cell===CORE&&defense&&<g pointerEvents="none"><ellipse rx="36" ry="16" fill={defense.ward?'#8cdeed55':'#ffb17433'} stroke={defense.ward?'#7deafd':'#ffcf8c'} strokeWidth="3"/>{defense.feedback==='core'&&<g key={s.revision} className="ob-defense-flash"><path d="M-18 -23l36 22m-31 4 27 -29" stroke="#ff8759" strokeWidth="7" strokeLinecap="round"/><text textAnchor="middle" y="-39" fill="#fff0be" stroke="#893735" strokeWidth="2" paintOrder="stroke fill" fontSize="18">−1</text></g>}</g>}
      {defense?.enemy===cell&&<g data-ob-defense-enemy={cell} pointerEvents="none">
        <ellipse rx="26" ry="11" fill="#80304c" opacity=".75"/><image href={art(creatureArt(FOES[DEFENSE_FOES[defense.wave]]))} x="-39" y="-72" width="78" height="78" preserveAspectRatio="xMidYMax meet" clipPath={creatureOutline?'url(#'+prefix+'-creature)':undefined}/>
        <rect x="-24" y="-72" width="48" height="8" rx="4" fill="#472d37" stroke="#fbbe8e"/><rect x="-23" y="-71" width={46*defense.hp/(defense.wave?3:2)} height="6" rx="3" fill="#f6a18e"/>
        {defense.lastAction==='defense-strike'&&defense.feedback!=='wave'&&<g key={s.revision} className="ob-defense-flash"><path d="M-29 -15Q12 -46 34 -46L-7 -10Z" fill="#ffedaf" stroke="#ffe7ad" strokeWidth="2"/></g>}
      </g>}
      {s.player===cell&&<g pointerEvents="none" data-ob-player={cell}>
       <ellipse cy="2" rx="16" ry="7" fill="#203d3a" opacity=".55"/>
       <svg x={s.player===CORE?-25:-34} y="-61" width="68" height="68" viewBox={`${playerFrame%2*256} ${Math.floor(playerFrame/2)*256} 256 256`} overflow="hidden">
        <image href={assetUrl(`sprites/frontier-quarter/${s.character.portrait}.webp`)} width={512} height={512}/>
       </svg>
      </g>}
      {side(0)}{side(1)}
      {preview&&chosen&&tile&&<IslandEdgeArt prefix={prefix} side={preview.direction} edge={edgeAt(s,cell,neighbors(cell)[preview.direction])??{kind:preview.kind}} preview valid={preview.valid}/>}
      <polygon data-ob-select={cell} aria-label={`${label} ${cell}`} aria-pressed={chosen} role="button" tabIndex={0} points="-40,0 0,-20 40,0 0,20" fill="transparent" stroke="transparent" className={possible?'ob-reachable':'ob-far'} onClick={()=>{if(camera.canSelect())select(cell);}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(cell);}}} />
    </g>;
   })}
  </svg>
  {defense&&<div className="ob-core-badge"><b>{t(['星核','Core','ほしの かく'])} {defense.coreHp}/4</b><progress value={defense.coreHp} max={4}/></div>}
  <div className="ob-map-legend"><span>{defense?t(['敵は星核へ進む','Creatures advance to the core','てきは ほしの かくへ']):t(['実線・足場','Solid · platform','じっせん・あしば'])}</span>{!defense&&<span>{t(['点線・拡張候補','Dotted · expansion','てんせん・ひろげる'])}</span>}</div>
 </div>;
}
const KITCHEN_STATUS_COPY:Record<KitchenSupplyStatus,Text>={
 unavailable:['食堂とパン窯に通える住人が必要','Requires a route to both kitchen and oven','しょくどうと ぱんがまへ いける じゅうにんが ひつよう'],
 stocked:['必要な保存食は確保済み','Reserve met · no work or fee','ほぞんしょくは たりている'],
 worked:['今日の仕事枠は使用済み','Today’s job slot used','きょうの しごとは おわった'],
 bake:['次の仕事：保存食を製造','Next job: bake provisions','つぎの しごと：ほぞんしょくを つくる'],
 harvest:['次の仕事：穀物を収穫','Next job: harvest grain','つぎの しごと：こくもつを とる'],
 plant:['次の仕事：菜園に種まき','Next job: plant a garden','つぎの しごと：たねまき'],
 'oven-busy':['今日の住人製造枠は使用済み','Today’s resident baking slot used','きょうの ぱんづくりは おわった'],
 'missing-grain':['穀物・お礼が不足','Waiting for grain or the fee','こくもつや おれいが たりない'],
 'missing-wood':['燃料の木材が不足','Waiting for wood fuel','もくざいが たりない'],
 capacity:['保存食の保管に空きがない','Pantry capacity reached','ほぞんしょくの たなに あきがない'],
};
function ResidentCard({s,id,t,act,allowed}:{s:Island;id:ResidentId;t:Local;act:(a:IslandAction)=>boolean;allowed:(a:IslandAction)=>boolean}){
 const r=s.residents[id]!,routine=residentRoutine(s,id)!;
 const info=ISLAND_RESIDENTS[id],joined=r.joinedAt!==undefined,day=islandDay(s),nearby=islandNear(s,s.player,routine.position);
 const jobs=residentJobChoices(s,id),supply=s.canteen?kitchenSupply(s,id):undefined;
 const npcConversation=useResidentConversation('one-block/'+s.id+'/'+id+'/'+s.player,t);
 const residentAct=(action:IslandAction)=>{
  if(!isIslandResidentVoiceAction(action)||action.id!==id)return act(action);
  return npcConversation.startCustom(islandResidentSubject(id),'island-'+action.type,islandResidentVoice(s,id),islandResidentLines(s,action),()=>act(action),islandResidentReading,true);
 };
 const travel:IslandAction={type:'walk',cell:routine.position};
 const approach:IslandAction={type:'approach',cell:routine.position};
 return <section className="ob-resident-card" data-ob-resident-card={id}>
  <header><Portrait id={residentPortrait(s,id)}/><div><h3>{t(info.name)} · {t(info.role)}</h3><small>{joined?t(['住人','Resident','じゅうにん']):t(['来訪中','Visitor','きている'])} · {t(routine.activity)}</small><small>{t(['寝床','Bed','ねどこ'])} {r.bed}{hasHome(s,r.bed)?' · '+t(['住まい完成','Home ready','すまい かんせい']):''}</small></div></header>
  <div className="ob-bond"><b>{t(['絆','Bond','きずな'])} {r.trust}/5</b><progress value={r.trust} max="5"/></div>
  {npcConversation.panel}
  {!nearby&&<button type="button" data-ob-resident-approach={id} disabled={!allowed(travel)&&!allowed(approach)} onClick={()=>act(allowed(travel)?travel:approach)}>{t(['会いに行く','Go to resident','あいにいく'])}</button>}
  {!joined?<button type="button" className="sa-primary" data-ob-invite={id} disabled={!allowed({type:'invite',id})} onClick={()=>residentAct({type:'invite',id})}>{t(['移住に招待','Invite to settle','すむように しょうたい'])}</button>:<>
   <div className="ob-segment"><button type="button" data-ob-talk={id} disabled={!allowed({type:'talk',id})} onClick={()=>residentAct({type:'talk',id})}>{t(['会話','Talk','はなす'])}{r.talkDay===day?' ✓':''}</button>
     <button type="button" data-ob-gift={id} disabled={!allowed({type:'gift',id})} onClick={()=>residentAct({type:'gift',id})}>{t(['穀物を贈る','Gift grain','こくもつを おくる'])} ×1{r.giftDay===day?' ✓':''}</button></div>
   <div className="ob-job"><b>{t(['今日の仕事','Today’s work','きょうの しごと'])} · {r.workDay===day?'1/1':'0/1'}</b>
    <small>{t(['絆3以上 · 勤務8～12時 / 13～17時 · 手数料は穀物1つ','Bond 3+ · Work 8–12 and 13–17 · Fee of 1 grain','きずな3いじょう・8〜12じ / 13〜17じ・こくもつ1つ'])}</small>
    {mealPrepaid(s,id)&&<small data-ob-meal-voucher={id}>{t(['今日のお礼は昨晩の夕食で支払済み。材料は別途必要です。','Today’s job fee was prepaid at supper. Job materials still required.','きょうの おれいは ゆうごはんで はらった。ざいりょうは ひつよう。'])}</small>}
    {mealServedToday(s)&&s.canteen!.last!.guests.includes(id)&&<small data-ob-meal-tomorrow={id}>{t(['明日の仕事のお礼を支払済み。','Tomorrow’s job fee prepaid.','あすの しごとの おれいは はらった。'])}</small>}
    {jobs.length===0?<small>{t(['菜園に種まき・収穫できる区画がありません。','No empty or mature garden available.','たねまきや しゅうかくが できる さいえんが ない。'])}</small>:jobs.map(job=><React.Fragment key={job.job}><button type="button" data-ob-job={id+'-'+job.job} key={job.job} disabled={!allowed({type:'commission',id,job:job.job,cell:job.cell})} onClick={()=>residentAct({type:'commission',id,job:job.job,cell:job.cell})}>{t(job.label)}</button>{hasFixture(s,'oven')&&!mealPrepaid(s,id)&&<button type="button" data-ob-provision-job={id+'-'+job.job} disabled={!allowed({type:'commission',id,job:job.job,cell:job.cell,provision:true})} onClick={()=>residentAct({type:'commission',id,job:job.job,cell:job.cell,provision:true})}>{t(job.label)} · {t(['保存食×1','1 provision','ほぞんしょく×1'])}</button>}</React.Fragment>)}
    {hasFixture(s,'oven')&&<small>{t(['保存食でも仕事を依頼できます。','Provisions also count as payment for a job.','ほぞんしょくでも しごとを たのめる。'])}</small>}
    {hasFixture(s,'oven')&&<div className="ob-job"><b>{t(['定期仕事','Recurring work','ていきの しごと'])}</b>
      <small>{t(['完成した住まいと絆3が必要。島で時間を進めた勤務中に1日1回だけ、収穫を優先し、資材と指定のお礼を消費します。遠征中・防衛中・ログアウト中は働きません。','Requires a completed home and bond 3. Once daily after an island action during a shift, harvest first; supplies and selected payment are consumed. Paused during trips, defense and logout.','すまいと きずな3が ひつよう。きんむちゅう 1にち1かい、しゅうかくを ゆうせんし、ざいりょうと おれいを つかう。'])}</small>
      <div className="ob-segment">{(['grain','provision','off'] as const).map(payment=><button type="button" key={payment} data-ob-plan={id+'-'+payment} aria-pressed={payment==='off'?!r.workPlan:r.workPlan===payment} disabled={!allowed({type:'work-plan',id,payment})} onClick={()=>residentAct({type:'work-plan',id,payment})}>{t(payment==='grain'?['穀物1','1 grain','こくもつ1']:payment==='provision'?['保存食1','1 provision','ほぞんしょく1']:['停止','Stop','ていし'])}</button>)}</div>
      {!!s.bakery?.shipped&&<div className="ob-bakery-plan" data-ob-bakery-plan={id}>
        <b>{t(['定期パン製造','Scheduled bakery shift','ていきパンづくり'])} · {bakeryStaffedToday(s)?'1/1':'0/1'}</b>
        <small>{t(['窯に通える住人が、島で1日1回、穀物2と木材1＋お礼を消費して保存食3つを焼きます。他の仕事と同じ一日枠を使います。','A resident with a route to the oven bakes 3 provisions once per island day, spending 2 grain and 1 wood plus payment. Uses their ordinary daily job slot.','かまへ いける じゅうにんが 1にち1かい、こくもつ2・もくざい1と おれいで ほぞんしょく3つを やく。ほかの しごとと おなじ わく。'])}</small>
        <div className="ob-segment">{(['bakery-grain','bakery-provision'] as const).map(payment=><button type="button" key={payment} data-ob-plan={id+'-'+payment} aria-pressed={r.workPlan===payment} disabled={!allowed({type:'work-plan',id,payment})} onClick={()=>residentAct({type:'work-plan',id,payment})}>{t(payment==='bakery-grain'?['穀物で製造','Bake · grain fee','こくもつで やく']:['保存食で製造','Bake · provision fee','ほぞんしょくで やく'])}</button>)}</div>
      </div>}
      {supply&&<div className="ob-bakery-plan" data-ob-kitchen-plan={id}>
        <b>{t(['食堂の備蓄優先','Kitchen reserve duty','しょくどうの びちくゆうせん'])} · {supply.stored}/{supply.target}</b>
        <small>{t(['夕食分（住人＋自分）と、宿がある場合は2食分を目標に。不足時だけ製造し、穀物不足時はコハルが通える菜園を手伝います。勤務枠と材料・穀物1つのお礼（先払い可）は既存の仕事と共通です。','Target: supper for residents and yourself, plus 2 portions if the inn is built. Bake only when short; Koharu can tend a reachable garden if grain is short. Shares the normal daily job slot, ingredients and grain fee (prepaid accepted).','ゆうごはんの ぶんと、やどが あれば 2しょくぶん。たりない ときだけ つくる。こはるは さいえんも てつだう。1にち1しごと・ざいりょう・おれいは おなじ。'])}</small>
        <small data-ob-kitchen-status={supply.status}>{t(KITCHEN_STATUS_COPY[supply.status])}</small>
        <button type="button" data-ob-plan={id+'-'+KITCHEN_PLAN} aria-pressed={r.workPlan===KITCHEN_PLAN} disabled={!allowed({type:'work-plan',id,payment:KITCHEN_PLAN})} onClick={()=>residentAct({type:'work-plan',id,payment:KITCHEN_PLAN})}>{t(['備蓄優先を依頼','Assign reserve duty','びちくを たのむ'])}{r.workPlan===KITCHEN_PLAN?' ✓':''}</button>
      </div>}
      {r.automaticDay!==undefined&&<small data-ob-auto-day={id}>{t(['自動仕事の最終日','Last scheduled job','じどうしごとの さいごの ひ'])} {r.automaticDay}{r.automaticDay===day?' ✓':''}</small>}
    </div>}
    <small>{t(['依頼完了数','Jobs completed','しごとの かんりょうすう'])} {r.workCount}</small>
   {s.market.known.length>0&&<ResidentRequestCard s={s} id={id} t={t} act={residentAct} allowed={allowed}/>}
   </div>
  </>}
 </section>;
}
type IslandProps={initial:Island;initialResult:IslandSave;t:Local;back:()=>void;
 language:LanguageMode;mode:GameMode;modePool?:string[];answerMode?:AnswerMode;assignment?:AssignmentPayload|null;
 onAnswerResult?:(result:AssignmentAnswerResult)=>void;onMusicScene:(scene:FrontierBgmScene)=>void};
export default function OneBlock({initial,initialResult,t,back,language,mode,modePool,answerMode,assignment,onAnswerResult,onMusicScene}:IslandProps){
 const [s,setIsland]=useState(initial);
 // New islands are first persisted by the entry before opening this screen.
 const revision=useRef<number|null>(initialResult==='saved'?initial.revision:null);
 const current=useRef(initial);
 const [result,setResult]=useState<IslandSave>(initialResult);
 const [selected,select]=useState(initial.player);
 const [tab,setTab]=useState<GuideTab>('actions');
 const [guideJump,setGuideJump]=useState<GuideRoute|null>(null);
 const appRef=useRef<HTMLElement>(null);
 const [edgeDirection,setEdgeDirection]=useState<EdgeDirection>(0);
 const [edgeKind,setEdgeKind]=useState<EdgeKind>('fence');
 const [leave,setLeave]=useState(false);
 const [voiceOpen,setVoiceOpen]=useState(false);
 const [lesson,setLesson]=useState(false);
 const [defenseVoiceCue,setDefenseVoiceCue]=useState<BattleCue|null>(null);
 const unlockDefenseVoice=useFrontierHeroVoiceRuntime(s.id,heroVoiceFor(s.character),Boolean(s.activeDefense&&!leave&&!voiceOpen),!leave&&!voiceOpen&&!lesson,defenseVoiceCue);
 useEffect(()=>{if(!defenseVoiceCue)return;const timer=window.setTimeout(()=>setDefenseVoiceCue(currentCue=>currentCue?.revision===defenseVoiceCue.revision?null:currentCue),defenseVoiceCue.duration);return()=>window.clearTimeout(timer)},[defenseVoiceCue?.revision]);
 useEffect(()=>onMusicScene(s.activeDefense?'battle':s.activeTrip?'delve':lesson?'study':'town'),[Boolean(s.activeDefense),Boolean(s.activeTrip),lesson,onMusicScene]);
 const study=(open:boolean)=>{setLesson(open);onMusicScene(open?'study':'town');};
 const [floor,setFloor]=useState<Tile['surface']>('soil');
 useEffect(()=>{
  if(!guideJump)return;
  let inner=0;
  const outer=requestAnimationFrame(()=>{
   if(guideJump.choose)appRef.current?.querySelector<HTMLButtonElement>(guideJump.choose)?.click();
   inner=requestAnimationFrame(()=>{
    const target=appRef.current?.querySelector<HTMLElement>(guideJump.selector)??appRef.current?.querySelector<HTMLElement>('.ob-control-body');
    target?.scrollIntoView({block:'center',inline:'nearest'});target?.focus({preventScroll:true});
   });
  });
  return ()=>{cancelAnimationFrame(outer);cancelAnimationFrame(inner);};
 },[guideJump]);
 function persist(next:Island) {const value=saveOneBlock(next,revision.current); if(value==='saved')revision.current=next.revision;setResult(value);return value;}
 function send(action:IslandAction){const prior=current.current,next=oneBlockTransition(prior,action);if(next===prior)return false;
  current.current=next;setIsland(next);persist(next);
  setDefenseVoiceCue(oneBlockDefenseVoiceCue(prior,next,action));
  if(action.type==='move'||action.type==='walk'||action.type==='expedition-return'||action.type==='defense-move'||prior.activeDefense&&!next.activeDefense)select(next.player);
  if(action.type.startsWith('defense-')){if(action.type==='defense-strike')audioService.playAttackEffectSound('slash');else if(next.activeDefense?.feedback==='blocked'||action.type==='defense-ward')audioService.playStatusEffectSound('block');else if(next.activeDefense?.feedback==='core')audioService.playAttackEffectSound('impact');else audioService.playSound(prior.activeDefense&&!next.activeDefense?(next.lastDefense?.won?'correct':'wrong'):'select');return true;}
  audioService.playSound(action.type==='market-trade'||action.type==='market-request'||action.type==='bakery-sell'||action.type==='community-meal'||action.type==='ceramics-collect'||action.type==='ceramics-sell'||action.type==='ceramics-pantry'||action.type==='harvest'||action.type==='expedition-collect'||action.type==='expedition-return'?'correct':'select');return true;
 }
 const act=(a:IslandAction)=>send(a);
 const allowed=(a:IslandAction)=>oneBlockTransition(s,a)!==s;
 const chosen=s.tiles[selected];
 const progress=milestones(s);
 const goals=useMemo(()=>s.activeTrip||s.activeDefense?[]:islandGuide(s),[s]);
 function goGuide(route:GuideRoute){
  // Move only along existing legal paths; a guide never purchases, gathers or
  // commits a construction/flight on the user's behalf.
  if(route.cell!==undefined){
   if(route.walk)send({type:route.exact?'walk':'approach',cell:route.cell});
   select(route.cell);
  }
  if(route.floor)setFloor(route.floor);
  if(route.edgeDirection!==undefined)setEdgeDirection(route.edgeDirection);
  if(route.edgeKind)setEdgeKind(route.edgeKind);
  setTab(route.tab);setGuideJump({...route});
 }
 const selectedEdge=edgeAt(s,selected,neighbors(selected)[edgeDirection]);
 const preview=tab==='build'&&s.tiles[selected]?{direction:edgeDirection,kind:edgeKind,valid:!!selectedEdge||allowed({type:'build-edge',cell:selected,direction:edgeDirection,kind:edgeKind})}:undefined;
 const currentBed=RESIDENT_IDS.find(id=>s.residents[id]?.bed===selected);
 return <main ref={appRef} className="ob-app" data-one-block data-ob-count={Object.keys(s.tiles).length} onPointerDownCapture={unlockDefenseVoice} onKeyDownCapture={unlockDefenseVoice}>
  <header className="ob-top">
   <button type="button" onClick={()=>result==='saved'?back():setLeave(true)} data-gamepad-back><ArrowLeft size={17}/>{t(['タイトルへ','Title','タイトルへ'])}</button>
   <button className="ob-avatar ob-voice-entry" type="button" onClick={()=>setVoiceOpen(true)} aria-label={t(['主人公の声設定','Hero voice settings','しゅじんこうの こえせってい'])} title={t(['主人公の声設定','Hero voice settings','しゅじんこうの こえせってい'])}><Portrait id={s.character.portrait}/><span><strong>{s.character.name}</strong><small>{t(TITLE)}</small></span><Volume2 size={15} aria-hidden="true"/></button>
   <div className="ob-status"><span>{t(['日','Day','にち'])} {Math.floor(s.time/24)+1} · {String(s.time%24).padStart(2,'0')}:00</span><span><Sparkles size={15}/>{t(['体力','Energy','たいりょく'])} {s.energy}/{MAX_ENERGY}<progress value={s.energy} max={MAX_ENERGY}/></span></div>
  </header>
  {result!=='saved'&&<p role="alert" className="ob-alert">{t(SAVE_TEXT[result])} <button onClick={()=>persist(current.current)}>{t(['保存を再試行','Retry saving','ほぞんを もういちど'])}</button></p>}
  {s.activeDefense?<div className="ob-workspace ob-defense" data-ob-defense={s.activeDefense.serial}><section className="ob-scene"><IslandMap s={s} selected={selected} select={select} t={t}/><div className="ob-notice" aria-live="polite"><Sparkles size={17}/>{t(s.log)}</div><div className="ob-move"><div><b>{t(['1マス移動','Move one tile','1マス いどう'])}</b><small>{t(['敵も1ターン行動','Enemy acts each turn','てきも 1ターン こうどう'])}</small></div><FieldPad t={t} tag="ob-defense-move" repeat={false} index={d=>(d+3)%4} can={d=>allowed({type:'defense-move',cell:neighbors(s.player)[(d+3)%4]})} move={d=>act({type:'defense-move',cell:neighbors(s.player)[(d+3)%4]})}/></div></section><DefensePanel s={s} t={t} act={act} allowed={allowed} saveText={t(SAVE_TEXT[result])}/></div>:s.activeTrip?<OneBlockTripView s={s} t={t} act={act} allowed={allowed} saveText={t(SAVE_TEXT[result])}/>:<div className={'ob-workspace '+(tab==='market'||tab==='build'?'ob-market-layout':'')}>
   <section className="ob-scene"><IslandMap s={s} selected={selected} select={select} t={t} preview={preview}/>
    <div className="ob-notice" aria-live="polite"><Sparkles size={17}/>{t(s.log)}</div>
    <div className="ob-move"><div><b>{t(['移動','Move','いどう'])}</b><small>{t(['空中には移動できません','Cannot walk into the sky','そらには あるけない'])}</small></div><FieldPad t={t} tag="ob-move" repeat={false} index={d=>(d+3)%4} can={d=>allowed({type:'move',cell:neighbors(s.player)[(d+3)%4]})} move={d=>act({type:'move',cell:neighbors(s.player)[(d+3)%4]})}/></div>
   </section>
   <aside className="ob-controls">
    <nav className={(s.market.known.length?'ob-market-nav ':'')+(hasFixture(s,'workbench')?'ob-build-nav':'')}>{(['actions','stock','residents',...(hasFixture(s,'workbench')?['build' as const]:[]),...(s.market.known.length?['market' as const]:[]),'goals'] as const).map(id=><button type="button" key={id} data-ob-tab={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{id==='actions'?<Hammer size={17}/>:id==='stock'?<Backpack size={17}/>:id==='residents'?<Users size={17}/>:id==='market'?<Handshake size={17}/>:id==='build'?<House size={17}/>:<Compass size={17}/>} {t(id==='actions'?['作業','Actions','さぎょう']:id==='stock'?['持ち物','Stock','もちもの']:id==='residents'?['住人','People','じゅうにん']:id==='market'?['交易','Trade','こうえき']:id==='build'?['建築','Build','けんちく']:['目標','Goals','もくひょう'])}{id==='goals'&&<small>{progress.filter(Boolean).length}/{progress.length}</small>}</button>)}</nav>
    {tab==='actions'&&<div className="ob-control-body"><GuideShortcut goals={goals} t={t} go={goGuide} open={()=>setTab('goals')}/>
     <section className="ob-task"><h2><Pickaxe size={18}/>{t(['星核を調べる','Gather from star core','ほしの かくを しらべる'])}</h2><small>{t(['星核のそばで採取すると一時間を使い、資材を得ます。','Gather beside the core; each harvest takes one hour and yields materials.','ほしの かくで 1じかん かけて ざいりょうを とる。'])}</small>
      <button className="sa-primary" data-ob-action="gather" type="button" disabled={!allowed({type:'gather'})} onClick={()=>act({type:'gather'})}><Pickaxe size={17}/>{t(['資材を採取','Gather materials','ざいりょうを とる'])} · 1h</button>
      {hasFixture(s,'workbench')&&<button data-ob-action="gather-many" type="button" disabled={!allowed({type:'gather-many'})} onClick={()=>act({type:'gather-many'})}><Pickaxe size={17}/>{t(['まとめて採取','Gather repeatedly','まとめて とる'])} · ×{Math.min(3,s.energy)} / {Math.min(3,s.energy)}h</button>}

     </section>
     <section className="ob-task"><h2><Hammer size={18}/>{t(['足場と施設','Platforms & facilities','あしばと しせつ'])}</h2><div className="ob-target">{t(['選択区画','Selected tile','えらんだ くかく'])} · {selected} · {selected===CORE?t(['星核','Star core','ほしの かく']):chosen?.fixture?t(FIXTURE_NAMES[chosen.fixture]):chosen?t(['足場','Platform','あしば']):t(['空き','Empty','あき'])}</div>
      {!islandNear(s,s.player,selected)&&<button type="button" data-ob-action="approach" disabled={!allowed({type:'approach',cell:selected})} onClick={()=>act({type:'approach',cell:selected})}>{t(['隣まで移動','Walk nearby','となりまで いどう'])}</button>}
      {!chosen?<><div className="ob-segment">{(['soil','plank'] as const).map(kind=><button type="button" key={kind} data-ob-floor-kind={kind} aria-pressed={floor===kind} onClick={()=>setFloor(kind)}>{t(MATERIAL_NAMES[kind])} {s.stock[kind]}</button>)}</div>
       <button type="button" data-ob-action="expand" disabled={!allowed({type:'floor',cell:selected,surface:floor})} onClick={()=>act({type:'floor',cell:selected,surface:floor})}>{t(['足場を設置','Place platform','あしばを おく'])} · {t(MATERIAL_NAMES[floor])} 1</button><small>{t(['隣の空き区画を選んで広げよう。','Select an adjoining empty tile to expand.','となりの あきくかくを えらぼう。'])}</small></>:chosen.fixture==='garden'?<>
       {chosen.watered&&<small data-ob-watered>{t(['雲水を与えた菜園：次の収穫 ＋穀物1','Watered garden: +1 grain on next harvest','くもみずの さいえん：つぎは こくもつ+1'])}</small>}
       {s.cistern&&chosen.readyAt!==undefined&&!chosen.watered&&<button data-ob-action="water-garden" type="button" disabled={!allowed({type:'water-garden',cell:selected})} onClick={()=>act({type:'water-garden',cell:selected})}>{t(['雲水を与える','Water growing crop','くもみずを あげる'])} · {s.cistern.stored}/{WATER_CAP}</button>}
       {chosen.fertilized&&<small data-ob-fertilized-status>{t(['堆肥を施した菜園：次の収穫 ＋穀物2','Fertilized garden: +2 grain on next harvest','たいひを まいた さいえん：つぎは こくもつ+2'])}</small>}
       {hasFixture(s,'composter')&&chosen.readyAt===undefined&&!chosen.fertilized&&<button data-ob-action="fertilize" type="button" disabled={!allowed({type:'fertilize',cell:selected})} onClick={()=>act({type:'fertilize',cell:selected})}>{t(['堆肥を施す','Apply compost','たいひを まく'])} · {s.compost?.stored??0}</button>}
       {chosen.readyAt===undefined?<button data-ob-action="plant" type="button" disabled={!allowed({type:'plant',cell:selected})} onClick={()=>act({type:'plant',cell:selected})}><Leaf size={17}/>{t(['種まき','Plant seed','たねまき'])} · {s.stock.seed} · {gardenHours(s)}h</button>:<button data-ob-action="harvest" type="button" disabled={!allowed({type:'harvest',cell:selected})} onClick={()=>act({type:'harvest',cell:selected})}><Wheat size={17}/>{t(['収穫','Harvest','しゅうかく'])} {Math.max(0,chosen.readyAt-s.time)?`· ${Math.max(0,chosen.readyAt-s.time)}h`:''}</button>}
      </>:!chosen.fixture?<>
       <button type="button" data-ob-action="walk" disabled={!allowed({type:'walk',cell:selected})} onClick={()=>act({type:'walk',cell:selected})}>{t(['ここへ移動','Walk here','ここへ いどう'])}</button>
       {selected!==CORE&&(['workbench','chest','garden','bed','skyshop','dock','lookout','oven','composter','freightpost','canteen','ceramics','coop','inn','orchard'] as const).filter(f=>(f!=='lookout'||s.successfulTrips>0)&&(f!=='oven'||s.market.known.includes('coast'))&&(f!=='composter'||s.market.known.includes('grove'))&&(f!=='freightpost'||hasFixture(s,'oven'))&&(f!=='canteen'||!!s.bakery)&&(f!=='ceramics'||!!s.canteen)&&(f!=='coop'||!!s.cistern)&&(f!=='inn'||!!s.coop)&&(f!=='orchard'||!!s.inn)&&(!hasFixture(s,f)||f==='garden'||f==='bed')).map(f=><button type="button" key={f} data-ob-action={f} disabled={!allowed({type:'fixture',cell:selected,fixture:f})} onClick={()=>act({type:'fixture',cell:selected,fixture:f})}>{t(FIXTURE_NAMES[f])} · {costCopy(FIXTURE_COST[f],t)}</button>)}
       {selected!==CORE&&(s.crops===0||Object.keys(s.tiles).length<8)?<small>{t(['寝床は8マス・初収穫で解禁。','Resident beds unlock at eight tiles and the first harvest.','ねどこは8マスと はつしゅうかくから。'])}</small>:null}
       {selected!==CORE&&!hasFixture(s,'skyshop')&&s.crops>0&&<small>{t(['航路工房は12マス・住人の仕事1件、発着桟橋は14マスで解禁。','Navigation workshop: 12 tiles and one resident job. Pier: 14 tiles.','こうろこうぼうは12マスと しごと1けん。さんばしは14マス。'])}</small>}
       {!hasFixture(s,'workbench')&&<small>{t(['作業台は足場4マス以上で解禁。通路を塞がない場所に設置しよう。','Workbench unlocks at four tiles. Keep the path to the core open.','あしば4マスから さぎょうだい。みちを ふさがない ように。'])}</small>}
       {selected!==CORE&&hasFixture(s,'oven')&&!hasFixture(s,'freightpost')&&!canBuildFreightpost(s)&&<small>{t(['貨物便：20マス、住人の住まいと絆3、交易1回、防衛勝利1回が必要です。','Freight: 20 tiles, housed resident with bond 3, trade and defense victory.','かもつびん：20マス、すまいと きずな3、こうえきと ぼうえいの しょうり。'])}</small>}
       {selected!==CORE&&s.inn&&!hasFixture(s,'orchard')&&!canBuildOrchard(s)&&<small>{t(['果樹園：足場30マス、宿で2地域をもてなすと解放。','Orchard: 30 tiles and two regions hosted at the inn.','かじゅえん：30マスと 2ちいきの おもてなし。'])}</small>}
       {selected!==CORE&&s.coop&&!hasFixture(s,'inn')&&!canBuildInn(s)&&<small>{t(['宿：足場28マス、卵焼き菓子を実際に作ると解放。','Guesthouse: 28 platforms and a completed egg-provision batch.','やど：28マスと たまごの おかしを つくる。'])}</small>}
       {selected!==CORE&&s.cistern&&!hasFixture(s,'coop')&&!canBuildCoop(s)&&<small>{t(['鶏小屋：足場26マスと雲水を使った菜園給水が必要。','Henhouse: 26 platforms and at least one cloudwater crop watering.','にわとりごや：26マスと さいえんへの くもみず1かい。'])}</small>}
       {selected!==CORE&&s.canteen&&!hasFixture(s,'ceramics')&&!canBuildCeramics(s)&&<small>{t(['陶器工房：足場24マス、共同夕食の翌日分のお礼を実際に使用して解放。','Ceramics studio: 24 platforms and redeem a job fee after supper.','とうき こうぼう：24マスと、ゆうごはんの あすの おれいを つかう。'])}</small>}
       {selected!==CORE&&s.bakery&&!hasFixture(s,'canteen')&&!canBuildCanteen(s)&&<small>{t(['共同食堂：足場22マス、パン出荷1件と住人の製造1回で解放。','Community kitchen: 22 platforms, one bakery shipment and one resident batch.','しょくどう：22マス・パンの しゅっか1けん・じゅうにんの せいぞう1かい。'])}</small>}
       {selected!==CORE&&s.market.known.includes('grove')&&!hasFixture(s,'composter')&&!canBuildComposter(s)&&<small>{t(['堆肥箱：収穫3回、コハルの住まいと仕事依頼が必要です。','Compost bin: three harvests, Koharu’s home and a completed job.','たいひばこ：3かい しゅうかく、コハルの すまいと しごと。'])}</small>}
       {selected!==CORE&&s.market.known.includes('coast')&&!hasFixture(s,'oven')&&!canBuildOven(s)&&<small>{t(['共同のパン窯：絆3以上の住人の住まいを完成させよう。','Community oven: complete the home of a resident with bond 3+.','パンがま：きずな3いじょうの じゅうにんの すまいを つくろう。'])}</small>}
      </>:chosen.fixture==='orchard'?<section className="ob-job" data-ob-orchard-card>
       <div style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:48,height:48,flex:'0 0 48px'}} data-ob-fruit-press-preview><FurniturePreview id={20000264}/></span><b>{t(FIXTURE_NAMES.orchard)} · {orchardStartedToday(s)?'1/1':'0/1'}</b></div>
       <small>{t(['一日一度、種と雲水から果実を育て、保存食を作る。宿・共同食堂でも使えます。','Grow fruit once a day with a seed and cloudwater; preserve it for the inn and kitchen.','1にち1かい、たねと くもみずで くだものを そだて、やどや しょくどうの ほぞんしょくに。'])}</small>
       <b data-ob-fruit-stock>{t(['果実','Fruit','くだもの'])} {s.orchard?.stored??0}/{FRUIT_CAP} · {t(['雲水','Cloudwater','くもみず'])} {s.cistern?.stored??0}/{WATER_CAP}</b>
       {s.orchard?.readyAt!==undefined?<button data-ob-action="orchard-harvest" type="button" disabled={!allowed({type:'orchard-harvest'})} onClick={()=>act({type:'orchard-harvest'})}>{t(['果実を収穫','Harvest fruit','くだものを とる'])} · {Math.max(0,s.orchard.readyAt-s.time)}h</button>:<button data-ob-action="orchard-grow" type="button" disabled={!allowed({type:'orchard-grow'})} onClick={()=>act({type:'orchard-grow'})}>{t(['果樹を育てる','Grow fruit','くだものを そだてる'])} · {t(MATERIAL_NAMES.seed)} 1 · {t(['雲水','Cloudwater','くもみず'])} 1 · {FRUIT_BATCH}/{FRUIT_HOURS}h</button>}
       <button data-ob-action="orchard-press" type="button" disabled={!allowed({type:'orchard-press'})} onClick={()=>act({type:'orchard-press'})}>{t(['果実の保存食を作る','Make fruit preserves','くだものの ほぞんしょくを つくる'])} · {t(['果実','Fruit','くだもの'])} 2 · {t(MATERIAL_NAMES.wood)} 1 · 3 / 2h</button>
       <small>{t(['保存食','Provisions','ほぞんしょく'])} {s.provisions?.stored??0}/{provisionCapacity(s)} · {t(['加工回数','Press batches','かこうの かいすう'])} {s.orchard?.pressed??0}</small>
       {s.orchard?.parcels?.sent ? <div className="ob-job" data-ob-nursery>
        <b>{t(['共同育苗舎','Community seed nursery','きょうどう いくびょうしゃ'])}</b>
        <small>{t(['果実1、雲水1、住人へのお礼の穀物1で、4時間後に種4つ。住人の仕事枠と1日1回の枠を使う。','One fruit, cloudwater and a grain fee yield four seeds after four hours. A resident spends their daily shift; one batch per day.','くだもの1・くもみず1・おれいの こくもつ1。4じかんで たね4つ。じゅうにんの しごと1かい。1にち1かい。'])}</small>
        {!s.orchard.nursery?<button type="button" data-ob-action="nursery-build" disabled={!allowed({type:'nursery-build'})} onClick={()=>act({type:'nursery-build'})}>{t(['育苗舎を設ける','Install seed nursery','いくびょうしゃを つくる'])} · {costCopy(NURSERY_COST,t)}</button>:s.orchard.nursery.readyAt!==undefined?<><b>{t(ISLAND_RESIDENTS[s.orchard.nursery.worker!].name)} · {Math.max(0,s.orchard.nursery.readyAt-s.time)}h</b><button type="button" data-ob-action="nursery-collect" disabled={!allowed({type:'nursery-collect'})} onClick={()=>act({type:'nursery-collect'})}>{t(['育苗した種を受け取る','Collect nursery seeds','そだてた たねを とる'])} · {NURSERY_SEEDS}</button>{s.orchard.nursery.readyAt<=s.time&&s.stock.seed+NURSERY_SEEDS>stockLimit(s)&&<small>{t(['種の収納に空きができるまで育苗した種は保管されます。','The seeds will wait until there is room in storage.','たねの あきが できるまで そのまま ほかん。'])}</small>}</>:<>
          {!nurseryWorkers(s).length&&<small>{t(['果樹園へ通える絆3以上の住人が必要。','A housed resident with bond 3+ and a walkable route is required.','きずな3いじょうで かじゅえんに かよう じゅうにんが ひつよう。'])}</small>}
          {nurseryWorkers(s).map(id=><div key={id} className="ob-job"><small>{s.residents[id]?.workDay===islandDay(s)?t(['今日の仕事は済んでいます','Already worked today','きょうの しごとは すんだ']):residentRoutine(s,id)?.working?t(['勤務中','Available for work','しごとが できる']):t(['勤務時間 8〜12 / 13〜17','Working hours 8–12 / 13–17','しごとの じかん 8〜12 / 13〜17'])}</small><button type="button" data-ob-nursery-start={id} disabled={!allowed({type:'nursery-start',id})} onClick={()=>act({type:'nursery-start',id})}>{t(ISLAND_RESIDENTS[id].name)} · {t(['育苗を依頼','Commission nursery','いくびょうを たのむ'])} · {NURSERY_HOURS}h</button></div>)}
          <small>{nurseryStartedToday(s)?'1/1':'0/1'} · {t(['回収回数','Seed batches collected','たねを とった かいすう'])} {s.orchard.nursery.collected}</small>
        </>}
       </div>:null}
      </section>:chosen.fixture==='inn'?<section className="ob-job" data-ob-inn-card>
       <b>{t(['雲上のおもてなし宿','Cloudtop guesthouse','くもかみの やど'])} · {innServedToday(s)?'1/1':'0/1'}</b>
       <small>{t(['交易先の旅人を1日1組。保存食1＋住人へのお礼1（前日の夕食で先払い済みなら不要）、木材1、3時間。住人の通常仕事枠を使います。','One visitor per day from a known region. One provision for the guest, one for the host unless prepaid by supper, and one wood. Three hours; uses the host’s usual daily job.','1にち1くみ。たびびとに ほぞんしょく1、じゅうにんへの おれい1（ゆうごはんで はらったら いらない）、もくざい1。3じかん。しごと1かい。'])}</small>
       {s.pantryPolicy&&<small data-ob-inn-reserve>{t(['夕食優先・事業に使える保存食','Supper first: provisions available for business','ゆうごはん ゆうせん・しごとの ほぞんしょく'])} {Math.max(0,(s.provisions?.stored??0)-pantryBusinessReserve(s))}</small>}{s.inn?.pending?<><b>{t(TRAVEL_ROUTES[s.inn.pending.region].name)} · {t(ISLAND_RESIDENTS[s.inn.pending.host].name)}</b><button data-ob-action="inn-collect" type="button" disabled={!allowed({type:'inn-collect'})} onClick={()=>act({type:'inn-collect'})}>{t(['宿泊料を受け取る','Collect guest payment','おれいを うけとる'])} · {Math.max(0,s.inn.pending.readyAt-s.time)}h · {costCopy(INN_REWARDS[s.inn.pending.region],t)}</button>{s.inn.pending.readyAt<=s.time&&islandNear(s,s.player,selected)&&!allowed({type:'inn-collect'})&&<small>{t(['資材の保管場所を空けてから受け取れます。','Make room in material storage; payment will wait.','ざいりょうの あきを つくって から うけとる。'])}</small>}</>:<>{innHosts(s).length===0&&<small>{t(['絆3以上で宿に通える住人の住まいが必要。','A housed resident with bond 3+ and a walkable route is needed.','きずな3と すまい、やどへ あるく みちが ひつよう。'])}</small>}{innHosts(s).map(id=><div key={id} className="ob-job"><b>{t(ISLAND_RESIDENTS[id].name)} · {t(['保存食','Provisions','ほぞんしょく'])} {innMealCost(s,id)}</b><small>{s.residents[id]?.workDay===islandDay(s)?t(['今日の仕事は済んでいます','Already worked today','きょうの しごとは すんだ']):residentRoutine(s,id)?.working?t(['勤務中','Available for work','しごとが できる']):t(['勤務時間 8〜12 / 13〜17','Working hours 8–12 / 13–17','しごとの じかん 8〜12 / 13〜17'])}</small>{s.market.known.map(region=><button key={region} data-ob-inn-host={id+'-'+region} type="button" disabled={!allowed({type:'inn-host',region,id})} onClick={()=>act({type:'inn-host',region,id})}>{t(TRAVEL_ROUTES[region].name)} · {costCopy(INN_REWARDS[region],t)} · {INN_HOURS}h</button>)}</div>)}</>}
       <small>{t(['宿泊完了','Stays completed','やどの かいすう'])} {s.inn?.stays??0}{s.inn?.lastReceipt?' · '+t(TRAVEL_ROUTES[s.inn.lastReceipt.region].name)+' · '+t(ISLAND_RESIDENTS[s.inn.lastReceipt.host].name):''}</small>
       {s.orchard&&<div className="ob-job" data-ob-parcel>
         <b>{t(['果実の土産便','Fruit souvenir parcel','くだものの おみやげびん'])} · {s.orchard.parcels?.sent??0}</b>
         <small>{t(['宿泊済みの旅人の紹介で、果実1・保存甕1・板材1を特産資材と交換。宿泊1回につき1便、1日1便まで。','A completed guest stay introduces a regional delivery. Exchange one fruit, one jar and one board for regional supplies. One parcel per stay and day.','やどに とまった たびびとの しょうかいで くだもの1・かめ1・いた1を ざいりょうと こうかん。1かいの やど・1にちに 1びん。'])}</small>
         {s.inn?.lastReceipt&&<button data-ob-action="inn-parcel" type="button" disabled={!allowed({type:'inn-parcel'})} onClick={()=>act({type:'inn-parcel'})}>{t(['土産便を届ける','Deliver souvenir parcel','おみやげを とどける'])} · {t(TRAVEL_ROUTES[s.inn.lastReceipt.region].name)} · {costCopy(PARCEL_REWARDS[s.inn.lastReceipt.region],t)}</button>}
         {!parcelAvailable(s)&&<small>{t(['次の宿泊完了と翌日の便を待ちましょう。','Wait for another completed stay and a new day.','つぎの やどと あたらしい ひを まとう。'])}</small>}
         {s.orchard.parcels&&<small data-ob-parcel-receipt>{t(['最新の届け先','Last destination','さいごの とどけさき'])} · {t(TRAVEL_ROUTES[s.orchard.parcels.lastRegion].name)}</small>}
       </div>}
       <small data-ob-inn-regions>{t(['招いた地域','Regions hosted','むかえた ちいき'])} {innRegions(s).length}/3 · {innRegions(s).map(r=>t(TRAVEL_ROUTES[r].name)).join(' / ')}</small><small data-ob-inn-prepaid>{t(['夕食前払での宿泊','Prepaid stays','ゆうごはんで はらった やど'])} {s.inn?.prepaidStays??0}</small>
      </section>:chosen.fixture==='coop'?<section className="ob-job" data-ob-coop-card>
       <b>{t(['空の鶏小屋','Sky henhouse','そらの にわとりごや'])} · {coopFedToday(s)?'1/1':'0/1'}</b>
       <small>{t(['穀物1と雲水1を与え、6時間後に卵3個を回収。1日1回。パン窯で卵2＋木材1から保存食3つを焼く。','Feed one grain and one cloudwater, collect three eggs after six hours. Once daily. Bake three provisions at the oven using two eggs and one wood.','こくもつ1・くもみず1。6じかんで たまご3こ。1にち1かい。たまご2・もくざい1で パンがまから ほぞんしょく3つ。'])}</small>
       <b data-ob-egg-stock>{t(['卵','Eggs','たまご'])} {s.coop?.stored??0}/{EGG_CAP} · {t(['雲水','Cloudwater','くもみず'])} {s.cistern?.stored??0}/{WATER_CAP}</b>
       {s.coop?.readyAt!==undefined?<button data-ob-action="coop-collect" type="button" disabled={!allowed({type:'coop-collect'})} onClick={()=>act({type:'coop-collect'})}>{t(['卵を回収','Collect eggs','たまごを とる'])} · {Math.max(0,s.coop.readyAt-s.time)}h</button>:<button data-ob-action="coop-feed" type="button" disabled={!allowed({type:'coop-feed'})} onClick={()=>act({type:'coop-feed'})}>{t(['餌と水を与える','Feed and water hens','えさと みずを あげる'])} · {t(MATERIAL_NAMES.grain)} 1 · {t(['雲水','Cloudwater','くもみず'])} 1 · {EGGS_PER_BATCH}/{COOP_HOURS}h</button>}
       <small>{t(['給餌回数','Feeding days','えさの かいすう'])} {s.coop?.fed??0} · {t(['焼き菓子回数','Egg batches baked','おかしを やいた かいすう'])} {s.coop?.cooked??0}</small>
      </section>:chosen.fixture==='ceramics'?<section className="ob-job" data-ob-ceramics-card>
       <b>{t(['保存甕づくり','Ceramic storage jars','ほぞんがめ づくり'])} · {ceramicStartedToday(s)?'1/1':'0/1'}</b>
       <small>{t(['土2＋石材1＋木材1で3時間後に保存甕2つ。1日1回仕込み、完成後に回収。','Two soil, one stone, one wood produce two jars after three hours. Start one batch per day; collect when ready.','つち2・いし1・もくざい1から 3じかんで かめ2つ。1にち1かい つくりはじめる。'])}</small>
       <b data-ob-ceramic-stock>{t(['保存甕','Storage jars','ほぞんがめ'])} {s.ceramics?.stored??0}/{CERAMIC_CAP}</b>
       {s.ceramics?.readyAt!==undefined?<button type="button" data-ob-action="ceramics-collect" disabled={!allowed({type:'ceramics-collect'})} onClick={()=>act({type:'ceramics-collect'})}>{t(['完成品を回収','Collect jars','かめを とる'])} · {Math.max(0,s.ceramics.readyAt-s.time)}h</button>:<button type="button" data-ob-action="ceramics-start" disabled={!allowed({type:'ceramics-start'})} onClick={()=>act({type:'ceramics-start'})}>{t(['甕を仕込む','Start pottery batch','かめを つくる'])} · {costCopy(CERAMIC_RECIPE,t)} · {CERAMIC_HOURS}h</button>}
       <small>{t(['製造済み','Jars made','つくった かめ'])} {s.ceramics?.made??0} · {t(['出荷件数','Orders shipped','しゅっか けんすう'])} {s.ceramics?.shipped??0}</small>
       <small>{t(['食堂の密閉保管設備には甕4つ、地上への出荷には甕2つと板材1つ。','Four jars for the kitchen pantry, or ship two jars and one board to the ground.','しょくどうの ほかんに かめ4つ、ちじょうへの しゅっかは かめ2つ・いた1つ。'])}</small>
       <div className="ob-job" data-ob-cistern>
        <b>{t(['雲水の水瓶','Cloudwater cistern','くもみずの かめ'])} · {s.cistern?.stored??0}/{WATER_CAP}</b>
        <small>{t(['甕2、板材3、石材2で設置。石材1を使って1日1回、3時間後に雲水3杯を回収。育成中の菜園に1杯で収穫+1。','Install with two jars, three boards and two stone. Filter one stone per day to collect three measures after three hours. Water a growing crop once for +1 grain.','かめ2・いた3・いし2で せっち。1にち1かい いし1、3じかんで くもみず3はい。そだつ さいえんに 1はいで こくもつ+1。'])}</small>
        {!s.cistern?<button data-ob-action="cistern-build" type="button" disabled={!allowed({type:'cistern-build'})} onClick={()=>act({type:'cistern-build'})}>{t(['水瓶を設置','Install cistern','かめを おく'])} · {CISTERN_COST.jars} {t(['甕','jars','かめ'])} · {costCopy({plank:CISTERN_COST.boards,stone:CISTERN_COST.stone},t)}</button>:s.cistern.readyAt!==undefined?<button data-ob-action="cistern-collect" type="button" disabled={!allowed({type:'cistern-collect'})} onClick={()=>act({type:'cistern-collect'})}>{t(['雲水を回収','Collect cloudwater','くもみずを とる'])} · {Math.max(0,s.cistern.readyAt-s.time)}h</button>:<button data-ob-action="cistern-start" type="button" disabled={!allowed({type:'cistern-start'})} onClick={()=>act({type:'cistern-start'})}>{t(['雲水を集める','Gather cloudwater','くもみずを あつめる'])} · {costCopy({stone:1},t)} · {WATER_BATCH} / {WATER_HOURS}h · {waterStartedToday(s)?'1/1':'0/1'}</button>}
        {s.cistern&&<small>{t(['給水回数','Crops watered','みずを あげた かいすう'])} {s.cistern.used}</small>}
       </div>
       <button type="button" data-ob-ceramics-market onClick={()=>setTab('market')}>{t(['陶器の出荷へ','View ceramic orders','とうきの しゅっかへ'])}</button>
      </section>:chosen.fixture==='canteen'?<section className="ob-job" data-ob-canteen-card>
       <b>{t(['共同の夕食','Community supper','みんなで ゆうごはん'])} · {mealServedToday(s)?'1/1':'0/1'}</b>
       <small>{t(['17〜21時、住まいから通える住人と1日1回。自分と住人それぞれ保存食1つを食べ、体力全回復・絆+1・明日の仕事のお礼を先払い。通常は穀物1または保存食1。材料・1日1仕事枠は変わりません。','17–21h once a day with residents who can reach the kitchen. One provision per person, full energy, bond +1, and tomorrow’s job fee prepaid (normally 1 grain or 1 provision). Job materials and the one-job limit remain.','17〜21じ・1にち1かい。ひとり ほぞんしょく1つ。たいりょく ぜんかい・きずな+1・あすの おれいを はらう。ざいりょうと 1にち1かいの しごとは おなじ。'])}</small>
       <b data-ob-meal-cost>{t(['保存食','Provisions','ほぞんしょく'])} {s.provisions?.stored??0} / {mealGuests(s).length+1} · {t(['参加住人','Guests','さんかする じゅうにん'])} {mealGuests(s).length}</b>
       <section className="ob-job" data-ob-pantry-policy>
        <b>{t(['食料の配分方針','Pantry allocation','しょくりょうの わけかた'])}</b>
        <small>{t(['夕食優先では次の共同夕食分を確保し、宿・パン出荷・貨物の注文は余剰分のみ使えます。自由配分に戻すこともできます。','Supper first reserves one communal supper; inn bookings, bakery shipments and freight orders may use only surplus. Free allocation remains available.','ゆうごはんを ゆうせんすると、やど・パン・かもつは あまりだけ つかえます。じゆうにも もどせます。'])}</small>
        <div className="ob-ticket-recipes">{(['free','supper-first'] as const).map(policy=><button key={policy} type="button" data-ob-policy={policy} aria-pressed={(s.pantryPolicy??'free')===policy} disabled={!allowed({type:'pantry-policy',policy,revision:s.revision})} onClick={()=>act({type:'pantry-policy',policy,revision:s.revision})}>{policy==='free'?t(['自由配分','Free allocation','じゆう']):t(['夕食優先','Supper first','ゆうごはん ゆうせん'])}</button>)}</div>
        <small data-ob-policy-stock>{t(['夕食分 / 事業に使える分','Reserved / available for business','ゆうごはん / しごとに つかえるぶん'])} {pantryBusinessReserve(s)} / {Math.max(0,(s.provisions?.stored??0)-pantryBusinessReserve(s))}</small>
        {(s.provisions?.stored??0)<mealGuests(s).length+1&&<small data-ob-pantry-shortfall>{t(['夕食まで不足','Short for one supper','ゆうごはんの たりないぶん'])} {mealGuests(s).length+1-(s.provisions?.stored??0)} · {t(['焼成用の穀物・木材（所持）','Baking grain / wood (have)','パンの こくもつ・もくざい'])} {s.stock.grain}/{s.stock.wood} · {t(['桟橋で補給航路を確認','Compare supply routes at the pier','さんばしで ほきゅうを かくにん'])}</small>}
       </section>
       <small data-ob-kitchen-reserve>{t(['備蓄目標','Reserve target','びちくの めやす'])} {s.provisions?.stored??0}/{kitchenReserve(s)} · {Object.values(s.residents).filter(r=>r.workPlan===KITCHEN_PLAN).length} {t(['人が担当（住人メニュー）','assigned (Residents menu)','にんが たんとう（じゅうにんメニュー）'])}</small>
       <small>{mealGuests(s).map(id=>t(ISLAND_RESIDENTS[id].name)).join(' · ')||t(['通える住人がいません','No eligible resident','こられる じゅうにんが いない'])}</small>
       <button type="button" data-ob-action="community-meal" disabled={!allowed({type:'community-meal'})} onClick={()=>act({type:'community-meal'})}>{t(['夕食を囲む','Share supper','ゆうごはんを たべる'])} · {mealGuests(s).length+1}</button>
       <small data-ob-meal-ledger>{t(['夕食回数','Meals served','ゆうごはんの かいすう'])} {s.canteen?.meals??0} · {t(['住人分','Resident portions','じゅうにんの ぶん'])} {s.canteen?.shared??0}</small>
       {s.ceramics&&<div className="ob-job" data-ob-pantry>
        <b>{t(['密閉保管設備','Sealed pantry','みっぺい ほかん'])} · {s.ceramics.pantry?'18 ✓':'12 → 18'}</b>
        <small>{t(['保存甕4と板材2で保存食の保管を拡張。食料も仕事も無料にはなりません。','Four jars and two boards expand provision capacity. Food and work still require payment.','かめ4・いた2で ほぞんしょくを もっと しまえる。しょくりょうと しごとは むりょうに ならない。'])}</small>
        <button type="button" data-ob-action="ceramics-pantry" disabled={!allowed({type:'ceramics-pantry'})} onClick={()=>act({type:'ceramics-pantry'})}>{s.ceramics.pantry?t(['拡張済み','Installed','せっちずみ']):t(['保管設備を拡張','Install pantry','ほかんばしょを ひろげる'])+' · '+s.ceramics.stored+'/'+PANTRY_COST.jars+' · '+costCopy({plank:PANTRY_COST.boards},t)}</button>
       </div>}
       {s.canteen?.last&&<small>{t(['最後の夕食','Last supper','さいごの ゆうごはん'])} {s.canteen.last.day} · {t(['翌日のお礼使用','Next-day fees redeemed','あすの おれいを つかった'])} {s.canteen.last.used.length}/{s.canteen.last.guests.length}</small>}
      </section>:chosen.fixture==='freightpost'?<>
       <small>{t(['航路券・板材・保存食を各1つ渡し、地上から貨物を送ってもらう。調査済みの地域は2時間早く到着。','Pay one ticket, board and provision to ship cargo from the ground. Surveyed routes arrive two hours sooner.','こうろけん・いた・ほぞんしょくを1つずつ。ちょうさずみの みちは2じかん はやい。'])}</small>
       {s.pantryPolicy&&<small data-ob-freight-reserve>{t(['夕食優先・貨物に使える保存食','Supper first: provisions available for freight','ゆうごはん ゆうせん・かもつの ほぞんしょく'])} {Math.max(0,(s.provisions?.stored??0)-pantryBusinessReserve(s))}</small>}
       <b data-ob-freight-count>{t(['航路券','Tickets','こうろけん'])} {s.tickets} · {t(MATERIAL_NAMES.plank)} {s.stock.plank} · {t(['保存食','Provisions','ほぞんしょく'])} {s.provisions?.stored??0}</b>
       {s.freight?.pending?<><small>{t(TRAVEL_ROUTES[s.freight.pending.region].name)} · {costCopy(freightCargo(s.freight.pending.region,s.freight.pending.loads),t)}</small><button data-ob-action="freight-collect" type="button" disabled={!allowed({type:'freight-collect'})} onClick={()=>act({type:'freight-collect'})}>{t(['貨物を受け取る','Collect cargo','かもつを うけとる'])} · {s.freight.pending.readyAt<=s.time?'✓':Math.max(0,s.freight.pending.readyAt-s.time)+'h'}</button>{s.freight.pending.readyAt<=s.time&&islandNear(s,s.player,selected)&&!allowed({type:'freight-collect'})&&<small>{t(['保管場所がいっぱいです。資材を使って空きを作ってから受け取れます。','Storage is full. Use materials to make space; your cargo will wait.','もちものが いっぱい。ざいりょうを つかって あきを つくろう。'])}</small>}</>:s.market.known.map(region=><button key={region} data-ob-freight-send={region} type="button" disabled={!allowed({type:'freight-send',region})} onClick={()=>act({type:'freight-send',region})}>{t(TRAVEL_ROUTES[region].name)} · {costCopy(FREIGHT_CARGO[region],t)} · {freightHours(s,region)}h</button>)}
       {s.freight?.expanded&&!s.freight.pending&&s.market.known.map(region=><button key={'double-'+region} data-ob-freight-double={region} type="button" disabled={!allowed({type:'freight-send',region,loads:2})} onClick={()=>act({type:'freight-send',region,loads:2})}>{t(['2便まとめて','Two loads','2びん まとめて'])} · {t(TRAVEL_ROUTES[region].name)} · {costCopy(freightCargo(region,2),t)} · {freightHours(s,region)}h</button>)}
       <section className="ob-freight-expansion" data-ob-freight-expansion>
         <b>{t(['貨物受付の拡張','Freight depot expansion','かもつうけつけの かくちょう'])}</b>
         {s.freight?.expanded?<small data-ob-freight-expanded>{t(['拡張済み：同じ到着時間で2便分を受付。料金は各便分が必要です。','Expanded: two loads arrive together. Each load requires its full fare.','かくちょうずみ：おなじ じかんで2びん。りょうきんは2びんぶん。'])}</small>:<>
          <small>{t(['島25マスと貨物受取2回で解放。同じ時間で2便分を運べるようになります。','Unlock with 25 tiles and 2 completed shipments. Two loads can then arrive together.','しま25マス・かもつの うけとり2かいで かいほう。2びんを まとめられる。'])}</small>
          <small>{t(['足場','Platforms','あしば'])} {Object.keys(s.tiles).length}/{FREIGHT_EXPANSION.tiles} · {t(['受取','Delivered','うけとり'])} {s.freight?.delivered??0}/{FREIGHT_EXPANSION.delivered}</small>
          <button type="button" data-ob-freight-expand disabled={!allowed({type:'freight-expand'})} onClick={()=>act({type:'freight-expand'})}>{t(['受付を拡張','Expand depot','うけつけを ひろげる'])} · {costCopy(FREIGHT_EXPANSION.cost,t)} · {FREIGHT_EXPANSION.hours}h</button>
         </>}
       </section>
       <small>{t(['受取完了','Shipments delivered','うけとった かもつ'])} {s.freight?.delivered??0}</small>
      </>:chosen.fixture==='composter'?<>
       <small>{t(['収穫で出るくず2つを集め、くず3＋土1を4時間熟成させて堆肥2つに。','Each harvest yields two residue. Mix three residue and one soil; after four hours collect two compost.','しゅうかくで くず2つ。くず3と つち1で 4じかん まつと たいひ2つ。'])}</small>
       <b data-ob-compost-count>{t(['収穫くず','Residue','しゅうかくくず'])} {s.compost?.residue??0}/{RESIDUE_CAP} · {t(['堆肥','Compost','たいひ'])} {s.compost?.stored??0}/{COMPOST_CAP}</b>
       {s.compost?.readyAt!==undefined?<button data-ob-action="collect-compost" type="button" disabled={!allowed({type:'collect-compost'})} onClick={()=>act({type:'collect-compost'})}>{t(['堆肥を回収','Collect compost','たいひを とる'])} · {s.compost.readyAt<=s.time?'✓':Math.max(0,s.compost.readyAt-s.time)+'h'}</button>:<button data-ob-action="start-compost" type="button" disabled={!allowed({type:'start-compost'})} onClick={()=>act({type:'start-compost'})}>{t(['堆肥を仕込む','Start compost','たいひを つくる'])} · {t(MATERIAL_NAMES.soil)} 1 · {COMPOST_SEASON}h</button>}
       <small>{t(['作った数','Produced','つくった かず'])} {s.compost?.made??0} · {t(['使った数','Applied','つかった かず'])} {s.compost?.used??0}</small>
      </>:chosen.fixture==='oven'?<><small>{t(['穀物2・木材1を使い、2時間で保存食3つを焼く。','Bake three provisions in two hours with two grain and one wood.','こくもつ2・もくざい1から 2じかんで ほぞんしょく3つ。'])}</small><b data-ob-provisions>{t(['保存食','Provisions','ほぞんしょく'])} {s.provisions?.stored??0}/{provisionCapacity(s)}</b><button data-ob-action="bake-provisions" type="button" disabled={!allowed({type:'bake-provisions'})} onClick={()=>act({type:'bake-provisions'})}>{t(['保存食を焼く','Bake provisions','ほぞんしょくを やく'])} · {costCopy(PROVISION_RECIPE,t)}</button><small>{t(['焼いた数','Baked','やいた かず'])} {s.provisions?.baked??0} · {t(['住人に届けた数','Shared with residents','じゅうにんに わたした かず'])} {s.provisions?.shared??0}</small>{s.coop&&<button data-ob-action="coop-cook" type="button" disabled={!allowed({type:'coop-cook'})} onClick={()=>act({type:'coop-cook'})}>{t(['卵焼き菓子を焼く','Bake egg provisions','たまごの おかしを やく'])} · {t(['卵','Eggs','たまご'])} {s.coop.stored}/2 · {t(MATERIAL_NAMES.wood)} 1</button>}<BakeryLicense s={s} t={t} act={act} allowed={allowed} openTrade={()=>setTab('market')}/></>:chosen.fixture==='bed'?<>
       <small>{currentBed?t(ISLAND_RESIDENTS[currentBed].name)+t(['の住まい','’s home','の すまい']):t(['空き寝床。住人の移住に必要です。','Vacant bed. Required for a new resident.','あきねどこ。あたらしい じゅうにんに ひつよう。'])}</small>
       <button type="button" onClick={()=>setTab('residents')}>{t(['住人を確認','View residents','じゅうにんを みる'])}</button><button type="button" data-ob-open-build onClick={()=>setTab('build')}>{t(['住まいを建築','Build home','すまいを つくる'])}</button>
      </>:chosen.fixture==='lookout'?<small>{t(['警戒灯が星核への危険を知らせます。','The watch beacon warns of danger to the core.','けいかいとうが ほしの かくの きけんを しらせる。'])}</small>:chosen.fixture==='skyshop'||chosen.fixture==='dock'?<><small>{t(['下の限定遠征メニューで航路券の交換と行き先の選択ができます。','Use the excursion menu below for tickets and destinations.','したの えんせいメニューで けんと いきさきを えらべる。'])}</small> {chosen.fixture==='dock'&&!!s.orchard?.nursery?.collected&&<section className="ob-job" data-ob-seed-contract>
        <b>{t(['種苗の定期便','Regional seed supply','たねの ていきびん'])} · {s.seedContract?.active?'1/2':'0/2'}</b>
        <small>{t(['種3・板材1を2日間に分けて送ると契約報酬。毎便に新しく回収した育苗1回が必要。2便目まで報酬は保留されます。','Ship three seeds and one board on two separate days. Each needs a new nursery batch; payment follows the second delivery.','たね3・いた1を 2にちに わけて おくる。1びんに あたらしい いくびょう1かい。2びんめで おれい。'])}</small>
        <small>{t(['契約完了','Contracts completed','けいやく かんりょう'])} {s.seedContract?.completed??0}</small>
        {(s.seedContract?.active?[s.seedContract.active]:s.market.known).map(region=><button type="button" key={region} data-ob-seed-contract-send={region} disabled={!allowed({type:'seed-contract',region})} onClick={()=>act({type:'seed-contract',region})}>{t(TRAVEL_ROUTES[region].name)} · {t(s.seedContract?.active?['2便目を出荷','Send final shipment','2びんめを おくる']:['契約を開始','Start contract','けいやくを はじめる'])} · {costCopy(SEED_CONTRACT_REWARDS[region],t)}</button>)}
        {!seedContractBatchAvailable(s)&&<small>{t(['次の育苗の種を回収してください。','Collect another nursery batch first.','つぎの いくびょうの たねを とろう。'])}</small>}
        {seedContractSentToday(s)&&<small>{t(['次の便は翌日以降です。','The next shipment is available on another day.','つぎの びんは あすから。'])}</small>}
        {s.seedContract?.lastRegion&&<small data-ob-seed-contract-receipt>{t(['最新の完納先','Last completed contract','さいごの けいやくさき'])} · {t(TRAVEL_ROUTES[s.seedContract.lastRegion].name)}</small>}
       </section>}{chosen.fixture==='dock'&&!!s.seedContract?.completed&&<section className="ob-job" data-ob-freight-pacts>
        <b>{t(['地域航路協定','Regional freight pacts','ちいき こうろきょうてい'])} · {s.market.known.filter(r=>freightPactCompleted(s,r)).length}/3</b>
        <small>{t(['島の果実・卵・保存甕・板材・穀物を各1つ用意し、住人と出荷。6時間後に協定を受領すると、その地域からの貨物便が永久に2時間短縮。費用と荷物の量は今まで通り。','Send one fruit, egg, storage jar, board and grain with a resident. Collect the pact in six hours to permanently shorten that region’s future freight by two hours. Freight prices and cargo stay the same.','くだもの・たまご・ほぞんがめ・いた・こくもつ1ずつ。じゅうにんと おくり、6じかんで へんじを うけとる。その ちいきの かもつが 2じかん はやく なる。'])}</small>
        <small>{t(['果実','Fruit','くだもの'])} {s.orchard?.stored??0} · {t(['卵','Eggs','たまご'])} {s.coop?.stored??0} · {t(['保存甕','Jars','ほぞんがめ'])} {s.ceramics?.stored??0} · {t(MATERIAL_NAMES.plank)} {s.stock.plank} · {t(MATERIAL_NAMES.grain)} {s.stock.grain}</small>
        {s.market.known.map(region=>{const p=s.freightPacts?.[region];return <div className="ob-job" key={region}><b>{t(TRAVEL_ROUTES[region].name)}</b>{p?.completedAt!==undefined?<small data-ob-pact-done={region}>✓ {t(['協定成立・貨物便','Pact active · Freight','きょうてい せいりつ・かもつ'])} {freightHours(s,region)}h</small>:p?<button type="button" data-ob-pact-collect={region} disabled={!allowed({type:'freight-pact-collect',region})} onClick={()=>act({type:'freight-pact-collect',region})}>{t(['協定の返書を受け取る','Collect pact reply','へんじを うけとる'])} · {Math.max(0,p.sentAt+FREIGHT_PACT_HOURS-s.time)}h</button>:freightPactWorkers(s).map(id=><button type="button" key={id} data-ob-pact-send={region+'-'+id} disabled={!allowed({type:'freight-pact-send',region,id})} onClick={()=>act({type:'freight-pact-send',region,id})}>{t(ISLAND_RESIDENTS[id].name)} · {t(['特産品を出荷','Send island produce','とくさんひんを おくる'])}</button>)}</div>})}
        {s.market.known.length<3&&<small>{t(['未発見の航路は地上遠征で資材を持ち帰ると開きます。','Return with expedition cargo to open remaining regions.','まだの ちいきは えんせいで ざいりょうを もちかえろう。'])}</small>}{freightPactWorkers(s).length>0&&<small>{t(['勤務時間8〜12 / 13〜17、同じ日の仕事は一回。出荷は一日一件、返書待ち中は次の協定を送れません。','Work shifts 8–12 / 13–17; one job per resident per day. One shipment per day, and only one pending pact at a time.','しごとは8〜12 / 13〜17、1にち1かい。1にち1びんで、へんじを まってから つぎを おくる。'])}</small>}{!freightPactWorkers(s).length&&<small>{t(['桟橋に通える住まいと絆3以上の住人が必要です。','A resident with bond 3+ and a walkable route from home is required.','きずな3いじょうで さんばしに かよう じゅうにんが ひつよう。'])}</small>}
       </section>}{s.market.known.length>0&&<button type="button" data-ob-market-open onClick={()=>setTab('market')}>{t(['地上との交易を開く','Open ground trade','ちじょうとの こうえき'])}</button>}</>:chosen.fixture==='chest'?<><small>{t(['資材の保管上限が999個になりました。','Material capacity increases to 999.','ざいりょうを 999こ ほかんできる。'])}</small><button type="button" onClick={()=>setTab('stock')}>{t(['持ち物を確認','View inventory','もちものを みる'])}</button></>:<small>{t(['作業台の隣で工作できます。','Stand next to the workbench to craft.','さぎょうだいの となりで つくれる。'])}</small>}
     </section>
     {hasFixture(s,'workbench')&&<section className="ob-task"><h2><Hammer size={18}/>{t(['工作','Crafting','こうさく'])}</h2><small>{t(['作業台の隣で加工できます。','Craft beside the workbench.','さぎょうだいの となりで つくれる。'])}</small><button type="button" data-ob-action="planks" disabled={!allowed({type:'make-planks'})} onClick={()=>act({type:'make-planks'})}>{t(['板材を作る','Make boards','いたを つくる'])} ×{boardYield(s)} · {costCopy({wood:1},t)}</button><button type="button" data-ob-action="tool" disabled={!allowed({type:'make-tool'})} onClick={()=>act({type:'make-tool'})}>{s.improvedTool?t(['採取道具は改良済み','Gathering tool improved','どうぐは かいりょうずみ']):t(['採取道具を改良','Improve gathering tool','どうぐを かいりょう'])} · {costCopy(TOOL_COST,t)}</button></section>}
     {s.successfulTrips>0&&hasFixture(s,'workbench')&&<section className="ob-task" data-ob-workshop><h2><Hammer size={18}/>{t(['島の生産設備','Island production upgrades','しまの せいさん せつび'])}</h2><small>{t(['地上の技術を持ち帰り、作業台の隣で設置。自分の加工や種まきが便利になります。','Bring techniques back from the ground and install them beside the bench. Improve your manual crafting and planting.','ちじょうの ぎじゅつを もちかえり、さぎょうだいの となりで せっちしよう。'])}</small>
      {(Object.keys(WORKSHOP_UPGRADES) as WorkshopUpgrade[]).map(upgrade=>{const spec=WORKSHOP_UPGRADES[upgrade],installed=!!s.workshop?.[upgrade],known=s.market.known.includes(spec.region);return <div key={upgrade} className="ob-workshop-option" data-ob-upgrade={upgrade}><b>{t(spec.name)} {installed?'✓':''}</b><small>{t(spec.effect)}</small>{!known?<small>{t(['遠征で資材を持ち帰る：','Return with cargo from: ','えんせいで ざいりょうを もちかえる：'])}{t(TRAVEL_ROUTES[spec.region].name)}</small>:<button type="button" data-ob-install={upgrade} disabled={!allowed({type:'workshop-upgrade',upgrade})} onClick={()=>act({type:'workshop-upgrade',upgrade})}>{installed?t(['設置済み','Installed','せっちずみ']):t(['設置する','Install','せっちする'])+' · '+costCopy(spec.cost,t)}</button>}</div>})}
     </section>}
     {s.successfulTrips>0&&<DefenseDesk s={s} t={t} act={act} allowed={allowed}/>}
     {(s.crops>0||hasFixture(s,'skyshop'))&&<TravelDesk s={s} t={t} act={act} allowed={allowed}/>}
     {s.gathers>0&&<section className="ob-task"><h2><BookOpen size={18}/>{t(['復習','Study','ふくしゅう'])}</h2><button type="button" data-ob-action="study" onClick={()=>study(true)}>{t(['問題に挑戦','Practice questions','もんだいに ちょうせん'])}</button><small>{s.studyDay===Math.floor(s.time/24)+1?t(['今日の資材ボーナス受取済み。復習は何度でもできます。','Today’s resource bonus has been claimed. Study as often as you like.','きょうの ボーナスは うけとりずみ。ふくしゅうは なんどでも。']):t(['1日1回、正解で土を1つ獲得。','Once per day, a correct answer grants one soil.','1にち1かい、せいかいで つちを ひとつ。'])}</small></section>}
     <section className="ob-task"><h2><Moon size={18}/>{t(['休息・食事','Rest & meals','きゅうそく・しょくじ'])}</h2><div className="ob-segment"><button type="button" data-ob-action="rest" disabled={!allowed({type:'rest'})} onClick={()=>act({type:'rest'})}>{t(['休む','Rest','やすむ'])} · +4 / 2h</button><button data-ob-action="eat" type="button" disabled={!allowed({type:'eat'})} onClick={()=>act({type:'eat'})}>{t(['食べる','Eat','たべる'])} · +5</button></div>{hasFixture(s,'oven')&&<button data-ob-action="eat-provision" type="button" disabled={!allowed({type:'eat-provision'})} onClick={()=>act({type:'eat-provision'})}>{t(['保存食を食べる（全回復）','Eat provision (full energy)','ほぞんしょくで ぜんかいふく'])} · {s.provisions?.stored??0}</button>}</section>
    </div>}
    {tab==='stock'&&<section className="ob-control-body ob-inventory"><h2>{t(['島の資材','Island inventory','しまの もちもの'])}</h2><p>{t(['保管上限','Capacity','ほかん じょうげん'])} · {stockLimit(s)}</p><dl>{MATERIALS.map(k=><div key={k}><dt>{t(MATERIAL_NAMES[k])}</dt><dd data-ob-stock={k}>{s.stock[k]}</dd></div>)}{hasFixture(s,'composter')&&<><div><dt>{t(['収穫くず','Crop residue','しゅうかくくず'])}</dt><dd data-ob-stock="residue">{s.compost?.residue??0}</dd></div><div><dt>{t(['堆肥','Compost','たいひ'])}</dt><dd data-ob-stock="compost">{s.compost?.stored??0}</dd></div></>}
      {hasFixture(s,'oven')&&<div><dt>{t(['保存食','Provisions','ほぞんしょく'])}</dt><dd data-ob-stock="provisions">{s.provisions?.stored??0}</dd></div>}{s.ceramics&&<div><dt>{t(['保存甕','Storage jars','ほぞんがめ'])}</dt><dd data-ob-stock="ceramics">{s.ceramics.stored}/{CERAMIC_CAP}</dd></div>}{s.cistern&&<div><dt>{t(['雲水','Cloudwater','くもみず'])}</dt><dd data-ob-stock="cloudwater">{s.cistern.stored}/{WATER_CAP}</dd></div>}{s.coop&&<div><dt>{t(['卵','Eggs','たまご'])}</dt><dd data-ob-stock="eggs">{s.coop.stored}/{EGG_CAP}</dd></div>}{s.orchard&&<div><dt>{t(['果実','Fruit','くだもの'])}</dt><dd data-ob-stock="fruit">{s.orchard.stored}/{FRUIT_CAP}</dd></div>}</dl></section>}
    {tab==='residents'&&<section className="ob-control-body ob-residents"><h2>{t(['空の仲間','Sky residents','そらの なかま'])}</h2>
      <p className="ob-housing">{t(['寝床','Beds','ねどこ'])} {Object.values(s.tiles).filter(tile=>tile.fixture==='bed').length} · {t(['住人','Residents','じゅうにん'])} {Object.values(s.residents).filter(r=>r.joinedAt!==undefined).length}</p>
      {RESIDENT_IDS.filter(id=>s.residents[id]).map(id=><ResidentCard key={id} s={s} id={id} t={t} act={act} allowed={allowed}/>)}
      {!s.residents.koharu?<p>{t(['最初の収穫を終え、8マス以上の島に寝床を置くと園芸家が来訪します。','A gardener visits after your first harvest, at least eight tiles and a resident bed.','はつしゅうかく・8マス・ねどこで えんげいかが きます。'])}</p>:!s.residents.sora?<p>{t(['島を16マスに広げ、コハルとの絆2以上と別の寝床で木工職人が来訪。','Expand to sixteen tiles, bond 2 with Koharu and another bed to attract a carpenter.','16マスと コハルのきずな2、べつのねどこで もっこうしょくにんが きます。'])}</p>:null}
    </section>}
    {tab==='build'&&<ArchitecturePanel s={s} t={t} selected={selected} direction={edgeDirection} chooseDirection={setEdgeDirection} kind={edgeKind} chooseKind={setEdgeKind} act={act} allowed={allowed}/>}
    {tab==='market'&&<OneBlockMarketView s={s} t={t} act={act} allowed={allowed}/>}
    {tab==='goals'&&<OneBlockGuide goals={goals} t={t} go={goGuide}/>}
    <footer className="ob-save">{t(SAVE_TEXT[result])} · {t(['空の拠点の記録','Separate island save','そらの きょてんの きろく'])}</footer>
   </aside>
  </div>}
  {!s.activeTrip&&!s.activeDefense&&lesson&&<AdventureProblemSheet heading={t(['復習','Study','ふくしゅう'])} onClose={()=>study(false)}
    mode={mode} modePool={modePool} answerMode={answerMode} assignment={assignment} languageMode={language}
    onAnswerResult={onAnswerResult} onComplete={correct=>{send({type:'lesson',correct});study(false);}}
    isChallenge rewardHint={t(['正解で土を獲得（1日1回）','Correct answers grant soil once per day','せいかいで つちを てにいれる（1にち1かい）'])}/>}
  {voiceOpen&&<OneBlockVoiceSettings s={s} t={t} send={send} result={result} close={()=>setVoiceOpen(false)}/>}
  {leave&&<div className="ob-leave" role="dialog" aria-modal="true"><div><h2>{t(['未保存の記録があります','Unsaved progress','ほぞんしていない きろくが ある'])}</h2><p>{t(['タイトルへ戻ると未保存の進行は失われます。','Returning to title loses unsaved progress.','タイトルに もどると ほぞんしていない きろくは きえる。'])}</p><button onClick={()=>setLeave(false)}>{t(['続ける','Keep playing','つづける'])}</button><button onClick={back}>{t(['タイトルへ','Title','タイトルへ'])}</button></div></div>}
 </main>;
}
