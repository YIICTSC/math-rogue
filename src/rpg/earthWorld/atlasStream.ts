import { EARTH_CHUNK, earthGeo, inEarthWorld, earthChunkAt, earthChunkInWorld, earthChunkKey, type EarthPoint, type EarthProject } from './atlas';
import { generateEarthChunk, naturalEarthBlock, type EarthChunk } from './atlasChunk';
import { EarthChunks } from './atlasRuntime';
import { EarthRasterSource, MISSING_HEIGHT, type ElevationResult } from './rasterAtlas';
import { EarthVectorSource } from './vectorAtlas';

type Target = EarthPoint & {dx?: number; dz?: number; radius?: number};
type Job = {key: string; cx: number; cz: number; priority: number};
type LoadChunk = (cx: number, cz: number, signal: AbortSignal) => Promise<EarthChunk>;

export class EarthDataset {
  private elevation = new Map<string, Promise<ElevationResult>>();
  constructor(readonly project: EarthProject, readonly raster: EarthRasterSource, readonly vectors: EarthVectorSource, private stop: AbortSignal,private localKhufu=false) {}
  get bytes() { return this.raster.bytes + this.vectors.bytes; }
  retry() { this.elevation.clear(); this.raster.retry(); this.vectors.retry(); }

  private elevationAt(cx: number, cz: number) {
    const key = earthChunkKey(cx, cz);
    let pending = this.elevation.get(key);
    if (pending) this.elevation.delete(key);
    else pending = this.raster.sample(this.project, cx, cz, this.stop);
    this.elevation.set(key, pending);
    if (this.elevation.size > 448) this.elevation.delete(this.elevation.keys().next().value!);
    return pending;
  }

  load: LoadChunk = async (cx, cz, signal) => {
    const [surface, vector] = await Promise.all([this.elevationAt(cx, cz), this.vectors.chunk(cx, cz)]);
    signal.throwIfAborted();
    const foundation = async ({x, z}: EarthPoint) => {
      signal.throwIfAborted();
      const at = earthChunkAt(x, z);
      if (!earthChunkInWorld(this.project, at.cx, at.cz)) return undefined;
      const data = await this.elevationAt(at.cx, at.cz);
      return data.heights[at.index] !== MISSING_HEIGHT ? data.heights[at.index] : undefined;
    };
    const roadProbe=async (points:EarthPoint[])=>{
      const positions=points.map(p=>inEarthWorld(this.project,p.x,p.z)?earthGeo(this.project,p):undefined);
      const sample=await this.raster.samplePoints(this.project,positions,signal);
      return Array.from(sample.heights,y=>y===MISSING_HEIGHT?undefined:y);
    };
    return generateEarthChunk(this.project, cx, cz, surface, vector.features, vector.state, foundation,this.localKhufu,roadProbe);
  };
}

/** Directional priority, bounded concurrency and cancellation across world changes. */
export class EarthStream {
  readonly chunks: EarthChunks;
  startRadius = 1;
  private wanted = new Map<string, Job>();
  private running = new Map<string, AbortController>();
  private failures = new Map<string, number>();
  private stopped = false;
  private nextRetry?: ReturnType<typeof setTimeout>;
  private retrying = new Set<string>();
  constructor(project: EarthProject, private load: LoadChunk, private changed: () => void,
    private transferred: () => number = () => 0, private capacity = 280, private concurrency = 3) {
    this.chunks = new EarthChunks(project);
  }
  center(targets: Target[]) {
    if (this.stopped) return;
    const ranked = new Map<string, Job>();
    for (const target of targets) {
      const {cx, cz} = earthChunkAt(target.x, target.z);
      const radius = Math.min(10, Math.max(1, target.radius ?? 4));
      for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
        if (!earthChunkInWorld(this.chunks.project, cx + dx, cz + dz)) continue;
        const key = earthChunkKey(cx + dx, cz + dz);
        const priority = dx * dx + dz * dz - Math.min(2, (dx * (target.dx ?? 0) + dz * (target.dz ?? 0)) * .28);
        if (priority < (ranked.get(key)?.priority ?? Infinity)) ranked.set(key, {cx: cx + dx, cz: cz + dz, key, priority});
      }
    }
    const jobs = [...ranked.values()].sort((a, b) => a.priority - b.priority || a.cz - b.cz || a.cx - b.cx);
    this.wanted = new Map(jobs.slice(0, this.capacity).map(job => [job.key, job]));
    const retain = new Set(this.wanted.keys());
    for (const job of jobs.slice(this.capacity, this.capacity + 32)) retain.add(job.key);
    for (const [key, timer] of this.running) if (!this.wanted.has(key)) timer.abort();
    for (const key of this.failures.keys()) if (!retain.has(key)) this.failures.delete(key);
    this.chunks.unload(retain);
    this.pump();
  }
  async preload(x: number, z: number, radius = 1) {
    const {cx, cz} = earthChunkAt(x, z);
    return this.preloadArea(cx-radius,cz-radius,cx+radius,cz+radius);
  }
  async preloadArea(minCX:number,minCZ:number,maxCX:number,maxCZ:number){
    if(![minCX,minCZ,maxCX,maxCZ].every(Number.isSafeInteger)||minCX>maxCX||minCZ>maxCZ||maxCX-minCX>=21||maxCZ-minCZ>=21||(maxCX-minCX+1)*(maxCZ-minCZ+1)>441)throw Error('Invalid preload footprint');
    const controller = new AbortController();
    const rows: Job[] = [];
    const cx=(minCX+maxCX)/2,cz=(minCZ+maxCZ)/2;
    for(let z=minCZ;z<=maxCZ;z++)for(let x=minCX;x<=maxCX;x++){
      if(earthChunkInWorld(this.chunks.project,x,z))rows.push({cx:x,cz:z,key:earthChunkKey(x,z),priority:(x-cx)**2+(z-cz)**2});
    }
    rows.sort((a, b) => a.priority - b.priority);
    await Promise.all(Array.from({length: this.concurrency}, async () => {
      while (rows.length && !this.stopped) {
        const next = rows.shift()!;
        if (!this.chunks.get(next.cx, next.cz)) {
          const result = await this.load(next.cx, next.cz, controller.signal);
          if (!this.stopped) this.chunks.put(result);
        }
      }
    }));
    this.chunks.bytes = this.transferred();
    this.changed();
  }
  async prepareStart() {
    await this.preload(0,0,1);
    const nearby=walkableEarthSpawn(this.chunks);
    if (nearby) return nearby;
    this.startRadius=3;
    await this.preload(0,0,this.startRadius);
    return findEarthStart(this.chunks);
  }
  retry() {
    this.failures.clear();
    for (const chunk of this.chunks.values()) if(chunk.failures||chunk.status==='failed'||!chunk.sources.some(Boolean)) this.retrying.add(earthChunkKey(chunk.cx,chunk.cz));
    this.pump();
  }
  stop() {
    this.stopped = true;
    clearTimeout(this.nextRetry);
    for (const controller of this.running.values()) controller.abort();
    this.wanted.clear();
    this.chunks.unload(new Set());
  }
  private pump() {
    if (this.stopped) return;
    for (const job of this.wanted.values()) {
      if (this.running.size >= this.concurrency) break;
      if (this.running.has(job.key) || (this.failures.get(job.key) ?? 0) > Date.now()) continue;
      const current = this.chunks.get(job.cx, job.cz);
      if (current && !this.retrying.has(job.key)) continue;
      this.retrying.delete(job.key);
      const controller = new AbortController();
      this.running.set(job.key, controller);
      void this.load(job.cx, job.cz, controller.signal).then(chunk => {
        if (!this.stopped && !controller.signal.aborted && this.wanted.has(job.key)) this.chunks.put(chunk);
      }).catch(() => {
        if (!controller.signal.aborted && !this.stopped) {
          this.failures.set(job.key, Date.now() + 60_000);
          this.nextRetry ??= setTimeout(() => { this.nextRetry = undefined; this.pump(); }, 60_000);
        }
      }).finally(() => {
        this.running.delete(job.key);
        this.pump();
        this.chunks.bytes = this.transferred();
        if (!this.stopped) this.changed();
      });
    }
    this.chunks.pending = this.running.size;
  }
}

export function findEarthStart(chunks:EarthChunks) {
  return walkableEarthSpawn(chunks)??walkableEarthSpawn(chunks,0,0,EARTH_CHUNK*3);
}

export function walkableEarthSpawn(chunks: EarthChunks, x = 0, z = 0, radius = EARTH_CHUNK) {
  let best: {x:number;y:number;z:number;surface2D:true;layered2D:true}|undefined;
  let bestDistance=Infinity;
  const clearGround=(gx:number,gz:number)=>{
    const column=chunks.column(gx,gz);
    if(!column)return undefined;
    const {chunk,index}=column,base=chunk.heights[index];
    if(chunk.building[index]||chunk.track[index]||chunk.water[index]!==MISSING_HEIGHT||
      naturalEarthBlock(chunk,index,gx,base,gz,chunks.project)||naturalEarthBlock(chunk,index,gx,base+1,gz,chunks.project))return undefined;
    return base;
  };

  // Prefer the chosen block, then the closest safe one, not a far-away wide clearing.
  // Search rings incrementally and stop when the next ring cannot be closer.
  for (let ring = 0; ring <= radius && (Math.max(0,ring-.5))**2 <= bestDistance; ring++) {
    for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
      const gx = Math.floor(x) + dx, gz = Math.floor(z) + dz;
      const distance = (gx+.5-x)**2+(gz+.5-z)**2;
      if (distance>=bestDistance) continue;
      const base=clearGround(gx,gz);
      if(base===undefined)continue;
      // Being near a cliff is fine; being trapped with no walkable exit is not.
      if(![[0,1],[1,0],[-1,0],[0,-1]].some(([ox,oz])=>{
        const next=clearGround(gx+ox,gz+oz);
        return next!==undefined&&Math.abs(next-base)<=1;
      }))continue;
      best={x:gx+.5,y:base,z:gz+.5,surface2D:true,layered2D:true};
      bestDistance=distance;
    }
  }
  return best;
}
