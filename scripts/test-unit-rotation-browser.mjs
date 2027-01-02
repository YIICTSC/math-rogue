import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
const cache=await mkdtemp(join(tmpdir(),'unit-rotation-vite-'));
let server,browser;
try {
 server=await createServer({
  configFile:false,appType:'custom',cacheDir:cache,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  plugins:[{name:'unit-rotation-browser',configureServer(s){s.middlewares.use('/unit-rotation-test', async(req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(req.url,'<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/unit-rotation.tsx"></script>'));
  });}}],
});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox']});
  const page=await browser.newPage({locale:'ja-JP',viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/unit-rotation-test';
  // The test uses the unit picker, not completion of every unrelated menu image.
  // Keep a generous, bounded cold-start deadline and wait for the real React control.
  const add=page.getByRole('button',{name:/1[けケ][たタ]のたし算/i}).first();
  const navigation={waitUntil:'domcontentloaded',timeout:90000};
  const ready=()=>add.waitFor({state:'visible',timeout:90000});
  const reload=async()=>{await page.reload(navigation);await ready();};
  await page.goto(url,navigation);await ready();
  const seed=async(grade,a,b)=>page.evaluate(async ({grade,a,b})=>{
    const {storageService}=await import('/src/services/storageService.ts');
    const {changePoints}=await import('/src/point-exchange/store.ts');
    storageService.saveProblemSetView('standard');
    storageService.saveStudentProfile({...storageService.getStudentProfile(),grade});
    await changePoints(s=>{s.unitCorrectCounts={ADD_1DIGIT:a,ADDITION:b};return true;});
  },{grade,a,b});
  await seed('小学2年生',200,0);
  await reload();
  const modal=page.getByRole('dialog',{name:'この単元はマスターしているよ！'});
  await add.click();
  await modal.waitFor();
  assert.match(await modal.textContent(),/あと100問/);
  await modal.getByRole('button',{name:'別の単元を選ぶ'}).click();
  await seed('小学2年生',200,99);
  await reload();
  await add.click();
  assert.match(await modal.textContent(),/あと1問/);
  await modal.getByRole('button',{name:'別の単元を選ぶ'}).click();
  await seed('小学2年生',200,100);
  await add.click();
  assert.equal(await modal.count(),0);
  await page.getByRole('button',{name:'この条件で開始'}).click();
  assert.equal(await page.locator('body').getAttribute('data-chosen-mode'),'ADD_1DIGIT');
  await seed('小学2年生',400,100);
  await add.click();
  await modal.waitFor();
  await seed('小学1年生',400,100);
  await reload();
  await add.click();
  assert.equal(await modal.count(),0);
  await page.getByRole('button',{name:'この条件で開始'}).click();
  assert.equal(await page.locator('body').getAttribute('data-chosen-mode'),'ADD_1DIGIT');
  assert.deepEqual(errors,[]);
  console.log('PASS: mobile unit prompt, persisted break, re-select after 100, repeat lock, and own-grade no lock.');
} finally {
  await browser?.close();
  await server?.close();
  await rm(cache,{recursive:true,force:true});
}
