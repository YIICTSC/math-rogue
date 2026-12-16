import {readBoundedBytes} from './rasterAtlas';
import {EARTH_VECTOR_VERSION} from './atlas';

export const EARTH_VECTOR_ARCHIVE = `https://download.versatiles.org/osm-vector/osm-vector.${EARTH_VECTOR_VERSION}.versatiles`;
export const EARTH_VECTOR_ZOOM = 14;
export const MAX_EARTH_VECTOR_TILE = 2 * 1024 ** 2;
export type VectorTilePosition = {x: number; y: number};
export type DecodeBrotli = (bytes: Uint8Array<ArrayBuffer>, limit: number) => Promise<Uint8Array<ArrayBuffer>>;

const MAGIC = 'versatiles_v02';
const HEADER_BYTES = 66;
const BLOCK_ENTRY_BYTES = 33;
const TILE_ENTRY_BYTES = 12;
const DIRECTORY_LIMIT = 768 * 1024;
const TILE_INDEX_LIMIT = 256 ** 2 * TILE_ENTRY_BYTES;
const RANGE_TIMEOUT = 12_000;
const RANGE_CONCURRENCY = 3;

type BlockRange = {offset:number; tileBytes:number; indexBytes:number; x:number; y:number; width:number; height:number};
const offsetAt = (view:DataView, at:number) => {
  const value = Number(view.getBigUint64(at));
  if (!Number.isSafeInteger(value)) throw new Error('Invalid Earth archive offset');
  return value;
};

/** Read the directory and requested tiles from the downloadable snapshot using HTTP ranges. */
export class EarthVectorArchive {
  bytes = 0;
  private fileSize?: number;
  private directory?: Promise<Map<string, BlockRange>>;
  private indices = new Map<BlockRange, Promise<DataView>>();
  private active = 0;
  private waiting: Array<() => void> = [];
  private retryAfter = 0;

  constructor(private decode:DecodeBrotli, private stop:AbortSignal,
    private fetcher:typeof fetch = (input,init) => fetch(input,init)) {}

  private async range(offset:number, length:number, max:number) {
    const end = offset + length - 1;
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(end) || offset < 0 || !Number.isInteger(length) ||
      length < 1 || length > max || (this.fileSize !== undefined && end >= this.fileSize)) throw new Error('Invalid Earth archive range');
    if (this.active < RANGE_CONCURRENCY) this.active++;
    else await new Promise<void>(resolve => this.waiting.push(resolve));
    try {
      this.stop.throwIfAborted();
      if (Date.now() < this.retryAfter) throw new Error('Earth archive retry deferred');
      const response = await this.fetcher(EARTH_VECTOR_ARCHIVE, {
        headers:{Range:`bytes=${offset}-${end}`}, credentials:'omit', redirect:'error',
        signal:AbortSignal.any([this.stop,AbortSignal.timeout(RANGE_TIMEOUT)]),
      });
      if (response.status === 429 || response.status === 503) {
        const retry = response.headers.get('retry-after');
        const delay = retry && /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry ?? '') - Date.now();
        this.retryAfter = Date.now() + (delay > 0 && Number.isFinite(delay) ? delay : 60_000);
      }
      const match = response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
      const total = Number(match?.[3]);
      if (response.status !== 206 || !response.body || Number(match?.[1]) !== offset || Number(match?.[2]) !== end ||
        !Number.isSafeInteger(total) || total <= end || (this.fileSize !== undefined && total !== this.fileSize)) {
        void response.body?.cancel().catch(() => {});
        throw new Error('Earth archive did not return the requested range');
      }
      this.fileSize = total;
      const data = await readBoundedBytes(response.body,length);
      if (data.byteLength !== length) throw new Error('Incomplete Earth archive range');
      this.bytes += length;
      return data;
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }

  private async readDirectory() {
    const header = await this.range(0, HEADER_BYTES, HEADER_BYTES);
    if (new TextDecoder().decode(header.subarray(0,14)) !== MAGIC || header[14] !== 32 || header[15] !== 2 ||
      header[16] > EARTH_VECTOR_ZOOM || header[17] < EARTH_VECTOR_ZOOM) throw new Error('Unsupported Earth archive format');
    const view = new DataView(header.buffer);
    const compressed = await this.range(offsetAt(view,50),offsetAt(view,58),DIRECTORY_LIMIT);
    const raw = await this.decode(compressed,DIRECTORY_LIMIT);
    if (raw.length % BLOCK_ENTRY_BYTES !== 0) throw new Error('Incomplete Earth archive directory');
    const entries = new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    const blocks = new Map<string,BlockRange>();
    for (let row=0;row<raw.length;row+=BLOCK_ENTRY_BYTES) {
      if (entries.getUint8(row) !== EARTH_VECTOR_ZOOM) continue;
      const key = `${entries.getUint32(row+1)},${entries.getUint32(row+5)}`;
      const x = entries.getUint8(row+9), y = entries.getUint8(row+10);
      const width = entries.getUint8(row+11)-x+1, height = entries.getUint8(row+12)-y+1;
      const indexBytes = entries.getUint32(row+29);
      if (blocks.has(key) || width < 1 || height < 1 || !indexBytes || indexBytes > TILE_INDEX_LIMIT) throw new Error('Invalid Earth archive block');
      blocks.set(key,{x,y,width,height,offset:offsetAt(entries,row+13),tileBytes:offsetAt(entries,row+21),indexBytes});
    }
    return blocks;
  }

  private index(block:BlockRange) {
    let pending = this.indices.get(block);
    if (pending) this.indices.delete(block);
    else pending = (async () => {
      const size = block.width * block.height * TILE_ENTRY_BYTES;
      const raw = await this.decode(await this.range(block.offset+block.tileBytes,block.indexBytes,TILE_INDEX_LIMIT),size);
      if (raw.length !== size) throw new Error('Invalid Earth archive tile index');
      return new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    })().catch(error => {this.indices.delete(block);throw error;});
    this.indices.set(block,pending);
    if (this.indices.size > 8) this.indices.delete(this.indices.keys().next().value!);
    return pending;
  }

  async tile({x,y}:VectorTilePosition) {
    const max = 2 ** EARTH_VECTOR_ZOOM;
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= max || y < 0 || y >= max) return undefined;
    this.directory ??= this.readDirectory().catch(error => {this.directory=undefined;throw error;});
    const block = (await this.directory).get(`${x>>8},${y>>8}`);
    if (!block) return undefined;
    const col = (x&255)-block.x, row = (y&255)-block.y;
    if (col<0 || col>=block.width || row<0 || row>=block.height) return undefined;
    const index = await this.index(block), entry = (row*block.width+col)*TILE_ENTRY_BYTES;
    const length = index.getUint32(entry+8);
    if (!length) return undefined;
    const offset = offsetAt(index,entry);
    if (offset+length>block.tileBytes) throw new Error('Earth tile is outside its archive block');
    return this.range(block.offset+offset,length,MAX_EARTH_VECTOR_TILE);
  }
}
