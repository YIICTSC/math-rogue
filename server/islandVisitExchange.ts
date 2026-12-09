import {createHash} from 'node:crypto';
import {GARDEN_OP} from '../src/mini-games/gakuro-island/islandSharedGarden';
import {integer,exchangeKind,type ExchangeKind,type ExchangeView} from '../src/mini-games/gakuro-island/islandExchangeWire';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';

const MAX_MEMBERS=12,MAX_OPS=400,TTL=60_000;
const HASH=/^[a-f0-9]{64}$/;
type Member=Readonly<{id:string;seed:number;shell:number}>;
type Offer=Readonly<{id:number;epoch:string;from:string;to:string;give:ExchangeKind;want:ExchangeKind|null;until:number}>;
export type ExchangeState=Readonly<{rev:number;members:readonly Member[];offers:readonly Offer[];ops:readonly string[]}>;
type Result='accepted'|'duplicate'|'stale'|'invalid'|'missing-stock'|'unavailable'|'limit';
export const exchangeIdentity=(subject:string)=>createHash('sha256').update('learning-rogue:island-exchange-member\0'+subject).digest('hex');
export const exchangeEpoch=(code:string)=>createHash('sha256').update('learning-rogue:island-exchange-epoch\0'+code).digest('hex');
export const emptyExchange=():ExchangeState=>({rev:0,members:[],offers:[],ops:[]});

export function readExchangeState(raw:unknown):ExchangeState|null{
 const d=visitRecord(raw);
 if(!d||!integer(d.rev,MAX_OPS)||!Array.isArray(d.members)||d.members.length>Math.min(d.rev,MAX_MEMBERS)
  ||!Array.isArray(d.offers)||d.offers.length>d.members.length||!Array.isArray(d.ops)||d.ops.length!==d.rev)return null;
 const members:Member[]=[],offers:Offer[]=[],ops:string[]=[];
 const ids=new Set<string>(),active=new Set<string>(),seqs=new Set<number>();
 for(const item of d.members){
  const m=visitRecord(item);
  if(!m||typeof m.id!=='string'||!HASH.test(m.id)||ids.has(m.id)||!integer(m.seed,24)||!integer(m.shell,12))return null;
  ids.add(m.id);members.push({id:m.id,seed:m.seed,shell:m.shell});
 }
 for(const kind of ['seed','shell'] as const)if(members.reduce((n,m)=>n+m[kind],0)!==(kind==='seed'?2:1)*members.length)return null;
 for(const item of d.offers){
  const o=visitRecord(item);
  if(!o||!integer(o.id,d.rev)||o.id===0||seqs.has(o.id)||typeof o.epoch!=='string'||!HASH.test(o.epoch)
   ||typeof o.from!=='string'||!ids.has(o.from)||active.has(o.from)||typeof o.to!=='string'||!ids.has(o.to)||o.to===o.from
   ||!exchangeKind(o.give)||(o.want!==null&&(!exchangeKind(o.want)||o.want===o.give))||!integer(o.until,Number.MAX_SAFE_INTEGER))return null;
  if((members.find(m=>m.id===o.from)?.[o.give]??0)<1)return null;
  seqs.add(o.id);active.add(o.from);
  offers.push({id:o.id,epoch:o.epoch,from:o.from,to:o.to,give:o.give,want:o.want as ExchangeKind|null,until:o.until});
 }
 for(const op of d.ops){if(typeof op!=='string'||!GARDEN_OP.test(op)||ops.includes(op))return null;ops.push(op);}
 return {rev:d.rev,members,offers,ops};
}

type Context=Readonly<{actor:string;epoch:string;now:number;peers:ReadonlyMap<number,string>;voided?:ReadonlySet<number>}>;
const activeOffers=(s:ExchangeState,c:Context)=>s.offers.filter(o=>o.epoch===c.epoch&&o.until>c.now&&!c.voided?.has(o.id));
export function exchangeView(s:ExchangeState,c:Context):ExchangeView{
 const m=s.members.find(v=>v.id===c.actor);
 const active=activeOffers(s,c),seat=(id:string)=>[...c.peers].find(([,v])=>v===id)?.[0];
 if(!m)return {rev:s.rev,balance:null,peers:[],offers:[]};
 return {rev:s.rev,balance:{seed:m.seed,shell:m.shell},peers:[...c.peers].filter(([,id])=>id!==c.actor&&s.members.some(v=>v.id===id)).map(([i])=>i),
  offers:active.flatMap(o=>{
   if(o.from!==c.actor&&o.to!==c.actor)return [];
   const outgoing=o.from===c.actor,peer=seat(outgoing?o.to:o.from);
   return peer===undefined?[]:[{id:o.id,peer,outgoing,give:o.give,want:o.want,until:o.until}];
  })};
}
export function applyExchange(s:ExchangeState,raw:unknown,c:Context):{state:ExchangeState;result:Result}{
 const d=visitRecord(raw);
 if(!d||typeof d.op!=='string'||!GARDEN_OP.test(d.op)||!integer(d.rev,MAX_OPS))return {state:s,result:'invalid'};
 if(s.ops.includes(d.op))return {state:s,result:'duplicate'};
 if(d.rev!==s.rev)return {state:s,result:'stale'};
 if(s.rev===MAX_OPS)return {state:s,result:'limit'};
 const members=s.members.map(m=>({...m})),offers=activeOffers(s,c),mine=members.find(m=>m.id===c.actor);
 const free=(m:Member,item:ExchangeKind)=>m[item]-Number(offers.some(o=>o.from===m.id&&o.give===item));
 if(d.action==='join'){
  if(mine)return {state:s,result:'invalid'};
  if(members.length===MAX_MEMBERS)return {state:s,result:'limit'};
  members.push({id:c.actor,seed:2,shell:1});
 }else if(!mine)return {state:s,result:'unavailable'};
 else if(d.action==='offer'){
  const peer=integer(d.to,1000)?c.peers.get(d.to):undefined;
  if(!peer||peer===c.actor||!members.some(m=>m.id===peer)||!exchangeKind(d.give)
   ||(d.want!==null&&(!exchangeKind(d.want)||d.want===d.give))||offers.some(o=>o.from===c.actor))
   return {state:s,result:'invalid'};
  if(free(mine,d.give)<1)return {state:s,result:'missing-stock'};
  offers.push({id:s.rev+1,epoch:c.epoch,from:c.actor,to:peer,give:d.give,want:d.want as ExchangeKind|null,until:c.now+TTL});
 }else{
  const i=offers.findIndex(o=>o.id===d.id),o=offers[i];
  if(!o||!integer(d.id,s.rev))return {state:s,result:'unavailable'};
  if(d.action==='answer'&&o.to===c.actor&&typeof d.accept==='boolean'){
   if(d.accept){
    const sender=members.find(m=>m.id===o.from);
    if(!sender||![...c.peers.values()].includes(o.from))return {state:s,result:'unavailable'};
    if(sender[o.give]<1||(o.want!==null&&free(mine,o.want)<1))return {state:s,result:'missing-stock'};
    sender[o.give]--;mine[o.give]++;
    if(o.want!==null){mine[o.want]--;sender[o.want]++;}
   }
   offers.splice(i,1);
  }else if(d.action==='cancel'&&o.from===c.actor)offers.splice(i,1);
  else return {state:s,result:'invalid'};
 }
 const next=readExchangeState({rev:s.rev+1,members,offers,ops:[...s.ops,d.op]});
 return next?{state:next,result:'accepted'}:{state:s,result:'invalid'};
}
