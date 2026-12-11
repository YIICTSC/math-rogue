import {parseStudio,type StudioJob,type StudioPlan} from './islandDesignStudio.ts';
import type {VillaIdentity} from './islandVillaLayout';
type DB=Pick<Storage,'getItem'|'setItem'>;
export type StudioPhoto={inside:boolean;plan:StudioPlan};
export function studioPhotoKey({mode,seed,createdAt}:VillaIdentity,job:StudioJob,inside:boolean){
 return 'gakuro-island:studio-photo:v1:'+encodeURIComponent(JSON.stringify([mode,seed,createdAt,job,inside?'interior':'exterior']));
}
export function readStudioPhoto(identity:VillaIdentity,job:StudioJob,inside:boolean,storage?:Pick<Storage,'getItem'>):StudioPhoto|null{
 try{
  const raw=(storage??localStorage).getItem(studioPhotoKey(identity,job,inside));
  if(!raw||raw.length>1000)return null;
  const value=JSON.parse(raw);
  if(value?.version!==1||value.job!==job||value.inside!==inside||!value.plan)return null;
  const plan=parseStudio(JSON.stringify({...value.plan,v:1,job}),job);
  return plan?{inside,plan}:null;
 }catch{return null;}
}
/** Store the appearance, never screenshot bytes, character data, or the world save. */
export function saveStudioPhoto(identity:VillaIdentity,job:StudioJob,inside:boolean,plan:StudioPlan,storage?:DB):boolean{
 try{
  const normalized=parseStudio(JSON.stringify({...plan,v:1,job}),job);
  if(!normalized||typeof inside!=='boolean')return false;
  const raw=JSON.stringify({version:1,job,inside,plan:normalized});
  if(raw.length>1000)return false;
  (storage??localStorage).setItem(studioPhotoKey(identity,job,inside),raw);return true;
 }catch{return false;}
}
