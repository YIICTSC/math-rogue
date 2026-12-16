import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output = process.env.QA_OUTPUT;
if (output) await mkdir(output,{recursive:true});
let vite,browser;
try {
  vite=await createServer({
    configFile:false,appType:'custom',cacheDir:'tmp/vite-course-warmup',logLevel:'error',
    optimizeDeps:{noDiscovery:true,include:['three']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
    plugins:[{name:'course-warmup-qa',configureServer(server){
      server.middlewares.use('/__course_warmup',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await server.transformIndexHtml(req.originalUrl,
          '<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><script type="module" src="/scripts/fixtures/protagonist-course-warmup.ts"></script>'));
      });
    }}],
  });
  await vite.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/__course_warmup');
  await page.waitForFunction(()=>document.body.dataset.result,undefined,{timeout:15000});
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator('body').getAttribute('data-result'),'pass');
  if(output) for(const [label,seconds] of [['stretch',.54],['wave',2.05]]){
    await page.evaluate(seconds=>window.qaWarmup(seconds),seconds);
    await page.screenshot({path:`${output}/protagonists-opening-${label}.png`});
  }
  console.log('PASS: two real protagonist GLBs; timed pose, replacement while active, deterministic replay, mixer suppression, reset and Idle/Walk recovery; actual WebGL renders.');
} finally {await browser?.close();await vite?.close();}
