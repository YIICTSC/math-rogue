import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const fixture='/__earth_building_lod',out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
let browser,server;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader','--num-raster-threads=1']});
 let baselineFaces;
 for(const before of [true,false]){
  const unmodified=before?execFileSync('git',['show','c2e00de036f86e7947b1c9994e44a96e578c4dfd:src/rpg/earthWorld/atlasMesh.ts'],{encoding:'utf8'}):null;
  server=await createServer({cacheDir:'tmp/vite-building-lod',appType:'custom',logLevel:'error',
   optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
   server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'earth-lod-test',enforce:'pre',
    load(id){if(unmodified&&id.endsWith('/src/rpg/earthWorld/atlasMesh.ts'))return unmodified;},
    configureServer(s){
     s.middlewares.use('/__recorded_earth_pack',async(req,res)=>{
      const file=new URL(req.url,'http://127.0.0.1').pathname.slice(1);
      if(!['manifest.json','tomisato.geojson.gz'].includes(file)){res.statusCode=404;res.end();return;}
      const bytes=await readFile(new URL('../scripts/fixtures/earth-vector-legacy/'+file,import.meta.url));
      res.setHeader('Content-Type',file.endsWith('.json')?'application/json':'application/octet-stream');res.end(bytes);
     });
     s.middlewares.use(fixture,async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,
     '<!doctype html><meta charset="utf-8"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-building-lod.tsx"></script>'));});}
   }]});
  await server.listen();
  const context=await browser.newContext({viewport:{width:1360,height:800},locale:'ja-JP'});
  await context.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,route=>route.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+fixture,{waitUntil:'commit'});
  await page.waitForFunction(()=>window.lodPackColumns>1000,{},{timeout:45000});
  await page.getByTestId('rpg-world-3d').waitFor({timeout:45000});
  await page.waitForFunction(()=>{const d=document.querySelector('[data-testid="rpg-world-3d"]')?.dataset;return d?.dimension==='earth'&&Number(d.earthMeshes)>75&&Number(d.earthFrames)>70;},{},{timeout:45000});
  const stats=await page.getByTestId('rpg-world-3d').evaluate(e=>({meshes:+e.dataset.earthMeshes,faces:+e.dataset.earthFaces,...JSON.parse(e.dataset.renderStats)}));
  assert.deepEqual(errors,[]);
  if(before)baselineFaces=stats.faces;else assert.notEqual(stats.faces,baselineFaces,'Rendered face counts should change with the greedy far shell');
  if(out)await page.screenshot({path:`${out}/tomisato-earth-buildings-${before?'before':'after'}.png`});
  console.log('PASS actual RPG Earth renderer with built-in Tomisato vectors and synthetic elevation',before?'baseline':'candidate',JSON.stringify(stats));
  await context.close();await server.close();server=undefined;
 }
}finally{await browser?.close();await server?.close();}
