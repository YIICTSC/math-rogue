import {regionExpeditionFamilies,expeditionAnnex} from './expansionEcology'
import {expansionTraits,type ExpansionId} from './expansionSpecies'
import type {Save} from './biology'

export type AnnexWildCaptures=Partial<Record<ExpansionId,{at:number;count:number}>>
export const ANNEX_WILD_REST_MS=20_000

export function annexWildId(s:Pick<Save,'region'|'regionalAnnex'|'forestArea'|'volcanoArea'>):ExpansionId|undefined{
 if(s.regionalAnnex!==undefined)return regionExpeditionFamilies(s.region).map(row=>row.forms[0].id).find(id=>expeditionAnnex(s.region,id)===s.regionalAnnex)
 if(s.region==='forest'&&s.forestArea==='ridge')return 'ex-canopyfox-1'
 if(s.region==='volcano'&&s.volcanoArea==='crater')return 'ex-ashskink-1'
}
export function validAnnexWildCaptures(value:unknown){
 if(value===undefined)return true
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).length<=29&&
 Object.entries(value).every(([id,v])=>expansionTraits(id)?.stage===1&&!!v&&
  Number.isSafeInteger(v.at)&&v.at>=0&&Number.isSafeInteger(v.count)&&v.count>=1&&v.count<=1_000_000_000)
}
export function annexWildRespawn(s:Save,now:number){
 const id=annexWildId(s),record=id?s.annexWildCaptures?.[id]:undefined
 // If the wall clock was corrected after a capture, don't strand a habitat forever.
 return record&&now>=record.at-ANNEX_WILD_REST_MS&&now<record.at+ANNEX_WILD_REST_MS?record.at+ANNEX_WILD_REST_MS:undefined
}
export function markAnnexWildCapture(s:Save,id:string,now:number){
 const native=annexWildId(s)
 if(native!==id||!native)return
 const prior=s.annexWildCaptures?.[native]?.count??0
 s.annexWildCaptures={...s.annexWildCaptures,[native]:{at:now,count:Math.min(1_000_000_000,prior+1)}}
}
