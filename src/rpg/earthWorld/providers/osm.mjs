// Development preview only. No prefetch, no classroom-wide automatic requests.
// Public Overpass endpoints are not a production tile service.
import {toGeo} from '../core.mjs';
import {parseFeatures,MAX_VECTOR_BYTES} from '../vectors.mjs';
export const OSM_ENDPOINTS=Object.freeze({primary:'https://overpass-api.de/api/interpreter',alternate:'https://overpass.private.coffee/api/interpreter'});
export const OSM_TIMEOUT_MS=45000;
const COOLDOWN=60000,TTL=15*60000,MAX_CACHE=4;
function osmError(code,status=0){return Object.assign(new Error('OSM '+code+(status?' '+status:'')),{code,status});}
export function overpassQuery(region,center={x:0,z:0}){
 if(!Number.isSafeInteger(center.x)||!Number.isSafeInteger(center.z)||Math.abs(center.x)>=region.size/2||Math.abs(center.z)>=region.size/2)throw osmError('bounds');
 const sw=toGeo(region,center.x-128,center.z+128),ne=toGeo(region,center.x+128,center.z-128);
 if(sw.lon>=ne.lon||sw.lat>=ne.lat)throw Error('Unsupported bounding box');
 const box=[sw.lat,sw.lon,ne.lat,ne.lon].map(n=>n.toFixed(6)).join(',');
 return '[out:json][timeout:25][maxsize:8388608];(way["building"]('+box+');way["highway"]('+box+');way["railway"]('+box+');way["waterway"]('+box+');way["natural"="water"]('+box+'););out geom;';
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
// Manual requests only, across both endpoints. Never switch automatically after rate limiting.
// The cache is deliberately small and disposable, independent of saved builds.
export function createOSMLoader({fetcher=(...args)=>fetch(...args),now=()=>Date.now()}={}){
 const cache=new Map();let nextRequest=0;
 /**
 * @param {any} region
 * @param {{signal?:AbortSignal,center?:{x:number,z:number},provider?:string}} [options] */
 return async function loadOSM(region,{signal,center={x:0,z:0},provider='primary'}={}){
  if(!Object.hasOwn(OSM_ENDPOINTS,provider))throw osmError('provider');
  const query=overpassQuery(region,center),key=JSON.stringify([region.lat,region.lon,region.size,query]);
  const t=now(),hit=cache.get(key);if(signal?.aborted)throw osmError('timeout');
  if(hit&&t-hit.at<TTL){cache.delete(key);cache.set(key,hit);return hit.features;}
  cache.delete(key);if(t<nextRequest)throw osmError('cooldown');
  nextRequest=t+COOLDOWN;
  let response;
  try{response=await fetcher(OSM_ENDPOINTS[provider]+'?data='+encodeURIComponent(query),{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});}catch{throw osmError(signal?.aborted?'timeout':'network');}
  if(!response.ok){
   if(response.status===429||response.status===406||response.status===503){const header=response.headers.get('retry-after');const n=Number(header);const delay=header===null?0:Number.isFinite(n)?n*1000:Date.parse(header)-now();if(Number.isFinite(delay)&&delay>0)nextRequest=Math.max(nextRequest,now()+Math.min(delay,86400000));}
   throw osmError('http',response.status);
  }
  if(Number(response.headers.get('content-length'))>MAX_VECTOR_BYTES)throw osmError('limit');
  if(!response.body)throw osmError('response');
  const reader=response.body.getReader();let count=0;const pieces=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>MAX_VECTOR_BYTES)throw osmError('limit');pieces.push(value);}}catch(error){if(error?.code==='limit')throw error;throw osmError(signal?.aborted?'timeout':'network');}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  if(signal?.aborted)throw osmError('timeout');
  let raw;try{raw=JSON.parse(await new Blob(pieces).text());}catch{throw osmError('response');}
  if(raw?.remark)throw osmError('incomplete'); // Overpass can return HTTP 200 with a partial runtime-error payload.
  if(!Array.isArray(raw?.elements))throw osmError('response');
  if(raw.elements.length>2000)throw osmError('limit');
  let features;try{features=parseFeatures(region,overpassFeatures(raw));}catch(error){throw osmError(/Too many features|Invalid geometry|Invalid vertex/i.test(String(error))?'limit':'response');}
  cache.set(key,{at:now(),features});while(cache.size>MAX_CACHE)cache.delete(cache.keys().next().value);
  return features;
 };
}
export const loadOSM=createOSMLoader();
