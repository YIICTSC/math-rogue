/** Earth coordinates are metres east, metres above the project datum, and metres south. */
export const EARTH_SIZES = [1000, 4000, 8000, 16000, 32000, 0] as const;
export const EARTH_QUALITIES = ['light', 'standard', 'detail', 'city'] as const;
export const EARTH_CHUNK = 16;
export const EARTH_MIN_Y = -12288;
export const EARTH_MAX_Y = 16384;
export const EARTH_COORDINATE_LIMIT = 20_050_000;
export const EARTH_DATA_VERSION = 'gsi-atlas-2026-11-v1';
export const EARTH_VECTOR_VERSION = '20261027';
export type EarthSize = typeof EARTH_SIZES[number];
export type EarthQuality = typeof EARTH_QUALITIES[number];
export type EarthScale = 'standard'|'real';
export type GeoPoint = {lat: number; lon: number};
export type EarthPoint = {x: number; z: number};
export type EarthDraft = {project: EarthProject; offline?: boolean; source?: string; server?: boolean; build?: import('./LargeBuildPicker').ImportBuild['blueprint']['cells']};
export type EarthProject = GeoPoint & {
  version: 2;
  id: string;
  name: string;
  size: EarthSize;
  quality: EarthQuality;
  datum: number;
  mode?: 'creative'|'adventure';
  dataVersion: typeof EARTH_DATA_VERSION;
  vectorVersion?: typeof EARTH_VECTOR_VERSION;
  designVersion?: 1;
  scale?: EarthScale;
  appearance?: 'photoreal';
};

const DEG = Math.PI / 180;
const A = 6378137;
const ECCENTRICITY_SQUARED = 0.0066943799901413165;
const wrap = (lon: number) => ((lon + 540) % 360) - 180;
const validAnchor = ({lat, lon}: GeoPoint) =>
  Number.isFinite(lat) && Math.abs(lat) < 85 && Number.isFinite(lon) && Math.abs(lon) <= 180;

export function readEarthProject(value: unknown): EarthProject | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const p = value as EarthProject;
  if (p.version !== 2 || p.dataVersion !== EARTH_DATA_VERSION || !validAnchor(p) ||
    typeof p.id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(p.id) ||
    typeof p.name !== 'string' || !p.name.trim() || p.name.length > 80 ||
    !EARTH_SIZES.includes(p.size) || !EARTH_QUALITIES.includes(p.quality) ||
    p.vectorVersion!==undefined&&p.vectorVersion!==EARTH_VECTOR_VERSION||
    p.designVersion!==undefined&&p.designVersion!==1||
    p.appearance!==undefined&&p.appearance!=='photoreal'||
    p.scale!==undefined&&p.scale!=='standard'&&p.scale!=='real'||
    p.mode!==undefined&&p.mode!=='creative'&&p.mode!=='adventure'||
    !Number.isInteger(p.datum) || Math.abs(p.datum) > 9000) return undefined;
  return {version: 2, id: p.id, name: p.name, lat: p.lat, lon: wrap(p.lon), size: p.size,
    quality: p.quality, datum: p.datum, ...(p.mode?{mode:p.mode}:{}), dataVersion: EARTH_DATA_VERSION,
    ...(p.appearance?{appearance:p.appearance}:{}),
    ...(p.scale==='real'?{scale:p.scale}:{}), ...(p.vectorVersion?{vectorVersion:p.vectorVersion}:{}), ...(p.designVersion?{designVersion:p.designVersion}:{})};
}

export function makeEarthProject(name: string, origin: GeoPoint, size: EarthSize = 4000, quality: EarthQuality = 'standard',mode?:EarthProject['mode'],scale:EarthScale='standard') {
  const p = readEarthProject({id: crypto.randomUUID(), name: name.trim(), lat:origin.lat, lon:origin.lon, size, quality, mode, scale,
    version: 2, datum: 0, dataVersion: EARTH_DATA_VERSION, vectorVersion:EARTH_VECTOR_VERSION, designVersion:1});
  if (!p) throw new RangeError('Invalid Earth world settings');
  return p;
}

function scales(latitude: number) {
  const denom = Math.sqrt(1 - ECCENTRICITY_SQUARED * Math.sin(latitude) ** 2);
  return {east: A / denom, north: A * (1 - ECCENTRICITY_SQUARED) / denom ** 3};
}

/** Local azimuthal equidistant projection, scaled to the WGS84 ellipsoid at the origin. */
export function earthXY(origin: GeoPoint, point: GeoPoint): EarthPoint {
  const a = origin.lat * DEG;
  const b = point.lat * DEG;
  const dlon = wrap(point.lon - origin.lon) * DEG;
  const east = Math.cos(b) * Math.sin(dlon);
  const north = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(dlon);
  const sin = Math.hypot(east, north);
  const cos = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dlon);
  const ratio = sin < 1e-10 && cos > 0 ? 1 : Math.atan2(sin, cos) / sin;
  const scale = scales(a);
  return {x: east * ratio * scale.east, z: -north * ratio * scale.north};
}

export function earthGeo(origin: GeoPoint, {x, z}: EarthPoint): GeoPoint | undefined {
  const a = origin.lat * DEG;
  const scale = scales(a);
  const east = x / scale.east;
  const north = -z / scale.north;
  const radius = Math.hypot(east, north);
  if (!Number.isFinite(radius) || radius >= Math.PI - .00001) return undefined;
  if (radius < 1e-10) return {lat: origin.lat, lon: origin.lon};
  const sin = Math.sin(radius);
  const cos = Math.cos(radius);
  const lat = Math.asin(Math.sin(a) * cos + north * sin * Math.cos(a) / radius) / DEG;
  const lon = wrap(origin.lon + Math.atan2(east * sin, radius * Math.cos(a) * cos - north * Math.sin(a) * sin) / DEG);
  return Number.isFinite(lat) && Math.abs(lat) <= 85 ? {lat, lon} : undefined;
}

export function inEarthWorld(project: EarthProject, x: number, z: number) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const half = project.size ? project.size / 2 : EARTH_COORDINATE_LIMIT;
  return x >= -half && x < half && z >= -half && z < half;
}

export function earthChunkAt(x: number, z: number) {
  const cx = Math.floor(x / EARTH_CHUNK);
  const cz = Math.floor(z / EARTH_CHUNK);
  return {cx, cz, index: (Math.floor(z) - cz * EARTH_CHUNK) * EARTH_CHUNK + Math.floor(x) - cx * EARTH_CHUNK};
}

export const earthChunkKey = (cx: number, cz: number) => `${cx},${cz}`;
export function earthChunkInWorld(project: EarthProject, cx: number, cz: number) {
  const half = project.size ? project.size / 2 : EARTH_COORDINATE_LIMIT;
  return Number.isSafeInteger(cx) && Number.isSafeInteger(cz) &&
    cx * EARTH_CHUNK < half && (cx + 1) * EARTH_CHUNK > -half &&
    cz * EARTH_CHUNK < half && (cz + 1) * EARTH_CHUNK > -half;
}
