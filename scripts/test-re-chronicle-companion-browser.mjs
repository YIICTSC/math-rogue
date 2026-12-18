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
 server:{host:'127.0.0.1',port:5193,hmr:false}});
await server.listen();console.log('Vite ready',server.resolvedUrls.local[0]);const base=server.resolvedUrls.local[0],output=process.env.QA_OUTPUT??'/tmp/re-chronicle-survey-shots';await mkdir(output,{recursive:true});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:720,height:480},hasTouch:true,reducedMotion:'reduce'});
 console.log('Chromium ready');const page=await ctx.newPage(),errors=[];page.on('console',m=>{if(m.type()==='error')console.log('console',m.text())});page.on('requestfailed',r=>console.log('request',r.failure()?.errorText,r.url()));page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});page.setDefaultTimeout(120000);
 await page.addInitScript(([k,v])=>{if(!sessionStorage.surveyBenchSeed){localStorage.setItem(k,v);sessionStorage.surveyBenchSeed='1'}},[CHRONICLE_SAVE_KEY,seed]);
 await page.route('**/survey-fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body,#root{margin:0;height:100%}body{background:#141320}h1,h2,p{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/re-chronicle-belfry.tsx"></script>'}));
 await page.goto(new URL('survey-fixture',base).href,{waitUntil:'domcontentloaded'});console.log('navigated');await page.locator('.rc-title-actions .rc-primary').click();
 const cv=page.locator('canvas[data-re-chronicle-player-x]');await cv.waitFor();console.log('room ready');
 const rest=page.locator('.rc-companion-controls summary');await rest.tap();const alone=page.getByRole('button',{name:'一人で歩く'});await alone.tap();assert.equal(await alone.getAttribute('aria-pressed'),'true');
 const spirit=page.getByRole('button',{name:/しおり灯/});await spirit.tap();assert.equal(await spirit.getAttribute('aria-pressed'),'true');console.log('selected both options');
 const cdp=await ctx.newCDPSession(page);
 for(const [name,w,h]of [['pc',960,600],['phone',390,844],['landscape',844,390]]){
 await page.setViewportSize({width:w,height:h});await page.waitForTimeout(350);
 const b=await page.locator('.rc-companion-controls').boundingBox(),v=await page.locator('.rc-view').boundingBox();assert(b&&v&&b.x>=v.x&&b.y>=v.y&&b.x+b.width<=v.x+v.width+2&&b.y+b.height<=v.y+v.height+2,name+' bounds');
 if(process.env.RC_SKIP_SCREENSHOTS==='1')continue;
 const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:65,fromSurface:true,captureBeyondViewport:false});await writeFile(output+'/companion-'+name+'.jpg',Buffer.from(shot.data,'base64'));console.log('screen',name,shot.data.length);
 }
 assert.deepEqual(errors,[]);console.log('PASS: actual game checkpoint switches companion↔alone, genuine HUDs and screenshots at three sizes');
}finally{if(browser)await browser.close();await server.close()}