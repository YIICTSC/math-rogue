import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-studio-compare-'));await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'studio-compare',configureServer(v){
  v.middlewares.use('/studio-compare',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(await v.transformIndexHtml(req.originalUrl,
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-studio-compare.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1080,height:780},hasTouch:true});
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/studio-compare');
 const garden=page.getByRole('combobox',{name:'庭',exact:true});await garden.selectOption('1');
 await page.locator('[data-studio-save-compare]').tap();
 await garden.selectOption('2');await page.locator('[data-studio-toggle-compare]').tap();
 const pair=page.locator('[data-studio-compare-pair]');
 await pair.getByText('池 → 小道',{exact:true}).waitFor();
 assert.equal(await pair.locator('svg.island-studio-flat').count(),2);
 await pair.screenshot({path:join(output,'studio-two-gardens.png')});
 await page.getByRole('button',{name:'室内',exact:true}).tap();assert.equal(await page.locator('[data-studio-toggle-compare]').count(),0);
 await page.locator('[data-studio-save-compare]').tap();
 const wall=page.getByRole('combobox',{name:'壁',exact:true});await wall.selectOption('1');
 await page.locator('[data-studio-toggle-compare]').tap();await pair.getByText('しっくい → 若草',{exact:true}).waitFor();
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-studio-item=bench]').tap();await page.locator('[data-studio-tile="9"]').tap();
 await pair.getByText('ベンチ：なし → 5 / 2',{exact:true}).waitFor();
 assert(await pair.evaluate(el=>el.scrollWidth<=el.clientWidth));
 await pair.screenshot({path:join(output,'studio-room-mobile.png')});
 await page.reload();await page.locator('[data-studio-toggle-compare]').tap();await pair.getByText('池 → 小道',{exact:true}).waitFor();
 await page.locator('[data-studio-save-compare]').tap();await page.getByRole('button',{name:'やめる',exact:true}).click();await pair.getByText('池 → 小道',{exact:true}).waitFor();
 await page.locator('[data-studio-save-compare]').tap();await page.locator('[data-studio-replace-compare]').tap();
 await pair.getByText('見た目の変更はありません。',{exact:true}).waitFor();
 console.log('PASS real before/after snapshots, isolated room/garden, labels and furniture, touch layout, reload, cancel and replace.');
}finally{await browser?.close();await server.close();}
