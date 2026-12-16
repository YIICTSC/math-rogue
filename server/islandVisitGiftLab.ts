import type { createIslandVisitRoom } from '../src/mini-games/gakuro-island/islandVisitRoom';
import {readVisitGiftPacket,type VisitGiftAction,type VisitGiftPacket} from '../src/mini-games/gakuro-island/islandVisitGiftProtocol';
type Room=NonNullable<ReturnType<typeof createIslandVisitRoom>['room']>;
type Ledger={view:(actor:'a'|'b')=>Promise<unknown>;apply:(actor:'a'|'b',action:VisitGiftAction)=>Promise<{status:string}>;close:()=>Promise<void>};
export type IslandVisitGiftFactory=Readonly<{create:()=>Promise<Ledger>}>;
type Pair={seat:number;ledger:Promise<Ledger>;key:string};
type Emit=(connection:string,packet:VisitGiftPacket)=>void;
export function createVisitGiftLab(factory:IslandVisitGiftFactory,read:(code:string)=>Room|undefined,connected:(id:string)=>boolean,emit:Emit){
 const pairs=new Map<string,Pair>();
 const connections=(code:string,pair:Pair)=>{
  const room=read(code),guest=room?.guests.find(g=>g.seat===pair.seat&&g.approved);
  return {host:room?.host.connection??null,guest:guest?.connection??null};
 };
 const send=(id:string|null,packet:VisitGiftPacket)=>{if(id&&connected(id))emit(id,packet);};
 const close=async(pair:Pair)=>{try{await (await pair.ledger).close();}catch{}};
 const publish=async(code:string,pair:Pair)=>{
  const {host,guest}=connections(code,pair);
  if(!host||!guest||!connected(host)||!connected(guest))return;
  try{
   const ledger=await pair.ledger;
   for(const [id,role] of [[host,'a'],[guest,'b']] as const){
    const view=await ledger.view(role);
    if(!view||typeof view!=='object'||!('offers' in view)||!Array.isArray(view.offers))throw Error('Gift snapshot unavailable');
    const pending=view.offers.filter(o=>o?.status==='offered'),done=view.offers.filter(o=>o?.status!=='offered');
    const packet=readVisitGiftPacket({type:'gift-view',snapshot:{...view,offers:[...pending,...done.slice(-Math.max(1,32-pending.length))]}});
    if(!packet)throw Error('Invalid isolated gift data');
    send(id,packet);
   }
  }catch{send(host,{type:'gift-off'});send(guest,{type:'gift-off'});}
 };
 return {
  async transition(code:string){
   const room=read(code);let pair=pairs.get(code);
   if(!room){
    if(pair){pairs.delete(code);await close(pair);}
    return;
   }
   if(!pair){
    const guest=room.guests.find(g=>g.approved&&g.connection&&connected(g.connection));
    if(!guest||!room.host.connection||!connected(room.host.connection))return;
    pair={seat:guest.seat,ledger:factory.create(),key:''};pairs.set(code,pair);
   }
   const {host,guest}=connections(code,pair),key=host&&guest&&connected(host)&&connected(guest)?host+':'+guest:'-';
   if(pair.key===key)return;pair.key=key;
   if(key==='-'){send(host,{type:'gift-off'});send(guest,{type:'gift-off'});return;}
   await publish(code,pair);
  },
  async action(code:string,id:string,action:VisitGiftAction){
   const pair=pairs.get(code);if(!pair)return;
   const {host,guest}=connections(code,pair);
   if(!host||!guest||!connected(host)||!connected(guest)||(id!==host&&id!==guest))return;
   let status='unavailable';
   try{status=(await (await pair.ledger).apply(id===host?'a':'b',action)).status;}catch{}
   const packet=readVisitGiftPacket({type:'gift-result',request:action.request,status});
   if(packet)send(id,packet);
   await publish(code,pair);
  },
  codes:()=>Array.from(pairs.keys()),
  async close(){for(const pair of pairs.values())await close(pair);pairs.clear();},
 };
}
