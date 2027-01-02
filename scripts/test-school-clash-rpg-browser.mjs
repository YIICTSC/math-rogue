import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {skipPair} from './school-clash-rival-driver.mjs';
import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5273/',proof=process.env.CLASH_QA_PROOF||'/tmp/school-rpg-public-proof';
await mkdir(proof,{recursive:true});
const external=base.startsWith('https:');if(external&&(base!=='https://yiictsc.github.io/math-rogue/'||!/^[a-f0-9]{40}$/.test(process.env.CONFIRMED_PUBLISHED_SHA||'')))throw Error('Public test only after verified deploy');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'],proxy:external&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{for(const [width,height,mode,lang] of [[1200,720,'classic','JAPANESE'],[390,844,'classic','HIRAGANA'],[844,390,'rogue','ENGLISH']]){
 if(process.env.CLASH_STORY_WIDTH&&+process.env.CLASH_STORY_WIDTH!==width)continue;
 const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block',ignoreHTTPSErrors:true}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({lang})=>{localStorage.setItem('pixel_spire_language_mode_v1',lang);localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));}, {lang});
 try{
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});console.log('normal title',width,mode);
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!|わかった/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる|とじる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]');if(!await entry.isVisible())await page.getByRole('button',{name:/^(?:ミニゲーム|みにげーむ|Mini[ -]?Games?)$/i}).click();await entry.waitFor({timeout:120000});await entry.click();
 const setup=page.locator('[data-school-clash="setup"]');await setup.waitFor();await setup.locator('select').last().selectOption('0');await setup.locator(mode==='rogue'?'[data-clash-rogue-start]':'[data-clash-story-start]').click();
 const root=page.locator('[data-school-clash="story"]');await root.waitFor({timeout:90000});
 if(mode==='rogue'){await root.locator('[data-rogue-seed]').fill('12831');await root.locator('[data-rogue-start]').click();}
 await skipPair(page);const panel=page.locator('[data-testid=school-rpg-panel]');await panel.waitFor({timeout:30000});assert.equal(await root.getAttribute('data-story-phase'),'intro');
 await page.screenshot({path:proof+'/'+width+'-map.png'});
 const nav=i=>panel.locator('nav button').nth(i);await nav(1).click();await panel.locator('article').first().locator('button').first().click();
 const play=async()=>{await panel.locator('article').first().locator('button').first().click();await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]')?.dataset.storyPhase==='play',null,{timeout:30000});const cdp=width<1000?await page.context().newCDPSession(page):null;
  let steps=0;const inputs={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyK:'heavy'};
  while(await root.getAttribute('data-rpg-side')!=='-1'&&steps++<240){const foes=JSON.parse(await root.getAttribute('data-story-rivals'));if(!foes.length){await page.waitForTimeout(110);continue;}
   const x=+await root.getAttribute('data-story-x'),z=+await root.getAttribute('data-story-z'),f=foes.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0],dx=f.x-x,dz=f.z-z;
   const keys=[];if(dx>40)keys.push('ArrowRight');else if(dx< -40)keys.push('ArrowLeft');if(dz>.05)keys.push('ArrowDown');else if(dz<-.05)keys.push('ArrowUp');if(Math.abs(dx)<110&&Math.abs(dz)<.24)keys.push('KeyK');
   if(cdp){const points=[];for(const [k,key] of keys.entries()){const b=await root.locator('[data-story-input="'+inputs[key]+'"]').boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1);points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:k+1});}if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await page.waitForTimeout(100);if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{for(const key of keys)await page.keyboard.down(key);await page.waitForTimeout(110);for(const key of keys)await page.keyboard.up(key);}
   if(steps===3)await page.screenshot({path:proof+'/'+width+'-side.png'});
  }
  if(cdp)await cdp.detach();await panel.waitFor({timeout:12000});await nav(1).click();
 };
 await play();await play();await panel.locator('article').first().locator('button').last().click();assert.ok(await panel.locator('article').first().locator('button').last().isDisabled());
 await nav(3).click();const shop=panel.locator('article').last();await shop.locator('button').first().click();await nav(2).click();const equip=panel.locator('article').first();await equip.locator('button').last().click();
 await nav(0).click();if(await panel.locator('[data-district-overview]').isVisible())await panel.locator('[data-district-overview]').click();await panel.locator('.school-rpg-actions button').filter({hasText:/進捗を保存|しんちょく ほぞん|Save progress/}).click();
 const key=mode==='rogue'?'school-clash-rogue-run:v1':'school-clash-classic-run:v1',saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(saved.rpg.quests.posters.claimed,true);assert.ok(saved.rpg.xp>0);assert.equal(saved.rpg.gear.hands,'foam');
 await enterSchoolChapter(page,root);if(mode==='rogue')await root.locator('[data-rogue-route]').first().click();await page.waitForFunction(()=>document.querySelector('[data-story-phase=play]'));
 await page.screenshot({path:proof+'/'+width+'-main.png'});
 await root.getByRole('button',{name:/^(?:一時停止|Pause|いちじていし)$/}).click();await root.locator('.clash-rpg-quick').waitFor();
 const receipt={width,height,lang,mode,savedXp:saved.rpg.xp,claimed:saved.rpg.quests.posters.claimed,gear:saved.rpg.gear.hands,actualStoryPhase:await root.getAttribute('data-story-phase'),touchInputs:width<1000,errors};assert.deepEqual(errors,[]);console.log(JSON.stringify(receipt));await writeFile(proof+'/'+width+'.json',JSON.stringify(receipt,null,2));
 }catch(e){await page.screenshot({path:proof+'/'+width+'-failure.png',timeout:5000}).catch(()=>{});console.error('UI on failure:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,1000));throw e;}finally{await page.close();}
}}finally{await browser.close();}
