import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {EARTH_VECTOR_VERSION,earthGeo,type EarthProject} from './atlas';
import {pixelAt} from './providers/gsi.mjs';
import {mappedVectorPoint,withStreetPoints,type StreetLocal} from './streetDetails';
import {VectorIndex,type Bounds,type VectorShape} from './vectorAtlas';
import {EARTH_VECTOR_ZOOM,MAX_EARTH_VECTOR_TILE,type DecodeBrotli,type VectorTilePosition} from './vectorArchive';

const TILE_SPAN = 2 ** EARTH_VECTOR_ZOOM;
const MAX_RAW_TILE = 8 * 1024 ** 2;
const MAX_OFFLINE_TILES = 64;
const wrap = (n:number,span:number) => (n%span+span)%span;

export type VectorTileCache = {
  read:(key:string)=>Promise<ArrayBuffer|undefined>;
  write:(key:string,bytes:ArrayBuffer)=>Promise<unknown>;
};
type TileReader = (at:VectorTilePosition)=>Promise<Uint8Array<ArrayBuffer>|undefined>;
type TileProperties = Record<string,string|number|boolean>;

/** Convert a local rectangle to the intersecting XYZ tiles, including across the date line. */
export function earthVectorTiles(project:EarthProject,[left,front,right,back]:Bounds):VectorTilePosition[] {
  const center = earthGeo(project,{x:(left+right)/2,z:(front+back)/2});
  if (!center) return [];
  const origin = pixelAt(center.lat,center.lon,EARTH_VECTOR_ZOOM).x / 256;
  const corners = [[left,front],[left,back],[right,front],[right,back]].map(([x,z])=>{
    const p=earthGeo(project,{x,z})??center;
    const at=pixelAt(p.lat,p.lon,EARTH_VECTOR_ZOOM);
    return [origin+wrap(at.x/256-origin+TILE_SPAN/2,TILE_SPAN)-TILE_SPAN/2,at.y/256];
  });
  const l=Math.floor(Math.min(...corners.map(([x])=>x))), r=Math.floor(Math.max(...corners.map(([x])=>x)));
  const t=Math.floor(Math.min(...corners.map(([,y])=>y))), b=Math.floor(Math.max(...corners.map(([,y])=>y)));
  if ((r-l+1)*(b-t+1) > MAX_OFFLINE_TILES) throw new RangeError('Earth vector area is too large');
  const tiles:VectorTilePosition[]=[];
  for (let y=t;y<=b;y++) for (let x=l;x<=r;x++) tiles.push({x:wrap(x,TILE_SPAN),y});
  return tiles;
}

const selectedLayers = ['ocean','water_polygons','water_lines','land','landcover','sites','street_polygons','streets','buildings','building_parts'] as const;

function mapProperties(layer:typeof selectedLayers[number], properties:TileProperties) {
  const kind = String(properties.kind??'');
  const {height,min_height,levels,width,lanes,bridge,tunnel} = properties;
  switch (layer) {
    case 'buildings': case 'building_parts':
      return {kind:'building',building:properties.building??'yes',height,min_height,'building:levels':levels,'roof:shape':properties.roof_shape,'roof:height':properties.roof_height,'building:material':properties.building_material??properties['building:material'],
        'building:colour':properties.building_colour??properties.building_color??properties['building:colour']??properties['building:color'],
        'roof:colour':properties.roof_colour??properties.roof_color??properties['roof:colour']??properties['roof:color'],
        'roof:material':properties.roof_material??properties['roof:material'],amenity:properties.amenity,shop:properties.shop,office:properties.office};
    case 'streets':
      return properties.rail===true||['rail','light_rail','subway','tram','narrow_gauge','monorail'].includes(kind)
        ? {kind:'rail',railway:kind,bridge,tunnel,layer:properties.layer}
        : {kind:'road',highway:kind.replace(/_link$/,''),'earth:ramp':kind.endsWith('_link')||properties.is_link===true,width,lanes,bridge,tunnel,oneway:properties.oneway,sidewalk:properties.sidewalk,'sidewalk:left':properties.sidewalk_left,'sidewalk:right':properties.sidewalk_right,markings:properties.markings,layer:properties.layer};
    case 'street_polygons': return tunnel?undefined:{kind:'parking',surface:properties.surface};
    case 'ocean': return {kind:'water',ocean:true};
    case 'water_polygons': return {kind:'water',water:properties.water??kind,ocean:kind==='ocean'||kind==='sea'};
    case 'water_lines': return tunnel||bridge?undefined:{kind:'water',waterway:kind};
    default:
      if (kind==='parking') return {kind:'parking',surface:properties.surface};
      if (kind==='platform') return {kind:'platform',surface:properties.surface};
      if (['park','garden','recreation_ground','sports_centre','pitch','playground','track','golf_course'].includes(kind)) return {kind:'land',leisure:kind,surface:properties.surface};
      if (['wood','scrub','heath','grassland','beach','sand','bare_rock','scree','shingle','wetland'].includes(kind))
       return {kind:'land',natural:kind,leaf_type:properties.leaf_type,surface:properties.surface,'earth:color-only':!['wood','scrub','beach','sand','bare_rock'].includes(kind)};
      if (['forest','farmland','paddy','farmyard','orchard','vineyard','greenhouse_horticulture','meadow','grass','village_green','allotments','residential','commercial','retail','institutional','education','industrial','railway','garages','construction','quarry'].includes(kind))
       return {kind:'land',landuse:kind,crop:properties.crop,leaf_type:properties.leaf_type,surface:properties.surface,'earth:color-only':!['forest','farmland','farmyard','orchard','vineyard','greenhouse_horticulture','meadow','grass'].includes(kind)};
      return undefined;
  }
}

export function decodeEarthVectorTile(project:EarthProject,at:VectorTilePosition,raw:Uint8Array) {
  const tile=new VectorTile(new PbfReader(raw));
  const features = [];
  const streetPoints:StreetLocal[]=[];
  if(project.appearance==='photoreal')for(const [name,layer] of Object.entries(tile.layers)){
    if(!/^(pois?|points_of_interest|sites|street_points|transportation_points|traffic_signs|public_transport)$/.test(name))continue;
    for(let i=0;i<layer.length&&streetPoints.length<12000;i++){const f=layer.feature(i);if(f.type!==1)continue;const geom=f.toGeoJSON(at.x,at.y,EARTH_VECTOR_ZOOM).geometry;if(geom.type!=='Point')continue;const p=mappedVectorPoint(project,geom.coordinates,f.properties,'vt:'+name+':'+(f.id??at.x+':'+at.y+':'+i));if(p)streetPoints.push(p);}
  }
  // Shortbread separates street labels from geometry. Use named line midpoints
  // only as modeled location guides, never as an observed traffic sign.
  if(project.appearance==='photoreal'&&tile.layers.street_labels){
    const layer=tile.layers.street_labels;
    for(let i=0;i<layer.length&&streetPoints.length<12000;i++){
      const f=layer.feature(i);if(f.type!==2||f.properties.tunnel)continue;
      const g=f.toGeoJSON(at.x,at.y,EARTH_VECTOR_ZOOM).geometry;
      const line=g.type==='LineString'?g.coordinates:g.type==='MultiLineString'?g.coordinates[0]:undefined;
      if(!line||line.length<2)continue;
      const middle=Math.floor((line.length-1)/2),a=line[middle],b=line[middle+1];
      const p=mappedVectorPoint(project,[(a[0]+b[0])/2,(a[1]+b[1])/2],f.properties,'vt:street_labels:'+at.x+':'+at.y+':'+i);
      if(p)streetPoints.push({...p,kind:'road',placement:'guide-estimate'});
    }
  }
  // Large footprints are drawn first so mapped building parts can supply more precise heights.
  for (const name of selectedLayers) {
    const layer = tile.layers[name];
    if (!layer) continue;
    for (let i=0;i<layer.length;i++) {
      const feature=layer.feature(i);
      if (feature.type<2) continue;
      const tags=mapProperties(name,feature.properties);
      if (!tags) continue;
      const {geometry}=feature.toGeoJSON(at.x,at.y,EARTH_VECTOR_ZOOM);
      const boundsEdge=at.x<1||at.x===TILE_SPAN-1||at.y<32||at.y>=TILE_SPAN-32;
      if (boundsEdge&&'coordinates' in geometry) {
        const wrapCoordinates=(coordinates:unknown[]):void=>{
          if (typeof coordinates[0]==='number'&&typeof coordinates[1]==='number') {
            coordinates[0]=wrap(coordinates[0]+180,360)-180;
            coordinates[1]=Math.max(-85,Math.min(85,coordinates[1]));
          } else for (const row of coordinates) if (Array.isArray(row)) wrapCoordinates(row);
        };
        wrapCoordinates(geometry.coordinates);
      }
      const identity=feature.id===undefined?undefined:`${name}:${feature.id}`;
      features.push({geometry,properties:{name:feature.properties.name,'name:ja':feature.properties['name:ja']??feature.properties.name_ja,'name:en':feature.properties['name:en']??feature.properties.name_en,...tags,'earth:vector-id':identity}});
    }
  }
  const index=new VectorIndex(project,{type:'FeatureCollection',features});
  pointIndex.set(index,streetPoints);return index;
}

const pointIndex=new WeakMap<VectorIndex,StreetLocal[]>();
function joinTileFeatures(indices:VectorIndex[],bounds:Bounds) {
  const found:VectorShape[]=[];
  const polygons=new Map<string,Extract<VectorShape,{type:'area'}>[]>();
  const lines=new Set<string>();
  for (const index of indices) for (const shape of index.query(bounds)) {
    const id=shape.tags['earth:vector-id'];
    if (!id) { found.push(shape);continue; }
    if (shape.type==='line') {
      const key=`${id}:${shape.a.x},${shape.a.z}:${shape.b.x},${shape.b.z}`;
      if (!lines.has(key)) { lines.add(key);found.push(shape); }
    } else {
      const parts=polygons.get(String(id))??[];
      parts.push(shape);polygons.set(String(id),parts);
    }
  }
  const contains=(outer:Bounds,inner:Bounds)=>outer[0]<=inner[0]+.01&&outer[1]<=inner[1]+.01&&outer[2]>=inner[2]-.01&&outer[3]>=inner[3]-.01;
  const area=(shape:VectorShape)=>(shape.bounds[2]-shape.bounds[0])*(shape.bounds[3]-shape.bounds[1]);
  for (const parts of polygons.values()) {
    const kept:typeof parts=[];
    for (const shape of parts.sort((a,b)=>area(b)-area(a))) {
      if (!kept.some(other=>contains(other.bounds,shape.bounds))) kept.push(shape);
    }
    found.push(...kept);
  }
  // Apply building parts after the full footprints and keep land use underneath roads and water.
  return found.sort((a,b)=>Number(String(a.tags['earth:vector-id']).startsWith('building_parts:'))-
    Number(String(b.tags['earth:vector-id']).startsWith('building_parts:')));
}

export class EarthVectorTiles {
  private decoded=new Map<string,{result:Promise<VectorIndex|undefined>; failed?:number}>();

  constructor(private project:EarthProject,private readTile:TileReader, private decode:DecodeBrotli,
    private cache?:VectorTileCache,private offline=false,private transferred:()=>number=()=>0) {}

  get bytes() {return this.transferred();}

  retry() {for (const [key,row] of this.decoded) if (row.failed) this.decoded.delete(key);}

  private async load(at:VectorTilePosition,key:string) {
    const parse=async(data:Uint8Array<ArrayBuffer>)=>data.length?decodeEarthVectorTile(this.project,at,await this.decode(data,MAX_RAW_TILE)):undefined;
    const cached=await this.cache?.read(key).catch(()=>undefined);
    if (cached&&cached.byteLength<=MAX_EARTH_VECTOR_TILE) {
      try {return await parse(new Uint8Array(cached));}
      catch { /* Try the published bytes if cached data is corrupt. */ }
    }
    if (this.offline) throw new Error('Earth vector tile is missing from offline storage');
    const data=await this.readTile(at)??new Uint8Array();
    const index=await parse(data);
    await this.cache?.write(key,data.buffer).catch(()=>{});
    return index;
  }

  private key(at:VectorTilePosition) {
    return `versatiles:${EARTH_VECTOR_VERSION}:${EARTH_VECTOR_ZOOM}/${at.x}/${at.y}`;
  }

  private tile(at:VectorTilePosition) {
    const key=this.key(at);
    let row=this.decoded.get(key);
    this.decoded.delete(key);
    if (!row||(row.failed??Infinity)<Date.now()) {
      const next:{result:Promise<VectorIndex|undefined>;failed?:number}={result:this.load(at,key).catch(error=>{
        next.failed=Date.now()+60_000;
        throw error;
      })};
      row=next;
    }
    this.decoded.set(key,row);
    if (this.decoded.size>12) this.decoded.delete(this.decoded.keys().next().value!);
    return row.result;
  }

  async chunk(bounds:Bounds) {
    const tiles=await Promise.allSettled(earthVectorTiles(this.project,bounds).map(at=>this.tile(at)));
    const indices=tiles.flatMap(tile=>tile.status==='fulfilled'&&tile.value?[tile.value]:[]);
    const state=tiles.some(tile=>tile.status==='rejected')?'failed':indices.length?'ready':'unmapped';
    const [l,f,r,b]=bounds;
    return {state,features:withStreetPoints(joinTileFeatures(indices,bounds),indices.flatMap(index=>(pointIndex.get(index)??[]).filter(p=>p.x>=l&&p.x<=r&&p.z>=f&&p.z<=b)))} as const;
  }

  async downloadArea(metres:number,signal:AbortSignal) {
    const radius=metres/2+32;
    const tiles=earthVectorTiles(this.project,[-radius,-radius,radius,radius]);
    let saved=0;
    await Promise.all(Array.from({length:3},async()=>{
      while (tiles.length) {
        signal.throwIfAborted();
        const at=tiles.shift()!;
        try {await this.tile(at);if (await this.cache?.read(this.key(at))) saved++;}
        catch { /* Each tile can be recovered independently. */ }
      }
      signal.throwIfAborted();
    }));
    return saved;
  }
}
