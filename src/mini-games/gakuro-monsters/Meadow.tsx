import {legendResearch,type LegendId} from './legendaryResearch'
import {fieldDashReactionMs,fieldReaction} from './fieldBehavior'
import {fieldBehaviorCopy} from './fieldBehaviorCopy'
import {advanceFieldMotion,fieldMotionPose,type ManualFieldMotion} from './continuousFieldMovement'
import React, {useEffect, useRef, useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import MonsterHero from './MonsterHero'
import ForestRidgeSketch from './ForestRidgeSketch'
import CraterSketch from './CraterSketch'
import RegionalAnnexSketch from './RegionalAnnexSketch'
import {regionalAnnexAt,regionalAnnexHasTree,regionalAnnexes,regionalAnnexWalkable,regionalPassageCell,type RegionalAnnex,type RegionalAnnexIndex} from './regionalAnnex'
import './regionalAnnex.css'
import {craterLinks,craterLinkAt,craterObservations,craterWalkable,craterMask,type CraterEntranceId,type CraterObservationId} from './craterAnnex'
import {ridgeWalkable,ridgeTrees,ridgeObservations,ridgeLinks,ridgeLinkAt,type AnnexEntranceId} from './forestAnnex'
import {openFieldRoutes,fieldRouteOpen,openFieldRouteAt,fieldBoundaryBlocks} from './openFieldRoutes'
import {fieldBoundary} from './openFieldRoutes'
import './openFieldControls.css'
import {schoolDoorwayOnStep,schoolDoorwaySites} from './schoolDoorways'
import {fieldNpcCast} from './fieldNpcCast'
import {facilityPenetration,facilityWalkEdge,rivalHall} from './fieldFacilities'
import {expeditionAnnex,habitatPlacement,hasHabitatFeature,type HabitatFeature} from './expansionEcology'
import {isLegacyFieldCell} from './fieldSpawns'
import {expansionTraits,type ExpansionId} from './expansionSpecies'
import {nearestHabitatClue,habitatClue} from './habitats'
import HabitatSignal from './HabitatSignal'
import MonstersStage3D from './MonstersStage3D'
import {LegendLandscape} from './LegendLandscape'
import type {LegendVisualId} from './legendCreature'
import {dielOrders,dielTarget,dielVisitor,type Wild,name,sweepSpots,relicPoint,runePoint,icePoint,thermalPoint,circuitPoint,cavePoint,gatePoint,volcanoOpen,type Save,type Region} from './biology'

type RidgeObservationId=(typeof ridgeObservations)[number]['id']
const ridgeTreePositions=ridgeTrees.map(([x,y])=>[x,y])

export const places={
 wing:[...dielOrders.wing.spot,'アヤバネ','Wing'],lantern:[...dielOrders.lantern.spot,'トウロウガ','Lantern'],chime:[...dielOrders.chime.spot,'ミナモベル','Chime'],
 lab:[...schoolDoorwaySites.lab,'生物室','Lab'],shop:[...schoolDoorwaySites.shop,'購買部','Store'],rival:[rivalHall.x,rivalHall.y,'ライバル交流館','Rival hall'],
 member:[11,7,'若葉部員','Member'],captain:[12,2,'若葉部長','Captain'],herbs:[7,8,'薬草','Herbs'],
 silk:[...sweepSpots.silk,'イトマユ','Silk'],aqua:[8,3,'アワヒレ','Aqua'],ember:[12,5,'ヒバナリ','Ember'],leaf:[5,8,'コノハネ','Leaf']
 ,trail:[1,5,'学園へ','School'],glint:[...sweepSpots.glint,'コモレッコ','Glint'],spore:[11,6,'キノコモリ','Spore']
 ,groveExit:[1,5,'森へ','Forest'],gate:[...gatePoint,'水門','Gates'],ripple:[...sweepSpots.ripple,'ツユオト','Ripple'],reed:[10,7,'アシブエ','Reed'],
 waterMember:[12,5,'水鏡部員','Mikagami member'],waterCaptain:[12,2,'水鏡部長','Mikagami captain'],
 waterExit:[1,5,'水鏡へ','River'],geode:[3,2,'イシツブ','Geode'],mole:[5,7,'ホリヒゲ','Mole'],
 cave:[...cavePoint,'洞窟','Cave'],mineMember:[11,7,'岩峰部員','Iwamine member'],mineCaptain:[12,2,'岩峰部長','Iwamine captain'],
 mineExit:[1,5,'岩峰へ','Mine'],spark:[4,2,'ピカリス','Spark'],coil:[11,7,'コイラ','Coil'],
 circuit:[...circuitPoint,'回路室','Circuit lab'],cityMember:[4,8,'雷明部員','Raimei member'],cityCaptain:[12,2,'雷明部長','Raimei captain'],
 cityExit:[1,5,'雷明へ','City'],spring:[4,3,'ユノユラ','Spring'],cinder:[10,4,'スミイモリ','Cinder'],
 thermal:[...thermalPoint,'観測所','Station'],volcanoMember:[11,8,'紅蓮部員','Guren member'],volcanoCaptain:[12,1,'紅蓮部長','Guren captain'],
 volcanoExit:[1,5,'紅蓮へ','Guren'],fluff:[3,2,'ユキマリ','Fluff'],floe:[8,7,'コオラッコ','Floe'],
 ice:[...icePoint,'氷の洞窟','Ice Cave'],snowMember:[11,6,'白銀部員','Shirogane member'],snowCaptain:[12,1,'白銀部長','Shirogane captain'],
 snowExit:[1,5,'白銀へ','Snow'],wisp:[4,2,'ホタルメ','Wisp'],veil:[9,7,'カゲフク','Veil'],
 runes:[...runePoint,'古代遺跡','Ruins'],starsMember:[12,5,'星詠み部員','Member'],starsCaptain:[11,1,'星詠み部長','Captain'],
 starsExit:[1,5,'星詠みへ','Stars'],scale:[3,7,'イワコロネ','Scale'],fang:[7,1,'ソラキバ','Fang'],
 relic:[...relicPoint,'星竜の遺跡','Star Ruins'],dragonMember:[11,7,'竜星部員','Member'],dragonCaptain:[12,2,'竜星部長','Captain']
} as const
export type Place=keyof typeof places
export const wild=(k:Place):k is Wild=>['aqua','silk','ember','leaf','glint','spore','ripple','reed','geode','mole','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'].includes(k)
type Pos={x:number;y:number}
const trees=[[0,0],[1,0],[4,0],[7,0],[10,0],[14,0],[0,4],[1,4],[6,4],[13,3],[14,4],[13,7],[13,8],[14,8],[0,9],[4,9],[8,9],[10,9],[14,9]]
const forestTrees=[...trees,[2,1],[3,2],[3,3],[3,4],[7,1],[8,1],[9,1],[8,2],[8,3],[5,6],[6,6],[6,7],[6,8],[9,7],[9,8],[11,2],[12,2],[13,2],[0,8],[1,8],[2,8],[3,8],[4,8],[11,9],[12,9]]
const waterTrees=[[0,0],[1,0],[2,0],[8,0],[10,0],[14,0],[0,2],[1,2],[2,2],[14,4],[0,7],[1,7],[7,7],[12,8],[13,8],[14,8],[3,9],[4,9]]
const ores=[[0,0],[1,0],[2,0],[3,0],[6,0],[7,0],[8,0],[9,0],[12,0],[14,1],[0,2],[1,2],[6,2],[7,2],[8,2],[10,3],[3,4],[4,4],[0,7],[1,7],[8,6],[9,6],[8,7],[9,7],[4,9],[5,9],[8,9],[12,9],[13,9],[14,9]]
const towers=[[0,1],[1,1],[2,1],[7,1],[8,1],[9,1],[14,1],[14,2],[0,3],[1,3],[7,3],[8,3],[9,3],[14,4],[0,7],[1,7],[6,7],[7,7],[8,7],[13,8],[14,8],[0,9],[1,9],[8,9],[9,9],[10,9]]
const basalt=[[0,0],[1,0],[3,0],[6,1],[7,1],[8,1],[6,2],[7,2],[8,2],[14,2],[0,3],[1,3],[8,4],[14,4],[2,7],[3,7],[4,7],[6,8],[7,8],[8,8],[0,9],[1,9],[8,9],[9,9],[14,9]]
const pines=[[0,0],[1,0],[3,0],[6,1],[7,1],[8,1],[14,2],[0,3],[1,3],[4,4],[5,4],[14,4],[2,7],[3,7],[4,7],[6,8],[7,8],[0,9],[1,9],[12,8],[13,8],[14,9]]
const moonTrees=[[0,0],[1,0],[4,0],[7,0],[8,0],[13,0],[1,2],[3,2],[6,2],[7,2],[13,2],[14,2],[4,4],[5,4],[10,4],[14,4],[1,7],[3,7],[4,7],[7,7],[11,7],[12,7],[0,9],[2,9],[6,9],[8,9],[12,9],[14,9]]
const spires=[[1,1],[2,1],[3,1],[0,3],[4,3],[5,3],[9,3],[10,3],[14,3],[0,7],[5,7],[6,7],[8,7],[9,7],[14,7],[2,9],[6,9],[10,9],[13,9]]
const regions:Record<Region,Place[]>={
 school:['lab','shop','rival','member','captain','herbs','silk','aqua','ember','leaf'],
 forest:['trail','glint','spore'],
 dragon:['starsExit','scale','fang','relic','dragonMember','dragonCaptain'],
 stars:['snowExit','wisp','veil','runes','starsMember','starsCaptain'],
 snow:['volcanoExit','fluff','floe','ice','snowMember','snowCaptain'],
 volcano:['cityExit','spring','cinder','thermal','volcanoMember','volcanoCaptain'],
 city:['mineExit','spark','coil','circuit','cityMember','cityCaptain'],
 mine:['waterExit','geode','mole','cave','mineMember','mineCaptain'],
 water:['groveExit','gate','ripple','reed','waterMember','waterCaptain'],
}
export function regionPoints(s:Save){
 const regular=regions[s.region].filter(k=>k!=='herbs'||!s.herbs)
 const guest=dielVisitor(s)
 if(guest)regular.push(guest)
 return regular
}
const treesFor=(region:Region)=>region==='dragon'?spires:region==='stars'?moonTrees:region==='snow'?pines:region==='volcano'?basalt:region==='city'?towers:region==='mine'?ores:region==='water'?waterTrees:region==='forest'?forestTrees:trees
const free=(x:number,y:number,region:Region,ridge=false,crater=false,regional?:RegionalAnnex)=>regional?regionalAnnexWalkable(regional,{x,y}):crater?craterWalkable({x,y}):ridge?ridgeWalkable({x,y}):x>=0&&x<15&&y>=0&&y<10&&
 !(region==='school'&&x===9&&y!==5&&y!==6)&&!(region==='water'&&(x===5||x===9)&&y!==5)&&
 !facilityPenetration(region,x,y)&&!treesFor(region).some(([a,b])=>x===a&&y===b)
export type MeadowWildSites=Readonly<Partial<Record<Wild,{x:number;y:number;revealed:boolean}|null>>>
function siteFor(k:Place,sites?:MeadowWildSites){
 const live=wild(k)?sites?.[k]:undefined
 if(live===null)return null
 return live??{x:places[k][0],y:places[k][1],revealed:true}
}
function distance(p:Pos,k:Place,sites?:MeadowWildSites){const q=siteFor(k,sites);return q?Math.hypot(p.x-q.x,p.y-q.y):Infinity}
function nearby(p:Pos,creature:boolean,s:Save,sites?:MeadowWildSites){
 // Research-only appearances never displace the original encounters.
 return regionPoints(s).filter(k=>!dielTarget(k)&&wild(k)===creature&&distance(p,k,sites)<=1.5).sort((a,b)=>distance(p,a,sites)-distance(p,b,sites))[0]
}
function route(from:Pos,to:Pos,region:Region,ridge=false,crater=false,blocked?:(x:number,y:number)=>boolean,regional?:RegionalAnnex){
 const queue=[{x:from.x,y:from.y,path:[] as Pos[]}],seen=new Set([from.x+15*from.y])
 for(const p of queue){
  if(p.x===to.x&&p.y===to.y)return p.path
  for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
   const x=p.x+dx,y=p.y+dy,key=x+y*15
   if(free(x,y,region,ridge,crater,regional)&&!blocked?.(x,y)&&(regional||ridge||crater||facilityWalkEdge(region,p,{x,y}))&&!seen.has(key)){seen.add(key);queue.push({x,y,path:[...p.path,{x,y}]})}
  }
 }
 return []
}
function expeditionPathBlocked(s:Save,x:number,y:number){
 const side=regionalAnnexAt(s.region,s.regionalAnnex)
 const match=({x:a,y:b}:Pos)=>a===x&&b===y
 if(side)return match(side.exit)
 return openFieldRoutes(s.region).some(link=>match(link.exit))||
  regionalAnnexes(s.region).some(link=>match(link.mainExit))||
  s.region==='forest'&&!!ridgeLinkAt('main',{x,y})||
  s.region==='volcano'&&!!craterLinkAt('main',{x,y})
}
export function meadowHabitatField(s:Save){
 const annex=regionalAnnexAt(s.region,s.regionalAnnex)
 const region=s.region
 const objects=new Set(treesFor(region).map(([x,y])=>x+','+y))
 const named=new Set(regions[region].filter(p=>/captain|lab|shop|cave|circuit|rune|relic|ice|thermal|rival/i.test(p)).map(p=>places[p][0]+','+places[p][1]))
 const grid=Array.from({length:10},(_,y)=>Array.from({length:15},(_,x)=>{
  const tile=annex?.mask[y]?.[x],features:HabitatFeature[]=[]
  const key=x+','+y
  if(annex){
   if(tile==='~'){
    if(region==='volcano')features.push('warm','water')
    else features.push('slow-water','water')
   }else if(tile==='#'){
    features.push('rock')
    // Match the seeded vegetation rule of the regional annex renderer.
    if(regionalAnnexHasTree(annex,x,y))features.push('wood','shade')
   }else if(tile==='.')features.push('open')
   if(x===annex.feature.x&&y===annex.feature.y){
    if(region==='city'||region==='stars'||region==='dragon'||region==='school'||region==='mine')features.push('structure')
    if(region==='forest'||region==='snow')features.push('wood','shade')
    if(region==='volcano')features.push('warm')
   }
  }else{
   if(objects.has(key)){
    if(region==='city')features.push('structure')
    else if(region==='mine'||region==='volcano'||region==='dragon')features.push('rock','shade')
    else features.push('wood','shade')
   }
   if(named.has(key))features.push('structure')
   // The two channels in Mikagami are physically blocked by the same water
   // tiles used by the movement solver. The center bridges remain dry.
   if((region==='water'&&(x===5||x===9)&&y!==5)||(region==='school'&&x===9&&y!==5&&y!==6)||(region==='snow'&&y===(x<9?6:7))||(region==='dragon'&&(x===6||x===7||x===8)&&y!==5)){
    hasHabitatFeature(features,'water')
    if(region!=='water'||x===5)hasHabitatFeature(features,'slow-water')
   }
   if(region==='volcano'&&((x>=5&&x<=9&&y<=2)||(x>=3&&x<=5&&y>=2&&y<=4)))features.push('warm')
   if(!features.length)features.push('open')
  }
  return features
 }))
 const from=annex?.arrival??{x:region==='school'?4:2,y:5}
 const blocked=(x:number,y:number)=>expeditionPathBlocked(s,x,y)
 return {width:15,height:10,at:(x:number,y:number)=>grid[y]?.[x]??[],allow:(plot:Pos)=>
  (plot.x!==from.x||plot.y!==from.y)&&!blocked(plot.x,plot.y)&&free(plot.x,plot.y,region,false,false,annex)&&
  (annex?plot.x!==annex.feature.x||plot.y!==annex.feature.y:!isLegacyFieldCell(region,plot.x,plot.y)&&!regions[region].some(k=>places[k][0]===plot.x&&places[k][1]===plot.y))&&
  route(from,plot,region,false,false,blocked,annex).length>0}
}
export function meadowExpeditionPlacement(s:Save,id:ExpansionId,variation:number,natural=false){
 const traits=expansionTraits(id)
 if(traits?.stage!==1||traits.region!==s.region||expeditionAnnex(s.region,id)!==s.regionalAnnex)return
 return habitatPlacement(id,variation,meadowHabitatField(s),natural?undefined:s.diel?.time)
}
export function meadowExpeditionSite(s:Save,id:ExpansionId,variation:number){
 return meadowExpeditionPlacement(s,id,variation)?.approach
}
const at=(x:number,y:number)=>({left:(x+.5)/15*100+'%',top:(y+.5)/10*100+'%'})
// No render module is requested on the ordinary route. The board, route
// finder, and interactions stay mounted even while the view is loading.
const ForestStage=React.lazy(()=>import('./ForestStage'))
class ViewBoundary extends React.Component<{fail:()=>void;children:React.ReactNode}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){this.props.fail()}
 render(){return this.state.failed?null:this.props.children}
}
const riverSites={gate:[places.gate[0],places.gate[1]],school:[places.waterCaptain[0],places.waterCaptain[1]],slow:[places.ripple[0],places.ripple[1]],rapid:[places.reed[0],places.reed[1]],exit:[places.groveExit[0],places.groveExit[1]]} as const
const campusSites={rival:[places.rival[0],places.rival[1]],school:[places.captain[0],places.captain[1]],lab:[places.lab[0],places.lab[1]],shop:[places.shop[0],places.shop[1]],silk:[places.silk[0],places.silk[1]],herbs:[places.herbs[0],places.herbs[1]],leaf:[places.leaf[0],places.leaf[1]]} as const
const mineSites={cave:[places.cave[0],places.cave[1]],school:[places.mineCaptain[0],places.mineCaptain[1]],geode:[places.geode[0],places.geode[1]],mole:[places.mole[0],places.mole[1]],exit:[places.waterExit[0],places.waterExit[1]]} as const
const fieldResearchDoorways={circuit:circuitPoint,thermal:thermalPoint}
const citySites={circuit:[places.circuit[0],places.circuit[1]],school:[places.cityCaptain[0],places.cityCaptain[1]],spark:[places.spark[0],places.spark[1]],coil:[places.coil[0],places.coil[1]],exit:[places.mineExit[0],places.mineExit[1]]} as const
const volcanoSites={thermal:[places.thermal[0],places.thermal[1]],school:[places.volcanoCaptain[0],places.volcanoCaptain[1]],spring:[places.spring[0],places.spring[1]],cinder:[places.cinder[0],places.cinder[1]],exit:[places.cityExit[0],places.cityExit[1]]} as const
const snowSites={cave:[places.ice[0],places.ice[1]],school:[places.snowCaptain[0],places.snowCaptain[1]],fluff:[places.fluff[0],places.fluff[1]],floe:[places.floe[0],places.floe[1]],exit:[places.volcanoExit[0],places.volcanoExit[1]]} as const
const starSites={runes:[places.runes[0],places.runes[1]],school:[places.starsCaptain[0],places.starsCaptain[1]],wisp:[places.wisp[0],places.wisp[1]],veil:[places.veil[0],places.veil[1]],exit:[places.snowExit[0],places.snowExit[1]]} as const
const dragonSites={relic:[places.relic[0],places.relic[1]],school:[places.dragonCaptain[0],places.dragonCaptain[1]],scale:[places.scale[0],places.scale[1]],fang:[places.fang[0],places.fang[1]],exit:[places.starsExit[0],places.starsExit[1]]} as const
export function forestActors(s:Save,sites?:MeadowWildSites){
 if(s.region!=='forest'&&s.region!=='water'&&s.region!=='school'&&s.region!=='mine'&&s.region!=='city'&&s.region!=='volcano'&&s.region!=='snow'&&s.region!=='stars'&&s.region!=='dragon')return []
 return regionPoints(s).flatMap(k=>{
  if(k!=='spore'&&k!=='glint'&&k!=='lantern'&&k!=='ripple'&&k!=='reed'&&k!=='chime'&&k!=='silk'&&k!=='wing'&&k!=='ember'&&k!=='leaf'&&k!=='aqua'&&k!=='geode'&&k!=='mole'&&k!=='spark'&&k!=='coil'&&k!=='spring'&&k!=='cinder'&&k!=='fluff'&&k!=='floe'&&k!=='wisp'&&k!=='veil'&&k!=='scale'&&k!=='fang')return []
  const site=siteFor(k,sites)
  return site?.revealed?[{id:k,x:site.x,y:site.y,near:distance(s,k,sites)<=2.5}]:[]
 })
}
type BattleView=import('./ForestStage').ForestBattleView
type Props={expedition?:{id:ExpansionId|LegendId;revealed:boolean;variation:number;natural?:boolean};expeditionAction?:(action:'reveal'|'observe'|'battle')=>void;followRegional?:(id:RegionalAnnexIndex)=>boolean;followCrater?:(id:CraterEntranceId)=>boolean;inspectCrater?:(id:CraterObservationId)=>boolean;followRidge?:(id:AnnexEntranceId)=>boolean;inspectRidge?:(id:RidgeObservationId)=>boolean;followRoute?:(id:ReturnType<typeof openFieldRoutes>[number]['id'])=>boolean;wildSites?:MeadowWildSites;discoverWild?:(id:Wild)=>void;suspended?:boolean;battleView?:BattleView;storyTarget?:Place;forestView?:boolean;toggleForest?:()=>void;fallback?:()=>void;on3DReady?:(ready:boolean)=>void;s:Save;move:(p:Pos)=>void;visit:(k:Place|undefined,net:boolean,observe?:boolean,battle?:boolean)=>void;menu:()=>void;map:()=>void;rotate:()=>void;english:boolean}
const Scenery=React.memo(function Scenery({region,open}:{region:Region;open:boolean}){
 return <svg className="gm-land" viewBox="0 0 750 500" preserveAspectRatio="none" aria-hidden="true">
 <defs>
  <pattern id="gm-lawn" width="91" height="77" patternUnits="userSpaceOnUse">
   <rect width="91" height="77" fill="#a6d774"/><path d="M9 24l6 6 5-11m47 46 3 4 5-8" fill="none" stroke="#7eb95d" strokeWidth="3"/>
   <circle cx="41" cy="58" r="3" fill="#fff7bb"/><circle cx="46" cy="50" r="2" fill="#fff"/>
  </pattern>
  <g id="gm-spire">
  <path d="M-19 5V-24L-4 -38L15 -29L19 5Z" fill="#81676d"/>
  <path d="M-19 -23L-4 -38L15 -29L2 -18Z" fill="#f2d5a6"/>
  <path d="M-15 -13L1 -8L17 -15" fill="none" stroke="#f9b860" strokeWidth="6"/>
 </g>
 <g id="gm-twilight">
  <path d="M-6 6L-2 -24H8L5 6Z" fill="#3a234d"/>
  <path d="M-24 -11Q-37 -34 0 -49Q33 -34 23 -10L2 -4Z" fill="#9158ae" stroke="#574084" strokeWidth="4"/>
  <path d="M-9 -37L-3 -29L-9 -21L-15 -29Z" fill="#c0ffe9"/>
 </g>
 <g id="gm-pine">
  <path d="M-5 6V-11H5V6Z" fill="#3d5c71"/>
  <path d="M0 -49L23 -4H-23Z" fill="#2c737c"/>
  <path d="M0 -49L17 -19L4 -21L0 -17L-6 -23L-17 -20Z" fill="#fffdf6"/>
 </g>
 <g id="gm-scorched">
  <path d="M-24 7L-27 -14L-12 -37L13 -27L22 -8L19 7Z" fill="#402f43"/>
  <path d="M-27 -14L-12 -37L13 -27L2 -12Z" fill="#77505b"/>
  <path d="M-16 -32L-3 -20L-8 -10L11 2" stroke="#ef7c47" strokeWidth="4" fill="none"/>
 </g>
 <g id="gm-tower">
  <rect x="-25" y="-58" width="50" height="60" fill="#203753" rx="4"/>
  <path d="M-25 -56L-17 -64H18L25 -56Z" fill="#79a8bd"/>
  <path d="M-16 -49H14M-16 -37H14M-16 -25H14M-16 -13H14" stroke="#59bcc1" strokeDasharray="6 6" strokeWidth="6"/>
  <path d="M-16 -49H-10M-4 -25H2M8 -37H14" stroke="#ffe598" strokeWidth="6"/>
 </g>
 <g id="gm-ore">
  <ellipse rx="27" ry="10" fill="#3d3344" opacity=".6"/>
  <path d="M-28 0L-22 -31L-7 -42L18 -39L26 -23L24 0L5 6Z" fill="#5c4859"/>
  <path d="M-25 -20L-6 -42L18 -39L12 -21L-8 -14Z" fill="#a27468"/>
  <path d="M-12 -7L-17 -29L-8 -40L2 -28L0 -8Z" fill="#f0b548"/>
  <path d="M-17 -29L-8 -40L-6 -12Z" fill="#ffe797"/>
 </g>
 <g id="gm-tree"><ellipse cy="9" rx="29" ry="14" fill="#52753b" opacity=".4"/><rect x="-7" y="-34" width="14" height="47" rx="5" fill="#83533e"/>
  <circle cy="-20" r="31" fill="#216954"/><circle cy="-28" r="30" fill="#328962"/><circle cx="-6" cy="-35" r="20" fill="#56ac60"/><ellipse cx="-11" cy="-44" rx="9" ry="5" fill="#93d968"/></g>
  <g id="gm-school"><rect x="-54" y="-47" width="108" height="64" rx="6" fill="#9e7850"/><rect x="-54" y="-56" width="108" height="66" rx="5" fill="#fff1cf"/>
  <path d="M-63 -42h126l-16-33h-94z" fill="#be5d41"/><path d="M-63 -42h126M-51 -18h102" strokeWidth="5" stroke="#773d3e"/>
  {[-44,-25,12,31].map(x=><rect key={x} x={x} y="-35" width="13" height="14" rx="2" fill="#658f9d"/>)}<rect x="-12" y="-13" width="24" height="23" fill="#50434c"/>
  <circle r="13" cy="-61" fill="#fff" stroke="#c89b69" strokeWidth="3"/><path d="M0 -69v8l5 3" stroke="#344754" strokeWidth="3" fill="none"/></g>
 </defs>
 <rect width="750" height="500" fill="url(#gm-lawn)"/>
 {region==='dragon'?<>
  <rect width="750" height="500" fill="#81bfd6"/>
  {[1,2,3,4,5,6,7,8].map(i=><ellipse key={i} cx={i*229%740} cy={i*87%480} rx="92" ry="32" fill="white" opacity=".7"/>)}
  <path d="M0 203H248V18H475L492 150H750V441L450 416L233 472L0 410Z" fill="#758584"/>
  <path d="M0 193H261V12H460L478 120H733V402L451 386L233 450L0 391Z" fill="#8eac72"/>
  <path d="M375 0V465M343 0V465M405 0V465" stroke="#357eb1" strokeWidth="22"/>
  <path d="M75 275H623V125M175 275V375M575 275V375M375 55H440V275" fill="none" stroke="#f6d99e" strokeWidth="44" strokeLinecap="round"/>
  <path d="M296 275V189H452V275M270 235H477" fill="none" stroke="#81594a" strokeWidth="22"/>
  <circle cx="374" cy="224" r="37" fill={open?'#ffe375':'#887989'} stroke="#663f46" strokeWidth="6"/>
  <path d="M374 195L398 247L345 215H405L352 247Z" fill="#fffad5"/>
  <path d="M46 280v-48h54l12 10-12 10H46" fill="#7466b4" stroke="#523b71" strokeWidth="4"/>
  <use href="#gm-school" x="625" y="125"/>
 </>:region==='stars'?<>
  <rect width="750" height="500" fill="#2f345a"/>
  <circle cx="375" cy="225" r="154" fill="#433869" stroke="#665684" strokeWidth="8"/>
  <path d="M0 386Q250 500 405 406T780 368V496H0Z" fill="#316878"/>
  <path d="M75 275H150L225 180V125M150 275H375V225M375 275H625M475 275V375M575 275V75" fill="none" stroke="#7d6e99" strokeWidth="41" strokeLinecap="round"/>
  <g stroke={open?'#ffdd7d':'#bbabc9'} strokeWidth="6">
   <circle cx="375" cy="214" r="69" fill="#2d284c"/>
   <path d="M375 151L412 263L316 194H434L338 263Z" fill="none"/>
  </g>
  <path d="M290 210V141H310V210M443 213V141H462V213" fill="#a99bcd" stroke="#302444" strokeWidth="4"/>
  <path d="M46 280v-48h54l12 10-12 10H46" fill="#80cfeb" stroke="#d8e9ff" strokeWidth="4"/>
  {Array.from({length:38},(_,i)=><circle key={i} cx={i*173%749} cy={i*i*173%493} r={i%3+1.5} fill="#fbe7a8"/>)}
  <use href="#gm-school" x="575" y="75"/>
 </>:region==='snow'?<>
  <rect width="750" height="500" fill="#bddeee"/>
  <path d="M0 0H750V197L585 131L491 182L373 103L208 141L154 100L0 207Z" fill="#9cbdd8"/>
  <path d="M199 129L323 4L346 26L386 4L524 145L466 126L390 146L361 121L307 152Z" fill="#779cbc"/>
  <path d="M257 74L323 4L346 26L386 4L453 72L375 45L329 68L327 47Z" fill="#f7feff"/>
  <path d="M-9 305Q107 333 231 329T398 407Q467 461 556 373T780 357" fill="none" stroke="#3488ad" strokeWidth="44"/>
  <path d="M-9 305Q107 333 231 329T398 407Q467 461 556 373T780 357" fill="none" stroke="#83d5de" strokeWidth="6" strokeDasharray="26 16"/>
  <path d="M75 275H625V75M175 275V125M375 275V175M575 275V325M425 275V375" fill="none" stroke="white" strokeWidth="41" strokeLinecap="round"/>
  <path d="M284 180L304 117L333 95L394 90L447 133L464 180Z" fill="#72b4dc" stroke="#dffbff" strokeWidth="9"/>
  <path d="M334 181Q375 53 418 181" fill={open?'#2f8986':'#274971'}/>
  <path d="M327 102L336 139L353 98L365 132L378 96L389 146L408 106" fill="#dffbff"/>
  <path d="M46 280v-48h54l12 10-12 10H46" fill="#ef9249" stroke="#90452c" strokeWidth="4"/>
  <use href="#gm-school" x="625" y="75"/>
 </>:region==='volcano'?<>
  <rect width="750" height="500" fill="#a95546"/>
  <path d="M0 0H310L240 81L277 277L197 398L0 488Z" fill="#cc8a63"/>
  <path d="M243 150L320 10H422L515 150Z" fill="#5c3b50"/>
  <path d="M321 10L350 109L367 51L389 71L390 94L418 10Z" fill="#ff7844"/>
  <ellipse cx="371" cy="13" rx="52" ry="10" fill="#ffd25c"/>
  <path d="M75 275H625V75M225 275V175M375 275V325M575 275V425M525 275V225" fill="none" stroke="#edb572" strokeWidth="42" strokeLinecap="round"/>
  <ellipse cx="202" cy="175" rx="94" ry="40" fill="#62bcbe" stroke="#715268" strokeWidth="10"/>
  <ellipse cx="206" cy="173" rx="74" ry="29" fill="#8bd6c6"/>
  {[140,180,216].map(x=><path key={x} d={'M'+x+' 152q-24 -20 0 -46t0 -34'} stroke="#fff8db" opacity=".75" strokeWidth="6" fill="none" strokeLinecap="round"/>)}
  <path d="M320 329V290Q375 206 430 290V329Z" fill="#efe0c1" stroke="#704551" strokeWidth="8"/>
  <path d="M320 290H430M375 287L401 235" stroke="#4f4256" strokeWidth="13"/>
  <circle cx="375" cy="286" r="17" fill={open?'#8fd89b':'#da653e'}/>
  <path d="M46 280v-48h54l12 10-12 10H46" fill="#7ce4e2" stroke="#75473e" strokeWidth="4"/>
  <use href="#gm-school" x="625" y="75"/>
 </>:region==='city'?<>
  <rect width="750" height="500" fill="#466d88"/>
  <path d="M0 275H750M225 0V500M625 0V275M525 275V500M225 375H625M225 125H625" stroke="#293d59" strokeWidth="49" fill="none"/>
  <path d="M0 275H750M225 0V500M625 0V275M525 275V500M225 375H625M225 125H625" stroke="#cbd8ed" strokeWidth="3" strokeDasharray="19 12" fill="none"/>
  <path d="M71 254H203V101H250V250H501V351H584" stroke={open?'#ffe95c':'#68e1df'} strokeWidth="6" fill="none"/>
  <path d="M53 283V224H103L118 238L103 252H53" stroke="#334153" strokeWidth="4" fill="#ffa667"/>
  <g transform="translate(375 260)">
   <rect x="-57" y="-55" width="114" height="73" rx="10" fill="#112d54" stroke="#68e1df" strokeWidth="3"/>
   <circle cy="-24" r="29" fill={open?'#ffe47e':'#b0ebea'}/>
   <path d="M5 -47L-14 -20H-3L-7 -1L15 -29H4Z" fill="#223264"/>
  </g>
  <use href="#gm-school" x="625" y="124"/>
  <path d="M674 96V32M660 80L674 54L688 80" stroke="#23374c" strokeWidth="5" fill="none"/>
  <circle cx="674" cy="29" r="6" fill="#ffbe72"/>
 </>:region==='mine'?<>
  <rect width="750" height="500" fill="#82636a"/>
  {[0,55,113,275,333,395,462].map(y=><path key={y} d={'M-5 '+y+'q125 51 250 10t250 3 260 -23'} stroke="#c48c67" strokeWidth="10" opacity=".32" fill="none"/>)}
  <path d="M75 275H625V125M175 275V125M275 275V375M375 275V225M575 275V375" stroke="#c88c64" fill="none" strokeWidth="50" strokeLinecap="round"/>
  <path d="M70 275H630" stroke="#614955" strokeWidth="35" strokeDasharray="9 17"/>
  <path d="M67 265H640M67 285H640" stroke="#e3bcc0" strokeWidth="5"/>
  <path d="M300 236l10-65 25-21 68-8 32 32 15 62z" fill="#413444"/>
  <path d="M343 236v-50h64v50" stroke="#c27b47" strokeWidth="12" fill={open?'#82eee0':'#201e31'}/>
  <path d="M319 180h113" stroke="#ffcc7a" strokeWidth="8"/>
  {[326,424].map(x=><circle key={x} cx={x} cy="199" r="6" fill="#fff187"/>)}
  <use href="#gm-school" x="625" y="124"/>
  <path d="M46 280v-48h54l12 10-12 10H46" fill="#89e0ee" stroke="#75473e" strokeWidth="4"/>
 </>:region==='water'?<>
 <rect width="750" height="500" fill="#489d9d" opacity=".36"/>
 <path d="M75 275H625V125M225 275V125M525 275V375" fill="none" stroke="#ead7a3" strokeWidth="43" strokeLinecap="round"/>
 {[275,475].map((cx,i)=><g key={cx}>
  <path d={'M'+cx+' 0V500'} stroke="#efead7" strokeWidth="65" fill="none"/>
  <path d={'M'+cx+' 0V500'} stroke={i?'#2784b9':'#46baba'} strokeWidth="51" fill="none"/>
  {Array.from({length:12},(_,k)=>i?<path key={k} d={'M'+(cx-16)+' '+(k*42)+'l14 16 17-16m-31 10 14 16 17-16'} stroke="#8bd8ef" strokeWidth="4" fill="none"/>:
   <ellipse key={k} cx={cx+7*(k%2?1:-1)} cy={k*42+10} rx="13" ry="6" fill="none" stroke="#9cf7e6" strokeWidth="3"/>)}
  {Array.from({length:6},(_,k)=><rect key={k} x={cx-36+k*12} y={250} width="12" height="50" rx="3" fill="#d89a54" stroke="#86583e" strokeWidth="2"/>)}
 </g>)}
 <g transform="translate(375 238)">
 <rect x="-45" y="-54" width="90" height="62" fill="#315a75" rx="6"/>
 <rect x="-33" y="-48" width="66" height="56" fill={open?'#39bad1':'#8dabb3'}/>
 <path d="M-35 -37h70m-70 11h70m-70 11h70" stroke={open?'#83f3f7':'#637a82'} strokeWidth="4"/>
 <circle cy="-56" r="24" stroke="#ebc254" strokeWidth="8" fill="#375f6a"/>
 <path d={open?'M-14 -56l9 9 19-20':'M0 -78v44m-21-22h42'} stroke="#ffe78f" strokeWidth="7" fill="none"/></g>
 <use href="#gm-school" x="625" y="125"/>
 <g transform="translate(75 245)"><path d="M0 0v38" stroke="#70442f" strokeWidth="9"/><path d="M-30 0l14-14H26V14H-16Z" fill="#ffe4a5" stroke="#82503b" strokeWidth="4"/></g>
 </>:region==='forest'?<><rect width="750" height="500" fill="#16574a" opacity=".5"/>
 <path d="M60 270Q218 312 264 216T391 160Q423 219 508 217T580 311" fill="none" stroke="#b99862" strokeWidth="54" strokeLinecap="round"/>
 <path d="M60 270Q218 312 264 216T391 160Q423 219 508 217T580 311" fill="none" stroke="#ddbe83" strokeWidth="41" strokeLinecap="round"/>
 <g fill="#e1fc77">{Array.from({length:39},(_,i)=><circle key={i} cx={i*137%718+12} cy={i*47%470+14} r={1+i%3}/>)}</g>
 <g transform="translate(55 250)"><rect x="-7" y="-28" width="14" height="65" fill="#7a543e"/><path d="M-42 -23L-24 -39H30V-7H-24Z" fill="#ffdea0" stroke="#725037" strokeWidth="5"/></g>
 </>:<>
 <path d="M471 -30C462 115 492 161 474 244S471 439 489 539" stroke="#f2dd9b"  strokeWidth="70" fill="none"/>
 <path d="M471 -30C462 115 492 161 474 244S471 439 489 539" stroke="#48b9ce" strokeWidth="54" fill="none"/>
 {Array.from({length:12},(_,i)=><path key={i} d={'M'+(459+i%3*7)+' '+i*43+'q9 5 19 0'} stroke="#8edfe5" strokeWidth="3" fill="none"/>)}
 <path d="M125 125v300M125 275H625V125M325 125v150M625 275l-50 100" stroke="#e9c987" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
 <g stroke="#734f3e" strokeWidth="3">{Array.from({length:7},(_,i)=><rect key={i} x={423+i*15} y="251" width="15" height="97" fill="#da9959" rx="3"/>)}</g>
 <use href="#gm-school" x="125" y="125"/><use href="#gm-school" x="625" y="125"/>
 <rect x="283" y="75" width="84" height="59" fill="#ffe9b6"/><rect x="294" y="90" width="60" height="39" fill="#534039"/>
 {Array.from({length:7},(_,i)=><rect key={i} x={277+14*i} y="62" width="14" height="35" rx="5" fill={i%2?'#fc7a52':'#fff6de'}/>)}
 </>}
 {treesFor(region).map(([x,y])=><use key={x+'-'+y} x={x*50+25} y={y*50+35} href={region==='dragon'?'#gm-spire':region==='stars'?'#gm-twilight':region==='snow'?'#gm-pine':region==='volcano'?'#gm-scorched':region==='city'?'#gm-tower':region==='mine'?'#gm-ore':'#gm-tree'}/>)}
 </svg>
})
const fieldAreaKey=(s:Save)=>s.region+':'+(s.regionalAnnex!==undefined?'expedition-'+s.regionalAnnex:s.forestArea??s.volcanoArea??'main')

export default function Meadow(props:Props){
 const {s,english}=props
 const ridge=s.region==='forest'&&s.forestArea==='ridge'
 const crater=s.region==='volcano'&&s.volcanoArea==='crater'
 const regional=regionalAnnexAt(s.region,s.regionalAnnex)
 const annex=ridge||crater||!!regional
 const passages=props.followRegional&&!ridge&&!crater?(regional?[regional]:regionalAnnexes(s.region)):[]
 const craterRoutes=!regional&&s.region==='volcano'&&volcanoOpen(s)?craterLinks:[]
 const localPoints=annex?[]:regionPoints(s)
 const chosen=!ridge&&!crater||props.expedition?.natural?props.expedition:undefined
 const legendary=chosen?legendResearch(chosen.id):undefined
 const targetAnnex=chosen?(legendary?.annex??expeditionAnnex(s.region,chosen.id)):undefined
 const expedition=targetAnnex===s.regionalAnnex?chosen:undefined
 const trailGate=fieldBoundary(s)?.locked
 const expeditionPassage=chosen&&!expedition?(regional??regionalAnnexAt(s.region,targetAnnex)):undefined
 const ecologyPlacement=React.useMemo(()=>{
  if(!expedition||legendary)return
  if(expedition.natural&&(ridge||crater)){
   const near=(expedition.variation%2===0)
   const approach=ridge?(near?{x:5,y:2}:{x:9,y:5}):(near?{x:4,y:3}:{x:10,y:6})
   const source=ridge?(near?{x:6,y:1}:{x:9,y:4}):(near?{x:5,y:3}:{x:9,y:6})
   return {approach,visual:{x:approach.x+(source.x-approach.x)*.24,y:approach.y+(source.y-approach.y)*.24},source,feature:(ridge?'wood':'warm') as HabitatFeature,score:100}
  }
  return meadowExpeditionPlacement(s,expedition.id as ExpansionId,expedition.variation,expedition.natural)
 },[s.region,expedition?.id,expedition?.variation,expedition?.natural,s.diel?.time,s.regionalAnnex,trailGate,ridge,crater])
 const trailSite=expedition&&legendary&&regional?regional.habitatSlots[legendary.site]:ecologyPlacement?.approach
 const trailVisual=ecologyPlacement?.visual??trailSite
 const activeExpedition=useRef({expedition,trailSite})
 activeExpedition.current={expedition,trailSite}
 function discoverTrail(position:Pos){
  const currentTrack=activeExpedition.current
  const tile=currentTrack.trailSite
  if(!latest.current.suspended&&currentTrack.expedition&&!currentTrack.expedition.revealed&&tile&&Math.hypot(position.x-tile.x,position.y-tile.y)<=1.55){
   latest.current.expeditionAction?.('reveal')
  }
 }
 useEffect(()=>{discoverTrail(s)},[s.x,s.y,expedition?.id,expedition?.revealed,trailSite,props.suspended])
 const ridgeRoutes=!regional&&s.region==='forest'?ridgeLinks:[]
 const t=(ja:string,en:string)=>english?en:ja
 const latest=useRef(props);latest.current=props
 const pos=useRef<Pos>({x:s.x,y:s.y}),stick=useRef([0,0]),keys=useRef(new Set<string>())
 const supports3d=s.region==='forest'||s.region==='water'||s.region==='school'||s.region==='mine'||s.region==='city'||s.region==='volcano'||s.region==='snow'||s.region==='stars'||s.region==='dragon'
 const enabled=!!props.forestView&&supports3d
 const [ready,setReady]=useState(false)
 const onReady=React.useCallback(()=>setReady(true),[])
 const onFailure=React.useCallback(()=>{
  setReady(false)
  latest.current.fallback?.()
 },[])
 useEffect(()=>{
  if(!enabled){setReady(false);return}
  if(ready)return
  const timeout=window.setTimeout(onFailure,12000)
  return ()=>window.clearTimeout(timeout)
 },[enabled,ready,onFailure])
 const walk3d=enabled&&ready
 const report3dReady=props.on3DReady
 React.useLayoutEffect(()=>{
  report3dReady?.(walk3d)
  return ()=>report3dReady?.(false)
 },[report3dReady,walk3d])
 const immersive=enabled&&(s.region==='school'||s.region==='forest'||s.region==='water'||s.region==='mine'||s.region==='city'||s.region==='volcano'||s.region==='snow'||s.region==='stars'||s.region==='dragon')
 const openExplore=immersive&&ready&&!props.suspended&&!props.battleView
 const routeExplore=walk3d&&!props.suspended&&!props.battleView
 const boundary=immersive&&!annex?fieldBoundary(s):undefined
 const approach=boundary?.locked&&Math.hypot(s.x-boundary.route.exit.x,s.y-boundary.route.exit.y)<=1.5?boundary:undefined
 const [look,setLook]=useState({yaw:0,pitch:0}),[miniOpen,showMini]=useState(false)
 const camera=useRef({active:false,routes:false});camera.current={active:openExplore,routes:routeExplore}
 const fieldLook=useRef(look),lookHudTime=useRef(0)
 const pickRef=useRef<((clientX:number,clientY:number)=>Pos|null)|null>(null)
 const drag=useRef<{id:number;x:number;y:number;ax:number;ay:number;moved:boolean}|null>(null)
 const [cameraKnob,setCameraKnob]=useState<readonly [number,number]>([0,0])
 const lookStick=useRef<{pointer:number|null;x:number;y:number}>({pointer:null,x:0,y:0})
 const setCameraLook=(next:typeof look,now?:number)=>{
  // The canvas and the movement integrator read the same live view, even
  // when React has not committed the HUD update for that frame yet.
  fieldLook.current=next
  wakeField.current?.()
  if(now===undefined||now-lookHudTime.current>=80){
   lookHudTime.current=now??performance.now()
   setLook(next)
  }
 }
 const adjustLook=(x:number,y:number,now?:number)=>{
  const old=fieldLook.current
  const next={yaw:(old.yaw+x)%(2*Math.PI),pitch:Math.max(-.16,Math.min(.4,old.pitch+y))}
  if(old.yaw!==next.yaw||old.pitch!==next.pitch)setCameraLook(next,now)
 }
 const clearLookStick=()=>{
  if(lookStick.current.pointer===null)return
  lookStick.current={pointer:null,x:0,y:0};setCameraKnob([0,0]);setLook(fieldLook.current)
 }
 React.useLayoutEffect(()=>{if(!openExplore||miniOpen)clearLookStick()},[openExplore,miniOpen])
 const links=routeExplore&&!annex?openFieldRoutes(s.region).filter(link=>fieldRouteOpen(s,link)):[]

 const doorwayStep=useRef<Parameters<typeof schoolDoorwayOnStep>[0]>(undefined)
 React.useLayoutEffect(()=>{
  const here={x:s.x,y:s.y,region:s.region,active:openExplore&&!annex}
  const entrance=schoolDoorwayOnStep(doorwayStep.current,here,fieldResearchDoorways)
  doorwayStep.current=here
  if(entrance)latest.current.visit(entrance,false)
 },[s.x,s.y,s.region,openExplore,annex])
 const [openClue,setOpenClue]=useState<Wild|undefined>()
 const nearbyClue=props.suspended||annex?undefined:nearestHabitatClue(s)
 const clue=nearbyClue?habitatClue(nearbyClue.id,t):undefined
 useEffect(()=>{if(openClue&&openClue!==nearbyClue?.id)setOpenClue(undefined)},[openClue,nearbyClue?.id])
 const walker=s.walk===undefined?undefined:s.roster[s.walk]
 const arrival=useRef<string|null>(null)
 const manual=useRef<ManualFieldMotion|null>(null),wakeField=useRef<(()=>void)|null>(null)
 const syncInput=useRef<(()=>void)|null>(null),gateDeparture=useRef<Pos|null>(null)
 const areaKey=fieldAreaKey(s)
 function startTrail(){
  // A new area has no previous footprints. Avoid starting the companion
  // directly on an encounter or beyond the edge of the map.
  const around=[[-1,0],[0,1],[1,0],[0,-1]].map(([dx,dy])=>({x:s.x+dx,y:s.y+dy}))
  return around.find(p=>free(p.x,p.y,s.region,ridge,crater,regional)&&!localPoints.some(k=>distance(p,k,props.wildSites)===0))??around.find(p=>free(p.x,p.y,s.region,ridge,crater,regional))??{x:s.x,y:s.y}
 }
 const [trail,follow]=useState(startTrail)
 const [motion,setMotion]=useState({dx:0,dy:1,moving:false,stepMs:136}),[knob,setKnob]=useState([0,0])
 const [dashReaction,setDashReaction]=useState(false)
 const path=useRef<{steps:Pos[];goal?:Place;ridgeGoal?:RidgeObservationId;craterGoal?:CraterObservationId}>({steps:[]})
 const [ridgeNote,showRidgeNote]=useState<RidgeObservationId>()
 const currentRidgeNote=ridge&&!props.suspended&&ridgeObservations.find(o=>o.id===ridgeNote)
 function inspectRidge(id:RidgeObservationId){if(latest.current.inspectRidge?.(id))showRidgeNote(id)}
 useEffect(()=>{
  if(currentRidgeNote&&Math.hypot(s.x-currentRidgeNote.cell.x,s.y-currentRidgeNote.cell.y)>1.5)showRidgeNote(undefined)
 },[currentRidgeNote,s.x,s.y])
 const [craterNote,showCraterNote]=useState<CraterObservationId>()
 const currentCraterNote=crater&&!props.suspended&&craterObservations.find(o=>o.id===craterNote)
 React.useLayoutEffect(()=>{if(currentCraterNote)clearLookStick()},[currentCraterNote])
 function inspectCrater(id:CraterObservationId){if(latest.current.inspectCrater?.(id))showCraterNote(id)}
 useEffect(()=>{
  if(currentCraterNote&&Math.hypot(s.x-currentCraterNote.cell.x,s.y-currentCraterNote.cell.y)>1.5)showCraterNote(undefined)
 },[currentCraterNote,s.x,s.y])
 React.useLayoutEffect(()=>{
  // Sync the new area's local coordinates before the next input tick; keep
  // stick/keys and camera bearing live across the handoff.
  arrival.current=null
  manual.current=null
  gateDeparture.current=null
  pos.current={x:s.x,y:s.y}
  path.current={steps:[]}
  follow(startTrail());showMini(false);setOpenClue(undefined);showCraterNote(undefined);showRidgeNote(undefined)
 },[areaKey])
 function interact(net=false,observe=false,battle=false){
  if(latest.current.suspended||arrival.current!==null)return
  path.current={steps:[]}
  const live=latest.current.s
  if(live.regionalAnnex!==undefined){
   const track=activeExpedition.current
   if(!net&&track.expedition&&track.trailSite&&Math.hypot(pos.current.x-track.trailSite.x,pos.current.y-track.trailSite.y)<=1.55){
    latest.current.expeditionAction?.(!track.expedition.revealed?'reveal':battle?'battle':'observe')
   }
   return
  }
  const crater=live.volcanoArea==='crater',ridge=live.forestArea==='ridge'
  const oldTrack=activeExpedition.current
  if((ridge||crater)&&!net&&oldTrack.expedition&&oldTrack.trailSite&&Math.hypot(pos.current.x-oldTrack.trailSite.x,pos.current.y-oldTrack.trailSite.y)<=1.55){
   latest.current.expeditionAction?.(!oldTrack.expedition.revealed?'reveal':battle?'battle':'observe')
   return
  }
  if(crater){
   if(!net&&!battle){const here=pos.current,site=craterObservations.find(({cell})=>Math.hypot(here.x-cell.x,here.y-cell.y)<=1.5);if(site)inspectCrater(site.id)}
   return
  }
  if(ridge){
   if(!net&&!battle){
    const here=pos.current,site=ridgeObservations.find(({cell})=>Math.hypot(here.x-cell.x,here.y-cell.y)<=1.5)
    if(site)inspectRidge(site.id)
   }
   return
  }
  const guest=dielVisitor(live)
  const fallback=!net&&!battle&&guest&&distance(pos.current,guest)<=1.5?guest:undefined
  const sites=latest.current.wildSites
  const found=nearby(pos.current,net||observe||battle,live,sites)??fallback
  const track=activeExpedition.current
  const trailDistance=track.trailSite?Math.hypot(pos.current.x-track.trailSite.x,pos.current.y-track.trailSite.y):Infinity
  // Choosing a research trail explicitly sets the target for the field buttons.
  // A legacy monster passing nearby must not steal Observe or Battle from it.
  if(track.expedition&&!net&&(observe||battle)&&trailDistance<=1.55){
   latest.current.expeditionAction?.(track.expedition.revealed?(observe?'observe':'battle'):'reveal')
   return
  }
  if(found&&wild(found)&&siteFor(found,sites)?.revealed===false){latest.current.discoverWild?.(found);return}
  if(!found){
   const hidden=regionPoints(live).find(k=>wild(k)&&siteFor(k,sites)?.revealed===false&&distance(pos.current,k,sites)<=2.5)
   if(hidden&&wild(hidden)){latest.current.discoverWild?.(hidden);return}
  }
  latest.current.visit(found,net,observe,battle)
 }
 function actOnGoal(goal:Place){
  if(wild(goal)&&siteFor(goal,latest.current.wildSites)?.revealed===false){latest.current.discoverWild?.(goal);return}
  latest.current.visit(goal,false,true)
 }
 function walk(x:number,y:number,goal?:Place,ridgeGoal?:RidgeObservationId,craterGoal?:CraterObservationId,research=false){
  if(latest.current.suspended)return
  const steps=route(pos.current,{x,y},s.region,ridge,crater,research?(a,b)=>expeditionPathBlocked(s,a,b):openExplore&&!annex?(a,b)=>fieldBoundaryBlocks(s,a,b):undefined,regional)
  if(craterGoal&&Math.hypot(pos.current.x-x,pos.current.y-y)<=1.5){path.current={steps:[]};inspectCrater(craterGoal);return}
  if(ridgeGoal&&Math.hypot(pos.current.x-x,pos.current.y-y)<=1.5){path.current={steps:[]};inspectRidge(ridgeGoal);return}
  if(goal&&distance(pos.current,goal,latest.current.wildSites)<1.5){path.current={steps:[]};actOnGoal(goal);return}
  if(steps.length){manual.current=null;wakeField.current?.();path.current={steps,goal,ridgeGoal,craterGoal}}
 }
 useEffect(()=>{
  let reactionTimer:ReturnType<typeof setTimeout>|undefined
  const stopReaction=()=>{if(reactionTimer!==undefined)clearTimeout(reactionTimer);reactionTimer=undefined;setDashReaction(false)}
  const stopMoving=()=>{if(manual.current?.moving){manual.current={...manual.current,moving:false};wakeField.current?.()}}
  const reset=()=>{stopReaction();stopMoving();keys.current.clear();stick.current=[0,0];clearLookStick();setKnob([0,0]);path.current={steps:[]}}
  function down(e:KeyboardEvent){
   if(latest.current.suspended)return
   if(e.metaKey||e.ctrlKey||e.altKey)return
   const key=e.code
   if(camera.current.active&&['BracketLeft','BracketRight','Backslash'].includes(key)){
    e.preventDefault();if(key==='Backslash')setCameraLook({yaw:0,pitch:0});else adjustLook(key==='BracketLeft'?.17:-.17,0);return
   }
   if(key==='KeyH'&&latest.current.s.regionalAnnex===undefined&&!latest.current.s.forestArea&&!latest.current.s.volcanoArea&&!e.isComposing){
    const site=nearestHabitatClue(latest.current.s)
    if(site){e.preventDefault();if(!e.repeat)setOpenClue(current=>current===site.id?undefined:site.id)}
    return
   }
   if(key==='KeyV'&&latest.current.toggleForest&&!e.isComposing){
    e.preventDefault()
    if(!e.repeat)latest.current.toggleForest()
    return
   }
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyS','KeyD','KeyW','ShiftLeft','ShiftRight','Space','KeyF','KeyE','KeyB','KeyQ','KeyM','Tab'].includes(key))return
   e.preventDefault()
   if(e.repeat)return
   advanceUntil(performance.now())
   keys.current.add(key)
   if(key==='KeyB')interact(false,false,true)
   if(key==='Space'||key==='KeyE'||key==='KeyF')interact(key==='Space',key==='KeyF')
   if(!camera.current.active&&(key.startsWith('Arrow')||['KeyA','KeyS','KeyW','KeyD'].includes(key)))step(true)
   if(key==='Tab')latest.current.menu()
   if(key==='KeyQ')latest.current.rotate()
   if(key==='KeyM')latest.current.map()
  }
  function up(e:KeyboardEvent){
   if(keys.current.has(e.code))advanceUntil(performance.now())
   keys.current.delete(e.code)
   if(!direction().some(Boolean))stopMoving()
  }
  let last=0
  const held=(...codes:string[])=>Number(codes.some(c=>keys.current.has(c)))
  function direction(){
   return stick.current.some(Boolean)?stick.current:[held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),held('ArrowDown','KeyS')-held('ArrowUp','KeyW')]
  }
  function reactToDash(){
   if(reactionTimer!==undefined)clearTimeout(reactionTimer)
   setDashReaction(true)
   reactionTimer=setTimeout(stopReaction,fieldDashReactionMs)
  }
  function tryCross(next:Pos,p:Pos,stepMs:number,go:boolean){
   const {s,followRidge,followCrater,followRoute,followRegional}=latest.current
   const ridge=s.forestArea==='ridge',crater=s.volcanoArea==='crater'
   let accepted:boolean|undefined
   const side=regionalAnnexAt(s.region,s.regionalAnnex)
   if(!ridge&&!crater&&followRegional){
    const link=(side?[side]:regionalAnnexes(s.region)).find(r=>{const tile=regionalPassageCell(r,!!side);return tile.x===next.x&&tile.y===next.y})
    if(link)accepted=followRegional(link.index)
   }
   if(!side&&s.region==='forest'&&followRidge&&accepted===undefined){
    const link=ridgeLinkAt(ridge?'ridge':'main',next)
    if(link)accepted=followRidge(link.id)
   }
   if(!side&&s.region==='volcano'&&followCrater&&volcanoOpen(s)&&accepted===undefined){
    const link=craterLinkAt(crater?'crater':'main',next)
    if(link)accepted=followCrater(link.id)
   }
   if(!side&&!ridge&&!crater&&camera.current.routes&&followRoute&&accepted===undefined){
    const link=openFieldRouteAt(s,next.x,next.y)
    if(link)accepted=followRoute(link.id)
   }
   if(accepted===undefined)return false
   path.current={steps:[]};last=performance.now()
   if(accepted){
    arrival.current=fieldAreaKey(s);stopReaction()
    setMotion({dx:next.x-p.x,dy:next.y-p.y,moving:go,stepMs})
   }else{
    stopMoving()
    setMotion(m=>m.moving?{...m,moving:false}:m)
   }
   return true
  }
  function saveStep(next:Pos,p:Pos,running:boolean){
   if(running)reactToDash()
   pos.current=next
   if(latest.current.s.walk!==undefined)follow(p)
   latest.current.move(next)
   discoverTrail(next)
  }
  let frame=0,lastFrame=performance.now()
  function advanceUntil(now:number){
   const elapsed=now-lastFrame
   // A pointer event can advance beyond the timestamp supplied by the next
   // RAF callback. Never run the integrator backwards or switch to idle on it.
   if(elapsed<1)return
   lastFrame=now
   if(!camera.current.active||latest.current.suspended){
    if(manual.current){manual.current=null;wakeField.current?.()}
    return
   }
   const aim=lookStick.current,seconds=Math.max(0,Math.min(42,elapsed))/1000
   // This camera looks toward -Z at yaw 0: a right turn decreases yaw.
   if(aim.x||aim.y)adjustLook(-aim.x*2.1*seconds,aim.y*.72*seconds,now)
   if(arrival.current!==null)return
   const [sx,sy]=direction()
   if(!sx&&!sy){stopMoving();return}
   path.current={steps:[]}
   const {s}=latest.current,yaw=fieldLook.current.yaw
   const regional=regionalAnnexAt(s.region,s.regionalAnnex)
   const running=!!held('ShiftLeft','ShiftRight')
   const p=pos.current,old=manual.current??fieldMotionPose(p)
   // A V79 save may be standing on a formerly walkable locked boundary.
   // Allow leaving it, not re-entering once the player's footprint clears it.
   if(!regional&&fieldBoundaryBlocks(s,p.x,p.y))gateDeparture.current=p
   const escape=gateDeparture.current
   const at=advanceFieldMotion(old,{x:sx*Math.cos(yaw)+sy*Math.sin(yaw),y:-sx*Math.sin(yaw)+sy*Math.cos(yaw)},elapsed,running,
     (x,y)=> (free(x,y,s.region,s.forestArea==='ridge',s.volcanoArea==='crater',regional)||
       (!regional&&!s.forestArea&&!s.volcanoArea&&x===p.x&&y===p.y&&facilityPenetration(s.region,x,y)>0))&&
       (!!regional||!fieldBoundaryBlocks(s,x,y)||escape?.x===x&&escape.y===y),
     regional||s.forestArea||s.volcanoArea?undefined:(x,y,nx,ny)=>{
      const into=facilityPenetration(s.region,nx,ny,.125)
      return into===0||into<=facilityPenetration(s.region,x,y,.125)
     })
   if(escape&&(Math.abs(at.x-escape.x)>=.65||Math.abs(at.y-escape.y)>=.65))gateDeparture.current=null
   if(!at.moving){stopMoving();return}
   const next={x:Math.round(at.x),y:Math.round(at.y)}
   if((next.x!==p.x||next.y!==p.y)&&tryCross(next,p,running?73:136,true))return
   manual.current=at;wakeField.current?.()
   if(next.x!==p.x||next.y!==p.y)saveStep(next,p,running)
  }
  function moveFrame(now:number){
   frame=requestAnimationFrame(moveFrame);advanceUntil(now)
  }
  syncInput.current=()=>advanceUntil(performance.now())
  function step(immediate=false){
   if(latest.current.suspended){if(keys.current.size||stick.current.some(Boolean)||path.current.steps.length)reset();else if(reactionTimer!==undefined)stopReaction();return}
   if(arrival.current!==null)return
   const {s}=latest.current
   const regional=regionalAnnexAt(s.region,s.regionalAnnex)
   const ridge=s.forestArea==='ridge',crater=s.volcanoArea==='crater'
   const [sx,sy]=camera.current.active?[0,0]:direction()
   const bearing=Math.round(Math.atan2(sy,sx)/(Math.PI/4))*(Math.PI/4)
   const dx=sx||sy?Math.round(Math.cos(bearing)):0, dy=sx||sy?Math.round(Math.sin(bearing)):0
   const go=dx||dy
   if(go)path.current={steps:[]}
   const stepMs=held('ShiftLeft','ShiftRight')?73:go?136:83
   if(!immediate&&performance.now()-last<stepMs)return
   const p=pos.current, next=go?{x:p.x+dx,y:p.y+dy}:path.current.steps.shift()
   if(!next||!free(next.x,next.y,s.region,ridge,crater,regional)||(!regional&&!ridge&&!crater&&!facilityWalkEdge(s.region,p,next))||!regional&&camera.current.active&&fieldBoundaryBlocks(s,next.x,next.y)||go&&dx&&dy&&(!free(next.x,p.y,s.region,ridge,crater,regional)||!free(p.x,next.y,s.region,ridge,crater,regional))){
    setMotion(m=>m.moving?{...m,moving:false}:m);return
   }
   if(tryCross(next,p,stepMs,!!go))return
   last=performance.now();setMotion({dx:next.x-p.x,dy:next.y-p.y,moving:true,stepMs})
   saveStep(next,p,stepMs===73)
   const craterGoal=path.current.craterGoal
   const craterSite=craterGoal&&craterObservations.find(obs=>obs.id===craterGoal)
   if(craterSite&&Math.hypot(next.x-craterSite.cell.x,next.y-craterSite.cell.y)<=1.5){path.current={steps:[]};inspectCrater(craterSite.id);return}
   const ridgeGoal=path.current.ridgeGoal
   const site=ridgeGoal&&ridgeObservations.find(obs=>obs.id===ridgeGoal)
   if(site&&Math.hypot(next.x-site.cell.x,next.y-site.cell.y)<=1.5){path.current={steps:[]};inspectRidge(site.id);return}
   const goal=path.current.goal
   if(goal&&distance(next,goal,latest.current.wildSites)<=1.1){path.current={steps:[]};actOnGoal(goal)}
  }
  const id=setInterval(()=>step(),24)
  frame=requestAnimationFrame(moveFrame)
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
  return ()=>{syncInput.current=null;clearInterval(id);cancelAnimationFrame(frame);if(reactionTimer!==undefined)clearTimeout(reactionTimer);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)}
 },[])
 function joystick(e:React.PointerEvent<HTMLDivElement>){
  if(!e.currentTarget.hasPointerCapture(e.pointerId))return
  const r=e.currentTarget.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
  syncInput.current?.()
  const range=Math.hypot(dx,dy),radius=Math.max(18,Math.min(r.width,r.height)*.4)
  const strength=range>3?Math.min(1,(range-3)/Math.max(1,radius-3)):0
  stick.current=range?[dx/range*strength,dy/range*strength]:[0,0]
  setKnob([stick.current[0]*24,stick.current[1]*24])
 }
 function cameraJoystick(e:React.PointerEvent<HTMLDivElement>){
  if(lookStick.current.pointer!==e.pointerId||!e.currentTarget.hasPointerCapture(e.pointerId))return
  const r=e.currentTarget.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
  syncInput.current?.()
  const distance=Math.hypot(dx,dy),radius=Math.max(15,Math.min(r.width,r.height)*.4)
  const strength=distance>4?Math.min(1,(distance-4)/Math.max(1,radius-4)):0
  const x=distance?dx/distance*strength:0,y=distance?dy/distance*strength:0
  lookStick.current={pointer:e.pointerId,x,y};setCameraKnob([x*19,y*19])
 }
 function stopCameraJoystick(e:React.PointerEvent<HTMLDivElement>){
  if(lookStick.current.pointer!==e.pointerId)return
  syncInput.current?.()
  clearLookStick()
 }
 const dashStep=dashReaction&&!props.suspended&&!props.battleView
 const nearestReaction=!props.battleView&&!props.suspended?localPoints
  .filter(wild).filter(k=>siteFor(k,props.wildSites)?.revealed===true&&
   fieldReaction(k,distance(s,k,props.wildSites)<=2.5,dashStep))
  .sort((a,b)=>distance(s,a,props.wildSites)-distance(s,b,props.wildSites))[0]:undefined
 const reactionCaption=nearestReaction?fieldBehaviorCopy(nearestReaction,dashStep,english):undefined
 const closePassage=props.suspended?undefined:passages.find(link=>{const c=regionalPassageCell(link,!!regional);return Math.hypot(s.x-c.x,s.y-c.y)<=1.5})
 function passageLabel(link:RegionalAnnex){return regional?t('元のフィールドへ戻る','Return to the main field'):t(link.ja,link.en)}
 function walkPassage(link:RegionalAnnex){
  if(props.suspended||arrival.current!==null)return
  showMini(false)
  const c=regionalPassageCell(link,!!regional),p=pos.current
  if(Math.max(Math.abs(p.x-c.x),Math.abs(p.y-c.y))<=1){
   path.current={steps:[]}
   if(props.followRegional?.(link.index))arrival.current=areaKey
   return
  }
  walk(c.x,c.y)
 }
 return <div className="gm-field" data-crater-reading={currentCraterNote?true:undefined}>
 <div className="gm-map" data-regional-annex={regional?.index} data-crater-area={crater||undefined} data-open-field={openExplore||undefined}
  data-field-yaw={openExplore?look.yaw.toFixed(4):undefined} data-field-pitch={openExplore?look.pitch.toFixed(4):undefined}
  data-forest-view={supports3d?(walk3d?'3d':enabled?'loading':'2d'):undefined} data-natural-encounter={trailSite&&expedition?.natural?'true':undefined} data-expedition-target={trailSite?trailSite.x+','+trailSite.y:undefined} data-expedition-habitat={ecologyPlacement?.feature} data-expedition-visual={trailVisual?trailVisual.x+','+trailVisual.y:undefined} data-expedition-spotted={expedition?.revealed&&trailSite?expedition.id:undefined} onClick={e=>{if(openExplore)return;const r=e.currentTarget.getBoundingClientRect();walk(Math.floor((e.clientX-r.left)*15/r.width),Math.floor((e.clientY-r.top)*10/r.height))}}>
  {regional?<RegionalAnnexSketch map={regional}/>:crater?<CraterSketch idPrefix="gm"/>:ridge?<ForestRidgeSketch idPrefix="gm" walkable={(x,y)=>ridgeWalkable({x,y})}/>:<Scenery region={s.region} open={s.region==='dragon'?!!s.relic:s.region==='stars'?!!s.runes:s.region==='snow'?!!s.ice:s.region==='volcano'?!!s.thermal:s.region==='city'?!!s.circuit:s.region==='mine'?!!s.cave:s.gates}/>}
  {s.diel&&(s.region==='school'||s.region==='forest'||s.region==='water')&&<div className="gm-diel-sky" aria-hidden data-hour={s.diel.time} data-weather={s.diel.sky}/>}
  {enabled&&<div className="gm-forest-window" aria-hidden="true">
   <ViewBoundary fail={onFailure}>
    <React.Suspense fallback={null}>
     <ForestStage fieldPeople={fieldNpcCast(s,places,annex)} areaKey={areaKey} regionalAnnex={regional} regionalPassages={passages.map(link=>regionalPassageCell(link,!!regional))} boundary={boundary} manualMotionRef={manual} wakeFieldRef={wakeField} crater={crater||undefined} ridge={ridge||undefined} immersive={immersive} lookRef={fieldLook} pickRef={pickRef} battleView={props.battleView} dashReaction={dashStep} x={s.x} y={s.y} {...motion} researchTrail={expedition&&trailSite&&(legendary||!expedition.revealed)?{...trailSite,...(legendary?{legendId:expedition.id}:{})}:undefined} actors={[...(annex?[]:forestActors(s,props.wildSites)),...(expedition?.revealed&&trailSite?[{...trailVisual!,id:expedition.id,near:Math.hypot(s.x-trailSite.x,s.y-trailSite.y)<=2.5}]:[])]} trees={ridge?ridgeTreePositions:treesFor(s.region)} craterLinks={craterRoutes.map(link=>crater?link.craterExit:link.mainExit)} dragon={s.region==='dragon'?{...dragonSites,open:!!s.relic}:undefined} stars={s.region==='stars'?{...starSites,open:!!s.runes}:undefined} snow={s.region==='snow'?{...snowSites,open:!!s.ice}:undefined} volcano={s.region==='volcano'?{...volcanoSites,open:!!s.thermal}:undefined} city={s.region==='city'?{...citySites,open:!!s.circuit}:undefined} mine={s.region==='mine'?{...mineSites,open:!!s.cave}:undefined} campus={s.region==='school'?campusSites:undefined} river={s.region==='water'?riverSites:undefined}
      time={s.diel?.time||'day'} sky={s.diel?.sky||'clear'} onReady={onReady} onFailure={onFailure}/>
    </React.Suspense>
   </ViewBoundary>
  </div>}
  {openExplore&&<div className="gm-open-gesture" aria-hidden="true"
  onPointerDown={e=>{
   if(!openExplore||!e.isPrimary||e.button!==0)return
   drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY,moved:false}
   e.currentTarget.setPointerCapture(e.pointerId)
  }}
  onPointerMove={e=>{
   const p=drag.current;if(!openExplore||!p||p.id!==e.pointerId)return
   if(!p.moved&&Math.hypot(e.clientX-p.ax,e.clientY-p.ay)<6)return
   adjustLook((e.clientX-p.x)*.009,(p.y-e.clientY)*.003)
   p.moved=true;p.x=e.clientX;p.y=e.clientY
  }}
  onPointerUp={e=>{
   const p=drag.current;if(!p||p.id!==e.pointerId)return
   drag.current=null
   if(!openExplore||p.moved)return
   const target=pickRef.current?.(e.clientX,e.clientY)
   if(target)walk(target.x,target.y)
  }}
  onPointerCancel={e=>{if(drag.current?.id===e.pointerId)drag.current=null}}
  onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null}}/>}
  {enabled&&!ready&&<span className="gm-forest-loading" role="status">{t('立体のフィールドを準備中…','Loading 3D field…')}</span>}
  {!openExplore&&expedition&&trailSite&&<button type="button" className={'gm-poi'+(expedition.revealed?' gm-wild':'')} data-expedition-trace="" style={at(trailSite.x,trailSite.y)} onClick={e=>{e.stopPropagation();walk(trailSite.x,trailSite.y,undefined,undefined,undefined,true);if(Math.hypot(s.x-trailSite.x,s.y-trailSite.y)<=1.55)props.expeditionAction?.(expedition.revealed?'observe':'reveal')}} aria-label={expedition.revealed?name(expedition.id):t('新しい生きものの痕跡','New creature trace')}>
    {expedition.revealed&&!ecologyPlacement?<MonstersStage3D monsterId={expedition.id} name={name(expedition.id)} lowPower mode="dex"/>:legendary&&!expedition.revealed?<div aria-hidden style={{position:'relative',width:'100%',height:30,minHeight:19,overflow:'hidden',borderRadius:5}}><LegendLandscape id={expedition.id as LegendVisualId}/></div>:<i aria-hidden>⌁</i>}
    <span>{expedition.revealed?name(expedition.id):t('痕跡','Trace')}</span>
  </button>}
  {!openExplore&&expedition?.revealed&&ecologyPlacement&&trailVisual&&<span aria-hidden="true" className="gm-poi gm-wild" style={{...at(trailVisual.x,trailVisual.y),pointerEvents:'none'}}><MonstersStage3D monsterId={expedition.id} name={name(expedition.id)} lowPower mode="dex"/></span>}
  {!openExplore&&localPoints.map(k=>{
   if(routeExplore&&links.some(link=>link.exit.x===places[k][0]&&link.exit.y===places[k][1])&&(k==='trail'||k==='groveExit'||k==='waterExit'||k==='mineExit'||k==='cityExit'||k==='volcanoExit'||k==='snowExit'||k==='starsExit'))return null
   const q=siteFor(k,props.wildSites)
   if(!q)return null
   const {x,y,revealed}=q,[,,ja,en]=places[k]
   if(!revealed)return <button type="button" className="gm-poi" key={k} data-wild-trace="" data-story-target={props.storyTarget===k||undefined} style={at(x,y)} onClick={e=>{e.stopPropagation();walk(x,y,k)}} aria-label={t('生きものの痕跡を調べる','Inspect a creature trace')}><i aria-hidden>⌁</i><span>{t('痕跡','Trace')}</span></button>
   const lift=s.region==='forest'&&Math.abs(s.x-x)<=2&&s.y>=y&&s.y-y<=2||undefined
   if(dielTarget(k))return <button className="gm-poi gm-wild gm-visitor" key={k} data-landmark={k} data-lift={lift} data-visitor={k}
    data-close={distance(s,k,props.wildSites)<=2.5||undefined} style={at(x,y)} onClick={e=>{e.stopPropagation();walk(x,y,k)}} aria-label={t(ja,en)+' · '+t('生態研究','Observe only')}>
     <MonstersStage3D monsterId={k} name={name(k)} lowPower mode="dex"/>
     <span>{(s.diel?.logs.includes(k)?'✓ ':'✧ ')+t(ja,en)}</span>
   </button>
   const reactionNear=distance(s,k,props.wildSites)<=2.5&&!props.battleView&&!props.suspended
   const reaction=wild(k)?fieldReaction(k,reactionNear,dashStep):undefined
   const clueText=reaction&&wild(k)?fieldBehaviorCopy(k,reaction.kind==='dash',english):undefined
   return <button type="button" className={'gm-poi '+(wild(k)?'gm-wild':'')} data-field-reaction={reaction?.kind} key={k} data-landmark={k} data-story-target={props.storyTarget===k?true:undefined} data-lift={lift} data-creature={wild(k)?k:undefined} data-alert={wild(k)&&s.alert.includes(k)||undefined} style={at(x,y)} onClick={e=>{e.stopPropagation();walk(x,y,k)}} aria-label={clueText?t(ja,en)+' · '+clueText:t(ja,en)}>
   {wild(k)?<MonstersStage3D monsterId={k} name={name(k)} lowPower mode="dex"/>:
    k==='member'||k==='waterMember'||k==='mineMember'||k==='cityMember'||k==='volcanoMember'||k==='snowMember'||k==='starsMember'||k==='dragonMember'||k==='rival'||k==='herbs'?<i>{k==='herbs'?'🌿':k!=='rival'?'🧑🏻‍🔬':'🧑🏻‍🎓'}</i>:null}
   <span>{t(ja,en)}{wild(k)?s.alert.includes(k)?' !':s.observed.includes(k)?' ✓':'':''}</span></button>
  })}
  {openExplore&&<div className="gm-open-camera" onClick={e=>e.stopPropagation()}>
   <button type="button" title={t('視点を北向きに戻す','Face north')} aria-label={t('視点を北向きに戻す','Face north')} aria-keyshortcuts="Backslash" onClick={()=>setCameraLook({yaw:0,pitch:0})}>↟</button>
   <button type="button" aria-expanded={miniOpen} aria-label={t('現在地と目印の地図','Map of position and landmarks')} onClick={()=>showMini(v=>!v)}>{t('案内','Map')}</button>
  </div>}
  {openExplore&&miniOpen&&<aside className="gm-open-minimap" data-open-minimap="" aria-label={t('北を上にした案内図','North-up minimap')} onClick={e=>e.stopPropagation()}>
   <svg viewBox="0 0 150 100" role="img" aria-label={t('白い点が現在地。矢印は今見ている向き。黄色は目標。','White dot: you. Arrow: view direction. Yellow: objective.')}>
    <rect width="150" height="100" rx="7" fill="#294b3d"/><path d="M0 55h150M75 0v100" stroke="#5d8464" strokeWidth="2"/>
    <text x="5" y="12" fill="#fff8df" fontSize="10">N</text>
    {localPoints.filter(k=>k!=='trail'&&k!=='groveExit'&&k!=='waterExit').map(k=>{
     const q=siteFor(k,props.wildSites);if(!q)return null
     return <circle key={k} cx={q.x*10+5} cy={q.y*10+5} r={k===props.storyTarget?4:2.7} fill={k===props.storyTarget?'#ffd360':q.revealed?'#abcda5':'#899fa4'}><title>{q.revealed?t(places[k][2],places[k][3]):t('痕跡','Trace')}</title></circle>
    })}
    {expedition?.revealed&&ecologyPlacement&&trailVisual&&<circle cx={trailVisual.x*10+5} cy={trailVisual.y*10+5} r="2.7" fill="#d5e7ff"/>}
    {expedition&&trailSite&&<circle cx={trailSite.x*10+5} cy={trailSite.y*10+5} r="4.3" fill="#a5f0d7"><title>{expedition.revealed?name(expedition.id):t('新しい生きものの痕跡','New creature trace')}</title></circle>}
    {boundary?.locked&&<circle cx={boundary.route.exit.x*10+5} cy={boundary.route.exit.y*10+5} r="4.2" fill="#ffb478"><title>{t(boundary.task.ja,boundary.task.en)}</title></circle>}
    {links.map(link=><circle key={link.id} cx={link.exit.x*10+5} cy={link.exit.y*10+5} r="4" fill="#7ddad5"><title>{t(link.ja,link.en)}</title></circle>)}
    {crater&&craterMask.flatMap((row,y)=>[...row].map((cell,x)=>cell==='#'?null:<rect key={x+':'+y} x={x*10} y={y*10} width="10" height="10" fill={y<=4?'#6d774e':'#42776c'} opacity=".55"/>))}
    {craterRoutes.map(link=>{const cell=crater?link.craterExit:link.mainExit;return <circle key={link.id} cx={cell.x*10+5} cy={cell.y*10+5} r="4.2" fill="#f5af73"><title>{t(link.ja,link.en)}</title></circle>})}
    {crater&&craterObservations.map(o=><circle key={o.id} cx={o.cell.x*10+5} cy={o.cell.y*10+5} r="4.2" fill="#fdd371"><title>{t(o.ja,o.en)}</title></circle>)}
    {ridgeRoutes.map(link=>{const cell=ridge?link.ridgeExit:link.mainExit;return <circle key={link.id} cx={cell.x*10+5} cy={cell.y*10+5} r="4.2" fill="#d2ef85"><title>{t(link.ja,link.en)}</title></circle>})}
    {ridge&&ridgeObservations.map(o=><circle key={o.id} cx={o.cell.x*10+5} cy={o.cell.y*10+5} r="4.2" fill="#fdd371"><title>{t(o.ja,o.en)}</title></circle>)}
    {passages.map(link=>{const cell=regionalPassageCell(link,!!regional);return <circle key={link.index} cx={cell.x*10+5} cy={cell.y*10+5} r="3.8" fill="#fcd780"><title>{passageLabel(link)}</title></circle>})}
    {/* This map stays north-up. Chase yaw turns the view west when positive. */}
    <g data-minimap-heading="" transform={`translate(${s.x*10+5} ${s.y*10+5}) rotate(${-look.yaw*180/Math.PI})`}>
     <path d="M0-9 4.6-3 0-4.5-4.6-3Z" fill="#fff" stroke="#213b36" strokeWidth="1.1" strokeLinejoin="round"/>
     <circle r="3.4" fill="#fff" stroke="#213b36" strokeWidth="1.15"/>
    </g>
   </svg>
   {boundary?.locked&&<small data-field-boundary-guide="" style={{padding:4,lineHeight:1.3}}>{t(boundary.route.ja,boundary.route.en)} 🔒<br/>{t(boundary.task.ja,boundary.task.en)}</small>}
   {chosen&&(trailSite||expeditionPassage)&&<button type="button" data-expedition-guide="" onClick={()=>{showMini(false);if(trailSite)walk(trailSite.x,trailSite.y,undefined,undefined,undefined,true);else if(expeditionPassage)walkPassage(expeditionPassage)}}>{trailSite?t('新しい痕跡をたどる','Follow the new trace'):expeditionPassage?passageLabel(expeditionPassage):null}</button>}
   {links.map(link=><button key={link.id} type="button" onClick={()=>{showMini(false);walk(link.exit.x,link.exit.y)}}>{t(link.ja,link.en)}</button>)}
   {passages.map(link=><button data-regional-passage={link.index} key={link.index} type="button" onClick={()=>walkPassage(link)}>{passageLabel(link)}</button>)}
   {crater&&craterObservations.map(o=><button key={o.id} type="button" data-crater-observation={o.id} onClick={()=>{showMini(false);walk(o.cell.x,o.cell.y,undefined,undefined,o.id)}}>{s.craterNotes?.includes(o.id)?'✓ ':'✧ '}{t(o.ja,o.en)}</button>)}
   {craterRoutes.map(link=>{const cell=crater?link.craterExit:link.mainExit;return <button data-crater-link={link.id} key={link.id} type="button" onClick={()=>{showMini(false);walk(cell.x,cell.y)}}>{crater?t('紅蓮に戻る：','Return to Guren: '):''}{t(link.ja,link.en)}</button>})}
   {ridge&&ridgeObservations.map(o=><button key={o.id} type="button" data-ridge-observation={o.id} onClick={()=>{showMini(false);walk(o.cell.x,o.cell.y,undefined,o.id)}}>{s.ridgeNotes?.includes(o.id)?'✓ ':'✧ '}{t(o.ja,o.en)}</button>)}
   {ridgeRoutes.map(link=>{const cell=ridge?link.ridgeExit:link.mainExit;return <button data-ridge-link={link.id} key={link.id} type="button" onClick={()=>{showMini(false);walk(cell.x,cell.y)}}>{ridge?t('森に戻る：','Return to forest: '):''}{t(link.ja,link.en)}</button>})}
  </aside>}
  {!openExplore&&passages.map(link=>{const cell=regionalPassageCell(link,!!regional)
    return <button data-regional-passage={link.index} key={link.index} type="button" className="gm-open-flat-exit" data-expedition-transit={link===expeditionPassage?'':undefined} aria-label={passageLabel(link)} title={passageLabel(link)} style={at(cell.x,cell.y)} onClick={e=>{e.stopPropagation();walkPassage(link)}}>{regional?'↶':'↗'}</button>
  })}
  {openExplore&&!miniOpen&&closePassage&&<button type="button" className="gm-regional-passage-nearby" data-regional-passage={closePassage.index} onClick={e=>{e.stopPropagation();walkPassage(closePassage)}}>{passageLabel(closePassage)}</button>}
  {!openExplore&&craterRoutes.map(link=>{
   const cell=crater?link.craterExit:link.mainExit
   const label=(crater?t('紅蓮に戻る：','Return to Guren: '):'')+t(link.ja,link.en)
   return <button type="button" className="gm-open-flat-exit gm-ridge-flat-link" data-crater-link={link.id} style={at(cell.x,cell.y)} title={label} aria-label={label} key={link.id} onClick={e=>{e.stopPropagation();walk(cell.x,cell.y)}}>{link.id==='rim'?t('北口','North'):t('南口','South')}</button>
  })}
  {crater&&!openExplore&&craterObservations.map(o=><button type="button" key={o.id} className="gm-open-flat-exit" data-crater-observation={o.id} aria-label={t(o.ja,o.en)} title={t(o.ja,o.en)} style={at(o.cell.x,o.cell.y)} onClick={e=>{e.stopPropagation();walk(o.cell.x,o.cell.y,undefined,undefined,o.id)}}>{s.craterNotes?.includes(o.id)?'✓':'✧'}</button>)}
  {!openExplore&&ridgeRoutes.map(link=>{
   const cell=ridge?link.ridgeExit:link.mainExit
   const label=(ridge?t('森に戻る：','Return: '):'')+t(link.ja,link.en)
   return <button type="button" className="gm-open-flat-exit gm-ridge-flat-link" data-ridge-link={link.id} style={at(cell.x,cell.y)} title={label} aria-label={label} key={link.id} onClick={e=>{e.stopPropagation();walk(cell.x,cell.y)}}>{link.id==='lookout'?t('尾根口','Ridge'):t('沢口','Brook')}</button>
  })}
  {ridge&&!openExplore&&ridgeObservations.map(o=><button type="button" key={o.id} className="gm-open-flat-exit" data-ridge-observation={o.id} aria-label={t(o.ja,o.en)} title={t(o.ja,o.en)} style={at(o.cell.x,o.cell.y)} onClick={e=>{e.stopPropagation();walk(o.cell.x,o.cell.y,undefined,o.id)}}>{s.ridgeNotes?.includes(o.id)?'✓':'✧'}</button>)}
  {!immersive&&links.map(link=><button className="gm-open-flat-exit" type="button" style={at(link.exit.x,link.exit.y)} key={link.id} onClick={e=>{e.stopPropagation();walk(link.exit.x,link.exit.y)}}>{t(link.ja,link.en)}</button>)}
  {walker&&<div className="gm-walk gm-wild" style={at(trail.x,trail.y)} data-walker={walker.id}
   data-large={walker.id==='wing'||walker.id==='chime'||walker.id==='wyrm'||walker.id==='weaver'||walker.id==='reedveil'||undefined}
   data-moving={motion.moving||undefined} data-variant={walker.variant} aria-label={t('散歩中の仲間 · ','Walking partner · ')+name(walker.id)} role="img">
   <MonstersStage3D lowPower mode="dex" variant={walker.variant} name={name(walker.id)} monsterId={walker.id}/>
  </div>}
  {clue&&<>
   {!openExplore&&<span className="gm-habitat-site" data-habitat-site={clue.kind} style={at(clue.site.x+.33,clue.site.y-.3)} aria-hidden="true">
    <HabitatSignal site={clue} time={s.diel?.time??'day'} observed={s.observed.includes(clue.id)} english={english} compact/>
   </span>}
   <button type="button" className="gm-habitat-marker" data-habitat={clue.kind}
    title={clue.label} aria-label={t('生態の手がかり：','Habitat clue: ')+clue.label} aria-keyshortcuts="h"
    aria-expanded={openClue===clue.id} onClick={e=>{e.stopPropagation();setOpenClue(current=>current===clue.id?undefined:clue.id)}}>
    <span aria-hidden="true">✧</span>
   </button>
  </>}
  {clue&&openClue===clue.id&&<aside className="gm-habitat-note" aria-label={t('生態の手がかり','Habitat clue')} onClick={e=>e.stopPropagation()}>
   <button type="button" aria-label={t('手がかりを閉じる','Close clue')} onClick={()=>setOpenClue(undefined)}>×</button>
   <div role="status"><strong>{clue.label}</strong><p>{clue.notice}</p><p>{clue.hint}</p></div>
  </aside>}
  {currentCraterNote&&<aside className="gm-habitat-note" data-crater-note={currentCraterNote.id} aria-label={t('観察メモ','Observation note')} onClick={e=>e.stopPropagation()}>
   <button type="button" aria-label={t('観察メモを閉じる','Close observation note')} onClick={()=>showCraterNote(undefined)}>×</button>
   <div role="status"><strong>{t(currentCraterNote.ja,currentCraterNote.en)}</strong>
    <p>{t(currentCraterNote.noticeJa,currentCraterNote.noticeEn)}</p>
    <p>{t(currentCraterNote.promptJa,currentCraterNote.promptEn)}</p>
   </div>
  </aside>}
  {currentRidgeNote&&<aside className="gm-habitat-note" data-ridge-note={currentRidgeNote.id} aria-label={t('観察メモ','Observation note')} onClick={e=>e.stopPropagation()}>
   <button type="button" aria-label={t('観察メモを閉じる','Close observation note')} onClick={()=>showRidgeNote(undefined)}>×</button>
   <div role="status"><strong>{t(currentRidgeNote.ja,currentRidgeNote.en)}</strong>
    <p>{t(currentRidgeNote.noticeJa,currentRidgeNote.noticeEn)}</p>
    <p>{t(currentRidgeNote.promptJa,currentRidgeNote.promptEn)}</p>
   </div>
  </aside>}
  <div className="gm-hero" style={at(s.x,s.y)}><MonsterHero {...motion}/></div>
 </div>
 <div className="gm-field-behavior">
  {openExplore&&approach&&<p data-field-boundary-locked="" role="status" style={{whiteSpace:'normal',maxWidth:240}}><strong>{t('課題クリアで開通','Complete the task to pass')}</strong><br/>{t(approach.task.ja,approach.task.en)}</p>}
  {!approach&&nearestReaction&&reactionCaption&&<p data-field-behavior={dashStep?'dash':'quiet'} style={{margin:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
   <strong>{t(places[nearestReaction][2],places[nearestReaction][3])}</strong>{' · '+reactionCaption}
  </p>}
 </div>
 <div className="gm-ctrl" inert={!!currentCraterNote}>
 <div className="gm-stick" role="group" aria-label={t('移動','Move')} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);joystick(e)}} onPointerMove={joystick} onLostPointerCapture={()=>{syncInput.current?.();stick.current=[0,0];setKnob([0,0])}}><i style={{transform:'translate('+knob[0]+'px,'+knob[1]+'px)'}}/></div>
 <div className="gm-ctrl-actions">
 <button type="button" className="gm-field-visual" data-field-action="observe" aria-keyshortcuts="F" onClick={()=>interact(false,true)}>
  <img src={assetUrl('sprites/gakuro-monsters/field-action-observe.webp')} alt="" draggable={false} onError={e=>{e.currentTarget.hidden=true}}/>
  <span>{t('観察','Observe')}</span>
 </button>
 <button type="button" className="gm-field-visual" data-field-action="battle" aria-keyshortcuts="B" disabled={annex&&(!expedition||!trailSite)} onClick={()=>interact(false,false,true)}>
  <img src={assetUrl('sprites/gakuro-monsters/field-action-battle.webp')} alt="" draggable={false} onError={e=>{e.currentTarget.hidden=true}}/>
  <span>{t('バトル','Battle')}</span>
 </button>
 <button type="button" className="gm-cta gm-field-inspect" onClick={()=>interact()}>{t('調べる','Inspect')}</button>
 {openExplore&&!miniOpen&&<div className="gm-look-stick" role="group" aria-label={t('視点の操作','Camera control')} data-field-look-stick=""
  onPointerDown={e=>{
   if(lookStick.current.pointer!==null||e.pointerType==='mouse'&&e.button!==0)return
   e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
   lookStick.current.pointer=e.pointerId;cameraJoystick(e)
  }} onPointerMove={cameraJoystick} onPointerUp={stopCameraJoystick} onPointerCancel={stopCameraJoystick} onLostPointerCapture={stopCameraJoystick}>
  <i aria-hidden="true" style={{transform:`translate(${cameraKnob[0]}px,${cameraKnob[1]}px)`}}>✥</i>
  <small aria-hidden="true">{t('視点','View')}</small>
 </div>}
 </div>
 </div></div>
}
