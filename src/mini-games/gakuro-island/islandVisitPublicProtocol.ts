export const ISLAND_VISIT_PUBLIC_VERSION=1;
export const ISLAND_VISIT_PUBLIC_PATH='/island-visit/v1';
export const ISLAND_VISIT_PUBLIC_STATUS_PATH=ISLAND_VISIT_PUBLIC_PATH+'/availability';

export function islandVisitPublicEndpoints(raw:unknown,clientProtocol:string){
 if(typeof raw!=='string'||clientProtocol!=='https:')return null;
 try{
  const base=new URL(raw);
  if(base.protocol!=='https:'||base.origin!==raw||base.username||base.password)return null;
  return {socket:'wss://'+base.host+ISLAND_VISIT_PUBLIC_PATH,status:base.origin+ISLAND_VISIT_PUBLIC_STATUS_PATH};
 }catch{return null;}
}

export function isIslandVisitPublicAvailable(value:unknown){
 return typeof value==='object'&&value!==null&&'version' in value&&'mode' in value&&
  value.version===ISLAND_VISIT_PUBLIC_VERSION&&value.mode==='terrain-read-only';
}
