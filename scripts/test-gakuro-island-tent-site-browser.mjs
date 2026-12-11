import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-tent-sites-'));
await mkdir(out,{recursive:true});
// Bundle the real entry once. This also works when pnpm dependencies are symlinked.
const bundle=await build({stdin:{contents:`
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import GakuroIsland from './src/mini-games/gakuro-island/GakuroIsland.tsx';
 import {GameMode} from './src/types.ts';
 import {createIsland,createIslandWithFacilityPlan,getIslandForState,islandInitialHomeSites,writeIslandSave,ISLAND_SAVE_KEY} from './src/mini-games/gakuro-island/engine.ts';
 import {newFacilityConstruction} from './src/mini-games/gakuro-island/islandFacilityConstructionData.ts';
 import {islandFieldStations} from './src/mini-games/gakuro-island/islandFieldStations.ts';
 window.stageLegacyStart=(seed)=>{
  const map=getIslandForState({seed,shopLayout:'south-one',facilityConstruction:newFacilityConstruction()});
  const homeSite=islandInitialHomeSites(map)[1];
  if(!homeSite)throw Error('No older home slot');
  const s=createIslandWithFacilityPlan({seed,homeSite,mode:'real',name:'Legacy '+seed,playerName:'QA'});
  s.coins=31;s.inventory.wood=7;
  localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave(s));
  return {seed,homeSite:s.homeSite,position:s.position,coins:s.coins,wood:s.inventory.wood};
 };
 window.stageFieldStation=(id)=>{
  const state=createIsland({seed:'ribbon-river',mode:'real',name:'QA',playerName:'QA'});
  const site=islandFieldStations(getIslandForState(state)).find(x=>x.id===id);
  if(!site)throw Error('Missing fixture station');
  state.position={x:site.x,z:site.z};localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave(state));
 };

 import './src/styles.css';
 createRoot(document.querySelector('#root')).render(<GakuroIsland problemMode={GameMode.ADDITION} onBack={()=>{}}/>);
`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'browser',format:'esm',outdir:out,
 jsx:'automatic',loader:{'.woff2':'dataurl','.woff':'dataurl','.ttf':'dataurl'},external:['/fonts/*'],logLevel:'error',define:{'import.meta.env':JSON.stringify({BASE_URL:'/',DEV:true,MODE:'test'})}});
const outputs=new Map(bundle.outputFiles.map(f=>[f.path.split('/').at(-1),f.contents]));
const css=outputs.get('stdin.css');
assert(css);
const styled=await postcss([tailwindcss()]).process(Buffer.from(css).toString('utf8'),{from:undefined});
outputs.set('stdin.css',styled.css);

const html='<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root" style="height:100dvh"></div><link rel="stylesheet" href="/stdin.css"><script type="module" src="/stdin.js"></script></html>';
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(path==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);return;}
 if(outputs.has(path.slice(1))){res.writeHead(200,{'content-type':path.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8'});res.end(outputs.get(path.slice(1)));return;}
 // Declared tracked artwork is optional in a sparse checkout; game fallback remains real.
 if(/^\/(?:sprites|models)\/[\w./-]+$/.test(path)&&!path.includes('..')){
  try{const file=await readFile(process.cwd()+'/public'+path);res.writeHead(200);res.end(file);return;}catch{}
 }
 res.writeHead(404);res.end();
});
let browser;
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const [i,view] of [[0,{width:1280,height:800}],[1,{width:390,height:844}],[2,{width:844,height:390}]]){
  if(process.env.ISLAND_TENT_VIEW!==undefined&&Number(process.env.ISLAND_TENT_VIEW)!==i)continue;
  const ctx=await browser.newContext({viewport:view,locale:'ja-JP',hasTouch:!!i});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>{console.error('PAGEERROR',e.message);errors.push(e.message);});page.setDefaultTimeout(50000);
  const press=(el)=>i?el.tap():el.click(), button=(name)=>page.getByRole('button',{name,exact:true});
  const enter=async()=>{
   if(i===2)await page.setViewportSize({width:390,height:844});
   await page.goto(url);
   const problem=page.locator('[data-island-problem-entry]');
   await press(problem.getByRole('button',{name:'計算',exact:true}));
   await press(problem.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
   await press(problem.getByRole('button',{name:'この条件で開始',exact:true}));
   await page.locator('[data-island-phase=title]').waitFor();
   if(i===2)await page.setViewportSize(view);
  };
  await enter();
  await press(button('はじめから'));
  assert.equal(await page.getByRole('group',{name:'島候補'}).count(),0);
  assert.equal(await page.locator('.island-tent-map').count(),1);
  const pins=page.locator('[data-island-tent-pin]'),options=page.locator('[data-island-tent-option]');
  assert.equal(await pins.count(),8);assert.equal(await options.count(),8);
  const selectable=(i?options:pins).nth(2+i);
  const coordinate=await selectable.getAttribute(i?'data-island-tent-option':'data-island-tent-pin');
  const [x,z]=coordinate.split(',').map(Number);
  await press(selectable);
  assert.equal(await selectable.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-island-tent-site]').getAttribute('data-island-tent-choice'),coordinate);
  await page.locator('[data-island-tent-site]').scrollIntoViewIfNeeded();
  await page.screenshot({path:join(out,'plot-choice-'+i+'.png')});
  await press(button('島へ出発'));
  const field=page.locator('[data-island-phase=field]');
  await field.waitFor();
  const scene=page.locator('[data-island-scene]');
  assert.equal(await scene.getAttribute('data-island-home-anchor'),coordinate,'real renderer selects the chosen model anchor');
  assert.equal(await field.getAttribute('data-island-position'),x+','+(z+1),'spawn in front of tent');
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  assert.equal(stored.seed,'ribbon-river','Every newly started spot uses one shared island layout');
  assert.equal(stored.mode,'real');assert.deepEqual(stored.homeSite,{x,z});
  await page.screenshot({path:join(out,'home-base-'+i+'.png')});
  await press(page.getByRole('button',{name:'島のタイトルへ',exact:true}));
  await enter();
  await press(page.getByRole('button',{name:/つづきから/}));
  await field.waitFor();
  assert.equal(await scene.getAttribute('data-island-home-anchor'),coordinate);
  assert.equal(await field.getAttribute('data-island-position'),x+','+(z+1));
  assert.deepEqual(errors,[]);
  console.log('PASS',view.width+'x'+view.height,'single shared island, selected tent plot, real spawn, and reload');
  await press(button('島のタイトルへ'));
  await page.locator('[data-island-phase=title]').waitFor();
  const legacy=await page.evaluate(seed=>window.stageLegacyStart(seed),['sunrise-mile','ribbon-river','clover-shores'][i]);
  await enter();
  await press(button('はじめから'));
  await press(page.locator('[data-island-tent-option]').nth(7));
  await press(button('島へ出発'));
  await page.getByRole('alert').filter({hasText:'置き換え'}).waitFor();
  await press(button('タイトルへ'));
  await press(page.getByRole('button',{name:/つづきから/}));
  await field.waitFor();
  const old=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  assert.deepEqual({seed:old.seed,homeSite:old.homeSite,position:old.position,coins:old.coins,wood:old.inventory.wood},legacy,
   'Cancelling a confirmed start prompt never replaces an older island or its tent, inventory or position');
  assert.equal(await scene.getAttribute('data-island-home-anchor'),legacy.homeSite.x+','+legacy.homeSite.z);
  await press(button('島のタイトルへ'));
  await page.locator('[data-island-phase=title]').waitFor();
  await press(button('練習の島'));
  const practice=page.locator('[data-island-tent-option]').nth(1);
  const practiceSite=await practice.getAttribute('data-island-tent-option');
  await press(practice);await press(button('島へ出発'));await field.waitFor();
  assert.equal(await scene.getAttribute('data-island-home-anchor'),practiceSite,'Practice uses the same starting picker');
  const [px,pz]=practiceSite.split(',').map(Number);
  assert.equal(await field.getAttribute('data-island-position'),px+','+(pz+1));
  const slots=await page.evaluate(()=>[JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state,JSON.parse(localStorage.getItem('gakuro-island-save-v1:play')).state]);
  assert.deepEqual({seed:slots[1].seed,mode:slots[1].mode,homeSite:slots[1].homeSite},{seed:'ribbon-river',mode:'play',homeSite:{x:px,z:pz}});
  assert.deepEqual({seed:slots[0].seed,homeSite:slots[0].homeSite,position:slots[0].position,coins:slots[0].coins,wood:slots[0].inventory.wood},legacy,
   'Practice must not modify the real island');
  console.log('PASS',view.width+'x'+view.height,legacy.seed,'kept legacy position and tent after cancel; Practice uses the shared map');
  for(const id of ['board','mail']){
   const sheet=page.locator('.island-sheet');
   if(await sheet.isVisible())await press(sheet.locator('header button').first());
   await press(button('島のタイトルへ'));
   await page.locator('[data-island-phase=title]').waitFor();
   // An active field may autosave while navigating, so stage only after leaving.
   await page.evaluate(id=>window.stageFieldStation(id),id);
   await enter();await press(page.getByRole('button',{name:/つづきから/}));await field.waitFor();
   const scene=page.locator('[data-island-scene]');
   const board=await scene.getAttribute('data-island-board-location'),mail=await scene.getAttribute('data-island-mail-location');
   assert(board&&mail&&board!==mail);
   const pos=await field.getAttribute('data-island-position');
   assert.equal(pos,id==='board'?board:mail);
   if(process.env.ISLAND_STATION_SHOTS==='1')await page.screenshot({path:join(out,id+'-outdoor-'+i+'.png')});
   const entry=page.locator(id==='board'?'[data-island-learning-board-open]':'[data-island-mailbox-entry]');
   const operation=page.locator(id==='board'?'[data-island-learning-board]':'.island-mailbox');
   await entry.waitFor();if(i)await press(entry);else await page.keyboard.press('e');
   await operation.waitFor();
   assert.equal(await field.getAttribute('data-island-position'),pos);
   assert.equal(await page.locator('[data-island-guide-hall]').count(),0,'station opens directly, not through hall');
   assert.deepEqual(errors,[]);
   console.log('PASS',view.width+'x'+view.height,id,'separate position, action, and kept outdoors');
  }
  await ctx.close();
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
