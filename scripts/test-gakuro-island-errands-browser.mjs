import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:420,height:860},hasTouch:true,locale:'ja-JP',timezoneId:'UTC'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const contextual=process.env.ISLAND_CONTEXT_EVENT_TEST==='1';
 if(contextual){
   // The scenario is a real save resumed through the game launcher. Seed a
   // known spring event, but gather and complete it using ordinary inputs.
   const now=new Date('2026-04-08T08:30:00Z');
   await page.clock.setFixedTime(now);
   await page.evaluate(async value=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts');
     const r=await import('/src/mini-games/gakuro-island/residentErrands.ts');
     for(let i=0;i<30;i++){
       const state=e.createIslandWithFacilityPlan({seed:'spring-event-'+i,name:'しおかぜ島',playerName:'みずき',mode:'real'},value);
       const npc=e.getResidents(state).find(n=>r.residentErrand(state,n.id)?.activity==='blossomWelcome');
       if(!npc)continue;
       localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave({...state,position:{x:npc.x,z:npc.z}}));
       return;
     }
     throw new Error('Failed to build spring resident event scenario');
   },now.valueOf());
 }
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await page.screenshot({path:join(output,'island-problem-choice.png')});
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 if(contextual)await page.getByRole('button',{name:/つづきから/}).click();
 else {
   await button('はじめから').click();
   await page.getByLabel('島の名前').fill('しおかぜ島');await button('島へ出発').click();
 }
 const field=page.locator('[data-island-phase=field]');
 await field.waitFor();
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const walk=async (kind,target)=>{
  const steps=await page.evaluate(async({kind,target})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const raw=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=e.getIslandForState(raw);
   const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
   const start={x,z},todo=[[start,[]]],seen=new Set([x+','+z]);
   for(const [p,keys] of todo){
    const trial={...raw,position:p};
    if(kind==='item'&&e.interact(trial).state.inventory[target]>raw.inventory[target])return keys;
    if(kind==='resident'){
     const nearby=e.getResidents(trial).filter(r=>Math.abs(r.x-p.x)+Math.abs(r.z-p.z)<=1).sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)-Math.abs(b.x-p.x)-Math.abs(b.z-p.z))[0];
     if(nearby&&(!target||nearby.id===target))return keys;
    }
    for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
     const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;if(!seen.has(id)&&e.canStepIslandSurface(raw,p,q)){seen.add(id);todo.push([q,[...keys,k]]);}
    }
   }
  },{kind,target});
  assert(steps,kind+' '+(target??'any')+' is reachable');
  for(const key of steps){const before=await field.getAttribute('data-island-position');await page.keyboard.press(key);assert.notEqual(await field.getAttribute('data-island-position'),before,'Real approach step');}
 };
 await walk('resident');
 const talk=page.locator('[data-island-talk]'),id=await talk.getAttribute('data-island-talk');
 await activateIslandNearby(page,talk,l=>l.tap());await page.locator('[data-resident-command=request]').tap();
 const resident=page.getByRole('dialog',{name:'住民と話す'});
 const section=resident.locator('[data-resident-errand]');
 if(contextual)assert.equal(await section.getAttribute('data-resident-errand-activity'),'blossomWelcome');
 const item=await section.getAttribute('data-resident-errand-item');
 const quantity=Number(await section.getAttribute('data-resident-errand-quantity'));
 assert(quantity>=1);
 await page.screenshot({path:join(output,'resident-errand-offered.png')});
 const startEnergy=await energy();
 await section.locator('[data-resident-errand-action=accept]').tap();
 await resident.locator('[data-resident-errand=accepted]').waitFor();
 assert.equal(await energy(),startEnergy);
 await button('閉じる').tap();await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 for(let i=0;i<quantity;i++){await walk('item',item);await button('しらべる').tap();}
 await walk('resident',id);await activateIslandNearby(page,talk,l=>l.tap());
 await resident.locator('[data-resident-command=request]').tap();
 await resident.locator('[data-resident-errand=accepted]').waitFor();
 if(contextual)assert.equal(await section.getAttribute('data-resident-errand-activity'),'blossomWelcome');
 const costEnergy=await energy(),before=Number(await resident.locator('[data-resident-friendship]').getAttribute('data-resident-friendship'));
 await section.locator('[data-resident-errand-action=deliver]').tap();
 await resident.locator('[data-resident-errand=completed]').waitFor();
 assert.equal(await energy(),costEnergy-1,'Delivery costs one energy');
 assert.equal(Number(await resident.locator('[data-resident-friendship]').getAttribute('data-resident-friendship')),before+2);
 await page.screenshot({path:join(output,'resident-errand-completed.png')});
 await button('閉じる').tap();await activateIslandNearby(page,talk,l=>l.tap());
 await resident.locator('[data-resident-command=request]').tap();
 await resident.locator('[data-resident-errand=completed]').waitFor();
 assert.equal(await section.locator('[data-resident-errand-action=deliver]').count(),0,'An errand cannot pay twice');
 assert.deepEqual(errors,[]);
 console.log('PASS actual resident errand accept, no fee to accept, save and reload, gather and deliver, friendship, energy, duplicate blocker');console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
