import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-fishing-pose-'));
await mkdir(output,{recursive:true});
const time=new Date('2026-07-05T11:00:00+09:00').valueOf(),key='gakuro-island-save-v1';
const id='islandRockpoolBlenny';
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'island-fishing-pose',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const stored=[];
 for(const [mode,hero] of [['webgl','magic-minato'],['reduced','high-school-warrior'],['2d','magic-minato']]){
  const context=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:960,height:640},reducedMotion:mode==='reduced'?'reduce':'no-preference'});
  try{
   if(mode==='2d')await context.addInitScript(()=>{
    const base=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:base.call(this,type,...args);};
   });
   await context.addInitScript(()=>{
    window.islandObservedFishing=new Set();
    new MutationObserver(ms=>{for(const m of ms){
     const state=m.target.getAttribute('data-island-hero-fishing-pose');
     if(m.oldValue)window.islandObservedFishing.add(m.oldValue);
     if(state)window.islandObservedFishing.add(state);
    }}).observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['data-island-hero-fishing-pose']});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(32000);
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang=ja',{waitUntil:'commit'});
   const launcher=page.locator('[data-mini-game-id=GAKURO_ISLAND]');
   await launcher.waitFor();
   const sample=await page.evaluate(async({key,time,hero,id})=>{
    const [e,f,c]=await Promise.all([import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/fishing.ts'),import('/src/mini-games/gakuro-island/fishCatalog.ts')]);
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    s.position={x:6,z:22};s.coins=103;s.energy=17;s.inventory.rod=1;
    const spot=f.waterlineFishingSpot(s);if(spot?.habitat!=='waterline-rockpool')throw Error('rocky shore fixture invalid');
    const pool=f.fishInWater('sea',e.getConditions(s),'waterline-rockpool'),index=pool.indexOf(id),roll=(index+.3)/pool.length;
    if(index<0||f.castLine(s,1000,.97,roll,'waterline')?.fish!==id)throw Error('fixture catch target invalid');
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {roll,name:c.FISH_CATALOG[id].names[0]};
   },{key,time,hero,id});
   await launcher.press('Enter');
   const picker=page.locator('[data-island-problem-entry]');
   await picker.getByRole('button',{name:'計算',exact:true}).click();
   await picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await picker.getByRole('button',{name:/この条件で開始/}).click();
   await page.getByRole('button',{name:/つづきから/}).click();
   const field=page.locator('[data-island-phase=field]');
   await field.locator('[data-island-renderer="'+(mode==='2d'?'2d':'webgl')+'"] canvas').waitFor();
   if(mode!=='2d')await field.locator('[data-island-hero-ready='+hero+']').waitFor();
   console.log('Island field open: '+mode);
   const cast=field.locator('[data-island-waterline-fishing=waterline-rockpool]');
   const controlCatch=()=>cast.evaluate((button,roll)=>{
    button.addEventListener('click',()=>{
     const original=Math.random;let n=0;
     const caster=()=>{n++;if(n===2)Math.random=original;return n===1?.97:roll;};
     Math.random=caster;
     setTimeout(()=>{if(Math.random===caster)Math.random=original;},0);
    },{capture:true,once:true});
   },sample.roll);
   await controlCatch();
   if(mode==='webgl'){
    await civicScreenshot(context,page,output,'fishing-idle');
    await cast.click();
    await field.locator('[data-island-hero-fishing-pose=waiting]').waitFor();
    await civicScreenshot(context,page,output,'fishing-rod-waiting');
    console.log('Actual 3D fishing pose screens captured');
    // On software WebGL, the screenshot may take longer than the bite window.
    // Cancel if the original session still exists; expiry is also a valid exit.
    await page.evaluate(()=>{
     const cancel=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='やめる');
     cancel?.click();
    });
    await field.locator('[data-island-hero-fishing-pose]').waitFor({state:'detached'});
    await controlCatch();
   }
   await cast.evaluate(()=>{
    const observer=new MutationObserver(()=>{
     if(!document.querySelector('[data-island-fishing=bite]'))return;
     const reel=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='ひきあげる');
     if(reel){observer.disconnect();reel.click();}
    });
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-island-fishing']});
    setTimeout(()=>observer.disconnect(),12000);
   });
   await cast.click();
   await page.getByText('つれた！ '+sample.name,{exact:true}).first().waitFor();
   await field.locator('[data-island-hero-fishing-pose]').waitFor({state:'detached'});
   const observed=await page.evaluate(()=>[...window.islandObservedFishing]);
   if(mode==='webgl')assert.deepEqual(observed.sort(),['casting','waiting']);
   else assert.deepEqual(observed,[],'reduced motion and 2D must not get an animated 3D pose');
   const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   assert.equal(save.energy,mode==='webgl'?15:16,'each cast pays only the original price');
   assert.equal(save.coins,103);assert.equal(save.inventory[id],1);assert.equal(save.fishLog[id],1);
   assert.deepEqual(save.position,{x:6,z:22});assert.deepEqual(errors,[]);
   stored.push(mode);
   console.log('Verified catch and save: '+mode);
  }finally{await context.close();}
 }
 console.log('PASS real Island catch via '+stored.join(', ')+'; cast/wait/exit and legacy saves preserved; '+output);
}finally{await browser?.close();await vite.close();}
