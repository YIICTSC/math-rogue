// Local PLATEAU CityGML 2.0. Inline surfaces only. Never resolve external references.
import {parseFeatures,MAX_VECTOR_BYTES,MAX_VERTICES} from '../vectors.mjs';
const GML='http://www.opengis.net/gml';
const BLDG='http://www.opengis.net/citygml/building/2.0';
const all=(node,ns,tag)=>Array.from(node.getElementsByTagNameNS(ns,tag));
const geographic=crs=>/(?:[:/])6697$/.test(crs);

export function cityGmlToFeatures(xml){
 if(typeof xml!=='string'||xml.length>MAX_VECTOR_BYTES||/<!\s*(?:DOCTYPE|ENTITY)/i.test(xml))throw Error('Unsupported XML');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.getElementsByTagNameNS('*','parsererror').length)throw Error('Invalid XML');
 const envelope=all(doc,GML,'Envelope')[0],crs=envelope?.getAttribute('srsName')??'';
 if(!geographic(crs))throw Error('Only PLATEAU EPSG:6697 supported');
 const buildings=[...all(doc,BLDG,'Building'),...all(doc,BLDG,'BuildingPart')];
 if(buildings.length>2000)throw Error('Building limit');
 let vertices=0;
 const readRing=(ring,poly)=>{
  const pos=all(ring,GML,'posList')[0];
  if(!pos)return undefined;
  if(!geographic(pos.getAttribute('srsName')||poly.getAttribute('srsName')||crs))throw Error('Mixed CRS');
  if((pos.getAttribute('srsDimension')||envelope.getAttribute('srsDimension')||'3')!=='3')throw Error('Expected 3D positions');
  const nums=(pos.textContent??'').trim().split(/\s+/).map(Number);
  if(nums.length<12||nums.length%3||nums.length>MAX_VERTICES*3)throw Error('Invalid posList');
  const coords=[];
  for(let i=0;i<nums.length;i+=3){
   const [lat,lon,h]=nums.slice(i,i+3);
   if(++vertices>MAX_VERTICES||!Number.isFinite(h)||Math.abs(h)>15000||
      !Number.isFinite(lat)||Math.abs(lat)>85||!Number.isFinite(lon)||Math.abs(lon)>180)throw Error('Invalid vertex');
   coords.push([lon,lat,h]);
  }
  if(coords[0].some((n,i)=>n!==coords.at(-1)[i]))throw Error('Open ring');
  return coords;
 };
 const cache=new WeakMap();
 const readSurface=poly=>{
  if(cache.has(poly))return cache.get(poly);
  const ring=all(poly,GML,'exterior')[0];
  const outer=ring&&readRing(ring,poly);
  if(!outer)return undefined;
  const inner=all(poly,GML,'interior').map(hole=>readRing(hole,poly)).filter(Boolean);
  let twiceArea=0,min=Infinity,max=-Infinity;
  const [ox,oy]=outer[0];
  for(let i=0;i<outer.length-1;i++){
   const [x,y,z]=outer[i], [nx,ny]=outer[i+1];
   twiceArea+=(x-ox)*(ny-oy)-(nx-ox)*(y-oy);
   min=Math.min(min,z);max=Math.max(max,z);
  }
  const surface={rings:[outer,...inner],area:Math.abs(twiceArea),min,max};
  cache.set(poly,surface);return surface;
 };
 const own=(node,name)=>all(node,BLDG,name).filter(child=>{
  let p=child.parentNode;
  while(p&&p!==node){if(p.namespaceURI===BLDG&&['Building','BuildingPart'].includes(p.localName))return false;p=p.parentNode;}
  return p===node;
 });
 const surfaces=(node,names)=>[...new Set(names.flatMap(tag=>own(node,tag).flatMap(el=>all(el,GML,'Polygon'))))]
  .map(readSurface).filter(Boolean);
 const features=[];
 for(const building of buildings){
  const measured=own(building,'measuredHeight')[0], height=Number(measured?.textContent);
  const levels=Number(own(building,'storeysAboveGround')[0]?.textContent);
  const defaults={building:'yes',...(levels>0?{'building:levels':levels}:{}),height:measured?.getAttribute('uom')==='m'&&height>0?height:levels>0?levels*3:6};
  const groundFaces=surfaces(building,['GroundSurface','OuterFloorSurface']).filter(p=>p.area>1e-12);
  const roofs=surfaces(building,['RoofSurface']).filter(p=>p.area>1e-12);
  const lod2=surfaces(building,['lod2Solid','WallSurface','RoofSurface','GroundSurface']);
  const lod1=lod2.length?[]:surfaces(building,['lod1Solid']);
  const solid=lod2.length?lod2:lod1;
  const floor=solid.reduce((min,p)=>Math.min(min,p.min),Infinity);
  const ceiling=solid.reduce((max,p)=>Math.max(max,p.max),-Infinity);
  const verified=lod2.length>0&&ceiling-floor>1||lod1.length>0&&ceiling-floor>1;
  const flat=surfaces(building,['lod0FootPrint','lod0RoofEdge']).filter(p=>p.area>1e-12);
  const feet=groundFaces.length?groundFaces:verified?
    solid.filter(p=>p.area>1e-12&&p.max<=floor+1.5):[];
  const base=feet.length?feet:flat.length?flat:verified?solid.filter(p=>p.area>1e-12&&p.max>=ceiling-1):[];
  const add=(surface,properties)=>{
   if(features.length>=2000)throw Error('Feature limit');
   features.push({type:'Feature',properties,geometry:{type:'Polygon',coordinates:surface.rings}});
  };
  const properties=verified?{...defaults,height:ceiling-floor,'plateau:ground':floor,'plateau:lod':lod2.length?2:1,'roof:shape':'flat'}:defaults;
  for(const face of base)add(face,properties);
  if(verified&&lod2.length)for(const roof of roofs)add(roof,{...properties,'plateau:roof':true});
 }
 if(!features.length)throw Error('No supported footprints');
 return {type:'FeatureCollection',features};
}
export function parseCityGml(region,xml){return parseFeatures(region,cityGmlToFeatures(xml));}
