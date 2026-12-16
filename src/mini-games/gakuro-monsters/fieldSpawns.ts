import type {Region,Save,Wild} from './biology'

type Tile=readonly [number,number]
type Sites=readonly [Tile,Tile,Tile]
export type FieldCaptures=Partial<Record<Wild,{at:number;site:number}>>

// Normal encounter sites only. Each alternate stays in its original habitat.
const catalog={
 silk:['school',[5,5],[3,6],[6,3]],
 leaf:['school',[5,8],[3,7],[7,6]],
 aqua:['school',[8,3],[8,1],[8,6]],
 ember:['school',[12,5],[11,3],[12,7]],
 glint:['forest',[5,3],[4,1],[6,1]],
 spore:['forest',[11,6],[10,8],[12,5]],
 ripple:['water',[4,2],[4,4],[4,7]],
 reed:['water',[10,7],[10,3],[10,9]],
 geode:['mine',[3,2],[2,4],[4,1]],
 mole:['mine',[5,7],[3,6],[6,8]],
 spark:['city',[4,2],[5,4],[3,1]],
 coil:['city',[11,7],[12,5],[10,8]],
 spring:['volcano',[4,3],[3,5],[5,1]],
 cinder:['volcano',[10,4],[11,6],[10,2]],
 fluff:['snow',[3,2],[2,4],[5,2]],
 floe:['snow',[8,7],[9,5],[10,7]],
 wisp:['stars',[4,2],[4,5],[2,1]],
 veil:['stars',[9,7],[9,5],[10,8]],
 scale:['dragon',[3,7],[2,5],[4,8]],
 fang:['dragon',[7,1],[6,3],[9,1]],
} as const satisfies Record<Wild,readonly [Region,...Sites]>

const known=(id:unknown):id is Wild=>typeof id==='string'&&Object.hasOwn(catalog,id)
const ids=Object.keys(catalog) as Wild[]
export const fieldRespiteMs=20_000
export const fieldWilds=(region:Region):readonly Wild[]=>ids.filter(id=>catalog[id][0]===region)
export const isLegacyFieldCell=(region:Region,x:number,y:number)=>fieldWilds(region).some(id=>catalog[id].slice(1).some(tile=>Array.isArray(tile)&&tile[0]===x&&tile[1]===y))
const timestamp=(at:unknown):at is number=>typeof at==='number'&&Number.isSafeInteger(at)&&at>=0&&at<=8_640_000_000_000_000

export function validFieldCaptures(value:unknown):value is FieldCaptures|undefined{
 if(value===undefined)return true
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 return Object.entries(value).every(([id,rec])=>known(id)&&!!rec&&typeof rec==='object'&&!Array.isArray(rec)&&Object.keys(rec).length===2&&timestamp(rec.at)&&
   Number.isInteger(rec.site)&&rec.site>=0&&rec.site<3)
}

type FieldContext=Pick<Save,'region'|'fieldCaptures'|'forestArea'>
const readyAt=(s:FieldContext,id:Wild,now:number)=>{
 const rec=s.fieldCaptures?.[id]
 // A clock corrected backwards must not leave a required encounter gone indefinitely.
 return rec&&rec.at<=now&&now-rec.at<fieldRespiteMs?rec.at+fieldRespiteMs:undefined
}
export function fieldSpawn(s:FieldContext,id:Wild,now:number):{x:number;y:number;site:number}|undefined{
 if(!timestamp(now)||!known(id))return
 const [region,...slots]=catalog[id]
 if(s.region!==region||s.forestArea||readyAt(s,id,now)!==undefined)return
 const rec=s.fieldCaptures?.[id]
 const site=rec?(rec.site+1)%slots.length:0
 const [x,y]=slots[site]
 return {x,y,site}
}

export function fieldIsVisible(s:FieldContext&Pick<Save,'x'|'y'>,id:Wild,now:number,{reveal=false}:{reveal?:boolean}={}){
 const spot=fieldSpawn(s,id,now)
 return !!spot&&Math.hypot(s.x-spot.x,s.y-spot.y)<=(reveal?3.25:1.5)
}

export function nextFieldRespawn(s:FieldContext,now:number):number|undefined{
 if(!timestamp(now)||s.forestArea)return
 let next:number|undefined
 for(const id of ids)if(catalog[id][0]===s.region){
  const at=readyAt(s,id,now)
  if(at!==undefined&&(next===undefined||at<next))next=at
 }
 return next
}

// Call once, only when a real normal-field battle result is captured.
export function markFieldCapture(s:FieldContext,id:Wild,now:number,expectedSite?:number){
 const spawn=fieldSpawn(s,id,now)
 if(!spawn||expectedSite!==undefined&&spawn.site!==expectedSite)return false
 s.fieldCaptures={...s.fieldCaptures,[id]:{at:now,site:spawn.site}}
 return true
}
