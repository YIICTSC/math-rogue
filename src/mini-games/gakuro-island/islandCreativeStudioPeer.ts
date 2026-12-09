import Peer,{type DataConnection,type PeerOptions} from 'peerjs';
import {WorkshopAuthority,decodeSessionSnapshot,newWorkshopInvite,normalizeWorkshopInvite,readRoomPacket,type Access,type Edit,type Snapshot} from './islandCreativeStudioSession';
import type {Island} from './islandCreativeStudioData';

type Phase='connecting'|'waiting'|'approval'|'active'|'declined'|'bumped'|'closed'|'error';
export type WorkshopView={phase:Phase;role:'host'|'guest';code:string;snapshot?:Snapshot;pending?:boolean;notice?:string};
const peerId=(code:string)=>'gakuro-workshop-v1-'+code;
const options=():PeerOptions=>{
 const e=import.meta.env;
 const result:PeerOptions=e.VITE_RPG_PEER_HOST?{
  host:e.VITE_RPG_PEER_HOST,port:Number(e.VITE_RPG_PEER_PORT||443),path:e.VITE_RPG_PEER_PATH||'/',secure:e.VITE_RPG_PEER_SECURE!=='false',
 }:{};
 if(e.VITE_RPG_ICE_SERVERS||e.VITE_KART_ICE_SERVERS){
  const ice=JSON.parse(e.VITE_RPG_ICE_SERVERS||e.VITE_KART_ICE_SERVERS);
  if(!Array.isArray(ice))throw Error('ICE configuration');
  result.config={iceServers:ice};
 }
 return result;
};

/** One explicitly admitted guest. The host alone validates every change and emits canonical snapshots. */
export class WorkshopPeer {
 private peer?:Peer;
 private channel?:DataConnection;
 private authority?:WorkshopAuthority;
 private state:WorkshopView={phase:'connecting',role:'host',code:''};
 private approved=false;
 private receivedHello=false;
 private stopped=false;
 private timer?:ReturnType<typeof setTimeout>;
 private editTimer?:ReturnType<typeof setTimeout>;
 private pending=false;
 private latestEdit=0;
 constructor(private readonly notify:(state:WorkshopView)=>void){}
 private publish(patch:Partial<WorkshopView>){
  this.state={...this.state,...patch};
  this.notify(this.state);
 }
 private clearTimeout(){if(this.timer!==undefined)clearTimeout(this.timer);this.timer=undefined;}
 private clearEdit(){if(this.editTimer!==undefined)clearTimeout(this.editTimer);this.editTimer=undefined;this.pending=false;}
 private timeOut(ms:number,next:()=>void){this.clearTimeout();this.timer=setTimeout(next,ms);}
 private send(packet:unknown){
  if(!this.channel?.open)return false;
  try{this.channel.send(JSON.stringify(packet));return true;}catch{return false;}
 }
 private updateHost(notice?:string){
  const snapshot=this.authority?.snapshot();this.publish({snapshot,notice});
 }
 private broadcast(){return this.send({type:'state',snapshot:this.authority?.snapshot()});}
 private fail(code:string){
  if(this.stopped)return;
  this.close(false);
  this.publish({phase:'error',notice:code,pending:false});
 }
 private setupPeer(id?:string){
  const peer=id?new Peer(id,options()):new Peer(options());this.peer=peer;
  peer.on('error',()=>{if(!this.stopped&&(!this.authority||!this.channel?.open))this.fail('connection');});
  peer.on('disconnected',()=>{if(!this.stopped&&!this.channel?.open)this.fail('connection');});
  return peer;
 }
 host(source:Island){
  const code=newWorkshopInvite();
  try{
   this.authority=new WorkshopAuthority(source);
   this.publish({role:'host',phase:'connecting',code,snapshot:this.authority.snapshot()});
   const peer=this.setupPeer(peerId(code));
   this.timeOut(30000,()=>this.fail('timeout'));
   peer.on('open',()=>{if(this.stopped)return;this.clearTimeout();this.publish({phase:'waiting'});});
   peer.on('connection',c=>{
    if(this.stopped){c.close();return;}
    if(this.channel){
     const reject=()=>{try{c.send(JSON.stringify({type:'bumped'}));}catch{}setTimeout(()=>c.close(),250);};
     if(c.open)reject();else{c.on('open',reject);setTimeout(()=>{if(!c.open)c.close();},2500);}
     return;
    }
    this.attach(c);
    this.timeOut(30000,()=>{if(this.channel===c)c.close();});
   });
  }catch{this.fail('connection');}
 }
 join(input:string){
  const code=normalizeWorkshopInvite(input);
  if(!code){this.publish({role:'guest',phase:'error',notice:'invalid-invite'});return;}
  try{
   this.publish({role:'guest',phase:'connecting',code});
   const peer=this.setupPeer('gakuro-workshop-guest-v1-'+newWorkshopInvite());
   this.timeOut(30000,()=>this.fail('timeout'));
   peer.on('open',()=>{if(!this.stopped)this.attach(peer.connect(peerId(code),{reliable:true,serialization:'raw'}));});
  }catch{this.fail('connection');}
 }
 private attach(c:DataConnection){
  this.channel=c;this.approved=false;this.receivedHello=false;
  const lost=()=>{
   if(this.stopped||this.channel!==c)return;this.clearTimeout();this.clearEdit();this.channel=undefined;
   if(this.authority){const wasActive=this.approved;this.approved=false;this.authority.grant('viewer');this.publish({phase:'waiting',snapshot:this.authority.snapshot(),pending:false,notice:wasActive?'guest-left':undefined});}
   else this.fail(this.state.phase==='active'?'host-left':'connection');
  };
  c.on('close',lost);c.on('error',lost);
  c.on('data',raw=>{
   if(this.stopped||this.channel!==c)return;
   const p=readRoomPacket(raw);if(!p)return;
   if(this.authority){
    if(p.type==='hello'&&!this.approved&&!this.receivedHello){
     this.receivedHello=true;
     const ready=()=>{
      if(this.stopped||this.channel!==c||!this.send({type:'approval'}))return;
      this.publish({phase:'approval'});
      this.timeOut(90000,()=>{if(this.channel===c&&!this.approved)this.admit(false);});
     };
     // A remote open callback can deliver the hello before our PeerJS open flag.
     if(c.open)ready();else c.once('open',ready);
    }else if(p.type==='edit'&&this.approved){
     const now=Date.now();if(now-this.latestEdit<45){this.send({type:'result',notice:'slow',snapshot:this.authority.snapshot()});return;}
     this.latestEdit=now;
     const result=this.authority.apply('guest',p.edit);
     this.send({type:'result',notice:result,snapshot:this.authority.snapshot()});
     if(result==='applied')this.updateHost('applied');
    }
    return;
   }
   if(p.type==='approval'&&this.state.phase==='connecting'){
    this.publish({phase:'approval'});this.timeOut(95000,()=>this.fail('timeout'));return;
   }
   if(p.type==='declined'||p.type==='bumped'){
    this.close(false);this.publish({phase:p.type,pending:false});return;
   }
   if(p.type!=='state'&&p.type!=='result')return;
   const snapshot=decodeSessionSnapshot(p.snapshot);
   if(!snapshot||snapshot.revision<(this.state.snapshot?.revision??0))return;
   if(p.type==='state'&&this.state.phase!=='approval'&&this.state.phase!=='active')return;
   if(p.type==='result'&&this.state.phase!=='active')return;
   this.clearTimeout();
   if(p.type==='result')this.clearEdit();
   const accepted=new Set(['applied','stale','denied','unchanged','invalid','slow']);
   this.publish({phase:'active',snapshot,pending:this.pending,notice:p.type==='result'&&typeof p.notice==='string'&&accepted.has(p.notice)?p.notice:undefined});
  });
  if(!this.authority){
   const hello=()=>{if(!this.stopped&&!this.send({type:'hello'}))this.fail('connection');};
   if(c.open)hello();else c.on('open',hello);
  }
 }
 admit(yes:boolean){
  if(!this.authority||!this.channel?.open||!this.receivedHello||this.approved)return;
  this.clearTimeout();
  if(!yes){
   const c=this.channel;this.send({type:'declined'});this.channel=undefined;this.receivedHello=false;
   this.publish({phase:'waiting'});setTimeout(()=>c.close(),250);return;
  }
  this.approved=true;this.latestEdit=0;this.authority.grant('viewer');
  this.publish({phase:'active',snapshot:this.authority.snapshot()});
  if(!this.broadcast())this.fail('connection');
 }
 grant(access:Access){
  if(!this.authority||!this.approved)return;
  this.authority.grant(access);this.updateHost();if(!this.broadcast())this.fail('connection');
 }
 edit(edit:Edit){
  if(this.stopped||this.state.phase!=='active')return;
  if(this.authority){
   this.updateHost(this.authority.apply('host',edit));if(!this.broadcast())this.fail('connection');return;
  }
  if(this.pending||this.state.snapshot?.access!=='editor')return;
  if(!this.send({type:'edit',edit})){this.fail('connection');return;}
  this.pending=true;this.publish({pending:true,notice:undefined});
  this.editTimer=setTimeout(()=>{this.clearEdit();if(!this.stopped)this.publish({pending:false,notice:'timeout'});},7500);
 }
 close(notify=true){
  if(this.stopped)return;
  this.stopped=true;this.clearTimeout();this.clearEdit();
  this.channel?.close();this.peer?.destroy();this.channel=undefined;this.peer=undefined;
  if(notify)this.publish({phase:'closed',pending:false,notice:undefined});
 }
}
