import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {armCivicStop,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-salon-preview-'));await mkdir(output,{recursive:true});
const host=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 plugins:[{name:'salon-preview-fixture',configureServer(s){s.middlewares.use('/salon-test',async(_req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/salon-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/island-salon-preview.tsx"></script>'));
 });}}]});
await host.listen();let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=1','--disable-dev-shm-usage']});
 for(const [locale,viewport,mode] of [['ja',{width:1120,height:760},'desktop'],['en',{width:390,height:844},'portrait'],['ja',{width:844,height:390},'landscape']]){
  if(process.env.SALON_CASE&&process.env.SALON_CASE!==locale)continue;
  const mobile=mode!=='desktop';
  const c=await browser.newContext({locale,viewport,hasTouch:mobile});
  await disableCivicWebgl(c);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>{errors.push(String(e));console.error(e)});p.setDefaultTimeout(50000);
   await routeCivicHero(p,'magic-minato');
   const room=p.locator('[data-island-salon]');
   await p.goto('http://127.0.0.1:'+host.httpServer.address().port+'/salon-test?lang='+locale,{waitUntil:'domcontentloaded',timeout:120000});
   await room.waitFor();
   async function openStation(){
    const stop=await armCivicStop(p,{attr:'data-salon-pose',x:3,z:2,dx:0,dz:-1,key:'KeyW',tolerance:.22});
    await p.keyboard.down('w');try{await stop();}finally{await p.keyboard.up('w');}
    assert.equal(await room.getAttribute('data-salon-station'),'1');
    await hit('[data-island-service=styling]');
   }
   const hit=s=>mobile?room.locator(s).tap():room.locator(s).click();
   const current=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('salon-preview-fixture')||'{"state":{}}').state.salonStyle);
   await openStation();
   await room.locator('[data-salon-preview=saved]').waitFor();
   assert(await room.locator('[data-salon-confirm]').isDisabled());
   await hit('[data-salon-random]');
   assert.notEqual(await room.getAttribute('data-salon-style'),'original');
   assert.equal(await current(),undefined,'Surprise only modifies draft');
   assert(!(await room.locator('[data-salon-confirm]').isDisabled()));
   await hit('[data-salon-cancel]');
   if(process.env.ISLAND_SALON_REAL_MESH==='1'){
    const canvas=room.locator('[data-salon-mirror=model] canvas');
    await canvas.waitFor();
    const front=await canvas.screenshot();
    await hit('[data-salon-angle]');
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert(!(await canvas.screenshot()).equals(front),'Mirror angle changes the real canvas');
   }
   const g=await p.locator('.salon-studio-layout').evaluate(n=>({outer:n.getBoundingClientRect().width,inner:n.scrollWidth}));
   assert(g.inner<=g.outer+1,'Layout has no horizontal overflow');
   const variety=process.env.ISLAND_SALON_VARIETY_PROOF==='1';
   const chosenStyle=variety?(mobile?'lowPigtails':'braidedFan'):'bob',chosenTone=variety?(mobile?'glacier':'springFern'):'chestnut',chosenMakeup=variety?(mobile?'snowCrystalStamps':'constellationDots'):'rose';
   if(variety)assert.equal(await room.locator('[data-salon-style-pick]').count(),27);
   await hit('[data-salon-style-pick='+chosenStyle+']');assert.equal(await room.getAttribute('data-salon-style'),chosenStyle);
   await hit('[data-salon-tab=tone]');if(variety)assert.equal(await room.locator('[data-salon-tone]').count(),30);await hit('[data-salon-tone='+chosenTone+']');
   await hit('[data-salon-tab=makeup]');if(variety)assert.equal(await room.locator('[data-salon-makeup-pick]').count(),21);await hit('[data-salon-makeup-pick='+chosenMakeup+']');
   assert.equal(await room.getAttribute('data-salon-makeup'),chosenMakeup);
   await p.screenshot({path:join(output,'salon-lookbook-'+mode+'.png')});
   assert.equal(await room.getAttribute('data-salon-view'),'after');
   await hit('[data-salon-compare=before]');assert.equal(await room.getAttribute('data-salon-style'),'original');assert.equal(await room.getAttribute('data-salon-makeup'),'none');
   if(process.env.ISLAND_SALON_REAL_MESH==='1'){
    const mirror=room.locator('[data-salon-mirror=model]');
    await mirror.waitFor();
    const canvas=mirror.locator('canvas');const before=await canvas.screenshot();
    await writeFile(join(output,'salon-'+locale+'-before.png'),before);
    await hit('[data-salon-compare=after]');
    const post=await canvas.screenshot();assert(!post.equals(before),'Real hero canvas must change with actual hair/makeup');
    await writeFile(join(output,'salon-'+locale+'-after.png'),post);
   }else await hit('[data-salon-compare=after]');
   assert.equal(await room.getAttribute('data-salon-style'),chosenStyle);assert.equal(await current(),undefined);
   await hit('[data-salon-cancel]');assert.equal(await room.getAttribute('data-salon-style'),'original');assert.equal(await current(),undefined);
   await hit('[data-salon-tab=style]');await hit('[data-salon-style-pick=short]');
   await hit('[data-island-service-close]');
   await room.and(p.locator('[data-salon-view=saved]')).waitFor();
   assert.equal(await room.getAttribute('data-salon-style'),'original');
   assert.equal(await current(),undefined);
   await hit('[data-island-service=styling]');
   const savedStyle=variety?(mobile?'barrelCurls':'waveCrest'):'ponytail',savedTone=variety?(mobile?'guava':'aurora'):'lapis',savedMakeup=variety?(mobile?'blossomPetals':'cometTails'):'stage';
   await hit('[data-salon-tab=style]');await hit('[data-salon-style-pick='+savedStyle+']');
   await hit('[data-salon-tab=tone]');await hit('[data-salon-tone='+savedTone+']');
   await hit('[data-salon-tab=makeup]');await hit('[data-salon-makeup-pick='+savedMakeup+']');
   await hit('[data-salon-confirm]');await room.locator('[data-salon-result=styled]').waitFor();
   const look={shape:'none',tone:savedTone,style:savedStyle,makeup:savedMakeup,dye:true};
   assert.deepEqual(await current(),{version:1,revision:1,look});
   await p.reload({waitUntil:'domcontentloaded'});await room.waitFor();
   assert.equal(await room.getAttribute('data-salon-style'),savedStyle);assert.equal(await room.getAttribute('data-salon-makeup'),savedMakeup);
   await openStation();await hit('[data-salon-reset]');await hit('[data-salon-confirm]');
   assert.deepEqual(await current(),{version:1,revision:2});
   assert.deepEqual(errors,[]);
   console.log('PASS',locale,mode,'salon browser: four tabs, before/after, cancel without saving, apply/reload/reset.');
  }finally{await c.close();}
 }
}finally{await browser?.close();await host.close();}
