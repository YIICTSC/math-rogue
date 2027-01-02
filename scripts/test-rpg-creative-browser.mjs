import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const baseUrl=process.env.LEARNING_ROGUE_URL||'http://127.0.0.1:5173/';
const output=process.env.RPG_MACHINERY_QA||'tmp/rpg-creative-qa';
const vite=await createServer({
  optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error',
});
let browser,page;
const errors=[];
try{
  const {createWorld,addPlayer}=await vite.ssrLoadModule('/src/rpg/engine.ts');
  const {openCreativeWorld}=await vite.ssrLoadModule('/src/rpg/creative.ts');
  const seed=230023,now=Date.now();
  const normal=createWorld(seed,undefined,0,now);
  addPlayer(normal,'local','Normal save');
  const character={id:'WARRIOR',currentHp:72,maxHp:72,gold:100,deck:[],relics:[]};
  assert(!normal.creative);
  const preview=structuredClone(normal);
  openCreativeWorld(preview,preview.players.local);
  assert(preview.players.local.life.bag.crystal_wire>100);
  assert.notEqual(preview.players.local.life.bag.crystal_wire,normal.players.local.life.bag.crystal_wire);
  await vite.close();
  await mkdir(output,{recursive:true});
  browser=await chromium.launch({headless:true,executablePath:process.env.RPG_QA_BROWSER,
    args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP'});
  page.setDefaultTimeout(40000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({
      grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE',
    }));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  });
  await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
  await page.evaluate(save=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('learning-rogue-rpg-world',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('saves');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('saves','readwrite');
      tx.objectStore('saves').put(save,'latest');
      tx.oncomplete=()=>{db.close();resolve(null);};
      tx.onerror=()=>reject(tx.error);
    };
  }),{version:1,savedAt:now,selfId:'local',world:normal,player:character});
  async function openTitle(){
    await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
    const notice=page.locator('[aria-labelledby="web-play-limit-title"]');
    if(await notice.isVisible())await notice.getByRole('button',{name:'わかった！',exact:true}).click();
    await page.getByRole('button',{name:'RPG',exact:true}).click();
    const title=page.locator('[data-game-title="rpg"]'),later=page.getByRole('button',{name:'あとで',exact:true});
    await title.or(later).first().waitFor();
    if(await later.isVisible())await later.click();
    await title.waitFor();
  }
  const workshop=page.getByRole('button',{name:'クリエイトモード',exact:true});
  const flight=page.locator('.rpg-creative-controls');
  const button=(name,region=page)=>region.getByRole('button',{name,exact:true});
  const altitude=async()=>Number((await flight.locator('span').innerText()).split(' ').at(-1));
  await openTitle();
  await page.setViewportSize({width:844,height:390});
  await workshop.waitFor();
  await page.screenshot({path:join(output,'creative-title-landscape.png')});
  await page.setViewportSize({width:390,height:844});
  await workshop.click();
  await page.getByRole('button',{name:'はじめから',exact:true}).click();
  await chooseRpgLearning(page);
  await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
  await button('飛行',flight).waitFor();
  await page.keyboard.press('Space');await page.waitForTimeout(70);assert.equal(await button('飛行',flight).isVisible(),true,'A single Space press does not enable flight');
  await page.keyboard.press('Space');await button('着地',flight).waitFor();
  const ground=await altitude();
  const up=button('上昇',flight),rect=await up.boundingBox(),cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
  await page.waitForFunction(value=>Number(document.querySelector('.rpg-creative-controls span')?.textContent?.split(' ').at(-1))>=value,ground+2);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(180);const heldHeight=await altitude();await page.waitForTimeout(260);assert.equal(await altitude(),heldHeight,'Released touch stops ascent');
  await page.keyboard.down('Space');await page.waitForFunction(value=>Number(document.querySelector('.rpg-creative-controls span')?.textContent?.split(' ').at(-1))>=value,heldHeight+1);await page.keyboard.up('Space');
  await page.waitForTimeout(180);const keyboardHeight=await altitude();await page.waitForTimeout(350);assert.equal(await altitude(),keyboardHeight,'Releasing Space stops ascent');assert.equal(await button('着地',flight).isVisible(),true,'Holding Space never toggles flight off');
  await page.screenshot({path:join(output,'creative-flight-2d.png')});
  await button('2D / 3D').click();
  const canvas=page.getByTestId('rpg-world-3d');
  await canvas.waitFor();
  const upper=await altitude();await page.keyboard.down('Shift');await page.keyboard.down('c');
  await page.waitForFunction(value=>Number(document.querySelector('.rpg-creative-controls span')?.textContent?.split(' ').at(-1))<=value,upper-1);await page.keyboard.up('c');await page.keyboard.up('Shift');
  await page.waitForTimeout(180);const lower=await altitude();await page.waitForTimeout(240);assert.equal(await altitude(),lower,'Released key stops descent');
  const measured=Number(await canvas.getAttribute('data-camera-y'));
  assert(Number.isFinite(measured));
  await page.screenshot({path:join(output,'creative-flight-3d.png')});
  // CDP sends real browser key events with controlled timestamps. On CPU-rendered
  // WebGL, awaiting separate Playwright calls can exceed the 350 ms gesture window.
  // Keep the production gesture threshold unchanged and check the observed events.
  await page.evaluate(()=>{
    window.__creativeSpaceEvents=[];
    for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
      if(e.code==='Space')window.__creativeSpaceEvents.push({type,time:e.timeStamp,repeat:e.repeat});
    },true);
  });
  async function doubleSpace(hold=false){
    await page.waitForTimeout(400);
    const start=Date.now()/1000;
    const events=[['keyDown',0],['keyUp',.03],['keyDown',.10],...(!hold?[['keyUp',.13]]:[])];
    await Promise.all(events.map(([type,offset])=>cdp.send('Input.dispatchKeyEvent',{
      type,key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32,timestamp:start+offset,
      ...(type==='keyDown'?{text:' ',unmodifiedText:' '}:{}),
    })));
    const observed=await page.evaluate(()=>window.__creativeSpaceEvents.filter(e=>e.type==='keydown'&&!e.repeat).slice(-2));
    assert.equal(observed.length,2,'Both physical Space presses reached the browser');
    assert(observed[1].time-observed[0].time<=350,'Space events must arrive within the production double-tap window: '+JSON.stringify(observed));
  }
  await doubleSpace();
  await button('飛行',flight).waitFor();
  await doubleSpace(true);
  await button('着地',flight).waitFor();const reenabledHeight=await altitude();
  await page.waitForFunction(value=>Number(document.querySelector('.rpg-creative-controls span')?.textContent?.split(' ').at(-1))>=value,reenabledHeight+1);await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32});
  await button('着地',flight).click();await button('飛行',flight).waitFor();
  await button('部屋と操作の詳細').click();
  await button('保存してRPGタイトルへ').click();
  await workshop.waitFor();
  // The legacy v1 fixture above is intentionally migrated by the production save
  // implementation. Inspect the resulting database without requesting a downgrade.
  const saved=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('learning-rogue-rpg-world');
    request.onupgradeneeded=()=>request.transaction.abort();
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result,version=db.version,stores=Array.from(db.objectStoreNames);
      if(!stores.includes('saves')){db.close();reject(new Error('Missing saves store'));return;}
      const tx=db.transaction('saves','readonly'),store=tx.objectStore('saves');
      const adventure=store.get('latest'),creative=store.get('creative');
      tx.oncomplete=()=>{db.close();resolve({version,stores,latest:adventure.result,creative:creative.result});};
      tx.onerror=tx.onabort=()=>{db.close();reject(tx.error??new Error('Save read aborted'));};
    };
  }));
  assert(saved.version>=2,'Legacy save must migrate to the Earth-capable database schema');
  for(const name of ['saves','earth-chunk-edits','earth-project-sources'])assert(saved.stores.includes(name),'Migrated database must retain '+name);
  assert.equal(saved.latest?.world.seed,seed);
  assert.deepEqual(saved.latest?.world.players.local.life.bag,normal.players.local.life.bag);
  assert.equal(saved.creative?.world.creative,true);
  assert(saved.creative.world.players.local.life.bag.crystal_wire>=512);
  assert.equal(Object.keys(saved.creative.world.rankingAwards).length,0);
  await page.reload({waitUntil:'domcontentloaded'});
  await openTitle();
  await workshop.click();
  await button('再開').click();
  await button('飛行',flight).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS production Create Mode title, hero selection, 2D/3D flight, landing, separate IndexedDB save and resume.');
}catch(error){
  console.error(errors,(await page?.locator('body').innerText({timeout:3000}).catch(()=>''))?.slice(0,900));
  if(page){console.error('3D Space input trace:',await page.evaluate(()=>window.__creativeSpaceEvents??[]).catch(()=>[]));await page.screenshot({path:join(output,'creative-flight-failure.png')}).catch(()=>{});}
  throw error;
}finally{
  await browser?.close();
  await vite.close();
}
