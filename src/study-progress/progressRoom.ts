import Peer, {type DataConnection, type PeerOptions} from 'peerjs';
import {studyProgressName} from './progressIdentity';

export const MAX_STUDY_PROGRESS_PARTICIPANTS=40;
const CODE=/^[a-f0-9]{32}$/;
const label='gakuro-study-progress-v2';
const tabKeys=new Map<string,string>();
export type StudyProgressStatus='connecting'|'connected'|'reconnecting'|'full'|'closed'|'error';
export type StudyProgressUpdate={unit:string;correct:number;gameProgress:number};
export type StudyProgressRow=StudyProgressUpdate&{id:string;alias:string;displayName:string;score:number;connected:boolean};
export type StudyProgressResume={id:string;alias:string;correct:number;gameProgress:number};
type Config={onStatus?:(s:StudyProgressStatus)=>void};
export type StudyProgressHost={code:string;close():void};
export type StudyProgressGuest={report(value:StudyProgressUpdate):boolean;close():void};
function validInt(v:unknown,max:number):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;}
function parseUpdate(v:unknown):StudyProgressUpdate|null{
  if(!v||typeof v!=='object')return null;
  const {unit,correct,gameProgress}=v as Partial<StudyProgressUpdate>;
  if(typeof unit!=='string'||unit.length>48||/[\p{Cc}\p{Cf}\p{Cs}]/u.test(unit)||!validInt(correct,9999)||!validInt(gameProgress,100))return null;
  return {unit:unit.trim(),correct,gameProgress};
}
export class StudyProgressAuthority{
  private seats=new Map<string,{link:object;row:StudyProgressRow}>();
  attach(key:string,link:object,rawName:unknown):StudyProgressResume|null{
    const name=studyProgressName(rawName);
    if(!CODE.test(key)||!name)return null;
    let seat=this.seats.get(key);
    if(!seat){
      if(this.seats.size>=MAX_STUDY_PROGRESS_PARTICIPANTS)return null;
      const id=String(this.seats.size+1).padStart(2,'0');
      seat={link,row:{id,alias:'席'+id,displayName:name,unit:'',correct:0,gameProgress:0,score:0,connected:true}};
      this.seats.set(key,seat);
    }
    seat.link=link;
    seat.row.connected=true;
    seat.row.displayName=name;
    const {id,alias,correct,gameProgress}=seat.row;
    return {id,alias,correct,gameProgress};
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
  rows(){return Array.from(this.seats.values(),s=>({...s.row}));}
  clear(){this.seats.clear();}
}
const hex=(bytes:Uint8Array)=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const key=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
const clean=(s:string)=>CODE.test(s.trim().toLowerCase())?s.trim().toLowerCase():null;
async function target(code:string){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(label+code));
  return label+'-'+hex(new Uint8Array(bytes).slice(0,16));
}
export function buildStudyProgressInvite(href:string,code:string){
  const value=clean(code);
  if(!value)throw new Error('Invalid study progress invite');
  const url=new URL(href),assignment=url.searchParams.get('assignment');
  url.hash='';url.search='';
  if(assignment!==null)url.searchParams.set('assignment',assignment);
  url.searchParams.set('studyProgress',value);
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
  const code=key(),peer=new Peer(await target(code),options()),room=new StudyProgressAuthority();
  const links=new Set<DataConnection>(),admitted=new Map<string,DataConnection>();
  return await new Promise((resolve,reject)=>{
    let ready=false,closed=false;
    const close=()=>{
      if(closed)return;
      closed=true;
      clearTimeout(watchdog);
      for(const c of links){send(c,{kind:'closed'});c.close();}
      peer.destroy();
      room.clear();links.clear();admitted.clear();
      config.onUpdate([]);
      config.onStatus?.('closed');
      if(!ready)reject(new Error('Could not start a study progress room'));
    };
    const watchdog=setTimeout(close,12000);
    peer.on('open',()=>{
      if(closed)return;
      if(!ready){ready=true;clearTimeout(watchdog);resolve({code,close});}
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
          if(!studyProgressName(p.displayName)){c.close();return;}
          const own=room.attach(p.key,c,p.displayName);
          if(!own){denied=true;send(c,{kind:'full'});setTimeout(()=>c.close(),350);return;}
          member=p.key;clearTimeout(deadline);
          const old=admitted.get(member);
          admitted.set(member,c);old?.close();
          send(c,{kind:'joined',own});
          config.onUpdate(room.rows());
        }else if(p?.kind==='progress'&&room.report(member,c,p)){config.onUpdate(room.rows());}
      });
    });
  });
}
export function joinStudyProgressRoom(rawCode:string,config:Config&{displayName:string;onResume?(own:StudyProgressResume):void}):StudyProgressGuest{
  const code=clean(rawCode),displayName=studyProgressName(config.displayName);
  if(!code||!displayName){queueMicrotask(()=>config.onStatus?.('error'));return {report:()=>false,close(){}};}
  const seat=reloadKey(code);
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
  async function open(){
    config.onStatus?.(attempts?'reconnecting':'connecting');attempts++;
    let id:string;
    try{id=await target(code!);}catch{close('error');return;}
    if(stopped)return;
    const next=new Peer(options());peer=next;
    let failed=false;
    const fail=()=>{
      if(stopped||failed||peer!==next)return;
      failed=true;active=false;clearTimeout(timer);next.destroy();
      if(attempts>=5){close('error');return;}
      config.onStatus?.('reconnecting');
      retry=setTimeout(()=>{void open();},Math.max(1000,Math.min(attempts*1000,3000)));
    };
    timer=setTimeout(fail,8000);
    next.on('error',fail);
    next.on('connection',c=>c.close());
    next.on('open',()=>{
      if(stopped||failed)return;
      const c=next.connect(id,{label,serialization:'binary',reliable:true});conn=c;
      c.on('open',()=>{if(!send(c,{kind:'join',code,key:seat,displayName}))fail();});
      c.on('close',fail);c.on('error',fail);
      c.on('data',raw=>{
        if(stopped||failed)return;
        const p=parse(raw);
        if(p?.kind==='full'){close('full');return;}
        if(p?.kind==='closed'){close('closed');return;}
        if(active||p?.kind!=='joined')return;
        const own=p.own as Partial<StudyProgressResume>|undefined;
        if(!own||typeof own.id!=='string'||!/^\d{2}$/.test(own.id)||!validInt(own.correct,9999)||!validInt(own.gameProgress,100))return;
        prior={correct:own.correct,gameProgress:own.gameProgress};
        if(pending){
          pending={unit:pending.unit,correct:Math.max(pending.correct,prior.correct),gameProgress:Math.max(pending.gameProgress,prior.gameProgress)};
          dirty=true;
        }
        active=true;attempts=0;clearTimeout(timer);
        config.onResume?.({id:own.id,alias:'席'+own.id,...prior});config.onStatus?.('connected');flush();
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
    close(){close('closed');},
  };
}
