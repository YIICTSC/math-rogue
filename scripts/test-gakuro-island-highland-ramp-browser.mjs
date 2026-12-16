import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_RAMP_2D==='1',stairs=process.env.ISLAND_STAIRS==='1';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:fallback?{width:844,height:390}:{width:390,height:844},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const activate=l=>fallback?l.tap():l.click();
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 const fixture=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const h=await import('/src/mini-games/gakuro-island/islandHighlandEdit.ts');
  const r=await import('/src/mini-games/gakuro-island/islandHighlandRampEdit.ts');
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  for(const seed of ['bridge-save-6','sunrise-mile','bridge-save-8']){
    const world=e.getIsland(seed),state=e.createIsland({seed,name:'こもれび島',playerName:'旅人',mode:'real'});
    for(const foot of world.tiles){
      if(foot.terrain!=='grass')continue;
      for(const [direction,[dx,dz]] of dirs.entries()){
        const ramp={x:foot.x+dx,z:foot.z+dz},high={x:ramp.x+dx,z:ramp.z+dz};
        const raised=h.applyIslandHighlandEdit({...state,position:ramp},{kind:'raise',point:high});
        if(raised.code!=='raised')continue;
        const setup={...raised.state,position:{x:foot.x,z:foot.z},energy:20};
        if(r.applyIslandHighlandRampEdit(setup,{kind:'place',point:ramp,uphill:{dx,dz}}).code!=='placed')continue;
        localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(setup));
        localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
        return {foot:setup.position,ramp,high,direction,dx,dz};
      }
    }
  }
  return null;
 });
 assert(fixture);
 await page.reload();
 const choose=async()=>{
   await card.click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await page.getByRole('button',{name:/つづきから/}).click();
 };
 const field=page.locator('[data-island-phase=field]'),scene=page.locator('[data-island-scene]');
 const pos=()=>field.getAttribute('data-island-position');
 const rise=()=>field.getAttribute('data-island-surface-rise').then(Number);
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const key=p=>p.x+','+p.z;
 const open=async()=>{await button('島の地図').click();await page.locator('[data-open-island-highlands]').click();};
 const close=()=>button('閉じる').click();
 const build=page.locator('[data-ramp-choice="'+fixture.direction+'"]'),confirm=page.locator('[data-ramp-confirm]');
 const panel=page.locator('[data-island-ramp-panel]');
 const uphill=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][fixture.direction];
 const down=['ArrowDown','ArrowLeft','ArrowUp','ArrowRight'][fixture.direction];
 const side=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'][fixture.direction];
 const downHold=['s','a','w','d'][fixture.direction],upHold=['w','d','s','a'][fixture.direction];
 const press=k=>page.keyboard.press(k);
 const status=label=>page.getByRole('status').filter({hasText:label}).waitFor();
 const save=()=>page.evaluate(async()=>{const e=await import('/src/mini-games/gakuro-island/engine.ts');return e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));});
 const overlayAttr=()=>fallback?scene.locator('canvas').getAttribute('data-island-highland-ramp-2d'):scene.locator('.gi-scene-host').getAttribute('data-island-highland-ramp');
 await choose();await field.waitFor();
 await page.waitForFunction(mode=>document.querySelector('[data-island-scene]')?.getAttribute('data-island-renderer')===mode,fallback?'2d':'webgl',{timeout:15000});
 await open();if(stairs)await activate(panel.locator('[data-ramp-style=stairs]'));
 await activate(build);assert(await confirm.isEnabled());
 assert.equal(await page.locator('[data-island-access-preview]').getAttribute('data-island-access-preview'),stairs?'stairs':'slope');
 await panel.getByRole('button',{name:'キャンセル',exact:true}).click();assert.equal(await page.locator('[data-island-access-preview]').count(),0);assert.equal(await energy(),20);assert.equal((await save()).highlandRamp,undefined);
 await activate(build);
 await page.evaluate(()=>{const set=Storage.prototype.setItem;window.restoreRampSave=()=>{Storage.prototype.setItem=set;};
  Storage.prototype.setItem=function(k,v){if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.highlandRamp)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};});
 await activate(confirm);await status(stairs?'階段は変更していません':'坂は変更していません');assert.equal(await energy(),20);assert.equal((await save()).highlandRamp,undefined);
 await page.evaluate(()=>window.restoreRampSave());await activate(confirm);await status(stairs?'高台へ登る階段を作りました':'高台へ登る坂をかけました');
 assert.equal(await energy(),19);
 const expected={...fixture.ramp,dx:fixture.dx,dz:fixture.dz,...(stairs?{style:'stairs'}:{})};
 assert.deepEqual((await save()).highlandRamp,expected);
 const undo=panel.locator('[data-ramp-undo]'),redo=panel.locator('[data-ramp-redo]');
 await activate(undo);await status('坂・階段の工事を1つ元に戻しました');assert.equal(await energy(),20);assert.equal((await save()).highlandRamp,undefined);
 if(stairs){
  await page.evaluate(()=>{const set=Storage.prototype.setItem;window.restoreRampSave=()=>{Storage.prototype.setItem=set;};
   Storage.prototype.setItem=function(k,v){if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.highlandRamp)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};});
  await activate(redo);await status('階段は変更していません');assert.equal(await energy(),20);assert.equal((await save()).highlandRamp,undefined);
  assert(await redo.isEnabled());await page.evaluate(()=>window.restoreRampSave());
 }
 await activate(redo);await status('坂・階段の工事を1つやり直しました');assert.equal(await energy(),19);assert.deepEqual((await save()).highlandRamp,expected);
 if(stairs)await page.screenshot({path:join(output,'stairs-map-controls.png')});
 await close();
 assert((await overlayAttr())!==null,'ramp becomes visible in the actual scene');
 await page.waitForFunction(style=>document.querySelector('[data-island-highland-access-style]')?.getAttribute('data-island-highland-access-style')===style,stairs?'stairs':'slope');
 await press(uphill);assert.equal(await pos(),key(fixture.ramp));assert.equal(await rise(),.3);
 await press(side);assert.equal(await pos(),key(fixture.ramp));assert.equal(await rise(),.3);
 await press(uphill);assert.equal(await pos(),key(fixture.high));assert.equal(await rise(),.6);
 await page.screenshot({path:join(output,stairs?'stairs-summit.png':'ramp-summit.png')});
 await page.reload();await choose();await field.waitFor();assert.equal(await pos(),key(fixture.high));assert.equal(await rise(),.6);
 await open();assert.equal(await undo.isEnabled(),false);assert.equal(await redo.isEnabled(),false);
 await page.locator('[data-ramp-choice=remove]').click();assert.equal(await confirm.isEnabled(),false);await close();
 await page.keyboard.down(downHold);
 await page.waitForFunction(p=>document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-position')===p,key(fixture.foot),{timeout:10000});
 await page.keyboard.up(downHold);assert.equal(await rise(),0);
 await page.keyboard.down(upHold);
 await page.waitForFunction(p=>document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-position')===p,key(fixture.high),{timeout:10000});
 await page.keyboard.up(upHold);assert.equal(await rise(),.6);
 await press(down);await press(down);assert.equal(await pos(),key(fixture.foot));await open();await page.locator('[data-ramp-choice=remove]').click();
 await activate(confirm);await status(stairs?'階段を撤去しました':'坂を撤去しました');await close();assert.equal(await energy(),18);assert.equal((await save()).highlandRamp,undefined);
 assert.equal(await overlayAttr(),null);await press(uphill);await press(uphill);assert.equal(await pos(),key(fixture.ramp));
 assert.deepEqual(errors,[]);
 console.log('PASS Island '+(stairs?'stairs':'ramp')+': real placement/rejection, graphics, undo/redo and failed save, .3/.6 elevation, key and continuous walking, sides, reload, refusal from summit and removal. '+output);
}finally{await browser?.close();await vite?.close();}
