import assert from 'node:assert/strict';
import {mkdir,readFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'earth-building-paint-'));
await mkdir(output,{recursive:true});
const entry='/scripts/fixtures/earth-building-lod.tsx',route='/__earth_building_paint';
const Vite=await createServer({cacheDir:join(output,'vite'),appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'earth-building-paint-fixture',enforce:'pre',
 async load(id){
  if(!id.endsWith(entry))return;
  const original=await readFile(new URL('.'+entry.replace('/scripts/','/'),import.meta.url),'utf8');
  const hook=' const columns=';
  assert(original.includes(hook));
  return original.replace(hook,`
   const chunks=[...chunkSet.values()];
   const paints=chunks.flatMap(c=>c.paint?Array.from(c.paint).filter(Boolean):[]);
   (window as any).buildingPaintColors=new Set(paints).size;
   if(new URLSearchParams(location.search).has('baseline'))for(const chunk of chunks)delete chunk.paint;
 `+hook);
 },
 configureServer(server){
  server.middlewares.use('/__recorded_earth_pack',async(req,res)=>{
   const file=new URL(req.url,'http://localhost').pathname.slice(1);
   if(!['manifest.json','tomisato.geojson.gz'].includes(file)){res.statusCode=404;res.end();return;}
   const path=process.env.EARTH_PACK?join(process.env.EARTH_PACK,file):new URL('../scripts/fixtures/earth-vector-legacy/'+file,import.meta.url);
   res.setHeader('Content-Type',file.endsWith('.json')?'application/json':'application/octet-stream');
   res.end(await readFile(path));
  });
  server.middlewares.use(route,async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(await server.transformIndexHtml(route,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="'+entry+'"></script>'));
  });
 }
}]});
let browser;
try{
 await Vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+Vite.httpServer.address().port+route;
 for(const variant of [{name:'before',width:1360,height:800},{name:'after',width:1360,height:800},{name:'portrait',width:430,height:880}]){
  const p=await browser.newPage({viewport:{width:variant.width,height:variant.height},hasTouch:variant.name==='portrait',isMobile:variant.name==='portrait',locale:'ja-JP'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,r=>r.abort());
  await p.goto(url+(variant.name==='before'?'?baseline=1':''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.lodPackColumns>1000&&window.buildingPaintColors>=12,{},{timeout:55_000});
  await p.waitForFunction(()=>{const e=document.querySelector('[data-testid="rpg-world-3d"]');return e?.dataset.dimension==='earth'&&Number(e.dataset.earthMeshes)>75&&Number(e.dataset.earthFrames)>70;},{},{timeout:65_000});
  await p.screenshot({path:join(output,'earth-paint-'+variant.name+'.png')});
  const colors=await p.evaluate(()=>window.buildingPaintColors);
  assert.deepEqual(errors,[]);
  console.log('PASS',variant.name,colors,'mapped Tomisato palette colors, actual RPG 3D view');
  await p.close();
 }
 const before=await readFile(join(output,'earth-paint-before.png')),after=await readFile(join(output,'earth-paint-after.png'));
 assert(!before.equals(after));
}finally{await browser?.close();await Vite.close();}
