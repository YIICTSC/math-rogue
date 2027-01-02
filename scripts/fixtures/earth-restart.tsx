import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import EarthWorldMenu from '../../src/rpg/earthWorld/EarthWorldMenu';
import {addPlayer,createWorld,WIDTH,HEIGHT} from '../../src/rpg/engine';
import {createEarthWorld} from '../../src/rpg/earthWorld/atlasWorld';
import {makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {installLocalTerrain} from '../../src/rpg/earthWorld/localWorld';
import {earthRegionId} from '../../src/rpg/earthWorld/localTerrain';
import {createAtlasProjectSave,createEarthWorldSave,earthSaveSlot,readWorldSave,readAtlasProjectSource,writeWorldSave,type SaveSlot,type RpgWorldSave} from '../../src/rpg/worldSave';
import {readAtlasRaster,writeAtlasRaster} from '../../src/rpg/earthWorld/atlasCache';

function localSave(world:ReturnType<typeof createWorld>,savedAt:number){
 if(!addPlayer(world,'local','Tester'))throw Error('fixture player');
 world.hostId='local';world.started=true;
 return {version:1 as const,savedAt,selfId:'local',world,player:{deck:[],relics:[],currentHp:75,maxHp:75}} as RpgWorldSave;
}
const cacheKey='earth-restart-file-fixture';
const qa={
 async seed(){
  const start=makeEarthProject('Restart target',{lat:35.72681,lon:140.3431},1000);
  const sibling=makeEarthProject('Keep this world',{lat:35.72,lon:140.3});
  for(const [index,project] of [start,sibling].entries()){
   const w=createEarthWorld(project);
   w.voxels!.edits['1,42,1']='brick';
   await createAtlasProjectSave(localSave(w,100+index),JSON.stringify({type:'FeatureCollection',features:[]}));
  }
  const regional=[];
  for(const [index,lat] of [35.712,35.723].entries()){
   const w=createWorld(3+index,undefined,0);
   const lon=140.35,n=WIDTH*HEIGHT;
   const terrain={version:1 as const,regionId:earthRegionId(lat,lon),lat,lon,source:'standard' as const,baseElevation:42,
    heights:Array(n).fill(0),features:Array(n).fill(0),buildingHeights:Array(n).fill(0)};
   installLocalTerrain(w,terrain);w.voxels!.edits['10,42,10']='stone';
   await createEarthWorldSave(localSave(w,200+index));regional.push(earthSaveSlot(terrain));
  }
  const raster=new Int32Array(256*256);raster.set([42,44]);await writeAtlasRaster(cacheKey,raster,1024*1024);
  return {target:`earth-atlas:${start.id}` as SaveSlot,sibling:`earth-atlas:${sibling.id}` as SaveSlot,regional,start};
 },
 async observed(slot:SaveSlot){
  const save=await readWorldSave(slot);
  return save&&{savedAt:save.savedAt,edits:save.world.voxels?.edits,lat:save.world.earthProject?.lat??save.world.earthTerrain?.lat};
 },
 async source(key:string){return (await readAtlasProjectSource(key))??null;},
 async cache(){return Array.from((await readAtlasRaster(cacheKey))?.slice(0,2)??[]);},
 async bump(slot:SaveSlot){const save=await readWorldSave(slot);if(!save)throw Error('missing');await writeWorldSave({...save,savedAt:save.savedAt+5});}
};
Object.assign(window,{earthRestartQA:qa});
function App(){
 const [start,setStart]=useState('');
 return <>
  <EarthWorldMenu languageMode="JAPANESE" onClose={()=>{}} onJoin={()=>setStart('joined')}
   onStart={(draft,online)=>setStart(JSON.stringify({kind:'atlas',project:draft.project,online}))}
   onLaunch={save=>setStart(JSON.stringify({kind:'resume',appearance:save.world.earthProject?.appearance,name:save.world.earthProject?.name,online:save.earthOnline}))}
   onNewLocal={draft=>setStart(JSON.stringify({kind:'legacy',lat:draft.terrain.lat,lon:draft.terrain.lon,build:draft.build}))}/>
  <output hidden data-testid="earth-restart-launch">{start}</output>
 </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
