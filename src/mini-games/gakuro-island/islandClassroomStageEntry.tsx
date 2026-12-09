import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandClassroomTrialPanel} from './IslandClassroomTrialPanel';
import {CLASS_ID,type ClassroomRole} from './islandClassroomWire';

const configured=import.meta.env.VITE_ISLAND_CLASSROOM_ORIGIN;
const valid=import.meta.env.MODE==='classroom-closed-stage'&&location.protocol==='https:'&&typeof configured==='string'&&configured===location.origin;
const lang=((navigator.language.startsWith('ja')?0:1) as 0|1);
const labels=lang===0?
 {title:'学ロ・クラス島',waiting:'クラス島の利用資格を確認中…',denied:'クラス島には、登録済みの学校アカウントでの認証が必要です。',unavailable:'この場所ではクラス島を開始できません。'}:
 {title:'Gakuro Class Island',waiting:'Checking school access…',denied:'Sign in using an enrolled school account to use Class Island.',unavailable:'Class Island is unavailable at this address.'};
type Channel=NonNullable<React.ComponentProps<typeof IslandClassroomTrialPanel>['subscribe']>;
async function request(body:Record<string,unknown>){
 const reply=await fetch('/island-classroom-trial',{method:'POST',credentials:'same-origin',cache:'no-store',
  headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 return reply.json();
}
const subscribe:Channel=(classroom,receive)=>{
 const endpoint=new URL('/island-classroom-stream',location.href);endpoint.protocol='wss:';
 let socket:WebSocket|undefined,disposed=false,denied=false,retry:number|undefined,attempt=0;
 function connect(){
  if(disposed||denied)return;
  socket=new WebSocket(endpoint);const ws=socket;
  ws.addEventListener('open',()=>ws.send(JSON.stringify({type:'subscribe',classroom})));
  ws.addEventListener('message',e=>{
   if(disposed||socket!==ws||typeof e.data!=='string')return;
   try{
    const d=JSON.parse(e.data);
    if(d.type==='snapshot'){attempt=0;receive({kind:'snapshot',classroom:d.classroom});}
    if(d.type==='walkers')receive({kind:'walkers',walk:d.walk});
    if(d.type==='walk-exited')receive({kind:'walk-exited'});
    if(d.type==='denied'){denied=true;receive({kind:'denied'});}
   }catch{}
  });
  ws.addEventListener('close',()=>{
   if(disposed||denied||socket!==ws)return;
   receive({kind:'offline'});
   const ms=[500,1200,2600,5000][attempt++];if(ms!==undefined)retry=window.setTimeout(connect,ms);
  });
 }
 connect();
 return {stop(){disposed=true;if(retry!==undefined)window.clearTimeout(retry);socket?.close();},
  send(data){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data));}};
};
const roomKey='gakuro-classroom-closed-stage:last-room';
const last=()=>{try{const id=sessionStorage.getItem(roomKey);return id&&CLASS_ID.test(id)?id:undefined;}catch{return undefined;}};
const remember=(id:string)=>{try{if(CLASS_ID.test(id))sessionStorage.setItem(roomKey,id);else if(id==='')sessionStorage.removeItem(roomKey);}catch{}};
function Gate(){
 const [role,setRole]=useState<ClassroomRole|null>(null),[status,setStatus]=useState<'waiting'|'denied'>('waiting');
 useEffect(()=>{
  if(!valid)return;
  let current=true;
  void request({action:'profile'}).then(r=>{
   if(!current)return;
   if(r.kind==='ok'&&(r.role==='teacher'||r.role==='learner'))setRole(r.role);else setStatus('denied');
  },()=>{if(current)setStatus('denied');});
  return ()=>{current=false;};
 },[]);
 if(valid&&role)return <main style={{padding:'12px',background:'#e4eee7',minHeight:'100dvh'}} data-classroom-stage="ready">
  <IslandClassroomTrialPanel role={role} lang={lang} request={request} subscribe={subscribe} resumeRoom={last()} onClassroom={remember}/>
 </main>;
 return <main className="island-classroom-trial" data-classroom-stage={valid?status:'unavailable'}><h1>{labels.title}</h1>
  <p role="status">{valid?labels[status]:labels.unavailable}</p></main>;
}
createRoot(document.getElementById('classroom-stage')!).render(<Gate/>);
