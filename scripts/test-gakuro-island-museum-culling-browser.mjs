// Use an isolated test save. No external network or real player records.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,civicScreenshot} from './fixtures/island-civic-room-proof.mjs';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'museum-cull-'));
await mkdir(out,{recursive:true});
const base=process.env.MUSEUM_CULL_BASELINE==='1',profile=process.env.MUSEUM_CULL_PROFILE;
const performanceProof=process.env.MUSEUM_CULL_INSECT_PERF==='1';
const previousInsects=process.env.MUSEUM_CULL_INSECT_UNBATCHED==='1';
const settings=profile?[profile]:['normal','low','fallback'];
assert(settings.every(p=>['normal','low','fallback'].includes(p)));
const report={commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),base,previousInsects,metrics:{}};
let browser,vite;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'museum-cull-fixture',configureServer(s){
   s.middlewares.use('/island-culling',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-culling','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  },enforce:'pre',transform(source,id){
   if(!id.endsWith('/islandMuseum3d.ts')||!performanceProof)return;
   const pose='const p=read(),station=focus(),quiet=reduced.matches;';
   assert.equal(source.split(pose).length,2);
   let code=source
    .replace(' let prev=0;',' let prev=0,previousProofPause=false;')
    .replace(pose,`const proofPause=Boolean(Reflect.get(window,'__islandMuseumProofPause'));
      if(proofPause!==previousProofPause){previousProofPause=proofPause;dirty=true;}
      const p=read(),station=focus(),quiet=proofPause||reduced.matches;`);
   if(previousInsects){
    const guard='if(insectBatchMaterial&&ownedBySpecimen){';
    assert.equal(code.split(guard).length,2,'A/B test bypasses exactly the new museum batching step');
    code=code.replace(guard,'if(false&&insectBatchMaterial&&ownedBySpecimen){');
   }
   return {code,map:null};
  }}]});
 await vite.listen();
 const origin='http://127.0.0.1:'+vite.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const quality of settings){
  const fallback=quality==='fallback',stats=report.metrics[quality]={};
  const viewport=performanceProof&&quality==='low'?{width:360,height:640}:{width:1000,height:720};
  const c=await browser.newContext({locale:'ja-JP',viewport,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
   await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await c.addInitScript(fallback=>{
    if(fallback){
     const get=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(kind,...rest){return kind.startsWith('webgl')?null:get.call(this,kind,...rest);};
     return;
    }
    window.__museumDrawSample=null;
    for(const cls of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
     if(!cls)continue;
     for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){
      const desc=Object.getOwnPropertyDescriptor(cls.prototype,name);
      if(!desc||typeof desc.value!=='function'||!desc.writable)continue;
      Object.defineProperty(cls.prototype,name,{...desc,value:function(...args){
       const sample=window.__museumDrawSample;
       if(sample&&sample.canvas===this.canvas)sample.draws++;
       return desc.value.apply(this,args);
      }});
     }
    }
   },fallback);
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(55000);
   const time=new Date('2026-12-05T11:00:00+09:00').valueOf();
   await p.clock.setFixedTime(time);await p.goto(origin+'/island-culling?lang=ja',{waitUntil:'commit'});
   const card=p.locator('[data-mini-game-id=GAKURO_ISLAND]');await card.waitFor();
   const fixture=await p.evaluate(async({time,quality})=>{
    const [e,l,f,i,s] = await Promise.all([
     import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts'),
     import('/src/mini-games/gakuro-island/fishCatalog.ts'),import('/src/mini-games/gakuro-island/insectCatalog.ts'),
     import('/src/mini-games/gakuro-island/seaCatalog.ts'),
    ]);
    const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'検収用の島',playerName:'テスト',avatar:'magic-minato'},time);
    const door=e.islandFacilityDoor(e.getIslandForState(state),'facility-museum');if(!door)throw Error('Missing museum');
    const flags=ids=>Object.fromEntries(ids.map(id=>[id,true]));
    state.position={x:door.x,z:door.z};state.fishDonations=flags(f.FISH_IDS);
    state.insectDonations=flags(i.INSECT_IDS);state.seaDonations=flags(s.SEA_IDS);
    localStorage.setItem('gakuro-island-save-v1',e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',quality==='normal'?'normal':'low');
    return {fish:{models:f.FISH_IDS.length,stations:l.MUSEUM_ROOM_STATIONS.fish.map(a=>a.id)},
     insect:{models:i.INSECT_IDS.length,stations:l.MUSEUM_ROOM_STATIONS.insect.map(a=>a.id)},
     sea:{models:s.SEA_IDS.length,stations:l.MUSEUM_ROOM_STATIONS.sea.map(a=>a.id)}};
   },{time,quality});
   await card.press('Enter');
   const pick=p.locator('[data-island-problem-entry]');
   await pick.getByRole('button',{name:'計算',exact:true}).press('Enter');await pick.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().press('Enter');
   await pick.getByRole('button',{name:/この条件で開始/}).press('Enter');await p.getByRole('button',{name:/つづきから/}).press('Enter');
   await p.locator('[data-island-facility-entry=facility-museum]').press('Enter');
   const hall=p.locator('[data-island-museum]'),gallery=hall.locator('[data-museum-renderer]'),museumCanvas=gallery.locator('canvas');
   const visible=async()=>((await gallery.getAttribute('data-museum-live-cases'))??'').split(',').filter(Boolean);
   const switchRoom=async i=>{const room=['fossil','fish','insect','sea'][i];await hall.locator('.island-museum-rooms button').nth(i).press('Enter');
    await p.locator('[data-island-museum][data-museum-room='+room+']').waitFor();
    if(!fallback)await p.waitForFunction(models=>Number(document.querySelector('[data-museum-renderer]')?.dataset.islandMuseumModels)===models,fixture[room].models);
   };
   const move=async(x,z,dx,dz,key,tolerance=.14)=>{
    const stop=await armCivicStop(p,{attr:'data-museum-position',x,z,dx,dz,key,tolerance,axisTolerance:.07,touch:false});
    await p.keyboard.down(key);try{await stop();}finally{await p.keyboard.up(key);}
   };
   const sample=label=>p.evaluate(label=>new Promise((resolve,reject)=>{
    const host=document.querySelector('[data-museum-renderer]');
    const canvas=host?.querySelector('canvas');
    if(!canvas){reject(new Error('No WebGL canvas'));return;}
    const state=window.__museumDrawSample={canvas,draws:0},start=performance.now();
    let lastDraws=0,lastFrame=0,frames=0;
    const intervals=[];
    const next=now=>{
     if(state.draws>lastDraws){if(lastFrame)intervals.push(now-lastFrame);lastFrame=now;lastDraws=state.draws;frames++;}
     if(now-start<1200){requestAnimationFrame(next);return;}
     window.__museumDrawSample=null;
     intervals.sort((a,b)=>a-b);
     resolve({label,draws:state.draws,frames,drawsPerFrame:frames?+(state.draws/frames).toFixed(1):null,
      p95GalleryMs:intervals.length?intervals[Math.ceil(intervals.length*.95)-1]:null,
      cases:host.dataset.museumLiveCases??null,modelCount:Number(host.dataset.islandMuseumModels),
      protagonist:host.dataset.islandRoomAvatarStyle??null});
    };
    requestAnimationFrame(next);
   }),label);
   const cases=performanceProof?[['insect',2,'rocks']]:[['fish',1,'freshwater'],['insect',2,'rocks']];
   for(const [room,n,closeId] of cases){
    await switchRoom(n);
    if(fallback){
     await hall.locator('svg[role=img]').first().waitFor();
     assert.equal(await museumCanvas.count(),0);
     assert.equal(await hall.locator('[data-museum-exhibit][data-placed=true]').count(),fixture[room].models);
     continue;
    }
    await museumCanvas.waitFor();await p.waitForTimeout(180);
    const entry=await sample(room+' entry');stats[room]={entry};
    if(performanceProof&&room==='insect'){
     // Capture equal entry position, camera and the same reduced-motion pose.
     assert.equal(await hall.getAttribute('data-museum-position'),'4.000,6.000');
     await p.evaluate(()=>Reflect.set(window,'__islandMuseumProofPause',true));
     await p.waitForFunction(()=>document.querySelector('[data-museum-renderer]')?.dataset.museumMotionState==='reduced');
     await civicScreenshot(c,p,out,'insects-entry-'+quality);
     await p.evaluate(()=>Reflect.set(window,'__islandMuseumProofPause',false));
     // The entry may see only perched/hidden specimens. Both natural render
     // states are valid; do not require a flyer before we walk further in.
     await p.waitForFunction(()=>['active','still'].includes(document.querySelector('[data-museum-renderer]')?.dataset.museumMotionState??''));
    }
    if(!base){
     assert(entry.cases&&!entry.cases.split(',').includes(closeId),'Far case must not be active at entry: '+room);
     assert(entry.cases.split(',').length<fixture[room].stations.length);
    }
    // Approach via today's public aisles. The old x=3 northbound route hits
    // connected-river (x=3.15,z=4.30); x=4 is the unobstructed middle.
    if(room==='fish'){
     for(let i=0;i<3;i++)await p.keyboard.press('ArrowUp');
     await p.keyboard.press('ArrowLeft');
     assert.equal(await hall.getAttribute('data-museum-position'),'3.000,3.000');
    }else{
     // Go above the entrance displays, then walk the passage between
     // the left wall displays and the center-left insect shelves.
     await p.keyboard.press('ArrowUp');
     // The target band is wider than the maximum one-frame walk increment.
     await move(2.15,5,-1,0,'KeyA',.06);
     await move(2.15,3.04,0,-1,'KeyW');
    }
    if(!base)await p.waitForFunction(id=>(document.querySelector('[data-museum-renderer]')?.dataset.museumLiveCases??'').split(',').includes(id),closeId);
    stats[room].near=await sample(room+' walking near');
    if(!base)assert(stats[room].near.cases.split(',').length<fixture[room].stations.length,'Opposite cases stay reduced during a walk-up: '+room);
    if(room==='insect'&&performanceProof){
     await hall.locator('[data-museum-watch-open]').press('Enter');
     await p.waitForFunction(()=>{const id=document.querySelector('[data-museum-renderer]')?.dataset.museumFocus;return id&&id!=='none';});
     await p.keyboard.press('Escape');
     await p.waitForFunction(()=>document.activeElement?.hasAttribute('data-museum-watch-open'));
     await hall.getByRole('button',{name:'展示を調べる',exact:true}).press('Enter');
     const insectPreview=hall.locator('[data-island-fossil-renderer=ready]');
     await insectPreview.locator('canvas').waitFor();
     await hall.locator('[data-museum-angle=side]').press('Enter');
     assert.equal(await insectPreview.getAttribute('data-island-specimen-angle'),'side');
     await hall.getByRole('button',{name:'展示室に戻る',exact:true}).press('Enter');
     await insectPreview.waitFor({state:'detached'});
    }
    if(room==='fish'){
     await hall.locator('[data-museum-watch-open]').press('Enter');
     await hall.locator('[data-museum-watch-exit]').waitFor();
     if(!base)await p.waitForFunction(n=>(document.querySelector('[data-museum-renderer]')?.dataset.museumLiveCases??'').split(',').length===n,fixture[room].stations.length);
     const watchExit=hall.locator('[data-museum-watch-exit]');
     const watchOpen=hall.locator('[data-museum-watch-open]');
     await p.waitForFunction(()=>document.activeElement?.hasAttribute('data-museum-watch-exit'));
     if(quality==='low'){
      for(const [orientation,width,height] of [['portrait',360,640],['landscape',640,360]]){
       await p.setViewportSize({width,height});
       const box=await watchExit.boundingBox();
       assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+.5&&box.y+box.height<=height+.5,'Watch return remains on-screen: '+orientation);
       await watchExit.click({trial:true});
       if(process.env.MUSEUM_CULL_SCREENSHOTS==='1')await civicScreenshot(c,p,out,'aquarium-watch-'+orientation);
      }
      await p.setViewportSize(viewport);
     }
     await p.keyboard.press('Escape');
     await watchExit.waitFor({state:'detached'});
     await p.waitForFunction(()=>document.activeElement?.hasAttribute('data-museum-watch-open'));
     await watchOpen.waitFor();
     await hall.getByRole('button',{name:'展示を調べる',exact:true}).press('Enter');
     const specimen=hall.locator('[data-island-fossil-renderer=ready]');
     await specimen.locator('canvas').waitFor();
     await hall.locator('[data-museum-angle=side]').press('Enter');assert.equal(await specimen.getAttribute('data-island-specimen-angle'),'side');
     if(!base)assert.equal((await visible()).length,fixture[room].stations.length);
     await hall.getByRole('button',{name:'展示室に戻る',exact:true}).press('Enter');await specimen.waitFor({state:'detached'});
    }
   }
   if(!fallback){
    await switchRoom(3);assert.equal(await gallery.getAttribute('data-museum-live-cases'),null);
    assert.equal(await museumCanvas.count(),1);
   }
   await p.locator('[data-island-interior=museum] > header').getByRole('button',{name:'島へ出る',exact:true}).press('Enter');
   await hall.waitFor({state:'detached'});
   assert.equal(await p.locator('[data-museum-renderer] canvas,[data-island-fossil-model] canvas').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS museum '+quality,JSON.stringify(stats));
  }finally{await c.close();}
 }
}finally{
 await browser?.close();await vite?.close();
 console.log('Measurement:',out);
 await writeFile(join(out,'museum-culling-'+(base?'baseline':'candidate')+'.json'),JSON.stringify(report,null,2)+'\n');
}
