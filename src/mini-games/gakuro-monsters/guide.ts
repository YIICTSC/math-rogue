import {legendResearch} from './legendaryResearch'
import {expeditionFamily} from './expansionEcology'
import * as bio from './biology'
import type {Id, Region, Save, Wild} from './biology'

// A location is the family's acquisition route, never a promise that the
// evolved form can be caught there. Tests cross-check all 20 wild marks.
export const wildHome:Record<Wild,Region>={
 ember:'school',leaf:'school',aqua:'school',silk:'school',glint:'forest',spore:'forest',
 ripple:'water',reed:'water',geode:'mine',mole:'mine',spark:'city',coil:'city',
 spring:'volcano',cinder:'volcano',fluff:'snow',floe:'snow',wisp:'stars',veil:'stars',scale:'dragon',fang:'dragon'
}
export const guideZones=['school','forest','water','mine','city','volcano','snow','stars','dragon','event'] as const
export type Zone=typeof guideZones[number]
export const guideFilters=['all','seen','caught','observed','variant','hidden'] as const
export type Filter=typeof guideFilters[number]
export function family(id:Id){
 const legend=legendResearch(id)
 if(legend)return {root:id,forms:[id],wild:undefined,zone:legend.region}
 const habitat=expeditionFamily(id)
 if(habitat)return {root:habitat.forms[0].id,forms:habitat.forms.map(f=>f.id),wild:undefined,zone:habitat.region}
 let root:Id=bio.isCrab(id)?'crab':id
 for(const seen=new Set<Id>();root!=='crab'&&!seen.has(root);){
  seen.add(root)
  const prior:Id|undefined=bio.ids.find(k=>bio.nextForm(k)===root)
  if(!prior)break
  root=prior
 }
 const forms:Id[]=root==='crab'?['crab','pincer','bulwark']:[root]
 if(root!=='crab')for(let next=bio.nextForm(root);next&&!forms.includes(next);next=bio.nextForm(next))forms.push(next)
 const wild=bio.wildlife.find(k=>k===root)
 const zone:Zone=wild?wildHome[wild]:bio.riverForm(root)?'water':bio.sensorForm(root)?'city':bio.batForm(root)?'mine':bio.coneForm(root)?'volcano':bio.haulerForm(root)?'snow':bio.skyTraceForm(root)?'stars':bio.glideStudyForm(root)?'dragon':'event'
 return {root,forms,wild,zone}
}
const fold=(q:string)=>q.normalize('NFKC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
const fieldNote=(s:Save,id:Id)=>(id==='glidlet'||id==='starroller'||id==='earbat'||id==='conelet')&&s.seen.includes(id)||s.snowLoad===2&&id==='sledbug'||s.senses===15&&bio.sensorBase(id)||s.river===2&&bio.riverBase(id)||s.observed.some(k=>k===id)||!!s.diel?.logs.some(k=>k===id)
function entry(s:Save,id:Id){
 const number=bio.ids.indexOf(id)+1
 return s.seen.includes(id)?{number,id,name:bio.name(id),caught:s.caught.includes(id),observed:fieldNote(s,id),variant:bio.hasVariant(s,id)}
  :{number,id:null,name:'???',caught:false,observed:false,variant:false}
}
export function guideRows(s:Save,q='',status:Filter='all',zone:'all'|Zone='all'){
 const query=fold(q),digits=query.match(/^#?([0-9]+)$/)
 return bio.ids.map(id=>entry(s,id)).filter(row=>{
  if(query&&(digits?Number(digits[1])!==row.number:!row.id||!fold(row.name).includes(query)))return false
  if(!row.id)return zone==='all'&&(status==='all'||status==='hidden')
  if(zone!=='all'&&zone!==family(row.id).zone)return false
  return status==='all'||status==='seen'||(status!=='hidden'&&row[status])
 })
}
export function guideFile(s:Save,id:Id){
 if(!s.seen.includes(id))return
 const route=family(id)
 const members=s.roster.flatMap((p,i)=>p.id===id?[i]:[])
 const checks={seen:true,caught:s.caught.includes(id),
  ...((bio.wildlife.some(k=>k===id)||bio.dielTarget(id)||bio.riverBase(id)||bio.sensorBase(id)||id==='sledbug'||id==='conelet'||id==='earbat'||id==='starroller'||id==='glidlet')?{observed:fieldNote(s,id)}:{}),
  ...(['silk','wing','ripple','chime'].includes(id)?{variant:bio.hasVariant(s,id)}:{})}
 return {entry:entry(s,id),zone:route.zone,wild:route.wild,forms:route.forms.map(k=>entry(s,k)),members,checks}
}
// No random stand-ins. An evolved-away form only has an archived list of
// family techniques, never an invented level, nature or personal hand.
export function guideDeck(s:Save,id:Id,index:number){
 const p=s.roster[index]
 if(!s.caught.includes(id)||!Number.isSafeInteger(index)||!p||p.id!==id)return
 const order=bio.deck(p),chosen=bio.slots(p)
 const cards=bio.catalog(p).flatMap((card,slot)=>{
  if(slot===5&&!bio.hasFinisher(id)||id==='crab'&&(slot===4||slot===5))return []
  const editable=bio.editable(p,s.study,slot)
  return [{slot,card,editable,learned:editable||order.includes(slot),copies:order.filter(j=>j===slot).length,
   chosen:chosen.filter(j=>j===slot).length}]
 })
 return {cards,order,chosen:[...chosen]}
}
