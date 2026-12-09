import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.RPG_SAVE_QA||await mkdtemp(join(tmpdir(),'rpg-local-saves-'));
await mkdir(output,{recursive:true});
const vite=await createServer({appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-local-saves-fixture',configureServer(s){
  s.middlewares.use('/__local_save_fixture',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/__local_save_fixture','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-local-saves.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const q of [{mode:'workshop',w:1200,h:780},{mode:'atlas',w:390,h:844},{mode:'legacy',w:844,h:390}]){
  if(process.env.RPG_SAVE_CASE&&q.mode!==process.env.RPG_SAVE_CASE)continue;
  const mobile=q.mode!=='workshop';
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:mobile,locale:'ja-JP'});
  try{
   await context.route(/^https:\/\//,r=>r.fulfill({status:404,body:''}));
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>{errors.push(e.message);console.error(q.mode,e.message);});
   page.setDefaultTimeout(35000);
   page.on('response',r=>{if(r.status()>=500)console.error('HTTP',r.status(),new URL(r.url()).pathname);});
   page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.error('browser',m.text());});
   await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/__local_save_fixture',{waitUntil:'domcontentloaded'});
   await page.evaluate(async()=>{
    const E=await import('/src/rpg/engine.ts'), S=await import('/src/rpg/worldSave.ts'), C=await import('/src/rpg/creative.ts');
    const A=await import('/src/rpg/earthWorld/atlas.ts'), L=await import('/src/rpg/earthWorld/localWorld.ts'), T=await import('/src/rpg/earthWorld/localTerrain.ts');
    const player={id:'WARRIOR',deck:[],relics:[],currentHp:75,maxHp:75};
    const make=(name,seed,stamp)=>{const world=E.createWorld(seed,undefined,0);E.addPlayer(world,'local',name);return {version:1,savedAt:stamp,selfId:'local',world,player};};
    const normal=make('通常RPG',1,1);
    await S.writeWorldSave(normal);
    const creative=make('創造の旅人',2,2);
    C.openCreativeWorld(creative.world,creative.world.players.local);
    creative.world.voxels={edits:{'1,65,1':'brick'},revision:0,terrainVersion:2};
    await S.writeWorldSave(creative);
    const atlas=make('地球の旅人',3,3),adjacent=make('別の地球ワールド',4,4);
    for(const s of [atlas,adjacent]){
     const p=A.makeEarthProject(s===atlas?'富里の建築':'成田の建築',{lat:35.72,lon:140.3},0,'standard');
     s.world.earthProject=p;
     C.openCreativeWorld(s.world,s.world.players.local);
     s.world.voxels={edits:{'1,65,1':'brick'},revision:0,terrainVersion:2};
     s.world.earthSaveGeneration=await S.createAtlasProjectSave(s,'[]');
    }
    const count=E.WIDTH*E.HEIGHT;
    const legacy=(lat,old)=>{const save=make('旧地域の旅人',5,old?5:6);L.installLocalTerrain(save.world,{version:1,...(old?{}:{regionId:T.earthRegionId(lat,140.3)}),lat,lon:140.3,source:'standard',baseElevation:0,heights:Array(count).fill(2),features:Array(count).fill(0),buildingHeights:Array(count).fill(0)});return save;};
    const old=legacy(35.7,true),region=legacy(35.8,false);
    await S.createEarthWorldSave(old);await S.createEarthWorldSave(region);
   });
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(async()=>{
    const S=await import('/src/rpg/worldSave.ts');
    const slots=await S.listEarthAtlasProjects();
    const region=(await S.listEarthWorlds()).find(r=>r.slot!=='earth');
    const read=slot=>S.readWorldSave(slot);
    const [normal,creative,atlas,adjacent,old,otherRegion]=await Promise.all(['latest','creative',slots.find(r=>r.project.name==='富里の建築').slot,slots.find(r=>r.project.name==='成田の建築').slot,'earth',region.slot].map(read));
    window.saveProof={normal,creative,atlas,adjacent,old,region:otherRegion};
    let staleConfirmation=false;
    try{await S.deleteLocalWorldSave('creative',creative.savedAt+1);}catch{staleConfirmation=true;}
    if(!staleConfirmation||!(await read('creative')))throw Error('Deletion must not accept a stale snapshot');
   });
   await page.locator('[data-game-title=rpg]').waitFor({timeout:12000}).catch(async error=>{console.error('Fixture title',await page.locator('body').innerText().catch(()=>''));throw error;});
   const b=(name,inScope=page)=>inScope.getByRole('button',{name,exact:true});
   const act=x=>mobile?x.tap():x.click();
   const go=async()=>{
    if(q.mode==='workshop'){await act(b('クリエイトモード'));return page.locator('[data-game-title=rpg]');}
    await act(b('地球ワールド 2.0 β'));
    if(q.mode==='legacy'){await act(b('旧地域ワールドを開く'));return page.locator('.earth-library>div').filter({hasText:'35.70000, 140.30000'});}
    return page.locator('.earth-atlas-saves li').filter({hasText:'富里の建築'});
   };
   let row=await go();await act(b('再開',row));
   const chosen=page.getByTestId('selection');await chosen.waitFor();
   const resumed=JSON.parse(await chosen.innerText());
   assert.equal(resumed.name,{workshop:'創造の旅人',atlas:'地球の旅人',legacy:'旧地域の旅人'}[q.mode]);
   if(q.mode!=='legacy')assert.equal(resumed.edit,'brick');
   await act(b('Fixture: return to title'));row=await go();
   const dialog=page.locator('dialog.rpg-local-save-dialog'),del='はじめから';
   await act(b(del,row));await dialog.waitFor();
   await page.screenshot({path:join(output,q.mode+'-confirm.png')});
   if(!mobile)await page.keyboard.press('Escape');else await act(b('キャンセル',dialog));
   await dialog.waitFor({state:'detached'});assert(await b('再開',row).isVisible());
   await act(b(del,row));await act(b('削除してはじめる',dialog));await dialog.waitFor({state:'detached'});
   if(q.mode==='workshop'){await chosen.waitFor();assert.deepEqual(JSON.parse(await chosen.innerText()),{newWorld:true});}else await row.waitFor({state:'detached'});
   await page.screenshot({path:join(output,q.mode+'-after.png')});
   const outcome=await page.evaluate(async mode=>{
    const S=await import('/src/rpg/worldSave.ts');
    const p=window.saveProof;
    const atlas='earth-atlas:'+p.atlas.world.earthProject.id,adjacent='earth-atlas:'+p.adjacent.world.earthProject.id;
    const targets={workshop:['creative',p.creative],atlas:[atlas,p.atlas],legacy:['earth',p.old]};
    const [slot,old]=targets[mode];
    let protectedNormal=false;try{await S.deleteLocalWorldSave('latest',1);}catch{protectedNormal=true;}
    let stale=false;try{await S.writeWorldSave({...old,savedAt:99});}catch{stale=true;}
    const remaining=await Promise.all(['latest','creative',atlas,adjacent,'earth',S.earthSaveSlot(p.region.world.earthTerrain)].map(key=>S.readWorldSave(key)));
    const chunkKeys=await new Promise((ok,fail)=>{const open=indexedDB.open('learning-rogue-rpg-world');open.onerror=()=>fail(open.error);open.onsuccess=()=>{const db=open.result,req=db.transaction('earth-chunk-edits').objectStore('earth-chunk-edits').getAllKeys();req.onsuccess=()=>{db.close();ok(req.result)};req.onerror=()=>{db.close();fail(req.error)}}});
    return {protectedNormal,stale,deleted:!(await S.readWorldSave(slot)),seeds:remaining.map(s=>s?.world.seed??null),
     source:await S.readAtlasProjectSource(p.atlas.world.earthProject.id),
     otherSource:await S.readAtlasProjectSource(p.adjacent.world.earthProject.id),
     ownChunks:chunkKeys.filter(s=>s.startsWith(p.atlas.world.earthProject.id+':')).length,
     otherChunks:chunkKeys.filter(s=>s.startsWith(p.adjacent.world.earthProject.id+':')).length};
   },q.mode);
   const expected=[1,2,3,4,5,5];expected[{workshop:1,atlas:2,legacy:4}[q.mode]]=null;
   assert.deepEqual(outcome,{protectedNormal:true,stale:true,deleted:true,seeds:expected,source:q.mode==='atlas'?undefined:'[]',otherSource:'[]',
    ownChunks:q.mode==='atlas'?0:1,otherChunks:1});
   await page.reload({waitUntil:'domcontentloaded'});
   if(q.mode==='workshop'){await act(b('クリエイトモード'));await act(b('はじめから'));await chosen.waitFor();assert.deepEqual(JSON.parse(await chosen.innerText()),{newWorld:true});}
   else{row=await go();await row.waitFor({state:'detached'});await (q.mode==='atlas'?page.getByText('成田の建築',{exact:true}):page.getByText(/35\.80000, 140\.30000/)).waitFor();}
   assert.deepEqual(errors,[]);
   console.log('PASS',q.mode,'saved-world resume, cancellation, exact local deletion, stale-tab guard, other saves, and reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite.close();}
