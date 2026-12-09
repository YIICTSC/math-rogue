import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {earthXY,type EarthProject} from './atlas';
import type {VectorShape} from './vectorAtlas';
import {EARTH_VECTOR_ZOOM,type VectorTilePosition} from './vectorArchive';

type Point={x:number;z:number};
export function pinFeatureName(tags:Record<string,unknown>,language:string) {
 const preferred=language==='ENGLISH'?['name:en','name_en','name']:['name:ja','name_ja','name'];
 return [...preferred,'name:en','name_en'].map(key=>tags[key]).find((name):name is string=>typeof name==='string'&&!!name.trim())?.trim().slice(0,80);
}
function contains(ring:readonly Point[]) {
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a.z>0)!==(b.z>0)&&0<(b.x-a.x)*(-a.z)/(b.z-a.z)+a.x)inside=!inside;
 }
 return inside;
}
export function nameAtPin(shapes:readonly VectorShape[],language:string) {
 const ranked=shapes.flatMap(shape=>{
  if(shape.type!=='area'||!shape.rings.length||!contains(shape.rings[0])||shape.rings.slice(1).some(contains))return [];
  const name=pinFeatureName(shape.tags,language);
  if(!name)return [];
  const [x,z,e,s]=shape.bounds;
  return [{name,area:(e-x)*(s-z),rank:shape.kind==='building'?0:shape.kind==='land'?1:2}];
 });
 return ranked.sort((a,b)=>a.rank-b.rank||a.area-b.area)[0]?.name;
}

export function localityAtPin(project:EarthProject,at:VectorTilePosition,raw:Uint8Array,language:string) {
 const tile=new VectorTile(new PbfReader(raw));
 const names:{name:string;distance:number;rank:number}[]=[];
 for(const [layerName,layer] of Object.entries(tile.layers)){
  if(!/^(places?|place_labels?|settlements?|localities|locality|pois?|points_of_interest|sites)$/.test(layerName))continue;
  for(let i=0;i<layer.length;i++){
   const feature=layer.feature(i),name=pinFeatureName(feature.properties,language);
   if(!name||feature.type!==1)continue;
   const kind=String(feature.properties.kind??feature.properties.class??'');
   const locality=/^(city|town|village|hamlet|suburb|neighbourhood|neighborhood|quarter|locality|borough|municipality|district|township)$/.test(kind);
   const geom=feature.toGeoJSON(at.x,at.y,EARTH_VECTOR_ZOOM).geometry;
   if(geom.type!=='Point')continue;
   const p=earthXY(project,{lon:geom.coordinates[0],lat:geom.coordinates[1]});
   if(!p)continue;
   const distance=Math.hypot(p.x,p.z);
   if(locality?distance<=4500:distance<=20)names.push({name,distance,rank:locality?1:0});
  }
 }
 return names.sort((a,b)=>a.rank-b.rank||a.distance-b.distance)[0];
}
