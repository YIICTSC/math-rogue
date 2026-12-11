import {useSyncExternalStore} from 'react';
import {assetUrl} from '../utils/assetPaths';
import {RPG_BLOCK_ATLAS} from './voxelBlockAtlasIndex';

const url=assetUrl('images/rpg/workshop/block-atlas-v1.webp');
const indices=new Map<string,number>(RPG_BLOCK_ATLAS.ids.map((id,i)=>[id,i]));
const watchers=new Set<()=>void>();
let state:'idle'|'loading'|'ready'|'failed'='idle';

function subscribe(notify:()=>void){
 watchers.add(notify);
 if(state==='idle'){
  state='loading';
  const img=new Image();
  const finish=(next:'ready'|'failed')=>{
   img.onload=img.onerror=null;state=next;
   for(const fn of watchers)fn();
  };
  img.onload=()=>finish(img.naturalWidth===RPG_BLOCK_ATLAS.columns*RPG_BLOCK_ATLAS.cell&&
   img.naturalHeight===RPG_BLOCK_ATLAS.rows*RPG_BLOCK_ATLAS.cell?'ready':'failed');
  img.onerror=()=>finish('failed');
  img.src=url;
 }
 return ()=>{watchers.delete(notify);};
}
const snapshot=()=>state==='ready';
const serverSnapshot=()=>false;
export const hasVoxelBlockThumbnail=(block:string)=>indices.has(block);

export function VoxelBlockThumbnail({block,fallback}:{block:string;fallback:React.ReactNode}){
 const ready=useSyncExternalStore(subscribe,snapshot,serverSnapshot);
 const i=indices.get(block);
 if(!ready||i===undefined)return fallback;
 const {columns,rows}=RPG_BLOCK_ATLAS,x=i%columns,y=Math.floor(i/columns);
 return <span aria-hidden="true" className="voxel-3d-thumbnail" data-block-thumbnail={block}>
  <img src={url} alt="" draggable={false} style={{width:`${100*columns}%`,height:`${100*rows}%`,
   left:`${-100*x}%`,top:`${-100*y}%`}}/>
 </span>;
}
