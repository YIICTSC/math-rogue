import Peer,{type DataConnection} from 'peerjs';
import {InsideMatch,MAX_INSIDE_PLAYERS,type View} from './insideMatch';
import {cleanInsideProfile} from './insideProfile';
const prefix='gakuro-inside-v1-';
const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const GRACE=24000,RETRY_WINDOW=22000,HEARTBEAT=3500,STALE=14000;
export const cleanRoomCode=(s:string)=>s.toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g,'').slice(0,10);
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>alphabet[n%32]).join('');
const configure={host:'0.peerjs.com',port:443,secure:true,path:'/'};
const protocol=()=>({origin:location.origin,version:1});
const newResumeKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
function rateLimit(){
  let start=0,count=0;
  return (now:number)=>{if(now-start>=1000){start=now;count=0;}return ++count<=8;};
}
type Packet={kind:'state';view:View;now:number;revision?:number}|{kind:'pulse';revision:number}|{kind:'reject';reason:string};
type Update=(state:View,code:string,clockOffset:number)=>void;
type Seat={key?:string;channel?:DataConnection;expires:number};
function send(c:DataConnection|undefined,p:unknown){
  if(!c?.open||(c.dataChannel?.bufferedAmount??0)>256*1024)return false;
  try{c.send(JSON.stringify(p));return true;}catch{return false;}
}
export function connectInside(mode:'host'|'join',rawCode:string,onUpdate:Update,onError:(s:string)=>void,rawProfile?:unknown,hostSpectates=false,onRecovery?:(active:boolean)=>void){
  const code=mode==='host'?roomCode():cleanRoomCode(rawCode),target=prefix+code;
  const peer=mode==='host'?new Peer(target,configure):new Peer(configure);
  const match=mode==='host'?new InsideMatch('host',undefined,hostSpectates):null;
  const profile=cleanInsideProfile(rawProfile),resumeKey=newResumeKey();
  match?.changeProfile('host',profile);
  const guests=new Map<string,Seat>();
  let linked:DataConnection|undefined;
  let closed=false,connected=false,leaving=false,ready=false;
  let revision=0,seenRevision=-1,lastSeen=0,lastRequest=0,recoverUntil=0,lastBeat=0,attemptAt=0;
  let retry:ReturnType<typeof setTimeout>|undefined;
  const sendAllowed=rateLimit();
  const refuse=(c:DataConnection,reason:string)=>{send(c,{kind:'reject',reason} satisfies Packet);setTimeout(()=>c.close(),350);};
  const deliver=(c:DataConnection|undefined,id:string)=>{
    if(match)send(c,{kind:'state',view:match.view(id),now:Date.now(),revision} satisfies Packet);
  };
  const broadcast=()=>{
    if(!match||closed)return;
    revision++;onUpdate(match.view('host'),code,0);
    for(const [id,seat] of guests)if(seat.channel?.open)deliver(seat.channel,id);
  };
  const dispose=()=>{
    if(closed)return;
    closed=true;clearInterval(timer);clearTimeout(watchdog);clearTimeout(retry);
    document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible);
    peer.destroy();
  };
  const leave=()=>{
    if(closed||leaving)return;
    if(match||!send(linked,{type:'leave'})){dispose();return;}
    leaving=true;setTimeout(dispose,120);
  };
  const fail=(text:string)=>{if(closed)return;dispose();if(!leaving)onError(text);};
  const requestState=()=>{
    const now=Date.now();
    if(now-lastRequest<850)return;
    if(send(linked,{type:'sync'}))lastRequest=now;
  };
  const visible=()=>{
    if(closed||leaving||document.hidden)return;
    if(!match&&connected){
      if(recoverUntil&&Date.now()>=recoverUntil)fail('接続を復旧できませんでした。ホストに新しい招待を確認してください。');
      else if(!linked?.open)scheduleRetry();
      else requestState();
    }
  };
  const timer=setInterval(()=>{
    if(closed||leaving)return;
    const now=Date.now();
    if(match){
      let changed=match.tick(now);
      for(const [id,seat] of guests)if(!seat.channel&&seat.expires&&now>=seat.expires){
        guests.delete(id);changed=match.drop(id,now)||changed;
      }
      if(changed)broadcast();
      if(now-lastBeat>=HEARTBEAT){
        lastBeat=now;
        for(const seat of guests.values())send(seat.channel,{kind:'pulse',revision} satisfies Packet);
      }
    }else if(connected&&!recoverUntil&&seenRevision>=0&&!document.hidden&&now-lastSeen>=STALE){
      recover(linked);
    }
  },250);
  const watchdog=setTimeout(()=>{if(!connected)fail('接続できませんでした。招待コードと通信環境を確認してください。');},14000);
  function scheduleRetry(){
    if(closed||leaving||retry!==undefined||!recoverUntil)return;
    retry=setTimeout(()=>{
      retry=undefined;
      if(closed||leaving||!recoverUntil)return;
      if(Date.now()>=recoverUntil){fail('接続を復旧できませんでした。ホストに新しい招待を確認してください。');return;}
      if(peer.disconnected){try{peer.reconnect();}catch{/* Retry until the grace period ends. */}}
      else if(!linked||!linked.open&&Date.now()-attemptAt>=3000)openLink();
      else if(linked.open)requestState();
      scheduleRetry();
    },900);
  }
  function recover(c?:DataConnection){
    if(closed||leaving||match||c!==linked)return;
    if(!connected){fail('ホストとの接続が終了しました。');return;}
    linked=undefined;ready=false;
    if(!recoverUntil){recoverUntil=Date.now()+RETRY_WINDOW;onRecovery?.(true);}
    c?.close();scheduleRetry();
  }
  function openLink(){
    if(closed||leaving||match||linked?.open)return;
    // Only one attempt can be pending. A closed but unanswered attempt is replaced by the next retry.
    const previous=linked;
    const channel=peer.connect(target,{serialization:'binary',reliable:true,metadata:{...protocol(),resumeKey}});
    linked=channel;attemptAt=Date.now();previous?.close();
    channel.on('data',raw=>{
      if(closed||leaving||channel!==linked||typeof raw!=='string'||raw.length>150000)return;
      let p:Packet;try{p=JSON.parse(raw) as Packet;}catch{return;}
      if(!p||typeof p!=='object')return;
      if(p.kind==='reject'&&typeof p.reason==='string'){fail(p.reason);return;}
      if(p.kind==='pulse'&&Number.isSafeInteger(p.revision)){
        lastSeen=Date.now();if(!ready||p.revision!==seenRevision)requestState();return;
      }
      if(p.kind==='state'&&p.view&&p.view.me===peer.id&&Array.isArray(p.view.players)&&Array.isArray(p.view.chat)&&typeof p.now==='number'){
        if(Number.isSafeInteger(p.revision)){
          if(!recoverUntil&&p.revision!<seenRevision)return;
          seenRevision=p.revision!;
        }
        lastSeen=Date.now();
        if(!connected&&p.view.phase==='lobby')send(channel,{type:'profile',profile});
        connected=true;ready=true;recoverUntil=0;
        clearTimeout(watchdog);clearTimeout(retry);retry=undefined;
        onUpdate(p.view,code,p.now-Date.now());onRecovery?.(false);
      }
    });
    channel.on('close',()=>recover(channel));channel.on('error',()=>recover(channel));
  }
  peer.on('error',e=>{
    if(closed||leaving)return;
    if(connected&&(e.type==='peer-unavailable'||e.type==='network'||e.type==='disconnected')){
      if(!match&&!ready)recover(linked);return;
    }
    fail('通信を続けられませんでした。部屋を作り直すか、招待コードを確認してください。');
  });
  peer.on('disconnected',()=>{if(!closed&&!peer.destroyed)try{peer.reconnect();}catch{/* Existing channels can still run. */}});
  peer.on('connection',c=>{
    if(!match){c.on('open',()=>c.close());return;}
    const id=c.peer,receiveAllowed=rateLimit();
    const detach=()=>{
      const seat=guests.get(id);
      if(closed||seat?.channel!==c)return;
      if(seat.key){seat.channel=undefined;seat.expires=Date.now()+GRACE;}
      else {guests.delete(id);if(match.drop(id,Date.now()))broadcast();}
    };
    c.on('close',detach);c.on('error',detach);
    c.on('open',()=>{
      if(closed){c.close();return;}
      if(c.metadata?.version!==1||c.metadata?.origin!==location.origin){refuse(c,'同じ版の学習ローグから参加してください。');return;}
      const key=typeof c.metadata?.resumeKey==='string'&&/^[a-f0-9]{32}$/.test(c.metadata.resumeKey)?c.metadata.resumeKey:undefined;
      const seat=guests.get(id);
      if(seat){
        if(!seat.key||key!==seat.key||(seat.expires!==0&&Date.now()>=seat.expires)){refuse(c,'以前の接続を確認できません。ホストに新しい招待を確認してください。');return;}
        const old=seat.channel;seat.channel=c;seat.expires=0;old?.close();deliver(c,id);return;
      }
      if(match.players.length>=MAX_INSIDE_PLAYERS){refuse(c,'部屋は満員です（40人）。');return;}
      if(!match.join(id)){refuse(c,'進行中のため参加できません。次のラウンドをお待ちください。');return;}
      guests.set(id,{key,channel:c,expires:0});broadcast();
    });
    c.on('data',raw=>{
      if(closed||guests.get(id)?.channel!==c||typeof raw!=='string'||raw.length>4200)return;
      const now=Date.now();
      if(!receiveAllowed(now))return;
      let command:unknown;try{command=JSON.parse(raw);}catch{return;}
      if(command&&typeof command==='object'&&'type' in command){
        if(command.type==='sync'){deliver(c,id);return;}
        if(command.type==='leave'){guests.delete(id);if(match.drop(id,now))broadcast();c.close();return;}
      }
      if(raw.length>1024&&(!command||typeof command!=='object'||!('type' in command)||command.type!=='profile'))return;
      const oldPhase=match.phase;
      if(match.act(id,command,now)||oldPhase!==match.phase)broadcast();
    });
  });
  peer.on('open',()=>{
    if(closed)return;
    if(match){if(!connected){connected=true;clearTimeout(watchdog);broadcast();}return;}
    if(!linked&&!recoverUntil)openLink();
    else if(recoverUntil)scheduleRetry();
  });
  document.addEventListener('visibilitychange',visible);window.addEventListener('online',visible);
  return {dispose,leave,act(raw:unknown){
    if(closed||leaving)return false;
    const now=Date.now();if(!sendAllowed(now))return false;
    if(match){const old=match.phase,ok=match.act('host',raw,now);if(ok||old!==match.phase)broadcast();return ok;}
    return ready&&send(linked,raw);
  }};
}
