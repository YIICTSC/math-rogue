import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {World} from '../src/rpg/engine';
import {earthChunkAt,inEarthWorld,type EarthProject} from '../src/rpg/earthWorld/atlas';
import {attachEarthChunks} from '../src/rpg/earthWorld/atlasRuntime';
import {EarthDataset,EarthStream} from '../src/rpg/earthWorld/atlasStream';
import {EarthRasterSource} from '../src/rpg/earthWorld/rasterAtlas';
import {EARTH_VECTOR_PATH,EarthVectorSource} from '../src/rpg/earthWorld/vectorAtlas';

const root=resolve(process.env.EARTH_VECTOR_ROOT??'public');
const rasterCache=new Map<string,Int32Array>();
const cache={
  read:async(key:string)=>{
    const tile=rasterCache.get(key);
    if(tile){rasterCache.delete(key);rasterCache.set(key,tile);}
    return tile;
  },
  write:async(key:string,tile:Int32Array)=>{
    rasterCache.set(key,tile);
    if(rasterCache.size>128)rasterCache.delete(rasterCache.keys().next().value!);
  },
};

export function createServerEarth(world:World,project:EarthProject){
  const controller=new AbortController();
  const raster=new EarthRasterSource(controller.signal,false,cache);
  const vectors=new EarthVectorSource(project,async(file,limit)=>{
    if(!file.startsWith(EARTH_VECTOR_PATH+'/')||!/^[a-z0-9.-]+$/.test(file.split('/').at(-1)??''))throw new Error('Invalid server pack');
    const path=resolve(root,file);
    if((await stat(path)).size>limit)throw new Error('Server pack is too large');
    return new Uint8Array(await readFile(path,{signal:controller.signal}));
  });
  const dataset=new EarthDataset(project,raster,vectors,controller.signal);
  const stream=new EarthStream(project,dataset.load,()=>{},()=>dataset.bytes,452,3);
  attachEarthChunks(world,stream.chunks);
  let stamp='';
  const lastWarp=new Map<string,number>();
  const warping=new Set<string>();
  return {
    stream,
    center(players:Iterable<string>){
      const active=[...players].map(id=>world.players[id]).filter(p=>p?.position3D&&!p.spectator);
      const next=active.map(p=>{const at=earthChunkAt(p.position3D!.x,p.position3D!.z);return `${p.id}:${at.cx},${at.cz}`;}).join('|');
      if(stamp===next)return;
      stamp=next;
      stream.center([{x:0,z:0,radius:1},...active.map(p=>({...p.position3D!,radius:3}))]);
    },
    async warp(id:string,x:number,z:number,apply:()=>void){
      if(!world.creative||world.players[id]?.spectator||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||!inEarthWorld(project,x,z)||
        warping.size>=3||warping.has(id)||Date.now()-(lastWarp.get(id)??0)<5000)return;
      lastWarp.set(id,Date.now());warping.add(id);
      try{
        await stream.preload(x,z,1);
        if(!controller.signal.aborted&&world.players[id])apply();
      }finally{warping.delete(id);}
    },
    close(){controller.abort();stream.stop();lastWarp.clear();},
  };
}
