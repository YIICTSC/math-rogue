import {canDuel,rivalPhase,rivals,type Rival,type Save,type School,type Region} from './biology'

export type FieldNpcRole='member'|'captain'|'rival'
export type FieldNpcActor={
 id:School|Rival
 interaction:School
 role:FieldNpcRole
 region:Region
 model?:'nagi'|`rival-${Rival}`
 x:number;y:number
 offsetX?:number;offsetY?:number
 ready:boolean
}
type Places=Readonly<Record<School,readonly [number,number,...unknown[]]>>
const district:Readonly<Partial<Record<Region,readonly [School,School]>>>={
 school:['member','captain'],water:['waterMember','waterCaptain'],mine:['mineMember','mineCaptain'],
 city:['cityMember','cityCaptain'],volcano:['volcanoMember','volcanoCaptain'],snow:['snowMember','snowCaptain'],
 stars:['starsMember','starsCaptain'],dragon:['dragonMember','dragonCaptain'],
}
/** Scene-only projection of the existing interaction map. Never adds a collider
 * or opens a duel: Meadow still owns interaction distance and story gating. */
export function fieldNpcCast(s:Save,places:Places,annex=false):FieldNpcActor[]{
 if(annex)return []
 const cast:FieldNpcActor[]=[]
 const leads=district[s.region]
 leads?.forEach((id,index)=>{
  const site=places[id]
  if(!site)return
  const [x,y]=site
  cast.push({id,interaction:id,role:index?'captain':'member',model:id==='waterCaptain'?'nagi':undefined,region:s.region,x,y,ready:canDuel(s,id)})
 })
 if(s.region==='school'&&places.rival){
  const [x,y]=places.rival
  const guests=rivals.filter(id=>rivalPhase(s,id)!=='locked')
  guests.forEach((id,n)=>cast.push({id,interaction:'rival',role:'rival',model:`rival-${id}`,region:s.region,x,y,
   offsetX:(n-(guests.length-1)/2)*.49,offsetY:-.13,ready:rivalPhase(s,id)==='first'||rivalPhase(s,id)==='second'}))
 }
 return cast
}
