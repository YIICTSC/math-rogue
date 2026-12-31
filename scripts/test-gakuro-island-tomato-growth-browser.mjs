import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const errors=[], requests=[];
const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'island-tomato-growth-'));await mkdir(output,{recursive:true});
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'farm-scene',configureServer(s){s.middlewares.use('/farm-test',async(req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/farm-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
 });}}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const specs=[
  {lang:'ja',w:1280,h:800,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,tend:'畑をみる',water:'水をやる',harvest:'収穫する',labels:['種','芽','熟した実'],close:'閉じる',quality:'missing'},
  {lang:'en',w:390,h:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,tend:'Tend plot',water:'Water crop',harvest:'Harvest',labels:['Seed','Sprout','Ripe fruit'],close:'Close growth guide',quality:'low'},
  {lang:'hi',w:844,h:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,tend:'はたけを みる',water:'みずを やる',harvest:'しゅうかく する',labels:['たね','め','じゅくした み'],close:'とじる',quality:'2d'},
 ];
 for(const spec of specs.filter(s=>!process.env.ISLAND_TOMATO_CASE||s.lang===process.env.ISLAND_TOMATO_CASE)){
  const touch=spec.lang!=='ja',context=await browser.newContext({viewport:{width:spec.w,height:spec.h},hasTouch:touch,locale:spec.lang==='en'?'en-US':'ja-JP'});
  try{
   if(spec.quality==='2d')await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:get.call(this,type,...args);};
   });
   if(spec.quality==='missing')await context.route('**/farm/farm-crop-planted.glb',r=>r.fulfill({status:404,body:'QA missing'}));
   const page=await context.newPage(),seen=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(r.url().includes('/models/gakuro-island/farm/'))seen.push(r.url());});
   page.setDefaultTimeout(40000);
   const url='http://127.0.0.1:'+vite.httpServer.address().port+'/farm-test?lang='+spec.lang;
   await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
   await page.goto(url);const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');await card.waitFor();
   const key='gakuro-island-save-v1';
   await page.evaluate(async({key,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const {farmPlots}=await import('/src/mini-games/gakuro-island/farm.ts');
    const s=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
    const world=e.getIsland(s.seed);
    for(const f of farmPlots(s)){
     const target=world.tiles.find(tile=>Math.abs(tile.x-f.x)+Math.abs(tile.z-f.z)<=1&&e.canWalk(world,tile));
     if(target){s.position={x:target.x,z:target.z};break;}
    }
    s.inventory.tomatoSeed=1;s.inventory.carrotSeed=1;s.inventory.wateringCan=1;s.energy=15;
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
   },{key,low:spec.quality==='low'});
   await page.reload();await card.waitFor();
   const act=(button)=>touch?button.tap():button.click();
   const btn=(root,name)=>root.getByRole('button',{name,exact:typeof name==='string'});
   await act(card);
   const selector=page.locator('[data-island-problem-entry]');
   await act(btn(selector,spec.math));await act(btn(selector,spec.unit).first());await act(btn(selector,spec.start));await act(btn(page,spec.resume));
   if(spec.quality==='2d')await page.locator('[data-island-renderer="2d"]').waitFor();
   if(spec.quality==='missing')await page.locator('[data-island-renderer="webgl"]').waitFor();
   // Context actions are now grouped behind a native disclosure when the
   // farm competes with other nearby actions. Use the visible control rather
   // than invoking a hidden action. Keeping the button attached also proves
   // proximity: this is not a remote farm-open fallback.
   const hud=page.locator('[data-island-context-actions]');
   const tend=hud.getByRole('button',{name:spec.tend,exact:true,includeHidden:true});
   await tend.waitFor({state:'attached'});
   if(!await tend.isVisible()){
    const more=hud.locator('details.island-hud-more');
    assert.equal(await more.getAttribute('open'),null);
    await act(more.locator('summary'));
    assert.equal(await more.getAttribute('open'),'');
   }
   await tend.waitFor({state:'visible'});
   await act(tend);
   const panel=page.locator('[data-island-farm-panel]'), guide=panel.locator('[data-island-tomato-growth]');
   await panel.and(page.locator('[data-farm-stage=empty]')).waitFor();assert.equal(await guide.count(),0);
   const seed404=spec.quality==='missing'?page.waitForResponse(r=>r.status()===404&&new URL(r.url()).pathname.endsWith('/farm-crop-planted.glb')):Promise.resolve();
   await act(panel.locator('[data-farm-sow=tomato]'));
   await seed404;
   const summary=guide.locator('summary');
   for(const [i,stage] of ['planted','sprout','ripe'].entries()){
    await guide.and(page.locator('[data-island-tomato-growth='+stage+']')).waitFor();
    if(spec.quality==='missing'&&i>0)await page.locator('[data-island-farm-models="1"]').waitFor();
    const read=()=>page.evaluate(key=>{
     const s=JSON.parse(localStorage.getItem(key)).state;
     return [s.position,s.inventory,s.energy,s.coins,s.farmPlants,s.farmWatered];
    },key);
    const before=await read(),requestCount=seen.length;
    assert.equal(await guide.getAttribute('open'),null);
    await act(summary);assert.equal(await guide.getAttribute('open'),'');
    const current=guide.locator('[aria-current=step]');
    assert.equal(await current.count(),1);assert.equal(await current.getAttribute('data-tomato-growth-step'),stage);
    assert.deepEqual(await guide.locator('li span').allTextContents(),spec.labels);
    assert.equal(await guide.locator('svg[aria-hidden=true]').count(),3);
    assert.equal(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'Guide must fit the panel');
    if(i===2&&process.env.QA_OUTPUT){await summary.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'tomato-growth-'+spec.lang+'.png')});}
    if(touch)await act(btn(guide,spec.close));else{await summary.focus();await page.keyboard.press('Escape');}
    assert.equal(await guide.getAttribute('open'),null);assert.equal(await summary.evaluate(e=>document.activeElement===e),true);
    assert.deepEqual(await read(),before);
    assert.equal(seen.length,requestCount,'Comparison does not request assets: '+spec.lang+' '+stage+' '+JSON.stringify(seen));
    if(spec.quality!=='missing')assert.deepEqual(seen,[]);
    if(i<2){
     if(i===1)await page.clock.setFixedTime(new Date('2026-12-05T12:00:00Z'));
     if(i===0&&process.env.ISLAND_FARM_ROBOT_PROOF==='1'&&spec.quality!=='missing'){
      const robot=panel.locator('[data-island-farm-robot]');
      const rb=name=>robot.locator('[data-farm-robot-'+name+']');
      const add=name=>act(robot.locator('[data-farm-robot-add='+name+']'));
      await act(robot.locator('summary'));await add('water');await add('ifDry');await act(rb('preview'));
      await robot.locator('[data-farm-robot-status=not-programmed]').waitFor();
      assert.deepEqual(await read(),before,'wrong order never touches the island');
      await act(rb('clear'));await add('ifDry');await add('water');await act(rb('preview'));await rb('confirm').waitFor();
      await act(rb('cancel'));assert.deepEqual(await read(),before,'cancel does not save');
      await act(rb('preview'));
      if(process.env.QA_OUTPUT){await rb('confirm').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'farm-robot-confirm-'+spec.lang+'.png')});}
      await page.evaluate(k=>{
       const set=Storage.prototype.setItem;window.restoreFarmRobotSave=()=>{Storage.prototype.setItem=set;};
       Storage.prototype.setItem=function(key,value){if(key===k&&Object.keys(JSON.parse(value).state.farmWatered).length)throw new DOMException('test quota','QuotaExceededError');return set.call(this,key,value);};
      },key);
      await act(rb('apply'));await robot.locator('[data-farm-robot-status=failed]').waitFor();assert.deepEqual(await read(),before);
      await page.evaluate(()=>window.restoreFarmRobotSave());
      await act(rb('apply'));await robot.locator('[data-farm-robot-status=saved]').waitFor();
      const after=await read();assert.equal(after[2],before[2]-1);assert.deepEqual(after.slice(0,2),before.slice(0,2));
      assert.equal(after[3],before[3]);assert.equal(Object.keys(after[5]).length,1);
      console.log('PASS real farm robot preview, cancel, save failure and one-plot watering',spec.lang);
     }else if(spec.quality==='missing'){
      const expectedModel=i===0?'farm-tomato-sprout.glb':'farm-tomato-ripe.glb';
      await Promise.all([page.waitForResponse(r=>r.ok()&&new URL(r.url()).pathname.endsWith(expectedModel)),act(btn(panel,spec.water))]);
     }else await act(btn(panel,spec.water));
    }
   }
   await act(btn(panel,spec.harvest));
   await panel.and(page.locator('[data-farm-stage=empty]')).waitFor();assert.equal(await guide.count(),0);
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state.inventory.tomato,key),1);
   await act(panel.locator('[data-farm-sow=carrot]'));
   await panel.and(page.locator('[data-farm-stage=planted]')).waitFor();assert.equal(await guide.count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',spec.lang,spec.quality,'real entry, empty, tomato seed to harvest, other crop, isolation');
  } finally {await context.close();}
 }
} finally {await browser?.close();await vite.close();}
