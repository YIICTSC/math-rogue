import {streetPointsOf,withStreetPoints} from './streetDetails';
import {earthJunctionHalo} from './expresswayGrades';
import {earthBridgeProfileHalo} from './roadBridgeApproach';
import { EARTH_CHUNK, earthGeo, earthXY, type EarthPoint, type EarthProject, type GeoPoint } from './atlas';
import { readBoundedBytes } from './rasterAtlas';
import type { EarthVectorTiles } from './vectorTiles';

export const EARTH_VECTOR_PATH = 'earth-world/kanto-v1';
export const EARTH_VECTOR_LIMIT = 32 * 1024 * 1024;
const BIN = 128;
const MAX_PACK_BYTES = 8 * 1024 * 1024;
export type Bounds = readonly [number, number, number, number];
type VectorKind = 'building' | 'road' | 'rail' | 'water' | 'coast' | 'land' | 'parking' | 'platform';
const kinds = new Set<VectorKind>(['building', 'road', 'rail', 'water', 'coast', 'land', 'parking', 'platform']);
type Tags = Record<string, string | number | boolean | undefined>;
type VectorPoint = EarthPoint & {height?:number};
type Region = {
  id: string; bounds: Bounds; center: [number, number]; file: string; bytes: number; sha256: string;
  rawBytes?: number; rawSha256?: string;
  counts: Partial<Record<VectorKind, number>>;
};
export type VectorManifest = {version: 1; source: {name: string; updated: string; copyright: string}; regions: Region[]};
type PackCache = {read: (key: string) => Promise<ArrayBuffer | undefined>; write: (key: string, data: ArrayBuffer) => Promise<unknown>};
type Polygon = {type: 'area'; kind: VectorKind; id: number; rings: VectorPoint[][]; bounds: Bounds; tags: Tags};
type Segment = {type: 'line'; kind: VectorKind; id: number; a: EarthPoint; b: EarthPoint; bounds: Bounds; tags: Tags};
export type VectorShape = Polygon | Segment;

export const EARTH_DEMOS = [
  {id:'tomisato', ja:'富里市役所', en:'Tomisato City Hall', hi:'とみさとしやくしょ', lat:35.72680876, lon:140.34310815},
  {id:'narita', ja:'成田駅', en:'Narita Station', hi:'なりたえき', lat:35.77734, lon:140.31468},
  {id:'yokohama', ja:'横浜・みなとみらい', en:'Yokohama waterfront', hi:'よこはま・みなとみらい', lat:35.45522, lon:139.63279},
  {id:'tsukuba', ja:'筑波山', en:'Mount Tsukuba', hi:'つくばさん', lat:36.22533, lon:140.10104},
  {id:'kujukuri', ja:'九十九里浜', en:'Kujukuri Beach', hi:'くじゅうくりはま', lat:35.51670, lon:140.44230},
] as const;

const intersects = (a: Bounds, b: Bounds) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const contains = ([west, south, east, north]: Bounds, p: GeoPoint) => p.lon >= west && p.lon <= east && p.lat >= south && p.lat <= north;
const finiteBounds = (value: unknown): value is Bounds => Array.isArray(value) && value.length === 4 && value.every(Number.isFinite);

export function readVectorManifest(raw: unknown): VectorManifest {
  const input = raw as VectorManifest;
  if (input?.version !== 1 || typeof input.source?.name !== 'string' || !Array.isArray(input.regions) ||
    input.regions.length > 1024) throw new Error('Invalid Earth vector index');
  for (const r of input.regions) {
    if (!/^[a-z0-9-]+$/.test(r.id) || r.file !== `${r.id}.geojson.gz` || !finiteBounds(r.bounds) ||
      !Array.isArray(r.center) || r.center.length !== 2 || !r.center.every(Number.isFinite) ||
      !Number.isInteger(r.bytes) || r.bytes < 1 || r.bytes > MAX_PACK_BYTES || !/^[a-f0-9]{64}$/.test(r.sha256) ||
      ((r.rawBytes!==undefined||r.rawSha256!==undefined)&&
        (typeof r.rawBytes!=='number'||!Number.isInteger(r.rawBytes)||r.rawBytes<1||r.rawBytes>EARTH_VECTOR_LIMIT||!/^[a-f0-9]{64}$/.test(r.rawSha256??'')))) {
      throw new Error('Invalid Earth vector region');
    }
  }
  return input;
}

export function closestVectorRegion(manifest: VectorManifest, point: GeoPoint) {
  let best: Region | undefined, distance = Infinity;
  for (const region of manifest.regions) {
    if (!contains(region.bounds, point)) continue;
    const delta = (region.center[0] - point.lat) ** 2 + (region.center[1] - point.lon) ** 2;
    if (delta < distance) { best = region; distance = delta; }
  }
  return best;
}

function inferKind(tags: Tags, polygon: boolean): VectorKind | undefined {
  if (kinds.has(tags.kind as VectorKind)) return tags.kind as VectorKind;
  if (polygon && (tags.building && tags.building !== 'no' || tags.measuredHeight || tags['bldg:measuredHeight'])) return 'building';
  if (tags.railway === 'platform') return 'platform';
  if (tags.railway) return 'rail';
  if (tags.natural === 'coastline') return 'coast';
  if (tags.natural === 'water' || tags.waterway || tags.water) return 'water';
  if (tags.amenity === 'parking') return 'parking';
  if (tags.highway) return 'road';
  if (tags.landuse || tags.leisure || tags.natural) return 'land';
  return undefined;
}

function boundsOf(points: EarthPoint[]): Bounds {
  let left = Infinity, front = Infinity, right = -Infinity, back = -Infinity;
  for (const {x, z} of points) { left = Math.min(left, x); front = Math.min(front, z); right = Math.max(right, x); back = Math.max(back, z); }
  return [left, front, right, back];
}

export class VectorIndex {
  private bins = new Map<string, VectorShape[]>();
  private large: VectorShape[] = [];
  readonly counts: Partial<Record<VectorKind, number>> = {};
  constructor(project: EarthProject, json: unknown) {
    const raw = json as {type?: string; features?: Array<{geometry?: {type: string; coordinates: unknown}; properties?: Tags}>};
    if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features) || raw.features.length > 100_000) throw new Error('Invalid geographic feature collection');
    let vertices = 0;
    const line = (value: unknown): VectorPoint[] => {
      if (!Array.isArray(value) || value.length < 2 || value.length > 20000) throw new Error('Invalid geographic path');
      return value.map(p => {
        if (++vertices > 1_200_000 || !Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) ||
          Math.abs(p[0]) > 180 || Math.abs(p[1]) > 85) throw new Error('Invalid geographic coordinate');
        const point=earthXY(project, {lat: p[1], lon: p[0]});
        return Number.isFinite(p[2])&&Math.abs(p[2])<=15000?{...point,height:p[2]}:point;
      });
    };
    let id = 0;
    for (const feature of raw.features) {
      if (!feature || !feature.geometry) continue;
      const {type, coordinates} = feature.geometry;
      const area = type === 'Polygon' || type === 'MultiPolygon';
      const tags = feature.properties ?? {};
      const kind = inferKind(tags, area);
      if (!kind) continue;
      const paths = (type === 'Polygon' || type === 'LineString' ? [coordinates] :
        type === 'MultiLineString' || type === 'MultiPolygon' ? coordinates : []) as unknown[];
      if (!Array.isArray(paths)) throw new Error('Invalid geographic geometry');
      if (paths.length) this.counts[kind] = (this.counts[kind] ?? 0) + 1;
      for (const path of paths) {
        if (area) {
          if (!Array.isArray(path) || !path.length) throw new Error('Invalid geographic polygon');
          const rings = path.map(line);
          this.add({type: 'area', kind, tags, id: ++id, rings, bounds: boundsOf(rings[0])});
        } else {
          const points = line(path);
          for (let i = 1; i < points.length; i++) {
            const a = points[i - 1], b = points[i];
            this.add({type: 'line', kind, tags, id: ++id, a, b, bounds: boundsOf([a, b])});
          }
        }
      }
    }
  }
  private add(shape: VectorShape) {
    const [l, f, r, b] = shape.bounds.map(n => Math.floor(n / BIN));
    if ((r - l + 1) * (b - f + 1) > 256) { this.large.push(shape); return; }
    for (let z = f; z <= b; z++) for (let x = l; x <= r; x++) {
      const key = `${x},${z}`;
      const rows = this.bins.get(key) ?? [];
      rows.push(shape);
      this.bins.set(key, rows);
    }
  }
  query(bounds: Bounds, kind?:VectorKind) {
    const [l, f, r, b] = bounds.map(n => Math.floor(n / BIN));
    const found = new Set<VectorShape>();
    for (const shape of this.large) if ((!kind||shape.kind===kind)&&intersects(shape.bounds, bounds)) found.add(shape);
    for (let z = f; z <= b; z++) for (let x = l; x <= r; x++) {
      for (const shape of this.bins.get(`${x},${z}`) ?? []) if ((!kind||shape.kind===kind)&&intersects(shape.bounds, bounds)) found.add(shape);
    }
    return [...found].sort((a, b) => a.id - b.id);
  }
}

async function verifyPack(region: Region, bytes: Uint8Array<ArrayBuffer>) {
  // Some hosts declare Content-Encoding: gzip for .geojson.gz. Fetch
  // then returns the decoded body. Verify the exact representation received.
  const packed=bytes[0]===0x1f&&bytes[1]===0x8b;
  if (bytes.byteLength !== (packed?region.bytes:region.rawBytes)) throw new Error('Incomplete Earth vector pack');
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  if (Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('') !== (packed?region.sha256:region.rawSha256)) {
    throw new Error('Earth vector pack failed validation');
  }
}

export class EarthVectorSource {
  private index?: Promise<VectorManifest>;
  private loaded = new Map<string, Promise<VectorIndex>>();
  private packBytes = 0;
  constructor(private project: EarthProject,
    private fetchAsset: (path: string, limit: number) => Promise<Uint8Array<ArrayBuffer>>,
    private cache?: PackCache, private offline = false, private imports?: VectorIndex, private tiles?: EarthVectorTiles, private streamOnly = false) {}

  get bytes() {return this.packBytes+(this.tiles?.bytes??0);}

  manifest() {
    return this.index ??= (async () => {
      const cacheKey = EARTH_VECTOR_PATH + '/manifest.json';
      const indexKey=cacheKey+':with-raw-digests';
      const cached = await this.cache?.read(indexKey).catch(() => undefined);
      const legacy = !cached&&await this.cache?.read(cacheKey).catch(() => undefined);
      if(this.offline&&legacy)return readVectorManifest(JSON.parse(new TextDecoder().decode(legacy)));
      const data = cached ? new Uint8Array(cached) : await this.fetchAsset(cacheKey, 512 * 1024).catch(error=>{
        if(legacy)return new Uint8Array(legacy);
        throw error;
      });
      const manifest = readVectorManifest(JSON.parse(new TextDecoder().decode(data)));
      if (!cached&&manifest.regions.every(region=>region.rawSha256)) {
        this.packBytes += data.length;
        await this.cache?.write(indexKey, data.buffer).catch(() => {});
      }
      return manifest;
    })();
  }

  retry() { this.index = undefined; this.tiles?.retry(); }

  private async load(region: Region) {
    const file = `${EARTH_VECTOR_PATH}/${region.file}`;
    const key = `${file}:${region.sha256}`;
    const cached = await this.cache?.read(key).catch(() => undefined);
    let data = cached ? new Uint8Array(cached) : undefined;
    if (data) {
      try { await verifyPack(region, data); }
      catch { data = undefined; }
    }
    if (!data) {
      if (this.offline) throw new Error('Vector pack missing from offline storage');
      data = await this.fetchAsset(file, Math.max(MAX_PACK_BYTES,region.rawBytes??0));
      this.packBytes += data.length;
      await verifyPack(region, data);
      await this.cache?.write(key, data.buffer).catch(() => {});
    }
    const raw = data[0]===0x1f&&data[1]===0x8b
      ? await readBoundedBytes(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),EARTH_VECTOR_LIMIT)
      : data;
    return new VectorIndex(this.project, JSON.parse(new TextDecoder().decode(raw)));
  }

  private pack(region:Region) {
    let data = this.loaded.get(region.id);
    if (!data) {
      data = this.load(region).catch(error=>{this.loaded.delete(region.id);throw error;});
      this.loaded.set(region.id, data);
      if (this.loaded.size > 3) this.loaded.delete(this.loaded.keys().next().value!);
    }
    return data;
  }

  async cacheArea(metres:number,signal:AbortSignal) {
    const manifest=this.streamOnly?undefined:await this.manifest().catch(()=>undefined);
    const region=manifest&&closestVectorRegion(manifest,this.project);
    const distance=metres/2+32;
    if (region) {
      const complete=[[-distance,-distance],[-distance,distance],[distance,-distance],[distance,distance]].every(([x,z])=>{
        const point=earthGeo(this.project,{x,z});
        return point&&contains(region.bounds,point);
      });
      if (await this.pack(region).then(()=>complete,()=>false)) return {pack:true,tiles:0};
    }
    return {pack:false,tiles:(this.streamOnly||this.project.vectorVersion)?await this.tiles?.downloadArea(metres,signal)??0:0};
  }

  async chunk(cx: number, cz: number) {
    const x = cx * EARTH_CHUNK, z = cz * EARTH_CHUNK;
    const center = earthGeo(this.project, {x: x + 8, z: z + 8});
    const scope=(halo:number):Bounds=>[x-halo,z-halo,x+EARTH_CHUNK+halo,z+EARTH_CHUNK+halo];
    const bounds=scope(32);
    // Only chunks near mapped bridges need full-span context.
    const extend=(shapes:VectorShape[])=>this.project.designVersion===1?Math.max(earthBridgeProfileHalo(shapes,scope(16)),earthJunctionHalo(shapes,scope(16))):0;
    const imports = this.imports?.query(bounds) ?? [];
    if (!center) return {state: 'unmapped' as const, features: imports};
    let failed = false;
    let region: Region|undefined;
    try {
      region = this.streamOnly&&!this.offline?undefined:closestVectorRegion(await this.manifest(),center);
      if (region) {
        const index=await this.pack(region);
        const ordinary=index.query(bounds);
        const halo=extend(ordinary);
        return {state:'ready' as const,features:[...new Set([...(halo?index.query(scope(halo)):ordinary),
          ...index.query([x-320,z-320,x+336,z+336],'coast')]),...imports],region};
      }
    } catch {
      failed=true;
    }
    const initial=(this.streamOnly||this.project.vectorVersion)?await this.tiles?.chunk(bounds).catch(()=>({state:'failed' as const,features:[]})):undefined;
    const halo=initial?.state==='ready'?extend(initial.features):0;
    const extended=halo?await this.tiles?.chunk(scope(halo)).catch(()=>undefined):undefined;
    const streamed=extended?.state==='ready'?extended:initial;
    if (streamed?.state==='ready') return {state:'ready' as const,features:withStreetPoints([...streamed.features,...imports],streetPointsOf(streamed.features))};
    if (failed||streamed?.state==='failed') return {state:'failed' as const,features:withStreetPoints([...streamed?.features??[],...imports],streamed?streetPointsOf(streamed.features):[]),region};
    return {state:imports.length?'imported' as const:'unmapped' as const,features:imports};
  }
}
