import { assetUrl } from '../../utils/assetPaths';
import { makeEarthProject,type GeoPoint,type EarthProject } from './atlas';
import { readAtlasRaster, readAtlasVectorTile, readVectorPack, usableEarthCacheBudget, writeAtlasRaster, writeAtlasVectorTile, writeVectorPack } from './atlasCache';
import { EarthDataset, EarthStream } from './atlasStream';
import { EarthRasterSource, readBoundedBytes } from './rasterAtlas';
import { EarthVectorSource, VectorIndex } from './vectorAtlas';
import { EarthVectorArchive, EARTH_VECTOR_ZOOM, MAX_EARTH_VECTOR_TILE } from './vectorArchive';
import { earthVectorTiles,EarthVectorTiles } from './vectorTiles';
import { decodeBrowserBrotli } from './browserBrotli';

export async function openBrowserEarth(project: EarthProject, changed: () => void, options: {offline?: boolean; features?: unknown;localKhufu?:boolean} = {}) {
  const stop = new AbortController();
  const offline = options.offline ?? !navigator.onLine;
  const budget = await usableEarthCacheBudget();
  const tileCacheSize = Math.min(128,Math.floor(budget/(MAX_EARTH_VECTOR_TILE*4)));
  const raster = new EarthRasterSource(stop.signal, offline, {
    read: readAtlasRaster, write: (key, data) => writeAtlasRaster(key, data, budget-tileCacheSize*MAX_EARTH_VECTOR_TILE),
  });
  const archive=new EarthVectorArchive(decodeBrowserBrotli,stop.signal);
  const tiles=new EarthVectorTiles(project,at=>archive.tile(at),decodeBrowserBrotli,{
    read:readAtlasVectorTile,write:(key,data)=>writeAtlasVectorTile(key,data,tileCacheSize),
  },offline,()=>archive.bytes);
  const vectors = new EarthVectorSource(project, async (path, max) => {
    if (offline) throw new Error('Earth offline mode');
    const response = await fetch(assetUrl(path), {signal: AbortSignal.any([stop.signal,AbortSignal.timeout(12000)])});
    if (!response.ok || !response.body) throw new Error('Earth vector data is unavailable');
    return readBoundedBytes(response.body, max);
  }, {read: readVectorPack, write: writeVectorPack}, offline, options.features ? new VectorIndex(project, options.features) : undefined,tiles);
  const dataset = new EarthDataset(project, raster, vectors, stop.signal,options.localKhufu===true);
  const stream = new EarthStream(project, dataset.load, changed, () => dataset.bytes);
  stream.chunks.offline = offline;
  stream.chunks.sampleRelief = async (x,z,signal) => {
    const {reliefSamplePoints}=await import('./atlasRelief');
    return raster.samplePoints(project,reliefSamplePoints(project,x,z),signal,true);
  };
  return {dataset, stream, close: () => {stop.abort(); stream.stop();}};
}

export async function lookupEarthPinName(point:GeoPoint,language:string,offline:boolean,signal:AbortSignal) {
  const project=makeEarthProject('Earth',point);
  const request=AbortSignal.any([signal,AbortSignal.timeout(6500)]);
  const archive=new EarthVectorArchive(decodeBrowserBrotli,request);
  const read=async(at: import('./vectorArchive').VectorTilePosition)=>{
    const cached=await readAtlasVectorTile(`versatiles:${project.vectorVersion}:${EARTH_VECTOR_ZOOM}/${at.x}/${at.y}`).catch(()=>undefined);
    return cached?new Uint8Array(cached):offline?undefined:archive.tile(at);
  };
  const tiles=new EarthVectorTiles(project,read,decodeBrowserBrotli);
  const vectors=new EarthVectorSource(project,async(path,max)=>{
    if(offline)throw Error('Offline');
    const response=await fetch(assetUrl(path),{signal:request});
    if(!response.ok||!response.body)throw Error('Missing vector asset');
    return readBoundedBytes(response.body,max);
  },{read:readVectorPack,write:async()=>{}},offline,undefined,tiles);
  const {nameAtPin,localityAtPin}=await import('./pinNames');
  const mapped=await vectors.chunk(0,0);
  const facility=nameAtPin(mapped.features,language);
  if(facility)return facility;
  const labels=await Promise.allSettled(earthVectorTiles(project,[-220,-220,220,220]).map(async at=>{
    const bytes=await read(at);
    return bytes?.length?localityAtPin(project,at,await decodeBrowserBrotli(bytes,8*1024*1024),language):undefined;
  }));
  return labels.flatMap(row=>row.status==='fulfilled'&&row.value?[row.value]:[]).sort((a,b)=>a.rank-b.rank||a.distance-b.distance)[0]?.name;
}

export async function preloadBrowserEarth(project:EarthProject, metres:1000|4000, signal:AbortSignal, progress:(n:number,total:number)=>void){
  const atlas=await openBrowserEarth(project,()=>{}, {offline:false});
  const onAbort=()=>atlas.close();
  signal.addEventListener('abort',onAbort,{once:true});
  try {
    signal.throwIfAborted();
    const [surface,vectors]=await Promise.all([
      atlas.dataset.raster.downloadArea(project,metres,signal,progress),
      atlas.dataset.vectors.cacheArea(metres,signal),
    ]);
    return {...surface, vectors, bytes:atlas.dataset.bytes};
  } finally {signal.removeEventListener('abort',onAbort);atlas.close();}
}
