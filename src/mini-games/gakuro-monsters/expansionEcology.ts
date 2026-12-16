import type {RegionalAnnexIndex} from './regionalAnnex'
import {expansionFamilies,expansionTraits,type ExpansionId} from './expansionSpecies'
import type {Region,Save} from './biology'

type Tile={x:number;y:number}
const spots={
 school:[[2,4],[4,4],[7,4],[11,4],[7,7],[10,6],[11,8],[6,6]],
 forest:[[2,5],[4,3],[5,2],[7,4],[8,5],[10,6],[11,7],[12,8]],
 water:[[3,2],[4,6],[6,5],[8,3],[10,6],[11,4],[12,5],[12,7]],
 mine:[[2,3],[4,3],[5,5],[6,5],[8,4],[10,5],[11,6],[12,7]],
 city:[[3,3],[4,4],[5,6],[6,5],[8,6],[10,5],[11,5],[12,6]],
 volcano:[[3,2],[4,4],[5,5],[7,5],[9,5],[10,6],[11,7],[12,6]],
 snow:[[2,3],[3,4],[5,3],[6,5],[8,5],[10,5],[11,6],[12,7]],
 stars:[[2,3],[3,4],[5,3],[6,5],[8,5],[9,6],[10,6],[12,5]],
 dragon:[[2,3],[3,5],[5,4],[6,5],[8,5],[9,6],[10,6],[12,6]],
} as const satisfies Record<Region,readonly (readonly [number,number])[]>

export const regionExpeditionFamilies=(region:Region)=>expansionFamilies.filter(r=>r.region===region)
export function expeditionFamily(id:string){
 const traits=expansionTraits(id)
 return traits&&expansionFamilies.find(row=>row.family===traits.family)
}
export function expeditionPopulation(s:Pick<Save,'roster'>,id:ExpansionId){
 const family=expeditionFamily(id)
 return family?s.roster.filter(friend=>expansionTraits(friend.id)?.family===family.family).length:0
}
export function expeditionSite(region:Region,id:ExpansionId,population:number,allow:(p:Tile)=>boolean):Tile|undefined{
 const rows=regionExpeditionFamilies(region)
 const order=rows.findIndex(row=>row.forms[0].id===id)
 if(order<0)return
 const positions=spots[region].map(([x,y])=>({x,y}))
 // A valid habitat landmark is preferable to the roadside fallback. Filter the
 // entire ordered pool before rotating, so capturing moves the trace to a new
 // reachable site rather than leaving it at the first eligible tile.
 const pool=Array.from({length:positions.length},(_,i)=>positions[(order+i)%positions.length]).filter(allow)
 if(pool.length)return pool[population%pool.length]
 // Authored plots must not leave a family unobtainable after geometry changes.
 const reserve:Tile[]=[]
 for(let y=2;y<=8;y++)for(let x=2;x<=12;x++){const p={x,y};if(allow(p))reserve.push(p)}
 return reserve.length?reserve[(order+population)%reserve.length]:undefined
}
const annexFamilies={
 school:['paperhide','chalkfin','lintloom'],
 forest:['mossbell','duskhopper','lichenlamp'],
 water:['silttoad','tidelily','rippleshell'],
 mine:['copperclaw','micaeater','carbontorch'],
 city:['wirejay','glassback','cogslug'],
 volcano:['steamorchid','lavaprawn','cindergoat'],
 snow:['iceringseal','pinecrystal','snowgrouse'],
 stars:['lunarspore','starcradle','orbitwing'],
 dragon:['thunderspine','windnek','terracarapace'],
} as const satisfies Record<Region,readonly [string,string,string]>
export function expeditionAnnex(region:Region,id:string):RegionalAnnexIndex|undefined{
 const family=expansionTraits(id)?.family
 const index=(annexFamilies[region] as readonly string[]).findIndex(row=>row===family)
 return index===0||index===1||index===2?index:undefined
}
