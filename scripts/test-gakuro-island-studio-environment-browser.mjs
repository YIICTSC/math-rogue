import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-studio-environment-'));await mkdir(output,{recursive:true});
const path='/studio-environment';
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'studio-environment',configureServer(v){
  v.middlewares.use(path,async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await v.transformIndexHtml(req.originalUrl,
   '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-studio-environment.tsx"></script>'));});
 }}]});
let browser;
try{
 await server.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1140,height:760},hasTouch:true}),url='http://127.0.0.1:'+server.httpServer.address().port+path;
 const renderer=page.locator('[data-studio-render="3d"]'),scene=page.locator('[data-studio-render]');
 const canvas=renderer.locator('canvas');
 await page.goto(url+'?snow');
 await page.locator('[data-studio-visit-climate]').getByText('冬 · 夜 · 雪',{exact:false}).waitFor();
 await renderer.waitFor();assert.equal(await renderer.getAttribute('data-studio-weather'),'snow');
 const snowWindow=await canvas.evaluate(el=>el.toDataURL());
 await page.locator('[data-vacation-villa]').screenshot({path:join(output,'villa-winter-window.png')});
 await page.getByRole('button',{name:'庭を見る',exact:true}).tap();
 assert.notEqual(await canvas.evaluate(el=>el.toDataURL()),snowWindow);
 await page.locator('[data-vacation-villa]').screenshot({path:join(output,'villa-winter-garden.png')});
 await page.goto(url+'?reload&low');
 await page.locator('[data-studio-window]').waitFor();assert.equal(await scene.getAttribute('data-studio-time'),'2');
 await page.goto(url+'?clinic');
 await page.locator('[data-studio-visit-climate]').getByText('夏 · 夕方 · 雨',{exact:false}).waitFor();
 await renderer.waitFor();assert.equal(await renderer.getAttribute('data-studio-weather'),'rain');
 assert.notEqual(await canvas.evaluate(el=>el.toDataURL()),snowWindow);
 await page.locator('[data-island-clinic]').screenshot({path:join(output,'clinic-summer-rain.png')});
 await page.getByRole('button',{name:'北',exact:true}).tap();await page.getByRole('button',{name:'北',exact:true}).tap();
 assert.equal(await page.locator('[data-clinic-start]').isEnabled(),true,'design never puts furniture over the reception activity');
 await page.goto(url+'?clinic&reload&low');
 await page.locator('[data-studio-window]').waitFor();
 assert.equal(await scene.getAttribute('data-studio-weather'),'rain');assert.equal(await scene.getAttribute('data-studio-season'),'1');
 console.log('PASS actual Villa and Clinic components: published indoor/garden 3D, real canvas differences, and low-power reload with unchanged clinic gameplay.');
}finally{await browser?.close();await server.close();}
