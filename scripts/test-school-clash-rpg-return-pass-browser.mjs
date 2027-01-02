import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/school-clash-return-proof';await mkdir(proof,{recursive:true});
// Formal run starts from a preceding actual campaign receipt. Local component
// QA can separately exercise the same UI routine with engine-created fixture.
const raw=await readFile(proof+'/rogue-1-settled.json','utf8'),cp=JSON.parse(raw);
assert.equal(cp.phase,'intro');assert.equal(cp.stage,2);assert.deepEqual(cp.rpg.completed,[0,1]);assert.equal(cp.rpg.travelKey,true);assert.ok(cp.rpg.visited.includes('arcade'));assert.ok(cp.rpg.items.pass>0);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const copies=[
 [1200,720,'JAPANESE','景品キャッチ練習','終了','進捗を保存','技能チャレンジを終了してから帰路パスを使えます。'],
 [390,844,'HIRAGANA','けいひん キャッチ','しゅうりょう','しんちょく ほぞん','チャレンジを とじてから きろパスを つかえます。'],
 [844,390,'ENGLISH','Prize catch','Close','Save progress','Close the arcade challenge before using the return pass.']
];
try{for(const [width,height,lang,startText,closeText,saveText,reasonText] of copies){
 const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({raw,lang})=>{localStorage.setItem('pixel_spire_language_mode_v1',lang);localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));if(!localStorage.getItem('school-clash-rogue-run:v1'))localStorage.setItem('school-clash-rogue-run:v1',raw);},{raw,lang});
 const key='school-clash-rogue-run:v1',read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const open=async()=>{
  await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});
  await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
  const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!|わかった/}).click();
  const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
  for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる|とじる/}).first();if(!await b.count())break;await b.click();}
  const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]');if(!await entry.isVisible())await page.getByRole('button',{name:/^(?:ミニゲーム|みにげーむ|Mini[ -]?Games?)$/i}).click();await entry.waitFor({timeout:120000});await entry.click();
  const setup=page.locator('[data-school-clash="setup"]');await setup.waitFor();await setup.locator('select').last().selectOption(String(cp.difficulty));await setup.locator('[data-clash-rogue-start]').click();
  const root=page.locator('[data-school-clash="story"]');await root.waitFor({timeout:90000});await root.locator('[data-rogue-resume]').click();const panel=page.locator('[data-testid=school-rpg-panel]');await panel.waitFor({timeout:30000});assert.equal(await root.getAttribute('data-story-stage'),'2');return panel;
 };
 let panel=await open();const overview=async()=>{await panel.locator('nav button').nth(0).click();const b=panel.locator('[data-district-overview]');if(await b.isVisible())await b.click();};
 const save=async()=>{await overview();await panel.getByRole('button',{name:saveText,exact:true}).click();};
 const gear=async()=>panel.locator('nav button').nth(2).click();
 await overview();if(!await panel.locator('[data-rpg-area="arcade"][data-selected=true]').count()){await panel.locator('[data-rpg-area="arcade"]').click();await panel.locator('[data-rpg-area="arcade"][data-selected=true]').waitFor();}
 await save();const initial=await read();assert.equal(initial.rpg.area,'arcade');assert.ok(initial.rpg.items.pass>0);assert.notEqual(initial.rpg.checkpointArea,'arcade');
 await panel.getByRole('button',{name:startText,exact:true}).click();await panel.locator('.school-rpg-arcade').waitFor();await save();const active=await read();assert.equal(active.rpg.arcade.mode,'prize');assert.equal(active.rpg.arcade.done,false);assert.equal(active.rpg.items.pass,initial.rpg.items.pass);
 await gear();const pass=()=>panel.locator('[data-rpg-item="pass"]');assert.ok(await pass().isDisabled());const reason=panel.locator('[data-rpg-return-block="arcade"]');assert.equal(await reason.textContent(),reasonText);await pass().scrollIntoViewIfNeeded();await page.screenshot({path:proof+'/return-pass-'+width+'-blocked.png'});await save();const still=await read();assert.equal(still.rpg.items.pass,initial.rpg.items.pass);assert.equal(still.rpg.area,'arcade');assert.equal(still.rpg.arcade.done,false);
 // Real reload of the save made with an active round; do not reset checkpoint.
 panel=await open();await overview();await panel.getByRole('button',{name:closeText,exact:true}).waitFor();await gear();assert.ok(await pass().isDisabled());
 await overview();await panel.getByRole('button',{name:closeText,exact:true}).click();await gear();assert.ok(await pass().isEnabled());await pass().click();await save();const returned=await read();assert.equal(returned.rpg.area,initial.rpg.checkpointArea);assert.equal(returned.rpg.items.pass??0,initial.rpg.items.pass-1);assert.equal(returned.rpg.arcade,null);assert.equal(returned.rpg.xp,initial.rpg.xp);assert.equal(returned.rpg.credits,initial.rpg.credits);assert.deepEqual(returned.rpg.collectibles,initial.rpg.collectibles);await page.screenshot({path:proof+'/return-pass-'+width+'-returned.png'});
 panel=await open();await overview();await panel.locator('[data-rpg-area="'+returned.rpg.area+'"][data-selected=true]').waitFor();const destination=panel.locator('[data-rpg-area]:enabled').first();assert.ok(await destination.count());await destination.click();await save();const mobile=await read();assert.notEqual(mobile.rpg.area,returned.rpg.area);assert.equal(mobile.rpg.arcade,null);assert.deepEqual(errors,[]);
 const receipt={width,height,lang,initial:initial.rpg.area,return:returned.rpg.area,passBefore:initial.rpg.items.pass,passAfter:returned.rpg.items.pass??0,activeReload:true,actualReturnReload:true,travelAfterReload:mobile.rpg.area,unchangedXp:returned.rpg.xp,errors};await writeFile(proof+'/return-pass-'+width+'.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));await page.close();
}}finally{await browser.close();}
