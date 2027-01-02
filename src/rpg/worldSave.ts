import {preserveKhufuSavedY} from './earthWorld/atlasHeritage';
import {validEarthTerrain} from './earthWorld/localTerrain';
import {readEarthProject,earthChunkAt,earthChunkKey,inEarthWorld,EARTH_MIN_Y,EARTH_MAX_Y} from './earthWorld/atlas';
import {VOXEL_CATALOG} from './voxelCatalog';
import { restoreFluids } from './placedFluids';
import { restoreCodeLab, restoreControllerPrograms, saveControllerPrograms, type SavedController } from './codeLab/authority';
import { restoreWildlife } from './lifestyle/wildlife';
import { restoreMachinery } from './machinery';
import { restoreEquipment } from './explorationEquipment';
import { restoreSandboxSettings } from './sandboxAccess';
import { restoreTransport } from './transport';
import {restoreRoadVehicle} from './earthWorld/roadVehicle';
import { restoreCaverns } from './subsurface';
import { restorePackAnimals } from './packAnimals';
import { restoreRealms } from './realms';
import {migrateUnifiedWorld} from './unifiedWorldMigration';
import {ORIGINAL_WIDTH,ORIGINAL_HEIGHT,EXPANDED_WIDTH,EXPANDED_HEIGHT} from './worldDimensions';
import {migrateCampaign} from './campaign';
import type {Player} from '../types';
import type {World} from './engine';
import {WIDTH,HEIGHT} from './engine';
export interface RpgWorldSave {version:1;savedAt:number;selfId:string;world:World;player:Player;codeLabControllers?:SavedController[];earthOnline?:true;earthOffline?:boolean}
export function canSaveWorld(world:World,selfId:string,player:Player){const p=world.players[selfId];return !!p&&!!p.profile&&p.profile.hp===player.currentHp&&p.profile.maxHp===player.maxHp&&p.profile.gold===player.gold&&JSON.stringify(p.profile.deck||[])===JSON.stringify(player.deck)&&world.started&&!world.ended&&!world.town?.encounters?.[selfId]&&!world.town?.cooking[selfId]&&!(world.town?.dreams[selfId]&&!world.town.dreams[selfId].finished)&&!p.spectator&&!p.nativeScene&&!p.life?.work&&!p.duelId&&!p.dungeonId&&!p.arcadePending&&!world.activities.trades.some(t=>t.from===selfId||t.to===selfId)&&!Object.values(world.life.games).some(g=>g.phase==='playing')&&(p.mutationRevision||0)===(player.rpgMutationRevision||0);}
export function validateWorldSave(value:unknown):value is RpgWorldSave {const s=value as RpgWorldSave;return !!s&&s.version===1&&Number.isFinite(s.savedAt)&&typeof s.selfId==='string'&&!!s.world&&Array.isArray(s.world.tiles)&&(s.world.tiles.length===WIDTH*HEIGHT||s.world.tiles.length===ORIGINAL_WIDTH*ORIGINAL_HEIGHT||s.world.tiles.length===EXPANDED_WIDTH*EXPANDED_HEIGHT)&&(!s.world.earthTerrain||s.world.creative===true&&validEarthTerrain(s.world.earthTerrain))&&(!s.world.earthProject||!s.world.earthTerrain&&!!readEarthProject(s.world.earthProject)&&s.world.gameMode==='COOP')&&Array.isArray(s.world.sites)&&!!s.world.players?.[s.selfId]&&Array.isArray(s.world.life?.houses)&&!!s.world.life.games&&!!s.world.activities&&Array.isArray(s.world.activities.trades)&&Array.isArray(s.world.activities.dungeons)&&Array.isArray(s.world.duels)&&!!s.world.rankingAwards&&Number.isFinite(s.world.deadlineAt)&&Number.isFinite(s.world.timeLimitMinutes)&&!!s.player&&Array.isArray(s.player.deck)&&Array.isArray(s.player.relics)&&Number.isFinite(s.player.currentHp)&&s.player.maxHp>0;}
export function makeWorldSave(world:World,selfId:string,player:Player,now=Date.now()):RpgWorldSave {if(!canSaveWorld(world,selfId,player))throw new Error('戦闘・採取・ミニゲームが終わってから保存してください。');const controllers=saveControllerPrograms(world,selfId);const save=structuredClone({version:1 as const,savedAt:now,selfId,world,player,...(controllers.length?{codeLabControllers:controllers}:{})});preserveKhufuSavedY(world,save.world,selfId);return save;}
export function restoreWorldSave(save:RpgWorldSave,now=Date.now()){if(!validateWorldSave(save))throw new Error('保存データを読み込めませんでした。');const w=structuredClone(save.world),elapsed=Math.max(0,now-save.savedAt);
 // Freeze absolute runtime timers while the app is closed. Historical records retain their original dates.
 const timers=new Set(['deadlineAt','regrowAt','lastTick','now','lastMove','lastAction','lastTalk','lastPlayerTalk','expires','nextEventAt','nextTalk','endsAt','nextAt','target','started','nativeAt','waterAt','transportAt']);
 const shift=(v:unknown)=>{if(!v||typeof v!=='object')return;for(const [k,n] of Object.entries(v)){if(typeof n==='number'&&n>1e12&&timers.has(k))(v as Record<string,unknown>)[k]=n+elapsed;else if(n&&typeof n==='object')shift(n);}};shift(w);if(w.town)w.town.encounters={};w.life.now=now;w.life.lastTick=now;w.revision++;const migrated=migrateCampaign(migrateUnifiedWorld(w));delete migrated.dimensionId;if(migrated.gameMode==='COOP')migrated.buildingPhysics=1;restoreSandboxSettings(migrated);restoreCaverns(migrated);restoreMachinery(migrated);restoreFluids(migrated);restoreTransport(migrated,now);restorePackAnimals(migrated);restoreRealms(migrated,now);restoreCodeLab(migrated);restoreControllerPrograms(migrated,save.selfId,save.codeLabControllers);Object.values(migrated.players).forEach(p=>{delete p.voxelGesture;restoreWildlife(p);restoreEquipment(migrated,p);});const raw=migrated.roadVehicle;delete migrated.roadVehicle;if(raw&&!save.earthOnline){const car=restoreRoadVehicle(migrated,migrated.players[save.selfId],raw,now);if(car)migrated.roadVehicle=car;}return migrated;}
const DB='learning-rogue-rpg-world',STORE='saves',EARTH_EDITS='earth-chunk-edits',EARTH_SOURCES='earth-project-sources';
export type SaveSlot='latest'|'creative'|'earth'|`earth:${string}`|`earth-atlas:${string}`;
export const MAX_EARTH_REGIONS=16;
export function earthSaveSlot(t:{regionId?:string}):SaveSlot{return t.regionId?`earth:${t.regionId}`:'earth';}
const slotOf=(w:World):SaveSlot=>w.earthProject?`earth-atlas:${w.earthProject.id}`:w.earthTerrain?earthSaveSlot(w.earthTerrain):w.creative?'creative':'latest';
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,2);r.onupgradeneeded=()=>{
 if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);
 if(!r.result.objectStoreNames.contains(EARTH_EDITS))r.result.createObjectStore(EARTH_EDITS);
 if(!r.result.objectStoreNames.contains(EARTH_SOURCES))r.result.createObjectStore(EARTH_SOURCES);
};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('保存機能を開けませんでした。'));});}

const partitioned = ['edits','placedBy','rotations','containers'] as const;
type EarthDelta=Partial<Pick<NonNullable<World['voxels']>,typeof partitioned[number]>>;
type AtlasHeader=RpgWorldSave & {earthEditCount?:number};
const earthKeys=(id:string)=>IDBKeyRange.bound(id+':',id+':\uffff');

// Deleting a slot also prevents an already-open copy from restoring itself
// via autosave. Keep only an identity marker, not any of the deleted data.
const removedKey=(slot:SaveSlot,save:RpgWorldSave):IDBValidKey=>[
 'deleted-local-world',slot,save.world.earthProject?.id??save.world.localSaveId??`legacy:${save.world.seed}:${save.selfId}`
];

export async function deleteLocalWorldSave(slot:SaveSlot,expectedSavedAt:number):Promise<void>{
 if(!Number.isFinite(expectedSavedAt)||!(slot==='creative'||slot==='earth'||/^earth(?:-atlas)?:.+$/.test(slot)))throw Error('Invalid local-world slot');
 const db=await database();
 let deletedProject:string|undefined;
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction([STORE,EARTH_EDITS,EARTH_SOURCES],'readwrite');
   const store=tx.objectStore(STORE),before=store.get(slot);
   before.onsuccess=()=>{
    const saved=before.result;
    if(!validateWorldSave(saved)||saved.earthOnline||slotOf(saved.world)!==slot||saved.savedAt!==expectedSavedAt){tx.abort();return;}
    store.put(true,removedKey(slot,saved));
    store.delete(slot);
    if(saved.world.earthProject){
     const {id}=saved.world.earthProject;
     deletedProject=id;
     tx.objectStore(EARTH_EDITS).delete(earthKeys(id));
     tx.objectStore(EARTH_SOURCES).delete(id);
    }
   };
   tx.oncomplete=()=>resolve();
   tx.onabort=()=>reject(tx.error??Error('Local save changed or is no longer available'));
  });
 }finally{db.close();}
 // Only clear this project's local pins after the IndexedDB transaction commits.
 if(deletedProject)try{localStorage.removeItem('rpg-earth-places:'+deletedProject);}catch{/* Storage unavailable. */}
}

function splitEarthEdits(world:World) {
 const groups=new Map<string,EarthDelta>();
 const project=world.earthProject;
 if(!project||!world.voxels)return groups;
 for(const field of partitioned)for(const [key,value] of Object.entries(world.voxels[field]??{})){
  const [x,y,z]=key.split(',').map(Number);
  if(![x,y,z].every(Number.isSafeInteger)||key!==[x,y,z].join(',')||!inEarthWorld(project,x,z)||y<=EARTH_MIN_Y||y>EARTH_MAX_Y||
    field==='edits'&&value!==null&&(typeof value!=='string'||!Object.hasOwn(VOXEL_CATALOG,value)))throw new Error('Invalid Earth saved block');
  const {cx,cz}=earthChunkAt(x,z),chunk=project.id+':'+earthChunkKey(cx,cz);
  const group=groups.get(chunk)??{};
  const cells:Record<string,unknown>=group[field]??(group[field]={});
  cells[key]=value;
  groups.set(chunk,group);
 }
 return groups;
}

async function writeAtlasSave(save:RpgWorldSave,source?:string,createOnly=false) {
 const world=save.world,project=world.earthProject!;
 const groups=splitEarthEdits(world);
 const header:AtlasHeader=structuredClone(save);
 header.earthEditCount=Object.keys(world.voxels?.edits??{}).length;
 if(header.world.voxels)header.world.voxels={...header.world.voxels,edits:{},placedBy:{},rotations:{},containers:{}};
 const db=await database();
 try{
  return await new Promise<number>((resolve,reject)=>{
   const tx=db.transaction([STORE,EARTH_EDITS,EARTH_SOURCES],'readwrite');
   const index=tx.objectStore(STORE),chunks=tx.objectStore(EARTH_EDITS);
   const key=slotOf(world),before=index.get(key),removed=index.get(removedKey(key,save));
   let generation=0;
   let conflict=false;
   removed.onsuccess=()=>{
    const existing=before.result as AtlasHeader|undefined;
    const expected=world.earthSaveGeneration??0;
    if(removed.result||(createOnly&&existing)||(existing?.world.earthSaveGeneration??0)!==expected){conflict=true;tx.abort();return;}
    generation=expected+1;
    header.world.earthSaveGeneration=generation;
    index.put(header,key);
    if(source!==undefined)tx.objectStore(EARTH_SOURCES).put(source,project.id);
    const cursor=chunks.openCursor(earthKeys(project.id));
    cursor.onsuccess=()=>{
     const row=cursor.result;
     if(!row){for(const [cell,delta] of groups)chunks.put(delta,cell);return;}
     const cell=String(row.primaryKey),delta=groups.get(cell);
     if(!delta)row.delete();
     else{
      if(JSON.stringify(row.value)!==JSON.stringify(delta))row.update(delta);
      groups.delete(cell);
     }
     row.continue();
    };
   };
   tx.oncomplete=()=>resolve(generation);
   tx.onabort=()=>reject(conflict?new Error('Earth save changed in another session'):tx.error??new Error('Earth save aborted'));
  });
 }finally{db.close();}
}
export async function readWorldSave(slot:SaveSlot='latest'):Promise<RpgWorldSave|null>{
 const db=await database();
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction([STORE,EARTH_EDITS],'readonly');
   const request=tx.objectStore(STORE).get(slot);
   request.onsuccess=()=>{
    if(request.result===undefined)resolve(null);
    else if(validateWorldSave(request.result)&&slotOf(request.result.world)===slot){
     const saved=request.result as RpgWorldSave;
     if(!saved.world.earthProject){resolve(saved);return;}
     const chunks=tx.objectStore(EARTH_EDITS).getAll(earthKeys(saved.world.earthProject.id));
     chunks.onerror=()=>reject(chunks.error);
     chunks.onsuccess=()=>{
      const voxels=saved.world.voxels??={edits:{},revision:0,terrainVersion:2};
      for(const group of chunks.result as EarthDelta[])for(const field of partitioned)Object.assign(voxels[field]??={},group[field]);
      resolve(saved);
     };
    }
    else reject(new Error('保存データを読み込めませんでした。'));
   };
   request.onerror=()=>reject(request.error);
  });
 }finally{db.close();}
}

export async function writeWorldSave(save:RpgWorldSave){
 if(!validateWorldSave(save)||save.earthOnline)throw new Error('保存データを読み込めませんでした。');
 if(save.world.earthProject)return writeAtlasSave(save);
 const db=await database();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   const store=tx.objectStore(STORE), slot=slotOf(save.world);
   if(slot==='latest')store.put(save,slot);
   else{
    const removed=store.get(removedKey(slot,save));
    removed.onsuccess=()=>{if(removed.result)tx.abort();else store.put(save,slot);};
   }
   tx.oncomplete=()=>resolve();
   tx.onerror=()=>reject(tx.error);
   tx.onabort=()=>reject(tx.error??Error('Save is no longer available'));
  });
 }finally{db.close();}
}

/** Create, never replace, the dedicated Earth save. The check and add share one transaction. */
export async function createEarthWorldSave(save:RpgWorldSave){
 if(!validateWorldSave(save)||save.earthOnline||!save.world.earthTerrain)throw Error('Invalid Earth save');
 const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),keys=store.getAllKeys(),slot=slotOf(save.world),removed=store.get(removedKey(slot,save));removed.onsuccess=()=>{const count=keys.result.filter(isEarthKey).length;if(removed.result||count>=MAX_EARTH_REGIONS){tx.abort();return;}store.add(save,slot);};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Earth save aborted'));});}finally{db.close();}
}

export async function createAtlasProjectSave(save:RpgWorldSave, source?:string) {
 if(!validateWorldSave(save)||!save.world.earthProject||save.earthOnline)throw new Error('Invalid Atlas project');
 return writeAtlasSave(save,source,true);
}

export async function readAtlasProjectSource(id:string):Promise<string|undefined> {
 const db=await database();
 try{return await new Promise((resolve,reject)=>{
  const row=db.transaction(EARTH_SOURCES,'readonly').objectStore(EARTH_SOURCES).get(id);
  row.onsuccess=()=>resolve(typeof row.result==='string'?row.result:undefined);
  row.onerror=()=>reject(row.error);
 });}finally{db.close();}
}

export type EarthAtlasSummary={slot:`earth-atlas:${string}`;project:NonNullable<World['earthProject']>;savedAt:number;edits:number};
export async function listEarthAtlasProjects():Promise<EarthAtlasSummary[]> {
 const db=await database();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readonly');
  const cursor=tx.objectStore(STORE).openCursor(IDBKeyRange.bound('earth-atlas:','earth-atlas:\uffff'));
  const rows:EarthAtlasSummary[]=[];
  cursor.onsuccess=()=>{
   const row=cursor.result;
   if(!row)return;
   const save=row.value as AtlasHeader;
   const project=readEarthProject(save?.world?.earthProject);
   if(project&&row.key===`earth-atlas:${project.id}`&&Number.isFinite(save.savedAt))rows.push({slot:`earth-atlas:${project.id}`,project,savedAt:save.savedAt,edits:save.earthEditCount??0});
   row.continue();
  };
  tx.oncomplete=()=>resolve(rows.sort((a,b)=>b.savedAt-a.savedAt));
  tx.onabort=()=>reject(tx.error);
 });}finally{db.close();}
}

function isEarthKey(k:IDBValidKey){return typeof k==='string'&&(k==='earth'||k.startsWith('earth:'));}
export type EarthRegionSummary={slot:SaveSlot;lat:number;lon:number;savedAt:number;edits:number};
export async function listEarthWorlds():Promise<EarthRegionSummary[]>{
 const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE),keys=store.getAllKeys(),rows:EarthRegionSummary[]=[];keys.onsuccess=()=>{for(const key of keys.result.filter(isEarthKey).slice(0,MAX_EARTH_REGIONS)){const r=store.get(key);r.onsuccess=()=>{const s=r.result;if(validateWorldSave(s)&&s.world.earthTerrain&&slotOf(s.world)===key)rows.push({slot:key as SaveSlot,lat:s.world.earthTerrain.lat,lon:s.world.earthTerrain.lon,savedAt:s.savedAt,edits:Object.keys(s.world.voxels?.edits??{}).length});};}};tx.oncomplete=()=>resolve(rows.sort((a,b)=>b.savedAt-a.savedAt));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
