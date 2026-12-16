import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-visitor-proof-'));await mkdir(output,{recursive:true});
let vite,browser;
const base='/island-visitor-test';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-visitor-preview',configureServer(s){s.middlewares.use(base,async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(base,'<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;font:15px system-ui;background:#f7f4e7;color:#29352d}nav{display:flex;gap:6px;padding:7px}button{font:inherit;padding:5px}h1{font-size:18px;margin:12px 8px 6px}canvas{max-width:100%;height:auto;display:block}p{margin:10px 8px}</style><h1>来訪者の見た目試作</h1><nav><button id="turn">方向を変える</button><button id="hide">非表示</button><button id="show">1人表示</button><button id="close">終了</button></nav><div id="view"></div><p>左から ハル（太陽）・コモレ（葉）・ミナモ（波）</p><script type="module" src="/scripts/fixtures/island-visitor-preview.ts"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const origin='http://127.0.0.1:'+vite.httpServer.address().port;let normalTriangles;
 for(const mode of ['normal','low','2d']){
  const page=await browser.newPage({viewport:{width:mode==='normal'?760:390,height:mode==='normal'?560:350}});
  const errors=[],downloads=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith(origin)||/\.(?:glb|png|webp|gltf)(?:\?|$)/i.test(r.url())||['image','fetch','xhr'].includes(r.resourceType()))downloads.push(r.url());});
  await page.goto(origin+base+'?mode='+mode);
  const layer=page.locator('#view');
  const value=key=>layer.getAttribute('data-'+key);
  const canvas=layer.locator('canvas');
  await page.locator('#view[data-actors="3"]').waitFor();
  const three=mode!=='2d',prerender=three?Number(await value('calls')):0;
  if(mode==='normal')normalTriangles=Number(await value('triangles'));
  if(mode==='low')assert(Number(await value('triangles'))<normalTriangles);
  const before=await canvas.screenshot({path:join(output,mode+'-visitors.png')});
  await page.locator('#turn').click();
  if(three){
   assert.equal(Number(await value('heading')),Math.PI/2);
   assert.equal(Number(await value('haru-x')),1.65);
   assert(Number(await value('stride'))>0);
  }
  const after=await canvas.screenshot({path:join(output,mode+'-turned.png')});
  assert.notDeepEqual(after,before);
  await page.locator('#hide').click();
  assert.equal(await value('actors'),'0');
  if(three)assert(Number(await value('calls'))<prerender);
  const hidden=await canvas.screenshot();assert.notDeepEqual(hidden,before);
  await page.locator('#show').click();
  assert.equal(await value('actors'),'1');
  await page.locator('#close').click();
  assert.equal(await canvas.count(),0);
  if(three){assert.equal(await value('actors'),'0');assert.equal(await value('resources'),await value('disposed'));}
  assert.deepEqual(downloads,[]);assert.deepEqual(errors,[]);
  console.log('PASS '+mode+': three identifiers, turn/animation, hide, restore, cleanup, zero extra asset fetches.');
  await page.close();
 }
 console.log('Proof directory: '+output);
}finally{await browser?.close();await vite?.close();}
