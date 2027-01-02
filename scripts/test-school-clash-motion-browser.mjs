import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import {skipPair} from './school-clash-rival-driver.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-motion-proof';await mkdir(proof,{recursive:true});const external=base.startsWith('https://');
if(external&&(base!=='https://yiictsc.github.io/math-rogue/'||!/^[a-f0-9]{40}$/.test(process.env.CONFIRMED_PUBLISHED_SHA||'')))throw Error('Public test only after verified deploy');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:external&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 for(const [width,height,duel] of [[1200,720,true],[390,844,false],[844,390,false]].filter(x=>!process.env.CLASH_MOTION_WIDTH||x[0]===+process.env.CLASH_MOTION_WIDTH)){
  const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block',ignoreHTTPSErrors:true}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));await page.addInitScript(()=>{localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));});
  await page.goto(base+(external?'?adminDebug=1':'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT'),{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
  const notice=page.locator('[aria-labelledby="web-play-limit-title"]');if(external){await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!/}).click();}
  const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
  for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる/}).first();if(!await b.count())break;await b.click();}
  if(external)await page.getByRole('button',{name:/^(?:ミニゲーム|Mini[ -]?Games?)$/i}).click({timeout:120000});
  const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]'),setup=page.locator('[data-school-clash="setup"]');await entry.waitFor({timeout:150000});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();await entry.click();await setup.waitFor({timeout:60000});
  const root=page.locator(duel?'[data-school-clash="match"]':'[data-school-clash="story"][data-story-rogue="true"]'),name=width+'-'+height+'-'+(duel?'duel':'story');
  if(duel){await setup.getByRole('button',{name:/^(練習|Training)$/}).click();await root.waitFor();await page.waitForFunction(()=>document.querySelector('[data-model-ready]')?.dataset.modelReady==='true'&&document.querySelector('[data-match-phase]')?.dataset.matchPhase==='fight',null,{timeout:90000});}
  else{await setup.locator('select').last().selectOption('0');await setup.locator('[data-clash-rogue-start]').click();await root.locator('[data-rogue-start]').waitFor({timeout:90000});await root.locator('[data-rogue-seed]').fill('12831');await root.locator('[data-rogue-start]').click();await skipPair(page);await enterSchoolChapter(page,root);await root.locator('[data-rogue-route="street"]').click();}
  const ready=()=>root.evaluate((r,duel)=>{const a=r.dataset,c=r.querySelector(duel?'canvas[data-sprite-frames]':'canvas');return {x:+(duel?a.playerX:a.storyX),z:+(duel?0:a.storyZ),dash:(duel?a.playerDash:a.storyDash)==='true',frame:+(duel?c.dataset.spriteFrames?.split(',')[0]:c.dataset.storySpriteFrame),hp:+(duel?a.cpuHp:a.storyHp),cpuX:+a.cpuX,cpuY:+a.cpuY,grab:duel?a.cpuGrabbed==='true':+a.storyGrab>=0,flight:duel?a.cpuFlight==='true':JSON.parse(a.storyFlight),foes:duel?[]:JSON.parse(a.storyRivals),score:+a.storyScore,stun:+a.storyStun};},duel);
  await page.evaluate(duel=>{window.motionProof={frames:{},seen:[],flights:[],events:[]};for(const type of ['keydown','keyup','pointerdown','pointerup'])window.addEventListener(type,e=>{const key=e.code||e.target.closest?.('button')?.dataset?.storyInput||'';if(key==='KeyD'||key==='right'||key==='KeyA'||key==='left')window.motionProof.events.push({type,key,time:e.timeStamp});},true);const observe=()=>{const r=document.querySelector(duel?'[data-school-clash="match"]':'[data-school-clash="story"]');if(r){const a=r.dataset,c=r.querySelector(duel?'canvas[data-sprite-frames]':'canvas'),frame=+(duel?c?.dataset.spriteFrames?.split(',')[0]:c?.dataset.storySpriteFrame),dash=(duel?a.playerDash:a.storyDash)==='true',grab=duel?a.cpuGrabbed==='true':+a.storyGrab>=0,flights=duel?(a.cpuFlight==='true'?[{x:+a.cpuX,h:+a.cpuY,hitIds:[]}]:[]):JSON.parse(a.storyFlight||'[]');
   window.motionProof.seen.push({frame,dash,grab,flights,x:+(duel?a.playerX:a.storyX),hp:+(duel?a.cpuHp:a.storyHp),score:+a.storyScore});
   if(flights.length)window.motionProof.flights.push(...flights);
   if(c&&frame>=60&&frame<=67&&!window.motionProof.frames[frame]){try{window.motionProof.frames[frame]=c.toDataURL('image/png');}catch{}}
  }requestAnimationFrame(observe);};requestAnimationFrame(observe);},duel);
  let cdp,points={};
  if(!duel){cdp=await page.context().newCDPSession(page);for(const k of ['right','left','up','down','guard','throw']){const b=await root.locator('[data-story-input="'+k+'"]').boundingBox();assert.ok(b&&b.width>30&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1);points[k]={x:b.x+b.width/2,y:b.y+b.height/2};}}
  const down=async k=>{if(duel)await page.keyboard.down({right:'KeyD',left:'KeyA',throw:'KeyU'}[k]);else await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...points[k],id:1}]});};
  const up=async k=>{if(duel)await page.keyboard.up({right:'KeyD',left:'KeyA',throw:'KeyU'}[k]);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  const noDash=async(kind,first,gap,second)=>{const start=await page.evaluate(()=>window.motionProof.seen.length);await down(kind);await page.waitForTimeout(first);await up(kind);await page.waitForTimeout(gap);await down(kind);await page.waitForTimeout(second);await up(kind);await page.waitForTimeout(90);assert.equal(await page.evaluate(start=>window.motionProof.seen.slice(start).some(v=>v.dash),start),false);};
  await noDash('left',240,45,40);await noDash('right',40,430,40);await page.waitForTimeout(420);
  let before=await ready();let dashed=false;
  for(let attempt=0;attempt<3&&!dashed;attempt++){
   const from=await page.evaluate(()=>window.motionProof.seen.length);await down('right');await page.waitForTimeout(width===390?40:50);await up('right');await page.waitForTimeout(55);await down('right');
   try{await page.waitForFunction(duel=>{const a=document.querySelector(duel?'[data-school-clash="match"]':'[data-school-clash="story"]')?.dataset;return (duel?a?.playerDash:a?.storyDash)==='true';},duel,{timeout:2000});await page.waitForTimeout(35);dashed=true;}catch(err){const observed=await page.evaluate(from=>window.motionProof.seen.slice(from).some(v=>v.dash),from);if(observed)dashed=true;else console.log('Dash timing diagnostic',name,attempt+1,JSON.stringify(await page.evaluate(()=>window.motionProof.events.slice(-8))));}finally{await up('right');}
   if(!dashed)await page.waitForTimeout(450);
  }
  assert.ok(dashed,'No physical double-tap dash observed');
  await page.waitForFunction(duel=>{const a=document.querySelector(duel?'[data-school-clash="match"]':'[data-school-clash="story"]')?.dataset;return (duel?a?.playerDash:a?.storyDash)==='false';},duel,{timeout:3000});const after=await ready();assert.ok(after.x>before.x+(duel?.12:8));console.log('Actual physical dash and release/long/interval negatives',name,before.x,after.x);await page.screenshot({path:proof+'/'+name+'-after-dash.png'});
  if(duel){
   const v=await ready();if(Math.abs(v.cpuX-v.x)>.70){const dir=v.cpuX>=v.x?'right':'left';await down(dir);try{await page.waitForFunction(()=>{const a=document.querySelector('[data-player-x]')?.dataset;return Math.abs(+a.cpuX-+a.playerX)<=.70;},null,{timeout:20000});}finally{await up(dir);}}
   const pre=await ready();await page.keyboard.press('KeyU');await page.waitForFunction(()=>window.motionProof.seen.some(v=>v.grab),null,{timeout:6000});await page.waitForFunction(()=>window.motionProof.flights.length>0,null,{timeout:6000});await page.waitForFunction(()=>document.querySelector('[data-cpu-flight]')?.dataset.cpuFlight==='false'&&+document.querySelector('[data-cpu-y]').dataset.cpuY===0,null,{timeout:6000});const end=await ready();assert.ok(end.hp<pre.hp&&Math.abs(end.cpuX-pre.cpuX)>.5,JSON.stringify({pre,end}));await page.screenshot({path:proof+'/'+name+'-landed.png'});console.log('Actual duel grab, throw and landing',pre.hp,end.hp,pre.cpuX,end.cpuX);
  }else{
   await down('right');try{await page.waitForFunction(()=>+document.querySelector('[data-story-enemies]').dataset.storyEnemies>0,null,{timeout:20000});}finally{await up('right');}
   // Approach with shield held, allowing two mobile rivals to actually converge
   // in the same lane. Their positions are read from the live game's public HUD,
   // no test write or direct simulation action.
   let landed=false;
   for(let attempt=0;attempt<4&&!landed;attempt++){
    await page.waitForFunction(()=>{const a=document.querySelector('[data-story-move]')?.dataset;return a?.storyMove==='none'&&+a.storyStun<=0;},null,{timeout:12000});
    await down('guard');try{await page.waitForFunction(()=>{const a=document.querySelector('[data-story-rivals]').dataset,px=+a.storyX,pz=+a.storyZ,foes=JSON.parse(a.storyRivals);return foes.some(e=>e.kind!==2&&e.x-px>=-12&&e.x-px<=65&&Math.abs(e.z-pz)<.16)&&foes.filter(e=>e.x-px>=-12&&e.x-px<=125&&Math.abs(e.z-pz)<.17).length>=2&&+a.storyStun<=0;},null,{timeout:15000});}finally{await up('guard');}
    const pre=await ready(),index=await page.evaluate(()=>window.motionProof.seen.length),flightIndex=await page.evaluate(()=>window.motionProof.flights.length);
    console.log('Story throw attempt',name,attempt+1,JSON.stringify({x:pre.x,z:pre.z,hp:pre.hp,foes:pre.foes}));
    await down('throw');await page.waitForTimeout(45);await up('throw');
    try{
     await page.waitForFunction(index=>window.motionProof.seen.slice(index).some(v=>v.grab),index,{timeout:6000});
     await page.waitForFunction(flightIndex=>window.motionProof.flights.slice(flightIndex).some(f=>f.hitIds.length>0),flightIndex,{timeout:6000});
     await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-story-flight]').dataset.storyFlight).length===0,null,{timeout:6000});
     const end=await ready();assert.ok(end.score>pre.score);const hits=await page.evaluate(flightIndex=>[...new Set(window.motionProof.flights.slice(flightIndex).flatMap(f=>f.hitIds))],flightIndex);await page.screenshot({path:proof+'/'+name+'-landed.png'});assert.ok(hits.length>=1);console.log('Actual story grab, throw and collateral',name,hits,pre.score,end.score);landed=true;
    }catch(err){console.log('Story throw avoided/interrupted; retry real approach',name,attempt+1,JSON.stringify(await ready()),String(err));}
   }
   assert.ok(landed,'No landed collateral throw after four genuine attempts');await cdp.detach();
  }
  const receipt=await page.evaluate(()=>window.motionProof);
  assert.ok(receipt.seen.some(v=>v.dash&&v.frame>=60&&v.frame<=62));assert.ok(receipt.seen.some(v=>v.grab));assert.ok(receipt.seen.some(v=>v.frame===65),'actual lift cel rendered');assert.ok(receipt.seen.some(v=>v.frame===66),'actual release cel rendered');assert.ok(receipt.seen.some(v=>v.flights.length));
  assert.deepEqual(errors,[]);const frames={};for(const [id,uri] of Object.entries(receipt.frames)){if(uri?.startsWith('data:image/png;base64,')){const b=Buffer.from(uri.split(',')[1],'base64');if(b.length>7000){await writeFile(proof+'/'+name+'-frame-'+id+'.png',b);frames[id]=b.length;}}}
  const hitIds=[...new Set(receipt.flights.flatMap(f=>f.hitIds))];if(!duel)assert.ok(hitIds.length>0);await writeFile(proof+'/'+name+'-motion-receipt.json',JSON.stringify({frames,seen:receipt.seen,flights:receipt.flights,hitIds},null,2));console.log('PASS actual motion',name,'frames',Object.keys(frames),'collateral',hitIds);await page.close();
 }
}finally{await browser.close();}
