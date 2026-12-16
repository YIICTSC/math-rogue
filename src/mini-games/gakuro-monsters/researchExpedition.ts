import * as bio from './biology'

export const expeditionRegions=['school','forest','water','mine','city','volcano','snow','stars','dragon'] as const satisfies readonly bio.Region[]

export type ResearchExpeditionPlan={
 from:bio.Region
 destination:bio.Region
 hops:readonly bio.Region[]
 arrival:Pick<bio.Save,'region'|'x'|'y'>
}

const isRegion=(value:unknown):value is bio.Region=>expeditionRegions.some(region=>region===value)
function canPlan(value:unknown):value is bio.Save{
 if(!value||typeof value!=='object')return false
 const s=value as bio.Save
 try{return isRegion(s.region)&&bio.valid(s)&&bio.towerOpen(s)}catch{return false}
}
function route(s:bio.Save,destination:bio.Region):ResearchExpeditionPlan|null{
 if(s.region===destination)return null
 const from=s.region,start=expeditionRegions.indexOf(from),end=expeditionRegions.indexOf(destination)
 if(start<0||end<0)return null
 const direction=start<end?1:-1
 const draft={...s},hops:bio.Region[]=[]
 for(let i=start+direction; i!==end+direction; i+=direction){
  const next=expeditionRegions[i]!
  bio.travel(draft,next)
  if(draft.region!==next)return null
  hops.push(next)
 }
 if(!bio.valid(draft))return null
 return {from,destination,hops,arrival:{region:draft.region,x:draft.x,y:draft.y}}
}

export function planResearchExpedition(s:unknown,destination:unknown):ResearchExpeditionPlan|null{
 return isRegion(destination)&&canPlan(s)?route(s,destination):null
}
export function researchExpeditionDestinations(s:unknown):bio.Region[]{
 return canPlan(s)?expeditionRegions.filter(region=>route(s,region)!==null):[]
}
