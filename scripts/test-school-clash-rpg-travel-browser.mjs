import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/school-clash-travel-proof';await mkdir(proof,{recursive:true});
// Source checkpoint must be created by the preceding ACTUAL full rogue browser test.
// No level, item, stage, or rival outcome is injected by this test.
const raw=await readFile(proof+'/rogue-1-settled.json','utf8'),cp=JSON.parse(raw);assert.equal(cp.phase,'intro');assert.equal(cp.stage,2);assert.deepEqual(cp.rpg.completed,[0,1]);assert.equal(cp.rpg.travelKey,true);assert.ok(cp.rpg.visited.includes('club'));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1200,height:720},locale:'ja-JP',serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({raw})=>{localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));localStorage.setItem('school-clash-rogue-run:v1',raw);}, {raw});
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]');if(!await entry.isVisible())await page.getByRole('button',{name:/^(?:ミニゲーム|Mini[ -]?Games?)$/i}).click();await entry.waitFor({timeout:120000});await entry.click();
 const setup=page.locator('[data-school-clash="setup"]');await setup.waitFor();await setup.locator('select').last().selectOption(String(cp.difficulty));await setup.locator('[data-clash-rogue-start]').click();
 const root=page.locator('[data-school-clash="story"]');await root.waitFor({timeout:90000});await root.locator('[data-rogue-resume]').click();
 const panel=page.locator('[data-testid=school-rpg-panel]');await panel.waitFor({timeout:30000});
 assert.equal(await root.getAttribute('data-story-stage'),'2');assert.equal(await root.getAttribute('data-rival-wins'),'2');
 if(await panel.locator('[data-district-overview]').isVisible())await panel.locator('[data-district-overview]').click();await panel.locator('[data-rpg-area=club]').click();await panel.locator('[data-rpg-area=club][data-selected=true]').waitFor();await page.screenshot({path:proof+'/travel-past-district.png'});
 await panel.getByRole('button',{name:'交流試合に挑む'}).click();await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]')?.dataset.storyPhase==='play',null,{timeout:30000});
 assert.equal(await root.getAttribute('data-story-stage'),'0');assert.notEqual(await root.getAttribute('data-rpg-side'),'-1');
 await page.waitForFunction(()=>document.querySelector('[data-school-clash=story] canvas')?.dataset.storyPanorama==='sunset',null,{timeout:30000});
 await page.screenshot({path:proof+'/travel-past-exhibition.png'});assert.match(await root.locator('.story-stage-label').innerText(),/部室・活動拠点/);
 // Play the real side battle and prove the suspended third chapter returns intact.
 for(let i=0;i<200&&await root.getAttribute('data-rpg-side')!=='-1';i++){const foes=JSON.parse(await root.getAttribute('data-story-rivals'));if(!foes.length){await page.waitForTimeout(100);continue;}const x=+await root.getAttribute('data-story-x'),z=+await root.getAttribute('data-story-z'),f=foes.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];const dx=f.x-x,dz=f.z-z,keys=[];if(dx>40)keys.push('ArrowRight');else if(dx< -40)keys.push('ArrowLeft');if(dz>.05)keys.push('ArrowDown');else if(dz<-.05)keys.push('ArrowUp');if(Math.abs(dx)<100&&Math.abs(dz)<.24)keys.push('KeyK');for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(100);for(const k of keys)await page.keyboard.up(k);}
 await panel.waitFor({timeout:12000});assert.equal(await root.getAttribute('data-story-stage'),'2');assert.equal(await root.getAttribute('data-rival-wins'),'2');if(await panel.locator('[data-district-overview]').isVisible())await panel.locator('[data-district-overview]').click();await panel.getByRole('button',{name:'進捗を保存'}).click();
 const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('school-clash-rogue-run:v1')));assert.deepEqual(restored.rpg.completed,[0,1]);assert.equal(restored.rpg.area,'club');assert.equal(restored.stage,2);assert.ok(restored.rpg.xp>cp.rpg.xp);assert.deepEqual(errors,[]);
 const result={actualPriorCheckpoint:true,mainChapter:2,backtrackedDistrict:'club',actualSideBackdrop:'sunset',rivalWins:2,oldXp:cp.rpg.xp,newXp:restored.rpg.xp,errors};await writeFile(proof+'/travel-past-receipt.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await page.close();
}finally{await browser.close();}
