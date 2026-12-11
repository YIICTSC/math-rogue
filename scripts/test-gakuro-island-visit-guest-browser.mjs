import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';

const fixture={
 version:1,access:'view-only',width:7,height:5,
 terrain:[
  'sea','sea','sea','sea','sea','sea','sea',
  'sea','grass','path','sea','sand','grass','sea',
  'sea','grass','plaza','bridge','sand','grass','sea',
  'sea','grass','grass','river','path','grass','sea',
  'sea','sea','sea','sea','sea','sea','sea',
 ],
};
const js=(await build({
 stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
  import {useState} from 'react';import {createRoot} from 'react-dom/client';
  import {IslandVisitGuestWalk,parseIslandVisitGuestMap,islandVisitGuestStart,islandVisitGuestStep} from './src/mini-games/gakuro-island/IslandVisitGuestWalk';
  const seed=${JSON.stringify(fixture)};
  const lang=Number(new URLSearchParams(location.search).get('lang')??0) as 0|1|2;
  function Test(){
   const [map,setMap]=useState<unknown>(null),[leave,setLeave]=useState(0);
   const original=()=>({...seed,terrain:[...seed.terrain]});
   Object.assign(window,{debug:{
    pure:(input:unknown)=>parseIslandVisitGuestMap(input),
    start:(input:unknown)=>{const map=parseIslandVisitGuestMap(input);return map&&islandVisitGuestStart(map);},
    step:(x:number,z:number,d:any)=>islandVisitGuestStep(seed as any,{x,z},d),
    clone:()=>setMap(original()), replace:()=>setMap({...original(),terrain:seed.terrain.map((t,i)=>i===16?'grass':i===19?'plaza':t)}),
    blocked:()=>setMap({version:1,access:'view-only',width:1,height:1,terrain:['river']}),
    invalid:()=>setMap({...original(), private:'不得透露'}),
    pause:()=>setMap(null),
   }});
   return <main style={{maxWidth:690,margin:'1rem auto',fontFamily:'system-ui,sans-serif'}}>
    <h1>学ロアイランド / Island</h1><p>Terrain visit: development fixture</p>
    <button type="button" data-approve onClick={()=>setMap(original())}>Approve fixture</button>
    <output data-left={leave}/>
    <IslandVisitGuestWalk lang={lang} approvedMap={map} onLeave={()=>{setLeave(n=>n+1);setMap(null);}}/>
   </main>;
  }
  createRoot(document.getElementById('root')!).render(<Test/>);
 `},
 jsx:'automatic',bundle:true,write:false,format:'iife',platform:'browser',
})).outputFiles[0].text;

const root='http://127.0.0.1:38987';
const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):null;
if(output)await mkdir(output,{recursive:true});
const chromiumPath=process.env.CHROMIUM_PATH||undefined;
const browser=await chromium.launch({executablePath:chromiumPath,args:['--no-sandbox','--disable-dev-shm-usage']});
const pos='[data-island-visit-guest-position]',view='[data-island-visit-guest-walk]';
async function matches(page,selector,attr,expected){
 await page.waitForFunction(({selector,attr,expected})=>document.querySelector(selector)?.getAttribute(attr)===expected,{selector,attr,expected});
}
try{
 for(const lang of [0,1,2]){
  const touch=lang===1,ctx=await browser.newContext({hasTouch:touch,viewport:touch?{width:360,height:640}:{width:1024,height:768}});
  const page=await ctx.newPage(),errors=[],extra=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const {pathname,origin}=new URL(route.request().url());
   if(origin===root&&pathname==='/bundle.js')return route.fulfill({contentType:'application/javascript',body:js});
   if(origin===root&&pathname==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:
    '<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><body><div id="root"></div><script src="/bundle.js"></script></body></html>'});
   extra.push(route.request().url());return route.abort();
  });
  await page.goto(root+'/?lang='+lang);
  await page.locator('[data-approve]').waitFor();
  await page.evaluate(()=>{
   localStorage.setItem('gakuro-island-save-v1','sentinel: original save');
   sessionStorage.setItem('visit-qa','sentinel: original session');
  });
  assert.equal(await page.locator(view).count(),0,'not approved: invisible');
  const pure=await page.evaluate(seed=>{
   const d=window.debug;
   return [
    d.pure({...seed,playerName:'forbidden'}),d.pure({...seed,terrain:['grass']}),
    d.pure({...seed,width:65}),d.pure({...seed,terrain:[...seed.terrain.slice(0,-1),'building']}),
    d.start(seed),d.step(2,2,'right'),d.step(3,2,'up'),d.step(-1,-1,'right'),
    d.start({version:1,access:'view-only',width:1,height:1,terrain:['sea']}),
    Boolean(d.pure({version:1,access:'view-only',width:64,height:64,terrain:Array(4096).fill('grass')})),
   ];
  },fixture);
  assert.deepEqual(pure,[null,null,null,null,{x:2,z:2},{x:3,z:2},{x:3,z:2},{x:-1,z:-1},null,true]);
  await page.locator('[data-approve]')[touch?'tap':'click']();
  await matches(page,pos,'data-island-visit-guest-position','2,2');
  assert.equal(await page.evaluate(()=>document.activeElement.hasAttribute('data-island-visit-guest-controls')),true);
  const right=page.getByRole('button',{name:['右','Right','みぎ'][lang],exact:true});
  const up=page.getByRole('button',{name:['上','Up','うえ'][lang],exact:true});
  if(touch){const bounds=await right.boundingBox();assert(bounds.width>=48&&bounds.height>=48);await right.tap();}
  else await page.keyboard.press(lang===2?'d':'ArrowRight');
  await matches(page,pos,'data-island-visit-guest-position','3,2');
  assert.equal(await up.getAttribute('aria-disabled'),'true','sea north of the bridge is impassable');
  if(touch)await up.tap({force:true});else await page.keyboard.press('ArrowUp');
  await matches(page,pos,'data-island-visit-guest-position','3,2');
  if(touch)await right.tap();else await page.keyboard.press('d');
  await matches(page,pos,'data-island-visit-guest-position','4,2');
  await page.evaluate(()=>window.debug.clone());
  await matches(page,pos,'data-island-visit-guest-position','4,2');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  assert.equal(overflow,false);
  if(output)await page.locator(view).screenshot({path:join(output,`guest-walk-${lang}.png`)});
  await page.evaluate(()=>window.debug.pause());
  await page.locator(view).waitFor({state:'detached'});
  assert.equal(await page.locator('[data-island-visit-guest-marker]').count(),0);
  await page.locator('[data-approve]')[touch?'tap':'click']();
  await matches(page,pos,'data-island-visit-guest-position','2,2');
  await page.evaluate(()=>window.debug.replace());
  await matches(page,pos,'data-island-visit-guest-position','5,2');
  await page.evaluate(()=>window.debug.blocked());
  await page.getByRole('img').waitFor();
  assert.equal(await page.locator('[data-island-visit-guest-marker]').count(),0);
  await page.evaluate(()=>window.debug.invalid());
  await page.locator(view).waitFor({state:'detached'});
  await page.locator('[data-approve]')[touch?'tap':'click']();
  const exit=page.getByRole('button',{name:['散策を退出','Leave walk','さんさくを おわる'][lang],exact:true});
  await exit[touch?'tap':'click']();
  await matches(page,'[data-left]','data-left','1');
  await page.locator(view).waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('gakuro-island-save-v1'),sessionStorage.getItem('visit-qa'),localStorage.length,sessionStorage.length]),['sentinel: original save','sentinel: original session',1,1]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(extra,[]);
  await ctx.close();
  console.log('PASS language '+lang+(touch?' touch 360×640':' keyboard 1024×768')+': approve, safe spawn, bridge, water collision, map refresh/replacement, pause removes terrain, leave, no storage or external requests');
 }
} finally {await browser.close();}
