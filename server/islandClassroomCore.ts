import {createHash,randomBytes} from 'node:crypto';
import {
 CLASS_CAP,CLASS_TEAM_CAP,CLASS_TEAMS,CLASS_TILES,CLASS_HISTORY,CLASS_ID,CLASS_IDENT,CLASS_INVITE,MAX_CLASS_REV,
 classSubject,classKit,classExhibit,isInt,readClassAssignments,readClassExhibits,readClassGroups,type ClassroomAssignment,
 type ClassroomDisplay,type ClassroomEvent,type ClassroomRole,type ClassroomRoster,type ClassroomTeam,type ClassroomView,type ClassroomQuestion,type ClassroomSummary,
} from '../src/mini-games/gakuro-island/islandClassroomWire';
import {readClassroomUnit} from '../src/mini-games/gakuro-island/islandClassroomCatalog';
import {createClassDeck,mainBankQuestion,readClassDeck,type ClassDeck} from './islandClassroomMainBank';
import {classroomProblem} from './islandClassroomProblems';
import {GARDEN_OP,GARDEN_PLOTS,GARDEN_LIMIT,applyGardenCommand,emptyGarden,gardenView,readGardenState,type GardenState} from '../src/mini-games/gakuro-island/islandSharedGarden';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';

type VerifiedIdentity=Readonly<{issuer:string;tenant:string;subject:string;role:ClassroomRole;classScope?:string}>;
export type SchoolIdentityVerifier=(credential:string)=>Promise<VerifiedIdentity|null>;
type Person=ClassroomRoster&Readonly<{id:string}>;
type Op=Readonly<{id:string;actor:string}>;
type Progress=Readonly<{seat:number;id:number;correct:number}>;
type Backup=Readonly<{rev:number;groups:readonly ClassroomTeam[];assignments:readonly ClassroomAssignment[];exhibits:readonly ClassroomDisplay[]}>;
export type ClassroomState=Readonly<{
 v:1;id:string;owner:string;school:string;code:string;joinOpen:boolean;archived?:boolean;rev:number;roster:readonly Person[];
 groups:readonly ClassroomTeam[];assignments:readonly ClassroomAssignment[];exhibits:readonly ClassroomDisplay[];
 decks?:readonly ClassDeck[];progress?:readonly Progress[];farm?:GardenState;farmTeams?:readonly number[];audit:readonly ClassroomEvent[];ops:readonly Op[];backups:readonly Backup[];
}>;
type Actor=Readonly<{id:string;school:string;role:ClassroomRole}>;
type Reply=Readonly<{kind:'ok'|'denied'|'invalid'|'stale'|'duplicate'|'full'|'storage'|'correct'|'retry';classroom?:ClassroomView;summary?:ClassroomSummary;role?:ClassroomRole;question?:ClassroomQuestion}>;
export type ClassroomStore={
 get:(id:string)=>ClassroomState|null;
 find:(code:string)=>ClassroomState|null;
 insert:(record:ClassroomState)=>boolean;
 commit:(id:string,expected:number,next:ClassroomState)=>boolean;
 remove:(id:string,expected:number,owner:string)=>boolean;
};
const kinds=new Set(['join','move-team','swap-teams','enable','lock','paint','exhibit','assignment','delete-assignment','backup','restore','join-policy','answer','farm','archive']);
const hash=(label:string,data:readonly string[])=>createHash('sha256').update(label+'\0'+JSON.stringify(data)).digest('hex');
const exact=(v:unknown,test:RegExp):v is string=>typeof v==='string'&&test.test(v);
const classroomGroups=()=>Array.from({length:CLASS_TEAMS},()=>({edit:false,tiles:Array(CLASS_TILES).fill('grass')} as ClassroomTeam));
const teamsFit=(roster:readonly ClassroomRoster[])=>Array.from({length:CLASS_TEAMS},(_,n)=>roster.filter(p=>p.team===n).length)
 .every(count=>count<=CLASS_TEAM_CAP);

export function readClassroomState(raw:unknown):ClassroomState|null{
 const d=visitRecord(raw);
 if(!d||d.v!==1||!exact(d.id,CLASS_ID)||!exact(d.owner,CLASS_IDENT)||!exact(d.school,CLASS_IDENT)||!exact(d.code,CLASS_INVITE)
  ||typeof d.joinOpen!=='boolean'||d.archived!==undefined&&typeof d.archived!=='boolean'||d.archived===true&&d.joinOpen!==false||!isInt(d.rev,MAX_CLASS_REV)||!Array.isArray(d.roster)||d.roster.length>CLASS_CAP
  ||!Array.isArray(d.audit)||d.audit.length!==Math.min(CLASS_HISTORY,d.rev)||!Array.isArray(d.ops)||d.ops.length!==d.audit.length
  ||!Array.isArray(d.backups)||d.backups.length>4)return null;
 const farm=d.farm===undefined?emptyGarden():readGardenState(d.farm);
 const farmTeams=d.farmTeams===undefined?Array(CLASS_TEAMS).fill(0):d.farmTeams;
 if(!farm||!Array.isArray(farmTeams)||farmTeams.length!==CLASS_TEAMS||!farmTeams.every(n=>isInt(n,GARDEN_LIMIT))
  ||farmTeams.reduce((a,b)=>a+b,0)>farm.harvest)return null;
 const groups=readClassGroups(d.groups),assignments=readClassAssignments(d.assignments,d.rev),exhibits=readClassExhibits(d.exhibits);
 if(!groups||!assignments||!exhibits)return null;
 const roster:Person[]=[],audit:ClassroomEvent[]=[],ops:Op[]=[],backups:Backup[]=[],progress:Progress[]=[];
 const ids=new Set<string>(),seats=new Set<number>(),keys=new Set<string>();
 for(const x of d.roster){
  const p=visitRecord(x);
  if(!p||!exact(p.id,CLASS_IDENT)||p.id===d.owner||ids.has(p.id)||!isInt(p.seat,CLASS_CAP)||p.seat===0||seats.has(p.seat)
    ||!isInt(p.team,CLASS_TEAMS-1)||typeof p.enabled!=='boolean')return null;
  ids.add(p.id);seats.add(p.seat);roster.push({id:p.id,seat:p.seat,team:p.team,enabled:p.enabled});
 }
 if(!teamsFit(roster))return null;
 for(let i=0;i<d.audit.length;i++){
  const e=visitRecord(d.audit[i]),op=visitRecord(d.ops[i]),rev=d.rev-d.audit.length+i+1;
  if(!e||e.rev!==rev||!isInt(e.seat,CLASS_CAP)||e.seat!==0&&!seats.has(e.seat)||typeof e.kind!=='string'||!kinds.has(e.kind)
   ||!op||!exact(op.id,GARDEN_OP)||!exact(op.actor,CLASS_IDENT)||keys.has(op.id)
   ||op.actor!==(e.seat===0?d.owner:roster.find(p=>p.seat===e.seat)?.id))return null;
  keys.add(op.id);audit.push({rev,seat:e.seat,kind:e.kind});ops.push({id:op.id,actor:op.actor});
 }
 let previous=0;
 for(const raw of d.backups){
  const b=visitRecord(raw);
  if(!b||!isInt(b.rev,d.rev)||b.rev<=previous)return null;
  const g=readClassGroups(b.groups),a=readClassAssignments(b.assignments,b.rev),e=readClassExhibits(b.exhibits);
  if(!g||!a||!e)return null;
  backups.push({rev:b.rev,groups:g,assignments:a,exhibits:e});previous=b.rev;
 }
 const rawDecks=d.decks??[],decks:ClassDeck[]=[];
 const required=new Map<number,ClassroomAssignment>();
 for(const a of [...assignments,...backups.flatMap(b=>b.assignments)])if(a.unit){
  const prior=required.get(a.id);
  if(prior&&(prior.unit!==a.unit||prior.target!==a.target||prior.subject!==a.subject))return null;
  required.set(a.id,a);
 }
 if(!Array.isArray(rawDecks)||rawDecks.length!==required.size||rawDecks.length>80)return null;
 for(const raw of rawDecks){
  const id=visitRecord(raw)?.id,task=typeof id==='number'?required.get(id):undefined;
  const deck=task&&readClassDeck(raw,task);if(!deck)return null;
  decks.push(deck);required.delete(deck.id);
 }
 const work=d.progress??[];
 if(!Array.isArray(work)||work.length>1200)return null;
 const progressKeys=new Set<string>();
 for(const raw of work){
  const entry=visitRecord(raw);
  if(!entry||!isInt(entry.seat,CLASS_CAP)||!seats.has(entry.seat)||!isInt(entry.id,d.rev)||entry.id===0
    ||!isInt(entry.correct,20)||entry.correct===0||progressKeys.has(entry.seat+':'+entry.id))return null;
  progressKeys.add(entry.seat+':'+entry.id);progress.push({seat:entry.seat,id:entry.id,correct:entry.correct});
 }
 return {v:1,id:d.id,owner:d.owner,school:d.school,code:d.code,joinOpen:d.joinOpen,archived:d.archived===true,rev:d.rev,roster,groups,assignments,exhibits,decks,progress,farm,farmTeams:[...farmTeams],audit,ops,backups};
}
function project(s:ClassroomState,actor:Actor):ClassroomView|undefined{
 if(s.school!==actor.school)return undefined;
 const teacher=actor.role==='teacher'&&s.owner===actor.id;
 const own=actor.role==='learner'?s.roster.find(p=>p.enabled&&p.id===actor.id):undefined;
 if(!teacher&&(!own||s.archived))return undefined;
 return {id:s.id,rev:s.rev,role:teacher?'teacher':'learner',seat:own?.seat??0,team:own?.team??null,groups:s.groups,active:s.roster.filter(p=>p.enabled).length,
  farm:gardenView(s.farm??emptyGarden()),farmTeams:s.farmTeams??Array(CLASS_TEAMS).fill(0),
  assignments:s.assignments.filter(t=>teacher||t.team===null||t.team===own?.team),exhibits:s.exhibits,
  ...(own?{progress:(s.progress??[]).filter(p=>p.seat===own.seat&&s.assignments.some(a=>a.id===p.id&&(a.team===null||a.team===own.team))).map(({id,correct})=>({id,correct}))}:{}),
  ...(teacher?{reports:s.assignments.map(a=>{
   const selected=s.roster.filter(p=>p.enabled&&(a.team===null||a.team===p.team));
   return {id:a.id,total:selected.length,done:selected.filter(p=>(s.progress??[]).some(w=>w.seat===p.seat&&w.id===a.id&&w.correct>=a.target)).length};
  }),archived:s.archived===true,code:s.code,joinOpen:s.joinOpen,roster:s.roster.map(({seat,team,enabled})=>({seat,team,enabled})),events:s.audit,backups:s.backups.map(b=>b.rev)}:{})};
}
function identity(v:VerifiedIdentity|null):Actor|null{
 if(!v||typeof v.tenant!=='string'||!/^[A-Za-z0-9_-]{1,96}$/.test(v.tenant)||typeof v.subject!=='string'
  ||v.classScope!==undefined&&(typeof v.classScope!=='string'||!/^[A-Za-z0-9_-]{1,96}$/.test(v.classScope))
  ||v.subject.length<1||v.subject.length>256||(v.role!=='teacher'&&v.role!=='learner'))return null;
 let url:URL;try{url=new URL(v.issuer);}catch{return null;}
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||v.issuer.length>250)return null;
 return {id:hash('class-member',[v.issuer,v.tenant,v.subject]),school:hash('class-tenant',[v.issuer,v.tenant,...(v.classScope?[v.classScope]:[])]),role:v.role};
}
function questionFor(s:ClassroomState,a:ClassroomAssignment,turn:number){
 if(!a.unit)return classroomProblem(a,turn);
 const deck=s.decks?.find(d=>d.id===a.id);
 return deck?mainBankQuestion(a,deck,turn):null;
}
function mutate(s:ClassroomState,actor:Actor,d:Record<string,unknown>):{next:ClassroomState|null;kind:Reply['kind']}{
 if(s.school!==actor.school||typeof d.action!=='string'||!kinds.has(d.action))return {next:null,kind:'denied'};
 const action=d.action,admin=actor.role==='teacher'&&actor.id===s.owner,
 self=actor.role==='learner'?s.roster.find(p=>p.id===actor.id):undefined;
 if(s.archived)return {next:null,kind:'denied'};
 if(action==='join'){
  if(actor.role!=='learner'||!s.joinOpen||self&&!self.enabled)return {next:null,kind:'denied'};
 }else if(!admin&&(!self?.enabled||action!=='paint'&&action!=='exhibit'&&action!=='answer'&&action!=='farm'))return {next:null,kind:'denied'};
 if(!exact(d.op,GARDEN_OP)||!isInt(d.rev,MAX_CLASS_REV))return {next:null,kind:'invalid'};
 const prior=s.ops.find(o=>o.id===d.op);
 if(prior)return {next:null,kind:prior.actor===actor.id?'duplicate':'invalid'};
 if(s.rev!==d.rev)return {next:null,kind:'stale'};
 if(s.rev>=MAX_CLASS_REV)return {next:null,kind:'full'};
 const rev=s.rev+1;
 let roster=[...s.roster],groups=[...s.groups],assignments=[...s.assignments],exhibits=[...s.exhibits],backups=[...s.backups],joinOpen=s.joinOpen,archived=s.archived===true;
 let farm=s.farm??emptyGarden();const farmTeams=[...(s.farmTeams??Array(CLASS_TEAMS).fill(0))];
 let seat=self?.seat??0,progress=[...(s.progress??[])],decks=[...(s.decks??[])];
 if(action==='join'){
  if(self)return {next:null,kind:'duplicate'};
  if(roster.length>=CLASS_CAP)return {next:null,kind:'full'};
  const team=Array.from({length:CLASS_TEAMS},(_,j)=>({j,n:roster.filter(p=>p.team===j).length})).sort((a,b)=>a.n-b.n)[0];
  seat=roster.length+1;roster.push({id:actor.id,seat,team:team.j,enabled:true});
 }else if(action==='archive'&&d.confirm==='ARCHIVE'){
  joinOpen=false;archived=true;
 }else if(action==='join-policy'&&typeof d.open==='boolean')joinOpen=d.open;
 else if(action==='move-team'&&isInt(d.team,CLASS_TEAMS-1)&&isInt(d.seat,CLASS_CAP)&&roster.some(p=>p.seat===d.seat)){
  roster=roster.map(p=>p.seat===d.seat?{...p,team:d.team as number}:p);
  if(!teamsFit(roster))return {next:null,kind:'full'};
 }else if(action==='swap-teams'&&isInt(d.seat,CLASS_CAP)&&isInt(d.other,CLASS_CAP)&&d.seat!==d.other){
  const a=roster.find(p=>p.seat===d.seat),b=roster.find(p=>p.seat===d.other);
  if(!a||!b||a.team===b.team)return {next:null,kind:'invalid'};
  roster=roster.map(p=>p===a?{...p,team:b.team}:p===b?{...p,team:a.team}:p);
 }else if(action==='enable'&&typeof d.enabled==='boolean'&&isInt(d.seat,CLASS_CAP)&&roster.some(p=>p.seat===d.seat)){
  roster=roster.map(p=>p.seat===d.seat?{...p,enabled:d.enabled as boolean}:p);
 }else if(action==='lock'&&isInt(d.team,CLASS_TEAMS-1)&&typeof d.edit==='boolean')groups[d.team]={...groups[d.team],edit:d.edit};
 else if(action==='paint'&&isInt(d.team,CLASS_TEAMS-1)&&isInt(d.i,CLASS_TILES-1)&&classKit(d.kit)){
  if(!admin&&(self?.team!==d.team||!groups[d.team].edit))return {next:null,kind:'denied'};
  const tiles=[...groups[d.team].tiles];tiles[d.i]=d.kit;groups[d.team]={...groups[d.team],tiles};
 }else if(action==='exhibit'&&isInt(d.team,CLASS_TEAMS-1)&&classExhibit(d.item)){
  if(!admin&&(self?.team!==d.team||!groups[d.team].edit))return {next:null,kind:'denied'};
  exhibits=exhibits.filter(x=>x.team!==d.team);exhibits.push({team:d.team,item:d.item});
 }else if(action==='assignment'&&classSubject(d.subject)&&(d.team===null||isInt(d.team,CLASS_TEAMS-1))&&isInt(d.target,20)&&d.target>0){
  if(assignments.length>=16)return {next:null,kind:'full'};
  const unit=d.unit===undefined?undefined:readClassroomUnit(d.unit,d.subject);
  if(d.unit!==undefined&&!unit)return {next:null,kind:'invalid'};
  const assignment:ClassroomAssignment={id:rev,subject:d.subject,team:d.team as number|null,target:d.target,...(unit?{unit:unit.id}:{})};
  if(unit){const deck=createClassDeck(assignment);if(!deck)return {next:null,kind:'invalid'};decks.push(deck);}
  assignments.push(assignment);
 }else if(action==='delete-assignment'&&isInt(d.id,s.rev)&&assignments.some(x=>x.id===d.id))assignments=assignments.filter(x=>x.id!==d.id);
 else if(action==='farm'){
  if(!isInt(d.plot,GARDEN_PLOTS-1)||(d.step!=='plant'&&d.step!=='water'&&d.step!=='harvest'))return {next:null,kind:'invalid'};
  const w=applyGardenCommand(farm,{id:d.op,rev:farm.rev,plot:d.plot,action:d.step});
  if(w.result!=='accepted')return {next:null,kind:w.result==='limit'?'full':'invalid'};
  farm=w.state;
  if(d.step==='harvest'&&self)farmTeams[self.team]++;
 }else if(action==='answer'){
  if(admin||!self?.enabled||!isInt(d.id,s.rev)||!isInt(d.turn,20)||!isInt(d.choice,3))return {next:null,kind:'denied'};
  const item=assignments.find(a=>a.id===d.id&&(a.team===null||a.team===self.team));
  if(!item)return {next:null,kind:'denied'};
  const current=progress.find(p=>p.seat===seat&&p.id===item.id);
  const correct=current?.correct??0;
  if(d.turn!==correct||correct>=item.target)return {next:null,kind:'stale'};
  const card=questionFor(s,item,correct);
  if(!card||d.choice>=card.view.choices.length)return {next:null,kind:'invalid'};
  if(card.correct!==d.choice)return {next:null,kind:'retry'};
  if(!current&&progress.length>=1200)return {next:null,kind:'full'};
  progress=progress.filter(p=>p!==current);progress.push({seat,id:item.id,correct:correct+1});
 }else if(action==='backup'){
  if(backups.length===4)return {next:null,kind:'full'};
  backups.push({rev,groups,assignments,exhibits});
 }else if(action==='restore'&&isInt(d.id,s.rev)){
  const backup=backups.find(b=>b.rev===d.id);if(!backup)return {next:null,kind:'invalid'};
  groups=groups.map((g,i)=>({...g,tiles:backup.groups[i].tiles}));assignments=[...backup.assignments];exhibits=[...backup.exhibits];
 }else return {next:null,kind:'invalid'};
 const keptIds=new Set([...assignments,...backups.flatMap(b=>b.assignments)].map(a=>a.id));
 decks=decks.filter(d=>keptIds.has(d.id));
 const next=readClassroomState({...s,decks,archived,rev,roster,groups,assignments,exhibits,backups,joinOpen,progress,farm,farmTeams,
  audit:[...s.audit,{rev,seat,kind:action}].slice(-CLASS_HISTORY),ops:[...s.ops,{id:d.op,actor:actor.id}].slice(-CLASS_HISTORY)});
 return next?{next,kind:action==='answer'?'correct':'ok'}:{next:null,kind:'invalid'};
}

/** Auth boundary: only the operator-supplied school identity verifier may produce a principal.
 * Closed-visit keys, UI-submitted roles and display names are not accepted here. */
export function createIslandClassroomAuthority(store:ClassroomStore,verify:SchoolIdentityVerifier){
 if(typeof verify!=='function')throw Error('A school identity verifier is required');
 return async (credential:unknown,raw:unknown):Promise<Reply>=>{
  if(typeof credential!=='string'||credential.length<10||credential.length>4096)return {kind:'denied'};
  let actor:Actor|null=null;try{actor=identity(await verify(credential));}catch{}
  if(!actor)return {kind:'denied'};
  const d=visitRecord(raw);if(!d)return {kind:'invalid'};
  if(d.action==='profile')return {kind:'ok',role:actor.role};
  if(d.action==='create'){
   if(actor.role!=='teacher')return {kind:'denied'};
   const room:ClassroomState={v:1,id:randomBytes(16).toString('hex'),owner:actor.id,school:actor.school,code:randomBytes(6).toString('hex').toUpperCase(),
    joinOpen:true,rev:0,roster:[],groups:classroomGroups(),assignments:[],exhibits:[],audit:[],ops:[],backups:[]};
   return store.insert(room)?{kind:'ok',classroom:project(room,actor)}:{kind:'storage'};
  }
  const room=d.action==='join'&&exact(d.code,CLASS_INVITE)?store.find(d.code):exact(d.classroom,CLASS_ID)?store.get(d.classroom):null;
  if(!room||room.school!==actor.school)return {kind:'denied'};
  const current=project(room,actor);
  if(d.action==='export-summary'){
   if(current?.role!=='teacher')return {kind:'denied'};
   return {kind:'ok',classroom:current,summary:{schema:1,archived:room.archived===true,total:room.roster.length,
    active:room.roster.filter(r=>r.enabled).length,teams:room.groups.map((_,team)=>room.roster.filter(r=>r.enabled&&r.team===team).length),
    classes:room.assignments.map(({id,subject,unit,team,target})=>{
     const counts=current.reports?.find(r=>r.id===id);
     return {subject,team,target,...(unit?{unit}:{}),done:counts?.done??0,total:counts?.total??0};
    }),harvest:room.farm?.harvest??0,farmTeams:room.farmTeams??Array(CLASS_TEAMS).fill(0),
    events:room.audit.map(({rev,kind})=>({rev,kind})),
   }};
  }
  if(d.action==='purge'){
   if(current?.role!=='teacher'||!room.archived||d.confirm!==room.code)return {kind:'denied'};
   if(d.rev!==room.rev)return {kind:'stale',classroom:current};
   return store.remove(room.id,room.rev,actor.id)?{kind:'ok'}:{kind:'storage',classroom:current};
  }
  if(d.action==='read')return current?{kind:'ok',classroom:current}:{kind:'denied'};
  if(d.action==='question'){
   if(current?.role!=='learner'||!isInt(d.id,room.rev))return {kind:'denied'};
   const item=current.assignments.find(a=>a.id===d.id);
   const turn=current.progress?.find(p=>p.id===d.id)?.correct??0;
   if(!item||turn>=item.target)return {kind:'denied'};
   const card=questionFor(room,item,turn);
   return card?{kind:'ok',classroom:current,question:card.view}:{kind:'storage',classroom:current};
  }
  // Joining uses the invitation only. Knowing a class ID never creates membership.
  if(d.action==='join'&&(!exact(d.code,CLASS_INVITE)||d.code!==room.code))return {kind:'denied'};
  const change=mutate(room,actor,d.action==='join'?{...d,rev:room.rev}:d);
  if(!change.next)return {kind:change.kind,...(change.kind==='denied'?{}:{classroom:current})};
  if(!store.commit(room.id,room.rev,change.next))return {kind:'storage',classroom:current};
  return {kind:change.kind,classroom:project(change.next,actor)};
 };
}
