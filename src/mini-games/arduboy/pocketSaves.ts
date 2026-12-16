// Keep Ardens's per-game .save files in this browser, outside its opaque sandbox.
const nativeName=/^absim_[a-f0-9]{1,16}\.save$/;
const max=17*1024*1024;
const hydrateLimit=40*1024*1024;
export type PocketSave={name:string,bytes:ArrayBuffer};
export function isPocketSave(value:unknown):value is PocketSave{
 if(!value||typeof value!=='object')return false;
 const {name,bytes}=value as Partial<PocketSave>;
 return typeof name==='string'&&nativeName.test(name)&&bytes instanceof ArrayBuffer&&bytes.byteLength>0&&bytes.byteLength<=max;
}
function open():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('learning-rogue-pocket-v1',1);
  request.onupgradeneeded=()=>{request.result.createObjectStore('saves',{keyPath:'name'});};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('save storage blocked'));
 });
}
export async function readPocketSaves(){
 const db=await open();
 try{return await new Promise<PocketSave[]>((resolve,reject)=>{
  const tx=db.transaction('saves','readonly'),request=tx.objectStore('saves').openCursor();
  const records:PocketSave[]=[];let total=0;
  request.onsuccess=()=>{const row=request.result;if(!row)return;
   if(isPocketSave(row.value)){
    total+=row.value.bytes.byteLength;
    if(total>hydrateLimit){reject(new Error('Pocket save storage exceeds current load limit'));tx.abort();return;}
    records.push(row.value);
   }
   row.continue();
  };
  tx.oncomplete=()=>resolve(records);tx.onabort=tx.onerror=()=>reject(tx.error);
 });}finally{db.close();}
}
export async function writePocketSave(save:PocketSave){
 if(!isPocketSave(save))throw new Error('invalid Pocket save');
 const db=await open();
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('saves','readwrite');
  tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error);
  tx.objectStore('saves').put(save);
 });}finally{db.close();}
}
