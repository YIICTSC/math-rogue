import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=resolve(process.env.PICKUP_QA_OUTPUT??'previews');await mkdir(output,{recursive:true});
const goldens={
 'island-nature-snowflake-crystal.glb':'de04a29b7588e46495c10a2620f13df114a1545f4c278a0f0d8506ce12117e6b',
 'island-nature-star-fragment.glb':'ea87e717c648aeb9583b7f0a7f7da2f79b18c5567e3bce9f78a61c239ed51680',
};
for(const [name,expected] of Object.entries(goldens)){
 const bytes=await readFile('public/models/gakuro-island/winter-night/'+name);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected);
 console.log(name,bytes.length,expected);
}
const html=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<style>body{font:16px system-ui;background:#f5edde;color:#284033;margin:14px}h1{margin:0 0 5px;font-size:23px}p{margin:0 0 10px}#preview{width:100%;height:min(72dvh,605px);overflow:hidden;border-radius:10px}button{margin:5px 4px 0 0;padding:.35rem .5rem}</style>
<h1>雪結晶・星のかけら</h1><p>独立した表示試験。ゲーム内での採取ではありません。</p><main id=preview></main><div id=controls></div><output id=detail></output><script type=module src="/scripts/fixtures/island-seasonal-pickup-visuals.ts"></script>`;
const server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'pickup-vite-')),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'pickup-fixture',configureServer(s){s.middlewares.use('/preview',async(_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',html));});}}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/preview';
 for(const [mode,query,width,height] of [['day','',844,456],['night','?night',390,844],['low','?low&night',390,844],['404','',844,456],['abort','',844,456],['2d','?2d&night',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),requests=[],errors=[];
  page.on('request',r=>{if(r.url().endsWith('.glb'))requests.push(r.url());});
  if(mode==='abort')await page.addInitScript(()=>{
   const fetchNative=window.fetch;
   window.pickupAborts=0;
   window.fetch=function(input,options){
    if(String(input).endsWith('.glb'))options?.signal?.addEventListener('abort',()=>window.pickupAborts++,{once:true});
    return fetchNative.call(this,input,options);
   };
  });
  page.on('pageerror',e=>errors.push(e.message));
  const held=[];
  if(mode==='404'||mode==='abort')await page.route('**/*.glb',route=>mode==='404'?route.fulfill({status:404,body:'not found'}):held.push(route));
  try{
   await page.goto(url+query);
   const button=name=>page.getByRole('button',{name,exact:true});
   const calls=n=>page.locator('#preview[data-calls="'+n+'"]').waitFor();
   const actual=mode==='day'||mode==='night';
   assert.equal(requests.length,0);
   await button('6点').click();
   if(mode==='2d'){
    await page.getByText('2D 6',{exact:true}).waitFor();
   }else{
    await calls(actual?6:2);
    const data=await page.locator('#preview').evaluate(e=>e.dataset);
    assert.equal(Number(data.models),actual?6:0);
    assert.equal(Number(data.triangles),actual?3744:mode==='low'||mode==='404'||mode==='abort'?90:0);
   }
   await page.screenshot({path:join(output,'gakuro-seasonal-pickup-'+mode+'.png')});
   if(mode==='abort'){
    await page.waitForFunction(()=>performance.getEntriesByType('navigation').length>0);
    assert.equal(held.length,2);
    await button('閉じる').click();
    await page.locator('#preview[data-after-close="true"]').waitFor();
    await Promise.allSettled(held.map(r=>r.abort()));
    assert.equal(await page.locator('canvas').count(),0);
    assert.equal(await page.evaluate(()=>window.pickupAborts),2);
   }else{
    await button('星を除去').click();
    if(mode==='2d')await page.getByText('2D 3',{exact:true}).waitFor();else await calls(actual?3:1);
    await button('全除去').click();
    if(mode==='2d')await page.getByText('2D 0',{exact:true}).waitFor();else await calls(0);
    if(actual){
     await button('2点').click();await calls(6);
     const n=Number(await page.locator('#preview').getAttribute('data-triangles'));assert.equal(n,1248);
    }
    await button('閉じる').click();await page.locator('canvas').waitFor({state:'detached'});
   }
   const expected=mode==='low'||mode==='2d'?0:2;
   assert.equal(requests.length,expected);
   assert.equal(new Set(requests).size,expected);
   assert.deepEqual(errors,[]);console.log('PASS',mode,'requests:',expected);
  }finally{await page.close();}
 }
}finally{await browser?.close();await server.close();}
