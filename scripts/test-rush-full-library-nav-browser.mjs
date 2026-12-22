import { chooseRushProblems, openRushLauncher, startRushMix } from './fixtures/rush-title-navigation.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { EXPECTED_RUSH_COUNT, EXPECTED_RUSH_SHELVES } from './fixtures/pocket-native-expectations.mjs';

const root='http://127.0.0.1:4488/';
const screenshots=process.env.QA_OUTPUT;
const waveKey='learning-rogue:licensed-pocket-wave:v1';
const spireKey='learning-rogue:hopper-spire:v1';
const player='[data-asr-full-player]';
const back='[data-asr-library-back]';
const cardButton='[data-asr-library-entry]';
const delayedCabinets=[
 ['yard/pocket-pocketchi','pocketchi-pilot'],
 ['lab/pocket-fantasy-rampage','fantasy-rampage-four-lights'],
 ['lab/pocket-escaper-droid-mirror-archive','escaper-droid-mirror-archive'],
 ['yard/pocket-fast-aurora-circuit','fast-aurora-circuit'],
 ['lab/pocket-mystic-balloon-canopy-lab','mystic-balloon-canopy-lab'],
 ['lab/pocket-hashi-star-waterway','hashi-star-waterway'],
];
const oldBack=/^(?:←\s*)?(?:戻る|もどる|Back|図鑑へ|図鑑に戻る|ずかんへ|Return to the game library)$/i;
const server=spawn(process.execPath,['./node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4488','--strictPort'],{stdio:['ignore','inherit','inherit']});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
function view(w,h) { return {width:w,height:h}; }
async function openLibrary(page, tap) {
 await page.goto(root,{waitUntil:'domcontentloaded'});
 await openRushLauncher(page,tap);
 await tap(page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]'));
 await chooseRushProblems(page,tap);
 await tap(page.getByRole('button',{name:'図鑑',exact:true}));
 await page.locator(cardButton).first().waitFor();
}
try {
 if(screenshots)await mkdir(screenshots,{recursive:true});
 for(let i=0;i<160;i++){
  if((await fetch(root).catch(()=>null))?.ok)break;
  assert.equal(server.exitCode,null,'Vite production preview unexpectedly exited');
  if(i===159)throw Error('Production preview was not reachable');
  await sleep(250);
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 for(const [w,h,touch] of [[1280,800,false],[320,568,true],[568,320,true],[844,390,true],[400,300,true]]){
  const context=await browser.newContext({viewport:view(w,h),locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  try{
   await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(root).origin?route.continue():route.abort());
   await context.addInitScript(()=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.removeItem('pixel_spire_clear_count_v1');
    localStorage.removeItem('pixel_spire_total_play_time_v1');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   });
   const page=await context.newPage();
   page.setDefaultTimeout(20000);
   const tap=loc=>touch?loc.tap():loc.click();
   await openLibrary(page,tap);
   const list=page.locator(cardButton);
   // The cold shelf still has every cabinet slot, but a secret slot has no
   // cabinet ID, source credit, or screenshot. Don't derive save keys from it.
   const expected=Object.values(EXPECTED_RUSH_SHELVES).flat();
   assert.equal(expected.length,EXPECTED_RUSH_COUNT);
   assert.equal(new Set(expected).size,EXPECTED_RUSH_COUNT);
   assert.equal(await list.count(),EXPECTED_RUSH_COUNT,'all native cabinet slots are still represented');
   const locked=list.and(page.locator('button:disabled[data-asr-locked="true"][data-asr-library-entry=""]'));
   assert.equal(await locked.count(),EXPECTED_RUSH_COUNT,'all cold cabinets are disabled and anonymous');
   assert.equal(await locked.locator('.asr-locked-thumb').count(),EXPECTED_RUSH_COUNT,'every locked cabinet uses the same placeholder');
   assert.equal(await list.locator('img,picture,[data-rush-media],.asr-pocket-byline').count(),0,'no undiscovered game art or source credit leaks into the shelf');
   assert.equal(await locked.locator('[data-pocket-status]').filter({hasText:'ラッシュで出会うか、じっくりでクリアして解放'}).count(),EXPECTED_RUSH_COUNT,'every locked slot still explains both unlock routes');
   const markers=await page.evaluate(({ids,waveKey,spireKey})=>{
    const wave=JSON.stringify({v:1,entries:Object.fromEntries(ids.filter(id=>id!=='roof/hopper-spire-pilot').map(id=>[id,{best:7}]))});
    const spire=JSON.stringify({v:1,encountered:true,best:7});
    localStorage.setItem(waveKey,wave);localStorage.setItem(spireKey,spire);
    return [wave,spire];
   },{ids:expected,waveKey,spireKey});
   await openLibrary(page,tap);
   const ids=await list.evaluateAll(entries=>entries.map(el=>el.dataset.asrLibraryEntry));
   assert.deepEqual(ids.toSorted(),expected.toSorted(),'every independently expected cabinet is revealed exactly once by its saved entitlement');
   assert.equal(await list.locator('.asr-locked-thumb').count(),0);
   assert.equal(await list.locator('img.asr-game-thumb').count(),EXPECTED_RUSH_COUNT);
   assert(await list.evaluateAll(entries=>entries.every(row=>!row.disabled&&row.querySelector('[data-rush-media]')?.getAttribute('data-rush-media')===row.dataset.asrLibraryEntry)),
     'each revealed title has its own true image and remains playable');
   for(const [id] of delayedCabinets)assert(ids.includes(id),id+' participates in the full navigation shelf');
   let origin,geometry;
   const splitWindow=w<420&&w>h;
   for(const id of ids){
    const label=id+' '+w+'×'+h;
    const entry=page.locator('[data-asr-library-entry="'+id+'"]');
    assert.equal(await entry.isDisabled(),false,label+' fixture seeds genuine earned full title');
    await tap(entry);
    const nav=page.locator(back);
    await nav.waitFor();
    const g=page.locator(player);
    assert.equal(await g.getByRole('button',{name:'図鑑にもどる',exact:true}).count(),1,label+' one labeled return');
    assert.equal(await g.getByRole('button',{name:oldBack}).count(),0,label+' no leftover local Back');
    const lcd=g.locator('.arduboy-display').first();
    await lcd.waitFor();
    const geo=await page.evaluate(({back,player})=>{
     const frame=document.querySelector(player),button=frame.querySelector(back),body=frame.querySelector('.asr-library-player-body');
     const r=button.getBoundingClientRect(),c=body.getBoundingClientRect(),l=body.querySelector('.arduboy-display').getBoundingClientRect();
     const inside=(rect,other)=>rect.top>=other.top-.5&&rect.bottom<=other.bottom+.5&&rect.left>=other.left-.5&&rect.right<=other.right+.5;
     const keys=[...body.querySelectorAll('.arduboy-ab button, .arduboy-dpad button')].filter(el=>el.getClientRects().length);
     const hit=(el,rect)=>el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
     const lcdNode=body.querySelector('.arduboy-display');
     const shell=body.querySelector('.arduboy-console').getBoundingClientRect();
     const cs=getComputedStyle(lcdNode);
     const aperture=[l.width-parseFloat(cs.borderLeftWidth)-parseFloat(cs.borderRightWidth),l.height-parseFloat(cs.borderTopWidth)-parseFloat(cs.borderBottomWidth)];
     const physical=body.querySelector('.arduboy-display > :is(canvas,svg),.arduboy-display > div > :is(canvas,svg)');
     const sr=physical?.getBoundingClientRect();
     const menu=body.querySelector('.arduboy-case-reset');
     const menuRect=menu?.getBoundingClientRect();
     const keysInView=keys.map(el=>{const k=el.getBoundingClientRect();return {rect:[k.x,k.y,k.width,k.height],inside:inside(k,c),hit:hit(el,k)};});
     return {back:[r.x,r.y,r.width,r.height],top:c.top,body:[c.x,c.y,c.width,c.height],lcd:[l.x,l.y,l.width,l.height],
       shell:[shell.x,shell.y,shell.width,shell.height],shellInside:inside(shell,c),aperture,surface:sr?[sr.width,sr.height]:null,
       lcdInside:inside(l,c),lcdHit:hit(lcdNode,l),menuOK:!menuRect||(inside(menuRect,c)&&hit(menu,menuRect)),actions:keys.filter(el=>el.closest('.arduboy-ab')).length,keys:keysInView,unblocked:hit(button,r)};
    },{back,player});
    if(!origin)origin=geo.back.slice(0,2);
    assert.deepEqual(geo.back.slice(0,2),origin,label+' same upper-left location');
    assert(geo.back[2]>=44&&geo.back[3]>=44&&geo.unblocked,label+' back target is at least 44px and hit-testable');
    assert(geo.top>=geo.back[1]+geo.back[3],label+' nav and playfield never overlap');
    if(screenshots&&(!geo.lcdInside||!geo.lcdHit||geo.keys.some(k=>!k.inside||!k.hit))) {
     await page.screenshot({path:join(screenshots,'geometry-failure-'+id.split('/').at(-1)+'-'+w+'x'+h+'.png')});
    }
    assert(geo.lcd[2]>60&&geo.lcd[3]>28&&(splitWindow||geo.lcdInside&&geo.lcdHit),label+' visible, legible and unobstructed LCD: '+JSON.stringify(geo));
    assert(splitWindow||geo.shellInside,label+' full enclosure fits above any scrolled help: '+JSON.stringify(geo));
    if(geo.surface) assert(geo.surface.every((side,i)=>Math.abs(side-geo.aperture[i])<=1),label+' primary canvas/SVG fills the 2:1 aperture');
    const actual=[geo.shell[0],geo.shell[2],geo.shell[3],geo.lcd[0],...geo.aperture];
    geometry??=actual;
    assert(actual.every((v,i)=>Math.abs(v-geometry[i])<=1),label+' full cabinet/LCD geometry matches the other titles: '+JSON.stringify([geometry,actual]));
    assert(Math.abs(geo.aperture[0]-2*geo.aperture[1])<=1,label+' LCD playable aperture retains 2:1');
    assert(Math.abs((geo.lcd[0]+geo.lcd[2]/2)-(geo.body[0]+geo.body[2]/2))<=1,label+' LCD horizontally centered');
    assert(splitWindow||geo.menuOK,label+' existing hardware menu is not clipped or obscured');
    // Hollow only has left/right on its D-pad; do not count hidden placeholders.
    assert(geo.actions>=2&&geo.keys.length>=4,label+' both A/B and effective direction buttons remain');
    assert(geo.keys.every(k=>k.rect[2]>=44&&k.rect[3]>=44&&(splitWindow||k.inside&&k.hit)),label+' physical touch targets are ≥44px and fit standard orientations: '+JSON.stringify(geo));
    if(splitWindow){
     const controls=g.locator('.arduboy-dpad button:visible,.arduboy-ab button:visible,.arduboy-case-reset:visible');
     for(const key of await controls.all()){
      await key.scrollIntoViewIfNeeded();
      assert(await key.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),label+' each stacked control is reachable by scrolling');
     }
    }
    if(id==='roof/hopper-spire-pilot'){
     const spire=g.locator('[data-spire-ready=true]');
     await spire.waitFor();
     await tap(spire.locator('[data-spire-key=A]'));
     await g.locator('[data-spire-phase="1"]').waitFor();
     await page.waitForTimeout(90); // Release crosses an actual native sample before re-pressing.
     await tap(spire.locator('[data-spire-key=A]'));
     await g.locator('[data-spire-phase="4"]').waitFor();
     assert.deepEqual((await nav.boundingBox()),{x:geo.back[0],y:geo.back[1],width:geo.back[2],height:geo.back[3]},label+' playing and paused never move Back');
     if(w===320){
      await spire.evaluate(el=>{el.dataset.navRotationFixture='original';});
      await page.setViewportSize(view(568,320));
      await page.waitForFunction(()=>matchMedia('(orientation: landscape)').matches);
      assert.equal(await spire.getAttribute('data-nav-rotation-fixture'),'original','rotation does not remount a full game');
      assert.equal(await spire.getAttribute('data-spire-phase'),'4','rotation preserves native pause');
      await page.setViewportSize(view(w,h));
      await page.waitForFunction(()=>matchMedia('(orientation: portrait)').matches);
     }
    }
    if(screenshots&&['roof/hopper-spire-pilot','lab/pocket-hollow-seeker','gym/pocket-breakout-v','yard/pocket-trolly-fish-lantern-current',...delayedCabinets.slice(1).map(([id])=>id)].includes(id)) await page.screenshot({path:join(screenshots,id.split('/').at(-1)+'-'+w+'x'+h+'.png')});
    if(touch) await tap(nav);
    else { await nav.focus(); await page.keyboard.press(ids.indexOf(id)%2===0?'Enter':'Space'); }
    await entry.waitFor();
    assert.equal(await page.locator(player).count(),0,label+' always returns to the library');
    await page.waitForFunction(id=>document.activeElement?.getAttribute('data-asr-library-entry')===id,id);
   }
   if(!touch)for(const [id,asset] of delayedCabinets){
    const delayedCard=page.locator('[data-asr-library-entry="'+id+'"]');
    let unpauseCore;
    const holdCore=new Promise(resolve=>{unpauseCore=resolve;});
    const kernel='/arcade/'+asset+'/core.wasm',delayed='**'+kernel;
    await page.route(delayed,async route=>{await holdCore;await route.continue();});
    let requested=false;
    const rememberCore=request=>{if(request.url().includes(kernel))requested=true;};
    page.on('request',rememberCore);
    await delayedCard.click();
    const nav=page.locator(back);
    try {
     await nav.focus();
     for(let i=0;!requested&&i<100;i++)await sleep(20);
     assert(requested,id+' WASM can be held until the Return is focused');
     assert.equal(await page.locator(player).locator('.arduboy-ab button:not(:disabled)').count(),0,'cabinet is still loading');
     unpauseCore();
     await page.locator(player).locator('.arduboy-ab button:not(:disabled)').first().waitFor();
     assert.equal(await nav.evaluate(el=>el===document.activeElement),true,'asynchronous cabinet readiness does not steal keyboard focus');
     await page.keyboard.press('Space');
     await delayedCard.waitFor();
     await page.waitForFunction(id=>document.activeElement?.getAttribute('data-asr-library-entry')===id,id);
    }finally{
     unpauseCore();
     page.off('request',rememberCore);
     await page.unroute(delayed);
    }
   }
   const genre=page.locator('[data-pocket-genre="action"]');
   await tap(genre);
   assert.equal(await genre.getAttribute('aria-pressed'),'true');
   assert(await page.locator(cardButton).count()<ids.length);
   await tap(page.locator(cardButton).first());
   await tap(page.locator(back));
   assert.equal(await genre.getAttribute('aria-pressed'),'true','return keeps the selected genre');
   assert.deepEqual(await page.evaluate(([waveKey,spireKey])=>[localStorage.getItem(waveKey),localStorage.getItem(spireKey)],[waveKey,spireKey]),markers);
   await tap(page.getByRole('button',{name:/タイトルへ/}));
   await startRushMix(page,tap);
   await page.locator('.asr-native-cabinet[data-asr-phase=ready]').waitFor();
   assert.equal(await page.locator(back).count(),0,'the shared Back does not appear in short rounds');
   console.log('PASS native full library navigation',w,h,ids.length,'all titles share responsive cabinet and 2:1 LCD; real return/focus on each',geometry);
  }finally{await context.close();}
 }
}finally{
 await browser?.close();
 server.kill('SIGTERM');
}
