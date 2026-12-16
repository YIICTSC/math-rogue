import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-workshop-atmosphere-'));
const entry='/__weather_fixture.tsx',path='/island-workshop-atmosphere',key='gakuro-island:creative-studio:v1',normal='gakuro-island-save-v1';
await mkdir(output,{recursive:true});
const source=`import React from 'react';import {createRoot} from 'react-dom/client';
import {IslandCreativeStudio} from '/src/mini-games/gakuro-island/IslandCreativeStudio';
const lang=location.search.includes('en')?1:0;
createRoot(document.getElementById('root')).render(<div className="island-creative-shell"><IslandCreativeStudio lang={lang} onClose={()=>{}}/></div>);`;
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'workshop-atmosphere-fixture',configureServer(s){s.middlewares.use(path,(_req,res)=>{res.setHeader('Content-Type','text/html');
 res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#496e57}</style><div id="root"></div><script type="module" src="'+entry+'"></script>');});},
 resolveId(v){if(v===entry)return v;},load(v){if(v===entry)return source;}}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=1']});
 const base='http://127.0.0.1:'+vite.httpServer.address().port+path;
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1160,height:780},hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+(mobile?'?en=1':''));
  await page.evaluate(normal=>{localStorage.setItem(normal,'normal original');localStorage.setItem(normal+':play','practice original');},normal);
  const el=(id,v)=>page.locator('[data-workshop-'+id+(v?'="'+v+'"':'')+']');
  const tap=element=>mobile?element.tap():element.click();
  await el('name').fill('四季の海辺');await tap(el('new'));
  await tap(el('tool','objects'));
  async function place(item,x,z){
   await tap(el('object',item));const c=page.locator('canvas[data-workshop-map=editor]');await c.scrollIntoViewIfNeeded();
   const b=await c.boundingBox(),xx=b.x+(x+.5)*b.width/16,yy=b.y+(z+.5)*b.height/16;
   if(mobile)await page.touchscreen.tap(xx,yy);else await page.mouse.click(xx,yy);
  }
  for(const [item,x,z] of [['komugi',8,7],['yuzuha',7,7],['mameta',7,8],['shion',8,9],['lamp',9,8],['bench',9,9],['tree',10,7],['shop',6,6],['flowers',7,9]])await place(item,x,z);
  await tap(el('preview'));const canvas=el('webgl','true');
  await canvas.waitFor();await canvas.and(el('residents','4')).waitFor();
  await canvas.and(el('hour','12')).waitFor();await canvas.and(el('lamplights','0')).waitFor();
  assert.equal(await canvas.getAttribute('data-workshop-motion'),mobile?'reduced':'normal');
  await tap(el('step','ArrowRight'));await canvas.and(el('walk','8,8')).waitFor();
  await tap(el('step','ArrowUp'));await canvas.and(el('walk','8,7')).waitFor();await el('near-resident','komugi').waitFor();
  const clearImage=await canvas.screenshot({timeout:60000});
  await el('preview-weather').selectOption('rain');await el('preview-hour').selectOption('6');await el('preview-season').selectOption('summer');
  await canvas.and(el('phase','dawn')).and(el('precipitation','132')).waitFor();
  const rainImage=await canvas.screenshot({path:join(output,'workshop-dawn-rain'+(mobile?'-touch':'-pc')+'.png'),timeout:60000});
  assert.notDeepEqual(rainImage,clearImage);
  await el('preview-hour').selectOption('22');await el('preview-weather').selectOption('snow');await el('preview-season').selectOption('winter');
  await canvas.and(el('phase','night')).and(el('precipitation','110')).and(el('lamplights','1')).waitFor();
  await canvas.and(el('walk','8,7')).waitFor();
  const snowImage=await canvas.screenshot({path:join(output,'workshop-night-snow'+(mobile?'-touch':'-pc')+'.png'),timeout:60000});
  assert.notDeepEqual(snowImage,rainImage);
  await canvas.scrollIntoViewIfNeeded();
  await page.screenshot({path:join(output,'workshop-atmosphere'+(mobile?'-touch':'-pc')+'.png'),timeout:60000});
  await tap(el('save'));
  const snapshot=await page.evaluate(({normal,key})=>({
   normal:localStorage.getItem(normal),practice:localStorage.getItem(normal+':play'),
   island:JSON.parse(localStorage.getItem(key)).islands[0],
  }),{normal,key});
  assert.equal(snapshot.normal,'normal original');assert.equal(snapshot.practice,'practice original');
  assert.equal(snapshot.island.hour,22);assert.equal(snapshot.island.season,'winter');assert.equal(snapshot.island.weather,'snow');
  assert.equal(snapshot.island.tiles[7*16+8].prop,'komugi');assert.equal(snapshot.island.tiles[8*16+9].prop,'lamp');
  await page.reload();await el('preview').waitFor();
  await tap(el('preview'));await canvas.and(el('phase','night')).and(el('weather','snow')).and(el('season','winter')).and(el('residents','4')).and(el('lamplights','1')).waitFor();
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',mobile?'touch/reduced motion':'desktop', 'real WebGL dawn/rain and winter snow/night, four residents, lamp, collision, unchanged walk position, save/reload and no regular data writes',output);
 }
}finally{await browser?.close();await vite.close();}
