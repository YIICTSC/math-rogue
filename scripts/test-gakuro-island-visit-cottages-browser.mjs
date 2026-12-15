import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp,readFile,rm } from 'node:fs/promises';
import { createServer } from 'node:https';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const tmp=await mkdtemp(join(tmpdir(),'island-public-browser-'));
const close=[];
const label='友だちと島を見学';
async function start(server){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 close.unshift(()=>new Promise(resolve=>server.close(resolve)));
 return 'https://127.0.0.1:'+server.address().port;
}
try{
 const key=join(tmp,'temporary.key'),cert=join(tmp,'temporary.crt');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});
 const tls={key:await readFile(key),cert:await readFile(cert)};
 const compilation=await build({entryPoints:['server/islandVisitPublic.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
 const mod={exports:{}};
 new Function('require','module','exports',compilation.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
 let clientJs='',clientCss='';
 const web=()=>createServer(tls,(req,res)=>{
  if(req.url==='/client.js'){res.setHeader('Content-Type','text/javascript');res.end(clientJs);return;}
  if(req.url==='/client.css'){res.setHeader('Content-Type','text/css');res.end(clientCss);return;}
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/client.css"><div id="root"></div><script type="module" src="/client.js"></script>');
 });
 const site=await start(web()),deniedSite=await start(web());
 const visit=mod.exports.createIslandVisitPublic('1',site,'1');
 const server=createServer(tls,(req,res)=>{if(!visit.status(req,res)){res.writeHead(404);res.end();}});
 server.on('upgrade',(req,socket,head)=>{if(!visit.upgrade(req,socket,head))socket.destroy();});
 const service=await start(server);
 close.unshift(()=>visit.close());
 const bundle=await build({
  stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';
   import Entry from './src/mini-games/gakuro-island/IslandVisitDevEntry';
   const tiles=Array.from({length:100},(_,i)=>({x:i%10,z:Math.floor(i/10),terrain:i%10===0?'sand':'grass'}));
   createRoot(document.getElementById('root')).render(<Entry publicVisit lang={0} project={()=>({width:10,height:10,center:{x:5,z:5},tiles})}/>);`,
   resolveDir:process.cwd(),sourcefile:'client.tsx',loader:'tsx'},
  outdir:tmp,jsx:'automatic',bundle:true,write:false,platform:'browser',format:'esm',
  define:{'import.meta.env.DEV':'false','import.meta.env.VITE_ISLAND_VISIT_PUBLIC':'"1"','import.meta.env.VITE_ISLAND_VISIT_COTTAGES_TRIAL':'"1"',
   'import.meta.env.VITE_ISLAND_VISIT_PUBLIC_URL':JSON.stringify(service),'process.env.NODE_ENV':'"production"'},
 });
 clientJs=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text;
 clientCss=bundle.outputFiles.find(f=>f.path.endsWith('.css')).text;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']});
 close.unshift(()=>browser.close());
 // These throwaway browser contexts are restricted to the two local test origins.
 const host=await browser.newPage({ignoreHTTPSErrors:true,locale:'ja-JP',viewport:{width:844,height:390}});
 const guest=await browser.newPage({ignoreHTTPSErrors:true,locale:'ja-JP',viewport:{width:390,height:844}});
 const other=await browser.newPage({ignoreHTTPSErrors:true,locale:'ja-JP'});
 const errors=[],wire=[];
 for(const page of [host,guest,other]){
  await page.route(/^https?:\/\//,route=>[site,service,deniedSite].includes(new URL(route.request().url()).origin)?route.continue():route.abort());
  page.on('pageerror',error=>errors.push(error.message));
  page.on('websocket',socket=>{wire.push([page,socket.url()]);});
 }
 const btn=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
 const map=guest.locator('[data-island-visit-map]');
 await Promise.all([host.goto(site),guest.goto(site),other.goto(deniedSite)]);
 await Promise.all([btn(host,label).waitFor(),btn(guest,label).waitFor()]);
 assert.equal(wire.length,0,'opening the site does not connect a socket');
 assert.equal(await btn(other,label).count(),0);
 await Promise.all([btn(host,label).click(),btn(guest,label).click()]);
 assert.equal(await btn(host,'招待を開く').isEnabled(),false);
 await host.getByLabel('見学できる範囲').selectOption('near');
 await host.locator('[data-island-visit-host-preview]').waitFor();
 await host.getByRole('checkbox').check();
 await btn(host,'招待を開く').click();
 const code=await host.locator('.island-visit-code').textContent();
 await guest.getByLabel('招待番号').fill(code);
 await btn(guest,'見学を申し込む').click();
 await guest.getByText('島の人が承認するまで地形は表示されません。').waitFor();
 assert.equal(await map.count(),0);
 await btn(host,/見学者 .*を承認/).click();
 await map.waitFor();
 assert.match(await map.locator('figcaption').textContent(),/7 × 7/);
 assert.equal(await btn(host,/共同観察|宝探し|贈り物|協力工作/).count(),0);
 await host.getByLabel('区画を選ぶ').selectOption('0');
 await btn(host,'参加者に区画を開く').click();
 await guest.getByLabel('屋根の色').selectOption('navy');
 await btn(guest,'家を建てる').click();
 await guest.getByText('自分の家').waitFor();
 await host.getByText('入居中').waitFor();
 const walk=guest.getByRole('group',{name:'共同区画の移動'});
 await walk.focus();
 await btn(host,'右').click();
 await guest.locator('[data-cottage-walker="0"]').waitFor();
 await walk.press('ArrowUp');
 await guest.locator('[data-cottage-position]').waitFor();
 await host.locator('[data-cottage-walker="1"]').waitFor();
 const first=await guest.locator('[data-cottage-position]').textContent();
 await guest.waitForTimeout(130);
 await walk.press('ArrowLeft');
 await guest.waitForFunction(p=>document.querySelector('[data-cottage-position]')?.textContent!==p,first);
 await host.getByText('この通信中の体験です。島のセーブは変わりません。').waitFor();
 await guest.getByText('この通信中の体験です。島のセーブは変わりません。').waitFor();
 if(process.env.ISLAND_COTTAGES_SCREENSHOT)await guest.screenshot({path:process.env.ISLAND_COTTAGES_SCREENSHOT});
 await btn(host,/見学者 .*の許可を取り消す/).click();
 await guest.getByText('自分の家').waitFor({state:'detached'});
 await map.waitFor({state:'detached'});
 assert(wire.length===2&&wire.every(([page,url])=>page!==other&&url.startsWith('wss:')));
 assert.deepEqual(errors,[]);
 console.log('PASS production bundle and browser CORS/WSS: only configured origin, consent, approval, shared cottage build and display, two-player walking, revocation');
}finally{
 for(const fn of close)await fn();
 await rm(tmp,{force:true,recursive:true});
}

