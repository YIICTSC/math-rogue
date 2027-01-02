import { EARTH_CHUNK, EARTH_MAX_Y, EARTH_MIN_Y, type EarthPoint, type EarthProject } from './atlas';
import { MISSING_HEIGHT, type ElevationResult } from './rasterAtlas';
import type { EarthVectorSource, VectorShape } from './vectorAtlas';
import type { Block } from '../voxel';
import {earthKnownPyramid,earthPyramidHeight,recordKhufuLegacyRoof,recordKhufuMasonry,isKhufuMasonry,type EarthPyramidProfile} from './atlasHeritage';
import {checkedPhotoBuildings,type PhotoBuilding} from './photoGeometry';
import {rememberEarthStreetShapes} from './streetDetails';
import {rememberEarthTrafficRoads} from './earthRoadTrafficSource';
import {GroundPaint,mappedGroundPaint,mappedGroundColor} from './groundPaint';
import {earthExpresswayCanopy} from './expresswayCanopy';
import {earthExpresswaySurface,type EarthGradeProbe} from './expresswaySurface';
import {earthExpresswayApproaches,earthExpresswayApproachRise,earthExpresswayMain,earthExpresswayRamp,earthExpresswayRise,earthHighwayKind,earthInterchangeProfiles,earthInterchangeRise} from './expresswayGrades';
import {buildingPaint,earthPaintCss} from './buildingPaint';
import {earthHumanBuildingEnvelope,earthRoofProfile,earthRoadDetail,railTouchesCell} from './atlasDesign';
import {continuousEarthBridges,sampleContinuousEarthBridge,continuesEarthBridgeApproach,earthBridgeApproachDistance,earthBridgeApproachGrade,earthBridgeProfiles,sampleEarthBridgeProfile,knownEarthBridgeApproaches,MAX_BRIDGE_RESUME_RISE,rememberRaisedBridgeFloor} from './roadBridgeApproach';

export const EarthCover = {
  grass: 0, forest: 1, field: 2, park: 3, sand: 4, rock: 5, water: 6,
  pavement: 7, footpath: 8, road: 9, marking: 10, rail: 11, platform: 12,
} as const;
export type VectorState = Awaited<ReturnType<EarthVectorSource['chunk']>>['state'];
export const CHUNK_CELLS = EARTH_CHUNK ** 2;
const walls = [null, 'plank', 'whiteconcrete', 'brick', 'stonebrick', 'blueglass', 'darkplank', 'terracotta'] as const;
const defaultRoofs = ['stone', 'darkplank', 'polishedstone', 'terracotta', 'stonebrick', 'blueglass', 'darkplank', 'red_sandstone'] as const;
const sourceBlocks = ['dirt', 'dirt', 'dirt', 'dirt', 'sand', 'andesite', 'gravel', 'polishedstone', 'gravel', 'basalt',
  'whiteconcrete', 'gravel', 'stonebrick'] as const;
export const earthMapPalette = ['#769758', '#436940', '#958755', '#8ba762', '#d8c59c', '#8b949c', '#3d86ab',
  '#a6a7a4', '#b6a88c', '#4a5961', '#f1e7bd', '#987b65', '#96918b'] as const;

/** Compact column facts. Air, bedrock and ordinary strata are evaluated on demand. */
export type EarthChunk = {
  cx: number; cz: number;
  heights: Int16Array;
  sources: Uint8Array;
  cover: Uint8Array;
  water: Int16Array;
  deck: Int16Array;
  roadBelow?: Int16Array;
  /** Local source classification: bit 0 = motorway upper deck; bit 1 = motorway lower deck. */
  motorwayDecks?: Uint8Array;
  track: Uint8Array;
  base: Int16Array;
  roof: Int16Array;
  building: Uint8Array;
  walls: Uint8Array;
  paint?: Uint32Array;
  groundPaint?: Uint8Array;
  photoBuildings?: PhotoBuilding[];
  status: VectorState;
  failures: number;
};
export const EarthWalls = { edge: 1, entry: 2 } as const;


const missing = () => new Int16Array(CHUNK_CELLS).fill(MISSING_HEIGHT);
const normalized = (value: string | number | boolean | undefined) => String(value ?? '').toLowerCase();
const mod = (n: number, d: number) => ((n % d) + d) % d;

function metres(raw: string | number | boolean | undefined) {
  const text = normalized(raw);
  const feet = text.match(/^([0-9.]+)\s*(?:ft|')\s*(?:([0-9.]+)\s*")?$/);
  if (feet) return Number(feet[1]) * .3048 + Number(feet[2] ?? 0) * .0254;
  return /^[-+]?\d+(?:\.\d+)?(?:\s*m)?$/.test(text) ? Number.parseFloat(text) : NaN;
}

function buildingStyle(tags: VectorShape['tags']) {
  const type = [tags.building,tags.amenity,tags.office,tags.shop].map(normalized).join(' ');
  if (/temple|shrine|religious|church|mosque/.test(type)) return 6;
  if (/industrial|warehouse|hangar|garage|farm_auxiliary/.test(type)) return 4;
  if (/office|commercial|retail|supermarket|hotel/.test(type)) return 5;
  if (/school|university|hospital|civic|public|government|train_station|station/.test(type)) return 2;
  if (/apartments|dormitory|terrace|residential/.test(type)) return 3;
  if (/brick|stone/.test(normalized(tags['building:material']))) return 7;
  return 1;
}

function buildingHeight(tags: VectorShape['tags'], style: number) {
  const height = metres(tags.height ?? tags.measuredHeight ?? tags['bldg:measuredHeight']);
  const levels = Number(tags['building:levels']);
  if (height > 0) return Math.max(2, Math.round(height));
  if (levels > 0 && Number.isFinite(levels)) return Math.max(2, Math.round(levels * (style === 5 ? 3.6 : 3)));
  return [0, 6, 10, 12, 8, 13, 7, 6][style];
}

function roofHeight(ring: Extract<VectorShape,{type:'area'}>['rings'][number], x:number,z:number) {
  const a=ring[0];
  if(a?.height===undefined)return undefined;
  for(let i=2;i<ring.length;i++){
    const b=ring[i-1],c=ring[i];
    if(b.height===undefined||c.height===undefined)continue;
    const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
    const determinant=bx*cz-cx*bz;
    if(Math.abs(determinant)<.001)continue;
    return a.height+((x-a.x)*cz-cx*(z-a.z))*(b.height-a.height)/determinant+
      (bx*(z-a.z)-(x-a.x)*bz)*(c.height-a.height)/determinant;
  }
  return a.height;
}

function roadWidth(shape: Extract<VectorShape, {type: 'line'}>) {
  const { tags, kind } = shape;
  if (kind === 'coast') return 600;
  const width = metres(tags.width);
  if (width > 0) return Math.max(1, Math.min(45, width));
  if (kind === 'rail') return 1.5;
  if (kind === 'water') return tags.waterway === 'river' ? 12 : tags.waterway === 'canal' ? 6 : 2;
  const lanes = Number(tags.lanes);
  if (lanes > 0) return Math.min(36, 1.2 + lanes * 3.1);
  if(earthExpresswayRamp(shape))return 5;
  switch (earthHighwayKind(shape)) {
    case 'motorway': case 'trunk': return earthExpresswayRamp(shape) ? 5 : 11;
    case 'motorway_link': case 'trunk_link': return 5;
    case 'primary': return 9;
    case 'secondary': return 7;
    case 'tertiary': return 6;
    case 'residential': case 'unclassified': return 5;
    case 'footway': case 'path': case 'cycleway': case 'steps': return 1.8;
    default: return 3;
  }
}

function lineDistance({a,b}: Extract<VectorShape, {type: 'line'}>, x: number, z: number) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const length = dx * dx + dz * dz;
  const t = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
  return {distance: Math.hypot(x - a.x - t * dx, z - a.z - t * dz), side: dx * (z - a.z) - dz * (x - a.x),
    direction: Math.abs(dx) > Math.abs(dz) ? 1 : 0};
}

function openSportsGround(shape:VectorShape){
  return ['pitch','track','playground'].includes(normalized(shape.tags.leisure));
}
function landCover(shape: VectorShape,project:EarthProject) {
  if(project.designVersion===1&&openSportsGround(shape))return ['sand','dirt','ground','clay','gravel'].includes(normalized(shape.tags.surface))?EarthCover.sand:EarthCover.grass;
  const {landuse, natural, leisure} = shape.tags;
  if (landuse === 'forest' || natural === 'wood' || natural === 'scrub') return EarthCover.forest;
  if (['farmland','farmyard','orchard','vineyard','greenhouse_horticulture'].includes(String(landuse))) return EarthCover.field;
  if (natural === 'beach' || natural === 'sand') return EarthCover.sand;
  if (natural === 'bare_rock') return EarthCover.rock;
  if (shape.kind === 'parking') return EarthCover.pavement;
  if (shape.kind === 'platform') return EarthCover.platform;
  if (leisure) return EarthCover.park;
  return EarthCover.grass;
}

function putArea(shape: Extract<VectorShape, {type: 'area'}>, left: number, front: number, width: number,
  write: (index: number, x: number, z: number) => void) {
  for (let z = Math.max(front, Math.floor(shape.bounds[1])); z < Math.min(front + width, Math.ceil(shape.bounds[3])); z++) {
    const crossings: number[] = [];
    for (const ring of shape.rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if ((a.z > z + .5) !== (b.z > z + .5)) crossings.push(a.x + (z + .5 - a.z) / (b.z - a.z) * (b.x - a.x));
    }
    crossings.sort((a, b) => a - b);
    for (let i = 1; i < crossings.length; i += 2) {
      const start = Math.max(left, Math.ceil(crossings[i - 1] - .5));
      const stop = Math.min(left + width, Math.ceil(crossings[i] - .5));
      for (let x = start; x < stop; x++) write((z - front) * width + x - left, x, z);
    }
  }
}

export async function generateEarthChunk(
  project: EarthProject, cx: number, cz: number, elevation: ElevationResult, shapes: VectorShape[], status: VectorState,
  foundationAt: (point: EarthPoint) => Promise<number | undefined>,localKhufu=false,roadProbe?:EarthGradeProbe,
): Promise<EarthChunk> {
  const chunk: EarthChunk = {
    cx, cz, heights: elevation.heights.slice(), sources: elevation.sources, cover: new Uint8Array(CHUNK_CELLS),
    water: missing(), deck: missing(), track: new Uint8Array(CHUNK_CELLS), base: missing(), roof: missing(),
    building: new Uint8Array(CHUNK_CELLS), walls: new Uint8Array(CHUNK_CELLS), status, failures: elevation.failures,
  };
  const left = cx * EARTH_CHUNK, front = cz * EARTH_CHUNK;
  const halo = EARTH_CHUNK + 2, footprints: Array<Extract<VectorShape, {type: 'area'}> | undefined> = new Array(halo ** 2);
  const roofProfiles:typeof footprints=new Array(halo ** 2);
  const sameFootprint=(a:typeof footprints[number],b:typeof footprints[number])=>a===b||!!(project.designVersion===1&&a&&b&&a.tags['plateau:building']!==undefined&&a.tags['plateau:building']===b.tags['plateau:building']);
  const coastal = new Float32Array(CHUNK_CELLS).fill(Infinity);
  const coastID = new Uint8Array(CHUNK_CELLS);
  const priorities = new Uint8Array(CHUNK_CELLS);
  const paintRanks = new Uint8Array(CHUNK_CELLS);
  const paintAreas = new Float32Array(CHUNK_CELLS).fill(Infinity);
  const paintAt=(i:number,code:number,rank:number,area:number)=>{
    if(rank<paintRanks[i]||rank===paintRanks[i]&&(area>paintAreas[i]||area===paintAreas[i]&&code<=(chunk.groundPaint?.[i]??0)))return;
    chunk.groundPaint??=new Uint8Array(CHUNK_CELLS);
    chunk.groundPaint[i]=code;paintRanks[i]=rank;paintAreas[i]=area;
  };
  const asWater = (index: number, depth: number, sea = false, visual: number = sea ? GroundPaint.sea : GroundPaint.lake) => {
    const ground = chunk.heights[index];
    if (ground === MISSING_HEIGHT || chunk.water[index] !== MISSING_HEIGHT) return;
    const surface = sea ? -project.datum : ground;
    chunk.water[index] = surface;
    chunk.heights[index] = sea ? Math.min(ground, surface - 1) : ground - depth;
    chunk.cover[index] = EarthCover.water;
    paintAt(index,visual,60,0);
  };
  for (const shape of shapes) {
    if (shape.type !== 'area') continue;
    if (shape.kind === 'building') {
      putArea(shape, left - 1, front - 1, halo, i => {
        if(project.designVersion===1&&shape.tags['plateau:roof']===true&&shape.tags['plateau:building']!==undefined)roofProfiles[i]=shape;
        else footprints[i]=shape;
      });
    } else {
      const visual=mappedGroundPaint(shape);
      const [l,f,r,b]=shape.bounds,area=Math.fround((r-l)*(b-f));
      putArea(shape, left, front, EARTH_CHUNK, i => {
        if (shape.kind === 'water') asWater(i, 2, shape.tags.ocean === true,visual?.code);
        else if (chunk.water[i] === MISSING_HEIGHT){
          if(!shape.tags['earth:color-only'])chunk.cover[i] = landCover(shape,project);
          if(visual)paintAt(i,visual.code,visual.priority,area);
        }
      });
    }
  }
  // A mapped playfield is an open surface even when enclosed by a larger park polygon.
  if(project.designVersion===1)for(const shape of shapes){
    if(shape.type==='area'&&shape.kind==='land'&&openSportsGround(shape))putArea(shape,left,front,EARTH_CHUNK,i=>{
      if(chunk.water[i]===MISSING_HEIGHT)chunk.cover[i]=landCover(shape,project);
    });
  }
  const approaches = project.designVersion===1&&(status==='ready'||status==='imported')
    ? knownEarthBridgeApproaches(shapes,roadWidth).filter(({joint})=>
      joint.x>=left-14&&joint.x<=left+EARTH_CHUNK+14&&joint.z>=front-14&&joint.z<=front+EARTH_CHUNK+14) : [];
  const profiles=project.designVersion===1&&(status==='ready'||status==='imported')
    ? earthBridgeProfiles(shapes,roadWidth).filter(({bridge:{bounds:[l,f,r,b]}})=>
      l<=left+EARTH_CHUNK+16&&r>=left-16&&f<=front+EARTH_CHUNK+16&&b>=front-16) : [];
  const continuous=project.designVersion===1&&(status==='ready'||status==='imported')
    ? continuousEarthBridges(shapes,roadWidth).filter(({sections})=>sections.some(({line:{bounds:[l,f,r,b]}})=>
      l<=left+EARTH_CHUNK+8&&r>=left-8&&f<=front+EARTH_CHUNK+8&&b>=front-8)) : [];
  const continuousDecks=new Set(continuous.flatMap(c=>c.bridge));
  const gradeAware=project.designVersion===1&&(status==='ready'||status==='imported');
  const junctions=gradeAware?earthInterchangeProfiles(shapes):new Map();
  const expressApproaches=gradeAware?earthExpresswayApproaches(shapes):new Map();
  // Make water rasterization independent of feature iteration order.
  const waterLines=shapes.filter(shape=>shape.type==='line'&&shape.kind==='water');
  const ownersDistance=gradeAware?new Float32Array(CHUNK_CELLS).fill(Infinity):undefined;
  const smoothRoad=gradeAware?new Uint8Array(CHUNK_CELLS):undefined;
  const setMotorway=(i:number,bit:number,fast:boolean)=>{
    if(fast)chunk.motorwayDecks??=new Uint8Array(CHUNK_CELLS);
    if(chunk.motorwayDecks)chunk.motorwayDecks[i]=fast?chunk.motorwayDecks[i]|bit:chunk.motorwayDecks[i]&~bit;
  };
  const storeBelow=(i:number,y:number,fast:boolean)=>{
    chunk.roadBelow??=missing();
    if(chunk.roadBelow[i]===MISSING_HEIGHT||y>chunk.roadBelow[i]){
      chunk.roadBelow[i]=y;setMotorway(i,2,fast);
    }
  };
  const roadOwner = approaches.length||profiles.length||continuous.length ? new Array<Extract<VectorShape,{type:'line'}>|undefined>(CHUNK_CELLS) : undefined;
  // Buffers of connected segments overlap around their shared endpoint.
  // They are one roadway, not independent upper and lower traffic lanes.
  const gradeOwner=gradeAware?(roadOwner??new Array<Extract<VectorShape,{type:'line'}>|undefined>(CHUNK_CELLS)):undefined;
  const sameEndpoint=(a:EarthPoint,b:EarthPoint)=>Math.abs(a.x-b.x)<.05&&Math.abs(a.z-b.z)<.05;
  type GradeLine=Extract<VectorShape,{type:'line'}>;
  const enabled=(v:unknown)=>v!==undefined&&!['','false','no','0'].includes(String(v).toLowerCase());
  const elevated=(line:GradeLine)=>Number(line.tags.layer)>0||enabled(line.tags.bridge);
  const buried=(line:GradeLine)=>Number(line.tags.layer)<0||enabled(line.tags.tunnel);
  const isExpress=(line:GradeLine)=>earthExpresswayMain(line)||earthExpresswayRamp(line);
  // Widen only a local grade probe near a tagged overpass. An added clearance
  // belongs to the whole deck width, with approaches before and after the cut.
  const near=(line:GradeLine,pad:number)=>line.bounds[0]<=left+EARTH_CHUNK+pad&&line.bounds[2]>=left-pad&&
    line.bounds[1]<=front+EARTH_CHUNK+pad&&line.bounds[3]>=front-pad;
  const vehicular=(line:GradeLine)=>line.kind==='road'&&!['footway','path','cycleway','steps','pedestrian'].includes(earthHighwayKind(line));
  const mappedRoads=gradeAware?shapes.filter((s):s is GradeLine=>s.type==='line'&&vehicular(s)&&!buried(s)&&near(s,48)):[];
  const overpasses=mappedRoads.filter(elevated);
  const pad=overpasses.length?48:0;
  const expressFloor=gradeAware?await earthExpresswaySurface(shapes,[left-pad,front-pad,left+EARTH_CHUNK+pad,front+EARTH_CHUNK+pad],foundationAt,roadWidth,roadProbe):undefined;
  type RoadCrossing={point:EarthPoint;half:number;lower:GradeLine;height:number};
  const clearances=new Map<GradeLine,RoadCrossing[]>();
  if(overpasses.length)await Promise.all(overpasses.map(async upper=>{
    const dx=upper.b.x-upper.a.x,dz=upper.b.z-upper.a.z,length=Math.hypot(dx,dz);
    const rows=await Promise.all(mappedRoads.map(async lower=>{
      if(elevated(lower)||!isExpress(lower)&&!isExpress(upper)||
         [lower.a,lower.b].some(p=>sameEndpoint(p,upper.a)||sameEndpoint(p,upper.b)))return;
      const ex=lower.b.x-lower.a.x,ez=lower.b.z-lower.a.z,area=dx*ez-dz*ex,len=Math.hypot(ex,ez);
      if(Math.abs(area)<=.3*length*len)return;
      const x=lower.a.x-upper.a.x,z=lower.a.z-upper.a.z,t=(x*ez-z*ex)/area,u=(x*dz-z*dx)/area;
      if(t<0||t>1||u<0||u>1)return;
      const point={x:upper.a.x+t*dx,z:upper.a.z+t*dz};
      if(point.x<left-pad||point.x>left+EARTH_CHUNK+pad||point.z<front-pad||point.z>front+EARTH_CHUNK+pad)return;
      const ground=expressFloor?.(lower,point.x,point.z)??await foundationAt(point);
      if(ground===undefined||ground===MISSING_HEIGHT)return;
      const sin=Math.abs(area)/(length*len),cos=Math.abs(dx*ex+dz*ez)/(length*len);
      return {point,lower,height:Math.round(ground)+4,half:((roadWidth(lower)+cos*roadWidth(upper))/2+1)/sin};
    }));
    const good=rows.filter((r):r is RoadCrossing=>r!==undefined);
    if(good.length)clearances.set(upper,good);
  }));
  const projectedClearance=(line:GradeLine,x:number,z:number)=>{
    let height=EARTH_MIN_Y;
    const rows=clearances.get(line);
    if(rows)for(const row of rows){
      const dx=line.b.x-line.a.x,dz=line.b.z-line.a.z;
      const along=Math.abs(((x-row.point.x)*dx+(z-row.point.z)*dz)/Math.hypot(dx,dz));
      const target=row.height-Math.ceil(Math.max(0,along-row.half)*.22);
      height=Math.max(height,target);
    }
    return height;
  };

  for (const shape of [...waterLines,...shapes.filter(shape=>shape.type!=='line'||shape.kind!=='water')]) {
    if (shape.type !== 'line') continue;
    const width = roadWidth(shape);
    const ramp=junctions.get(shape),express=gradeAware&&earthExpresswayMain(shape),expressApproach=expressApproaches.get(shape);
    const [minX, minZ, maxX, maxZ] = shape.bounds;
    const half = width / 2;
    for (let z = Math.max(front, Math.floor(minZ - half)); z < Math.min(front + EARTH_CHUNK, Math.ceil(maxZ + half)); z++) {
      for (let x = Math.max(left, Math.floor(minX - half)); x < Math.min(left + EARTH_CHUNK, Math.ceil(maxX + half)); x++) {
        const i = (z - front) * EARTH_CHUNK + x - left;
        const {distance, side, direction} = lineDistance(shape, x + .5, z + .5);
        if (chunk.heights[i] === MISSING_HEIGHT || distance > half && !(project.designVersion===1&&shape.kind==='rail'&&railTouchesCell(shape.a,shape.b,x,z))) continue;
        if (shape.kind === 'coast') {
          if (distance < coastal[i]) { coastal[i] = distance; coastID[i] = side > 0 ? 1 : 0; }
          continue;
        }
        if (shape.kind === 'water') {
          if (chunk.water[i] === MISSING_HEIGHT) asWater(i, width >= 6 ? 3 : 1,false,GroundPaint.river);
          continue;
        }
        if(shape.kind!=='road'&&shape.kind!=='rail')continue;
        const rail = shape.kind === 'rail';
        const foot = ['footway','path','cycleway','steps'].includes(String(shape.tags.highway));
        if (project.quality === 'light' && !rail && !['motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service'].includes(earthHighwayKind(shape))) continue;
        const priority = rail ? 4 : foot ? 1 : continuousDecks.has(shape)?3:2;
        const layer = Math.max(-4, Math.min(12, Number(shape.tags.layer) || 0));
        const bridge = elevated(shape);
        const tunnel = buried(shape);
        const ground = chunk.heights[i];
        const bed = chunk.water[i] === MISSING_HEIGHT ? ground : chunk.water[i];
        const raise=ramp?earthInterchangeRise(shape,ramp,x+.5,z+.5):express?(Math.max(earthExpresswayRise(shape),earthExpresswayApproachRise(shape,expressApproach,x+.5,z+.5))):0;
        const profile=(!tunnel&&(express||earthExpresswayRamp(shape)))?expressFloor?.(shape,x+.5,z+.5):undefined;
        const gradeBase=profile===undefined?bed:Math.round(profile);
        const above=ramp?raise:bridge?Math.max(3,layer*4,raise):raise;
        const waterFloor=chunk.water[i]!==MISSING_HEIGHT?chunk.water[i]+3:EARTH_MIN_Y;
        let deck=Math.min(EARTH_MAX_Y,tunnel?bed-Math.max(5,-layer*5):
          profile===undefined?bed+above:Math.max(waterFloor,gradeBase+above));
        if(!tunnel&&bridge&&chunk.water[i]===MISSING_HEIGHT)deck=Math.min(EARTH_MAX_Y,Math.max(deck,projectedClearance(shape,x+.5,z+.5)));
        // Prefer a conservative road limit for links and unclassified roads.
        const motorway=!rail&&!foot&&String(shape.tags.highway)==='motorway'&&!earthExpresswayRamp(shape);
        const oldMotorway=Boolean((chunk.motorwayDecks?.[i]??0)&1);
        const was=chunk.deck[i];
        const lowerRoad=chunk.cover[i]===EarthCover.road||chunk.cover[i]===EarthCover.marking;
        // Preserve a real mapped lower road; never invent a street under an empty span.
        const owner=gradeOwner?.[i];
        const connected=owner?.kind==='road'&&[shape.a,shape.b].some(a=>sameEndpoint(a,owner.a)||sameEndpoint(a,owner.b));
        const sameExpress=connected&&owner&&isExpress(shape)&&isExpress(owner);
        if(sameExpress&&ownersDistance&&distance>ownersDistance[i]+.001)continue;
        // Trust explicit bridge tagging at a real crossing. Smoothed expressway
        // grades and raw DEM on the upper road otherwise reduce true headroom
        // to 1–2 cells (or invert deck order). No clearance for adjacent,
        // parallel, untagged, tunnel, or same-node merging geometry.
        if(gradeAware&&owner?.kind==='road'&&lowerRoad&&!connected&&!foot&&!rail&&
           (isExpress(shape)||isExpress(owner))&&!tunnel&&!buried(owner)&&elevated(owner)!==bridge&&
           was!==MISSING_HEIGHT&&chunk.water[i]===MISSING_HEIGHT&&
           (bridge?clearances.get(shape)?.some(r=>r.lower===owner):clearances.get(owner)?.some(r=>r.lower===shape))){
          if(bridge){
            const upper=Math.min(EARTH_MAX_Y,Math.max(deck,was+3));
            if(upper>=was+3)storeBelow(i,was,oldMotorway);
            deck=upper;
          }else{
            const upper=Math.min(EARTH_MAX_Y,Math.max(was,deck+3));
            if(upper>=deck+3)storeBelow(i,deck,motorway);
            chunk.deck[i]=upper;
            continue;
          }
        }else if(gradeAware&&!connected&&!foot&&!rail&&(deck>=ground||bridge||profile!==undefined)&&was!==MISSING_HEIGHT&&(was>=ground||!!smoothRoad?.[i])&&Math.abs(deck-was)>=3&&(lowerRoad||chunk.track[i]&&was>deck)){
          if(deck<was){storeBelow(i,deck,motorway);continue;}
          if(lowerRoad){storeBelow(i,was,oldMotorway);}
        }else if (priority < priorities[i]) continue;
        priorities[i] = priority;
        if (gradeOwner) gradeOwner[i] = shape;
        if (ownersDistance) ownersDistance[i]=distance;
        if (smoothRoad) smoothRoad[i]=profile===undefined?0:above>0||chunk.water[i]!==MISSING_HEIGHT?2:1;
        chunk.deck[i]=deck;setMotorway(i,1,motorway);
        chunk.cover[i] = rail ? EarthCover.rail : foot ? EarthCover.footpath :
          project.designVersion===1 ? EarthCover[project.quality==='light'?'road':earthRoadDetail(shape.tags,width,distance,side,direction?x:z)] :
          project.quality !== 'light' && width >= 5 && distance < .46 && mod(direction ? x : z, 7) < 3 ? EarthCover.marking :
          shape.tags.sidewalk && half - distance < 1 ? EarthCover.footpath : EarthCover.road;
        chunk.track[i] = rail ? direction + 1 : 0;
      }
    }
  }
  if(smoothRoad)for(let i=0;i<CHUNK_CELLS;i++){
    if(chunk.track[i]||coastID[i]||chunk.water[i]!==MISSING_HEIGHT)continue;
    const lower=chunk.roadBelow?.[i]??MISSING_HEIGHT;
    if(!smoothRoad[i]&&lower===MISSING_HEIGHT)continue;
    // An ordinary expressway has a cut/fill, not a false tunnel when the
    // raster momentarily rises above the surveyed road corridor. Underpasses
    // retain their actual lower floor and 3 blocks of free headroom.
    if(lower!==MISSING_HEIGHT&&chunk.deck[i]-lower>=3)chunk.heights[i]=Math.min(lower,chunk.heights[i]);
    else if(smoothRoad[i]===1)chunk.heights[i]=chunk.deck[i];
    else if(smoothRoad[i]===2)chunk.heights[i]=Math.min(chunk.heights[i],chunk.deck[i]-1);
  }
  if (roadOwner) {
    type Line = Extract<VectorShape,{type:'line'}>;
    type Area = Extract<VectorShape,{type:'area'}>;
    const rawAt=(point:EarthPoint)=>{
      const x=Math.floor(point.x),z=Math.floor(point.z);
      if(x>=left&&x<left+EARTH_CHUNK&&z>=front&&z<front+EARTH_CHUNK)return elevation.heights[(z-front)*EARTH_CHUNK+x-left];
      return foundationAt({x:x+.5,z:z+.5});
    };
    const lines=shapes.flatMap(shape=>shape.type==='line'&&['road','rail','water'].includes(shape.kind)
      ? [{shape,half:roadWidth(shape)/2}] : []);
    const areas=shapes.filter((shape):shape is Area=>shape.type==='area'&&(shape.kind==='water'||shape.kind==='building'));
    const blocked=(p:EarthPoint,excluded:ReadonlySet<Line>,allowFreshWater=false,allowRoad=false)=>{
      const x=Math.floor(p.x),z=Math.floor(p.z);
      if(lines.some(({shape,half})=>{
        if(excluded.has(shape)||allowFreshWater&&shape.kind==='water'||allowRoad&&shape.kind==='road')return false;
        const [l,f,r,b]=shape.bounds;
        return x+.5>=l-half&&x+.5<=r+half&&z+.5>=f-half&&z+.5<=b+half&&lineDistance(shape,x+.5,z+.5).distance<=half;
      }))return true;
      return areas.some(shape=>{
        if(allowFreshWater&&shape.kind==='water'&&shape.tags.ocean!==true)return false;
        const [l,f,r,b]=shape.bounds;
        if(x+.5<l||x+.5>r||z+.5<f||z+.5>b)return false;
        let hit=false;
        putArea(shape,x,z,1,()=>{hit=true;});
        return hit;
      });
    };
    const covers=(shape:Area,p:EarthPoint)=>{
      const x=Math.floor(p.x),z=Math.floor(p.z);
      if(x+.5<shape.bounds[0]||x+.5>shape.bounds[2]||z+.5<shape.bounds[1]||z+.5>shape.bounds[3])return false;
      let hit=false;putArea(shape,x,z,1,()=>{hit=true;});return hit;
    };
    const freshwater=(p:EarthPoint)=>areas.some(shape=>shape.kind==='water'&&shape.tags.ocean!==true&&covers(shape,p))||
      lines.some(({shape,half})=>shape.kind==='water'&&lineDistance(shape,Math.floor(p.x)+.5,Math.floor(p.z)+.5).distance<=half);
    const resolved=await Promise.all(profiles.map(async p=>{
      const excluded=new Set([p.bridge]);
      const height=await sampleEarthBridgeProfile(p,roadWidth(p.bridge),rawAt,freshwater,q=>blocked(q,excluded,true));
      return height?{p,height}:null;
    }));
    for(const row of resolved){
      if(!row)continue;
      const {p,height}=row;
      for(let i=0;i<CHUNK_CELLS;i++){
        if(roadOwner[i]!==p.bridge||smoothRoad?.[i]||coastID[i]||chunk.track[i]||
          chunk.cover[i]!==EarthCover.road&&chunk.cover[i]!==EarthCover.marking)continue;
        const x=i%EARTH_CHUNK,z=Math.floor(i/EARTH_CHUNK),q={x:left+x+.5,z:front+z+.5};
        if(footprints[(z+1)*halo+x+1])continue;
        // The winning road owner has already excluded cells belonging to a
        // highway, crossing, adjacent track or footpath. Their underlying
        // vectors do not veto grading the mapped bridge's own dry apron.
        const water=chunk.water[i];
        const previous=chunk.deck[i],profile=Math.max(height(q),chunk.heights[i],water===MISSING_HEIGHT?EARTH_MIN_Y:water+3);
        if(previous===MISSING_HEIGHT||profile-previous>MAX_BRIDGE_RESUME_RISE)continue;
        if(water===MISSING_HEIGHT)rememberRaisedBridgeFloor(chunk,i,previous,profile);
        chunk.deck[i]=profile;
      }
    }
    const longProfiles=await Promise.all(continuous.map(async candidate=>{
      const roads=new Set(candidate.roads), bridge=new Set(candidate.bridge), allowed=new Set([...bridge,...roads]);
      const profile=await sampleContinuousEarthBridge(candidate,roadWidth,rawAt,freshwater,q=>blocked(q,allowed,true,true));
      return profile?{roads,bridge,profile,length:candidate.length}:null;
    }));
    for(const row of longProfiles){
      if(!row)continue;
      const {roads,bridge,profile,length}=row;
      for(let i=0;i<CHUNK_CELLS;i++){
        const owner=roadOwner[i];
        if(!owner||!roads.has(owner)&&!bridge.has(owner)||smoothRoad?.[i]||coastID[i]||chunk.track[i]||
           chunk.cover[i]!==EarthCover.road&&chunk.cover[i]!==EarthCover.marking)continue;
        const x=i%EARTH_CHUNK,z=Math.floor(i/EARTH_CHUNK);
        if(footprints[(z+1)*halo+x+1])continue;
        const {height,along,low,high}=profile({x:left+x+.5,z:front+z+.5});
        const ground=chunk.heights[i],water=chunk.water[i],previous=chunk.deck[i];
        if(previous===MISSING_HEIGHT||ground===MISSING_HEIGHT)continue;
        if(roads.has(owner)&&(water!==MISSING_HEIGHT||along<=low||along>=high||along>0&&along<length))continue;
        const target=Math.max(height,ground,water===MISSING_HEIGHT?EARTH_MIN_Y:water+3);
        if(water===MISSING_HEIGHT)rememberRaisedBridgeFloor(chunk,i,previous,target);
        chunk.deck[i]=target;
        if(roads.has(owner))chunk.heights[i]=target;
      }
    }
    await Promise.all(approaches.filter(a=>!resolved.some(row=>row?.p.bridge===a.bridge)&&!longProfiles.some(row=>row?.bridge.has(a.bridge))).map(async a=>{
      const exactContinuation=new Set([a.road,a.bridge,
        ...lines.flatMap(({shape})=>continuesEarthBridgeApproach(a,shape)?[shape]:[])]);
      if(blocked(a.deckProbe,exactContinuation,true)||blocked(a.middleProbe,exactContinuation)||blocked(a.outerProbe,exactContinuation))return;
      const [deck,middle,outer]=await Promise.all([a.deckProbe,a.middleProbe,a.outerProbe].map(rawAt));
      for(let i=0;i<CHUNK_CELLS;i++){
        if(roadOwner[i]!==a.road||smoothRoad?.[i]||chunk.deck[i]!==elevation.heights[i]||chunk.heights[i]!==elevation.heights[i]||
          chunk.water[i]!==MISSING_HEIGHT||coastID[i]||chunk.track[i]||
          chunk.cover[i]!==EarthCover.road&&chunk.cover[i]!==EarthCover.marking)continue;
        const x=i%EARTH_CHUNK,z=Math.floor(i/EARTH_CHUNK);
        if(footprints[(z+1)*halo+x+1])continue;
        const p={x:left+x+.5,z:front+z+.5},raw=elevation.heights[i];
        const grade=earthBridgeApproachGrade(raw,earthBridgeApproachDistance(a,p),deck,middle,outer);
        if(grade===raw||blocked(p,exactContinuation))continue;
        // Preserve the bridge deck itself. Mesh, voxel floor and driving all share
        // the same raised ordinary surface; this never creates a floating slab.
        chunk.heights[i]=chunk.deck[i]=grade;
      }
    }));
  }
  const structures = new Map<Extract<VectorShape, {type:'area'}>, number>();
  type Footprint=NonNullable<typeof footprints[number]>;
  const metricEnvelopes=new Map<Footprint,ReturnType<typeof earthHumanBuildingEnvelope>>();
  if(chunk.roadBelow){for(let i=0;i<CHUNK_CELLS;i++)if(chunk.deck[i]-chunk.roadBelow[i]<3){chunk.roadBelow[i]=MISSING_HEIGHT;setMotorway(i,2,false);}}
  const canopyFootprints=new Map<Footprint,boolean>();
  const parentBuildings=new Map<VectorShape['tags'][string],Footprint>();
  const paints=new Map<Footprint,ReturnType<typeof buildingPaint>>();
  for(const shape of shapes)if(shape.type==='area'&&shape.kind==='building'&&
    !shape.tags['plateau:roof']&&!String(shape.tags['earth:vector-id']??'').startsWith('building_parts:')){
    const key=shape.tags['plateau:building']??shape.tags['earth:vector-id'];
    if(key!==undefined){
      const candidate=parentBuildings.get(key);
      const size=([l,f,r,b]:typeof shape.bounds)=>(r-l)*(b-f);
      if(!candidate||size(shape.bounds)>size(candidate.bounds))parentBuildings.set(key,shape);
    }
  }
  const heritage=new Map<Extract<VectorShape, {type:'area'}>,EarthPyramidProfile>();
  await Promise.all([...new Set(footprints.filter(Boolean))].map(async shape => {
    if (!shape) return;
    const [a, b, c, d] = shape.bounds;
    const y = await foundationAt({x: (a + c) / 2, z: (b + d) / 2});
    if (y !== undefined) {
      structures.set(shape,y);
      const pyramid=localKhufu&&status==='ready'?earthKnownPyramid(project,shape):undefined;
      if(pyramid)heritage.set(shape,pyramid);
    }
  }));
  for (let i = 0; i < CHUNK_CELLS; i++) {
    const x = i % EARTH_CHUNK, z = Math.floor(i / EARTH_CHUNK);
    const j = (z + 1) * halo + x + 1;
    if (coastID[i] && chunk.heights[i] <= -project.datum + 3 && chunk.water[i] === MISSING_HEIGHT) {
      const surface = -project.datum;
      if (chunk.deck[i] === MISSING_HEIGHT || chunk.deck[i] <= surface) asWater(i, 1, true);
    }
    const shape = footprints[j], y = shape && structures.get(shape);
    if (!shape || y === undefined || chunk.heights[i] === MISSING_HEIGHT) continue;
    if((chunk.roadBelow?.[i]??MISSING_HEIGHT)!==MISSING_HEIGHT&&(shape.tags.building==='bridge'||shape.tags.building==='roof'))continue;
    const style = buildingStyle(shape.tags);
    const owner=gradeOwner?.[i];
    if(owner&&(earthExpresswayMain(owner)||earthExpresswayRamp(owner))&&chunk.deck[i]!==MISSING_HEIGHT){
      let canopy=canopyFootprints.get(shape);
      if(canopy===undefined){canopy=earthExpresswayCanopy(shape,shapes);canopyFootprints.set(shape,canopy);}
      if(canopy){
        // Keep the mapped roof slab and outside structure, opening only the
        // road cells. The same base/roof columns feed mesh, collision and peers.
        chunk.base[i]=Math.min(EARTH_MAX_Y-2,Math.max(y+5,chunk.deck[i]+4));
        chunk.roof[i]=chunk.base[i]+2;
        chunk.building[i]=style;
        chunk.walls[i]=EarthWalls.edge;
        continue;
      }
    }
    const offset=Math.max(0,Math.round(metres(shape.tags.min_height)||0));
    const bottom = Number.isFinite(shape.tags['plateau:ground']) ? Math.round(Number(shape.tags['plateau:ground']))-project.datum : y + offset;
    let real=metricEnvelopes.get(shape);
    if(project.scale==='real'&&!real){
      const [l,f,r,b]=shape.bounds;
      const ringArea=(ring:Footprint['rings'][number])=>Math.abs(ring.reduce((a,p,i)=>{
        const q=ring[(i+1)%ring.length];
        return a+(p.x-l)*(q.z-f)-(p.z-f)*(q.x-l);
      },0))/2;
      const area=Math.max(0,shape.rings.reduce((a,ring,i)=>a+(i===0?1:-1)*ringArea(ring),0));
      real=earthHumanBuildingEnvelope(shape.tags,style,metres(shape.tags.height??shape.tags.measuredHeight??shape.tags['bldg:measuredHeight']),
        offset,metres(shape.tags['roof:height']),{width:r-l,depth:b-f,area});
      metricEnvelopes.set(shape,real);
    }
    const meters = real?.total??buildingHeight(shape.tags, style);
    const [minX, minZ, maxX, maxZ] = shape.bounds;
    const edge = [j - 1, j + 1, j - halo, j + halo].some(n => !sameFootprint(footprints[n],shape));
    const gx = left + x + .5, gz = front + z + .5;
    const entry = !sameFootprint(footprints[j + halo],shape) && (real?Math.floor(gx)===Math.floor((minX+maxX)/2):Math.abs(gx - (minX + maxX) / 2) <= 1.2);
    const pitched = ['gabled','hipped','pyramidal','skillion'].includes(normalized(shape.tags['roof:shape'])) ||
      (!shape.tags['roof:shape'] && [1,6,7].includes(style));
    const wide = maxX - minX > maxZ - minZ;
    const fraction = wide ? (gz - minZ) / (maxZ - minZ) : (gx - minX) / (maxX - minX);
    const pitch = Math.min(12, Math.max(1, metres(shape.tags['roof:height']) || Math.min(4, meters / 3)));
    const profile=roofProfiles[j];
    const surface=profile&&sameFootprint(shape,profile)?roofHeight(profile.rings[0],gx,gz):shape.tags['plateau:roof']===true?roofHeight(shape.rings[0],gx,gz):undefined;
    const revised=project.designVersion===1||real?earthRoofProfile(real?{...shape.tags,'roof:shape':real.shape}:shape.tags,style,meters,real?.pitch??metres(shape.tags['roof:height']),
      (gx-minX)/Math.max(.001,maxX-minX),(gz-minZ)/Math.max(.001,maxZ-minZ),wide,project.quality==='light'):undefined;
    const roof = Math.min(EARTH_MAX_Y, surface!==undefined ? Math.round(surface)-project.datum : bottom+(revised??(meters+(pitched&&project.quality!=='light' ?
      Math.round(pitch*Math.max(0,1-Math.abs(2*fraction-1))) : 0))));
    chunk.base[i] = Math.max(EARTH_MIN_Y, bottom);
    const legacyRoof=project.designVersion===1?Math.min(EARTH_MAX_Y,Math.max(chunk.base[i]+2,roof)):roof;
    const pyramid=surface===undefined?heritage.get(shape):undefined;
    chunk.roof[i]=pyramid?Math.min(EARTH_MAX_Y,Math.max(chunk.base[i]+2,bottom+earthPyramidHeight(pyramid,gx,gz))):legacyRoof;
    if(pyramid){
      recordKhufuMasonry(chunk,i);
      if(legacyRoof>chunk.roof[i]+1)recordKhufuLegacyRoof(chunk,i,legacyRoof);
    }
    chunk.building[i] = style;
    if(!pyramid){
      let paint=paints.get(shape);
      if(!paint){
        const id=shape.tags['plateau:building']??shape.tags['earth:vector-id'];
        const parent=parentBuildings.get(id)??shape;
        paint=buildingPaint(shape,parent===shape?style:buildingStyle(parent.tags),parent);
        paints.set(shape,paint);
      }
      chunk.paint??=new Uint32Array(CHUNK_CELLS*2);
      chunk.paint[i*2]=paint[0];
      chunk.paint[i*2+1]=paint[1];
    }
    chunk.walls[i] = (edge ? EarthWalls.edge : 0) | (entry ? EarthWalls.entry : 0);
  }
  if(project.appearance==='photoreal'){
    const outlines:PhotoBuilding[]=[];
    let points=0;
    for(const shape of structures.keys()){
      // Complex surveyed roofs, special heritage and bridge canopies keep
      // their existing geometry instead of replacing valid collision facts.
      if(shape.tags['plateau:building']!==undefined||shape.tags['plateau:roof']||heritage.has(shape)||canopyFootprints.get(shape)||
         String(shape.tags['earth:vector-id']??'').startsWith('building_parts:'))continue;
      const cells:number[]=[];let incompatible=false;
      putArea(shape,left,front,EARTH_CHUNK,i=>{
        const j=(Math.floor(i/EARTH_CHUNK)+1)*halo+(i%EARTH_CHUNK)+1;
        if(footprints[j]!==shape||!chunk.building[i]||chunk.heights[i]===MISSING_HEIGHT||
           chunk.deck[i]!==MISSING_HEIGHT||chunk.water[i]!==MISSING_HEIGHT)incompatible=true;
        else cells.push(i);
      });
      if(incompatible||!cells.length||outlines.length>=32)continue;
      const i=cells[0],base=chunk.base[i],style=chunk.building[i],metric=metricEnvelopes.get(shape);
      const total=metric?.total??buildingHeight(shape.tags,style);
      const requested=metric?.pitch??metres(shape.tags['roof:height']);
      const rawShape=metric?.shape??(normalized(shape.tags['roof:shape'])||([1,6,7].includes(style)?'gabled':'flat'));
      const roofShape=(['gabled','hipped','pyramidal','skillion'].includes(rawShape)&&project.quality!=='light'
        ?rawShape:'flat') as PhotoBuilding['shape'];
      const pitch=roofShape==='flat'?0:Math.min(total-2,12,Math.max(1,Number.isFinite(requested)&&requested>0?requested:Math.min(4,total/3)));
      const rings=shape.rings.map(ring=>{
        const pts=ring.map(({x,z})=>[Math.round((x-left)*100)/100,Math.round((z-front)*100)/100] as [number,number]);
        if(pts.length>1&&pts[0][0]===pts.at(-1)![0]&&pts[0][1]===pts.at(-1)![1])pts.pop();
        return pts;
      });
      const count=rings.reduce((n,r)=>n+r.length,0);
      if(points+count>768||rings.some(r=>r.length<3||r.length>192||r.some(p=>p.some(n=>Math.abs(n)>512))))continue;
      const outline={rings,cells,base,total,pitch,shape:roofShape,style};
      if(checkedPhotoBuildings([...outlines,outline],chunk)){outlines.push(outline);points+=count;}
    }
    chunk.photoBuildings=checkedPhotoBuildings(outlines,chunk);
  }
  rememberEarthTrafficRoads(chunk,shapes,roadWidth);
  rememberEarthStreetShapes(chunk,shapes,project);
  return chunk;
}

export function earthColumnColor(chunk: EarthChunk, i: number, mode: 'terrain'|'elevation'|'transport'|'land'|'relief' = 'terrain', project?:EarthProject) {
  if (chunk.heights[i] === MISSING_HEIGHT) return '#203138';
  if (mode === 'elevation' || mode === 'relief') {
    const h = chunk.heights[i];
    const slope = i % EARTH_CHUNK && chunk.heights[i - 1] !== MISSING_HEIGHT ? Math.max(-18, Math.min(18, (h - chunk.heights[i - 1]) * 7)) : 0;
    const t = Math.log2(1 + Math.max(0, h) / 9);
    return chunk.water[i] !== MISSING_HEIGHT ? '#397996' : `hsl(${122 - t * 10} 32% ${42 + t * 3 + (mode === 'relief' ? slope : 0)}%)`;
  }
  if (mode === 'transport' && chunk.cover[i] < EarthCover.footpath) return '#465c51';
  if (chunk.building[i] && mode === 'terrain') return earthPaintCss(chunk.paint?.[i*2+1])??['#998169','#b78c60','#d7d2bf','#a57c70','#a1a9a6','#91b7c5','#864e3c','#bb7157'][chunk.building[i]];
  if (mode !== 'land' && chunk.deck[i] !== MISSING_HEIGHT && chunk.deck[i] < chunk.heights[i]) return '#606c77';
  if((mode==='terrain'||mode==='land')&&chunk.cover[i]<EarthCover.footpath&&chunk.track[i]===0){
    const color=earthGroundColor(chunk,i,project);
    if(color&&(!(mode==='land'&&chunk.water[i]!==MISSING_HEIGHT&&chunk.deck[i]!==MISSING_HEIGHT)))return color;
  }
  if(project?.designVersion===1&&project.quality!=='light'&&(mode==='terrain'||mode==='land')&&chunk.cover[i]===EarthCover.field&&!chunk.building[i]&&chunk.deck[i]===MISSING_HEIGHT&&chunk.water[i]===MISSING_HEIGHT){
    const x=chunk.cx*EARTH_CHUNK+i%EARTH_CHUNK,z=chunk.cz*EARTH_CHUNK+Math.floor(i/EARTH_CHUNK);
    return mod(x,4)===0?'#a28b62':mod(z,9)===0?'#877c4a':'#829351';
  }
  return earthMapPalette[chunk.cover[i]];
}

export function earthGroundColor(chunk:EarthChunk,i:number,project?:EarthProject){
  return mappedGroundColor(chunk.groundPaint?.[i]??0,chunk.cx*EARTH_CHUNK+i%EARTH_CHUNK,
    chunk.cz*EARTH_CHUNK+Math.floor(i/EARTH_CHUNK),project?.quality!=='light');
}

/** Inferred deterministic objects, not individually surveyed. No new wire fields. */
export function earthDecoration(chunk:EarthChunk,i:number,x:number,z:number,project?:EarthProject){
  if(project?.designVersion!==1||project.quality==='light'||chunk.status==='failed'||chunk.status==='unmapped'||chunk.building[i]||chunk.water[i]!==MISSING_HEIGHT)return null;
  const cover=chunk.cover[i],ground=chunk.heights[i];
  if(ground===MISSING_HEIGHT)return null;
  if(cover===EarthCover.footpath&&chunk.deck[i]===ground&&mod(3*x+5*z,67)===0)return {kind:'lamp' as const,height:4};
  if(chunk.deck[i]!==MISSING_HEIGHT||cover!==EarthCover.forest&&cover!==EarthCover.park)return null;
  const grid=cover===EarthCover.forest?5:9;
  const gx=x-mod(x,grid),gz=z-mod(z,grid);
  const seed=(Math.imul(gx,374761393)^Math.imul(gz,668265263))>>>0;
  const dx=mod(x,grid)-(1+seed%3),dz=mod(z,grid)-(1+(seed>>>11)%3);
  const variety=(seed>>>5)%3,height=variety===0?5:variety===1?7:6;
  const trunk=variety===0?'wood':variety===1?'darkwood':'birchwood';
  return {kind:'tree' as const,height,dx,dz,variety,trunk:trunk as Block};
}
export function naturalEarthBlock(chunk: EarthChunk, i: number, x: number, y: number, z: number, project?:EarthProject): Block | 'bedrock' | null {
  const ground = chunk.heights[i], deck = chunk.deck[i], cover = chunk.cover[i];
  if (ground === MISSING_HEIGHT) return null;
  if (y <= EARTH_MIN_Y) return 'bedrock';
  if (deck !== MISSING_HEIGHT) {
    if (deck < ground && y >= deck && y < deck + 3) return y === deck && chunk.track[i] ? 'rail' : null;
    if (y === deck && chunk.track[i]) return 'rail';
    if (y === deck - 1) return sourceBlocks[cover];
    if (deck > ground && (chunk.roadBelow?.[i]??MISSING_HEIGHT)===MISSING_HEIGHT&&y === deck - 4 && mod(x, 13) <= 1 && mod(z, 13) <= 1) return 'stonebrick';
  }
  if (chunk.roadBelow?.[i]!==undefined&&chunk.roadBelow[i]!==MISSING_HEIGHT&&y===chunk.roadBelow[i]-1)return 'basalt';
  if (y < ground) {
    if (y === ground - 1) return chunk.water[i] !== MISSING_HEIGHT ? 'gravel' : sourceBlocks[cover];
    if (y > ground - 4) return 'dirt';
    const vein = (Math.imul(x + y, 374761393) ^ Math.imul(z - y, 668265263)) >>> 0;
    if (y < ground - 9 && vein % 97 === 0) return 'ore';
    if (y < ground - 24 && vein % 103 === 0) return 'crystal';
    return y < -300 ? 'deepslate' : 'stone';
  }
  const roof = chunk.roof[i], base = chunk.base[i], style = chunk.building[i];
  // Solid footing reaches the natural terrain in uneven source columns.
  if(y<roof&&isKhufuMasonry(chunk,i))return 'sandstone';
  if (style && y >= base && y < roof) {
    const storey = y - base;
    if (y === roof - 1) return defaultRoofs[style];
    const floorSpacing=project?.scale==='real'?3:4;
    if (storey % floorSpacing === 0 && !((chunk.walls[i] & EarthWalls.entry) && storey === 0 && base === ground)) return 'stonebrick';
    if (chunk.walls[i] & EarthWalls.edge) {
      if ((chunk.walls[i] & EarthWalls.entry) && storey < (project?.scale==='real'?2:3)) return null;
      if (storey % floorSpacing === (project?.scale==='real'?1:2) && mod(x + z, 5) < 3 && style !== 4 && style !== 6) return 'glass';
      return walls[style];
    }
  }
  if(project?.designVersion===1&&project.quality!=='light'){
    const detail=earthDecoration(chunk,i,x,z,project),level=y-ground;
    if(detail?.kind==='lamp'&&level>=0&&level<detail.height)return level===detail.height-1?'lantern':'steel';
    if(detail?.kind==='tree'&&level>=0&&level<detail.height){
      const {dx,dz,height,variety,trunk}=detail;
      if(dx===0&&dz===0&&level<height-1)return trunk;
      const distance=Math.abs(dx)+Math.abs(dz);
      if(variety===1?level>=2&&distance<=Math.max(0,Math.min(2,height-1-level)):level>=height-3&&distance<=(level===height-1?1:2))return 'leaves';
    }
    return null;
  }
  if (cover === EarthCover.forest && !style) {
    const gx = x - mod(x, 5), gz = z - mod(z, 5);
    const seed = (Math.imul(gx, 374761393) ^ Math.imul(gz, 668265263)) >>> 0;
    const dx = mod(x, 5) - (1 + seed % 3), dz = mod(z, 5) - (1 + (seed >>> 11) % 3);
    if (!dx && !dz && y < ground + 4) return 'wood';
    if (y >= ground + 3 && y < ground + 5 && Math.abs(dx) + Math.abs(dz) <= (y === ground + 3 ? 2 : 1)) return 'leaves';
  }
  return null;
}
