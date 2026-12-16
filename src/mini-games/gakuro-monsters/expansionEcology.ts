import type {RegionalAnnexIndex} from './regionalAnnex'
import {expansionFamilies,expansionTraits,type ExpansionId} from './expansionSpecies'
import type {Region,Save} from './biology'


export type HabitatTile={x:number;y:number}
export type HabitatFeature='water'|'slow-water'|'shade'|'wood'|'rock'|'open'|'structure'|'warm'
export type HabitatField={width:number;height:number;at:(x:number,y:number)=>readonly HabitatFeature[];allow:(approach:HabitatTile)=>boolean}
export type HabitatPlacement={approach:HabitatTile;visual:HabitatTile;feature:HabitatFeature;source:HabitatTile;score:number}
type DielTime='dawn'|'day'|'dusk'|'night'
type Tag=NonNullable<ReturnType<typeof expansionTraits>>['habitat']
/** In order of preference: the physical object the player sees, then safe
 * secondary evidence. A bank stays walkable even if the inhabitant is not. */
export const habitatPreferences={
 pond:['slow-water','water'],rooftop:['structure','open'],garden:['wood','open'],hedge:['wood','shade'],courtyard:['open','structure'],
 canopy:['wood','shade'],understory:['shade','wood'],meadow:['open','wood'],deadwood:['wood','shade'],roots:['wood','shade'],
 wetland:['water','slow-water'],mudbank:['slow-water','water'],pool:['slow-water','water'],rapid:['water','slow-water'],shallows:['slow-water','water'],
 quarry:['rock','open'],cavern:['rock','shade'],tunnel:['rock','shade'],underground:['rock','shade'],ore:['rock','structure'],
 wires:['structure','open'],machines:['structure','rock'],terrace:['structure','open'],alley:['structure','shade'],roofgarden:['structure','wood'],
 ash:['warm','rock'],hothollow:['warm','rock'],springs:['warm','water'],ridge:['rock','warm'],fumarole:['warm','rock'],
 snowfield:['open','rock'],icebank:['water','slow-water'],moonwood:['wood','shade'],treeline:['wood','open'],icewater:['slow-water','water'],
 ruins:['structure','rock'],crystals:['rock','structure'],stones:['rock','open'],shadowgrove:['wood','shade'],observatory:['structure','open'],
 arch:['rock','structure'],terraces:['rock','open'],gorge:['rock','shade'],spring:['water','slow-water'],cliff:['rock','open'],
} as const satisfies Record<Tag,readonly HabitatFeature[]>
export function hasHabitatFeature(t:HabitatFeature[],name:HabitatFeature){if(!t.includes(name))t.push(name)}
const mix=(a:number,b:number,v:number)=>a+(b-a)*v
function habitatHash(id:string){let value=0;for(const c of id)value=(value*31+c.charCodeAt(0))>>>0;return value}
export const regionExpeditionFamilies=(region:Region)=>expansionFamilies.filter(r=>r.region===region)
export function expeditionFamily(id:string){
 const traits=expansionTraits(id)
 return traits&&expansionFamilies.find(row=>row.family===traits.family)
}
export function expeditionPopulation(s:Pick<Save,'roster'>,id:ExpansionId){
 const family=expeditionFamily(id)
 return family?s.roster.filter(friend=>expansionTraits(friend.id)?.family===family.family).length:0
}

export function habitatPlacement(id:ExpansionId,variation:number,field:HabitatField,time?:DielTime):HabitatPlacement|undefined{
 const traits=expansionTraits(id)
 if(traits?.stage!==1)return
 const wanted:readonly HabitatFeature[]=habitatPreferences[traits.habitat]
 const salt=habitatHash(id)%101
 const candidates:(HabitatPlacement&{rank:number;tie:number})[]=[]
 for(let y=1;y<field.height-1;y++)for(let x=1;x<field.width-1;x++){
  const approach={x,y}
  const floor=field.at(x,y)
  if(floor.includes('water')||floor.includes('slow-water'))continue
  let best:typeof candidates[number]|undefined
  for(let sy=Math.max(0,y-2);sy<Math.min(field.height,y+3);sy++)for(let sx=Math.max(0,x-2);sx<Math.min(field.width,x+3);sx++){
   const distance=Math.abs(x-sx)+Math.abs(y-sy)
   if(distance>2)continue
   const hints=field.at(sx,sy),rank=wanted.findIndex(f=>hints.includes(f))
   if(rank<0)continue
   const feature=wanted[rank],wet=feature==='water'||feature==='slow-water'
   // Aquatic creatures can be seen from a dry cardinal neighbor. Trees,
   // rocks and buildings use an offset outside the solid footprint.
   if(wet&&distance!==1)continue
   if((feature==='wood'||feature==='rock'||feature==='structure')&&distance===0)continue
   const score=100-rank*27-distance*13
   const tie=(salt*17+x*43+y*71)%101
   const pose=wet?{x:mix(x,sx,.80),y:mix(y,sy,.80)}:feature==='open'?approach:{x:mix(x,sx,.27),y:mix(y,sy,.27)}
   if(!best||score>best.score)best={approach,visual:pose,feature,source:{x:sx,y:sy},score,rank,tie}
  }
  if(best)candidates.push(best)
 }
 const order=(a:typeof candidates[number],b:typeof candidates[number])=>b.score-a.score||a.tie-b.tie
 const valid=candidates.sort(order).filter(p=>field.allow(p.approach))
 if(!valid.length)return
 // Rotate only among sites tied to the same best environmental feature, not
 // into a different habitat. Favorite times influence ordering, never access.
 const peak=valid[0].score
 const same=valid.filter(p=>p.feature===valid[0].feature&&p.score>=peak-13).slice(0,8)
 const pool=same.length>=2?same:valid.filter(p=>p.feature===valid[0].feature)
 const usable=pool.length>=2?pool:valid.slice(0,2)
 const light=time===traits.time&&traits.time!=='any'?1:0
 return usable[(Math.max(0,variation)+light)%usable.length]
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

