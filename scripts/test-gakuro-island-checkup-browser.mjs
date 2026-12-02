import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:420,height:860},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 await button('設定').tap();await page.getByRole('checkbox',{name:'軽い画質にする'}).uncheck();await button('閉じる').tap();
 await button('はじめから').click();await page.getByRole('group',{name:'島候補'}).getByRole('button').nth(1).click();
 await page.getByLabel('島の名前').fill('こみち島');await button('島へ出発').click();
 const field=page.locator('[data-island-phase=field]');await field.waitFor();
 const notes=async()=>{
   await button('アイランドノート').click();
   await button('島の記録').click();
   return page.getByRole('region',{name:'島の暮らしメモ'});
 };
 const region=await notes();
 await region.waitFor();
 assert.equal(await region.locator('[data-island-checkup=paths]').textContent(),'0');
 assert.equal(await region.locator('[data-island-checkup=farming]').textContent(),'0 / 6');
 await button('閉じる').click();
 const point=await page.evaluate(async()=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),p=await import('/src/mini-games/gakuro-island/islandPaths.ts');
   const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));const {x,z}=s.position;
   return [[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:x+dx,z:z+dz})).find(q=>p.previewIslandPath(s,q,'dirt').code==='placeable');
 });
 assert(point,'spawn start has a paintable target within reach');
 await button('島の地図').click();await page.locator('[data-open-island-paths]').click();
 const editor=page.getByRole('dialog',{name:'道づくり'});
 await editor.locator('[data-path-tool=dirt]').click();
 await editor.locator(`[data-path-target="${point.x},${point.z}"]`).click();
 await editor.locator('[data-path-confirm]').click();
 await page.locator('[data-island-laid-paths="1"]').waitFor();
 await button('閉じる').click();
 await notes();
 assert.equal(await region.locator('[data-island-checkup=paths]').textContent(),'1');
 await page.screenshot({path:join(output,'island-checkup-phone.png')});
 await page.setViewportSize({width:844,height:390});
 const sheet=page.getByRole('dialog',{name:'島の記録'});
 const bounds=await sheet.boundingBox();assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=844&&bounds.y>=0&&bounds.y+bounds.height<=390);
 assert(await sheet.evaluate(el=>el.scrollHeight>el.clientHeight));
 const home=region.locator('[data-island-checkup=home]');await home.scrollIntoViewIfNeeded();
 assert.equal(await home.textContent(),'0');
 await page.screenshot({path:join(output,'island-checkup-landscape.png')});
 assert.deepEqual(errors,[]);console.log('PASS notebook shows real path changes and works in portrait and landscape: '+output);
}finally{await browser?.close();await vite?.close();}
