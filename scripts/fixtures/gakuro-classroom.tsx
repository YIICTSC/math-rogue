// Browser-only synthetic fixture, never loaded by the game router or a production build.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {IslandClassroomTrialPanel} from '../../src/mini-games/gakuro-island/IslandClassroomTrialPanel';
declare global {interface Window {classroomTestSession:{token:string;role:'teacher'|'learner';lang:0|1|2}}}
const {token,role,lang}=window.classroomTestSession;
const subscribe:NonNullable<React.ComponentProps<typeof IslandClassroomTrialPanel>['subscribe']>=(classroom,receive)=>{
 const endpoint=new URL('/island-classroom-stream',location.href);endpoint.protocol='wss:';
 let socket:WebSocket|undefined,disposed=false,denied=false,retry:number|undefined,attempt=0;
 function open(){
  if(disposed||denied)return;
  socket=new WebSocket(endpoint);
  const active=socket;
  active.addEventListener('open',()=>active.send(JSON.stringify({type:'subscribe',credential:token,classroom})));
  active.addEventListener('message',e=>{try{
   if(disposed||socket!==active)return;
   const data=JSON.parse(e.data);
   if(data.type==='snapshot'){attempt=0;receive({kind:'snapshot',classroom:data.classroom});}
   if(data.type==='walkers')receive({kind:'walkers',walk:data.walk});
   if(data.type==='walk-exited')receive({kind:'walk-exited'});
   if(data.type==='denied'){denied=true;receive({kind:'denied'});}
  }catch{}});
  active.addEventListener('close',()=>{
   if(disposed||denied||socket!==active)return;
   receive({kind:'offline'});
   const delay=[500,1200,2500,5000][attempt++];
   if(delay!==undefined)retry=window.setTimeout(open,delay);
  });
 }
 open();
 return {stop(){disposed=true;if(retry!==undefined)window.clearTimeout(retry);socket?.close();},
  send(data){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data));}};
};
createRoot(document.getElementById('root')!).render(<IslandClassroomTrialPanel role={role} lang={lang} subscribe={subscribe} request={async body=>{
 const response=await fetch('/island-classroom-trial',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 return response.json();
}}/>);
