// Versioned host-owned shared construction checkpoints. No personal state, participant IDs or executable programs.
import type {World} from '../engine';
import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
import {VOXEL_CATALOG,ALL_MATERIAL_NAMES,type CatalogBlock,type VoxelItem} from '../voxelCatalog';
import {canStore,machineStorage,restoreMachinery,type MachineryState} from '../machinery';
import {restoreFluids,type PlacedFluids} from '../placedFluids';
import {MAX_HEIGHT,MIN_DEPTH,type VoxelWorld} from '../voxel';
import {earthRegionId,validEarthTerrain,type EarthTerrain} from './localTerrain';
const DB='learning-rogue-earth-collab-v1',STORE='builds',LIMIT=20000,MAX_REGIONS=16;
type Edits=Record<string,CatalogBlock|null>;
type Build={version:1;region:string;savedAt:number;edits:Edits};
type BuildV2={version:2;region:string;terrain:string;savedAt:number;edits:Edits;rotations:NonNullable<VoxelWorld['rotations']>;containers:NonNullable<VoxelWorld['containers']>;machinery?:MachineryState;fluids?:PlacedFluids};
const MAX_BYTES=4*1024*1024;
function terrainSignature(t:EarthTerrain){let h=2166136261;for(const values of [t.heights,t.features,t.buildingHeights])for(const v of values)h=Math.imul(h^v,16777619);return [t.source,t.baseElevation,h>>>0].join(':');}
function validCell(k:string){const parts=k.split(',');if(parts.length!==3||!parts.every(s=>/^-?\d+$/.test(s)))return false;const [x,y,z]=parts.map(Number);return k===[x,y,z].join(',')&&x>=1&&x<MAP_WIDTH-1&&z>=1&&z<MAP_HEIGHT-1&&y>MIN_DEPTH&&y<=MAX_HEIGHT;}
const key=(t:EarthTerrain)=>earthRegionId(t.lat,t.lon);
export function stableEarthEdits(input:unknown,basicOnly=true):Edits{
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid edits');
 const entries=Object.entries(input);if(entries.length>LIMIT)throw Error('Edit limit');
 const output:Edits=Object.create(null);
 for(const [k,b] of entries){const parts=k.split(',');if(parts.length!==3||!parts.every(s=>/^-?\d+$/.test(s)))throw Error('Invalid cell');const [x,y,z]=parts.map(Number);if(k!==[x,y,z].join(',')||!Number.isInteger(x)||x<1||x>=MAP_WIDTH-1||!Number.isInteger(z)||z<1||z>=MAP_HEIGHT-1||!Number.isInteger(y)||y<=-18||y>352)continue;
 if(b===null)output[k]=null;else if(typeof b==='string'&&Object.hasOwn(VOXEL_CATALOG,b)){const def=VOXEL_CATALOG[b as CatalogBlock];if(!basicOnly||['wood','stone','glass','color','natural'].includes(def.group)&&def.shape==='cube'&&!['door'].includes(b))output[k]=b as CatalogBlock;}
 }
 return output;
}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked'));});}

function rotationsFor(raw:VoxelWorld['rotations'],edits:Edits){const out:NonNullable<VoxelWorld['rotations']>={};for(const [k,v] of Object.entries(raw??{})){if(edits[k]&&Number.isInteger(v)&&v>=0&&v<=3)out[k]=v;}return out;}
function containersFor(raw:VoxelWorld['containers'],edits:Edits){const out:NonNullable<VoxelWorld['containers']>={};for(const [k,c] of Object.entries(raw??{}).slice(0,2048)){const block=edits[k];if(!block||!machineStorage(block)||!c?.items)continue;const items:NonNullable<VoxelWorld['containers']>[string]['items']={};for(const [id,n] of Object.entries(c.items)){if(Object.hasOwn(ALL_MATERIAL_NAMES,id)&&typeof n==='number'&&Number.isSafeInteger(n)&&n>0&&canStore(items,id as VoxelItem,n,block))items[id as VoxelItem]=n;}out[k]={items};}return out;}
function machinesFor(raw:MachineryState|undefined,edits:Edits,owner:string):MachineryState|undefined{
 if(!raw)return undefined;
 const devices:MachineryState['devices']={},carts:MachineryState['carts']={};
 for(const [k,d] of Object.entries(raw.devices??{}).slice(0,2048)){if(!edits[k]||!d||typeof d!=='object')continue;const device=structuredClone(d);delete device.labRegistration;delete device.labInputs;delete device.labOutputs;delete device.labPulseEnds;delete device.farmJob;delete device.realm;devices[k]=device;}
 for(const [id,c] of Object.entries(raw.carts??{}).slice(0,48)){if(!c||!validCell(c.cell))continue;const cart=structuredClone(c);cart.owner=owner;delete cart.rider;cart.moving=false;carts[id]=cart;}
 return {tick:raw.tick,devices,heads:{},carts};
}
function fluidsFor(raw:PlacedFluids|undefined,owner:string):PlacedFluids|undefined{if(!raw)return undefined;const sources:PlacedFluids['sources']={};for(const [k,s] of Object.entries(raw.sources??{}).slice(0,32))if(validCell(k)&&s&&['water','lava'].includes(s.kind))sources[k]={kind:s.kind,owner};return {sources,cells:{}};}
function checkSize(row:unknown){if(new TextEncoder().encode(JSON.stringify(row)).length>MAX_BYTES)throw Error('Shared checkpoint size limit');}
export async function saveSharedBuild(world:World,selfId:string){
 if(!world.earthTerrain||world.hostId!==selfId||!world.creative||!world.voxels||!validEarthTerrain(world.earthTerrain))throw Error('Only Earth host can save');
 const terrain=world.earthTerrain,v=world.voxels,region=key(terrain),edits=stableEarthEdits(v.edits,false);
 // Save a stable snapshot synchronously before any await. Store no connection identity.
 const row:BuildV2={version:2,region,terrain:terrainSignature(terrain),savedAt:Date.now(),edits,rotations:rotationsFor(v.rotations,edits),containers:containersFor(v.containers,edits),machinery:machinesFor(v.machinery,edits,'host'),fluids:fluidsFor(v.fluids,'host')};checkSize(row);
 const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),s=tx.objectStore(STORE),r=s.getAllKeys();r.onsuccess=()=>{if(!r.result.includes(region)&&r.result.length>=MAX_REGIONS){tx.abort();return;}s.put(row,region);};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Save aborted'));});}finally{db.close();}
 return Object.keys(edits).length;
}
async function loadRow(terrain:EarthTerrain):Promise<Build|BuildV2|undefined>{
 if(!validEarthTerrain(terrain))throw Error('Invalid terrain');const db=await open(),region=key(terrain);
 try{const row=await new Promise<Build|BuildV2|undefined>((resolve,reject)=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).get(region);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});if(!row)return undefined;checkSize(row);if(row.region!==region||row.version!==1&&row.version!==2||row.version===2&&row.terrain!==terrainSignature(terrain))throw Error('Checkpoint terrain mismatch');return row;}finally{db.close();}
}
export async function loadSharedBuild(terrain:EarthTerrain):Promise<Edits>{const row=await loadRow(terrain);return row?stableEarthEdits(row.edits,row.version===1):{};}
export async function restoreSharedBuild(world:World,selfId:string){
 if(!world.earthTerrain||!world.creative||!world.voxels||world.hostId!==selfId||!world.players[selfId])throw Error('Only Earth host can restore');
 const row=await loadRow(world.earthTerrain);if(!row)return;
 const edits=stableEarthEdits(row.edits,row.version===1),v=world.voxels;
 v.edits=edits;v.placedBy=Object.fromEntries(Object.entries(edits).filter(([,b])=>!!b).map(([k])=>[k,selfId]));
 if(row.version===2){v.rotations=rotationsFor(row.rotations,edits);v.containers=containersFor(row.containers,edits);v.machinery=machinesFor(row.machinery,edits,selfId);v.fluids=fluidsFor(row.fluids,selfId);restoreMachinery(world);restoreFluids(world);}
 v.revision++;world.revision++;
}
