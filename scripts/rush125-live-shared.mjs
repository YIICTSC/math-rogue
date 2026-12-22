import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const receipt=JSON.parse(await readFile(process.env.QA_OFFICIAL_MANIFEST,'utf8'));
assert.equal(receipt.release,"b2bad1a203a10c9310a58008eca76ca0cefc50b1");
assert.equal(receipt.release,process.env.QA_PUBLIC_PRODUCT_SHA);
const urls=(process.env.QA_PUBLIC_URLS??'').split(',');
assert.deepEqual(urls,['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']);
assert(['0','1'].includes(process.env.QA_SITE_IDX));
export const root=new URL(urls[Number(process.env.QA_SITE_IDX)]);
export const label=Number(process.env.QA_SITE_IDX)?'branded':'pages';
const response=async url=>{const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});assert(r.ok,r.status+' '+url);return r;};
const once=async()=>{
 const html=await (await response(root)).text(),cfg=html.match(/<script\b[^>]*\bid=["']startup-config["'][^>]*>([\s\S]*?)<\/script>/i);
 assert(cfg,'actual page startup manifest');
 const entry=new URL(JSON.parse(cfg[1]).entry,root);assert.equal(entry.origin,root.origin);
 assert.equal(entry.pathname.split('/').at(-1),receipt.entry,'exact deployed bootstrap');
 const map=new Map();
 await Promise.all(receipt.requests.map(async f=>{const asset=f.file.startsWith('assets/')?new URL(f.file.split('/').at(-1),entry):new URL(f.file,root);const b=Buffer.from(await (await response(asset)).arrayBuffer());assert.equal(b.length,f.bytes,asset.href);assert.equal(sha(b),f.sha256,asset.href);map.set(asset.href,f.sha256);}));
 return map;
};
export async function approvedSite(){
 let err;
 for(let n=0;n<12;n++){try{const proof=await once();console.log('Verified exact official endpoint',root.href,receipt.entry,[...receipt.lazy]);return proof;}catch(e){err=e;if(n<11)await wait(6000);}}
 throw err;
}
export async function thumbnail(img,key){
 const t=receipt.thumbs[key];assert(t,'canonical receipt thumbnail '+key);
 await img.waitFor({state:'visible',timeout:15000});
 let picture, failure;
 for(let i=0;i<12;i++) {
  try{
   picture=await img.evaluate(async el=>{await el.decode();return {url:el.currentSrc,w:el.naturalWidth,h:el.naturalHeight};},undefined,{timeout:4000});
   if(picture.w>0)break;
  }catch(err){failure=err;await wait(220);}
 }
 if(!picture?.w)throw Error('actual browser cannot decode '+key+' ('+root.href+')',{cause:failure});
 assert.equal(picture.w,2*picture.h);assert([224,256].includes(picture.w));
 const path=new URL('sprites/after-school-rush/gameplay-thumbs/'+t.file,root);
 assert.equal(picture.url,path.href,'not a generic poster, live LCD shot for '+key);
 const b=Buffer.from(await (await response(path)).arrayBuffer());assert.equal(sha(b),t.digest);assert.equal(b.length,t.bytes);
 return {key,url:picture.url,dimensions:[picture.w,picture.h],sha256:t.digest};
}
export function collect(page,approved){
 const result=new Map();
 page.on('response',resp=>{const u=new URL(resp.url());u.search='';u.hash='';if(approved.has(u.href)&&resp.ok())result.set(resp.url(),resp.body().then(sha,()=>null));});
 return result;
}
export async function confirmSeen(loaded,approved,re=/\/assets\/.*\.(js|css)$/){
 const ok={};
 for(const [u,want] of approved){if(!re.test(u))continue;
  const matches=[...loaded].filter(([observed])=>observed.split('?')[0]===u);
  assert(matches.length,'actual browser response not observed '+u);
  for(const [address,digest] of matches)assert.equal(ok[address]=await digest,want,'served bytes '+address);
 }
 return ok;
}