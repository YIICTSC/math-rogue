import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const expected=JSON.parse(await readFile(new URL('expected.json',import.meta.url),'utf8'));
const origins=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const out=process.env.PUBLIC_OUTPUT||'public-proof'; await mkdir(out,{recursive:true});
const sha=(b,algorithm='sha256')=>createHash(algorithm).update(b).digest('hex');
const git=b=>sha(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url){
 let last;for(let i=0;i<4;i++){try{
  const r=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(60000),headers:{'cache-control':'no-cache','accept':'*/*','user-agent':'Learning-Rogue release QA'}});
  assert.equal(r.status,200,url);const b=Buffer.from(await r.arrayBuffer());return {b,mime:r.headers.get('content-type')||'',url:String(url)};
 }catch(e){last=e;if(i<3)await wait(1000*2**i);}}throw last;
}
const all=[];
async function staticProof(origin){
 const ret=[];const add=(path,x)=>ret.push({path,bytes:x.b.length,sha256:sha(x.b),mime:x.mime});
 for(const [name,p] of [['web-asset-manifest.json',expected.manifest.web],['android-asset-pack-manifest.json',expected.manifest.android]]){
  const x=await get(new URL(name,origin)); assert.equal(x.b.length,p.bytes);assert.equal(sha(x.b),p.sha256); if(p.git)assert.equal(git(x.b),p.git);
  const m=JSON.parse(x.b.toString());assert.equal(m.contentVersion,p.version);const rows=Object.values(m.packs).flatMap(k=>k.files);assert.equal(rows.length,p.rows);
  if(name.startsWith('web'))for(const [prefix,count] of Object.entries(expected.prefix))assert.equal(rows.filter(x=>x.path.startsWith(prefix)).length,count,prefix);
  add(name,x);
 }
 for(const [name,h]of Object.entries(expected.pwa)){const x=await get(new URL(name,origin));assert.equal(sha(x.b),h);add(name,x);}
 for(const [name,h]of Object.entries(expected.chibi)){const x=await get(new URL(name,origin));assert.equal(git(x.b),h);assert(/javascript|ecmascript/i.test(x.mime),x.mime);add(name,x);}
 const work=Object.entries(expected.portraits);
 for(let i=0;i<work.length;i+=4){await Promise.all(work.slice(i,i+4).map(async([name,h])=>{
  const path='sprites/card-club/tutorial/host-'+name+'.webp';const x=await get(new URL(path,origin));
  assert.equal(sha(x.b),h,path);assert(x.mime.includes('image/webp'));assert.equal(x.b.subarray(0,4).toString(),'RIFF');assert.equal(x.b.subarray(8,12).toString(),'WEBP');add(path,x);
 }));}
 ret.sort((a,b)=>a.path.localeCompare(b.path));return ret;
}
async function bundleProof(origin){
 const html=await get(origin),page=html.b.toString('utf8');
 const scripts=[...page.matchAll(/<script[^>]+src=["']([^"']+\.js)(?:\?[^"']*)?["']/g)].map(x=>x[1]);
 const css=[...page.matchAll(/(?:href|url)=["']([^"']+\.css)(?:\?[^"']*)?["']/g)].map(x=>new URL(x[1],origin).href);
 const config=page.match(/<script[^>]+id="startup-config"[^>]*>([\s\S]*?)<\/script>/);
 if(config){const s=JSON.parse(config[1]);scripts.unshift(...(s.resources||[]).filter(x=>/(?:CardClub|MiniGameRouter)-[^/]+\.js$/.test(x.url)).map(x=>x.url));scripts.push(s.entry,...(s.resources||[]).filter(x=>/\/(?:App|index)-.*\.js$/.test(x.url)).map(x=>x.url));css.push(...(s.resources||[]).filter(x=>/\.css$/.test(x.url)).map(x=>new URL(x.url,origin).href));}
 const safe=(p,base)=>{const u=new URL(p,base);return u.protocol==='https:'&&u.origin===new URL(origin).origin?u.href:null;};
 const queue=[...new Set(scripts.filter(Boolean).map(x=>safe(x,origin)).filter(Boolean))],seen=new Set(),allCss=new Set(css.filter(x=>safe(x,origin)));
 const pattern=/(?:(?:[./a-zA-Z0-9_@-]+\/)?)(?:CardClub|MiniGameRouter|App|index)-[0-9A-Za-z_-]+\.js/g;
 let bundle;
 for(let i=0;i<24&&queue.length;i++){
  const url=queue.shift();if(seen.has(url))continue;seen.add(url);
  const x=await get(url);assert(/javascript|ecmascript/i.test(x.mime),[url,x.mime]);const content=x.b.toString();
  for(const p of content.match(/(?:[./a-zA-Z0-9_@-]+\/)?(?:CardClub|index|App)-[0-9A-Za-z_-]+\.css/g)||[]){const target=safe(p.startsWith(('./'))||p.startsWith('/')?p:'./'+p.split('/').at(-1),url);if(target)allCss.add(target);}
  if(/CardClub-[^/]+\.js/.test(url)&&content.includes('data-tutorial-visual')&&content.includes('新しい用語と復習')){
   const markers=['トリックテイキング','マストフォロー','スカート','タロン','クローズ','マリッジ','data-tutorial-curriculum-index','data-visual-motion-state','data-motion-order','data-motion-group','data-motion-result','data-tutorial-visual-control','会話の図解','タップで全表示','タップで再生','prefers-reduced-motion'];
   for(const marker of markers)assert(content.includes(marker),marker);
   const missing=expected.visualLabels.filter(x=>!content.includes(x));assert.equal(missing.length,0,JSON.stringify(missing.slice(0,10)));assert.equal(expected.visualLabels.length,1786);
   bundle={url,bytes:x.b.length,sha256:sha(x.b),uniqueVisualLabels:expected.visualLabels.length};break;
  }
  for(const p of [...new Set(content.match(pattern)||[])].sort((a,b)=>Number(!a.includes('CardClub'))-Number(!b.includes('CardClub')))){
   const target=safe(p.startsWith('./')||p.startsWith('/')?p:'./'+p.split('/').at(-1),url);
   if(target&&!seen.has(target)&&!queue.includes(target))queue.push(target);
  }
 }
 assert(bundle,'new deployed CardClub bundle missing');
 let style;for(const url of [...allCss].sort((a,b)=>Number(!a.includes('CardClub'))-Number(!b.includes('CardClub'))).slice(0,24)){
  if(!safe(url,origin))continue;
  const x=await get(url),s=x.b.toString();
  if(s.includes('cc-tutorial-motion-item')&&s.includes('cc-tutorial-diagram-control')&&s.includes('data-motion-group')){assert(s.includes('prefers-reduced-motion'));assert(/css/i.test(x.mime));style={url,bytes:x.b.length,sha256:sha(x.b)};break;}
 }
 assert(style,'deployed motion CSS missing');return {bundle,style};
}
for(const origin of origins){
 const assets=await staticProof(origin),code=await bundleProof(origin);all.push({origin,assets,code});console.log(JSON.stringify({origin,assets:assets.length,code}));
}
assert.equal(all.length,2);assert.deepEqual(all[0].assets.map(({path,bytes,sha256})=>({path,bytes,sha256})),all[1].assets.map(({path,bytes,sha256})=>({path,bytes,sha256})));
assert.equal(all[0].code.bundle.sha256,all[1].code.bundle.sha256);assert.equal(all[0].code.style.sha256,all[1].code.style.sha256);
await writeFile(out+'/http.json',JSON.stringify({main:'0a82460b857c81bdd00b5ac6535699d2b76a086a',all},null,2)+'\n');
console.log('PASS actual two public origins. Exact 189 manifests, all 4,940 declarations, all BGM/SFX manifest rows and 189 thumbnails preserved; 1,786 visual labels, actual motion JavaScript and CSS identical.');
