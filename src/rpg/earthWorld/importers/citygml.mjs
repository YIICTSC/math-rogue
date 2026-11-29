// Read only local PLATEAU CityGML LOD0 exterior footprints. No remote XML references.
import {parseFeatures,MAX_VECTOR_BYTES,MAX_VERTICES} from '../vectors.mjs';
const GML='http://www.opengis.net/gml';
const BLDG='http://www.opengis.net/citygml/building/2.0';
const all=(node,ns,tag)=>Array.from(node.getElementsByTagNameNS(ns,tag));
export function cityGmlToFeatures(xml){
 if(typeof xml!=='string'||xml.length>MAX_VECTOR_BYTES||/<!\s*(?:DOCTYPE|ENTITY)/i.test(xml))throw Error('Unsupported XML');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.getElementsByTagNameNS('*','parsererror').length)throw Error('Invalid XML');
 const envelope=all(doc,GML,'Envelope')[0],crs=envelope?.getAttribute('srsName')??'';
 if(!/(?:[:/])6697$/.test(crs))throw Error('Only PLATEAU EPSG:6697 supported');
 const buildings=all(doc,BLDG,'Building');if(buildings.length>2000)throw Error('Building limit');
 let vertices=0;const features=[];
 for(const b of buildings){
 const measured=all(b,BLDG,'measuredHeight')[0],height=Number(measured?.textContent);
 const levels=Number(all(b,BLDG,'storeysAboveGround')[0]?.textContent);
 const footprints=all(b,BLDG,'lod0FootPrint'),roofs=all(b,BLDG,'lod0RoofEdge');
 for(const part of footprints.length?footprints:roofs){
 for(const poly of all(part,GML,'Polygon')){
 const ring=all(poly,GML,'exterior')[0],pos=ring&&all(ring,GML,'posList')[0];if(!pos)continue;
 const localCrs=pos.getAttribute('srsName')||poly.getAttribute('srsName')||crs;
 if(!/(?:[:/])6697$/.test(localCrs))throw Error('Mixed CRS');
 const dim=pos.getAttribute('srsDimension')||envelope.getAttribute('srsDimension')||'3';if(dim!=='3')throw Error('Expected 3D positions');
 const nums=(pos.textContent??'').trim().split(/\s+/).map(Number);if(nums.length<12||nums.length%3||nums.length>MAX_VERTICES*3)throw Error('Invalid posList');
 const coords=[];for(let i=0;i<nums.length;i+=3){const [lat,lon,h]=nums.slice(i,i+3);if(++vertices>MAX_VERTICES||!Number.isFinite(h)||!Number.isFinite(lat)||Math.abs(lat)>85||!Number.isFinite(lon)||Math.abs(lon)>180)throw Error('Invalid vertex');coords.push([lon,lat]);}
 if(coords[0][0]!==coords.at(-1)[0]||coords[0][1]!==coords.at(-1)[1])throw Error('Open ring');
 if(features.length>=2000)throw Error('Feature limit');
 features.push({type:'Feature',properties:{building:'yes',height:measured&&measured.getAttribute('uom')==='m'&&Number.isFinite(height)&&height>0?height:Number.isFinite(levels)&&levels>0?levels*3:6},geometry:{type:'Polygon',coordinates:[coords]}});
 }
 }
 }
 if(!features.length)throw Error('No supported footprints');return {type:'FeatureCollection',features};
}
export function parseCityGml(region,xml){return parseFeatures(region,cityGmlToFeatures(xml));}
