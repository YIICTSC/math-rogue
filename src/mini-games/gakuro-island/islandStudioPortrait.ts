import {islandIndoorPortraitUrl} from './islandIndoorAvatar';
import type {IslandAvatar} from './islandHeroes';
import {isStudioPortraitData,STUDIO_PORTRAIT_LIMIT as LIMIT} from './islandStudioPortraitData';
const PNG_HEADER=[137,80,78,71,13,10,26,10];
/** Existing hero art only. Inline bytes let the lightweight scene be photographed without another request. */
export async function loadStudioPortrait(id:IslandAvatar,signal:AbortSignal):Promise<string|null>{
 const src=islandIndoorPortraitUrl(id);if(!src)return null;
 try{
  const r=await fetch(src,{signal,mode:'cors',credentials:'omit'});
  if(!r.ok||Number(r.headers.get('content-length'))>LIMIT||!r.body)return null;
  const reader=r.body.getReader(),chunks:Uint8Array[]=[];let total=0;
  try{
   for(;;){
    const next=await reader.read();if(next.done)break;
    total+=next.value.byteLength;
    if(total>LIMIT){await reader.cancel();return null;}
    chunks.push(next.value);
   }
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let cursor=0;
  for(const chunk of chunks){bytes.set(chunk,cursor);cursor+=chunk.byteLength;}
  if(signal.aborted||!PNG_HEADER.every((byte,i)=>bytes[i]===byte))return null;
  const data=await new Promise<string|null>(resolve=>{
   const file=new FileReader();file.onload=()=>resolve(typeof file.result==='string'?file.result:null);file.onerror=()=>resolve(null);file.readAsDataURL(new Blob([bytes],{type:'image/png'}));
  });
  return !signal.aborted&&isStudioPortraitData(data)?data:null;
 }catch{return null;}
}
