// Independent disposable terrain cache. Never opens the RPG or Earth edit database.
export const TILE_BYTES=256*256*4;
export const CACHE_BUDGET=128*1024*1024;
export const CACHE_RECORDS=512;
const DB='learning-rogue-earth-terrain-v1',STORE='tiles';
function open(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'key'});req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Terrain cache blocked'));req.onsuccess=()=>resolve(req.result);});}
function valid(r){return r&&typeof r.key==='string'&&r.key.length<=120&&r.data instanceof Int32Array&&r.data.length===65536&&Number.isFinite(r.at);}
export function evictionPlan(records,incomingKey,budget=CACHE_BUDGET,maxRecords=CACHE_RECORDS){
 if(!Number.isSafeInteger(budget)||budget<0||budget>CACHE_BUDGET||!Number.isSafeInteger(maxRecords)||maxRecords<0||maxRecords>CACHE_RECORDS)throw Error('Invalid budget');
 const room=Math.min(Math.floor(budget/TILE_BYTES),maxRecords);
 const sorted=records.filter(r=>r.key!==incomingKey).sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key));
 return {accept:room>0,remove:sorted.slice(0,Math.max(0,sorted.length-Math.max(0,room-1))).map(r=>r.key)};
}
async function transaction(work){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),s=tx.objectStore(STORE);let result;const finish=v=>{result=v;};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error??Error('Cache transaction aborted'));tx.onerror=()=>reject(tx.error??Error('Cache error'));try{work(s,finish);}catch(e){tx.abort();reject(e);}});}finally{db.close();}}
export async function readTile(key){return transaction((s,done)=>{const r=s.get(key);r.onsuccess=()=>{const v=r.result;if(!valid(v)){if(v)s.delete(key);done(undefined);return;}s.put({...v,at:Date.now()});done(v.data);};});}
export async function writeTile(key,data,budget=CACHE_BUDGET){const row={key,data,at:Date.now()};if(!valid(row))throw Error('Invalid tile');if(budget<TILE_BYTES)return false;
 return transaction((s,done)=>{const records=[];const cur=s.openCursor();cur.onsuccess=()=>{const c=cur.result;if(c){if(valid(c.value))records.push({key:c.value.key,at:c.value.at});else c.delete();c.continue();return;}const plan=evictionPlan(records,key,budget);if(!plan.accept){done(false);return;}for(const k of plan.remove)s.delete(k);s.put(row);done(true);};});
}
export async function terrainCacheStats(){return transaction((s,done)=>{let count=0;const r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(!c){done({count,bytes:count*TILE_BYTES});return;}if(valid(c.value))count++;c.continue();};});}
export async function clearTerrainCache(){return transaction((s,done)=>{s.clear();done(true);});}
