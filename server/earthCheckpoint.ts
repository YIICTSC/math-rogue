import {mkdir,readFile,readdir,rename,stat,writeFile,unlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import type {World} from '../src/rpg/engine';
import {EARTH_MIN_Y,EARTH_MAX_Y,inEarthWorld,readEarthProject,type EarthProject} from '../src/rpg/earthWorld/atlas';
import {VOXEL_CATALOG} from '../src/rpg/voxelCatalog';

const MAX_BYTES=32*1024*1024,MAX_EDITS=250_000,MAX_ARCHIVES=32;
type Edits=NonNullable<World['voxels']>['edits'];
type Rotations=NonNullable<World['voxels']>['rotations'];
export type EarthConstructionBackup={version:1;kind:'earth-construction';id:string;project:EarthProject;savedAt:number;edits:Edits;rotations:NonNullable<Rotations>};
// Serialize archive allocation within this server so parallel rooms cannot exceed the cap.
let allocation=Promise.resolve();
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
function validCell(project:EarthProject,key:string){
 const p=key.split(',').map(Number);
 return p.length===3&&p.every(Number.isSafeInteger)&&p.join(',')===key&&p[1]>=EARTH_MIN_Y&&p[1]<=EARTH_MAX_Y&&inEarthWorld(project,p[0],p[2]);
}
export function validateEarthConstruction(value:unknown):EarthConstructionBackup{
 const row=value as EarthConstructionBackup,project=readEarthProject(row?.project);
 if(!project||row.version!==1||row.kind!=='earth-construction'||typeof row.id!=='string'||!uuid.test(row.id)||!Number.isFinite(row.savedAt)||!row.edits||typeof row.edits!=='object'||Array.isArray(row.edits)||!row.rotations||typeof row.rotations!=='object'||Array.isArray(row.rotations))throw Error('Invalid Earth construction backup');
 const entries=Object.entries(row.edits),edits:Edits={},rotations:NonNullable<Rotations>={};
 if(entries.length>MAX_EDITS)throw Error('Too many construction edits');
 for(const [key,block] of entries){
  if(!validCell(project,key)||block!==null&&(typeof block!=='string'||!Object.hasOwn(VOXEL_CATALOG,block)))throw Error('Invalid Earth construction cell');
  edits[key]=block;
 }
 for(const [key,n] of Object.entries(row.rotations)){
  if(!edits[key]||!Number.isInteger(n)||n<0||n>3)throw Error('Invalid Earth construction rotation');rotations[key]=n;
 }
 return {version:1,kind:'earth-construction',id:row.id,project,savedAt:row.savedAt,edits,rotations};
}
export function captureEarthConstruction(world:World,id:string):EarthConstructionBackup{
 const project=world.earthProject,v=world.voxels;if(!project||!v)throw Error('Not an Earth world');
 // Capture only block changes and their orientations: no names, chat, tokens, personal inventory or programs.
 const rotations=Object.fromEntries(Object.entries(v.rotations??{}).filter(([k])=>!!v.edits[k]));
 return validateEarthConstruction({version:1,kind:'earth-construction',id,project,savedAt:Date.now(),edits:v.edits,rotations});
}
export async function readEarthConstruction(directory:string,id:string){
 if(!uuid.test(id))throw Error('Invalid archive ID');
 const path=join(resolve(directory),id,'construction.json');
 if((await stat(path)).size>MAX_BYTES)throw Error('Earth backup too large');
 const row=validateEarthConstruction(JSON.parse(await readFile(path,'utf8')));if(row.id!==id)throw Error('Archive identity mismatch');return row;
}
/** Opt-in private filesystem archive. No network restore or public listing endpoint. */
export function createEarthCheckpoint(world:World,directory=process.env.EARTH_CHECKPOINT_DIR){
 if(!directory||!world.earthProject)return undefined;
 const root=resolve(directory),id=randomUUID(),folder=join(root,id),path=join(folder,'construction.json');
 let ready=false,saved=-1,attempt=0,pending:Promise<void>|undefined;
 async function write(){
  const revision=world.voxels?.revision??-1;
  if(!world.started||revision===saved)return;
  const backup=captureEarthConstruction(world,id),payload=JSON.stringify(backup);
  if(Buffer.byteLength(payload)>MAX_BYTES)throw Error('Earth backup too large');
  if(!ready){
   const allocate=allocation.then(async()=>{
    await mkdir(root,{recursive:true,mode:0o700});
    if((await readdir(root)).filter(v=>uuid.test(v)).length>=MAX_ARCHIVES)throw Error('Earth backup capacity reached');
    await mkdir(folder,{mode:0o700});ready=true;
   });allocation=allocate.catch(()=>{});await allocate;
  }
  const tmp=join(folder,'construction.tmp');
  try{await writeFile(tmp,payload,{mode:0o600});await rename(tmp,path);saved=revision;}
  finally{await unlink(tmp).catch(()=>{});}
 }
 async function flush(){
  if(pending)await pending;
  if(world.voxels?.revision===saved||!world.started)return;
  if(pending)return pending;
  attempt=Date.now();
  pending=write().catch(()=>{console.warn('Earth construction checkpoint failed',id);}).finally(()=>{pending=undefined;});
  return pending;
 }
 return {id,flush,tick(now:number){if(!pending&&world.voxels?.revision!==saved&&now-attempt>=30000)void flush();}};
}
