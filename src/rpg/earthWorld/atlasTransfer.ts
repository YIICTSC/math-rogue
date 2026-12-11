import {createAtlasProjectSave,readAtlasProjectSource,readWorldSave,restoreWorldSave,validateWorldSave,type EarthAtlasSummary} from '../worldSave';
import {inEarthWorld,readEarthProject} from './atlas';
import {EARTH_VECTOR_LIMIT,VectorIndex} from './vectorAtlas';

const BACKUP_LIMIT=64*1024*1024;
export async function exportAtlas(slot:EarthAtlasSummary['slot']){
  const save=await readWorldSave(slot);
  const project=save?.world.earthProject;
  if(!project)throw new Error('Missing Earth project');
  const source=await readAtlasProjectSource(project.id);
  const data=new Blob([JSON.stringify({version:1,kind:'earth-world',save,source})],{type:'application/json'});
  if(data.size>BACKUP_LIMIT)throw new Error('Backup exceeds transfer limit');
  return data;
}

/** A restored copy has a new identity, leaving the original save and its revision intact. */
export async function importAtlas(file:File) {
  if(file.size>BACKUP_LIMIT)throw new Error('Backup exceeds transfer limit');
  const data=JSON.parse(await file.text()) as {kind:unknown;version:unknown;save:unknown;source?:unknown};
  if(!data||data.version!==1||data.kind!=='earth-world'||!validateWorldSave(data.save))throw new Error('Invalid Earth backup');
  const save=data.save;
  const project=readEarthProject(save.world.earthProject);
  const owner=save.world.players[save.selfId], place=owner?.position3D;
  if(!project||!owner||!place||![place.x,place.y,place.z].every(Number.isFinite)||!inEarthWorld(project,place.x,place.z))throw new Error('Invalid Earth project position');
  const source=data.source;
  if(source!==undefined){
    if(typeof source!=='string'||source.length>EARTH_VECTOR_LIMIT)throw new Error('Invalid vector data');
    new VectorIndex(project,JSON.parse(source));
  }
  // Exercise migration and schema checks before opening the write transaction.
  restoreWorldSave(save);
  save.world.earthProject={...project,id:crypto.randomUUID()};
  delete save.world.earthSaveGeneration;
  delete save.earthOnline;
  delete save.earthOffline;
  await createAtlasProjectSave(save,source as string|undefined);
}
