/** Guren field annex: independent of the school district and forest ridge. */
export type CraterCell=Readonly<{x:number;y:number}>
export type CraterEntranceId='rim'|'ravine'

export const craterSize={width:15,height:10} as const
export const craterMask=[
 '###############',
 '#..#.......#..#',
 '#.............#',
 '#....#####....#',
 '#....#####....#',
 '#....#####....#',
 '#....#####....#',
 '#.............#',
 '#..#.......#..#',
 '###############',
] as const

export function craterWalkable({x,y}:CraterCell){
 return Number.isInteger(x)&&Number.isInteger(y)&&craterMask[y]?.[x]==='.'
}
export const craterBlocked=craterMask.flatMap((row,y)=>Array.from(row,(cell,x)=>cell==='#'?[x,y] as const:null).filter(p=>p!==null))

// Coordinates match the tile-space renderer and accept fractions for the
// terrain mesh and moving actor contacts. Out-of-board samples stay finite.
const smooth=(v:number)=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x)}
export function craterHeight(x:number,y:number){
 if(!Number.isFinite(x)||!Number.isFinite(y))return 0
 const basin=smooth((y-2)/5)
 const lip=.14*Math.sin(Math.max(0,Math.min(14,x))*Math.PI/7)
 return .91-1.18*basin+lip
}

type CraterLink=Readonly<{id:CraterEntranceId;mainExit:CraterCell;mainArrival:CraterCell;craterExit:CraterCell;craterArrival:CraterCell;ja:string;en:string}>
export const craterLinks=[
 {id:'rim',mainExit:{x:11,y:3},mainArrival:{x:11,y:4},craterExit:{x:1,y:4},craterArrival:{x:2,y:4},ja:'火口縁の北口',en:'North crater rim'},
 {id:'ravine',mainExit:{x:13,y:7},mainArrival:{x:12,y:7},craterExit:{x:13,y:7},craterArrival:{x:12,y:7},ja:'湯けむり谷の南口',en:'South steam ravine'},
] as const satisfies readonly CraterLink[]

export function craterLinkAt(side:'main'|'crater',p:CraterCell){
 return craterLinks.find(link=>{
  const c=side==='main'?link.mainExit:link.craterExit
  return c.x===p.x&&c.y===p.y
 })
}

export const craterObservations=[
 {id:'sunny-updraft',kind:'rim',cell:{x:8,y:2},ja:'日なたの上昇気流',en:'Updraft on the sunny rim',
  noticeJa:'日なたの岩の上では、草の穂が上へなびくことがある。谷底では白い湯気が低いところにも残っている。',
  noticeEn:'Above the sunlit rock, grass tips sometimes sway upward. Down in the ravine, wisps of steam also linger close to the ground.',
  promptJa:'高い尾根と低い谷で、風やしめり気の見え方を比べてみよう。',
  promptEn:'Compare the signs of moving air and moisture on the ridge and in the ravine.'},
 {id:'ravine-condensation',kind:'ravine',cell:{x:8,y:7},ja:'湯けむり谷の水の粒',en:'Droplets in the steam ravine',
  noticeJa:'湯気が流れる先では、日陰の冷たい岩に小さな水の粒がついている。日なたの尾根の岩は乾いている。',
  noticeEn:'Downwind of the steam, tiny droplets cling to cool, shaded rock. The rock on the sunny ridge is dry.',
  promptJa:'水の粒が残りやすいのは、岩があたたかい場所と冷たい場所のどちらかな？',
  promptEn:'Where do droplets linger more readily: on warm rock or on cool rock?'},
] as const
export type CraterObservationId=(typeof craterObservations)[number]['id']
