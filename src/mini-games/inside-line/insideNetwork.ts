import Peer,{type DataConnection} from 'peerjs';
import {InsideMatch,MAX_INSIDE_PLAYERS,type View} from './insideMatch';
import {cleanInsideProfile} from './insideProfile';
const prefix='gakuro-inside-v1-';
const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const cleanRoomCode=(s:string)=>s.toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g,'').slice(0,10);
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>alphabet[n%32]).join('');
const configure={host:'0.peerjs.com',port:443,secure:true,path:'/'};
const protocol=()=>({origin:location.origin,version:1});
function rateLimit(){
  let start=0,count=0;
  return (now:number)=>{if(now-start>=1000){start=now;count=0;}return ++count<=8;};
}
type Packet={kind:'state';view:View;now:number}|{kind:'reject';reason:string};
type Update=(state:View,code:string,clockOffset:number)=>void;
export function connectInside(mode:'host'|'join',rawCode:string,onUpdate:Update,onError:(s:string)=>void,rawProfile?:unknown,hostSpectates=false){
  const code=mode==='host'?roomCode():cleanRoomCode(rawCode),target=prefix+code;
  const peer=mode==='host'?new Peer(target,configure):new Peer(configure);
  const match=mode==='host'?new InsideMatch('host',undefined,hostSpectates):null;
  const profile=cleanInsideProfile(rawProfile);
  match?.changeProfile('host',profile);
  const guests=new Map<string,DataConnection>();
  let linked:DataConnection|undefined;
  let closed=false,connected=false;
  const sendAllowed=rateLimit();
  const refuse=(c:DataConnection,reason:string)=>{try{c.send(JSON.stringify({kind:'reject',reason} satisfies Packet));}catch{/* disconnected */}setTimeout(()=>c.close(),350);};
  const deliver=(c:DataConnection,id:string)=>{
    if(!match||!c.open)return;
    if((c.dataChannel?.bufferedAmount??0)>256*1024){c.close();return;}
    try{c.send(JSON.stringify({kind:'state',view:match.view(id),now:Date.now()} satisfies Packet));}catch{/* close event will clean up */}
  };
  const broadcast=()=>{
    if(!match||closed)return;
    onUpdate(match.view('host'),code,0);
    for(const [id,c] of guests)deliver(c,id);
  };
  const dispose=()=>{if(closed)return;closed=true;clearInterval(timer);clearTimeout(watchdog);peer.destroy();};
  const fail=(text:string)=>{if(closed)return;dispose();onError(text);};
  const timer=setInterval(()=>{if(match?.tick(Date.now()))broadcast();},250);
  const watchdog=setTimeout(()=>{if(!connected)fail('接続できませんでした。招待コードと通信環境を確認してください。');},14000);
  peer.on('error',e=>{
    if(closed)return;
    if(connected&&mode==='host'&&(e.type==='peer-unavailable'||e.type==='network'||e.type==='disconnected'))return;
    fail('通信を続けられませんでした。部屋を作り直すか、招待コードを確認してください。');
  });
  peer.on('disconnected',()=>{if(!closed&&!peer.destroyed)try{peer.reconnect();}catch{/* Existing channels can still run. */}});
  peer.on('connection',c=>{
    if(!match){c.on('open',()=>c.close());return;}
    const id=c.peer;
    let admitted=false;const receiveAllowed=rateLimit();
    const cleanup=()=>{if(admitted&&guests.get(id)===c){guests.delete(id);if(!closed&&match.drop(id,Date.now()))broadcast();}};
    c.on('close',cleanup);c.on('error',cleanup);
    c.on('open',()=>{
      if(closed){c.close();return;}
      if(c.metadata?.version!==1||c.metadata?.origin!==location.origin){refuse(c,'同じ版の学習ローグから参加してください。');return;}
      if(guests.has(id)){refuse(c,'同じ端末からは1回だけ参加できます。');return;}
      if(match.players.length>=MAX_INSIDE_PLAYERS){refuse(c,'部屋は満員です（40人）。');return;}
      if(!match.join(id)){refuse(c,'進行中のため参加できません。次のラウンドをお待ちください。');return;}
      admitted=true;guests.set(id,c);broadcast();
    });
    c.on('data',raw=>{
      if(closed||!admitted||guests.get(id)!==c||typeof raw!=='string'||raw.length>4200)return;
      const now=Date.now();
      if(!receiveAllowed(now))return;
      let command:unknown;try{command=JSON.parse(raw);}catch{return;}
      if(raw.length>1024&&(!command||typeof command!=='object'||!('type' in command)||command.type!=='profile'))return;
      const oldPhase=match.phase;
      if(match.act(id,command,now)||oldPhase!==match.phase)broadcast();
    });
  });
  peer.on('open',()=>{
    if(closed)return;
    if(match){connected=true;clearTimeout(watchdog);broadcast();return;}
    linked=peer.connect(target,{serialization:'binary',reliable:true,metadata:protocol()});
    linked.on('data',raw=>{
      if(closed||typeof raw!=='string'||raw.length>150000)return;
      let p:Packet;try{p=JSON.parse(raw) as Packet;}catch{return;}
      if(!p||typeof p!=='object')return;
      if(p.kind==='reject'&&typeof p.reason==='string'){fail(p.reason);return;}
      if(p.kind==='state'&&p.view&&p.view.me===peer.id&&Array.isArray(p.view.players)&&Array.isArray(p.view.chat)&&typeof p.now==='number'){
        if(!connected&&p.view.phase==='lobby'){try{linked?.send(JSON.stringify({type:'profile',profile}));}catch{/* An optional profile never blocks entry. */}}
        connected=true;clearTimeout(watchdog);onUpdate(p.view,code,p.now-Date.now());
      }
    });
    linked.on('close',()=>fail('ホストとの接続が終了しました。'));
    linked.on('error',()=>fail('ホストとの接続が切れました。'));
  });
  return {dispose,act(raw:unknown){
    if(closed)return false;
    const now=Date.now();if(!sendAllowed(now))return false;
    if(match){const old=match.phase,ok=match.act('host',raw,now);if(ok||old!==match.phase)broadcast();return ok;}
    if(!connected||!linked?.open)return false;
    try{linked.send(JSON.stringify(raw));return true;}catch{fail('送信できませんでした。');return false;}
  }};
}

