import {readIslandSave,writeIslandSave,newIslandCottageSaveGeneration,validIslandCottageSaveGeneration,ISLAND_SAVE_KEY,ISLAND_BACKUP_KEY,type IslandState} from './engine';

export type CottageUpgrade=Readonly<{code:'ready';next:IslandState}>|Readonly<{code:'stale'|'unavailable'}>;
const canonical=(value:any):any=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?
 Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
/** Call inside the explicit upgrade's browser lock. No backup writes and no recovery. */
export function upgradeIslandCottageSave(storage:Pick<Storage,'getItem'|'setItem'>,current:()=>IslandState|null,
 generation=newIslandCottageSaveGeneration):CottageUpgrade{
 try{
  const active=current();
  if(active?.mode!=='real'||active.cottageSaveGeneration!==undefined)return {code:'stale'};
  const raw=storage.getItem(ISLAND_SAVE_KEY),backup=storage.getItem(ISLAND_BACKUP_KEY);
  if(raw===null)return {code:'stale'};
  const saved=readIslandSave(raw),prior=backup===null?null:readIslandSave(backup);
  if(saved?.mode!=='real'||saved.cottageSaveGeneration!==undefined||writeIslandSave(saved)!==writeIslandSave(active)||
     (backup!==null&&(!prior||prior.mode!=='real'||prior.seed!==saved.seed||prior.createdAt!==saved.createdAt||prior.cottageSaveGeneration!==undefined)))return {code:'stale'};
  const envelope=JSON.parse(raw);
  // Require the current, canonical save format; do not rewrite unknown fields, older versions or corrupt metadata.
  if(JSON.stringify(canonical(envelope))!==JSON.stringify(canonical(JSON.parse(writeIslandSave(saved))))||Object.hasOwn(envelope.state,'cottageSaveGeneration'))return {code:'stale'};
  const id=generation();
  if(!validIslandCottageSaveGeneration(id))return {code:'unavailable'};
  const candidate=JSON.stringify({...envelope,state:{...envelope.state,cottageSaveGeneration:id}});
  const next=readIslandSave(candidate);
  if(!next||next.cottageSaveGeneration!==id||current()!==active||
     storage.getItem(ISLAND_SAVE_KEY)!==raw||storage.getItem(ISLAND_BACKUP_KEY)!==backup)return {code:'stale'};
  storage.setItem(ISLAND_SAVE_KEY,candidate);
  return storage.getItem(ISLAND_SAVE_KEY)===candidate?{code:'ready',next}:{code:'stale'};
 }catch{return {code:'unavailable'};}
}
