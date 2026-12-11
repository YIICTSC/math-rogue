import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {build} from 'esbuild';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-field-modal-'));
await mkdir(output,{recursive:true});
let server,browser;
try{
 const dist=join(output,'build');
 await build({entryPoints:['scripts/fixtures/gakuro-island-field-tools.tsx'],bundle:true,format:'esm',outdir:dist,
  define:{'process.env.NODE_ENV':'"production"','import.meta.env':JSON.stringify({BASE_URL:'/'})},external:['/fonts/*'],
  loader:{'.png':'file','.svg':'file','.webp':'file','.ttf':'file','.woff':'file','.woff2':'file'}});
 server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/island-test'){
   res.setHeader('Content-Type','text/html');
   res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/gakuro-island-field-tools.css"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/gakuro-island-field-tools.js"></script>');return;
  }
  if(!/^[/][\w.-]+$/.test(url.pathname)){res.writeHead(404).end();return;}
  try{
   const content=await readFile(join(dist,url.pathname.slice(1)));
   if(url.pathname.endsWith('.js'))res.setHeader('Content-Type','text/javascript');
   if(url.pathname.endsWith('.css'))res.setHeader('Content-Type','text/css');
   res.end(content);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:830},hasTouch:touch,locale:'ja-JP'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(25000);
  const url='http://127.0.0.1:'+server.address().port+'/island-test';
  await page.goto(url);
  const intended=await page.evaluate(()=>{
    const {createIsland,getIsland,canWalk,writeIslandSave,ISLAND_SAVE_KEY}=window.islandFieldToolFixture.engine;
    const island=createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',mode:'real'});
    const world=getIsland(island.seed);
    const tile=world.tiles.find(p=>!world.entities.some(e=>Math.abs(e.x-p.x)+Math.abs(e.z-p.z)<=2)&&[-1,0,1].every(dx=>canWalk(world,{x:p.x+dx,z:p.z})));
    island.position={x:tile.x,z:tile.z};
    localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave(island));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return island.position.x+','+island.position.z;
  });
  await page.reload();
  const press=(locator)=>touch?locator.tap():locator.click();
  const setup=page.locator('[data-island-problem-entry]');
  await press(setup.getByRole('button',{name:'計算',exact:true}));
  await press(setup.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
  await press(setup.getByRole('button',{name:'この条件で開始',exact:true}));
  await press(page.getByRole('button',{name:/つづきから/}));
  const island=page.locator('[data-island-phase=field]'),hud=island.locator('.island-hud');
  const map=hud.getByRole('button',{name:'島の地図',exact:true}),inventory=hud.getByRole('button',{name:'アイランドノート',exact:true});
  await island.waitFor();
  assert.equal(await island.getAttribute('data-island-position'),intended);
  if(touch)await press(map);else{await map.focus();await page.keyboard.press('Enter');}
  const dialog=island.locator('.island-sheet[role=dialog]');
  await dialog.waitFor();
  const close=dialog.getByRole('button',{name:'閉じる',exact:true});
  const focused=(locator)=>locator.evaluate(el=>document.activeElement===el);
  assert(await focused(close),'focus enters at close button');
  await page.keyboard.press('Shift+Tab');
  assert(await dialog.evaluate(el=>el.contains(document.activeElement)),'Shift+Tab from first stop must wrap to the last control');
  await page.keyboard.press('Tab');
  assert(await focused(close),'Tab wraps from last control to close');
  assert(await hud.evaluate(el=>Boolean(el.closest('[inert]'))),'world and HUD are inert while Modal is open');
  const mapBackdrop=await island.locator('[data-island-scene]').evaluate(el=>Boolean(el.closest('[inert]')));
  assert(mapBackdrop,'the map scene is also inert');
  const pos=await island.getAttribute('data-island-pose');
  await page.keyboard.down('KeyD');await page.waitForTimeout(350);await page.keyboard.up('KeyD');
  await page.keyboard.press('i');await page.keyboard.press('e');await page.keyboard.press('f');
  assert.equal(await dialog.getAttribute('aria-label'),'島の地図');
  assert.equal(await island.getAttribute('data-island-pose'),pos,'background movement is blocked');
  if(touch)await press(close);else await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  assert(await focused(map),'map opener regains focus');
  await page.keyboard.down('KeyD');
  try{await page.waitForFunction(before=>document.querySelector('[data-island-phase=field]').getAttribute('data-island-pose')!==before,pos);}
  finally{await page.keyboard.up('KeyD');}
  if(touch)await press(inventory);else{await inventory.focus();await page.keyboard.press('i');}
  await dialog.waitFor();
  assert.equal(await dialog.getAttribute('aria-label'),'持ち物');
  if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'island-field-modal-'+(touch?'phone':'desktop')+'.png'),animations:'disabled'});
  const designEntry=dialog.locator('[data-island-design-open]');
  await press(designEntry);
  const design=island.locator('.island-design-sheet');
  await design.waitFor();
  await page.keyboard.press('Escape');
  await design.waitFor({state:'detached'});
  await page.waitForFunction(()=>document.activeElement.matches('[data-island-design-open]'));
  assert.equal(await dialog.getAttribute('aria-label'),'持ち物','Escape closes only the nested editor');
  const settings=dialog.getByRole('button',{name:'設定',exact:true});
  await press(settings);
  const quality=dialog.getByRole('checkbox',{name:'軽い画質にする'});
  await quality.focus();
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  assert(await focused(inventory),'opener survives notebook tab changes and Escape inside an input');
  assert.deepEqual(errors,[]);
  console.log('PASS field dialog',touch?'phone/touch':'desktop/keyboard');
  await page.close();
 }
}finally{await browser?.close();await new Promise(resolve=>server?server.close(resolve):resolve());}
