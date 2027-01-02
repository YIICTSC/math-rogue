import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5191/';const proof=process.env.CLASH_QA_PROOF||'/tmp/clash-sprites-proof';await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const styles=['rush','meteor','prism','skyline','gale','resonance','star-crown','bloom','azure-wind','frost-order','astral-cross','dawn-hymn'];
const voices=['warrior','assassin','mage','dodgeball','caretaker','bard','akari','hiyori','ren','soma','lyria','aurene'];
try{
 for(const hero of (process.env.CLASH_TEST_HEROES?process.env.CLASH_TEST_HEROES.split(',').map(Number):[0,1,2,3,4,5])){
  const sizes=[[1200,720],[390,844],[844,390]], [width,height]=sizes[hero%3],name=`${hero}-${styles[hero]}-${width}x${height}`;
  const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:1}));
   window.clashVoiceProof={played:[],media:[]};
   const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){
    if(!window.clashVoiceProof.media.includes(this)){
     window.clashVoiceProof.media.push(this);
     this.addEventListener('timeupdate',()=>{if(this.currentTime>.025&&/school-clash-voices|high-school-voices/.test(this.currentSrc||this.src)&&!window.clashVoiceProof.played.includes(this.currentSrc||this.src))window.clashVoiceProof.played.push(this.currentSrc||this.src)});
    }return original.apply(this,args);
   };
  });
  await page.goto(base+'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT',{waitUntil:'domcontentloaded',timeout:180000});
  const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]'),setup=page.locator('[data-school-clash="setup"]');
  for(let i=0;i<3;i++){if(await setup.isVisible())break;await entry.waitFor({timeout:150000});await entry.click();try{await setup.waitFor({timeout:20000});break;}catch(err){if(i===2||!await entry.isVisible())throw err;}}
  const team=hero<6?[hero,(hero+1)%6,(hero+2)%6,(hero+3)%6]:[hero,(hero+1)%6,(hero+2)%6,(hero+3)%6];for(let i=0;i<4;i++){await setup.locator(`[data-team-slot="${i}"]`).click();await setup.locator(`[data-roster="${team[i]}"]`).click();}
  await setup.locator('select').first().selectOption(String(hero%2));await setup.getByRole('button',{name:/^(練習|Training)$/}).click();
  const m=page.locator('[data-school-clash="match"]'),cv=m.locator('canvas[data-model-revision="clash-original-art-2d-v13-pair-rivals"]');await m.waitFor();await cv.waitFor({timeout:90000});
  await page.waitForFunction(()=>document.querySelector('[data-school-clash="match"]')?.getAttribute('data-model-ready')==='true');await page.waitForFunction(()=>document.querySelector('[data-match-phase]')?.getAttribute('data-match-phase')==='fight');
  try{await page.waitForFunction(id=>window.clashVoiceProof.played.some(url=>url.includes('/school-clash-voices/'+id+'/ready.ogg')),voices[hero],{timeout:15000});}catch(e){console.error('VOICE READY DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({played:window.clashVoiceProof.played,media:window.clashVoiceProof.media.map(m=>({src:m.currentSrc||m.src,time:m.currentTime,paused:m.paused,vol:m.volume,error:m.error?.message})),hidden:document.hidden,activation:navigator.userActivation?.hasBeenActive,roster:document.querySelector('canvas[data-fighter-roster]')?.getAttribute('data-fighter-roster')}))));throw e;}
  assert.equal(await cv.getAttribute('data-fighter-roster'),`${team[0]}:${team[1]},${team[2]}:${team[3]}`);
  const get=()=>m.evaluate(n=>({tick:+n.getAttribute('data-ticks'),x:+n.getAttribute('data-player-x'),cpu:+n.getAttribute('data-cpu-x'),hp:+n.getAttribute('data-cpu-hp'),combo:+n.getAttribute('data-player-combo'),mask:+n.getAttribute('data-player-skill-mask'),pose:n.getAttribute('data-player-pose')}));
  await page.screenshot({path:`${proof}/${name}-idle.png`});
  // The ranged techniques are tested at a distance beyond normal melee; all others use genuine movement to get in range.
  const reach=[2,5].includes(hero)?2.65:[9,11].includes(hero)?2.25:hero===7?1.05:.86;await page.keyboard.down('KeyD');try{await page.waitForFunction(r=>{const n=document.querySelector('[data-school-clash="match"]');return Math.abs(+n.getAttribute('data-cpu-x')-+n.getAttribute('data-player-x'))<r;},reach,{timeout:90000});}finally{await page.keyboard.up('KeyD');}
  console.log(name,'ready');const before=await get();assert.ok(Math.abs(before.cpu-before.x)<reach+.08);if(hero===2||hero===5)assert.ok(Math.abs(before.cpu-before.x)>1.5);
  await page.evaluate(()=>{window.clashFrames=[];window.clashVfxFrames=[];window.clashEffectImage=null;const observe=()=>{const n=document.querySelector('canvas[data-model-revision="clash-original-art-2d-v13-pair-rivals"]');const t=document.querySelector('[data-school-clash="match"]');if(n&&t&&t.getAttribute('data-player-pose')==='skill'){const frames=n.getAttribute('data-sprite-frames');window.clashFrames.push(frames);const f=Number(frames?.split(',')[0]),fx=document.querySelector('.clash-super-fx');if(fx?.dataset.generatedVfxStyle&&fx.dataset.generatedVfxStyle!=='none'){window.clashVfxFrames.push(...(fx.dataset.generatedVfxFrames||'').split(',').filter(Boolean).map(Number));}if(f>=45&&f<=46&&fx?.dataset.generatedVfxStyle&&fx.dataset.generatedVfxStyle!=='none'&&(fx.dataset.generatedVfxFrames||'').split(',').some(x=>Number(x)>=3&&Number(x)<=6)&&!window.clashEffectImage){const canvas=document.createElement('canvas');canvas.width=n.width;canvas.height=n.height;const ctx=canvas.getContext('2d');ctx.drawImage(n,0,0);ctx.drawImage(fx,0,0,canvas.width,canvas.height);window.clashEffectImage=canvas.toDataURL('image/png');}}requestAnimationFrame(observe);};requestAnimationFrame(observe);});
  if(width<1000)await m.locator('[data-input="skill"]').tap();else await page.keyboard.press('KeyL');
  await page.waitForFunction(style=>document.querySelector('.clash-super-fx')?.getAttribute('data-generated-vfx-style')===style,styles[hero],{timeout:90000});
  await page.screenshot({path:`${proof}/${name}-cutin.png`});
  await page.waitForFunction(()=>{const n=document.querySelector('[data-school-clash="match"]');return +n.getAttribute('data-cpu-hp')<100;},null,{timeout:90000});
  await page.screenshot({path:`${proof}/${name}-impact.png`});console.log(name,'impact',JSON.stringify(await get()));
  await page.waitForFunction(()=>{const n=document.querySelector('[data-school-clash="match"]');return n.getAttribute('data-player-pose')!=='skill';},null,{timeout:90000});
  await page.waitForFunction(id=>window.clashVoiceProof.played.some(url=>url.includes('/school-clash-voices/'+id+'/super.ogg')),voices[hero],{timeout:15000});
  const effect=await page.evaluate(()=>window.clashEffectImage);assert.ok(effect?.startsWith('data:image/png;base64,'),'actual effect frame capture');await writeFile(`${proof}/${name}-effect.png`,Buffer.from(effect.split(',')[1],'base64'));const vfxFrames=await page.evaluate(()=>[...new Set(window.clashVfxFrames)].sort((a,b)=>a-b));assert.ok(vfxFrames.length>=4,JSON.stringify(vfxFrames));const end=await get();const frames=await page.evaluate(()=>[...new Set(window.clashFrames.map(s=>Number(s?.split(',')[0])).filter(n=>n>=40&&n<=47))]);
  assert.ok(end.hp<90,JSON.stringify(end));assert.ok(end.mask>0,JSON.stringify(end));assert.ok(frames.length>=6,JSON.stringify(frames));if([0,1,3,4,5,6,7,8,9,10,11].includes(hero))assert.ok(end.mask.toString(2).replace(/0/g,'').length>=2,JSON.stringify(end));
  await page.getByRole('button',{name:/^(一時停止|Pause)$/}).click();await page.getByRole('button',{name:/^(キャラ選択へ|Character select)$/}).click();await setup.waitFor({timeout:90000});assert.ok(await page.evaluate(()=>window.clashVoiceProof.media.filter(m=>/school-clash-voices|high-school-voices/.test(m.currentSrc||m.src)).every(m=>m.paused||m.ended)));assert.deepEqual(errors,[]);console.log('PASS',name,JSON.stringify({before,end,frames,vfxFrames}));await page.close();
 }
 console.log('Selected distinct illustrated fighters and actual special effects/HP/frames PASS');
}finally{await browser.close();}
