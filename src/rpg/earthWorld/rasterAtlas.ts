import { EARTH_CHUNK, earthGeo, inEarthWorld, type EarthProject, type GeoPoint } from './atlas';
import { decodeRGB, NO_DATA, pixelAt } from './providers/gsi.mjs';

const SIZE = 256;
const AREA = SIZE * SIZE;
export const MISSING_HEIGHT = -32768;
const GSI = 'https://cyberjapandata.gsi.go.jp/xyz';
const TERRARIUM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';

const providers = [
  {id: 'dem1a_png', z: 17, label: 'GSI DEM1A', bounds: [24, 122, 47, 154], origin: GSI},
  {id: 'dem5a_png', z: 15, label: 'GSI DEM5A', bounds: [24, 122, 47, 154], origin: GSI},
  {id: 'dem5b_png', z: 15, label: 'GSI DEM5B', bounds: [24, 122, 47, 154], origin: GSI},
  {id: 'dem5c_png', z: 15, label: 'GSI DEM5C', bounds: [24, 122, 47, 154], origin: GSI},
  {id: 'dem_png', z: 14, label: 'GSI DEM10B', bounds: [24, 122, 47, 154], origin: GSI},
  {id: 'terrarium', z: 12, label: 'Mapzen Terrain', origin: TERRARIUM},
] as const;
export const EARTH_ELEVATION_SOURCES = providers.map(p => p.label);
type Provider = typeof providers[number];
type RasterCache = {
  read: (key: string) => Promise<Int32Array | undefined>;
  write: (key: string, data: Int32Array) => Promise<unknown>;
};
export type ElevationResult = {heights: Int16Array; sources: Uint8Array; failures: number};

export async function readBoundedBytes(stream: ReadableStream<Uint8Array>, max: number) {
  const reader = stream.getReader();
  const pieces: Uint8Array<ArrayBufferLike>[] = [];
  let length = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) throw new RangeError('Earth data exceeds the transfer limit');
      pieces.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const piece of pieces) { result.set(piece, offset); offset += piece.length; }
  return result;
}

const paeth = (left: number, up: number, northwest: number) => {
  const estimate = left + up - northwest;
  const dl = Math.abs(estimate - left), du = Math.abs(estimate - up), dn = Math.abs(estimate - northwest);
  return dl <= du && dl <= dn ? left : du <= dn ? up : northwest;
};

/** Decode the sample values without browser colour management or Canvas access. */
export async function decodeAtlasRaster(bytes: Uint8Array<ArrayBuffer>, terrarium = false) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 33 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a ||
      view.getUint32(16) !== SIZE || view.getUint32(20) !== SIZE || bytes[24] !== 8 || bytes[28]) {
    throw new Error('Unsupported elevation PNG');
  }
  const color = bytes[25];
  const channels = color === 2 ? 3 : color === 6 ? 4 : color === 3 ? 1 : 0;
  if (!channels) throw new Error('Unsupported elevation PNG colour type');
  const compressed: Uint8Array<ArrayBuffer>[] = [];
  let palette: Uint8Array | undefined, opacity: Uint8Array | undefined;
  for (let start = 8; start + 12 <= bytes.length;) {
    const size = view.getUint32(start), type = view.getUint32(start + 4);
    const end = start + 8 + size;
    if (end + 4 > bytes.length) throw new Error('Incomplete elevation PNG');
    if (type === 0x49444154) compressed.push(bytes.subarray(start + 8, end));
    if (type === 0x504c5445) palette = bytes.subarray(start + 8, end);
    if (type === 0x74524e53) opacity = bytes.subarray(start + 8, end);
    if (type === 0x49454e44) break;
    start = end + 4;
  }
  if (!compressed.length || (color === 3 && !palette)) throw new Error('Incomplete elevation PNG');
  const stride = SIZE * channels;
  const raw = await readBoundedBytes(new Blob(compressed).stream().pipeThrough(new DecompressionStream('deflate')), (stride + 1) * SIZE);
  if (raw.length !== (stride + 1) * SIZE) throw new Error('Invalid elevation scanlines');
  const pixels = new Uint8Array(stride * SIZE);
  const result = new Int32Array(AREA);
  for (let row = 0; row < SIZE; row++) {
    const input = row * (stride + 1), output = row * stride;
    const filter = raw[input];
    if (filter > 4) throw new Error('Invalid elevation PNG filter');
    for (let col = 0; col < stride; col++) {
      const left = col >= channels ? pixels[output + col - channels] : 0;
      const up = row ? pixels[output + col - stride] : 0;
      const northwest = row && col >= channels ? pixels[output + col - stride - channels] : 0;
      const offset = filter === 1 ? left : filter === 2 ? up : filter === 3 ? (left + up) >> 1 :
        filter === 4 ? paeth(left, up, northwest) : 0;
      pixels[output + col] = raw[input + col + 1] + offset;
    }
  }
  for (let i = 0; i < AREA; i++) {
    const p = i * channels;
    const index = pixels[p];
    const rgb = color === 3 ? palette! : pixels;
    const offset = color === 3 ? index * 3 : p;
    if (offset + 2 >= rgb.length || (color === 6 && pixels[p + 3] !== 255) || (color === 3 && (opacity?.[index] ?? 255) !== 255)) {
      result[i] = NO_DATA;
      continue;
    }
    const [r, g, b] = [rgb[offset], rgb[offset + 1], rgb[offset + 2]];
    result[i] = terrarium ? Math.round((r * 256 + g + b / 256 - 32768) * 100) : decodeRGB(r, g, b);
  }
  return result;
}

type Tile = {data?: Int32Array; error?: boolean};
type Address = {key: string; x: number; y: number; index: number};

function address(provider: Provider, x: number, y: number): Address {
  const span = SIZE * 2 ** provider.z;
  x = (x + span) % span;
  y = Math.max(0, Math.min(span - 1, y));
  const tx = Math.floor(x / SIZE), ty = Math.floor(y / SIZE);
  return {key: `${provider.id}:${provider.z}:${tx},${ty}`, x: tx, y: ty, index: (y % SIZE) * SIZE + x % SIZE};
}

function covers(provider: Provider, {lat, lon}: GeoPoint) {
  if (!('bounds' in provider)) return true;
  const [south, west, north, east] = provider.bounds;
  return south <= lat && lat <= north && west <= lon && lon <= east;
}

export class EarthRasterSource {
  private entries = new Map<string, {tile: Promise<Tile>; expiry: number}>();
  private fetches = 0;
  private queued: (() => void)[] = [];
  bytes = 0;
  cachedTiles = 0;
  private release() {
    const next = this.queued.shift();
    if (next) next();
    else this.fetches--;
  }
  retry() {
    for (const [key, entry] of this.entries) if (entry.expiry !== Infinity) this.entries.delete(key);
  }
  constructor(private stop: AbortSignal, readonly offline = false, private cache?: RasterCache, private fetcher:typeof fetch = (input,options)=>fetch(input,options)) {}

  private async get(provider: Provider, tile: Address) {
    const previous = this.entries.get(tile.key);
    if (previous && previous.expiry > Date.now()) {
      this.entries.delete(tile.key);
      this.entries.set(tile.key, previous);
      return previous.tile;
    }
    const pending = this.read(provider, tile);
    const result = {tile: pending, expiry: Infinity};
    this.entries.set(tile.key, result);
    void pending.then(outcome => {
      if (!outcome.data) result.expiry = Date.now() + (outcome.error ? 60_000 : 300_000);
      while (this.entries.size > 96) this.entries.delete(this.entries.keys().next().value!);
    });
    return pending;
  }

  private async read(provider: Provider, {key, x, y}: Address): Promise<Tile> {
    const existing = await this.cache?.read(key).catch(() => undefined);
    if (existing) { this.cachedTiles++; return {data: existing}; }
    if (this.offline || this.stop.aborted) return {};
    if (this.fetches >= 3) await new Promise<void>(resolve => this.queued.push(resolve));
    else this.fetches++;
    if (this.stop.aborted) { this.release(); return {}; }
    const controller = new AbortController();
    const abort = () => controller.abort();
    this.stop.addEventListener('abort', abort, {once: true});
    const timer = setTimeout(abort, 12_000);
    try {
      const layer = provider.id === 'terrarium' ? provider.origin : `${provider.origin}/${provider.id}`;
      const response = await this.fetcher(`${layer}/${provider.z}/${x}/${y}.png`, {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect:'error',
      });
      if (response.status === 404 || response.status === 410) return {};
      if (!response.ok || !response.body) return {error: true};
      const bytes = await readBoundedBytes(response.body, 1024 * 1024);
      this.bytes += bytes.byteLength;
      const data = await decodeAtlasRaster(bytes, provider.id === 'terrarium');
      await this.cache?.write(key, data).catch(() => {});
      return {data};
    } catch {
      return {error: true};
    } finally {
      this.stop.removeEventListener('abort', abort);
      clearTimeout(timer);
      this.release();
    }
  }

  async sample(project: EarthProject, cx: number, cz: number, signal: AbortSignal): Promise<ElevationResult> {
    const cells = Array.from({length: EARTH_CHUNK ** 2}, (_, index) => {
      const x = cx * EARTH_CHUNK + index % EARTH_CHUNK + .5;
      const z = cz * EARTH_CHUNK + Math.floor(index / EARTH_CHUNK) + .5;
      return inEarthWorld(project, x, z) ? earthGeo(project, {x, z}) : undefined;
    });
    return this.samplePoints(project, cells, signal);
  }

  async samplePoints(project: EarthProject, cells: (GeoPoint|undefined)[], signal: AbortSignal, distant=false): Promise<ElevationResult> {
    const heights = new Int16Array(cells.length).fill(MISSING_HEIGHT);
    const sources = new Uint8Array(cells.length);
    const start = distant || project.quality === 'light' ? 4 : project.quality === 'standard' ? 1 : 0;
    let failures = 0;
    for (let id = start; id < providers.length; id++) {
      signal.throwIfAborted();
      const provider = providers[id];
      const requested = new Map<string, Promise<Tile>>();
      const samples = cells.flatMap((cell, index) => {
        if (!cell || sources[index] || !covers(provider, cell)) return [];
        const pixel = pixelAt(cell.lat, cell.lon, provider.z);
        // Raster pixels represent elevations at pixel centres.
        const px = pixel.x - .5, py = pixel.y - .5;
        const x = Math.floor(px), y = Math.floor(py);
        const corners = [address(provider, x, y), address(provider, x + 1, y),
          address(provider, x, y + 1), address(provider, x + 1, y + 1)];
        for (const corner of corners) if (!requested.has(corner.key)) requested.set(corner.key, this.get(provider, corner));
        return [{index, corners, u: px - x, v: py - y}];
      });
      const tiles = new Map<string, Tile>();
      await Promise.all([...requested].map(async ([key, promise]) => {
        const tile = await promise;
        tiles.set(key, tile);
        if (tile.error) failures++;
      }));
      signal.throwIfAborted();
      for (const {index, corners, u, v} of samples) {
        const [a, b, c, d] = corners.map(corner => tiles.get(corner.key)?.data?.[corner.index] ?? NO_DATA);
        if ([a, b, c, d].some(n => n === NO_DATA)) continue;
        const h = Math.round(((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 100) - project.datum;
        if (h <= MISSING_HEIGHT || h > 32767) continue;
        heights[index] = h;
        sources[index] = id + 1;
      }
      if (cells.every((cell, index) => !cell || sources[index])) break;
    }
    return {heights, sources, failures};
  }

  /** Sample on a dense enough geographic grid to cache every intersecting source tile. */
  async downloadArea(project: EarthProject, metres: 1000|4000, signal: AbortSignal, progress:(n:number,total:number)=>void) {
    const half=metres/2;
    const stride=metres===1000?64:128;
    const columns=Math.ceil(metres/stride)+1;
    let completed=0, known=0;
    for(let r=0;r<columns;r++){
      signal.throwIfAborted();
      const z=Math.min(half-.01,r*stride-half);
      const cells=Array.from({length:columns},(_,c)=>earthGeo(project,{x:Math.min(half-.01,c*stride-half),z}));
      const row=await this.samplePoints(project,cells,signal,metres===4000);
      known+=row.sources.filter(Boolean).length;
      progress(++completed,columns);
    }
    return {known,total:columns**2};
  }

}
