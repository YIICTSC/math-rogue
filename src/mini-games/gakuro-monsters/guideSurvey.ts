import type {Save,Id} from './biology'
import {family,guideFile,guideRows,type Zone} from './guide'

export const studyKinds=['befriend','observe','pattern'] as const
export type StudyKind=typeof studyKinds[number]

// Only project public guide records. Never derive a location or task from an
// unseen species, or treat a missing optional checklist flag as a missing note.
export function guideSurvey(s:Save,query='',zone:'all'|Zone='all'){
 const tasks=guideRows(s,query,'seen',zone).flatMap(row=>{
  if(!row.id)return []
  const id:Id=row.id,file=guideFile(s,id)
  if(!file)return []
  const {checks}=file,goals:StudyKind[]=[]
  if(!checks.caught)goals.push('befriend')
  if(checks.observed===false)goals.push('observe')
  if(checks.variant===false)goals.push('pattern')
  if(!goals.length)return []
  return [{id,number:row.number,name:row.name,zone:file.zone,goals,evolve:family(id).root!==id}]
 })
 return tasks.sort((a,b)=>Number(b.zone===s.region)-Number(a.zone===s.region)||a.number-b.number)
}
