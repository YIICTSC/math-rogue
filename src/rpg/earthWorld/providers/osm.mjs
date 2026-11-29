// Development preview only. No prefetch, no classroom-wide automatic requests.
// Public Overpass endpoints are not a production tile service.
import {toGeo} from '../core.mjs';
import {parseFeatures,MAX_VECTOR_BYTES} from '../vectors.mjs';
const ENDPOINT='https://overpass-api.de/api/interpreter';
let lastRequest=0;
export function overpassQuery(region){
 const sw=toGeo(region,-256,256),ne=toGeo(region,256,-256);
 if(sw.lon>=ne.lon||sw.lat>=ne.lat)throw Error('Unsupported bounding box');
 const box=[sw.lat,sw.lon,ne.lat,ne.lon].map(n=>n.toFixed(6)).join(',');
 return '[out:json][timeout:15][maxsize:8388608];(way["building"]('+box+');way["highway"]('+box+');way["railway"]('+box+');way["waterway"]('+box+');way["natural"="water"]('+box+'););out geom;';
}
export function overpassFeatures(input){
 if(!input||!Array.isArray(input.elements)||input.elements.length>2000)throw Error('Too many features');
 let vertices=0;const features=[];
 for(const e of input.elements){
  if(e?.type!=='way'||!Array.isArray(e.geometry)||!e.tags)continue;
  if(e.geometry.length<2)continue;
  const coordinates=e.geometry.map(p=>{if(++vertices>20000||!Number.isFinite(p?.lat)||!Number.isFinite(p?.lon))throw Error('Invalid geometry');return [p.lon,p.lat];});
  const a=coordinates[0],b=coordinates.at(-1),closed=coordinates.length>=4&&a[0]===b[0]&&a[1]===b[1];
  if(e.tags.building&&!closed)continue;
  const polygon=closed&&(e.tags.building||e.tags.natural==='water');
  features.push({type:'Feature',properties:e.tags,geometry:{type:polygon?'Polygon':'LineString',coordinates:polygon?[coordinates]:coordinates}});
 }
 return {type:'FeatureCollection',features};
}
export async function loadOSM(region,{signal}={}){
 const now=Date.now();if(now-lastRequest<60000)throw Error('Wait at least one minute');const query=overpassQuery(region);lastRequest=now;
 const response=await fetch(ENDPOINT+'?data='+encodeURIComponent(query),{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});if(!response.ok)throw Error('Overpass HTTP '+response.status);
 if(Number(response.headers.get('content-length'))>MAX_VECTOR_BYTES||!response.body)throw Error('Response too large');
 const reader=response.body.getReader();let count=0;const pieces=[];try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>MAX_VECTOR_BYTES)throw Error('Response too large');pieces.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return parseFeatures(region,overpassFeatures(JSON.parse(await new Blob(pieces).text())));
}
