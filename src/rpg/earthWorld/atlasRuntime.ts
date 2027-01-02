import { EARTH_CHUNK, EARTH_MAX_Y, EARTH_MIN_Y, earthChunkAt, earthChunkKey, inEarthWorld, type EarthProject } from './atlas';
import { earthColumnColor, naturalEarthBlock, type EarthChunk } from './atlasChunk';
import { MISSING_HEIGHT } from './rasterAtlas';
import type { World } from '../engine';
import type {ReliefSampler} from './atlasRelief';

/** Lifetime belongs to a local room or a renderer preview, outside serializable RPG state. */
export class EarthChunks {
  private tiles = new Map<string, EarthChunk>();
  revision = 0;
  pending = 0;
  bytes = 0;
  sampleRelief?:ReliefSampler;
  offline = false;
  constructor(readonly project: EarthProject) {}
  get size() { return this.tiles.size; }
  get(cx: number, cz: number) { return this.tiles.get(earthChunkKey(cx, cz)); }
  values() { return this.tiles.values(); }
  put(chunk: EarthChunk) {
    this.tiles.set(earthChunkKey(chunk.cx, chunk.cz), chunk);
    this.revision++;
  }
  unload(keep: ReadonlySet<string>) {
    let changed = false;
    for (const key of this.tiles.keys()) if (!keep.has(key)) {
      this.tiles.delete(key);
      changed = true;
    }
    if (changed) this.revision++;
  }
  column(x: number, z: number) {
    if (!inEarthWorld(this.project, x, z)) return undefined;
    const {cx, cz, index} = earthChunkAt(x, z);
    const chunk = this.get(cx, cz);
    return chunk && chunk.heights[index] !== MISSING_HEIGHT ? {chunk, index} : undefined;
  }
}

const terrainByWorld = new WeakMap<World, EarthChunks>();
export function attachEarthChunks(world: World, chunks: EarthChunks) {
  if (world.earthProject?.id !== chunks.project.id) throw new Error('Earth project does not match the current world');
  terrainByWorld.set(world, chunks);
}
export const activeEarthChunks = (world: World) => terrainByWorld.get(world);
export const earthColumn = (world: World, x: number, z: number) => activeEarthChunks(world)?.column(x, z);
export const earthLoaded = (world: World, x: number, z: number) => !!earthColumn(world, x, z);
export const voxelMinY = (world: World, fallback: number) => world.earthProject ? EARTH_MIN_Y : fallback;
export const voxelMaxY = (world: World, fallback: number) => world.earthProject ? EARTH_MAX_Y : fallback;

export function atlasBlock(world: World, x: number, y: number, z: number) {
  const column = earthColumn(world, x, z);
  return column ? naturalEarthBlock(column.chunk, column.index, x, y, z,world.earthProject) : null;
}

export function atlasWater(world: World, x: number, z: number) {
  const column = earthColumn(world, x, z);
  if (!column) return null;
  const {chunk, index} = column, surface = chunk.water[index];
  return surface !== MISSING_HEIGHT ? {surface, depth: surface - chunk.heights[index], flowX: 0, flowZ: 0, kind: 'lake' as const} : null;
}

export function atlasMapColor(world: World, x: number, z: number) {
  const column = earthColumn(world, x, z);
  return column ? earthColumnColor(column.chunk, column.index,'terrain',world.earthProject) : '#23333a';
}

type Change = {x: number; z: number; y: number; block: NonNullable<World['voxels']>['edits'][string]};
const edited = new WeakMap<NonNullable<World['voxels']>, {revision: number; byChunk: Map<string, Change[]>}>();
export function earthEditedBlocks(world: World, cx: number, cz: number) {
  const state = world.voxels;
  if (!state) return [];
  let list = edited.get(state);
  if (!list || list.revision !== state.revision) {
    list = {revision: state.revision, byChunk: new Map()};
    for (const [key, block] of Object.entries(state.edits)) {
      const [x, y, z] = key.split(',').map(Number);
      const at = earthChunkAt(x, z), chunkKey = earthChunkKey(at.cx, at.cz);
      const group = list.byChunk.get(chunkKey) ?? [];
      group.push({x, y, z, block});
      list.byChunk.set(chunkKey, group);
    }
    edited.set(state, list);
  }
  return list.byChunk.get(earthChunkKey(cx, cz)) ?? [];
}

export function atlasFloorHint(world: World, x: number, z: number) {
  const column = earthColumn(world, x, z);
  if (!column) return undefined;
  const {cx, cz} = earthChunkAt(x, z), {chunk, index} = column;
  let top = Math.max(chunk.heights[index] + (world.earthProject?.designVersion===1?8:5), chunk.roof[index], chunk.deck[index] + 1);
  for (const cell of earthEditedBlocks(world, cx, cz)) if (cell.block && cell.x === x && cell.z === z) top = Math.max(top, cell.y + 2);
  return top;
}

export function eachEarthCell(chunk: EarthChunk, visit: (x: number, z: number, index: number) => void) {
  for (let index = 0; index < chunk.heights.length; index++) {
    if (chunk.heights[index] === MISSING_HEIGHT) continue;
    visit(chunk.cx * EARTH_CHUNK + index % EARTH_CHUNK, chunk.cz * EARTH_CHUNK + Math.floor(index / EARTH_CHUNK), index);
  }
}
