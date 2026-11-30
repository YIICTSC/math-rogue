// Place lookup is user-initiated and uses the provider selected in the search form.
export function parsePlaces(value){
 if(!Array.isArray(value))throw Error('Invalid search result');
 return value.slice(0,100).flatMap(f=>{const c=f?.geometry?.coordinates,t=f?.properties?.title;if(f?.geometry?.type!=='Point'||!Array.isArray(c)||!Number.isFinite(c[0])||Math.abs(c[0])>180||!Number.isFinite(c[1])||Math.abs(c[1])>85||typeof t!=='string'||!t.trim())return [];return [{name:t.slice(0,120),lat:c[1],lon:c[0]}];}).slice(0,12);
}
let last=0,worldRetryAt=0;
export function parseWorldPlaces(value){
 if(value?.type!=='FeatureCollection'||!Array.isArray(value.features))throw Error('Invalid world search result');
 return parsePlaces(value.features.slice(0,24).map(feature=>{
  const p=feature?.properties;
  const parts=[p?.name,p?.city,p?.state,p?.country].filter(n=>typeof n==='string'&&n.trim());
  return {geometry:feature?.geometry,properties:{title:[...new Set(parts)].join(' · ')}};
 }));
}
export async function searchPlaces(query,signal,world=false){
 const q=query.trim();if(q.length<2||q.length>80)throw Error('Invalid query');if(Date.now()-last<5000||world&&Date.now()<worldRetryAt)throw Error('Search cooldown');last=Date.now();
 const request=new URL(world?'https://geocode.versatiles.org/api/':'https://msearch.gsi.go.jp/address-search/AddressSearch');
 request.searchParams.set('q',q);
 if(world)request.searchParams.set('limit','10');
 const res=await fetch(request,{signal,credentials:'omit',referrerPolicy:world?'strict-origin-when-cross-origin':'no-referrer',redirect:'error'});
 if(world&&res.status===429){const retry=res.headers.get('retry-after')??'';const delay=/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now();worldRetryAt=Date.now()+(delay>0&&Number.isFinite(delay)?delay:60000);}
 if(!res.ok||!res.body)throw Error('Search unavailable');
 const reader=res.body.getReader(),parts=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>256*1024)throw Error('Search response too large');parts.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 const data=JSON.parse(await new Blob(parts).text());
 return world?parseWorldPlaces(data):parsePlaces(data);
}
export function mapLinkCoordinates(text){
 const url=new URL(text.trim());if(url.protocol!=='https:'||url.hostname!=='maps.gsi.go.jp')throw Error('Expected GSI Maps URL');const [zoom,lat,lon]=url.hash.slice(1).split('/');
 const a=Number(lat),b=Number(lon);if(!zoom||!lat||!lon||!Number.isFinite(a)||Math.abs(a)>85||!Number.isFinite(b)||Math.abs(b)>180)throw Error('Invalid map location');return {lat:a,lon:b};
}
