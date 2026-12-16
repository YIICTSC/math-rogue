import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';
const shots=process.env.QA_OUTPUT??'tmp/earth-restart-qa';
await mkdir(shots,{recursive:true});
const raw=Buffer.alloc(256*256*3);
for(let i=0;i<raw.length;i+=3){raw[i+1]=16;raw[i+2]=104;}
const png=await sharp(raw,{raw:{width:256,height:256,channels:3}}).png().toBuffer();
let server,browser;
try{
 server=await createServer({publicDir:false,appType:'custom',cacheDir:shots+'/vite',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','peerjs']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'earth-restart-fixture',configureServer(s){s.middlewares.use('/__earth_restart',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(req.originalUrl||req.url,'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-restart.tsx"></script>'));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1240,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*',route=>{
  const host=new URL(route.request().url()).hostname;
  return ['tile.openstreetmap.org','cyberjapandata.gsi.go.jp'].includes(host)
   ?route.fulfill({contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'}})
   :route.fulfill({status:404,body:''});
 });
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/__earth_restart';
 await page.goto(url);
 const launch=page.getByTestId('earth-restart-launch');
 const observed=slot=>page.evaluate(slot=>earthRestartQA.observed(slot),slot);
 const seed=await page.evaluate(()=>earthRestartQA.seed());
 await page.reload();
 await page.getByText('Restart target',{exact:true}).waitFor();
 const row=page.locator('.earth-atlas-saves li').filter({hasText:'Restart target'});
 const other=await observed(seed.sibling),legacyBefore=await observed(seed.regional[1]);
 assert.deepEqual(await page.evaluate(()=>earthRestartQA.cache()),[42,44]);
 const sameSize=async row=>{
  const [resume,again]=await Promise.all(['再開','はじめから'].map(name=>row.getByRole('button',{name,exact:true}).boundingBox()));
  assert(resume&&again&&Math.abs(resume.width-again.width)<1&&Math.abs(resume.height-again.height)<1&&resume.height>=44,JSON.stringify({resume,again}));
  assert(again.x>=resume.x+resume.width-1,'Restart and resume stay side by side');
   const all=await row.locator('.rpg-local-save-primary-actions>button').evaluateAll(buttons=>buttons.map(b=>{
     const {width,height}=b.getBoundingClientRect();return {width,height};
   }));
   assert.equal(all.length,4);
   assert(all.every(b=>Math.abs(b.width-resume.width)<1&&Math.abs(b.height-resume.height)<1),JSON.stringify(all));
 };
 await sameSize(row);
 await page.screenshot({path:shots+'/earth-restart-atlas-list.png'});
 await row.getByRole('button',{name:'再開',exact:true}).click();
 await page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-restart-launch"]')?.textContent);
 assert.equal(JSON.parse(await launch.textContent()).kind,'resume');
 await page.reload();
 await row.getByRole('button',{name:'はじめから',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'はじめから遊びますか？'});
 await dialog.getByText('Restart target',{exact:true}).waitFor();
 const dialogBox=await dialog.boundingBox();
 assert(dialogBox&&dialogBox.width<=480&&dialogBox.x>0,'The confirmation stays a centered panel');
 await page.screenshot({path:shots+'/earth-restart-atlas-confirm.png'});
 await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();
 await dialog.waitFor({state:'hidden'});assert(await observed(seed.target));assert.equal(await launch.textContent(),'');
 await row.getByRole('button',{name:'はじめから',exact:true}).click();
 await page.evaluate(slot=>earthRestartQA.bump(slot),seed.target);
 await dialog.getByRole('button',{name:'削除してはじめる',exact:true}).click();
 await dialog.getByRole('alert').waitFor();
 assert.equal((await observed(seed.target)).savedAt,105);assert.equal(await launch.textContent(),'');
 await page.reload();
 await row.getByRole('button',{name:'はじめから',exact:true}).click();
 await dialog.getByRole('button',{name:'削除してはじめる',exact:true}).click();
 await row.waitFor({state:'hidden'});
 const mapPanel=page.getByRole('region',{name:'開始地点と範囲'});
 await page.waitForFunction(()=>document.activeElement?.matches('.earth-atlas-map-panel'));
 assert(await mapPanel.isVisible());assert.equal(await launch.textContent(),'');
 assert.equal(await observed(seed.target),null);
 assert.equal(await page.evaluate(id=>earthRestartQA.source(id),seed.start.id),null);
 assert.deepEqual(await observed(seed.sibling),other);
 assert.deepEqual(await page.evaluate(()=>earthRestartQA.cache()),[42,44]);
 await page.getByRole('button',{name:'ピンの地点から始める',exact:true}).click();
 await page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-restart-launch"]')?.textContent);
 const fresh=JSON.parse(await launch.textContent());
 assert.equal(fresh.kind,'atlas');assert.notEqual(fresh.project.id,seed.start.id);
 assert.equal(fresh.project.lat,seed.start.lat);assert.equal(fresh.project.lon,seed.start.lon);
 await page.reload();
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'旧地域ワールドを開く',exact:true}).click();
 const legacy=page.locator('.earth-library > div').filter({hasText:'35.71200'});
 await legacy.waitFor();await sameSize(legacy);
 await legacy.getByRole('button',{name:'はじめから',exact:true}).click();
 await dialog.waitFor();await page.screenshot({path:shots+'/earth-restart-legacy-confirm.png'});
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await observed(seed.regional[0]));
 await legacy.getByRole('button',{name:'はじめから',exact:true}).click();
 await dialog.getByRole('button',{name:'削除してはじめる',exact:true}).click();
 await legacy.waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement?.matches('.earth-form input[type=number]'));
 assert.equal(Number(await page.getByLabel('緯度',{exact:true}).inputValue()),35.712);
 assert.equal(await observed(seed.regional[0]),null);
 assert.deepEqual(await observed(seed.regional[1]),legacyBefore);
 assert.deepEqual(await observed(seed.sibling),other);
 assert.equal(await launch.textContent(),'');
 await page.getByRole('button',{name:'標高を取得',exact:true}).click();
 await page.getByRole('button',{name:'この地域で遊ぶ・再開',exact:true}).click();
 await page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-restart-launch"]')?.textContent);
 const replay=JSON.parse(await launch.textContent());
 assert.equal(replay.kind,'legacy');assert.equal(replay.lat,35.712);
 assert.deepEqual(errors,[]);
 console.log('PASS: Atlas and legacy restart: cancel/Escape, CAS failure, exact-slot source/edit deletion, sibling and cache retained, fresh location route, equal buttons at 1240/390 px');
}finally{await browser?.close();await server?.close();}
