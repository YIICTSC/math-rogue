import {armCivicStop,routeCivicHero,checkCivicView,civicScreenshot,disableCivicWebgl,verifyCivicSeason} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-campus-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-campus',configureServer(s){
  if(process.env.CAMPUS_PORTRAIT_FILE)s.middlewares.use('/models/protagonists/magic-minato.png',async(_req,res)=>{res.setHeader('Content-Type','image/png');res.end(await readFile(process.env.CAMPUS_PORTRAIT_FILE));});
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec)for(const mode of ['school','gym']){
  if(process.env.CAMPUS_CASE&&process.env.CAMPUS_CASE!==mode+'-'+q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  await disableCivicWebgl(context);
  let page;const errors=[];
  try{
   page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
   const hero=q.lang==='ja'?'magic-minato':'high-school-warrior',wear='petal';
   await routeCivicHero(page,hero);
   const act=loc=>q.touch?loc.tap():loc.click(),id='facility-'+mode;
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang+(process.env.CAMPUS_PHASE6_PROOF==='1'?'&phase6-gallery':''),{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,id,low,hero,wear})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ユウ',avatar:hero},time);
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    if(new URL(location.href).searchParams.has('phase6-gallery'))s.learningMissions={version:1,completed:['harvest']};
    s.coins=23;s.energy=12;s.position=e.islandFacilityDoor(e.getIslandForState(s),id);
    localStorage.setItem(key,e.writeIslandSave(s));if(low)localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {pos:s.position,coins:s.coins,energy:s.energy,inventory:s.inventory};
   },{key,time,id,low:q.touch,hero,wear});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const door=page.locator('[data-island-facility-entry='+id+']');
   let outdoorHeroHeight;
   async function open(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));
    if(Boolean(process.env.CAMPUS_HERO_PARITY)){
     const heroView=page.locator('[data-island-hero-ready='+hero+'][data-island-scarf-mesh=petal][data-island-look-mesh=satchel][data-island-hair-mesh=clip-mint]');
     await heroView.waitFor();outdoorHeroHeight=Number(await heroView.getAttribute('data-island-hero-height'));assert(outdoorHeroHeight>.5);
     if(!reload)await civicScreenshot(context,page,output,'parity-field-'+q.lang);
    }
    await act(door);
   }
   const room=page.locator('[data-campus-room='+id+']');
   async function walk(x,z,dx,dz,label){
    const waitAt=await armCivicStop(page,{attr:'data-campus-pose',x,z,dx,dz,key:label,tolerance:.26,axisTolerance:.45,touch:q.touch});
    if(!q.touch){await page.keyboard.down(label);try{await waitAt();}finally{await page.keyboard.up(label);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const box=await stick.boundingBox();
    assert(box&&box.y>=0&&box.y+box.height<=q.h);
    const c=await context.newCDPSession(page),cx=box.x+box.width/2,cy=box.y+box.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*23,y:cy+dz*23,id:1}]});
    try{await waitAt();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function failWrites(){
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.resumeCampusQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.campusLedger)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};
    },key);
   }
   const invariant=async()=>{
    const s=await save();assert.deepEqual(s.position,baseline.pos);assert.equal(s.coins,baseline.coins);assert.equal(s.energy,baseline.energy);assert.deepEqual(s.inventory,baseline.inventory);
   };
   await open();await room.waitFor();
   const dialog=page.locator('[data-island-interior='+mode+']'),b=await dialog.boundingBox();
   assert(b&&b.width>=q.w-2&&b.height>=q.h-2);
   await checkCivicView(room,mode,hero,wear);
   if(Boolean(process.env.CAMPUS_HERO_PARITY)){
    const avatar=room.locator('[data-room-hero='+hero+'][data-room-hero-render=model][data-room-wear=petal][data-room-look=satchel][data-room-hair=clip-mint]');
    await avatar.waitFor();
    const roomHeight=Number(await avatar.getAttribute('data-room-hero-height'));
    assert(Math.abs(outdoorHeroHeight-roomHeight)<.03,'same GLB standing height in map and room: '+outdoorHeroHeight+' / '+roomHeight);
    await civicScreenshot(context,page,output,'parity-'+mode+'-'+q.lang);
    if(process.env.CAMPUS_HERO_PARITY==='only'){
     // Use real controls; wait for a small relative move, not a tightly timed room waypoint.
     const previous=await room.getAttribute('data-campus-pose');
     const changed=()=>page.waitForFunction(old=>document.querySelector('[data-campus-pose]')?.getAttribute('data-campus-pose')!==old,previous,{timeout:6000});
     if(!q.touch){
      await page.keyboard.down('KeyW');try{await changed();}finally{await page.keyboard.up('KeyW');}
     }else{
      const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
      const client=await context.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height/2;
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-27,id:1}]});
      try{await changed();}finally{await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach();}
     }
     await act(dialog.locator(':scope > header > button').filter({hasNot:page.locator('[data-island-facility-note-open]')}).last());
     await page.locator('[data-island-phase=field]').waitFor();
     assert.equal((await save()).avatar,hero);await invariant();assert.deepEqual(errors,[]);
     console.log('PASS map and room real GLB, standing height, outfit, walk and exit',q.lang,hero,outdoorHeroHeight,roomHeight);
     continue;
    }
   }
   if(process.env.CIVIC_SEASON_PROOF==='1')await verifyCivicSeason({context,page,room,kind:mode,act,save,time,hero,lang:q.lang,output});
   if(mode==='school'){
    if(process.env.CAMPUS_PHASE6_PROOF==='1'){
     const gallery=room.locator('[data-island-mission-showcase]');
     await act(gallery.locator('summary'));
     await gallery.locator('[data-showcase-mission=harvest]').waitFor();
     assert.equal(await gallery.locator('[data-showcase-mission]').count(),1);
     await invariant();
     if(process.env.CAMPUS_CONTEXT_MISSIONS==='1'){
      await act(dialog.locator('[data-island-facility-note-open]'));
      const notes=dialog.locator('[data-island-facility-notebook]');
      const missions=notes.locator('[data-island-missions]');
      await act(missions.locator('summary'));
      assert.equal(await missions.locator('[data-island-mission]').count(),3);
      await act(missions.locator('[data-island-mission=routes] button'));
      const selection=page.locator('[data-island-mission-picker]');
      await selection.waitFor();
      await act(selection.locator('header button').first());
      await selection.waitFor({state:'detached'});
      assert.equal(await notes.isVisible(),true);
      await act(notes.locator('.island-notebook-heading button'));
      await invariant();
     }
     await act(gallery.locator('summary'));
     const workshop=room.locator('[data-island-code-workshop]');
     await act(workshop.locator('summary'));
     for(const block of ['water','step','step'])await act(workshop.locator('[data-island-code-add="'+block+'"]'));
     await act(workshop.locator('[data-island-code-run]'));await act(workshop.locator('[data-island-code-finish]'));
     await workshop.locator('[data-island-code-result=complete]').waitFor();
     await invariant();
     await civicScreenshot(context,page,output,'school-coding-'+q.lang);
     await act(workshop.locator('summary'));
     console.log('PASS school gallery and isolated programming',q.lang);
    }
    assert.equal(await room.locator('[data-campus-open-card]').count(),0);
    await walk(4,3,0,-1,'KeyW');
    await act(room.locator('[data-campus-open-card=supplies]'));
    await act(room.locator('[data-campus-answer="0"]'));await room.locator('[data-campus-result=wrong]').waitFor();
    assert.equal((await save()).campusLedger,undefined);
    if(q.lang==='ja'){
     await failWrites();await act(room.locator('[data-campus-answer="2"]'));
     await room.locator('[data-campus-result=save-failed]').waitFor();await invariant();
     assert.equal((await save()).campusLedger,undefined);await page.evaluate(()=>window.resumeCampusQA());
    }
    await act(room.locator('[data-campus-answer="2"]'));await room.locator('[data-campus-learned=supplies]').waitFor();
    await act(room.locator('[data-campus-close-card]'));await walk(1,3,-1,0,'KeyA');
    await act(room.locator('[data-campus-open-card=landmarks]'));await act(room.locator('[data-campus-answer="1"]'));
    await room.locator('[data-campus-learned=landmarks]').waitFor();await act(room.locator('[data-campus-close-card]'));
    await walk(7,3,1,0,'KeyD');await act(room.locator('[data-campus-open-card=walks]'));await act(room.locator('[data-campus-answer="0"]'));
    await room.locator('[data-campus-stamps="3"]').waitFor();
    assert.deepEqual((await save()).campusLedger.stamps,['landmarks','supplies','walks']);await invariant();
    if(q.lang==='ja')await civicScreenshot(context,page,output,'school-passport-ja');
    await act(dialog.locator(':scope > header > button'));await door.waitFor();
    await open(true);await room.locator('[data-campus-stamps="3"]').waitFor();
   }else{
    await act(room.locator('[data-campus-start]'));assert.equal(await room.locator('[data-campus-finish]').isDisabled(),true);
    await act(room.locator('[data-campus-cancel]'));await room.locator('[data-campus-message=cancelled]').waitFor();
    assert.equal((await save()).campusLedger,undefined);await act(room.locator('[data-campus-start]'));
    await walk(2,5,-1,0,'KeyA');await walk(2,4,0,-1,'KeyW');
    await room.and(page.locator('[data-campus-cones="1"]')).waitFor();
    await walk(2,1,0,-1,'KeyW');await room.and(page.locator('[data-campus-cones="2"]')).waitFor();
    await walk(6,1,1,0,'KeyD');await room.and(page.locator('[data-campus-cones="3"]')).waitFor();
    await walk(6,4,0,1,'KeyS');await room.and(page.locator('[data-campus-cones="4"]')).waitFor();
    await walk(4,4,-1,0,'KeyA');await walk(4,5,0,1,'KeyS');
    await act(room.locator('[data-campus-finish]'));
    assert.equal((await save()).campusLedger,undefined);
    if(q.lang==='ja'){
     await failWrites();await act(room.locator('[data-campus-save]'));
     await room.locator('[data-campus-result=save-failed]').waitFor();assert.equal((await save()).campusLedger,undefined);await invariant();await page.evaluate(()=>window.resumeCampusQA());
    }
    await act(room.locator('[data-campus-save]'));await room.locator('[data-campus-rounds="1"]').waitFor();
    const record=(await save()).campusLedger.gym;assert.equal(record.best,record.last);assert(record.last>=2000&&record.last<120000);await invariant();
    if(q.lang==='ja')await civicScreenshot(context,page,output,'gym-relay-ja');
    await act(dialog.locator(':scope > header > button'));await door.waitFor();
    await open(true);await room.locator('[data-campus-best="'+record.best+'"]').waitFor();
   }
   await invariant();assert.deepEqual(errors,[]);
   console.log('PASS',mode,q.lang,q.w,q.h,'launcher, physical entry, movement, consent, save and reload');
  }catch(error){console.log('FAIL',mode,q.lang,errors,error);await page?.screenshot({path:join(output,'diagnostic-'+mode+'-'+q.lang+'.png'),timeout:2500,animations:'disabled'}).catch(()=>{});throw error;}
  finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
