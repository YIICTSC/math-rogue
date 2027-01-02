import type {GeoPoint} from './atlas';
import {streetDistance,streetText,streetLicense,validGeo,type StreetPhoto} from './streetDetails';
const MAX_BYTES=1024*1024, TTL=15*60*1000, COOLDOWN=60_000;
const cache=new Map<string,{at:number;photos:StreetPhoto[]}>();
let last=0;
const text=(v:unknown)=>{const e=new DOMParser().parseFromString(String(v??''),'text/html');return streetText(e.body.textContent,220);};
function httpsHost(value:unknown,hosts:RegExp){if(typeof value!=='string')return;try{const u=new URL(value);if(u.protocol==='https:'&&hosts.test(u.hostname)&&!u.username&&!u.password)return u.href;}catch{}}
async function getJson(url:string,signal:AbortSignal){
 const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
 if(!r.ok)throw new Error('source '+r.status);
 if(Number(r.headers.get('Content-Length'))>MAX_BYTES)throw new Error('source too large');
 const reader=r.body?.getReader();if(!reader)throw new Error('source unavailable');
 const chunks:Uint8Array[]=[];let n=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX_BYTES)throw new Error('source too large');chunks.push(value);}}
 finally{void reader.cancel().catch(()=>{});}
 const b=new Uint8Array(n);let i=0;for(const c of chunks){b.set(c,i);i+=c.length;}return JSON.parse(new TextDecoder().decode(b));
}
type KartaRow={id?:string|number;lat?:string|number;lng?:string|number;visibility?:string;status?:string;autoImgProcessingResult?:string;autoImgProcessingStatus?:string;projection?:string;fileurlTh?:string;fileurlLTh?:string;fileurl?:string;heading?:string|number;shotDate?:string;sequenceId?:string|number;sequenceIndex?:string|number;sequence?:{id?:string|number;username?:string;userId?:string|number};username?:string};
export function kartaPhotos(raw:unknown,center:GeoPoint):StreetPhoto[]{
 const r=raw as {status?:{apiCode?:number};result?:{data?:KartaRow[]}};
 if(r?.status?.apiCode!==600||!Array.isArray(r.result?.data))return [];
 return r.result.data.slice(0,12).flatMap(p=>{
  const lat=Number(p.lat),lon=Number(p.lng),id=String(p.id??''),seq=String(p.sequenceId??p.sequence?.id??''),index=String(p.sequenceIndex??'');
  // Only the provider's expressly processed public/blurred photographs (no raw uploads).
  if(!validGeo({lat,lon})||streetDistance(center,{lat,lon})>500||!/^\d+$/.test(id)||!/^\d+$/.test(seq)||!/^\d+$/.test(index)||p.visibility!=='public'||p.status!=='active'||p.autoImgProcessingStatus!=='FINISHED'||p.autoImgProcessingResult!=='BLURRED')return [];
  const src=httpsHost(p.fileurlTh??p.fileurlLTh,/^(?:storage\d+\.)?(?:openstreetcam\.org|kartaview\.org)$/i);
  if(!src)return [];
  const heading=Number(p.heading),artist=streetText(p.username??p.sequence?.username)||('KartaView contributor '+streetText(String(p.sequence?.userId??'unknown')));
  return [{id:'kv:'+id,lat,lon,name:'KartaView '+id,title:'KartaView photo '+id,artist:'Grab and '+artist,license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',source:`https://kartaview.org/details/${seq}/${index}`,provider:'kartaview' as const,image:src,heading:Number.isFinite(heading)&&heading>=0&&heading<360?heading:undefined,captured:streetText(p.shotDate,40)}];
 });
}
type CommonsPage={pageid:number;title:string;coordinates?:{lat:number;lon:number;primary?:boolean;globe?:string}[];imageinfo?:{mime:string;thumburl:string;extmetadata?:Record<string,{value:string}>}[]};
export function commonsPhotos(raw:unknown,center:GeoPoint):StreetPhoto[]{
 const r=raw as {query?:{pages?:CommonsPage[]}};
 if(!Array.isArray(r?.query?.pages))return [];
 return r.query.pages.slice(0,30).flatMap(p=>{
  const c=p.coordinates?.find(c=>c.primary&&c.globe==='earth'),i=p.imageinfo?.[0],m=i?.extmetadata,field=(k:string)=>m?.[k]?.value??'';
  if(!c||!validGeo(c)||streetDistance(center,c)>850||!i||!['image/jpeg','image/png','image/webp'].includes(i.mime)||!Number.isSafeInteger(p.pageid)||p.pageid<1)return [];
  const license=text(field('LicenseShortName')),licenseUrl=field('LicenseUrl').replace(/^http:/,'https:').replace(/\/$/,'')+'/',artist=text(field('Artist')),name=streetText(p.title?.replace(/^File:/,''),160);
  // Avoid unrelated portraits, interiors, train close-ups and unknown license restrictions.
  if(!name||!artist||!streetLicense(license,licenseUrl)||text(field('Restrictions'))||!/street|road|station|city hall|library|school|landscape|park|bridge|building|square|bus stop|view|mountain|寺|神社|駅|市役所|学校|図書館|公園|道路|橋|風景|街|通り/i.test(name)||/ticket|platform|portrait|interior|train stopping|machine|人物|車内|ホーム|改札/i.test(name))return [];
  const image=httpsHost(i.thumburl,/^(?:upload|thumb)\.wikimedia\.org$/);
  if(!image)return [];
  const heading=Number(field('GPSImgDirection'));
  return [{id:'commons:'+p.pageid,lat:c.lat,lon:c.lon,name,title:name,artist,license,licenseUrl,source:'https://commons.wikimedia.org/?curid='+p.pageid,provider:'commons' as const,image,heading:field('GPSImgDirection')&&Number.isFinite(heading)&&heading>=0&&heading<360?heading:undefined}];
 });
}
export function nearbyPhotos(rows:readonly StreetPhoto[],center:GeoPoint){return rows.filter(p=>validGeo(p)&&streetDistance(center,p)<=850).sort((a,b)=>streetDistance(center,a)-streetDistance(center,b)).slice(0,12);}
export async function requestStreetPhotos(center:GeoPoint,signal:AbortSignal){
 if(!validGeo(center))throw new Error('invalid game coordinate');
 const key=center.lat.toFixed(3)+','+center.lon.toFixed(3),old=cache.get(key);
 if(old&&Date.now()-old.at<TTL)return nearbyPhotos(old.photos,center);
 if(Date.now()-last<COOLDOWN)throw new Error('cooldown');
 last=Date.now();
 const q=new URLSearchParams({lat:center.lat.toFixed(6),lng:center.lon.toFixed(6),radius:'300',zoomLevel:'18',itemsPerPage:'12',page:'1',join:'sequence'});
 let photos:StreetPhoto[]=[],answered=false;
 const bounded=async(url:string)=>{const ctl=new AbortController(),abort=()=>ctl.abort(),timer=setTimeout(abort,10000);signal.addEventListener('abort',abort,{once:true});try{if(signal.aborted)abort();return await getJson(url,ctl.signal);}finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}};
 try{const raw=await bounded('https://api.kartaview.org/2.0/photo/?'+q);photos=kartaPhotos(raw,center);answered=photos.length>0;}catch{}
 if(!photos.length&&!signal.aborted){
  const a=new URLSearchParams({action:'query',format:'json',formatversion:'2',generator:'geosearch',ggscoord:center.lat.toFixed(6)+'|'+center.lon.toFixed(6),ggsradius:'850',ggslimit:'30',ggsnamespace:'6',prop:'coordinates|imageinfo',iiprop:'url|mime|size|extmetadata',iiurlwidth:'640',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|GPSImgDirection|Restrictions',origin:'*'});
  try{const raw=await bounded('https://commons.wikimedia.org/w/api.php?'+a);if(raw?.error)throw new Error('Commons query failed');photos=commonsPhotos(raw,center);answered=true;}catch{}
 }
 if(signal.aborted)throw new Error('cancelled');
 if(!answered)throw new Error('sources unavailable');
 cache.set(key,{at:Date.now(),photos});while(cache.size>6)cache.delete(cache.keys().next().value!);
 return nearbyPhotos(photos,center);
}
