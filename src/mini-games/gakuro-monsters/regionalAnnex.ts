import type {Region} from './biology'

export type RegionalAnnexIndex=0|1|2
export type AnnexPosition=Readonly<{x:number;y:number}>
export const regionalAnnexIndices=[0,1,2] as const
type Site=readonly [ja:string,en:string]
const districts={
 school:[['朝霧の花時計','Morning Clock Garden'],['風見の土手','Windwatch Bank'],['放課後の雑木庭','After-school Copse']],
 forest:[['しだの回廊','Fern Gallery'],['しずくの広場','Dripping Glade'],['こだまの木道','Echo Boardwalk']],
 water:[['ひかりの中州','Glinting River Island'],['小魚の水路','Minnow Channels'],['葦の船着き','Reed Landing']],
 mine:[['結晶の切り通し','Crystal Cutting'],['石段の採石場','Terraced Quarry'],['琥珀の谷','Amber Valley']],
 city:[['風車の設備庭','Windmill Yard'],['灯りの屋外回廊','Lamplit Walk'],['部品の広場','Circuit Commons']],
 volcano:[['湯けむりの小径','Steam Trail'],['日だまり火成棚','Sunlit Lava Shelf'],['赤土の台地','Red-Earth Plateau']],
 snow:[['つららの沢','Icicle Ravine'],['白樺の丘','Birch Rise'],['風紋の雪原','Snow-Dune Plain']],
 stars:[['月光の庭','Moonlit Court'],['星影の小橋','Starlit Crossing'],['空鳴りの原っぱ','Skychime Meadow']],
 dragon:[['竜鱗の尾根','Dragonscale Ridge'],['風穴の道','Windcave Trail'],['もう一つの星見台','Second Starwatch']],
} as const satisfies Record<Region,readonly [Site,Site,Site]>
export const regionalAnnexRegions=Object.keys(districts) as Region[]

const c=(x:number,y:number):AnnexPosition=>({x,y})
const originPairs:Readonly<Record<Region,readonly (readonly [AnnexPosition,AnnexPosition])[]>>=Object.fromEntries(
 regionalAnnexRegions.map(region=>[region,[
   [c(region==='water'||region==='city'||region==='volcano'||region==='snow'?4:5,0),c(region==='water'||region==='city'||region==='volcano'||region==='snow'?4:5,1)],
   [c(0,6),c(1,6)],
   [c(14,6),c(13,6)],
 ]]),
) as unknown as Readonly<Record<Region,readonly (readonly [AnnexPosition,AnnexPosition])[]>>
type Palette=Readonly<{grass:number;edge:number;path:number;water:number;stone:number;accent:number}>
const palettes:Record<Region,Palette>={
 school:{grass:0x79aa6e,edge:0x4c865e,path:0xd9c195,water:0x69bcc2,stone:0x6b8e76,accent:0xffcf70},
 forest:{grass:0x407f55,edge:0x28614c,path:0x9b9c68,water:0x5db8a7,stone:0x42765a,accent:0xd9efa0},
 water:{grass:0x79a684,edge:0x518f76,path:0xd0b998,water:0x60adcf,stone:0x597d83,accent:0xaafae8},
 mine:{grass:0xada692,edge:0x776e73,path:0xd1b296,water:0x56889e,stone:0x7e778e,accent:0xc9aeff},
 city:{grass:0x78978b,edge:0x526974,path:0xb0bbb4,water:0x68a3be,stone:0x687b8d,accent:0xffd869},
 volcano:{grass:0xba8a72,edge:0x886363,path:0xd4ab7b,water:0xe29467,stone:0x765553,accent:0xffd085},
 snow:{grass:0xccdce3,edge:0x8ba9c0,path:0xece7e0,water:0x87c9e3,stone:0x93aabb,accent:0xffca89},
 stars:{grass:0x757ea6,edge:0x535478,path:0xb0a5bd,water:0x788bc5,stone:0x6f6998,accent:0xffdb9d},
 dragon:{grass:0xa09486,edge:0x74676e,path:0xc7ad8c,water:0x749aab,stone:0x897e8e,accent:0xe8c4ff},
}
export type RegionalAnnex=Readonly<{
 region:Region;index:RegionalAnnexIndex;ja:string;en:string;palette:Palette
 mainExit:AnnexPosition;mainArrival:AnnexPosition;exit:AnnexPosition;arrival:AnnexPosition
 feature:AnnexPosition;habitatSlots:readonly AnnexPosition[];mask:readonly string[]
}>

/** Three distinct route layouts per district, with regional variation in ponds and berms.
 * Keeping the old local cell size makes the expedition an additive network, not a save migration. */
function make(region:Region,index:RegionalAnnexIndex):RegionalAnnex{
 const variant=regionalAnnexRegions.indexOf(region)
 const mask=Array.from({length:10},(_,y)=>Array.from({length:15},(_,x):string=>x===0||x===14||y===0||y===9?'#':'.'))
 const wet=region==='water'||region==='forest'||region==='volcano'||region==='snow'||index===1
 const place=(x:number,y:number,w:number,h:number,kind:string)=>{
  for(let py=y;py<y+h;py++)for(let px=x;px<x+w;px++)mask[py][px]=kind
 }
 if(index===0){
  place(4,3,4,2,wet?'~':'#');place(8+(variant%2),5,3,2,'#');place(2,1,2,1,'#');place(11,2+(variant%2),2,1,wet?'~':'#')
 }else if(index===1){
  place(5,2,2,4,wet?'~':'#');place(9,4,2,3,'#');place(2,6+(variant%2),2,1,'#');place(11,2,2+(variant%2),2,wet?'~':'#')
 }else{
  place(3,2,2,3,'#');place(7,3,1+(variant%2),3,wet?'~':'#');place(9,6,3,1,'#');place(11,2,2,2,'#')
 }
 place(5+variant,8,1,1,variant%3===0&&wet?'~':'#')
 const exit=index===0?c(3,8):index===1?c(13,6):c(1,6)
 const arrival=index===0?c(3,7):index===1?c(12,6):c(2,6),feature=c(12,7)
 const habitatSlots=[c(3,5),c(8,1),c(12,5),c(4+index,8)]
 for(const {x,y} of [exit,arrival,feature,...habitatSlots])mask[y][x]='.'
 const [ja,en]=districts[region][index], [mainExit,mainArrival]=originPairs[region][index]
 return {region,index,ja,en,palette:palettes[region],mainExit,mainArrival,exit,arrival,feature,habitatSlots,mask:mask.map(row=>row.join(''))}
}
const maps=Object.fromEntries(regionalAnnexRegions.map(region=>[region,regionalAnnexIndices.map(index=>make(region,index))])) as Record<Region,RegionalAnnex[]>
export function regionalAnnexAt(region:Region,index:RegionalAnnexIndex|undefined):RegionalAnnex|undefined{
 return index===0||index===1||index===2?maps[region]?.[index]:undefined
}
export function regionalAnnexes(region:Region):readonly RegionalAnnex[]{return maps[region]}
export function regionalAnnexWalkable(map:RegionalAnnex,p:AnnexPosition):boolean{
 return Number.isInteger(p.x)&&Number.isInteger(p.y)&&map.mask[p.y]?.[p.x]==='.'
}
export function regionalPassageCell(map:RegionalAnnex,inside:boolean){return inside?map.exit:map.mainExit}
type AnnexSave={region:Region;regionalAnnex?:RegionalAnnexIndex;forestArea?:unknown;volcanoArea?:unknown;x:number;y:number}
export function validRegionalAnnex(s:AnnexSave){
 if(s.regionalAnnex===undefined)return true
 const map=regionalAnnexAt(s.region,s.regionalAnnex)
 return !!map&&!s.forestArea&&!s.volcanoArea&&regionalAnnexWalkable(map,s)
}
export function followRegionalAnnex(s:AnnexSave,index:RegionalAnnexIndex):boolean{
 if(s.forestArea||s.volcanoArea||s.regionalAnnex!==undefined&&s.regionalAnnex!==index)return false
 const map=regionalAnnexAt(s.region,index)
 if(!map)return false
 const inside=s.regionalAnnex!==undefined,exit=regionalPassageCell(map,inside)
 if(Math.max(Math.abs(s.x-exit.x),Math.abs(s.y-exit.y))>1)return false
 if(inside)delete s.regionalAnnex
 else s.regionalAnnex=index
 Object.assign(s,inside?map.mainArrival:map.arrival)
 return true
}

/** Plants always occupy existing obstacle cells, so scenery and ecology never
 * change collision. Moonlit Court has a continuous shadow grove beside the path. */
export function regionalAnnexHasTree(map:RegionalAnnex,x:number,y:number):boolean{
 if(map.mask[y]?.[x]!=='#')return false
 if(map.region==='stars')return map.index===0&&x>=4&&x<=7&&y>=3&&y<=4
 const nature=map.region==='school'||map.region==='forest'||map.region==='water'||map.region==='snow'
 return nature&&((x*73+y*41+17*map.index)%19)%3===0
}
