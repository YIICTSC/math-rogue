// Only stable block edits are checkpointed. No participant profiles, chat, inventories or executable programs.
import type {World} from '../engine';
import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
import {VOXEL_CATALOG,type CatalogBlock} from '../voxelCatalog';
import {earthRegionId,validEarthTerrain,type EarthTerrain} from './localTerrain';
const DB='learning-rogue-earth-collab-v1',STORE='builds',LIMIT=20000,MAX_REGIONS=16;
type Edits=Record<string,CatalogBlock|null>;
type Build={version:1;region:string;savedAt:number;edits:Edits};
const key=(t:EarthTerrain)=>earthRegionId(t.lat,t.lon);
export function stableEarthEdits(input:unknown):Edits{
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid edits');
 const entries=Object.entries(input);if(entries.length>LIMIT)throw Error('Edit limit');
 const output:Edits=Object.create(null);
 for(const [k,b] of entries){const parts=k.split(',');if(parts.length!==3||!parts.every(s=>/^-?\d+$/.test(s)))throw Error('Invalid cell');const [x,y,z]=parts.map(Number);if(k!==[x,y,z].join(',')||!Number.isInteger(x)||x<1||x>=MAP_WIDTH-1||!Number.isInteger(z)||z<1||z>=MAP_HEIGHT-1||!Number.isInteger(y)||y<=-18||y>352)continue;
 if(b===null)output[k]=null;else if(typeof b==='string'&&Object.hasOwn(VOXEL_CATALOG,b)){const def=VOXEL_CATALOG[b as CatalogBlock];if(['wood','stone','glass','color','natural'].includes(def.group)&&def.shape==='cube'&&!['door'].includes(b))output[k]=b as CatalogBlock;}
 }
 return output;
}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked'));});}
export async function saveSharedBuild(world:World,selfId:string){
 if(!world.earthTerrain||world.hostId!==selfId||!world.creative||!world.voxels||!validEarthTerrain(world.earthTerrain))throw Error('Only Earth host can save');
 const region=key(world.earthTerrain),edits=stableEarthEdits(world.voxels.edits);const row:Build={version:1,region,savedAt:Date.now(),edits},db=await open();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),s=tx.objectStore(STORE),r=s.getAllKeys();r.onsuccess=()=>{if(!r.result.includes(region)&&r.result.length>=MAX_REGIONS){tx.abort();return;}s.put(row,region);};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Save aborted'));});}finally{db.close();}
 return Object.keys(edits).length;
}
export async function loadSharedBuild(terrain:EarthTerrain):Promise<Edits>{
 if(!validEarthTerrain(terrain))throw Error('Invalid terrain');const db=await open(),region=key(terrain);
 try{const row=await new Promise<Build|undefined>((resolve,reject)=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).get(region);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});if(!row)return {};if(row.version!==1||row.region!==region)throw Error('Invalid checkpoint');return stableEarthEdits(row.edits);}finally{db.close();}
}
