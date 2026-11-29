import {validEarthTerrain} from './earthWorld/localTerrain';
import { restoreFluids } from './placedFluids';
import { restoreCodeLab, restoreControllerPrograms, saveControllerPrograms, type SavedController } from './codeLab/authority';
import { restoreWildlife } from './lifestyle/wildlife';
import { restoreMachinery } from './machinery';
import { restoreEquipment } from './explorationEquipment';
import { restoreSandboxSettings } from './sandboxAccess';
import { restoreTransport } from './transport';
import { restoreCaverns } from './subsurface';
import { restorePackAnimals } from './packAnimals';
import { restoreRealms } from './realms';
import {migrateUnifiedWorld} from './unifiedWorldMigration';
import {ORIGINAL_WIDTH,ORIGINAL_HEIGHT,EXPANDED_WIDTH,EXPANDED_HEIGHT} from './worldDimensions';
import {migrateCampaign} from './campaign';
import type {Player} from '../types';
import type {World} from './engine';
import {WIDTH,HEIGHT} from './engine';
export interface RpgWorldSave {version:1;savedAt:number;selfId:string;world:World;player:Player;codeLabControllers?:SavedController[];earthOnline?:true}
export function canSaveWorld(world:World,selfId:string,player:Player){const p=world.players[selfId];return !!p&&!!p.profile&&p.profile.hp===player.currentHp&&p.profile.maxHp===player.maxHp&&p.profile.gold===player.gold&&JSON.stringify(p.profile.deck||[])===JSON.stringify(player.deck)&&world.started&&!world.ended&&!world.town?.encounters?.[selfId]&&!world.town?.cooking[selfId]&&!(world.town?.dreams[selfId]&&!world.town.dreams[selfId].finished)&&!p.spectator&&!p.nativeScene&&!p.life?.work&&!p.duelId&&!p.dungeonId&&!p.arcadePending&&!world.activities.trades.some(t=>t.from===selfId||t.to===selfId)&&!Object.values(world.life.games).some(g=>g.phase==='playing')&&(p.mutationRevision||0)===(player.rpgMutationRevision||0);}
export function validateWorldSave(value:unknown):value is RpgWorldSave {const s=value as RpgWorldSave;return !!s&&s.version===1&&Number.isFinite(s.savedAt)&&typeof s.selfId==='string'&&!!s.world&&Array.isArray(s.world.tiles)&&(s.world.tiles.length===WIDTH*HEIGHT||s.world.tiles.length===ORIGINAL_WIDTH*ORIGINAL_HEIGHT||s.world.tiles.length===EXPANDED_WIDTH*EXPANDED_HEIGHT)&&(!s.world.earthTerrain||s.world.creative===true&&validEarthTerrain(s.world.earthTerrain))&&Array.isArray(s.world.sites)&&!!s.world.players?.[s.selfId]&&Array.isArray(s.world.life?.houses)&&!!s.world.life.games&&!!s.world.activities&&Array.isArray(s.world.activities.trades)&&Array.isArray(s.world.activities.dungeons)&&Array.isArray(s.world.duels)&&!!s.world.rankingAwards&&Number.isFinite(s.world.deadlineAt)&&Number.isFinite(s.world.timeLimitMinutes)&&!!s.player&&Array.isArray(s.player.deck)&&Array.isArray(s.player.relics)&&Number.isFinite(s.player.currentHp)&&s.player.maxHp>0;}
export function makeWorldSave(world:World,selfId:string,player:Player,now=Date.now()):RpgWorldSave {if(!canSaveWorld(world,selfId,player))throw new Error('戦闘・採取・ミニゲームが終わってから保存してください。');const controllers=saveControllerPrograms(world,selfId);return structuredClone({version:1 as const,savedAt:now,selfId,world,player,...(controllers.length?{codeLabControllers:controllers}:{})});}
export function restoreWorldSave(save:RpgWorldSave,now=Date.now()){if(!validateWorldSave(save))throw new Error('保存データを読み込めませんでした。');const w=structuredClone(save.world),elapsed=Math.max(0,now-save.savedAt);
 // Freeze absolute runtime timers while the app is closed. Historical records retain their original dates.
 const timers=new Set(['deadlineAt','regrowAt','lastTick','now','lastMove','lastAction','lastTalk','lastPlayerTalk','expires','nextEventAt','nextTalk','endsAt','nextAt','target','started','nativeAt','waterAt','transportAt']);
 const shift=(v:unknown)=>{if(!v||typeof v!=='object')return;for(const [k,n] of Object.entries(v)){if(typeof n==='number'&&n>1e12&&timers.has(k))(v as Record<string,unknown>)[k]=n+elapsed;else if(n&&typeof n==='object')shift(n);}};shift(w);if(w.town)w.town.encounters={};w.life.now=now;w.life.lastTick=now;w.revision++;const migrated=migrateCampaign(migrateUnifiedWorld(w));delete migrated.dimensionId;if(migrated.gameMode==='COOP')migrated.buildingPhysics=1;restoreSandboxSettings(migrated);restoreCaverns(migrated);restoreMachinery(migrated);restoreFluids(migrated);restoreTransport(migrated,now);restorePackAnimals(migrated);restoreRealms(migrated,now);restoreCodeLab(migrated);restoreControllerPrograms(migrated,save.selfId,save.codeLabControllers);Object.values(migrated.players).forEach(p=>{delete p.voxelGesture;restoreWildlife(p);restoreEquipment(migrated,p);});return migrated;}
const DB='learning-rogue-rpg-world',STORE='saves';
export type SaveSlot='latest'|'creative'|'earth'|`earth:${string}`;
export const MAX_EARTH_REGIONS=16;
export function earthSaveSlot(t:{regionId?:string}):SaveSlot{return t.regionId?`earth:${t.regionId}`:'earth';}
const slotOf=(w:World):SaveSlot=>w.earthTerrain?earthSaveSlot(w.earthTerrain):w.creative?'creative':'latest';
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('保存機能を開けませんでした。'));});}
export async function readWorldSave(slot:SaveSlot='latest'):Promise<RpgWorldSave|null>{
 const db=await database();
 try{
  return await new Promise((resolve,reject)=>{
   const request=db.transaction(STORE,'readonly').objectStore(STORE).get(slot);
   request.onsuccess=()=>{
    if(request.result===undefined)resolve(null);
    else if(validateWorldSave(request.result)&&slotOf(request.result.world)===slot)resolve(request.result);
    else reject(new Error('保存データを読み込めませんでした。'));
   };
   request.onerror=()=>reject(request.error);
  });
 }finally{db.close();}
}

export async function writeWorldSave(save:RpgWorldSave){
 if(!validateWorldSave(save)||save.earthOnline)throw new Error('保存データを読み込めませんでした。');
 const db=await database();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.objectStore(STORE).put(save,slotOf(save.world));
   tx.oncomplete=()=>resolve();
   tx.onerror=()=>reject(tx.error);
   tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close();}
}

/** Create, never replace, the dedicated Earth save. The check and add share one transaction. */
export async function createEarthWorldSave(save:RpgWorldSave){
 if(!validateWorldSave(save)||save.earthOnline||!save.world.earthTerrain)throw Error('Invalid Earth save');
 const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),keys=store.getAllKeys();keys.onsuccess=()=>{const count=keys.result.filter(isEarthKey).length;if(count>=MAX_EARTH_REGIONS){tx.abort();return;}store.add(save,slotOf(save.world));};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Earth save aborted'));});}finally{db.close();}
}

function isEarthKey(k:IDBValidKey){return typeof k==='string'&&(k==='earth'||k.startsWith('earth:'));}
export type EarthRegionSummary={slot:SaveSlot;lat:number;lon:number;savedAt:number;edits:number};
export async function listEarthWorlds():Promise<EarthRegionSummary[]>{
 const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE),keys=store.getAllKeys(),rows:EarthRegionSummary[]=[];keys.onsuccess=()=>{for(const key of keys.result.filter(isEarthKey).slice(0,MAX_EARTH_REGIONS)){const r=store.get(key);r.onsuccess=()=>{const s=r.result;if(validateWorldSave(s)&&s.world.earthTerrain&&slotOf(s.world)===key)rows.push({slot:key as SaveSlot,lat:s.world.earthTerrain.lat,lon:s.world.earthTerrain.lon,savedAt:s.savedAt,edits:Object.keys(s.world.voxels?.edits??{}).length});};}};tx.oncomplete=()=>resolve(rows.sort((a,b)=>b.savedAt-a.savedAt));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
