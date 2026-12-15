export type AnnexCell=Readonly<{x:number;y:number}>
export type AnnexEntranceId='lookout'|'grove'

export const forestAnnexId='ridge' as const
export const ridgeSize={width:15,height:10} as const
export const ridgeMask=[
 '###############',
 '#....#####....#',
 '#.....###.....#',
 '##....###....##',
 '#.....###.....#',
 '#.............#',
 '#...#####.....#',
 '#...#####.....#',
 '#.............#',
 '###############',
] as const
const isCell=({x,y}:AnnexCell)=>Number.isInteger(x)&&Number.isInteger(y)
export function ridgeWalkable(p:AnnexCell):boolean{
 return isCell(p)&&ridgeMask[p.y]?.[p.x]==='.'
}
export const ridgeBlocked=ridgeMask.flatMap((row,y)=>Array.from(row,(cell,x)=>cell==='#'?[x,y] as const:null).filter(p=>p!==null))
// Decorative tree instances are a subset of blockers. The other blockers can
// be built as moss cliff, gorge, pond, or berm rather than more tree copies.
export const ridgeTrees=[[1,0],[3,0],[6,1],[9,1],[7,2],[0,3],[13,3],[7,4],[8,4],[0,6],[4,6],[8,7],[14,7],[2,9],[5,9],[10,9],[13,9]] as const
type AnnexLink=Readonly<{id:AnnexEntranceId;mainExit:AnnexCell;mainArrival:AnnexCell;ridgeExit:AnnexCell;ridgeArrival:AnnexCell;ja:string;en:string}>
export const ridgeLinks=[
 {id:'lookout',mainExit:{x:12,y:4},mainArrival:{x:11,y:4},ridgeExit:{x:1,y:5},ridgeArrival:{x:2,y:5},ja:'木漏れびの見晴らし道',en:'Canopy lookout trail'},
 {id:'grove',mainExit:{x:12,y:8},mainArrival:{x:11,y:8},ridgeExit:{x:13,y:8},ridgeArrival:{x:12,y:8},ja:'しめった谷の小道',en:'Wet grove trail'},
] as const satisfies readonly AnnexLink[]
export const ridgeObservations=[
 {id:'canopy-light',kind:'lookout',cell:{x:7,y:5},ja:'林冠の光の窓',en:'Canopy skylight',
   noticeJa:'木の葉の切れ目から、丸い光の模様が地面に落ちる。少し離れた木の下は日陰のまま。',
   noticeEn:'Round spots of light fall through a gap in the leaves. Under the trees nearby, the ground stays shaded.',
   promptJa:'同じ森でも、どこなら葉に光が届きやすいかな？',promptEn:'Where in this forest would light reach leaves more easily?'},
 {id:'wet-leaf',kind:'grove',cell:{x:9,y:8},ja:'谷の葉のうら',en:'Leaves in the wet grove',
   noticeJa:'谷の葉をよく見ると、日陰の葉の裏に水の粒。開けた道側の葉では粒が少ない。',
   noticeEn:'Drops cling to the undersides of leaves in the shaded grove. The leaves by the open trail have fewer drops.',
   promptJa:'光が多い場所と、しずくが残る場所のちがいを見比べよう。',promptEn:'Compare the brighter places with the ones where droplets remain.'},
] as const

export function ridgeLinkAt(side:'main'|'ridge',p:AnnexCell):AnnexLink|undefined{
 return ridgeLinks.find(link=>{
  const v=side==='main'?link.mainExit:link.ridgeExit
  return v.x===p.x&&v.y===p.y
 })
}
