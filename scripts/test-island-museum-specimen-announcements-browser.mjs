import assert from 'node:assert/strict';
import {walkMuseumAisle} from './fixtures/island-museum-walk-browser.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'museum-specimen-status-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',at=Date.parse('2026-12-05T10:00:00+09:00'),id='fossil-vertebra';
const cases=[
 {lang:'ja',w:1024,h:720,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,touch:false},
 {lang:'en',w:360,h:640,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,touch:true}
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'specimen-announcement',configureServer(s){
   s.middlewares.use('/museum-a11y',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/museum-a11y','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const q of cases.filter(x=>!process.env.MUSEUM_A11Y_CASE||process.env.MUSEUM_A11Y_CASE===x.lang)){
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:q.touch,timezoneId:'Asia/Tokyo',locale:q.lang==='ja'?'ja-JP':'en-US'});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(at);
   await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}/museum-a11y?lang=${q.lang}`,{waitUntil:'domcontentloaded'});
   const correct=await page.evaluate(async({key,at,id})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const {specimenObservation}=await import('/src/mini-games/gakuro-island/museumSpecimenCards.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'Island Museum',playerName:'Tester',avatar:'magic-minato'},at);
    s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');s.energy=24;s.coins=17;s.fossilDonations[id]=true;
    // The first interaction normally records a played day. Start after it is recorded so
    // this test can compare the complete save before and after closing the study overlay.
    const played=e.tickIsland(s,at,0,true);
    if(played.residentProgression?.playedDays!==1)throw new Error('Expected one recorded play day');
    localStorage.setItem(key,e.writeIslandSave(played));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return specimenObservation(id).correct;
   },{key,at,id});
   const activate=locator=>q.touch?locator.tap():locator.press('Enter');
   await activate(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const picker=page.locator('[data-island-problem-entry]');
   await activate(picker.getByRole('button',{name:q.math,exact:true}));
   await activate(picker.getByRole('button',{name:q.unit}).first());
   await activate(picker.getByRole('button',{name:q.start}));
   await activate(page.getByRole('button',{name:q.resume}));
   await activate(page.locator('[data-island-facility-entry=facility-museum]'));
   const hall=page.locator('[data-island-museum]');
   await hall.waitFor();await walkMuseumAisle(page,hall,{room:'fossil',exhibit:id,donated:[id]});
   const inspect=hall.locator('.island-museum-direction .island-primary');
   await activate(inspect);
   const dialog=hall.locator('[data-facility-inspection]'),card=dialog.locator(`[data-museum-specimen-card=${id}]`);
   assert(await dialog.evaluate(el=>el.matches(':modal')),'inspection is the active dialog');
   await activate(card.locator(':scope > summary'));
   const live=card.getByRole('status'),node=await live.elementHandle(),position=await hall.getAttribute('data-museum-position');
   assert.equal(await live.getAttribute('aria-live'),'polite');
   assert.equal(await live.getAttribute('aria-atomic'),'true');
   assert.equal(await live.getAttribute('data-museum-specimen-result'),null);
   assert.equal(await live.innerText(),'');
   const choose=i=>card.locator(`[data-museum-specimen-choice="${i}"]`);
   await activate(choose((correct+1)%3));
   assert.equal(await live.getAttribute('data-museum-specimen-result'),'retry');
   await activate(choose(correct));
   assert.equal(await live.getAttribute('data-museum-specimen-result'),'found');
   assert(await live.evaluate((el,original)=>el===original,node),'updates are on the same mounted live region');
   assert.equal(await choose(correct).getAttribute('aria-pressed'),'true');

   const saved=()=>page.evaluate(k=>{const {clockMinutes,seasonalPickups,...state}=JSON.parse(localStorage.getItem(k)).state;return state;},key);
   const before=await saved(),studyButton=dialog.locator('[data-museum-study=inspect]');
   if(q.touch){
    const backBox=await dialog.locator('[data-island-service-close]').boundingBox();
    const studyBox=await studyButton.boundingBox();
    assert(backBox&&backBox.x>=0&&backBox.height>=44&&backBox.x+backBox.width<=q.w);
    assert(studyBox&&studyBox.y+studyBox.height<=q.h&&studyBox.height>=44);
   }
   await activate(studyButton);
   const study=page.locator('[data-island-study]');
   assert(await study.evaluate(el=>el.matches(':modal')));
   if(q.touch)await study.locator('header button').tap();else await page.keyboard.press('Escape');
   await study.waitFor({state:'detached'});
   if(!q.touch)await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-museum-study'));
   assert(await dialog.evaluate(el=>el.matches(':modal')),'closing study leaves inspection active');
   assert(await live.evaluate((el,original)=>el===original,node),'same feedback node after studying');
   assert.equal(await live.getAttribute('data-museum-specimen-result'),'found');
   assert.equal(await choose(correct).getAttribute('aria-pressed'),'true');
   assert.deepEqual(await saved(),before);
   assert.equal(await hall.getAttribute('data-museum-position'),position);
   await civicScreenshot(context,page,output,'museum-specimen-a11y-'+q.lang);
   if(q.touch)await dialog.locator('[data-island-service-close]').tap();else await page.keyboard.press('Escape');
   await dialog.waitFor({state:'detached'});
   if(!q.touch)await page.waitForFunction(()=>document.activeElement?.matches('.island-museum-direction .island-primary'));
   assert.equal(await hall.getAttribute('data-museum-position'),position);
   assert.equal(await hall.getAttribute('data-museum-mode'),'walk');
   assert.deepEqual(errors,[]);
   console.log(`PASS ${q.lang} ${q.w}x${q.h} ${q.touch?'touch':'keyboard'}: stable pre-mounted specimen status, wrong/correct, Study dismiss + focus, gallery dismiss + focus, save unchanged.`);
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
