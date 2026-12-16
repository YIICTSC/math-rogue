import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
const dir=process.env.QA_OUTPUT??await mkdtemp('/tmp/island-voyage-browser-');
await mkdir(dir,{recursive:true});
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(dir,'vite'),logLevel:'error',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'voyage-browser',configureServer(s){s.middlewares.use('/check',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/check','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});}}]});
await vite.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.VOYAGE_TEST_3D==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu'])]});
const key='gakuro-island-save-v1',render3d=process.env.VOYAGE_TEST_3D==='1';
try{
 const page=await browser.newPage({viewport:render3d?{width:1200,height:760}:{width:390,height:844},hasTouch:!render3d,reducedMotion:'reduce'}),errors=[];
 const activate=locator=>render3d?locator.click():locator.tap();
 await routeCivicHero(page,'magic-minato');
 page.on('pageerror',e=>errors.push(e.stack??e.message));page.setDefaultTimeout(55000);
 const time=new Date(2026,11,5,14).valueOf();await page.clock.setFixedTime(time);
 await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/check?lang=en',{waitUntil:'domcontentloaded',timeout:120000});
 const before=await page.evaluate(async({time,key,render3d})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Traveler',avatar:'magic-minato'},time);
  const dock=e.getIslandForState(s).entities.find(x=>x.id==='dock');
  s.position={x:dock.x,z:dock.z};
  localStorage.setItem(key,e.writeIslandSave(s));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2',render3d?'normal':'low');
  return {position:s.position,shell:s.inventory.shell};
 },{time,key,render3d});
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 async function resume(reload=false){
  if(reload)await page.reload({waitUntil:'domcontentloaded'});
  await activate(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await activate(picker.getByRole('button',{name:'Math',exact:true}));
  await activate(picker.getByRole('button',{name:/Math G1: Addition and Subtraction/}).first());
  await activate(picker.getByRole('button',{name:/Start with These Settings/}));
  await activate(page.getByRole('button',{name:/Continue/}));
 }
 await resume();await activate(page.locator('[data-island-harbor-entry]'));
 const harbor=page.locator('[data-island-harbor]');
 await harbor.waitFor();
 async function steer(x,z,dx,dz,code){
  const stop=await armCivicStop(page,{attr:'data-harbor-pose',x,z,dx,dz,key:code,tolerance:.20,touch:false,axisTolerance:.38});
  await page.keyboard.down(code);try{await stop();}finally{await page.keyboard.up(code);}
 }
 await steer(3,2,0,-1,'KeyW');await steer(5,2,1,0,'KeyD');await page.keyboard.press('KeyE');
 await activate(harbor.locator('[data-voyage-depart=tropical]'));
 const voyage=page.locator('[data-island-voyage=tropical]');await voyage.waitFor();
 await voyage.locator('[data-voyage-renderer="'+(render3d?'webgl':'2d')+'"]').waitFor();
 if(render3d&&process.env.ISLAND_HERO_ASSETS)await voyage.locator('[data-voyage-hero=model]').waitFor();
 const trip=(await saved()).voyages.active;
 const map=await page.evaluate(async t=>(await import('/src/mini-games/gakuro-island/islandVoyages.ts')).voyageMap(t),trip);
 const str=p=>p.x+','+p.z,first=map.sites[0];
 async function go(from,to){
  const visited=new Set([str(from)]),q=[[from,[]]];
  while(q.length){
   const [p,path]=q.shift();
   if(str(p)===str(to)){for(const [name,destination] of path){await activate(voyage.getByRole('button',{name,exact:true}));await voyage.and(page.locator('[data-voyage-position="'+str(destination)+'"]')).waitFor();}return;}
   for(const [dx,dz,name] of [[1,0,'Step east'],[0,1,'Step south'],[-1,0,'Step west'],[0,-1,'Step north']]){
    const n={x:p.x+dx,z:p.z+dz};
    if(n.x<0||n.x>=13||n.z<0||n.z>=10||!map.tiles[n.z*13+n.x]||map.sites.some(r=>str(r.at)===str(n))||visited.has(str(n)))continue;
    visited.add(str(n));q.push([n,[...path,[name,n]]]);
   }
  }
  assert.fail('No real path');
 }
 await go(trip.position,first.approach);
 await page.evaluate(k=>{const write=Storage.prototype.setItem;window.restoreVoyageWrite=()=>{Storage.prototype.setItem=write;};Storage.prototype.setItem=function(key,value){if(k===key)throw Error('fixture rejects writes');return write.call(this,key,value);};},key);
 await activate(voyage.locator('[data-voyage-gather]'));await voyage.getByRole('status').waitFor();
 assert.deepEqual((await saved()).voyages.active.picked,[]);
 await page.evaluate(()=>window.restoreVoyageWrite());
 await activate(voyage.locator('[data-voyage-gather]'));await voyage.and(page.locator('[data-voyage-picked="1"]')).waitFor();
 const animal=voyage.locator('[data-voyage-actor=tropic-bird]');
 await animal.waitFor();
 const animalPose=await animal.getAttribute('transform');
 const [x,z]=animalPose.match(/-?\d+(?:\.\d+)?/g).map(Number);
 const watchedAt={x:Math.round(x),z:Math.round(z)};
 await go(first.approach,watchedAt);
 await activate(voyage.locator('[data-voyage-observe]'));
 await voyage.locator('[data-voyage-journal]').waitFor();
 assert.deepEqual((await saved()).voyages.active.seen,['tropic-bird']);
 if(!render3d){
  const pad=await voyage.locator('[data-island-stick]').boundingBox(),journal=await voyage.locator('[data-voyage-journal]').boundingBox();
  assert(pad&&journal&&(pad.x+pad.width<=journal.x||pad.y>=journal.y+journal.height),'touch pad must not cover the journal');
 }
 await page.screenshot({path:join(dir,render3d?'coral-cove-3d.png':'coral-cove.png')});
 await resume(true);
 await voyage.and(page.locator('[data-voyage-picked="1"]')).waitFor();
 assert.equal(await voyage.getAttribute('data-voyage-position'),str(watchedAt));
 await voyage.locator('[data-voyage-journal]').waitFor();
 await go(watchedAt,trip.position);
 await activate(voyage.locator('[data-voyage-return]'));await voyage.waitFor({state:'detached'});
 const after=await saved();
 assert.equal(after.inventory.shell,before.shell+1);
 assert.equal(after.inventory['voyage-tide-glass'],1);
 assert.deepEqual(after.voyages.records,['tropic-bird']);
 assert.deepEqual(after.position,before.position);
 assert.deepEqual(after.voyages.stamps,['tropical']);
 assert.deepEqual(errors,[]);
 console.log('PASS '+(render3d?'1200x760 desktop 3D':'390x844 touch 2D')+' voyage, wildlife, save rejection, retry, reload, exact return and single grant');
}finally{await browser.close();await vite.close();}
