import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=await mkdtemp(join(tmpdir(),'island-visitor-browser-'));
const shots=process.env.LODGE_VISITOR_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
let vite,browser;
try{
 const path='/gakuro-island-visitor-test';
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(root,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-visitor-entry',configureServer(s){
   s.middlewares.use(path,async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(path,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const cases=[['greet','ja',1280,800,'normal'],['greet','en',390,844,'2d'],['greet','hi',844,390,'low'],['built','ja',390,844,'2d'],['unbuilt','ja',390,844,'2d'],['blocked','ja',390,844,'2d']];
 for(const [variant,locale,width,height,quality] of cases){
  if(process.env.LODGE_VISITOR_CASE&&!process.env.LODGE_VISITOR_CASE.split(',').includes(variant+'-'+quality))continue;
  const touch=width<900, L=(ja,en,hi=ja)=>({ja,en,hi}[locale]);
  const page=await browser.newPage({viewport:{width,height},timezoneId:'Asia/Tokyo',hasTouch:touch,locale:L('ja-JP','en-US'),reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  const press=loc=>touch?loc.tap():loc.click();
  const errors=[],extraAssets=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/\.(?:glb|gltf|webp|png)(?:[?#]|$)/.test(r.url())&&/haru|komore|minamo|visitor/i.test(new URL(r.url()).pathname.replace(path,'')))extraAssets.push(r.url());});
  if(quality==='2d')await page.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:original.call(this,type,...args);};
  });
  await page.clock.setFixedTime(new Date('2026-12-03T03:00:00Z'));
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+path+'?lang='+locale,{waitUntil:'domcontentloaded'});
  const init=await page.evaluate(async ({variant,quality})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const p=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts');
    const c=await import('/src/mini-games/gakuro-island/islandLodgeConstruction.ts');
    const v=await import('/src/mini-games/gakuro-island/islandLodgeVisitorRoute.ts');
    const seasonal=await import('/src/mini-games/gakuro-island/islandSeasonalPickups.ts');
    const [{mailboxAvailable},{enterHome},{farmPlots},{fossilSites},{nearbyInsect},{fishingSpot}]=await Promise.all(
      ['residentMail','home','farm','fossils','insects','fishing'].map(f=>import('/src/mini-games/gakuro-island/'+f+'.ts')));
    const seeds=['ribbon-river','green-harbor','quiet-bay',...Array.from({length:30},(_,i)=>'runtime-safety-'+i)];
    for(const seed of seeds){
      const state=e.createIsland({seed,mode:'real',name:'Demo island',playerName:'Traveler'});
      const survey=p.planIslandLodgePlacement(state);
      if(survey.code!=='placeable')continue;
      const {origin,front,footprint}=survey.plan;
      const base={...state,lodgeBookmark:origin};
      const built=c.prepareIslandLodgeConstruction(base,{owner:base,expectedOrigin:origin});
      if(built.code!=='ready')continue;
      const route=v.planIslandLodgeVisitorRoute(built.state,c.inspectIslandLodgeConstruction(built.state));
      if(!route)continue;
      const tip=route.points[0];
      const refuge=[[1,0],[0,1],[-1,0],[0,-1]].map(([x,z])=>({x:tip.x+x,z:tip.z+z})).find(position=>{
        const at={...built.state,position};
        const distance=p=>Math.abs(p.x-position.x)+Math.abs(p.z-position.z);
        return !c.lodgeConstructionZone(c.inspectIslandLodgeConstruction(built.state),position)
          && e.canStepIslandSurface(built.state,position,tip)
          && e.canWalk(e.getIsland(seed),position) && e.interact(at).code==='too-far'
          && !seasonal.nearbyIslandSeasonalPickup(at) && !enterHome(at) && !mailboxAvailable(at)
          && !farmPlots(at).some(p=>distance(p)<=1) && !fossilSites(at).some(p=>p.available&&distance(p)<=1)
          && !nearbyInsect(at,1) && !fishingSpot(at)
          && !route.points.some(p=>p.x===position.x&&p.z===position.z);
      });
      if(variant==='greet'&&!refuge)continue;
      const selected=variant==='greet'?{...built.state,position:refuge}:variant==='built'?{...built.state,position:front}:variant==='unbuilt'?{...base,position:front}:{
        ...built.state,position:front,customPaths:{[footprint[0].x+','+footprint[0].z]:'dirt'}};
      const raw=e.writeIslandSave(selected);
      localStorage.setItem(e.ISLAND_SAVE_KEY,raw);
      localStorage.setItem('learning-rogue:gakuro-island:quality:v2',quality==='normal'?'normal':'low');
      const away=variant==='greet'&&[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']].find(([x,z])=>{
        const target={x:selected.position.x+x,z:selected.position.z+z};
        return Math.hypot(target.x-tip.x,target.z-tip.z)>1.55
           && !c.lodgeConstructionZone(c.inspectIslandLodgeConstruction(built.state),target)
           && e.canStepIslandSurface(built.state,selected.position,target);
      });
      return {seed,route,raw,away};
    }
    throw Error('No legitimate visitor route found in fixture seeds');
  },{variant,quality});
  assert.equal(init.route.guestId,'haru','day one uses the existing resident preference');
  const launcher=page.locator('[data-mini-game-id=GAKURO_ISLAND]');
  await press(launcher);
  const entry=page.locator('[data-island-problem-entry]');
  await press(entry.getByRole('button',{name:L('計算','Math','けいさん'),exact:true}));
  await press(entry.getByRole('button',{name:L(/1(?:けた|ケタ)のたし算/,/Math G1: Addition and Subtraction/i,/1(?:けた|ケタ)の *たし(?:算|ざん)/)}).first());
  await press(entry.getByRole('button',{name:L('この条件で開始','Start with These Settings',/この\s*じょうけんで\s*(?:はじめる|かいし)/),exact:locale!=='hi'}));
  await press(page.getByRole('button',{name:L(/つづきから/,/Continue/,/つづきから/)}));
  const field=page.locator('[data-island-phase=field]');await field.waitFor();
  const visitor=page.locator('[data-island-visitors="1"]');
  const talk=page.locator('[data-island-lodge-visitor-talk]');
  const dialogue=page.locator('[data-island-lodge-visitor-dialogue]');
  const close=page.locator('[data-island-lodge-visitor-close]');
  if(variant==='greet'){
   await visitor.waitFor({timeout:90000});
   await talk.waitFor();
   assert.equal(await dialogue.count(),0,'proximity alone never opens the dialogue');
   if(touch)await talk.tap();else await page.keyboard.press('e');
   await dialogue.waitFor();
   assert.equal(await dialogue.getAttribute('data-island-lodge-visitor-dialogue'),'haru');
   const text=await dialogue.innerText();
   assert.match(text,L(/ハル/,/Haru/,/ハル/));
   assert.match(text,L(/波|島|散歩/,/island|waves|walk/i,/なみ|しま|さんぽ/));
   const pos=await field.getAttribute('data-island-position');
   if(!touch){
    await page.keyboard.down('w');await page.waitForTimeout(240);await page.keyboard.up('w');
    assert.equal(await field.getAttribute('data-island-position'),pos,'movement during a dialogue is paused');
   }
   if(shots)await page.screenshot({path:join(shots,'actual-island-greet-'+locale+'.png'),timeout:90000});
   if(touch) await close.tap();else await page.keyboard.press('Escape');
   await dialogue.waitFor({state:'detached'});
   await press(talk);
   await dialogue.waitFor();
   await press(close);
   await dialogue.waitFor({state:'detached'});
   await press(page.locator('.island-study-start'));
   const study=page.locator('[data-island-study]');
   await study.waitFor();
   await talk.waitFor({state:'hidden'});
   assert.equal(await dialogue.count(),0);
   const now=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   const before=JSON.parse(init.raw).state;
   for(const prop of ['position','lodgeConstruction','lodgeStay','lodgeSouvenir','inventory','energy','coins','customPaths','friendships','seasonalPickups'])
    assert.deepEqual(now[prop],before[prop],prop);
  }else if(variant==='built'){
   await visitor.waitFor({timeout:90000});
   if(shots&&quality==='normal')await page.screenshot({path:join(shots,'actual-island-visitor-'+locale+'.png'),timeout:90000});
   const entry=page.locator('[data-island-lodge-entrance]');await entry.waitFor();
   assert.equal(await talk.count(),0,'the inn entrance keeps its action');
   if(!touch)await page.keyboard.press('e');else await page.locator('.island-use').tap();
   await page.locator('[data-island-lodge=reception]').waitFor();
   await visitor.waitFor({state:'detached'});
   await press(page.locator('[data-island-lodge=reception] [data-island-lodge-back]'));
   await entry.waitFor();
   await visitor.waitFor({timeout:90000});
   const actual=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   const original=JSON.parse(init.raw).state;
   for(const prop of ['position','lodgeConstruction','lodgeStay','lodgeSouvenir','inventory','energy','coins','customPaths','friendships'])assert.deepEqual(actual[prop],original[prop],prop);
  }else{
   await page.waitForTimeout(1200);
   assert.equal(await visitor.count(),0);
   assert.equal(await talk.count(),0);
  }
  assert.deepEqual(extraAssets,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS actual island visitor greeting',variant,quality,locale,width,height,init.seed);
  await page.close();
 }
}finally{await browser?.close();await vite?.close();await rm(root,{recursive:true,force:true});}
