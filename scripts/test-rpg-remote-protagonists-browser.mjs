import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output = process.env.QA_OUTPUT;
if (output) await mkdir(output,{recursive:true});
let vite,browser;
try {
  vite=await createServer({configFile:false,appType:'custom',logLevel:'error',
    cacheDir:'tmp/vite-rpg-remote-protagonists',
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','lucide-react','three']},
    server:{host:'127.0.0.1',port:5366,hmr:false,watch:null},
    plugins:[{name:'rpg-remote-protagonists-qa',configureServer(server){
      server.middlewares.use('/__rpg_remote',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await server.transformIndexHtml(req.originalUrl,
          '<!doctype html><meta charset="utf-8"><style>body,#root{margin:0;width:100vw;height:100vh}</style><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-remote-protagonists.tsx"></script>'));
      });
    }}]});
  await vite.listen();
  const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__rpg_remote';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const errors=[];
  for (const [mode,role] of [['create','host'],['create','guest'],['earth','host'],['earth','guest'],['normal','host']]) {
    const page=await browser.newPage({viewport:{width:1000,height:650}});
    page.setDefaultTimeout(25000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(mode,role,e.message);});
    await page.goto(url+'?mode='+mode+'&role='+role);
    const local=role==='host'?'high-school-warrior':'magic-akari', remote=role==='host'?'magic-akari':'high-school-warrior';
    const ready=page.locator(`canvas[data-testid="rpg-world-3d"][data-protagonist="${local}"][data-protagonist-ready="true"][data-remote-protagonists="${remote}"][data-remote-player-sprites="0"]`);
    await ready.waitFor();
    if (output) await page.screenshot({path:`${output}/${mode}-${role}.png`});
    if (mode==='create' && role==='host') {
      const noPeer=page.locator('canvas[data-testid="rpg-world-3d"][data-remote-protagonists=""][data-remote-player-sprites="0"]');
      const fallback=page.locator('canvas[data-testid="rpg-world-3d"][data-remote-protagonists=""][data-remote-player-sprites="1"]');
      await page.evaluate(()=>window.qaRemote('away'));
      await ready.waitFor();
      for(const state of ['indoors','spectator']){
        await page.evaluate(state=>window.qaRemote(state),state);
        await noPeer.waitFor();
      }
      await page.evaluate(()=>window.qaRemote('return'));
      await ready.waitFor();
      await page.evaluate(()=>window.qaRemote('custom'));
      await fallback.waitFor();
      await page.evaluate(()=>window.qaRemote('left'));
      await noPeer.waitFor();
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: real 3D scene shows distinct GLB protagonists in both Create/Earth viewpoints and standard RPG; spectator, indoor, departed and no-model fallback checks passed.');
} finally {await browser?.close();await vite?.close();}
