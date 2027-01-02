import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {PAIR_ASSISTS} from '../src/mini-games/school-clash/pairAssist.ts';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-composed-proof';
await mkdir(proof,{recursive:true});
assert.ok(!base.startsWith('https://'),'source-level canvas composition proof runs on the local candidate');
const alternate=process.env.CLASH_COMPOSE_CROSS_ORIGIN==='1'?'https://clash-fixture-assets.invalid/':undefined;
const bundle=await build({entryPoints:['src/mini-games/school-clash/PairComposedArt.ts'],bundle:true,write:false,format:'esm',minify:true,define:{'import.meta.env':JSON.stringify({BASE_URL:'/',DEV:false,PROD:true,MODE:'production',VITE_APP_PLATFORM:'web',...(alternate?{VITE_LARGE_ASSET_BASE_URL:alternate}:{})}),'__APP_ASSET_VERSION__':JSON.stringify('school-clash-composed-proof')}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,ignoreDefaultArgs:['--disable-dev-shm-usage'],args:['--no-sandbox','--disk-cache-size=10485760']});
try{
 const page=await browser.newPage({viewport:{width:1200,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 if(alternate){await page.route(alternate+'**',async route=>{const path=new URL(route.request().url()).pathname.replace(/^\/+/, '');if(!/^sprites\/(?:school-clash|after-school-poker)\/[a-zA-Z0-9_./-]+\.webp$/.test(path)||path.includes('..'))throw Error('Unexpected fixture asset '+path);return route.fulfill({status:200,body:await readFile('public/'+path),contentType:'image/webp',headers:{'access-control-allow-origin':'*','cache-control':'no-store'}});});}
 // Start at the actual application origin; load the identical runtime artwork
 // module for all 51 pairs. This source-level proof complements real gameplay.
 await page.route(base+'clash-composed-art-check',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>'}));
 await page.goto(base+'clash-composed-art-check',{waitUntil:'domcontentloaded',timeout:30000});
 const source=base+'clash-composed-art-module.mjs';await page.route(source,r=>r.fulfill({status:200,contentType:'text/javascript',body:bundle.outputFiles[0].text}));const profiles=PAIR_ASSISTS.filter(p=>p.composed),receipts=[];
 const chosen=process.env.CLASH_COMPOSE_IDS?.split(',');const selected=chosen?profiles.filter(p=>chosen.includes(p.id)):profiles;
 for(const p of selected){
  const rec=await page.evaluate(async ({p,source,capture})=>{
   const {getComposedPairArt}=await import(source),{sheet,cutin}=await getComposedPairArt(p);
   const parse=im=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);return {c,ctx};};
   const {c,ctx}=parse(sheet),cells=[];for(let i=0;i<8;i++){const data=ctx.getImageData((i%4)*512,Math.floor(i/4)*384,512,384).data;let clear=0,left=0,right=0;
    for(let y=0;y<384;y+=3)for(let x=0;x<512;x+=3){const alpha=data[(y*512+x)*4+3];if(alpha===0)clear++;if(alpha>24){if(x<256)left++;else right++;}}
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(x=>x.toString(16).padStart(2,'0')).join('');
    cells.push({left,right,clear,hash});
   }
   const digest=async im=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(im.src)))).map(x=>x.toString(16).padStart(2,'0')).join('');
   return {id:p.id,dimensions:[sheet.naturalWidth,sheet.naturalHeight,cutin.naturalWidth,cutin.naturalHeight],cells,sheet:await digest(sheet),cutin:await digest(cutin),...(capture?{sheetPng:sheet.src,cutinPng:cutin.src}:{})};
  },{p,source,capture:process.env.CLASH_COMPOSE_CAPTURE==='1'});
  assert.deepEqual(rec.dimensions,[2048,768,1152,648]);assert.equal(new Set(rec.cells.map(x=>x.hash)).size,8,p.id);
  assert.ok(rec.cells.every(x=>x.left>120&&x.right>120&&x.clear>100),p.id+' both figures + transparency');if(rec.sheetPng){await writeFile(proof+'/'+p.id+'-sheet.png',Buffer.from(rec.sheetPng.split(',')[1],'base64'));await writeFile(proof+'/'+p.id+'-cutin.png',Buffer.from(rec.cutinPng.split(',')[1],'base64'));delete rec.sheetPng;delete rec.cutinPng;}receipts.push(rec);
 }
 assert.equal(receipts.length,chosen?selected.length:51);assert.equal(new Set(receipts.map(x=>x.sheet)).size,receipts.length);assert.equal(new Set(receipts.map(x=>x.cutin)).size,receipts.length);assert.deepEqual(errors,[]);
 await writeFile(proof+'/composed-art-receipts.json',JSON.stringify(receipts,null,2));
 console.log(JSON.stringify({pairs:receipts.length,actualCels:receipts.length*8,uniqueCutins:receipts.length,crossOriginFixture:!!alternate}));
}finally{await browser.close();}
