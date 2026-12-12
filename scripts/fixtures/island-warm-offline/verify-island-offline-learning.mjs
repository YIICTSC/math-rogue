import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
import {isSourceAsset} from '../../source-asset-exclusions.mjs';

const output=process.env.QA_OUTPUT||'/tmp/island-warm-offline',dist=resolve('dist'),prefix='/math-rogue/';
await mkdir(output,{recursive:true});
const contentTypes={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json',
 '.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml',
 '.ttf':'font/ttf','.woff2':'font/woff2','.ogg':'audio/ogg','.mp3':'audio/mpeg','.glb':'model/gltf-binary'};
const forPages=new Set(['.css','.html','.js']),excluded=new Set(['.wav','.md','.txt']);
const served=new Map();
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1'),rootFont=url.pathname.startsWith('/fonts/');
  if(!url.pathname.startsWith(prefix)&&!rootFont){res.writeHead(404);res.end();return;}
  const relative=decodeURIComponent(url.pathname.slice(rootFont?1:prefix.length))||'index.html';
  if(relative.split('/').some(x=>!x||x.startsWith('.')||x.includes('\\'))||isSourceAsset(relative)||excluded.has(extname(relative).toLowerCase())){
   res.writeHead(404);res.end();return;
  }
  const path=join(dist,relative),ext=extname(relative).toLowerCase();
  if(!(await stat(path)).isFile()){res.writeHead(404);res.end();return;}
  const asset=await readFile(path);
  const bytes=forPages.has(ext)?Buffer.from(asset.toString('utf8').replaceAll('/sprites/','/math-rogue/sprites/')):asset;
  served.set(relative,(served.get(relative)||0)+1);
  res.writeHead(200,{'Content-Type':contentTypes[ext]||'application/octet-stream','Cache-Control':'no-cache',
   'Content-Length':bytes.length,'X-QA-Static':'1'});
  res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
const listen=port=>new Promise((ok,no)=>{
 const failed=error=>no(error);
 server.once('error',failed);
 server.listen(port,'127.0.0.1',()=>{server.off('error',failed);ok(server.address().port);});
});
const stop=()=>server.listening?new Promise((ok,no)=>{
 server.close(error=>error?no(error):ok());
 server.closeAllConnections();
}):Promise.resolve();
const localPort=await listen(0);
const url='http://127.0.0.1:'+localPort+prefix;
const key='pixel_spire_mode_correct_counts_v1',mode='MATH_G1_U05';
let browser,context,page;
const results={},errors=[];
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking',
 '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
 ]});
 context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'allow'});
 page=await context.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(String(e)));
 const visitorSockets=[];
 page.on('websocket',socket=>{if(new URL(socket.url()).pathname==='/island-visit-loopback')visitorSockets.push(socket.url());});
const btn=(name,scope=page)=>scope.getByRole('button',{name}).first();
const later=()=>btn(/^(Decide Later|あとで決める|あとで|後で)$/);
const maybe=async(selector,wait=1600)=>selector.waitFor({timeout:wait}).then(async()=>{await selector.click();return true;},()=>false);
const counts=()=>page.evaluate(({key,mode})=>Number(JSON.parse(localStorage.getItem(key)||'{}')[mode]||0),{key,mode});
const badge=(scope=page)=>btn(/あわせていくつ[（(]たしざん[）)]/,scope);
const main=async()=>{
 await maybe(later());
 await btn(/^問題$|^Question$/).click({timeout:65000});
 await maybe(later());
 await maybe(btn(/^通常問題$|^Normal Problems$/));
 await maybe(btn(/^算数(・数学)?$|^Math$|^さんすう$/));
 await badge().waitFor();
};
const island=async()=>{
 await maybe(later());
 const open=btn(/^ミニゲーム$|^Mini-games$/);
 if(await open.isVisible())await open.click();
 if(await maybe(later())&&await open.isVisible())await open.click();
 assert.equal(await page.locator('button[data-mini-game-id=ARDUBOY]').count(),0,'Regular title must not reveal the debug Arduboy card');
 await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
 const picker=page.locator('[data-island-problem-entry]');
 await picker.waitFor({timeout:50000});
 await maybe(btn(/^通常問題$|^Normal Problems$/,picker));
 await maybe(btn(/^算数(・数学)?$|^Math$|^さんすう$/,picker));
 await badge(picker).waitFor();
 return picker;
};
async function answer(scope,expected){
 const board=scope.locator('button.unit-board-close').or(btn(/^(Back to question|もんだいにもどる|板書を閉じる)$/,scope)).first();
 await maybe(board,4500);
 // Read the visible prompt, not the page body (hints and other labels can
 // contain unrelated numbers). This unit includes a concept check as well
 // as sums, and both are legitimate first questions in a fresh game.
 const prompt=scope.locator(':is(.basic-challenge-question, .general-challenge-question) h3:visible');
 const q=(await prompt.innerText()).normalize('NFKC').trim();
 const nums=q.match(/\d+/g)?.map(Number)??[];
 let n,choice;
 if(/^あわせて\s*いくつを\s*きく\s*とき[、,]\s*することは[?？]$/.test(q)){
  n='ぜんぶ かぞえる';
  choice=btn(/^ぜんぶ\s*かぞえる$/,scope);
 }else{
  assert.equal(nums.length,2,`expected 2 addends in ${q}`);
  n=nums[0]+nums[1];
  choice=btn(new RegExp('^'+n+'(?:[ぁ-んァ-ヶ一-龠]+)?$'),scope);
 }
 await maybe(board,500);
 await choice.click();
 await page.waitForFunction(({key,mode,expected})=>Number(JSON.parse(localStorage.getItem(key)||'{}')[mode]||0)===expected,{key,mode,expected});
 return {q,n,count:await counts()};
}
const waitWorker=()=>page.waitForFunction(async()=>{
 const w=navigator.serviceWorker.controller;
 if(!w||w.state!=='activated')return false;
 const keys=await caches.keys();
 if(!keys.some(k=>k.startsWith('learning-rogue-shell-')))return false;
 if(!await caches.match(location.href)&&!await caches.match(new URL('index.html',location.href).href))return false;
 const resources=JSON.parse(document.querySelector('#startup-config')?.textContent||'{}').resources;
 return resources?.length&&((await Promise.all(resources.map(resource=>caches.match(new URL(resource.url,location.href).href)))).every(Boolean));
});
const labels=()=>page.evaluate(async()=>({controller:navigator.serviceWorker.controller?.scriptURL,
 scope:(await navigator.serviceWorker.getRegistration())?.scope,
 caches:await Promise.all((await caches.keys()).map(async name=>[name,(await (await caches.open(name)).keys()).length]))}));
const startIsland=async({fresh,expected})=>{
 const picker=await island();
 assert.match(await badge(picker).innerText(),new RegExp(String(expected)+'/100'));
 await badge(picker).click();
 await btn(/この条件で開始|Start with|このじょうけんではじめる/i,picker).click();
 await btn(fresh?/^はじめから$|^Start a new island$/:/^(つづきから|Continue)\s*検証用の島$/).click();
 if(fresh){await page.getByLabel('島の名前').fill('検証用の島');await btn(/^島へ出発$|^Travel to the island$/).click();}
 await page.locator('[data-island-phase=field]').waitFor();
 assert.equal(await page.locator('[data-island-visit-entry],[data-island-visit-panel],[data-island-visit-pond],[data-insect-cue]').count(),0,'Normal production has no experimental visit/pond/insect surfaces');
 assert.equal(await page.getByRole('button',{name:/共同虫取り|いっしょに むしとり|catching insects together/i}).count(),0);
 assert.deepEqual(visitorSockets,[],'No visit loopback WebSockets in normal production');
 await page.locator('.island-study-start').click();
 const study=page.locator('[data-island-study]');
 await study.waitFor();return study;
};
const savedIsland=()=>page.evaluate(()=>{
 const s=JSON.parse(localStorage.getItem('gakuro-island-save-v1')||'null')?.state;
 return s?{name:s.name,seed:s.seed,mode:s.mode,position:s.position}:null;
});
const servedTotal=()=>[...served.values()].reduce((a,b)=>a+b,0);
 const loading=await page.goto(url,{waitUntil:'domcontentloaded',timeout:110000});
 assert(loading?.ok());await waitWorker();
 console.log('Cache control on ordinary production startup',await labels());
 const firstTitle=page.locator('[data-first-adventure-title="true"]');
 const adventure=firstTitle.locator('[data-first-adventure-action="true"]');
 const firstState=await page.evaluate(()=>({
  count:localStorage.getItem('pixel_spire_mode_correct_counts_v1'),
  island:localStorage.getItem('gakuro-island-save-v1'),
 }));
 assert.equal(firstState.island,null);assert.equal(await counts(),0);
 await adventure.click({timeout:65000});
 const grade=page.locator('[data-gamepad-initial-scope="student-grade"]');
 await grade.getByRole('button',{name:'日本語',exact:true}).click();
 await grade.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').click();
 const modePicker=page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
 await modePicker.waitFor();
 assert.equal(await counts(),0);
 await modePicker.getByRole('button',{name:'戻る',exact:true}).last().click();
 await firstTitle.waitFor({state:'detached'});
 await main();
 await badge().click();
 await btn(/^チャレンジ開始[！!]?$|^Start Challenge!$/).click();
 await page.locator('.problem-challenge-active-header').waitFor();
 results.onlineAnswer=await answer(page,1);
 await btn(/^終了$|^End$|^Quit$/).click();
 await maybe(btn(/^戻る$|^Back$/),6000);
 const warmedStudy=await startIsland({fresh:true,expected:1});
 // No answer here. The same-origin article, game and problem chunks need to be visited once.
 await warmedStudy.locator(':is(.basic-challenge-question, .general-challenge-question) h3:visible').waitFor();
 await btn(/島へ戻る|Back to island|しまへ もどる/,warmedStudy).click();
 await page.waitForFunction(()=>Boolean(localStorage.getItem('gakuro-island-save-v1')));
 assert.equal(await counts(),1);
 results.warmSave=await savedIsland();
 assert.equal(results.warmSave?.name,'検証用の島');
 await waitWorker();
 results.warmCaches=await labels();
 assert.equal(results.warmCaches.scope,url);
 assert.equal(results.warmCaches.controller,url+'sw.js');
 assert(results.warmCaches.caches.some(([name,n])=>name.startsWith('learning-rogue-runtime-')&&n>0));
 console.log('Online answer and first real Island visit stored',results.onlineAnswer,results.warmCaches);
 // Playwright browser offline alone need not stop Service Worker network traffic.
 // Disconnect the loopback origin itself, without switching app URL or profile.
 await stop();
 await assert.rejects(fetch(url,{signal:AbortSignal.timeout(1500)}),'No server holds the app origin open during offline test');
 await context.setOffline(true);
 const before=servedTotal();
 const refreshed=await page.reload({waitUntil:'domcontentloaded',timeout:110000});
 assert(refreshed?.fromServiceWorker(),'Offline application must load from actual worker, not normal HTTP response');
 assert.equal(await page.evaluate(()=>navigator.onLine),false);
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
 assert.equal(await counts(),1);
 const offlineStudy=await startIsland({fresh:false,expected:1});
 results.offlineAnswer=await answer(offlineStudy,2);
 await page.locator('[data-island-study][data-island-question="2"]').waitFor();
 assert.equal(await counts(),2,'Only one new answer counted through offline study');
 await btn(/島へ戻る|Back to island|しまへ もどる/,offlineStudy).click();
 assert.deepEqual(await savedIsland(),results.warmSave,'Same Island save persists during offline re-entry and answer');
 const secondRefresh=await page.reload({waitUntil:'domcontentloaded',timeout:110000});
 assert(secondRefresh?.fromServiceWorker());
 const offlinePicker=await island();
 results.offlineProgressLabel=await badge(offlinePicker).innerText();
 assert.match(results.offlineProgressLabel,/2\/100/);
 assert.equal(servedTotal(),before,'Browser offline stage reached no network on the loopback static host');
 await page.screenshot({path:join(output,'offline-island-progress-2-of-100.png')}).catch(e=>console.warn('Optional screenshot skipped',String(e)));
 await listen(localPort);
 await context.setOffline(false);
 await page.reload({waitUntil:'domcontentloaded',timeout:110000});
 assert.equal(await page.evaluate(()=>navigator.onLine),true);
 const resumedPicker=await island();
 results.reconnectedProgressLabel=await badge(resumedPicker).innerText();
 assert.match(results.reconnectedProgressLabel,/2\/100/);
 assert.deepEqual(await savedIsland(),results.warmSave);
 assert.deepEqual(errors,[]);
 console.log('PASS full production main grade, arithmetic 1 online → same-origin Island warm → 2nd correct offline → stays 2/100 across reload and reconnect; no offline network',results);
}catch(e){
 results.error=String(e);
 if(page){
  results.screen=(await page.locator('body').innerText().catch(()=>'' )).slice(0,2800);
  await page.screenshot({path:join(output,'failure.png'),timeout:6000}).catch(()=>{});
 }
 throw e;
}finally{
 await writeFile(join(output,'results.json'),JSON.stringify({results,errors},null,2));
 await browser?.close();
 await stop();
}
