import {
 createCottageOwnership, proveCottageOwnership, publicCottageIsland,
 type CottageChallenge,type CottageProof,type OwnedCottage,
} from './islandVisitCottageOwnership';

type Plot=Omit<OwnedCottage,'owner'>;
type Change={kind:'place'}&Plot|{kind:'remove'};
const statuses=['saved','same','stale','not-approved','invalid-site','storage-error'] as const;
type Status=typeof statuses[number];
type View=Readonly<{revision:number;plots:readonly Plot[];own:Plot|null}>;
type FromGuest=
 |{type:'housing-proof';proof:CottageProof}
 |{type:'housing-edit';revision:number;change:Change};
type FromHost=
 |{type:'housing-challenge';challenge:CottageChallenge}
 |{type:'housing-view';view:View}
 |{type:'housing-result';status:Status};
type Factory={db:IDBFactory;crypto?:Crypto;now?:()=>number};
type Approved=(link:object)=>boolean;

const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const shape=(v:unknown,...keys:string[]):v is Record<string,unknown>=>obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const hex=(v:unknown,n:number):v is string=>typeof v==='string'&&v.length===n&&/^[0-9a-f]+$/.test(v);
const counter=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const tile=(v:unknown):v is number=>counter(v)&&v<64;
const style=(v:unknown):v is Plot['style']=>v==='mint'||v==='cedar'||v==='navy';
const plot=(v:unknown):v is Plot=>shape(v,'x','z','style')&&tile(v.x)&&tile(v.z)&&style(v.style);
const view=(v:unknown):v is View=>shape(v,'revision','plots','own')&&counter(v.revision)&&Array.isArray(v.plots)&&v.plots.length<=3
 &&v.plots.every(plot)&&new Set(v.plots.map(p=>p.x+','+p.z)).size===v.plots.length
 &&(v.own===null||plot(v.own)&&v.plots.some(p=>p.x===(v.own as Plot).x&&p.z===(v.own as Plot).z&&p.style===(v.own as Plot).style));

export function readHousingGuest(v:unknown):FromGuest|null{
 if(!obj(v))return null;
 if(v.type==='housing-proof'&&shape(v,'type','proof')&&shape(v.proof,'key','signature')&&hex(v.proof.key,130)&&hex(v.proof.signature,128))return v as FromGuest;
 if(v.type==='housing-edit'&&shape(v,'type','revision','change')&&counter(v.revision)&&obj(v.change)){
  const c=v.change;
  if((c.kind==='remove'&&shape(c,'kind'))||
    (c.kind==='place'&&shape(c,'kind','x','z','style')&&tile(c.x)&&tile(c.z)&&style(c.style)))return v as FromGuest;
 }
 return null;
}
export function readHousingHost(v:unknown):FromHost|null{
 if(!obj(v))return null;
 if(v.type==='housing-challenge'&&shape(v,'type','challenge')&&shape(v.challenge,'island','room','nonce','expires')&&
  hex(v.challenge.island,32)&&hex(v.challenge.room,32)&&hex(v.challenge.nonce,32)&&counter(v.challenge.expires))return v as FromHost;
 if(v.type==='housing-view'&&shape(v,'type','view')&&view(v.view))return v as FromHost;
 if(v.type==='housing-result'&&shape(v,'type','status')&&statuses.includes(v.status as Status))return v as FromHost;
 return null;
}
const publicPlot=({x,z,style}:OwnedCottage):Plot=>({x,z,style});
/** Bind to the actual invite that the browser dialed, not to a room name
 * supplied by the remote peer. Room codes are fresh for each hosted visit. */
export async function islandHousingRoomBinding(origin:string,code:string,c:Crypto=globalThis.crypto){
 if(!/^[A-F0-9]{10}$/.test(code))throw Error('Invalid host invite');
 const input=new TextEncoder().encode(JSON.stringify(['IslandHostHousing/v1',origin,code]));
 return Array.from(new Uint8Array(await c.subtle.digest('SHA-256',input)).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
}

/** Each visit uses a new room binding. Attach only to the whole-island host
 * projection, never a moving 7×7/13×13 crop. Coordinates stay save-local. */
export async function createIslandHousingHost({db,crypto=globalThis.crypto,now=Date.now,generation,binding,approved,site,send}:Factory&{
 generation:string;binding:string;approved:Approved;site:(x:number,z:number,others:readonly Pick<OwnedCottage,'x'|'z'>[])=>boolean;send:(link:object,message:FromHost)=>void;
}){
 const island=await publicCottageIsland(db,generation,crypto);
 const watching=new Set<object>(), ready=new Set<object>(), busy=new WeakSet<object>();
 let open=true,refresh=0;
 const live=(link:object)=>open&&watching.has(link)&&approved(link);
 const auth=createCottageOwnership({factory:db,generation,island,room:binding,approved:live,c:crypto,now});
 const notify=(link:object,msg:FromHost)=>{if(live(link))send(link,msg)};
 const reply=(link:object,status:Status)=>notify(link,{type:'housing-result',status});
 function disconnect(link:object){watching.delete(link);ready.delete(link);auth.revoke(link)}
 async function publish(){
  const ticket=++refresh;
  const state=await auth.read();
  for(const link of ready){
   if(!live(link)){disconnect(link);continue;}
   const own=auth.project(link,state);
   if(refresh===ticket&&live(link))notify(link,{type:'housing-view',view:{
    revision:state.revision,plots:state.plots.map(publicPlot),own,
   }});
  }
 }
 return {
  approve(link:object){
   if(!open||!approved(link)||watching.has(link)||watching.size>=3)return;
   watching.add(link);
   const challenge=auth.issue(link);
   if(challenge)notify(link,{type:'housing-challenge',challenge});
  },
  disconnect,
  close(){open=false;++refresh;for(const link of watching)disconnect(link)},
  async receive(link:object,v:unknown){
   const msg=readHousingGuest(v);
   if(!msg||!live(link)||busy.has(link))return;
   busy.add(link);
   try{
    if(msg.type==='housing-proof'){
     if(ready.has(link))return;
     if(!await auth.admit(link,msg.proof)){reply(link,'not-approved');return;}
     if(live(link)){ready.add(link);await publish();}
     return;
    }
    if(!ready.has(link)){reply(link,'not-approved');return;}
    const result=await auth.commit(link,msg.revision,msg.change,site);
    if(live(link)){reply(link,result.code);await publish();}
   }catch{reply(link,'storage-error')}
   finally{busy.delete(link)}
  },
  /** Local host view contains only renderable coordinates; no credentials. */
  async plots(){return (await auth.read()).plots.map(publicPlot)},
 };
}

export function createIslandHousingGuest({db,crypto=globalThis.crypto,now=Date.now,binding,approved,send,changed}:Factory&{
 binding:string;approved:()=>boolean;send:(m:FromGuest)=>void;changed:(view:View|null,status?:Status)=>void;
}){
 let current:View|null=null,active=true,request=0;
 const live=()=>active&&approved();
 return {
  getSnapshot:()=>current,
  close(){active=false;++request;current=null;changed(null);},
  async receive(v:unknown){
   const msg=readHousingHost(v);
   if(!msg||!live())return;
   if(msg.type==='housing-challenge'){
    if(current||msg.challenge.room!==binding)return;
    const ticket=++request;
    try{
     const proof=await proveCottageOwnership(db,msg.challenge,crypto,now);
     if(ticket===request&&live())send({type:'housing-proof',proof});
    }catch{if(ticket===request&&live())changed(null,'storage-error')}
   }else if(msg.type==='housing-view'){
    if(current&&msg.view.revision<current.revision)return;
    current=msg.view;changed(current);
   }else if(msg.type==='housing-result'){changed(current,msg.status)}
  },
  edit(change:Change){
   if(!current||!live())return false;
   const msg=readHousingGuest({type:'housing-edit',revision:current.revision,change});
   if(!msg)return false;
   send(msg);return true;
  },
 };
}
