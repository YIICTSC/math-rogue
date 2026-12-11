// Test-only PeerJS API surface. WebSocket carries application packet strings
// between independent browser contexts when CI cannot gather WebRTC candidates.
type Handler=(value?:any)=>void;
class Events{
 private listeners=new Map<string,Handler[]>();
 on(event:string,handler:Handler){const a=this.listeners.get(event)??[];a.push(handler);this.listeners.set(event,a);return this;}
 once(event:string,handler:Handler){const fn:Handler=x=>{this.listeners.set(event,(this.listeners.get(event)??[]).filter(other=>other!==fn));handler(x);};return this.on(event,fn);}
 emit(event:string,value?:unknown){for(const handler of this.listeners.get(event)??[])handler(value);}
}
class Channel extends Events{
 open=false;
 constructor(readonly peer:string,private owner:PacketPeer){super();}
 send(value:string){if(!this.open)throw Error('channel unavailable');this.owner.send({type:'data',target:this.peer,value});}
 close(){if(this.open)this.owner.send({type:'end',target:this.peer});this.end();}
 start(){this.open=true;this.emit('open');}
 end(){if(this.open){this.open=false;this.emit('close');}}
}
export default class PacketPeer extends Events{
 private socket:WebSocket;
 private links=new Map<string,Channel>();
 readonly id:string;
 constructor(id:string|Record<string,unknown>,options?:{port:number}){
  super();this.id=typeof id==='string'?id:crypto.randomUUID();
  const port=options?.port??(id as {port:number}).port;
  this.socket=new WebSocket('ws://127.0.0.1:'+port);
  this.socket.addEventListener('open',()=>this.send({type:'register',id:this.id}));
  this.socket.addEventListener('error',()=>this.emit('error'));
  this.socket.addEventListener('message',e=>{
   const p=JSON.parse(e.data);
   if(p.type==='registered'){this.emit('open',this.id);return;}
   if(p.type==='incoming'){
    const c=new Channel(p.source,this);this.links.set(p.source,c);this.emit('connection',c);c.start();return;
   }
   const c=this.links.get(p.source);if(!c)return;
   if(p.type==='connected')c.start();
   if(p.type==='data')c.emit('data',p.value);
   if(p.type==='end'){c.end();this.links.delete(p.source);}
  });
 }
 connect(id:string){
  const c=new Channel(id,this);this.links.set(id,c);this.send({type:'connect',target:id});return c;
 }
 send(data:unknown){if(this.socket.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(data));}
 destroy(){for(const c of this.links.values())c.close();this.links.clear();this.socket.close();}
}
