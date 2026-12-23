import {classroomTeacherKey,createClassroomTeacherKey,readClassroomTeacherKey,signClassroomUnit,verifyClassroomUnit} from './classroomAuthority';
import {classroomUnit,parseClassroomUnitCommand,type ClassroomUnitCommand,type ClassroomUnitProgress,type ClassroomUnitState} from './classroomUnits';
import Peer, {type DataConnection, type PeerOptions} from 'peerjs';
import {STUDY_PROGRESS_ATTENDANCE_NUMBERS,studyProgressAttendanceNumber,studyProgressName} from './progressIdentity';

export const MAX_STUDY_PROGRESS_PARTICIPANTS=STUDY_PROGRESS_ATTENDANCE_NUMBERS.length;
const CODE=/^[a-f0-9]{32}$/;
const label='gakuro-study-progress-v2';
const tabKeys=new Map<string,string>();
export type StudyProgressStatus='connecting'|'connected'|'reconnecting'|'full'|'attendance-in-use'|'attendance-mismatch'|'update-needed'|'closed'|'error';
export type StudyProgressUpdate={unit:string;correct:number;gameProgress:number};
export type StudyProgressRow=StudyProgressUpdate&{attendanceNumber:number;displayName:string;score:number;connected:boolean;teacherUnitConsent?:true;unitCommand?:ClassroomUnitProgress};
export type StudyProgressResume=StudyProgressUpdate&{attendanceNumber:number};
type Admission={kind:'joined';own:StudyProgressResume}
  |{kind:'full'|'attendance-in-use'|'invalid'}
  |{kind:'attendance-mismatch';attendanceNumber:number};
type Config={onStatus?:(s:StudyProgressStatus)=>void};
export type StudyProgressHost={code:string;teacherKey?:string;close():void;setClassroomUnit(target:'all'|number,unitId:string):number};
export type StudyProgressGuest={report(value:StudyProgressUpdate):boolean;acknowledgeClassroomUnit(revision:number,state:'opened'|'answered'):void;close():void};
function validInt(v:unknown,max:number):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;}
function parseUpdate(v:unknown):StudyProgressUpdate|null{
  if(!v||typeof v!=='object')return null;
  const {unit,correct,gameProgress}=v as Partial<StudyProgressUpdate>;
  if(typeof unit!=='string'||unit.length>48||/[\p{Cc}\p{Cf}\p{Cs}]/u.test(unit)||!validInt(correct,9999)||!validInt(gameProgress,100))return null;
  return {unit:unit.trim(),correct,gameProgress};
}
export class StudyProgressAuthority{
  private seats=new Map<string,{link:object;row:StudyProgressRow}>();
  private occupied=new Set<number>();
  private commandRevision=0;
  attach(key:string,link:object,rawName:unknown,rawAttendanceNumber:unknown,consent:unknown=false):Admission{
    const name=studyProgressName(rawName),attendanceNumber=studyProgressAttendanceNumber(rawAttendanceNumber);
    if(!CODE.test(key)||!name||attendanceNumber===null)return {kind:'invalid'};
    let seat=this.seats.get(key);
    if(!seat){
      if(this.seats.size>=MAX_STUDY_PROGRESS_PARTICIPANTS)return {kind:'full'};
      // An offline number remains reserved to its original session until the room closes.
      if(this.occupied.has(attendanceNumber))return {kind:'attendance-in-use'};
      seat={link,row:{attendanceNumber,displayName:name,unit:'',correct:0,gameProgress:0,score:0,connected:true}};
      this.seats.set(key,seat);
      this.occupied.add(attendanceNumber);
    }else if(seat.row.attendanceNumber!==attendanceNumber){
      return {kind:'attendance-mismatch',attendanceNumber:seat.row.attendanceNumber};
    }
    seat.link=link;
    seat.row.connected=true;
    seat.row.displayName=name;
    if(consent===true)seat.row.teacherUnitConsent=true;
    else delete seat.row.teacherUnitConsent;
    const {unit,correct,gameProgress}=seat.row;
    return {kind:'joined',own:{attendanceNumber,unit,correct,gameProgress}};
  }
  report(key:string,link:object,value:unknown):boolean{
    const seat=this.seats.get(key),update=parseUpdate(value);
    if(!seat||seat.link!==link||!seat.row.connected||!update)return false;
    const row=seat.row;
    if(update.correct<row.correct||update.gameProgress<row.gameProgress)return false;
    if(update.unit===row.unit&&update.correct===row.correct&&update.gameProgress===row.gameProgress)return false;
    Object.assign(row,update,{score:update.correct*10+update.gameProgress});
    return true;
  }
  detach(key:string,link:object):boolean{
    const seat=this.seats.get(key);
    if(!seat||seat.link!==link||!seat.row.connected)return false;
    seat.row.connected=false;
    return true;
  }
  setClassroomUnit(target:'all'|number,unitId:unknown){
    const unit=classroomUnit(unitId);
    if(!unit||(target!=='all'&&studyProgressAttendanceNumber(target)===null))return [];
    const seats=[...this.seats].filter(([,s])=>s.row.teacherUnitConsent===true&&(target==='all'||target===s.row.attendanceNumber));
    if(!seats.length)return [];
    const command={unitId:unit.id,revision:++this.commandRevision};
    return seats.map(([key,s])=>{s.row.unitCommand={...command,state:'pending'};return {key,command};});
  }
  getClassroomUnit(key:string,link:object):ClassroomUnitCommand|undefined{
    const s=this.seats.get(key);
    if(!s||s.link!==link||!s.row.connected||s.row.teacherUnitConsent!==true||!s.row.unitCommand)return;
    const {revision,unitId}=s.row.unitCommand;
    return {revision,unitId};
  }
  acknowledgeClassroomUnit(key:string,link:object,revision:unknown,state:unknown){
    const s=this.seats.get(key),cmd=this.getClassroomUnit(key,link),prior=s?.row.unitCommand;
    if(!s||!cmd||!prior||cmd.revision!==revision||(state!=='opened'&&state!=='answered')
      ||prior.state==='answered'||prior.state===state||state==='answered'&&prior.state!=='opened')return false;
    s.row.unitCommand={...cmd,state};return true;
  }
  rows(){return Array.from(this.seats.values(),({row:{unitCommand,...row}})=>unitCommand&&row.teacherUnitConsent
    ?{...row,unitCommand:{...unitCommand}}:row).sort((a,b)=>a.attendanceNumber-b.attendanceNumber);}
  clear(){this.seats.clear();this.occupied.clear();}
}
const hex=(bytes:Uint8Array)=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const key=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
const clean=(s:string)=>CODE.test(s.trim().toLowerCase())?s.trim().toLowerCase():null;
async function target(code:string){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(label+code));
  return label+'-'+hex(new Uint8Array(bytes).slice(0,16));
}
export function buildStudyProgressInvite(href:string,code:string,teacherKey?:string){
  const value=clean(code);
  if(!value)throw new Error('Invalid study progress invite');
  const url=new URL(href),assignment=url.searchParams.get('assignment');
  url.hash='';url.search='';
  if(assignment!==null)url.searchParams.set('assignment',assignment);
  url.searchParams.set('studyProgress',value);
  const publicKey=classroomTeacherKey(teacherKey);
  if(publicKey)url.searchParams.set('studyHost',publicKey);
  return url.href;
}
export function studyProgressRoomFromSearch(search:string){return clean(new URLSearchParams(search).get('studyProgress')??'');}
function reloadKey(code:string):string{
  const existing=tabKeys.get(code);
  if(existing)return existing;
  const name='gakuro-study-progress-seat:'+code;
  const value=key();
  let seat=value;
  try{
    const saved=sessionStorage.getItem(name);
    seat=saved&&CODE.test(saved)?saved:value;
    sessionStorage.setItem(name,seat);
  }catch{/* storage disabled; retry works within this page */}
  tabKeys.set(code,seat);
  return seat;
}
function options():PeerOptions{
  const env=import.meta.env;
  return env?.VITE_RPG_PEER_HOST?{host:env.VITE_RPG_PEER_HOST,port:Number(env.VITE_RPG_PEER_PORT||443),path:env.VITE_RPG_PEER_PATH||'/',secure:env.VITE_RPG_PEER_SECURE!=='false'}:{host:'0.peerjs.com',port:443,path:'/',secure:true};
}
function parse(raw:unknown):Record<string,unknown>|null{
  if(typeof raw!=='string'||raw.length>640)return null;
  try{const p=JSON.parse(raw);return p&&typeof p==='object'&&!Array.isArray(p)?p:null;}catch{return null;}
}
function send(c:DataConnection,p:object):boolean{
  if(!c.open||(c.dataChannel?.bufferedAmount??0)>16384)return false;
  try{c.send(JSON.stringify(p));return true;}catch{return false;}
}
export async function createStudyProgressHost(config:Config&{onUpdate(rows:StudyProgressRow[]):void}):Promise<StudyProgressHost>{
  config.onStatus?.('connecting');
  const code=key(),authority=await createClassroomTeacherKey();
  const peer=new Peer(await target(code),options()),room=new StudyProgressAuthority();
  const links=new Set<DataConnection>(),admitted=new Map<string,DataConnection>();
  return await new Promise((resolve,reject)=>{
    let ready=false,closed=false;
    async function deliver(c:DataConnection,member:string,command:ClassroomUnitCommand){
      try{
        const signature=await signClassroomUnit(authority.privateKey,code,member,command);
        if(!closed&&room.getClassroomUnit(member,c)?.revision===command.revision)send(c,{kind:'classroom-unit',...command,signature});
      }catch{/* Never deliver unsigned instructions. */}
    }
    const close=()=>{
      if(closed)return;
      closed=true;
      clearTimeout(watchdog);
      for(const c of links)send(c,{kind:'closed'});
      // Deliver the explicit room end before tearing down the reliable data channel.
      if(ready)setTimeout(()=>peer.destroy(),180);
      else peer.destroy();
      room.clear();links.clear();admitted.clear();
      config.onUpdate([]);
      config.onStatus?.('closed');
      if(!ready)reject(new Error('Could not start a study progress room'));
    };
    const watchdog=setTimeout(close,12000);
    peer.on('open',()=>{
      if(closed)return;
      if(!ready){ready=true;clearTimeout(watchdog);resolve({code,teacherKey:authority.publicKey,close,setClassroomUnit(target,unitId){
        if(closed)return 0;
        const commands=room.setClassroomUnit(target,unitId);
        for(const {key,command} of commands){const c=admitted.get(key);if(c)void deliver(c,key,command);}
        if(commands.length)config.onUpdate(room.rows());
        return commands.length;
      }});}
      config.onStatus?.('connected');
    });
    peer.on('error',()=>{if(!ready)close();});
    peer.on('disconnected',()=>{
      if(closed||peer.destroyed)return;
      config.onStatus?.('reconnecting');
      try{peer.reconnect();}catch{/* existing channels can still work */}
    });
    peer.on('connection',c=>{
      if(closed||c.label!==label||links.size>=48){c.close();return;}
      links.add(c);
      let member:string|null=null,start=0,count=0,denied=false;
      const deadline=setTimeout(()=>{if(!member)c.close();},4000);
      const cleanup=()=>{
        clearTimeout(deadline);links.delete(c);
        if(member&&admitted.get(member)===c)admitted.delete(member);
        if(!closed&&member&&room.detach(member,c))config.onUpdate(room.rows());
      };
      c.on('close',cleanup);
      c.on('error',()=>{cleanup();c.close();});
      c.on('data',raw=>{
        if(closed||denied||!links.has(c))return;
        const now=Date.now();
        if(now-start>=1000){start=now;count=0;}
        if(++count>12){c.close();return;}
        const p=parse(raw);
        if(!member){
          if(p?.kind!=='join'||p.code!==code||typeof p.key!=='string'||!CODE.test(p.key)){c.close();return;}
          const admission=room.attach(p.key,c,p.displayName,p.attendanceNumber,p.teacherUnitConsent);
          if(admission.kind!=='joined'){
            denied=true;
            clearTimeout(deadline);
            // A pre-attendance client understands "closed"; it must not take an arbitrary number.
            send(c,admission.kind==='invalid'?{kind:'closed'}:admission);
            setTimeout(()=>c.close(),350);
            return;
          }
          member=p.key;clearTimeout(deadline);
          const old=admitted.get(member);
          admitted.set(member,c);old?.close();
          send(c,admission);
          const command=room.getClassroomUnit(member,c);
          if(command)void deliver(c,member,command);
          config.onUpdate(room.rows());
        }else if(p?.kind==='progress'&&room.report(member,c,p)){config.onUpdate(room.rows());}
        else if(p?.kind==='classroom-unit-status'&&room.acknowledgeClassroomUnit(member,c,p.revision,p.state)){config.onUpdate(room.rows());}
      });
    });
  });
}
export function joinStudyProgressRoom(rawCode:string,config:Config&{displayName:string;attendanceNumber:number;onAttendanceMismatch?(number:number):void;onResume?(own:StudyProgressResume):void;teacherUnitConsent?:true;teacherKey?:string;onClassroomUnit?(command:ClassroomUnitCommand):void}):StudyProgressGuest{
  const code=clean(rawCode),displayName=studyProgressName(config.displayName);
  const attendanceNumber=studyProgressAttendanceNumber(config.attendanceNumber);
  if(!code||!displayName||attendanceNumber===null){queueMicrotask(()=>config.onStatus?.('error'));return {report:()=>false,acknowledgeClassroomUnit(){},close(){}};}
  const seat=reloadKey(code),verifier=config.teacherUnitConsent===true?readClassroomTeacherKey(config.teacherKey):Promise.resolve(null);
  let latestUnit:ClassroomUnitCommand|null=null,unitState:ClassroomUnitState='pending';
  const instructionFloorKey='gakuro-study-progress-unit-floor:'+code;
  let instructionFloor:ClassroomUnitCommand|null=null;
  try{instructionFloor=parseClassroomUnitCommand(JSON.parse(sessionStorage.getItem(instructionFloorKey)??'null'));}catch{/* Optional local storage. */}
  let peer:Peer|undefined,conn:DataConnection|undefined;
  let prior={correct:0,gameProgress:0};
  let pending:StudyProgressUpdate|null=null,dirty=false;
  let active=false,stopped=false,attempts=0,lastSent=0;
  let retry:ReturnType<typeof setTimeout>|undefined, timer:ReturnType<typeof setTimeout>|undefined, flushTimer:ReturnType<typeof setTimeout>|undefined;
  function close(status:StudyProgressStatus){
    if(stopped)return;
    stopped=true;clearTimeout(retry);clearTimeout(timer);clearTimeout(flushTimer);
    peer?.destroy();config.onStatus?.(status);
  }
  function flush(){
    if(!active||!conn||!pending||!dirty||flushTimer)return;
    const wait=Math.max(0,250-(Date.now()-lastSent));
    if(wait){flushTimer=setTimeout(()=>{flushTimer=undefined;flush();},wait);return;}
    if(send(conn,{kind:'progress',...pending})){lastSent=Date.now();dirty=false;}
  }
  function flushAcknowledgment(){
    if(!active||!conn||!latestUnit||unitState==='pending')return;
    const revision=latestUnit.revision;
    send(conn,{kind:'classroom-unit-status',revision,state:'opened'});
    if(unitState==='answered')send(conn,{kind:'classroom-unit-status',revision,state:'answered'});
  }
  async function open(){
    config.onStatus?.(attempts?'reconnecting':'connecting');attempts++;
    let id:string,teacher:CryptoKey|null;
    try{[id,teacher]=await Promise.all([target(code!),verifier]);}catch{close('error');return;}
    if(stopped)return;
    const next=new Peer(options());peer=next;
    let failed=false;
    const fail=(missingRoom=false)=>{
      if(stopped||failed||peer!==next)return;
      failed=true;active=false;clearTimeout(timer);next.destroy();
      if(attempts>=5){close(missingRoom?'closed':'error');return;}
      config.onStatus?.('reconnecting');
      retry=setTimeout(()=>{void open();},Math.max(1000,Math.min(attempts*1000,3000)));
    };
    timer=setTimeout(()=>fail(),8000);
    next.on('error',err=>fail(err.type==='peer-unavailable'));
    next.on('connection',c=>c.close());
    next.on('open',()=>{
      if(stopped||failed)return;
      const c=next.connect(id,{label,serialization:'binary',reliable:true});conn=c;
      c.on('open',()=>{if(!send(c,{kind:'join',code,key:seat,displayName,attendanceNumber,teacherUnitConsent:!!teacher}))fail();});
      c.on('close',()=>fail());c.on('error',()=>fail());
      c.on('data',raw=>{
        if(stopped||failed)return;
        const p=parse(raw);
        if(p?.kind==='full'||p?.kind==='attendance-in-use'||p?.kind==='closed'){close(p.kind);return;}
        if(p?.kind==='attendance-mismatch'){
          const original=studyProgressAttendanceNumber(p.attendanceNumber);
          if(original!==null)config.onAttendanceMismatch?.(original);
          close('attendance-mismatch');return;
        }
        if(active&&p?.kind==='classroom-unit'&&teacher){
          const incoming=parseClassroomUnitCommand(p);
          if(!incoming||latestUnit&&incoming.revision<latestUnit.revision||instructionFloor&&
            (incoming.revision<instructionFloor.revision||incoming.revision===instructionFloor.revision&&incoming.unitId!==instructionFloor.unitId))return;
          void verifyClassroomUnit(teacher,code!,seat,incoming,p.signature).then(valid=>{
            if(!valid||stopped||failed||!active||peer!==next||latestUnit&&incoming.revision<latestUnit.revision)return;
            if(latestUnit&&incoming.revision===latestUnit.revision){
              if(latestUnit.unitId===incoming.unitId)flushAcknowledgment();
              return;
            }
            latestUnit=incoming;instructionFloor=incoming;unitState='pending';
            try{sessionStorage.setItem(instructionFloorKey,JSON.stringify(incoming));}catch{/* Resume still works in this tab. */}
            config.onClassroomUnit?.(incoming);
          });
          return;
        }
        if(active||p?.kind!=='joined')return;
        const own=p.own as Partial<StudyProgressResume>|undefined;
        // An older teacher screen may reply with a join-order seat instead of an attendance number.
        if(!own||own.attendanceNumber!==attendanceNumber){close('update-needed');return;}
        if(!validInt(own.correct,9999)||!validInt(own.gameProgress,100))return;
        prior={correct:own.correct,gameProgress:own.gameProgress};
        if(pending){
          pending={unit:pending.unit,correct:Math.max(pending.correct,prior.correct),gameProgress:Math.max(pending.gameProgress,prior.gameProgress)};
          dirty=true;
        }
        active=true;attempts=0;clearTimeout(timer);
        const unit=typeof own.unit==='string'&&own.unit.length<=48?own.unit:'';
        config.onResume?.({attendanceNumber,unit,...prior});config.onStatus?.('connected');flush();
      });
    });
  }
  void open();
  return {
    report(value){
      const p=parseUpdate(value);
      if(stopped||!p||p.correct<prior.correct||p.gameProgress<prior.gameProgress)return false;
      if(pending&&(p.correct<pending.correct||p.gameProgress<pending.gameProgress))return false;
      pending=p;dirty=true;flush();return true;
    },
    acknowledgeClassroomUnit(revision,state){
      if(latestUnit?.revision!==revision||unitState==='answered'||unitState===state||state==='answered'&&unitState!=='opened')return;
      unitState=state;flushAcknowledgment();
    },
    close(){close('closed');},
  };
}
