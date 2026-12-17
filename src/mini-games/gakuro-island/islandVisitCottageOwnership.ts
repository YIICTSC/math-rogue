// Isolated host-authoritative ownership primitive. Not a public transport.
// The room must gate issuance on a host-approved connection and supply its
// existing liveness check. Never send an island save key or a private key.
const DB='learning-rogue-island-ownership-v1', STORE='ownership';
const ttl=20_000;
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const bytes=(s:string)=>Uint8Array.from(s.match(/../g)??[],v=>Number.parseInt(v,16));
const validHex=(s:unknown,n:number):s is string=>typeof s==='string'&&s.length===n&&/^[0-9a-f]+$/.test(s);
const random=(c:Crypto)=>hex(c.getRandomValues(new Uint8Array(16)));
const curve={name:'ECDSA',namedCurve:'P-256'} as const;
const algorithm={name:'ECDSA',hash:'SHA-256'} as const;
export type CottageChallenge=Readonly<{island:string;room:string;nonce:string;expires:number}>;
export type CottageProof=Readonly<{key:string;signature:string}>;
const signed=(q:CottageChallenge)=>new TextEncoder().encode(JSON.stringify(['IslandCottageOwnership/v1',q.island,q.room,q.nonce,q.expires]));
const validChallenge=(q:CottageChallenge)=>q&&validHex(q.island,32)&&validHex(q.room,32)&&validHex(q.nonce,32)&&Number.isSafeInteger(q.expires);
type KeyPair=Readonly<{privateKey:CryptoKey;publicHex:string}>;
type Style='cedar'|'mint'|'navy';
export type OwnedCottage=Readonly<{x:number;z:number;style:Style;owner:string}>;
export type CottageLedger=Readonly<{revision:number;plots:readonly OwnedCottage[]}>;
const empty:CottageLedger=Object.freeze({revision:0,plots:Object.freeze([])});
const isStyle=(v:unknown):v is Style=>v==='cedar'||v==='mint'||v==='navy';
const tile=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<64;
function ledger(value:unknown):CottageLedger{
 if(value===undefined)return empty;
 if(!value||typeof value!=='object')throw Error('Invalid cottage ledger');
 const l=value as CottageLedger;
 if(!Number.isSafeInteger(l.revision)||l.revision<1||!Array.isArray(l.plots)||l.plots.length>3)throw Error('Invalid cottage ledger');
 const plots:OwnedCottage[]=[];
 for(const p of l.plots){
  if(!p||!tile(p.x)||!tile(p.z)||!isStyle(p.style)||!validHex(p.owner,64)||plots.some(a=>a.owner===p.owner||(a.x===p.x&&a.z===p.z)))throw Error('Invalid cottage plot');
  plots.push(Object.freeze({x:p.x,z:p.z,style:p.style,owner:p.owner}));
 }
 return Object.freeze({revision:l.revision,plots:Object.freeze(plots)});
}
function database(factory:IDBFactory){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const request=factory.open(DB,1);
  let blocked=false;
  request.onupgradeneeded=()=>request.result.createObjectStore(STORE);
  request.onblocked=()=>{blocked=true;reject(new Error('Cottage storage blocked'))};
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{if(blocked)request.result.close();else resolve(request.result)};
 });
}
async function transaction<T>(factory:IDBFactory,key:string,mode:IDBTransactionMode,
 decide:(raw:unknown,write:(value:unknown)=>void)=>T){
 const db=await database(factory);
 try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE),get=store.get(key);
  let result:T;let error:unknown;
  get.onsuccess=()=>{try{result=decide(get.result,value=>{store.put(value,key)})}catch(e){error=e;tx.abort()}};
  tx.oncomplete=()=>resolve(result!);
  tx.onabort=()=>reject(error??tx.error??new Error('Cottage storage aborted'));
 });}finally{db.close()}
}
function identity(raw:unknown):KeyPair|undefined{
 if(raw===undefined)return;
 const p=raw as KeyPair;
 if(!p||!validHex(p.publicHex,130)||!p.privateKey||p.privateKey.type!=='private'||p.privateKey.extractable||
  p.privateKey.algorithm.name!=='ECDSA'||!p.privateKey.usages.includes('sign'))throw Error('Invalid cottage credential');
 return p;
}
/** The persistent, per-island credential remains local to the guest browser. */
export async function proveCottageOwnership(factory:IDBFactory,q:CottageChallenge,c:Crypto=globalThis.crypto,now=Date.now):Promise<CottageProof>{
 if(!validChallenge(q)||q.expires<=now()||q.expires>now()+ttl+5_000)throw Error('Invalid cottage challenge');
 const tag='guest:'+q.island;
 let pair=await transaction(factory,tag,'readonly',identity);
 if(!pair){
  const generated=await c.subtle.generateKey(curve,false,['sign','verify']) as CryptoKeyPair;
  const candidate={privateKey:generated.privateKey,publicHex:hex(new Uint8Array(await c.subtle.exportKey('raw',generated.publicKey)))};
  pair=await transaction(factory,tag,'readwrite',(raw,write)=>{
   const current=identity(raw);
   if(current)return current;
   write(candidate);return candidate;
  });
 }
 const signature=hex(new Uint8Array(await c.subtle.sign(algorithm,pair.privateKey,signed(q))));
 return {key:pair.publicHex,signature};
}
/** Host init. This public random id is distinct from the private generation. */
export async function publicCottageIsland(factory:IDBFactory,generation:string,c:Crypto=globalThis.crypto){
 if(!validHex(generation,32))throw Error('New or explicitly migrated island required');
 return transaction(factory,'public:'+generation,'readwrite',(raw,write)=>{
  if(validHex(raw,32))return raw;
  if(raw!==undefined)throw Error('Invalid public island id');
  const id=random(c);write(id);return id;
 });
}
type Command={kind:'place';x:number;z:number;style:Style}|{kind:'remove'};
type Result={code:'saved'|'same'|'stale'|'not-approved'|'invalid-site'|'storage-error';state?:CottageLedger};
export function createCottageOwnership({factory,generation,island,room,approved,c=globalThis.crypto,now=Date.now}:{
 factory:IDBFactory;generation:string;island:string;room:string;approved:(link:object)=>boolean;c?:Crypto;now?:()=>number;
}){
 if(!validHex(generation,32)||!validHex(island,32)||!validHex(room,32))throw Error('Invalid cottage authority');
 const key='host:'+generation, pending=new WeakMap<object,CottageChallenge>(), membership=new WeakMap<object,string>();
 const current=(link:object)=>approved(link)?membership.get(link):undefined;
 const read=()=>transaction(factory,key,'readonly',ledger);
 return {
  issue(link:object){
   if(!approved(link)||membership.has(link))return null;
   const q=Object.freeze({island,room,nonce:random(c),expires:now()+ttl});
   pending.set(link,q);return q;
  },
  async admit(link:object,proof:CottageProof){
   const q=pending.get(link);pending.delete(link);
   if(!q||!approved(link)||q.expires<=now()||!proof||!validHex(proof.key,130)||!validHex(proof.signature,128))return false;
   try{
    const publicKey=bytes(proof.key);
    const verifier=await c.subtle.importKey('raw',publicKey,curve,false,['verify']);
    if(!await c.subtle.verify(algorithm,verifier,bytes(proof.signature),signed(q)))return false;
    const id=hex(new Uint8Array(await c.subtle.digest('SHA-256',publicKey)));
    if(!approved(link)||q.expires<=now()||pending.has(link)||membership.has(link))return false;
    membership.set(link,id);return true;
   }catch{return false}
  },
  revoke(link:object){pending.delete(link);membership.delete(link)},
  async own(link:object){
   const id=current(link);
   if(!id)return null;
   const state=await read();
   if(current(link)!==id)return null;
   const p=state.plots.find(x=>x.owner===id);
   return p?{x:p.x,z:p.z,style:p.style}:null;
  },
  read,
  project(link:object,state:CottageLedger){
   const id=current(link),p=id?state.plots.find(x=>x.owner===id):undefined;
   return p?{x:p.x,z:p.z,style:p.style}:null;
  },
  async commit(link:object,expected:number,change:Command,validSite:(x:number,z:number,others:readonly Pick<OwnedCottage,'x'|'z'>[])=>boolean):Promise<Result>{
   const id=current(link);
   if(!id)return {code:'not-approved'};
   try{return await transaction(factory,key,'readwrite',(raw,write)=>{
    if(current(link)!==id)return {code:'not-approved'};
    const state=ledger(raw);
    if(expected!==state.revision||state.revision===Number.MAX_SAFE_INTEGER)return {code:'stale',state};
    const own=state.plots.find(p=>p.owner===id);
    const others=state.plots.filter(p=>p.owner!==id);
    if(change.kind==='remove'&&!own)return {code:'same',state};
    if(change.kind==='place'){
     const {x,z,style}=change;
     if(!tile(x)||!tile(z)||!isStyle(style)||!validSite(x,z,others.map(({x,z})=>({x,z})))||others.length===3||others.some(p=>p.x===x&&p.z===z))return {code:'invalid-site',state};
     if(own?.x===x&&own.z===z&&own.style===style)return {code:'same',state};
     others.push({x,z,style,owner:id});
    }else if(change.kind!=='remove')return {code:'invalid-site',state};
    const next=ledger({revision:state.revision+1,plots:others});write(next);
    return {code:'saved',state:next};
   });}catch{return {code:'storage-error'}}
  },
 };
}
