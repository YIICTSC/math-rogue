import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {captureDuelCanvas,skipPair} from './school-clash-rival-driver.mjs';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-pair-proof';await mkdir(proof,{recursive:true});
const external=base.startsWith('https://');if(external&&(base!=='https://yiictsc.github.io/math-rogue/'||!/^[a-f0-9]{40}$/.test(process.env.CONFIRMED_PUBLISHED_SHA||'')))throw Error('Public test only after verified deploy');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:external&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 for(const [width,height,hero,ally] of [[1200,720,0,1],[390,844,2,4],[844,390,5,3]].filter(x=>!process.env.CLASH_PAIR_WIDTH||x[0]===+process.env.CLASH_PAIR_WIDTH)){
 const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block',ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0.8}));const q=window.pairProof={audio:[]};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){if(!q.audio.includes(this))q.audio.push(this);return original.apply(this,args);};});
 const setup=page.locator('[data-school-clash="setup"]');
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:150000}).catch(async e=>{console.error('Startup',await page.locator('#startup-status').innerText().catch(()=>'?'),errors);throw e;});
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]');if(!await entry.isVisible()){const mini=page.getByRole('button',{name:/^(?:ミニゲーム|Mini[ -]?Games?)$/i});await mini.waitFor({timeout:120000});await mini.click();}await entry.waitFor({timeout:120000});await entry.click();await setup.waitFor({timeout:60000});console.log('Actual debug chooser and character screen',width);
 await setup.locator('[data-team-slot="0"]').click();await setup.locator('[data-roster="'+hero+'"]').click();await setup.locator('[data-roster="'+ally+'"]').click();
 if(process.env.CLASH_PAIR_ONLY!=='1'){
 // Real movement frames on all three form factors, pause at wall, then reverse.
 await setup.getByRole('button',{name:/^(練習|Training)$/}).click();
 const m=page.locator('[data-school-clash="match"]'),cv=m.locator('canvas[data-model-revision]');await m.waitFor();await cv.waitFor({timeout:90000});await page.waitForFunction(()=>document.querySelector('[data-model-ready=true]')?.dataset.matchPhase==='fight',null,{timeout:90000});
 const move=async(dir)=>{
  const key=dir==='left'?'KeyA':'KeyD';let touch;
  if(width<1000){const b=await m.locator('[data-input="'+dir+'"]').boundingBox();assert.ok(b&&b.width>30&&b.y+b.height<=height+1);touch=await page.context().newCDPSession(page);await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});}else await page.keyboard.down(key);
  const frames=new Set(),facings=new Set(),start=+(await m.getAttribute('data-player-x'));let image=null;
  for(let i=0;i<220;i++){
   const f=+(await cv.getAttribute('data-sprite-frames')).split(',')[0];if(f>=68&&f<=75){frames.add(f);facings.add(+(await cv.getAttribute('data-sprite-facing')).split(',')[0]);if(!image&&frames.size>=3){image=(await captureDuelCanvas(page))?.img;}}
   const x=+(await m.getAttribute('data-player-x'));if((dir==='left'&&x<=-4.95)||(dir==='right'&&x>=4.95))break;await page.waitForTimeout(24);
  }
  const end=+(await m.getAttribute('data-player-x'));if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}else await page.keyboard.up(key);
  assert.ok(Math.abs(end-start)>2);assert.ok(facings.has(dir==='left'?-1:1),JSON.stringify([...facings]));assert.ok(frames.size>=5,JSON.stringify({width,dir,frames:[...frames],start,end}));
  assert.ok(image,'actual nonblack render');await writeFile(proof+'/walk-'+width+'-'+dir+'.png',Buffer.from(image.split(',')[1],'base64'));return{dir,frames:[...frames],facings:[...facings],start,end};
 };
 const left=await move('left'),right=await move('right');assert.equal(new Set([...left.frames,...right.frames]).size,8);await page.waitForTimeout(150);assert.ok(+(await cv.getAttribute('data-sprite-frames')).split(',')[0]<4);
 console.log('Real walking, all 8 frames, flip and stopped at bounds',width,JSON.stringify({hero,left,right}));
 await m.getByRole('button',{name:/一時停止|Pause/}).click();await m.getByRole('button',{name:/キャラ選択へ|Character select/}).click();await setup.waitFor();
 if(process.env.CLASH_WALK_ONLY==='1'){await page.close();continue;}
 }
 await setup.locator('[data-clash-story-start]').click();const pair=page.locator('[data-pair-scene="opening"]');await pair.waitFor({timeout:90000});console.log('Pair scene mounted',width);await page.waitForFunction(()=>document.querySelector('[data-pair-image="ready"]'),null,{timeout:90000});
 const bounds=await pair.evaluate(el=>{const r=el.getBoundingClientRect(),buttons=[...el.querySelectorAll('button')].map(b=>{const x=b.getBoundingClientRect();return {x:x.x,y:x.y,right:x.right,bottom:x.bottom};});const img=el.querySelector('img');return {w:r.width,h:r.height,buttons,img:img.currentSrc,width:img.naturalWidth,height:img.naturalHeight};});
 assert.ok(bounds.buttons.every(b=>b.x>=0&&b.y>=0&&b.right<=width+1&&b.bottom<=height+1),JSON.stringify(bounds));assert.equal(await pair.getAttribute('data-pair-lead'),String(hero));assert.equal(await pair.getAttribute('data-pair-ally'),String(ally));
 const clip=(scene,line)=>page.waitForFunction(({scene,line})=>window.pairProof.audio.some(a=>a.src.includes('school-clash-pair-stories/')&&a.src.includes('-'+scene+'-'+line+'.ogg')&&a.currentTime>.08&&!a.paused),{scene,line},{timeout:20000});
 await clip('opening',1);const line1=await pair.locator('.clash-pair-dialogue p').textContent();await pair.locator('[data-pair-pause]').click();await page.waitForFunction(()=>window.pairProof.audio.filter(a=>a.src.includes('school-clash-pair-stories/')).every(a=>a.paused||a.ended));await pair.locator('[data-pair-replay]').click();await clip('opening',1);
 await pair.locator('[data-pair-next]').click();await clip('opening',2);assert.equal(await pair.getAttribute('data-pair-line'),'1');assert.notEqual(await pair.locator('.clash-pair-dialogue p').textContent(),line1);
 const actual=await pair.evaluate(el=>{const img=el.querySelector('img'),c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);return {png:c.toDataURL('image/png'),hud:el.innerText,media:window.pairProof.audio.filter(a=>a.src.includes('school-clash-pair-stories/')).map(a=>({src:a.src,time:a.currentTime,duration:a.duration,paused:a.paused,volume:a.volume}))};});await writeFile(proof+'/pair-'+width+'.png',Buffer.from(actual.png.split(',')[1],'base64'));delete actual.png;await writeFile(proof+'/pair-'+width+'.json',JSON.stringify({bounds,...actual},null,2));
 await page.screenshot({path:proof+'/pair-'+width+'-screen.png',timeout:15000}).catch(e=>console.log('Compositor capture unavailable; direct scene image and actual DOM/audio receipt saved',String(e)));
 await pair.locator('[data-pair-skip]').click();await page.waitForFunction(()=>window.pairProof.audio.filter(a=>a.src.includes('school-clash-pair-stories/')).every(a=>a.paused||a.ended));
 const story=page.locator('[data-school-clash="story"]');await enterSchoolChapter(page,story);await page.waitForFunction(()=>document.querySelector('[data-story-phase=play]'),null,{timeout:60000});
 assert.deepEqual(errors,[]);console.log('Original pair illustration, responsive subtitle/control bounds, two distinct real voice clips, pause/replay and departure',width,JSON.stringify({hero,ally,bounds}));await page.close();
 }
}finally{await browser.close();}
