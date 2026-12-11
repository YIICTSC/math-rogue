import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-resident-map-'));
await mkdir(output,{recursive:true});
const cases=[
 {lang:'ja',w:568,h:320,math:'計算',unit:/1(?:けた|ケタ)のたし算/,ready:'この条件で開始',resume:/つづきから/,notes:'アイランドノート',roster:'住民の名簿',map:'島の地図',back:'住民の名簿に戻る',find:/を地図で探す$/},
 {lang:'en',w:390,h:844,math:'Math',unit:/Math G1: Addition and Subtraction/,ready:'Start with These Settings',resume:/Continue/,notes:'Island notebook',roster:'Residents',map:'Island map',back:'Back to residents',find:/^Find .+ on the map$/},
];
let server,browser;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-resident-map',configureServer(s){s.middlewares.use('/island-resident-map',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-resident-map','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--renderer-process-limit=1','--num-raster-threads=1']});
 for(const q of cases.filter(c=>!process.env.ISLAND_RESIDENT_MAP_CASE||c.lang===process.env.ISLAND_RESIDENT_MAP_CASE)){
  const page=await browser.newPage({viewport:{width:q.w,height:q.h},hasTouch:true,locale:q.lang==='ja'?'ja-JP':'en-US',timezoneId:'Asia/Tokyo'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
  try{
   const t=Date.parse('2026-06-04T09:00:00+09:00');
   await page.clock.setFixedTime(t);
   await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/island-resident-map?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async t=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const d=await import('/src/mini-games/gakuro-island/residentErrands.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},t);
    const t2=t+9*3600000;
    const sameActive=e.getResidents(e.tickIsland(s,t2));
    const list=e.getResidents(s);
    for(const start of list.slice(45)){
     const next=sameActive.find(p=>p.id===start.id);
     if(!next||next.x===start.x&&next.z===start.z)continue;
     const pending=d.acceptResidentErrand({...s,position:{x:start.x,z:start.z}},start.id);
     if(pending.code!=='accepted')continue;
     const state={...pending.state,position:s.position};
     localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
     localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
     return {id:start.id,initial:[start.x,start.z],later:[next.x,next.z],t2};
    }
    throw Error('Could not find a late resident with a changing location and valid errand');
   },t);
   const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=page.locator('[data-island-problem-entry]');
   await b(q.math,entry).click();await b(q.unit,entry).click();await b(q.ready,entry).click();await b(q.resume).click();
   const field=page.locator('[data-island-phase=field]');await field.waitFor();
   const saved=()=>page.evaluate(()=>{const {clockMinutes,...rest}=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;return rest;});
   const baseline=await saved(),position=await field.getAttribute('data-island-position');
   await b(q.notes).tap();await b(q.roster).tap();
   const finder=page.locator('[data-island-resident-locate='+fixture.id+']');
   assert.equal(await page.locator('[data-island-resident-locate]').count(),60);
   assert.match((await finder.getAttribute('aria-label'))??'',q.find);
   assert.match(await finder.locator('..').textContent(),q.lang==='ja'?/おつかい中/:/Errand active/);
   await finder.focus();await page.keyboard.press('Enter');
   const summary=page.locator('[data-island-resident-map-summary='+fixture.id+']'),dialog=page.getByRole('dialog',{name:q.map,exact:true});
   await summary.waitFor();assert(await summary.evaluate(node=>document.activeElement===node),'map summary receives focus');
   const map=dialog.locator('canvas.island-map');
   const bounds=await map.boundingBox();
   assert(bounds&&bounds.y>=0&&bounds.y+bounds.height<=q.h,'selected resident map remains visible without scrolling: '+JSON.stringify(bounds));
   const assertMarker=async point=>{
    const markers=map.and(page.locator('[data-island-resident-map-tile="'+point.join(',')+'"]'));
    await markers.waitFor();
    assert((await summary.textContent()).includes((point[0]+1)+', '+(point[1]+1)));
    await page.waitForFunction(()=>{const canvas=document.querySelector('canvas[data-island-resident-map-tile]');const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
     // No native map terrain marker uses the resident diamond's purple.
     for(let n=0;n<pixels.length;n+=4)if(pixels[n]===90&&pixels[n+1]===56&&pixels[n+2]===136)return true;
     return false;
    });
   };
   await assertMarker(fixture.initial);
   await page.clock.setFixedTime(fixture.t2);
   await assertMarker(fixture.later);
   if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'island-locate-resident-'+q.lang+'.png'),timeout:15000});
   const back=b(q.back,summary);await back.focus();await page.keyboard.press('Enter');
   await finder.waitFor();assert(await finder.evaluate(node=>document.activeElement===node),'original roster row regains focus');
   await b(q.map,page.getByRole('dialog',{name:q.roster,exact:true})).tap();assert.equal(await page.locator('[data-island-resident-map-tile]').count(),0,'reopening normal map clears its last target');
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   assert.equal(await field.getAttribute('data-island-position'),position);
   assert.deepEqual(await saved(),baseline,'map lookups preserve saves, rewards and play days');
   assert.deepEqual(errors,[]);
   console.log('PASS resident map',q.lang,q.w,q.h,'60 residents, accepted late errand, current tile update + drawn marker, return focus, no save change',fixture);
  }finally{await page.close();}
 }
}finally{await browser?.close();await server?.close();}
