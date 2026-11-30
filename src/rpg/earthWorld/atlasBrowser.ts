import { assetUrl } from '../../utils/assetPaths';
import type { EarthProject } from './atlas';
import { readAtlasRaster, readVectorPack, usableEarthCacheBudget, writeAtlasRaster, writeVectorPack } from './atlasCache';
import { EarthDataset, EarthStream } from './atlasStream';
import { EarthRasterSource, readBoundedBytes } from './rasterAtlas';
import { EarthVectorSource, VectorIndex } from './vectorAtlas';

export async function openBrowserEarth(project: EarthProject, changed: () => void, options: {offline?: boolean; features?: unknown} = {}) {
  const stop = new AbortController();
  const offline = options.offline ?? !navigator.onLine;
  const budget = await usableEarthCacheBudget();
  const raster = new EarthRasterSource(stop.signal, offline, {
    read: readAtlasRaster, write: (key, data) => writeAtlasRaster(key, data, budget),
  });
  const vectors = new EarthVectorSource(project, async (path, max) => {
    if (offline) throw new Error('Earth offline mode');
    const response = await fetch(assetUrl(path), {signal: stop.signal});
    if (!response.ok || !response.body) throw new Error('Earth vector data is unavailable');
    return readBoundedBytes(response.body, max);
  }, {read: readVectorPack, write: writeVectorPack}, offline, options.features ? new VectorIndex(project, options.features) : undefined);
  const dataset = new EarthDataset(project, raster, vectors, stop.signal);
  const stream = new EarthStream(project, dataset.load, changed, () => dataset.bytes);
  stream.chunks.sampleRelief = async (x,z,signal) => {
    const {reliefSamplePoints}=await import('./atlasRelief');
    return raster.samplePoints(project,reliefSamplePoints(project,x,z),signal,true);
  };
  return {dataset, stream, close: () => {stop.abort(); stream.stop();}};
}

export async function preloadBrowserEarth(project:EarthProject, metres:1000|4000, signal:AbortSignal, progress:(n:number,total:number)=>void){
  const atlas=await openBrowserEarth(project,()=>{}, {offline:false});
  const onAbort=()=>atlas.close();
  signal.addEventListener('abort',onAbort,{once:true});
  try {
    signal.throwIfAborted();
    const [surface,vectors]=await Promise.all([
      atlas.dataset.raster.downloadArea(project,metres,signal,progress),
      atlas.dataset.vectors.chunk(0,0),
    ]);
    return {...surface, features:vectors.state, bytes:atlas.dataset.bytes};
  } finally {signal.removeEventListener('abort',onAbort);atlas.close();}
}
