import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {captureDuelCanvas,skipPair} from './school-clash-rival-driver.mjs';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-pair-proof';await mkdir(proof,{recursive:true});
const external=base.startsWith('https://');if(external&&(base!=='https://yiictsc.github.io/math-rogue/'||!/^[a-f0-9]{40}$/.test(process.env.CONFIRMED_PUBLISHED_SHA||'')))throw Error('Public test only after verified deploy');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:external&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 for(const [width,height,hero,ally] of (process.env.CLASH_PAIR_NEW==='1'?(process.env.CLASH_PAIR_REVERSE==='1'?[[1200,720,10,6],[390,844,11,7],[844,390,9,8]]:[[1200,720,6,10],[390,844,7,11],[844,390,8,9]]):[[1200,720,0,1],[390,844,2,4],[844,390,5,3]]).filter(x=>!process.env.CLASH_PAIR_WIDTH||x[0]===+process.env.CLASH_PAIR_WIDTH)){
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
 const move=async(dir,capture=true)=>{
  const key=dir==='left'?'KeyA':'KeyD';const expectedFace=dir==='left'?-1:1;
  const start=+(await m.getAttribute('data-player-x'));let touch,image=null,observed=null;
  // Observe the actual completed render attributes in the page itself. Remote polling
  // can miss cels under load and a short half-traverse cannot cover the whole cycle.
  await cv.evaluate((c,face)=>{
   const old=window.walkCapture;old?.observer.disconnect();
   const frames=new Set(),facings=new Set(),sample=()=>{const f=+(c.dataset.spriteFrames||'').split(',')[0],d=+(c.dataset.spriteFacing||'').split(',')[0];if(f>=68&&f<=75&&d===face){frames.add(f);facings.add(d)}};
   const observer=new MutationObserver(sample);observer.observe(c,{attributes:true,attributeFilter:['data-sprite-frames','data-sprite-facing']});sample();window.walkCapture={frames,facings,observer};
  },expectedFace);
  try{
   if(width<1000){const b=await m.locator('[data-input="'+dir+'"]').boundingBox();assert.ok(b&&b.width>30&&b.y+b.height<=height+1);touch=await page.context().newCDPSession(page);await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});}else await page.keyboard.down(key);
   if(capture){await page.waitForFunction(({start,face})=>{const m=document.querySelector('[data-school-clash="match"]'),c=m?.querySelector('canvas[data-model-revision]'),f=+(c?.dataset.spriteFrames||'').split(',')[0],d=+(c?.dataset.spriteFacing||'').split(',')[0];return Math.abs(+m.dataset.playerX-start)>1.1&&f>=68&&f<=75&&d===face;},{start,face:expectedFace},{timeout:12000});image=(await captureDuelCanvas(page))?.img;}
   // Training dummy may be pushed to right boundary; player naturally stops at +4.38.
   await page.waitForFunction(dir=>{const x=+document.querySelector('[data-school-clash="match"]').dataset.playerX;return dir==='left'?x<=-4.95:x>=4.15;},dir,{timeout:18000});
  }finally{
   if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}else await page.keyboard.up(key);
   observed=await cv.evaluate(()=>{const q=window.walkCapture;q.observer.disconnect();return{frames:[...q.frames],facings:[...q.facings]}});
  }
  const end=+(await m.getAttribute('data-player-x'));
  await page.waitForFunction(()=>+(document.querySelector('canvas[data-model-revision]')?.dataset.spriteFrames||'').split(',')[0]<4,null,{timeout:5000});
  if(capture){assert.ok(image,'actual nonblack moving render');assert.ok(Math.abs(end-start)>8,JSON.stringify({width,dir,start,end}));assert.ok(observed.facings.includes(expectedFace),JSON.stringify(observed));await writeFile(proof+'/walk-'+width+'-'+dir+'.png',Buffer.from(image.split(',')[1],'base64'));}
  return{dir,...observed,start,end};
 };
 // First walk to the far side, then make full traverses in both directions.
 // If a heavily loaded renderer misses a cel, repeat a genuine traverse rather
 // than lowering the required eight distinct atlas frames.
 await move('right',false);
 const totals={left:new Set(),right:new Set()},passes=[];
 for(let i=0;i<3;i++){for(const dir of ['left','right']){const receipt=await move(dir);passes.push(receipt);receipt.frames.forEach(f=>totals[dir].add(f));}if(totals.left.size===8&&totals.right.size===8)break;}
 assert.equal(totals.left.size,8,JSON.stringify({width,dir:'left',passes}));assert.equal(totals.right.size,8,JSON.stringify({width,dir:'right',passes}));
 const left={frames:[...totals.left],facings:[-1]},right={frames:[...totals.right],facings:[1]};await writeFile(proof+'/walk-'+width+'-receipt.json',JSON.stringify({hero,passes,left,right},null,2));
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
