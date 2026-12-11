import assert from 'node:assert/strict';
import {lstat,open,readFile,realpath,rename,unlink} from 'node:fs/promises';
import {basename,dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';

// No import from an Island route, game, save, or production service.
// This ledger only recognizes three individually owned lab objects.
export const ISLAND_LAB_ITEMS=Object.freeze(['paper-shell','foam-leaf','chalk-star']);
export const ISLAND_GIFT_LAB_TTL_MS=1800;
const ACTORS=['a','b'],STAGES=['offered','accepted','declined','canceled','expired'];
const ACTIONS=['offer','accept','reject','cancel'];
const requestId=x=>typeof x==='string'&&/^r-[0-9]{1,10}$/.test(x);
const offerId=x=>typeof x==='string'&&/^g-[ab]-[0-9]{1,10}$/.test(x);
const actorId=x=>ACTORS.includes(x);
const item=x=>ISLAND_LAB_ITEMS.includes(x);
const time=x=>Number.isSafeInteger(x)&&x>=0;
const other=x=>x==='a'?'b':'a';
const sameKeys=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&
 Object.keys(obj).sort().join(',')===[...keys].sort().join(',');
const initial=()=>({v:1,at:0,owners:{'paper-shell':'a','foam-leaf':'a','chalk-star':'b'},offers:{},receipts:{}});

const command=x=>{
 if(!ACTIONS.includes(x?.type)||!requestId(x.request))return null;
 if(x.type==='offer')return sameKeys(x,['type','request','item'])&&item(x.item)?{type:x.type,request:x.request,item:x.item}:null;
 return sameKeys(x,['type','request','offer'])&&offerId(x.offer)?{type:x.type,request:x.request,offer:x.offer}:null;
};
function checkState(s){
 assert(sameKeys(s,['v','at','owners','offers','receipts'])&&s.v===1&&time(s.at));
 assert(sameKeys(s.owners,ISLAND_LAB_ITEMS)&&Object.values(s.owners).every(actorId));
 assert(s.offers&&typeof s.offers==='object'&&!Array.isArray(s.offers));
 assert(s.receipts&&typeof s.receipts==='object'&&!Array.isArray(s.receipts));
 const reserved=new Set();
 for(const [id,o] of Object.entries(s.offers)){
  assert(offerId(id)&&sameKeys(o,['from','to','item','until','status'])&&actorId(o.from)&&o.to===other(o.from)&&item(o.item)&&time(o.until)&&STAGES.includes(o.status));
  if(o.status==='offered'){assert(!reserved.has(o.item)&&s.owners[o.item]===o.from);reserved.add(o.item);}
 }
 for(const [key,receipt] of Object.entries(s.receipts)){
  assert(sameKeys(receipt,['command','result']));
  const c=command(receipt.command);
  assert(c&&/^[ab]:r-[0-9]{1,10}$/.test(key)&&key.slice(2)===c.request);
  const r=receipt.result,actor=key[0];
  assert(sameKeys(r,['status','offer'])&&offerId(r.offer)&&Object.hasOwn(s.offers,r.offer));
  const o=s.offers[r.offer];
  if(c.type==='offer'){
   assert(r.status==='offered'&&o.from===actor&&o.item===c.item&&r.offer==='g-'+actor+'-'+c.request.slice(2));
  }else{
   assert(c.offer===r.offer&&r.status===({accept:'accepted',reject:'declined',cancel:'canceled'})[c.type]);
   assert(r.status===o.status&&(c.type==='cancel'?o.from:o.to)===actor);
  }
 }
}
async function isolatedRoot(dir){
 const root=await realpath(dir), info=await lstat(root);
 assert.equal(dirname(root),await realpath(tmpdir()),'Ledger must be an operating-system temporary directory');
 assert(/^island-gift-lab-[a-z0-9]{6}$/i.test(basename(root))&&info.isDirectory()&&(info.mode&0o077)===0,'Use a private mkdtemp gift-lab directory');
 return root;
}
export async function createIslandGiftLab(options){
 if(options?.enabled!==true)throw Error('Island gift lab is off unless explicitly enabled');
 const offerTtlMs=options.offerTtlMs??ISLAND_GIFT_LAB_TTL_MS;
 assert(Number.isInteger(offerTtlMs)&&offerTtlMs>=ISLAND_GIFT_LAB_TTL_MS&&offerTtlMs<=180_000,'Limit the test-only acceptance window');
 const root=await isolatedRoot(resolve(options.directory));
 const ledger=join(root,'ledger.json'),lock=join(root,'writer.lock');
 // Exactly one writer. A hard process crash may strand the fixture lock;
 // fail closed rather than automatically steal it or reset ownership.
 const lockFD=await open(lock,'wx',0o600);
 let current,poisoned=false,closed=false,draining=false,tail=Promise.resolve();
 const lockRelease=async()=>{await lockFD.close();await unlink(lock);};
 async function publish(next,{initializing=false}={}){
  checkState(next);
  const pending=join(root,'.pending-'+randomBytes(8).toString('hex'));
  const file=await open(pending,'wx',0o600);
  let published=false;
  try{
   try{await file.writeFile(JSON.stringify(next)+'\n','utf8');await file.sync();}finally{await file.close();}
   if(!initializing)await options.beforePublish?.();
   await rename(pending,ledger);published=true;
   const directory=await open(root,'r');
   try{await directory.sync();}finally{await directory.close();}
   current=next;
  }catch(e){
   if(published)poisoned=true;
   else await unlink(pending).catch(()=>{});
   throw e;
  }
 }
 try{
  let info;
  try{info=await lstat(ledger);}catch(e){if(e.code!=='ENOENT')throw e;}
  if(info){assert(info.isFile()&&(info.mode&0o077)===0,'Expected a private ledger file');current=JSON.parse(await readFile(ledger,'utf8'));checkState(current);}
  else await publish(initial(),{initializing:true});
 }catch(e){await lockRelease();throw e;}
 const queued=fn=>{
  if(draining||closed)return Promise.reject(Error('Gift lab is stopping'));
  const next=tail.then(()=>{if(poisoned)throw Error('Gift lab is unavailable after uncertain publication');return fn();});
  tail=next.catch(()=>{});return next;
 };
 const age=()=>{
  const next=structuredClone(current),now=(options.now??Date.now)();
  assert(time(now));
  next.at=Math.max(now,next.at);
  let changed=false;
  for(const o of Object.values(next.offers)){
   if(o.status==='offered'&&next.at>=o.until){o.status='expired';changed=true;}
  }
  return {next,changed};
 };
 function apply(actor,raw){
  return queued(async()=>{
   if(!actorId(actor))return {status:'not-authorized'};
   const c=command(raw);if(!c)return {status:'invalid-command'};
   const key=actor+':'+c.request;
   if(Object.hasOwn(current.receipts,key)){
    const r=current.receipts[key];
    return JSON.stringify(c)===JSON.stringify(r.command)?structuredClone(r.result):{status:'request-conflict'};
   }
   const {next,changed}=age();
   const fail=async status=>{if(changed)await publish(next);return {status};};
   let id,stage;
   if(c.type==='offer'){
    if(next.owners[c.item]!==actor)return fail('not-owner');
    if(Object.values(next.offers).some(o=>o.item===c.item&&o.status==='offered'))return fail('already-offered');
    id='g-'+actor+'-'+c.request.slice(2);stage='offered';
    next.offers[id]={from:actor,to:other(actor),item:c.item,until:next.at+offerTtlMs,status:stage};
   }else{
    id=c.offer;
    const o=Object.hasOwn(next.offers,id)?next.offers[id]:undefined;
    if(!o||(c.type==='cancel'?o.from:o.to)!==actor)return fail('not-authorized');
    if(o.status!=='offered')return fail(o.status==='expired'?'expired':'already-final');
    stage=({accept:'accepted',reject:'declined',cancel:'canceled'})[c.type];
    o.status=stage;
    if(stage==='accepted'){assert.equal(next.owners[o.item],o.from);next.owners[o.item]=o.to;}
   }
   const result={status:stage,offer:id};
   next.receipts[key]={command:c,result};
   // Receipt and single-item ownership are one publication; never debit one file
   // and grant into another. The queue also serializes accept/reject/cancel races.
   await publish(next);
   return structuredClone(result);
  });
 }
 function view(actor){
  return queued(async()=>{
   if(!actorId(actor))return {status:'not-authorized'};
   const {next,changed}=age();
   if(changed)await publish(next);
   return {items:ISLAND_LAB_ITEMS.filter(id=>next.owners[id]===actor),
    offers:Object.entries(next.offers).filter(([,o])=>o.to===actor||o.from===actor).map(([offer,o])=>({
     offer,item:o.item,direction:o.from===actor?'sent':'received',status:o.status,until:o.until
    }))};
  });
 }
 return {apply,view,async close(){if(draining||closed)return;draining=true;try{await tail;await lockRelease();}finally{closed=true;}}};
}
