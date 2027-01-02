import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import {skipPair} from './school-clash-rival-driver.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-combos-proof';await mkdir(proof,{recursive:true});const external=base.startsWith('https://');
if(external&&(base!=='https://yiictsc.github.io/math-rogue/'||!/^[a-f0-9]{40}$/.test(process.env.CONFIRMED_PUBLISHED_SHA||'')))throw Error('Public test only after verified deploy');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:external&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 for(const [width,height,mode,move] of [[1200,720,'duel','light'],[1200,720,'duel','heavy'],[390,844,'story','light'],[844,390,'story','heavy']]){
  const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block',ignoreHTTPSErrors:true}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));await page.addInitScript(()=>{localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));});
  await page.goto(base+(external?'?adminDebug=1':'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT'),{waitUntil:'domcontentloaded',timeout:180000});
  await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});const notice=page.locator('[aria-labelledby="web-play-limit-title"]');if(external){await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!/}).click();}
  const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
  for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる/}).first();if(!await b.count())break;await b.click();}
  if(external)await page.getByRole('button',{name:/^(?:ミニゲーム|Mini[ -]?Games?)$/i}).click({timeout:120000});
  const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]'),setup=page.locator('[data-school-clash="setup"]');await entry.waitFor({timeout:150000});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();await entry.click();await setup.waitFor({timeout:60000});
  const duel=mode==='duel',root=page.locator(duel?'[data-school-clash="match"]':'[data-school-clash="story"][data-story-rogue="true"]'),name=width+'-'+height+'-'+mode+'-'+move;
  if(duel){await setup.getByRole('button',{name:/^(練習|Training)$/}).click();await root.waitFor();await page.waitForFunction(()=>document.querySelector('[data-model-ready]')?.dataset.modelReady==='true'&&document.querySelector('[data-match-phase]')?.dataset.matchPhase==='fight',{},{timeout:90000});
   await page.keyboard.down('KeyD');try{await page.waitForFunction(()=>{const a=document.querySelector('[data-player-x]');return Math.abs(+a.dataset.playerX-+a.dataset.cpuX)<.78;},null,{timeout:30000});}finally{await page.keyboard.up('KeyD');}
  }else{
   await setup.locator('select').last().selectOption('0');await setup.locator('[data-clash-rogue-start]').click();await root.locator('[data-rogue-start]').waitFor({timeout:90000});await root.locator('[data-rogue-seed]').fill('12831');await root.locator('[data-rogue-start]').click();await skipPair(page);await enterSchoolChapter(page,root);await root.locator('[data-rogue-route="street"]').click();
   const ready=()=>root.evaluate(el=>({phase:el.dataset.storyPhase,x:+el.dataset.storyX,z:+el.dataset.storyZ,face:+el.dataset.storyFace,foes:JSON.parse(el.dataset.storyRivals),hp:+el.dataset.storyHp,chain:+el.dataset.storyChain,move:el.dataset.storyMove,score:+el.dataset.storyScore}));const cdp=await page.context().newCDPSession(page);
   const controls={};for(const k of ['right','left','up','down',move]){const b=await root.locator('[data-story-input="'+k+'"]').boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1);controls[k]={x:b.x+b.width/2,y:b.y+b.height/2};}
   const hold=async(keys,ms)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:keys.map((k,id)=>({...controls[k],id}))});await page.waitForTimeout(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...controls.right,id:1}]});try{await page.waitForFunction(()=>+document.querySelector('[data-story-enemies]').dataset.storyEnemies>0,null,{timeout:20000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   for(let n=0;n<50;n++){const v=await ready(),e=v.foes.sort((a,b)=>Math.abs(a.x-v.x)+Math.abs(a.z-v.z)*170-(Math.abs(b.x-v.x)+Math.abs(b.z-v.z)*170))[0];assert.ok(e);const dx=e.x-v.x,dz=e.z-v.z,dir=dx>0?'right':'left';if(Math.abs(dx)<65&&Math.abs(dz)<.12&&Math.sign(dx)===v.face)break;const keys=[];if(Math.abs(dx)>=65||Math.sign(dx)!==v.face)keys.push(dir);if(Math.abs(dz)>=.12)keys.push(dz>0?'down':'up');await hold(keys,Math.abs(dx)>100?120:45);if(n===49)throw Error('Could not reach rival '+JSON.stringify(v));}
   await cdp.detach();
  }
  // Capture real rendered frames without slowing gameplay. No simulation state is written by the test.
  await page.evaluate(({duel,move})=>{window.comboProof={frames:{},seen:[],hits:[]};const observe=()=>{const r=document.querySelector(duel?'[data-school-clash="match"]':'[data-school-clash="story"]');if(r){const a=r.dataset,chain=+(duel?a.playerChain:a.storyChain),frame=+(duel?r.querySelector('canvas[data-sprite-frames]')?.dataset.spriteFrames?.split(',')[0]:r.querySelector('canvas')?.dataset.storySpriteFrame),hp=+(duel?a.cpuHp:a.storyScore),pose=duel?a.playerPose:a.storyMove,combo=+(duel?a.playerCombo:a.storyCombo);
   if(pose===move){window.comboProof.seen.push({chain,frame,hp,combo});if(frame>=48&&(!window.comboProof.frames[frame])&&([50,54,58].includes(frame))){const c=duel?r.querySelector('canvas[data-sprite-frames]'):r.querySelector('canvas');if(c){try{window.comboProof.frames[frame]=c.toDataURL('image/png');}catch{}}}}
  }requestAnimationFrame(observe);};requestAnimationFrame(observe);},{duel,move});
  const action=root.locator(duel?'[data-input="'+move+'"]':'[data-story-input="'+move+'"]'),key=move==='light'?'KeyJ':'KeyK',tap=async()=>{if(duel)await page.keyboard.press(key);else await action.tap();};
  const max=move==='light'?2:1, get=()=>root.evaluate((r,duel)=>{const a=r.dataset;return {chain:+(duel?a.playerChain:a.storyChain),window:(duel?a.playerChainWindow:a.storyChainWindow)==='true',value:+(duel?a.cpuHp:a.storyScore),combo:+(duel?a.playerCombo:a.storyCombo),frame:+(duel?r.querySelector('canvas[data-sprite-frames]')?.dataset.spriteFrames?.split(',')[0]:r.querySelector('canvas')?.dataset.storySpriteFrame)};},duel);
  const before=await get();await tap();
  for(let n=0;n<max;n++){
   await page.waitForFunction(({duel,n})=>{const a=document.querySelector(duel?'[data-school-clash="match"]':'[data-school-clash="story"]')?.dataset;return +(duel?a?.playerChain:a?.storyChain)===n&&(duel?a?.playerChainWindow:a?.storyChainWindow)==='true';},{duel,n},{timeout:10000});
   await tap();console.log('Actual follow-up tap',name,n+1);
  }
  await page.waitForFunction(({duel,max,before})=>{const a=document.querySelector(duel?'[data-school-clash="match"]':'[data-school-clash="story"]')?.dataset;return +(duel?a?.playerChain:a?.storyChain)===max&&(duel?+a.playerCombo>=max+1&&+a.cpuHp<before.value:+a.storyCombo>=max+1&&+a.storyScore>before.value);},{duel,max,before},{timeout:10000});
  const final=await get();await page.screenshot({path:proof+'/'+name+'-hud.png'});await page.waitForTimeout(300);const observed=await page.evaluate(()=>window.comboProof);
  const expected=move==='light'?[50,54]:[58];for(const frame of expected){assert.ok(observed.seen.some(v=>v.frame===frame),'missing actual impact frame '+frame);const png=observed.frames[frame];if(png?.startsWith('data:image/png;base64,')){const bytes=Buffer.from(png.split(',')[1],'base64');if(bytes.length>7000)await writeFile(proof+'/'+name+'-impact-'+frame+'.png',bytes);}}
  assert.ok(observed.seen.some(v=>v.chain===max&&v.combo>=max+1));assert.deepEqual(errors,[]);await writeFile(proof+'/'+name+'-receipt.json',JSON.stringify({before,final,frames:[...new Set(observed.seen.map(x=>x.frame))],seen:observed.seen},null,2));console.log('PASS actual combo',name,before,final,[...new Set(observed.seen.map(x=>x.frame))]);await page.close();
 }
}finally{await browser.close();}
