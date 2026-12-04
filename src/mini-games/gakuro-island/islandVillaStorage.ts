import {canUseVillaLayout,type VillaIdentity,type VillaPiece,type VillaPlan} from './islandVillaLayout';
type StorageAccess=Pick<Storage,'getItem'|'setItem'>;
const version=1;
const signature=({mode,seed,createdAt}:VillaIdentity)=>JSON.stringify([mode,seed,createdAt]);
export const islandVillaKey=(id:VillaIdentity)=>'gakuro-island:villa:komugi:v1:'+encodeURIComponent(signature(id));
export function parseIslandVilla(raw:string|null,id:VillaIdentity):VillaPlan|null{
 if(!raw||raw.length>1200)return null;
 try{
  const value=JSON.parse(raw);
  if(value?.version!==version||value.island!==signature(id)||!Array.isArray(value.pieces)||value.pieces.length>2||
     (value.phase!=='design'&&value.phase!=='finished')||(value.phase==='finished'&&value.pieces.length!==2))return null;
  const pieces:VillaPiece[]=value.pieces.map(({item,x,z,rotation}:VillaPiece)=>({item,x,z,rotation}));
  return canUseVillaLayout(pieces)?{phase:value.phase,pieces}:null;
 }catch{return null;}
}
export function loadIslandVilla(storage:StorageAccess,id:VillaIdentity){
 const raw=storage.getItem(islandVillaKey(id)),plan=parseIslandVilla(raw,id);
 return {raw,plan,damaged:raw!==null&&plan===null};
}
export function writeIslandVilla(storage:StorageAccess,id:VillaIdentity,plan:VillaPlan,expected:string|null){
 try{
  const key=islandVillaKey(id);
  if(storage.getItem(key)!==expected)return null;
  const raw=JSON.stringify({version,island:signature(id),phase:plan.phase,pieces:plan.pieces});
  if(!parseIslandVilla(raw,id))return null;
  storage.setItem(key,raw);
  return raw;
 }catch{return null;}
}
