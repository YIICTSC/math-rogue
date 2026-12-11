import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-furniture-'));
const twoD=process.env.ISLAND_FURNITURE_2D==='1';
const mode=twoD?'2d':'webgl';
await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite-'+mode),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'outdoor-furniture-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1',...twoD?['--disable-webgl']:[]]});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const context=await browser.newContext({viewport:twoD?{width:844,height:390}:{width:390,height:844},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await context.route('**/*',r=>r.request().url().startsWith(url.split('/island-test')[0])?r.continue():r.abort());
 const errors=[],responses=[];
 const day=Date.UTC(2026,6,1,3),night=day+10*3600000;
 let page,field,scene,editor,confirm,undo,redo,near;
 const openPage=async time=>{
  // Close the active renderer instead of reloading a live software-WebGL tab.
  // The same context retains the real localStorage save across fresh documents.
  await page?.close();
  page=await context.newPage();
  page.on('response',resp=>{if(/island-outdoor-(cedar-bench|round-lantern)\.glb$/.test(resp.url()))responses.push([resp.url().split('/').at(-1),resp.status()]);});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(35000);
  await page.clock.setFixedTime(time);
  await page.goto(url,{waitUntil:'commit'});
  field=page.locator('[data-island-phase=field]');scene=page.locator('[data-island-scene]');
  editor=page.getByRole('dialog',{name:'屋外設備'});
  confirm=editor.locator('[data-outdoor-confirm]');undo=editor.locator('[data-outdoor-undo]');redo=editor.locator('[data-outdoor-redo]');
  near=page.locator('[data-island-lantern-toggle]');
 };
 await openPage(day);
 const fixture=await page.evaluate(async t=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const {applyIslandOutdoorEdit:edit}=await import('/src/mini-games/gakuro-island/islandOutdoorEdit.ts');
  const initial=e.createIsland({seed:'bridge-save-6',name:'こもれび島',playerName:'旅人',mode:'real'},t);
  const world=e.getIsland(initial.seed),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  const base={...initial,coins:21,energy:20,fishLog:{suzuki:2},inventory:{...initial.inventory,wood:8,stone:9,bench:1,lantern:1}};
  const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
  function find(state,center,kind){
   for(const p of world.tiles){
    if(p.terrain!=='grass'||dist(center,p)<3)continue;
    for(const [dx,dz] of dirs){
     const result=edit({...state,position:{x:p.x+dx,z:p.z+dz}},{kind:'place',point:p,fixture:kind});
     if(result.code==='placed')return {result,p};
    }
   }
  }
  for(const center of world.tiles){
   if(!e.canWalk(world,center))continue;
   for(const [a,[ax,az]] of dirs.entries()){
    const bench={x:center.x+ax,z:center.z+az};
    const work={...base,position:{x:center.x,z:center.z}};
    const placed=edit(work,{kind:'place',point:bench,fixture:'outdoor-bench'});
    if(placed.code!=='placed')continue;
    for(const [b,[bx,bz]] of dirs.entries()){
     const lamp={x:center.x+bx,z:center.z+bz};
     if(edit(placed.state,{kind:'place',point:lamp,fixture:'outdoor-lantern'}).code!=='placed')continue;
     const elsewhere=find(work,center,'outdoor-lantern');if(!elsewhere)continue;
     const fence=find(elsewhere.result.state,center,'low-fence');if(!fence)continue;
     const further=dirs.findIndex(([dx,dz],i)=>i!==a&&i!==b&&e.canStepIslandSurface(work,center,{x:center.x+dx,z:center.z+dz})&&dist({x:center.x+dx,z:center.z+dz},elsewhere.p)>1);
     if(further<0)continue;
     const initialFixtures=fence.result.state.outdoorFixtures.map(p=>p.fixture==='outdoor-lantern'?{...p,lit:true}:p);
     const ready={...work,outdoorFixtures:initialFixtures};
     if(edit(ready,{kind:'place',point:bench,fixture:'outdoor-bench'}).code!=='placed'||
        edit(ready,{kind:'place',point:lamp,fixture:'outdoor-lantern'}).code!=='placed')continue;
     localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(ready));
     localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
     return {a,b,bench,lamp,center:{x:center.x,z:center.z},initialFixtures,further};
    }
   }
  }
  return null;
 },day);
 assert(fixture);
 await openPage(day);
 const button=name=>page.getByRole('button',{name,exact:true});
 const choose=async()=>{
  await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
  const entry=page.locator('[data-island-problem-entry]');
  await entry.getByRole('button',{name:'計算',exact:true}).click();
  await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
  await page.getByRole('button',{name:/つづきから/}).dispatchEvent('click');
 };
 const open=async()=>{await button('島の地図').click();await page.locator('[data-open-island-outdoor]').click();};
 const observe=async(name,loc)=>{try{await loc.click();}catch(e){
    const timer=new Promise(r=>setTimeout(()=>r({error:'renderer-call-timeout'}),6000));
    const evidence=await Promise.race([timer,loc.evaluate(async el=>{
      const rect=el.getBoundingClientRect(),r=el.closest('[data-island-outdoor-editor]')?.getBoundingClientRect();
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2,hit=document.elementFromPoint(x,y);
      const out={rect:{x,y,w:rect.width,h:rect.height},viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],el:el.outerHTML,
       hit:hit?.outerHTML.slice(0,420),within:el.contains(hit),visible:document.visibilityState,renderer:document.querySelector('[data-island-scene]')?.getAttribute('data-island-renderer'),frames:[]};
      await new Promise(resolve=>{let prev=performance.now(),left=9;function frame(t){out.frames.push(t-prev);prev=t;if(--left)requestAnimationFrame(frame);else resolve();}setTimeout(resolve,2500);requestAnimationFrame(frame);});
      return out;
    }).catch(e=>({error:e.message}))]);console.error('ACTION_DIAGNOSTIC '+name+' '+JSON.stringify(evidence));throw e;
   }};
 const selectTile=n=>editor.locator('[data-outdoor-tile="'+n+'"]').click();
 const tool=name=>editor.locator('[data-outdoor-tool="'+name+'"]');
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
 const row=(s,p)=>s.outdoorFixtures?.find(o=>o.x===p.x&&o.z===p.z);
 const notice=text=>page.getByRole('status').filter({hasText:text}).waitFor();
 const assertSave=async(energy,wood,stone)=>{
  const s=await save();assert.deepEqual([s.energy,s.inventory.wood,s.inventory.stone,s.inventory.bench,s.inventory.lantern,s.coins,s.fishLog.suzuki],[energy,wood,stone,1,1,21,2]);
  for(const init of fixture.initialFixtures)assert.deepEqual(row(s,init),init);
  assert.equal(Number(await field.getAttribute('data-island-energy')),energy);
  return s;
 };
 // Captures are optional evidence; software WebGL readback can stall even
 // after the application assertions passed. Keep the CI smoke independent.
 const snap=async name=>{
  if(!process.env.QA_OUTPUT)return;
  try{await page.screenshot({path:join(output,'outdoor-furniture-'+mode+'-'+name+'.png'),timeout:9000});}
  catch(error){console.warn('Optional screenshot '+name+': '+error.message.split('\n')[0]);}
 };
 await choose();await field.waitFor();
 await page.locator('[data-island-scene][data-island-renderer="'+mode+'"]').waitFor();
 await scene.locator('canvas').waitFor();
 await assertSave(20,8,9);assert.equal(await near.count(),0);
 await open();assert.equal(await undo.isEnabled(),false);
 await selectTile(fixture.a);await tool('outdoor-bench').click();
 assert(await editor.getByText(/木材 8\/3 · 石 9\/1 · エネルギー 20\/1/).count());
 await editor.getByRole('button',{name:'キャンセル',exact:true}).click();
 await assertSave(20,8,9);
 await selectTile(fixture.a);await tool('outdoor-bench').click();await confirm.click();
 await notice('設備を設置しました');
 assert.equal(row(await assertSave(19,5,8),fixture.bench).fixture,'outdoor-bench');
 await selectTile(fixture.a);assert.equal(await tool('toggle-light').count(),0);
 await observe('close',button('閉じる'));
 const arrows=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
 await page.keyboard.press(arrows[fixture.a]);assert.equal(await field.getAttribute('data-island-position'),fixture.center.x+','+fixture.center.z);
 assert.equal(await near.count(),0);

 await open();await selectTile(fixture.b);await tool('outdoor-lantern').click();
 assert(await editor.getByText(/木材 5\/1 · 石 8\/2 · エネルギー 19\/1/).count());
 await confirm.click();await notice('設備を設置しました');
 assert.equal(row(await assertSave(18,4,6),fixture.lamp).lit,undefined);
 if(twoD)await scene.locator('[data-island-outdoor-2d="4"]').waitFor();
 else await scene.locator('[data-island-outdoor-ready*="outdoor-bench"][data-island-outdoor-ready*="outdoor-lantern"]').waitFor();
 await selectTile(fixture.b);await tool('toggle-light').click();
 if(process.env.ISLAND_LANTERN_PROGRAM_PROOF==='1'){
  const prog=editor.locator('[data-lantern-program]');
  await prog.locator('summary').click();await prog.locator('[data-lantern-add=ifNight]').click();await prog.locator('[data-lantern-add=turnOn]').click();
  await prog.locator('[data-lantern-preview]').click();
  await prog.locator('[data-lantern-program-result=daylight]').waitFor();
  assert.equal(row(await assertSave(18,4,6),fixture.lamp).lit,undefined);
  await prog.locator('summary').click();
 }
 await editor.getByText(/消灯中\s*→\s*点灯中/).waitFor();
 assert(await editor.getByText(/木材 4\/0 · 石 6\/0 · エネルギー 18\/0/).count());
 await snap('preview');
 await page.evaluate(()=>{
  const orig=Storage.prototype.setItem;window.restoreFurnitureSave=()=>Storage.prototype.setItem=orig;
  Storage.prototype.setItem=function(k,v){
   if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.outdoorFixtures?.filter(p=>p.lit).length>1)throw new DOMException('QA','QuotaExceededError');
   return orig.call(this,k,v);
  };
 });
 await confirm.click();await notice('設備は変更していません');
 assert.equal(await editor.locator('[data-outdoor-lantern-state]').getAttribute('data-outdoor-lantern-state'),'off');
 assert.equal(row(await assertSave(18,4,6),fixture.lamp).lit,undefined);
 await page.evaluate(()=>window.restoreFurnitureSave());
 await confirm.click();await notice('ランタンをつけました');
 assert.equal(row(await assertSave(18,4,6),fixture.lamp).lit,true);
 assert.equal(await redo.isEnabled(),false);assert.equal(await editor.locator('[data-outdoor-lantern-state]').getAttribute('data-outdoor-lantern-state'),'on');
 await tool('rotate').click();await confirm.click();await notice('90°回しました');
 assert.equal(row(await assertSave(17,4,6),fixture.lamp).rotation,1);
 await observe('close',button('閉じる'));
 assert.equal(await near.getAttribute('data-island-lantern-toggle'),'on');
 await near.click();await notice('ランタンを消しました');
 assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,undefined);
 await page.keyboard.press(arrows[fixture.further]);await near.waitFor({state:'hidden'});
 await page.keyboard.press(arrows[(fixture.further+2)%4]);await near.waitFor();
 await open();
 await undo.click();await notice('元に戻しました');
 assert.deepEqual([row(await assertSave(18,4,6),fixture.lamp).rotation,row(await save(),fixture.lamp).lit],[0,undefined]);
 await selectTile(fixture.b);await tool('toggle-light').click();await confirm.click();await notice('ランタンをつけました');
 assert.equal(await redo.isEnabled(),true);
 await observe('redo',redo);await notice('やり直しました');
 assert.deepEqual([row(await assertSave(17,4,6),fixture.lamp).rotation,row(await save(),fixture.lamp).lit],[1,true]);
 await selectTile(fixture.b);await tool('remove').click();await confirm.click();await notice('設備を撤去しました');
 assert.equal(row(await assertSave(16,4,6),fixture.lamp),undefined);
 await undo.click();await notice('元に戻しました');
 assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,true);
 await snap('restored');

 await openPage(night);await choose();await field.waitFor();
 assert.equal(await near.getAttribute('data-island-lantern-toggle'),'on');
 await page.getByText(/22:00/).waitFor();
 assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,true);
 if(!twoD)await scene.locator('[data-island-outdoor-ready*="outdoor-bench"][data-island-outdoor-ready*="outdoor-lantern"]').waitFor();
 await snap('night-on');
 await open();assert.equal(await undo.isEnabled(),false);assert.equal(await redo.isEnabled(),false);
 await observe('close',button('閉じる'));await near.click();await notice('ランタンを消しました');
 assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,undefined);
 await snap('night-switched');
 if(process.env.ISLAND_LANTERN_PROGRAM_PROOF==='1'){
  await open();await selectTile(fixture.b);
  const prog=editor.locator('[data-lantern-program]');
  await prog.locator('summary').click();await prog.locator('[data-lantern-add=ifNight]').click();await prog.locator('[data-lantern-add=turnOn]').click();
  const preview=()=>prog.locator('[data-lantern-preview]').click();
  await preview();await prog.locator('[data-lantern-cancel]').click();
  assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,undefined);
  await preview();await snap('program-preview');
  await page.evaluate(()=>{
   const set=Storage.prototype.setItem;window.restoreProgramSave=()=>{Storage.prototype.setItem=set;};
   Storage.prototype.setItem=function(k,v){
    if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.outdoorFixtures?.filter(p=>p.lit).length>1)throw new DOMException('test quota','QuotaExceededError');
    return set.call(this,k,v);
   };
  });
  await prog.locator('[data-lantern-apply]').click();await prog.locator('[data-lantern-program-result=failed]').waitFor();
  assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,undefined);
  await page.evaluate(()=>window.restoreProgramSave());
  await preview();await prog.locator('[data-lantern-apply]').click();await prog.locator('[data-lantern-program-result=saved]').waitFor();
  assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,true);await snap('program-saved');
  await observe('close',button('閉じる'));
  await near.click();await notice('ランタンを消しました');
  assert.equal(row(await assertSave(17,4,6),fixture.lamp).lit,undefined);
  console.log('PASS conditional lantern: daytime skip, cancel, no mutation on quota, night save with zero debit');
 }
 if(twoD){
  // A separate QA save starts with zero energy; leave the field before
  // adjusting this isolated fixture so its active autosave cannot overwrite it.
  await button('島のタイトルへ').click();
  await page.getByRole('button',{name:/つづきから/}).waitFor();
  await page.evaluate(()=>{
   const key='gakuro-island-save-v1',envelope=JSON.parse(localStorage.getItem(key));
   envelope.state.energy=0;localStorage.setItem(key,JSON.stringify(envelope));
  });
  await openPage(night);await choose();
  await open();await selectTile(fixture.b);await tool('toggle-light').click();
  assert.equal(await editor.getByRole('button',{name:'問題でエネルギーを回復',exact:true}).count(),0);
  assert(await editor.getByText(/エネルギー 0\/0/).count());
  assert(await confirm.isEnabled());
  await confirm.click();await notice('ランタンをつけました');
  assert.equal(row(await assertSave(0,4,6),fixture.lamp).lit,true);
  await snap('zero-energy');
 }
 assert.deepEqual(errors,[]);
 if(twoD)assert.deepEqual(responses,[]);
 else for(const asset of ['island-outdoor-cedar-bench.glb','island-outdoor-round-lantern.glb'])
  assert(responses.some(([file,status])=>file===asset&&status===200),JSON.stringify(responses));
 console.log('PASS outdoor furniture '+mode+': old save, bench/lantern build, collision, lamp preview, no debit, failed save, independent lamp, rotate/remove, undo/redo and night resume. '+output);
}finally{await browser?.close();await vite?.close();}
