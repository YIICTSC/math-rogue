import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.RPG_ENTRY_QA||await mkdtemp(join(tmpdir(),'rpg-illustrated-entry-'));
await mkdir(output,{recursive:true});
const vite=await createServer({appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-illustrated-entry-fixture',configureServer(s){
  s.middlewares.use('/__rpg_entry_fixture',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/__rpg_entry_fixture','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-local-saves.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const q of [{label:'pc',w:1440,h:880},{label:'portrait',w:390,h:844},{label:'landscape',w:844,h:390}]){
  const touch=q.label!=='pc',context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:touch,locale:'ja-JP'});
  try{
   await context.route(/^https:\/\//,r=>r.fulfill({status:404,body:''}));
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const hit=l=>touch?l.tap():l.click(),title=page.locator('[data-game-title=rpg]');
   await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/__rpg_entry_fixture',{waitUntil:'domcontentloaded'});
   const group=title.locator('[data-launch-illustrated-actions=rpg-worlds]');
   const cards=group.locator('button');
   await group.waitFor();assert.equal(await cards.count(),2);
   assert(await group.evaluate(e=>e.previousElementSibling?.textContent?.startsWith('RPG設定')),'worlds immediately follow RPG settings');
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-launch-card] img')).length===2&&Array.from(document.querySelectorAll('[data-launch-card] img')).every(i=>i.complete&&i.naturalWidth>=700));
   const boxes=await Promise.all([cards.first().boundingBox(),cards.last().boundingBox()]);
   assert(boxes.every(b=>b&&b.width>=100&&b.height>=44&&b.x>=0&&b.x+b.width<=q.w+.5));
   assert.equal(Math.round(boxes[0].y),Math.round(boxes[1].y),'same row');
   assert(boxes[1].x>=boxes[0].x+boxes[0].width);
   assert(boxes.every(b=>b.y>=0&&b.y+b.height<=q.h+.5),'both entries fit before scrolling');
   if(!touch){
    await title.getByRole('button',{name:'RPG設定',exact:true}).focus();await page.keyboard.press('Tab');
    assert(await cards.first().evaluate(e=>document.activeElement===e));
   }
   await page.screenshot({path:join(output,'rpg-world-entries-'+q.label+'.png')});
   await hit(title.getByRole('button',{name:'クリエイトモード',exact:true}));
   await title.getByRole('button',{name:'オンラインの部屋を作る',exact:true}).waitFor();
   await hit(title.getByRole('button',{name:'RPGタイトルへ',exact:true}));
   await hit(title.getByRole('button',{name:'地球ワールド 2.0 β',exact:true}));
   await page.getByRole('heading',{name:'地球ワールド 2.0 β',exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',q.label,'image bytes display, settings order, same-row usable sizes, both original entry routes');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite.close();}
