import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {newChronicleProgress,CHRONICLE_SAVE_KEY,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
// Seed one legitimately unlocked support so input tests can toggle it at a real checkpoint.
let seed;globalThis.localStorage={setItem:(_,v)=>{seed=v}};
assert(writeChronicleSave({...newChronicleProgress(),cleared:true,leap:true,akariJoined:true,relays:3,rootDefeated:true,prismDefeated:true,treeMemory:true,wallKick:true,archiveMemory:true,room:'library',visited:['hall','court','basement','cavern','tree','library'],discovered:['academy','hatch','sluice','drain','prism','roots','archive'],companions:{owned:['leaflight'],active:'leaflight'}}));
const server=await createServer({configFile:false,css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},
 cacheDir:process.env.RC_VITE_CACHE??'/tmp/rc-survey-vite-cache',
 optimizeDeps:{noDiscovery:true,include:['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom','react-dom/client','lucide-react']},
 server:{host:'127.0.0.1',port:5195,hmr:false}});
await server.listen();console.log('Vite ready',server.resolvedUrls.local[0]);const base=server.resolvedUrls.local[0],output=process.env.QA_OUTPUT??'/tmp/re-chronicle-survey-shots';await mkdir(output,{recursive:true});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:720,height:480},hasTouch:true,reducedMotion:'reduce'});
 console.log('Chromium ready');const page=await ctx.newPage(),errors=[];page.on('console',m=>{if(m.type()==='error')console.log('console',m.text())});page.on('requestfailed',r=>console.log('request',r.failure()?.errorText,r.url()));page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});page.setDefaultTimeout(120000);
 await page.addInitScript(([k,v])=>{if(!sessionStorage.surveyBenchSeed){localStorage.setItem(k,v);sessionStorage.surveyBenchSeed='1'}},[CHRONICLE_SAVE_KEY,seed]);
 await page.route('**/survey-fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body,#root{margin:0;height:100%}body{background:#141320}h1,h2,p{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/re-chronicle-belfry.tsx"></script>'}));
 await page.goto(new URL('survey-fixture',base).href,{waitUntil:'domcontentloaded'});console.log('navigated');
 const button=(name,root=page)=>root.getByRole('button',{name,exact:true});
 await button('冒険の記録 · A').click();const desk=page.locator('dialog[aria-label="冒険の記録"]');await desk.waitFor();
 await button('コピー先 B',desk).click();await button('やめる',desk).click();
 await button('コピー先 B',desk).click();await button('この変更を実行',desk).click();await desk.getByText('記録を更新しました').waitFor();
 const slotB=desk.locator('section').filter({has:page.getByRole('heading',{name:/^B ·/})});await button('この枠を使う',slotB).click();
 await button('冒険の記録 · B').click();await desk.waitFor();console.log('copy and switch passed');
 await button('閉じる',desk).click();const start=page.locator('.rc-title-actions > button').filter({hasText:/はじめから|新しい|最初から/});await start.first().click();
 const warn=page.locator('dialog[open]');await warn.waitFor();await button('やめる',warn).click();
 await button('冒険の記録 · B').click();await desk.waitFor();
 const cdp=await ctx.newCDPSession(page);for(const [key,w,h] of [['phone',390,844],['pc',960,600]]){
 await page.setViewportSize({width:w,height:h});await page.waitForTimeout(80);const box=await desk.boundingBox();assert(box&&box.width<=w&&box.height<=h+1);
 const p=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:70});await writeFile(output+'/save-'+key+'.jpg',Buffer.from(p.data,'base64'));console.log('captured',key);
 }
 assert.deepEqual(errors,[]);console.log('PASS: title save manager, review/cancel/copy, switch, guarded restart; 2 screen sizes.');await cdp.detach();await ctx.close();
}finally{if(browser)await browser.close();await server.close()}
