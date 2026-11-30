const DB = 'learning-rogue-earth-atlas';
const RASTERS = 'rasters';
const VECTOR_PACKS = 'vectors';
const VECTOR_TILES = 'vector-tiles';
const STORAGE_KEY = 'rpg-earth-atlas-cache-budget';
const MIB = 1024 ** 2;
export const EARTH_CACHE_PRESETS = [512 * MIB, 2 * 1024 * MIB, 5 * 1024 * MIB, 10 * 1024 * MIB, 20 * 1024 * MIB];
export const RASTER_BYTES = 256 * 256 * 4;

type RasterRecord = {key: string; value: Int32Array; touched: number};
type VectorRecord = {key:string; value:ArrayBuffer; touched:number};

export function earthCacheBudget() {
  try {
    const configured = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isSafeInteger(configured) && configured >= RASTER_BYTES && configured <= EARTH_CACHE_PRESETS[4]) return configured;
  } catch { /* Browsers can disable storage for a document. */ }
  return EARTH_CACHE_PRESETS[0];
}

export function setEarthCacheBudget(bytes: number) {
  if (!Number.isSafeInteger(bytes) || bytes < RASTER_BYTES || bytes > EARTH_CACHE_PRESETS[4]) throw new RangeError('Invalid cache budget');
  localStorage.setItem(STORAGE_KEY, String(bytes));
}

export async function usableEarthCacheBudget() {
  const configured = earthCacheBudget();
  try {
    const {quota, usage} = await navigator.storage.estimate();
    if (quota !== undefined && usage !== undefined) {
      const free = Math.max(0, quota - usage);
      const stored = await atlasRasterStats();
      return Math.max(0, Math.min(configured, stored.bytes + Math.floor(free * .9)));
    }
  } catch { /* Storage estimates are unavailable on some native WebViews. */ }
  return configured;
}

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 2);
    request.onupgradeneeded = event => {
      if (event.oldVersion === 0) {
        request.result.createObjectStore(RASTERS, {keyPath: 'key'}).createIndex('touched', 'touched');
        request.result.createObjectStore(VECTOR_PACKS);
      }
      request.result.createObjectStore(VECTOR_TILES,{keyPath:'key'}).createIndex('touched','touched');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Earth cache is blocked'));
  });
}

async function transaction<T>(storeName: string, mode: IDBTransactionMode, work: (store: IDBObjectStore, done: (value: T) => void) => void) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let result: T;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error ?? new Error('Earth cache transaction aborted'));
      work(tx.objectStore(storeName), value => { result = value; });
    });
  } finally { db.close(); }
}

export function readAtlasRaster(key: string) {
  return transaction<Int32Array | undefined>(RASTERS, 'readwrite', (store, done) => {
    const request = store.get(key);
    request.onsuccess = () => {
      const row = request.result as RasterRecord | undefined;
      if (row?.value instanceof Int32Array && row.value.byteLength === RASTER_BYTES) {
        store.put({...row, touched: Date.now()});
        done(row.value);
      } else {
        if (row) store.delete(key);
        done(undefined);
      }
    };
  });
}

export function writeAtlasRaster(key: string, value: Int32Array, budget: number) {
  if (value.byteLength !== RASTER_BYTES || !Number.isFinite(budget) || budget < RASTER_BYTES) return Promise.resolve(false);
  return writeRecent(RASTERS,key,value,Math.floor(budget/RASTER_BYTES));
}

function writeRecent(name:string,key:string,value:Int32Array|ArrayBuffer,limit:number) {
  if (limit < 1) return Promise.resolve(false);
  return transaction<boolean>(name, 'readwrite', (store, done) => {
    const total = store.count();
    const current = store.getKey(key);
    current.onsuccess = () => {
      let remove = total.result + Number(current.result === undefined) - limit;
      const write = () => {
        store.put({key, value, touched: Date.now()} satisfies RasterRecord|VectorRecord);
        done(true);
      };
      if (remove <= 0) { write(); return; }
      const cursor = store.index('touched').openKeyCursor();
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row || remove <= 0) { write(); return; }
        if (row.primaryKey !== key) {
          store.delete(row.primaryKey);
          remove--;
        }
        row.continue();
      };
    };
  });
}

export function atlasRasterStats() {
  return transaction<{count: number; bytes: number}>(RASTERS, 'readonly', (store, done) => {
    const request = store.count();
    request.onsuccess = () => done({count: request.result, bytes: request.result * RASTER_BYTES});
  });
}

export async function clearAtlasCache() {
  // Saves and player edits are stored in the RPG database, outside these stores.
  await Promise.all([RASTERS, VECTOR_PACKS, VECTOR_TILES].map(name => transaction<void>(name, 'readwrite', (store, done) => {
    store.clear();
    done(undefined);
  })));
}

export const readVectorPack = (key: string) =>
  transaction<ArrayBuffer | undefined>(VECTOR_PACKS, 'readonly', (store, done) => {
    const request = store.get(key);
    request.onsuccess = () => done(request.result instanceof ArrayBuffer ? request.result : undefined);
  });

export const writeVectorPack = (key: string, payload: ArrayBuffer) =>
  transaction<void>(VECTOR_PACKS, 'readwrite', (store, done) => {
    store.put(payload, key);
    done(undefined);
  });

export function readAtlasVectorTile(key:string) {
  return transaction<ArrayBuffer|undefined>(VECTOR_TILES,'readwrite',(store,done)=>{
    const request=store.get(key);
    request.onsuccess=()=>{
      const row=request.result as VectorRecord|undefined;
      if (row?.value instanceof ArrayBuffer) {
        store.put({...row,touched:Date.now()});
        done(row.value);
      } else done(undefined);
    };
  });
}

export const writeAtlasVectorTile=(key:string,value:ArrayBuffer,limit:number)=>writeRecent(VECTOR_TILES,key,value,limit);
