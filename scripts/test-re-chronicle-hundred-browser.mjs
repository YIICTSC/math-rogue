// Local-only genuine game playback, not a public debug link. Requires the tracked game art and Playwright.
// node --experimental-strip-types scripts/test-re-chronicle-hundred-browser.mjs
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {newChronicleProgress,CHRONICLE_SAVE_KEY,ROOM_IDS,ROUTE_IDS,readChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
const s=await createServer({configFile:false,css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true,include:['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom','react-dom/client','lucide-react']},cacheDir:process.env.RC_VITE_CACHE??'node_modules/.vite-rechronicle-hundred-qa',server:{host:'127.0.0.1',port:5224,hmr:false}});await s.listen();
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
const c=await b.newContext({viewport:{width:1050,height:720},hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(Number(process.env.RC_BROWSER_TIMEOUT_MS??70000));
const v={...newChronicleProgress()}; for(const k of Object.keys(v))if(typeof v[k]==='boolean')v[k]=true;
Object.assign(v,{version:24,hero:'ronin',room:'bellHomeLanding',relays:3,forgeValves:3,boundaryMirrors:3,visited:[...ROOM_IDS],discovered:ROUTE_IDS.filter(i=>i!=='walkwayHome')});
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify(v)},configurable:true});assert.equal(readChronicleSave()?.room,'bellHomeLanding','the v24 fixture must load on this version');
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(([k,v])=>{localStorage.setItem(k,JSON.stringify(v));const orig=requestAnimationFrame.bind(window);let pending=[];window.requestAnimationFrame=fn=>orig(time=>{if(window.qaLatched)pending.push(fn);else fn(time)});window.qaResume=()=>{window.qaLatched=false;const held=pending;pending=[];for(const fn of held)orig(fn)};},[CHRONICLE_SAVE_KEY,v]);
await p.route('**/qa-local',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body,#root{height:100%;margin:0}h1,h2,p{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/re-chronicle-belfry.tsx"></script>'}));
await p.goto(s.resolvedUrls.local[0]+'qa-local');await p.locator('.rc-title-actions .rc-primary').click({force:true});await p.locator('.rc-field[data-re-chronicle-room=bellHomeLanding] canvas[data-re-chronicle-player-x]').waitFor();
const cv=p.locator('canvas[data-re-chronicle-player-x]');
const walk=async x=>{
 await p.keyboard.down('ArrowRight');try{await p.waitForFunction(x=>Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)>=x-6,x,{polling:'raf'})}
 finally{await p.keyboard.up('ArrowRight');}
 console.log('walked',x,await cv.getAttribute('data-re-chronicle-player-x'))
};
await walk(816);
await p.evaluate(()=>window.qaLatched=true);
const geo=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {objective:r('.rc-location p').width,objectiveH:r('.rc-location p').height,header:r('.rc-hud').height,view:r('.rc-view').height,actionWidth:r('.rc-emblem--attack').width,visible:document.querySelector('.rc-location').innerText,role:document.querySelector('.rc-field').dataset.reChronicleHero}});
assert(geo.objective>180&&geo.objectiveH<55&&geo.view>180&&geo.actionWidth>=44,JSON.stringify(geo));assert.deepEqual(errors,[]);
const cd=await c.newCDPSession(p);const shot=await cd.send('Page.captureScreenshot',{format:'png',fromSurface:true,optimizeForSpeed:true});await mkdir('screenshots',{recursive:true});await writeFile('screenshots/bell-home-landing-browser.png',Buffer.from(shot.data,'base64'));
console.log('captured real Bell Landing play',JSON.stringify(geo));
await p.evaluate(()=>window.qaResume());await walk(1172);
await p.keyboard.press('e');await p.locator('.rc-field[data-re-chronicle-room=hall]').waitFor();
const persisted=JSON.parse(await p.evaluate(k=>localStorage.getItem(k),CHRONICLE_SAVE_KEY));
assert.equal(persisted.room,'hall');assert.equal(persisted.daybreak,true);assert(persisted.discovered.includes('walkwayHome'));assert.deepEqual(errors,[]);
console.log('PASS browser real bell landing → opened door → original hall → preserved campaign ending and autosave');
}finally{await b.close();await s.close()}
