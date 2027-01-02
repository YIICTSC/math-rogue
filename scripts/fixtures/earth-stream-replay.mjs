import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const base=new URL('./earth-stream-ranges/',import.meta.url);
const archive='https://download.versatiles.org/osm-vector/osm-vector.20261027.versatiles';
const receipt=JSON.parse(await readFile(new URL('receipt.json',base),'utf8'));
// Exact captured ranges from the official versioned download. CI only; never
// installed into public, never imported by the product or read by a real player.
export async function replayEarthRange(route){
 const r=route.request(),match=r.headers().range?.match(/^bytes=(\d+)-(\d+)$/);
 const row=match&&receipt.list.find(x=>x.name===match[1]+'-'+match[2]);
 if(r.url()!==archive||!row){console.log('FIXTURE RANGE MISS',r.url(),r.headers().range);return route.fulfill({status:404,headers:{'access-control-allow-origin':'*'},body:''});}
 const body=await readFile(new URL(row.name+'.bin',base));
 if(body.length!==row.bytes||createHash('sha256').update(body).digest('hex')!==row.sha256)throw Error('Recorded Earth range changed');
 return route.fulfill({status:206,body,contentType:'application/octet-stream',headers:{'access-control-allow-origin':'*','access-control-expose-headers':'Content-Range','Content-Range':row.content}});
}
export async function routeEarthRanges(page){await page.route(archive,replayEarthRange);}
