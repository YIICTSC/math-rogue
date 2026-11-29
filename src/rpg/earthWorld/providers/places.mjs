// Explicit development-only address lookup. GSI's map search is not a guaranteed public API.
// Never send a query without a user click, never include device location, no background requests.
export function parsePlaces(value){
 if(!Array.isArray(value))throw Error('Invalid search result');
 return value.slice(0,100).flatMap(f=>{const c=f?.geometry?.coordinates,t=f?.properties?.title;if(f?.geometry?.type!=='Point'||!Array.isArray(c)||!Number.isFinite(c[0])||Math.abs(c[0])>180||!Number.isFinite(c[1])||Math.abs(c[1])>85||typeof t!=='string'||!t.trim())return [];return [{name:t.slice(0,120),lat:c[1],lon:c[0]}];}).slice(0,12);
}
let last=0;
export async function searchPlaces(query,signal){
 const q=query.trim();if(q.length<2||q.length>80)throw Error('Invalid query');if(Date.now()-last<5000)throw Error('Search cooldown');last=Date.now();
 const res=await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+encodeURIComponent(q),{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});if(!res.ok||!res.body)throw Error('Search unavailable');
 const reader=res.body.getReader(),parts=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>256*1024)throw Error('Search response too large');parts.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return parsePlaces(JSON.parse(await new Blob(parts).text()));
}
export function mapLinkCoordinates(text){
 const url=new URL(text.trim());if(url.protocol!=='https:'||url.hostname!=='maps.gsi.go.jp')throw Error('Expected GSI Maps URL');const [zoom,lat,lon]=url.hash.slice(1).split('/');
 const a=Number(lat),b=Number(lon);if(!zoom||!lat||!lon||!Number.isFinite(a)||Math.abs(a)>85||!Number.isFinite(b)||Math.abs(b)>180)throw Error('Invalid map location');return {lat:a,lon:b};
}
