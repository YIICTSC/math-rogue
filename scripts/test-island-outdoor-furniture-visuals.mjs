import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=resolve('previews');await mkdir(output,{recursive:true});
const assets=[
 ['island-outdoor-round-lantern.glb',51572,'99feff10180cfeeb6fbcb0fe179104c156ffc48ca16c534a924440ecdd45ff3f',{socket_lantern_light:[0,.408,0],socket_lantern_service:[0,.18,.057]}],
 ['island-outdoor-cedar-bench.glb',69852,'4f888e7a3f95e22f2b7a7ebe7305bfc19e4fdf2c51f71ef556f6b918241bc51a',{socket_bench_approach:[0,0,.312],socket_bench_seat:[0,.296,.034]}],
];
for(const [asset,size,sha,sockets] of assets){
 const b=await readFile('public/models/gakuro-island/outdoor/'+asset);
 assert.equal(b.length,size);assert.equal(createHash('sha256').update(b).digest('hex'),sha);
 const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.equal(gltf.textures,undefined);
 for(const [name,coords] of Object.entries(sockets)){
  const n=gltf.nodes.find(n=>n.name===name);assert.ok(n,name);
  for(let i=0;i<3;i++)assert.ok(Math.abs((n.translation?.[i]??0)-coords[i])<1e-5,name);
 }
 console.log('PASS original',asset,size,sha);
}
const html=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>
body{font:16px system-ui;color:#264338;background:#f5eedf;margin:12px}h1{margin:0;font-size:24px}
p{margin:4px 0 10px}#view{width:100%;height:min(64dvh,440px);overflow:hidden;border-radius:10px}button{margin:6px 4px 0 0;padding:6px}</style>
<h1>屋外ベンチ・ランタン</h1><p>既存3D素材の独立表示検証。ゲーム内の配置操作ではありません。</p><main id=view></main><div id=controls></div><script type=module src="/scripts/fixtures/island-outdoor-furniture-visuals.ts"></script>`;
const server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'outdoor-furniture-vite-')),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'test',configureServer(s){s.middlewares.use('/preview',async(_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',html));});}}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/preview';
 for(const [mode,w,h] of [['normal',844,510],['low',390,844],['404',844,510],['abort',844,510],['2d',390,844]]){
  const page=await browser.newPage({viewport:{width:w,height:h}}),requests=[],errors=[],pending=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().endsWith('.glb'))requests.push(r.url());});
  if(mode==='404')await page.route('**/*.glb',r=>r.fulfill({status:404,body:'missing'}));
  if(mode==='abort'){
   await page.route('**/*.glb',r=>{pending.push(r);});
   await page.addInitScript(()=>{
    const base=window.fetch;window.furnitureAborts=0;
    window.fetch=function(resource,options){
     if(String(resource).endsWith('.glb'))options?.signal?.addEventListener('abort',()=>window.furnitureAborts++,{once:true});
     return base.call(this,resource,options);
    };
   });
  }
  try{
   await page.goto(url+(mode==='low'?'?low':mode==='2d'?'?2d':''));
   const act=name=>page.getByRole('button',{name,exact:true}).click();
   const attr=(key,value)=>page.locator('#view[data-'+key+'="'+value+'"]').waitFor();
   const two=mode==='2d',real=mode==='normal';
   assert.equal(requests.length,0);
   await act('12設備');
   await attr(two?'items':'draws',two?12:real?9:4);
   if(real)await attr('triangles',(1768+1348)*6);
   await page.screenshot({path:join(output,'outdoor-furniture-'+mode+'.png')});
   if(mode==='abort'){
    assert.equal(pending.length,2);await act('閉じる');await attr('clear','true');
    assert.equal(await page.evaluate(()=>window.furnitureAborts),2);
    await Promise.allSettled(pending.map(r=>r.abort()));
   }else{
    if(real){
     await act('全消灯');await attr('draws',8);await attr('lamp-off',6);
     await page.screenshot({path:join(output,'outdoor-furniture-normal-unlit.png')});
    }
    await act('ベンチのみ');await attr(two?'items':'draws',two?6:real?4:1);
    await act('表示を外す');await attr(two?'items':'draws',0);
    if(real){await act('12設備');await attr('draws',9);}
    await act('閉じる');if(!two)await attr('clear','true');
   }
   assert.equal(await page.locator('canvas').count(),0);
   assert.equal(requests.length,two||mode==='low'?0:2);
   assert.equal(new Set(requests).size,requests.length);
   assert.deepEqual(errors,[]);
   console.log('PASS',mode,'requests',requests.length,'removal/disposal');
  }finally{await page.close();}
 }
}finally{await browser?.close();await server.close();}
