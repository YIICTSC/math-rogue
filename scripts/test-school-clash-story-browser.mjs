import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import {skipPair,playRival} from './school-clash-rival-driver.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5197/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-story';await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
for(const [width,height,full] of (process.env.CLASH_STORY_MOBILE_ONLY==='1'?[[390,844,false],[844,390,false]]:[[1200,720,true],[390,844,false],[844,390,false]]).filter(x=>!process.env.CLASH_STORY_WIDTH||x[0]===+process.env.CLASH_STORY_WIDTH)){
 const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>console.error('Browser page crashed',width,height,errors));
 await page.addInitScript(()=>{localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));});
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]'),setup=page.locator('[data-school-clash="setup"]');if(!await entry.isVisible()){const mini=page.getByRole('button',{name:/^(?:ミニゲーム|Mini[ -]?Games?)$/i});await mini.waitFor({timeout:120000});await mini.click();}await entry.waitFor({timeout:150000});await entry.click();await setup.waitFor({timeout:30000});await setup.locator('select').last().selectOption('0');await setup.locator('[data-clash-story-start]').click();const m=page.locator('[data-school-clash="story"]');await m.waitFor();await skipPair(page,'opening',proof,'story-'+width);await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]'),null,{timeout:90000});await enterSchoolChapter(page,m);await page.waitForFunction(()=>document.querySelector('[data-story-phase="play"]'));
 const field=m.locator('canvas');await field.waitFor();
 // Save the actual rendered canvas (and its live HUD text) without waiting on Chromium's compositor screenshot pipeline.
 // Full-page screenshot can hang under CI's GPU software compositor even when game state and canvas are responsive.
 const capture=async name=>{const frame=await field.evaluate(c=>({png:c.toDataURL('image/png'),width:c.width,height:c.height,hud:c.closest('main')?.innerText,phase:c.closest('main')?.dataset.storyPhase}));assert.ok(frame.width>=300&&frame.height>=150&&frame.png.startsWith('data:image/png;base64,'));const img=Buffer.from(frame.png.split(',')[1],'base64');assert.ok(img.length>10000);await writeFile(proof+'/'+name+'.png',img);await writeFile(proof+'/'+name+'.json',JSON.stringify({width:frame.width,height:frame.height,hud:frame.hud,phase:frame.phase},null,2));}; 
const get=()=>m.evaluate(el=>{const a=el.dataset;return {phase:a.storyPhase,stage:+a.storyStage,wave:+a.storyWave,x:+a.storyX,z:+a.storyZ,face:+a.storyFace,meter:+a.storyMeter,hp:+a.storyHp,move:a.storyMove,stun:+a.storyStun,score:+a.storyScore,foes:JSON.parse(a.storyRivals),cam:+el.querySelector('canvas').dataset.storyCamera};});assert.equal((await field.getAttribute('data-story-panorama')),'sunset');
 if(!full){
   const right=m.locator('[data-story-input="right"]');const b=await right.boundingBox();assert.ok(b&&b.width>30&&b.x>=0&&b.y+b.height<=height+1);const before=(await get()).x,cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});try{await page.waitForFunction(()=>+document.querySelector('[data-story-enemies]').dataset.storyEnemies>0,null,{timeout:20000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}await capture('story-'+width);assert.ok((await get()).x>before+80);assert.ok((await get()).foes.length>0);assert.deepEqual(errors,[]);await m.getByRole('button',{name:/一時停止|Pause/}).click();await m.getByRole('button',{name:/キャラ選択へ|Character select/}).click();await setup.waitFor();console.log('Portrait/landscape actual touch movement and return PASS',width,height);await page.close();continue;
 }
 const pressed=new Set();const setKeys=async(keys)=>{for(const k of [...pressed])if(!keys.includes(k)){await page.keyboard.up(k);pressed.delete(k);}for(const k of keys)if(!pressed.has(k)){await page.keyboard.down(k);pressed.add(k);}};
 const seen=new Set(),bossSeen=new Set(),waves=new Set(),elites=new Set();let count=0,continues=0;const rivalWins=[];
 while(count++<4800){const s=await get();if(s.foes.length)waves.add(s.stage+'-'+s.wave);if(s.foes.some(e=>e.elite)&&!elites.has(s.stage)){elites.add(s.stage);await capture('stage-'+s.stage+'-elite');}if(s.phase==='win'){await setKeys([]);await capture('story-all-clear');assert.ok(s.score>10000);break;}if(s.phase==='lose'){await setKeys([]);const again=m.getByRole('button',{name:/コンティニュー|Continue/});assert.ok(continues<2&&await again.isVisible(),'Campaign exhausted its actual continues: '+JSON.stringify(s));continues++;console.log('Actual continue',continues,'stage',s.stage+1);await again.click();continue;}if(s.phase==='rival'){await setKeys([]);const r=await playRival(page,m,s.stage,proof,'classic');if(r.result===0)rivalWins.push(r.rival);continue;}if(s.phase==='ending'){await setKeys([]);await skipPair(page,'ending',proof,'story-'+width);continue;}if(s.phase==='clear'||s.phase==='intro'){await setKeys([]);if(s.phase==='clear'){console.log('Actual stage clear',s.stage+1,'score',s.score,'HP',s.hp,'continues',continues);await capture('stage-'+s.stage+'-clear');await m.getByRole('button',{name:/ライバルへ|To rival|次のステージ|Next stage/}).click();}else await enterSchoolChapter(page,m);continue;}
 const e=s.foes.sort((a,b)=>Math.abs(a.x-s.x)+Math.abs(a.z-s.z)*170-(Math.abs(b.x-s.x)+Math.abs(b.z-s.z)*170))[0];let keys=[];
 if(!e){keys=['KeyD'];}else{
  if(!seen.has(s.stage)){seen.add(s.stage);await capture('stage-'+s.stage+'-wave');}
  if(s.foes.some(e=>e.kind===2)&&!bossSeen.has(s.stage)){bossSeen.add(s.stage);await capture('stage-'+s.stage+'-boss');}
  const dx=e.x-s.x,dz=e.z-s.z,dir=dx<0?'KeyA':'KeyD';
  if(s.move!=='none'||s.stun>0)keys=[];
  else if(Math.abs(dz)>.105)keys=[...(Math.abs(dx)>75?[dir]:[]),dz>0?'KeyS':'KeyW'];
  else if(Math.abs(dx)>73||((dx<0&&s.face>0)||(dx>0&&s.face<0)))keys=[dir];
  else if(e.pose==='wind'&&s.hp<20)keys=['ShiftLeft'];else if(s.meter>=40&&s.foes.length>1)keys=['KeyL'];else keys=['KeyJ'];
 }
 await setKeys(keys);await page.waitForTimeout(55);
 }
 assert.equal((await get()).phase,'win',JSON.stringify(await get()));assert.equal(new Set(rivalWins).size,3);assert.equal(seen.size,3);assert.equal(bossSeen.size,3);assert.equal(waves.size,15);assert.equal(elites.size,3);assert.deepEqual(errors,[]);await m.getByRole('button',{name:/キャラ選択へ|Character select/}).click();await setup.waitFor();console.log('Actual three stage campaign, 15 waves, 3 elites and 3 bosses, victory, progression and return PASS');await page.close();
 }
}finally{await browser.close();}
