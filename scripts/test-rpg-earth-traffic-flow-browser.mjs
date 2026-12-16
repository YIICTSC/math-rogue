import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const fixture='/earth-traffic-flow',out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
let browser,server;
try{
 server=await createServer({configFile:false,appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'earth-traffic-flow',configureServer(v){v.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await v.transformIndexHtml(fixture,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-traffic-flow.tsx"></script>'));
  });}}]});
 await server.listen();
 const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const [mode,limit,viewport] of [['high',5,{width:1200,height:760}],['low',3,{width:844,height:390}]]){
  const c=await browser.newContext({viewport,hasTouch:mode==='low',locale:'ja-JP',serviceWorkers:'block'});
  try{
   await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(60000);
   await p.goto(origin+fixture+(mode==='low'?'?low':''),{waitUntil:'domcontentloaded',timeout:90000});
   const canvas=p.locator('canvas[data-dimension=earth]');
   await canvas.waitFor();
   await p.waitForFunction(()=>Number(document.querySelector('canvas[data-dimension=earth]')?.dataset.earthTraffic)>0);
   let peak=0;const types=new Set();
   async function sample(){
    const data=await canvas.evaluate(e=>({count:Number(e.dataset.earthTraffic),side:e.dataset.earthTrafficSide,types:e.dataset.earthTrafficTypes}));
    assert(Number.isFinite(data.count)&&data.count<=limit);assert.equal(data.side,'left');peak=Math.max(peak,data.count);
    for(const key of data.types.split(',').filter(Boolean))types.add(key);
   }
   const hit=l=>mode==='low'?l.tap():l.click();
   await hit(p.getByTestId('earth-place-buggy'));
   await hit(p.getByRole('button',{name:'バギーに乗る',exact:true}));
   await p.locator('[data-earth-driving=true]').waitFor();
   await p.keyboard.down('w');
   try{
    for(let i=0;i<6;i++){await p.waitForTimeout(525);await sample();}
   }finally{await p.keyboard.up('w');}
   for(let i=0;i<6;i++){await p.waitForTimeout(475);await sample();}
   assert(peak>=1&&types.size>=1,'cars remain present rather than disabled');
   await p.locator('[data-testid=earth-road-speed]').waitFor();
   if(out)await p.screenshot({path:join(out,'earth-traffic-'+mode+'.png'),timeout:25000});
   assert.deepEqual(errors,[]);
   console.log('PASS live 3D drive with sparse left-side traffic',mode,{peak,types:[...types]});
  }finally{await c.close();}
 }
}finally{await browser?.close();await server?.close();}
