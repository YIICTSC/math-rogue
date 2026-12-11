import {atIslandFacility} from './islandFacilityApproach';
import {canWalk,getConditions,getIslandForState,type IslandState} from './engine';
import {RESIDENT_IDS,type ResidentId} from './friendshipCatalog';
import {canMeetIslandResident,getIslandResidentIds} from './islandResidentProgression';
import {canUseIslandFieldStation,islandFieldStationWorld} from './islandFieldStations';
import {spendIslandEnergy} from './islandEnergy';
import {isMailTemplate,MAIL_TEMPLATE_IDS,MAIL_LIMIT_PER_RESIDENT,type MailTemplate,type ResidentMailRecord} from './residentMailCatalog';
export {MAIL_TEMPLATE_IDS,MAIL_LIMIT_PER_RESIDENT,type MailTemplate,type ResidentMailRecord} from './residentMailCatalog';
export interface ResidentMailLetter {
  residentId:ResidentId;template:MailTemplate;sentDay:number;replyDay:number;
  status:'pending'|'unread'|'read';reply:MailTemplate|null;variant:0|1;
}
export interface ResidentMailView {
  residentId:ResidentId;letters:ResidentMailLetter[];unread:number;canSend:boolean;
}
export type ResidentMailCode='post-closed'|'sent'|'read'|'need-mailbox'|'unknown-resident'|'unknown-template'|'clock-rollback'|
  'already-sent'|'need-energy'|'mailbox-full'|'already-read'|'not-arrived'|'no-letter';
export interface ResidentMailResult {state:IslandState;code:ResidentMailCode;letter?:ResidentMailLetter}
export function mailboxAvailable(state:IslandState):boolean {
  return !state.bambooExpedition.active&&canUseIslandFieldStation(islandFieldStationWorld(state),'mail',state.position);
}
export const POST_OFFICE_HOURS={open:9,close:18} as const;
export type MailLocation='home'|'post';
export function postOfficeAvailable(state:IslandState){
 if(atIslandFacility(state,'facility-post'))return true;
 const world=getIslandForState(state);
 return !state.bambooExpedition.active&&canWalk(world,state.position)&&world.entities.some(e=>e.id==='hall'&&
  Math.abs(e.x-state.position.x)+Math.abs(e.z-state.position.z)===1);
}
export function postOfficeOpen(state:IslandState){
 const {hour}=getConditions(state);
 return hour>=POST_OFFICE_HOURS.open&&hour<POST_OFFICE_HOURS.close;
}
function mailAccess(state:IslandState,origin:MailLocation):'need-mailbox'|'post-closed'|undefined{
 if(origin==='post')return !postOfficeAvailable(state)?'need-mailbox':!postOfficeOpen(state)?'post-closed':undefined;
 return !mailboxAvailable(state)?'need-mailbox':undefined;
}
export function sameResidentMail(a:IslandState,b:IslandState){
 return a.residentMailDay===b.residentMailDay&&RESIDENT_IDS.every(id=>{
  const first=a.residentMail[id]??[],second=b.residentMail[id]??[];
  return first.length===second.length&&first.every((letter,i)=>letter.sentDay===second[i].sentDay&&letter.read===second[i].read&&letter.template===second[i].template);
 });
}
function variantFor(id:ResidentId,record:ResidentMailRecord):0|1 {
  return (record.sentDay+RESIDENT_IDS.indexOf(id)+MAIL_TEMPLATE_IDS.indexOf(record.template))%2===0?0:1;
}
function view(id:ResidentId,record:ResidentMailRecord,day:number):ResidentMailLetter {
  const {template,sentDay,read}=record,replyDay=sentDay+1,arrived=day>=replyDay;
  return {residentId:id,template,sentDay,replyDay,status:arrived?(read?'read':'unread'):'pending',
    reply:arrived?template:null,variant:arrived?variantFor(id,record):0};
}
export function residentMailbox(state:IslandState):ResidentMailView[] {
  const {day}=getConditions(state);
  return getIslandResidentIds(state).map(residentId=>{
    const records=state.residentMail[residentId]??[];
    const letters=records.map(letter=>view(residentId,letter,day));
    return {residentId,letters,unread:letters.filter(letter=>letter.status==='unread').length,
      canSend:day>=state.residentMailDay&&!records.some(record=>record.sentDay>=day)&&
        (records.length<MAIL_LIMIT_PER_RESIDENT||records.some(record=>record.read))};
  });
}
export function sendResidentMail(state:IslandState,id:string,template:string,origin:MailLocation='home'):ResidentMailResult {
  const blocked=mailAccess(state,origin);if(blocked)return {state,code:blocked};
  if(!canMeetIslandResident(state,id))return {state,code:'unknown-resident'};
  if(!isMailTemplate(template))return {state,code:'unknown-template'};
  const {day}=getConditions(state),records=state.residentMail[id]??[];
  if(day<state.residentMailDay||records.some(record=>record.sentDay>day))return {state,code:'clock-rollback'};
  if(records.some(record=>record.sentDay===day))return {state,code:'already-sent'};
  const trim=records.length>=MAIL_LIMIT_PER_RESIDENT?records.findIndex(record=>record.read):-1;
  if(records.length>=MAIL_LIMIT_PER_RESIDENT&&trim<0)return {state,code:'mailbox-full'};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy'};
  const record:ResidentMailRecord={template,sentDay:day,read:false};
  return {state:{...paid,residentMailDay:day,residentMail:{...state.residentMail,
    [id]:[...records.filter((_,index)=>index!==trim),record]}},code:'sent',letter:view(id,record,day)};
}
export function readResidentReply(state:IslandState,id:string,sentDay?:number,origin:MailLocation='home'):ResidentMailResult {
  const blocked=mailAccess(state,origin);if(blocked)return {state,code:blocked};
  if(!canMeetIslandResident(state,id))return {state,code:'unknown-resident'};
  const {day}=getConditions(state),records=state.residentMail[id]??[];
  if(day<state.residentMailDay)return {state,code:'clock-rollback'};
  const record=sentDay===undefined
    ?records.find(entry=>entry.sentDay<day&&!entry.read)??records.filter(entry=>entry.sentDay<day).at(-1)??records.at(-1)
    :records.find(entry=>entry.sentDay===sentDay);
  if(!record)return {state,code:'no-letter'};
  const letter=view(id,record,day);
  if(letter.status==='pending')return {state,code:'not-arrived',letter};
  if(letter.status==='read')return {state,code:'already-read',letter};
  return {state:{...state,residentMailDay:day,residentMail:{...state.residentMail,
    [id]:records.map(entry=>entry===record?{...entry,read:true}:entry)}},code:'read',letter:{...letter,status:'read'}};
}
