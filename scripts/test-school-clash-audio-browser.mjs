import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-proof';await mkdir(proof,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const p=await b.newPage({viewport:{width:844,height:390},locale:'ja-JP'});
 await p.addInitScript(()=>{
  localStorage.setItem('pixel_spire_bgm_mode_v1','NEW');
  localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:.55,seVolume:.65,voiceVolume:1}));
  const q=window.clashAudioProof={media:[],buffers:[],decoded:[]};
  const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){if(!q.media.includes(this))q.media.push(this);return play.apply(this,a)};
  const decode=BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData=function(data,...a){const result=decode.call(this,data,...a);result?.then(buffer=>q.decoded.push({duration:buffer.duration,channels:buffer.numberOfChannels})).catch(()=>{});return result;};
  const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){q.buffers.push({duration:this.buffer?.duration||0,loop:this.loop,at:performance.now()});return start.apply(this,a);};
 });
 const files=[];p.on('response',r=>{if(r.status()<400&&r.url().includes('/web-audio/')&&r.url().includes('.ogg'))files.push(r.url().split('?')[0]);});
 await p.goto(base+'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT',{waitUntil:'domcontentloaded',timeout:180000});
 const entry=p.locator('[data-mini-game-id="SCHOOL_CLASH"]');await entry.waitFor({timeout:150000});
 const playback=async()=>p.evaluate(async()=>{const {audioService}=await import('/src/services/audioService.ts');return {scene:audioService.getCurrentBgmPlayback(),bgm:audioService.getBgmVolume(),sfx:audioService.getSfxVolume()};});
 const prior=await playback();assert.equal(prior.bgm,.55);assert.equal(prior.sfx,.65);
 await entry.click();const setup=p.locator('[data-school-clash="setup"]');await setup.waitFor();
 await p.waitForFunction(()=>window.clashAudioProof.media.some(m=>/high-school\/menu\.ogg/.test(m.currentSrc||m.src)&&!m.paused&&m.currentTime>.1),null,{timeout:35000});
 const menu=await playback();assert.equal(menu.scene.type,'menu');assert.equal(menu.scene.options.theme,'high-school');
 await setup.getByRole('button',{name:/^(練習|Training)$/}).click();
 await p.waitForFunction(()=>document.querySelector('[data-model-ready]')?.getAttribute('data-model-ready')==='true',null,{timeout:60000});
 await p.waitForFunction(()=>window.clashAudioProof.media.some(m=>/high-school\/battle\.ogg/.test(m.currentSrc||m.src)&&!m.paused&&m.currentTime>.1),null,{timeout:35000});
 const battle=await playback();assert.equal(battle.scene.type,'battle');assert.equal(battle.scene.options.theme,'high-school');
 await p.waitForFunction(()=>document.querySelector('[data-match-phase]')?.getAttribute('data-match-phase')==='fight');
 await p.keyboard.down('KeyD');for(let j=0;j<15;j++){if(+(await p.locator('[data-player-x]').getAttribute('data-player-x'))>.5)break;await p.waitForTimeout(400);}await p.keyboard.up('KeyD');
 const startCount=await p.evaluate(()=>window.clashAudioProof.buffers.length);
 for(let j=0;j<4&&+(await p.locator('[data-cpu-hp]').getAttribute('data-cpu-hp'))===100;j++){await p.keyboard.press('KeyJ');await p.waitForTimeout(1100);}
 await p.waitForFunction(()=>+document.querySelector('[data-cpu-hp]')?.getAttribute('data-cpu-hp')<100);
 await p.waitForFunction(n=>window.clashAudioProof.buffers.length>n||window.clashAudioProof.media.some(m=>/attack-effects\/impact\.ogg/.test(m.currentSrc||m.src)&&m.currentTime>0),startCount);
 assert.ok(files.some(x=>x.includes('attack-effects/impact.ogg')));
 // The ready line outranks routine attack barks; perform further real attack inputs after its completion and cooldown.
 const attackHeard=()=>p.evaluate(()=>window.clashAudioProof.media.some(m=>/high-school-voices\/WARRIOR\/attack-[25]\.ogg/.test(m.currentSrc||m.src)&&m.currentTime>.25));
 for(let j=0;j<5&&!await attackHeard();j++){
  await p.waitForTimeout(1450);await p.keyboard.press('KeyJ');await p.waitForTimeout(1200);
 }
 assert.ok(await attackHeard(),JSON.stringify(await p.evaluate(()=>window.clashAudioProof.media.map(m=>({src:m.currentSrc||m.src,time:m.currentTime,paused:m.paused,error:m.error?.message})))));
 const record=await p.evaluate(()=>({buffers:window.clashAudioProof.buffers,decoded:window.clashAudioProof.decoded,media:window.clashAudioProof.media.map(m=>({src:m.currentSrc||m.src,time:m.currentTime,duration:m.duration,volume:m.volume,paused:m.paused}))}));
 console.log('Existing BGM menu and battle progressing, impact file fetched and started',JSON.stringify({files,record}));
 await p.keyboard.press('KeyK');await p.waitForFunction(()=>document.querySelector('[data-event]')?.getAttribute('data-event')==='launch',null,{timeout:12000});await p.screenshot({path:proof+'/launcher.png'});
 for(let j=0;j<5&&(await p.locator('[data-event]').getAttribute('data-event'))!=='skill';j++){await p.keyboard.press('KeyL');await p.waitForTimeout(700);}
 assert.equal(await p.locator('[data-event]').getAttribute('data-event'),'skill');await p.screenshot({path:proof+'/special.png'});
 console.log('Actual heavy launch and special follow-up PASS');

 await p.getByRole('button',{name:/^(一時停止|Pause)$/}).click();await p.getByRole('button',{name:/^(ミニゲームへ戻る|Back to mini-games)$/}).click();await entry.waitFor();
 const after=await playback();assert.notEqual(after.scene?.type,'battle');assert.equal(after.bgm,.55);assert.equal(after.sfx,.65);
 console.log('Shared BGM scope released and real persisted user volumes retained',JSON.stringify({prior,after}));
 const muted=await b.newPage({viewport:{width:844,height:390},locale:'ja-JP'});
 await muted.addInitScript(()=>{
  localStorage.setItem('pixel_spire_bgm_mode_v1','NEW');
  localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:0}));
  const q=window.clashMutedProof={media:[],buffers:[]};
  const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){if(!q.media.includes(this))q.media.push(this);return play.apply(this,a)};
  const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){q.buffers.push({duration:this.buffer?.duration||0,loop:this.loop,at:performance.now()});return start.apply(this,a);};
 });
 await muted.goto(base+'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT',{waitUntil:'domcontentloaded',timeout:180000});
 const mutedEntry=muted.locator('[data-mini-game-id="SCHOOL_CLASH"]');await mutedEntry.waitFor({timeout:150000});await mutedEntry.click();
 const mutedSetup=muted.locator('[data-school-clash="setup"]');await mutedSetup.waitFor();await mutedSetup.getByRole('button',{name:/^(練習|Training)$/}).click();
 await muted.waitForFunction(()=>document.querySelector('[data-match-phase]')?.getAttribute('data-match-phase')==='fight',null,{timeout:60000});
 const readMute=()=>muted.evaluate(async()=>{const {audioService}=await import('/src/services/audioService.ts');const output=audioService.getHobbySfxBus()?.output;return {bgm:audioService.getBgmVolume(),sfx:audioService.getSfxVolume(),bus:output?.gain.value,media:window.clashMutedProof.media.map(m=>({src:m.currentSrc||m.src,muted:m.muted,paused:m.paused,vol:m.volume})),buffers:window.clashMutedProof.buffers.length}});
 const beforeMuted=await readMute();assert.equal(beforeMuted.bgm,0);assert.equal(beforeMuted.sfx,0);assert.equal(beforeMuted.bus,0);
 await muted.keyboard.down('KeyD');for(let j=0;j<15;j++){if(+(await muted.locator('[data-player-x]').getAttribute('data-player-x'))>.5)break;await muted.waitForTimeout(400);}await muted.keyboard.up('KeyD');
 for(let j=0;j<4&&+(await muted.locator('[data-cpu-hp]').getAttribute('data-cpu-hp'))===100;j++){await muted.keyboard.press('KeyJ');await muted.waitForTimeout(800);}
 assert.ok(+(await muted.locator('[data-cpu-hp]').getAttribute('data-cpu-hp'))<100);
 const afterMuted=await readMute();assert.equal(afterMuted.bgm,0);assert.equal(afterMuted.sfx,0);assert.equal(afterMuted.bus,0);assert.ok(afterMuted.media.filter(x=>/high-school|school-clash-voices|attack-effects/.test(x.src)).every(x=>x.paused||x.muted||x.vol===0));
 console.log('Actual persisted zero-volume settings mute BGM media and shared SFX bus while attacks still work',JSON.stringify({beforeMuted,afterMuted}));

}finally{await b.close();}
