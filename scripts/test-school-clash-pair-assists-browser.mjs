import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {PAIR_ASSISTS,pairSubtitle} from '../src/mini-games/school-clash/pairAssist.ts';
import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import {skipPair} from './school-clash-rival-driver.mjs';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-duo-proof';await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const chosen=process.env.CLASH_DUO_ID?.split(',')??null;
const coverNew=['akari-lyria','hiyori-aurene','ren-soma'];
const checks=[];
async function open(width,height,lang='JAPANESE'){
 const opened=Date.now(),page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({lang})=>{
  localStorage.setItem('pixel_spire_language_mode_v1',lang);localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:.8}));
  const state=window.duoProof={audio:[],frames:[],cutin:false,wave:false,waveFrames:[],cameraFit:false,cover:[],captions:[],alive:false};const original=HTMLMediaElement.prototype.play,originalPause=HTMLMediaElement.prototype.pause,records=new WeakMap();window.duoMedia=[];
  HTMLMediaElement.prototype.pause=function(...args){const r=records.get(this);if(r){r.pauseAt=performance.now();r.pauseProgress=Math.max(r.pauseProgress,this.currentTime);r.progress=Math.max(r.progress,this.currentTime);}return originalPause.apply(this,args);};
  HTMLMediaElement.prototype.play=function(...args){const src=this.currentSrc||this.src;if(src.includes('school-clash-pair-assists/')){const record={src,called:performance.now(),started:0,progress:0,ended:0,pauseAt:0,pauseProgress:0,plays:0};records.set(this,record);window.duoMedia.push({media:this,record});state.audio.push(record);if(window.duoInterruptRate&&src.includes('-a.ogg'))this.playbackRate=window.duoInterruptRate;this.addEventListener('playing',()=>{record.started||=performance.now();record.plays++;});this.addEventListener('timeupdate',()=>{record.progress=Math.max(record.progress,this.currentTime);});this.addEventListener('ended',()=>{record.ended=performance.now();record.progress=Math.max(record.progress,this.currentTime);},{once:true});}return original.apply(this,args);};
  function sample(){const q=window.duoProof;if(q.alive){const canvas=document.querySelector('canvas[data-pair-rendered]');if(canvas){const d=canvas.dataset;if(d.pairCameraFit==='1')q.cameraFit=true;const actual=(d.pairRendered||'').split(',')[0],frame=+(d.pairFrame||'').split(',')[0];if(actual!=='none'&&frame>=0&&frame<8&&!q.frames.includes(frame))q.frames.push(frame);if((d.pairWave||'').split(',')[0]==='1'){q.wave=true;if(frame>=0&&!q.waveFrames.includes(frame))q.waveFrames.push(frame);}}if(document.querySelector('[data-pair-cutin] img')?.naturalWidth>0)q.cutin=true;const story=document.querySelector('[data-story-pair-age]');if(story&&+story.dataset.storyPairAge>=0){const n=+story.dataset.storyPairCover;if(!q.cover.includes(n))q.cover.push(n);}const subtitle=document.querySelector('[data-pair-speaker]');if(subtitle){const s=subtitle.dataset.pairSpeaker+':'+subtitle.dataset.pairLine+':'+subtitle.innerText;if(!q.captions.includes(s))q.captions.push(s);}}requestAnimationFrame(sample);}requestAnimationFrame(sample);
 },{lang});
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:150000});
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!|わかった/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる|とじる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id=SCHOOL_CLASH]');if(!await entry.isVisible())await page.getByRole('button',{name:/^(?:ミニゲーム|みにげーむ|Mini[ -]?Games?)$/i}).click();await entry.waitFor({timeout:120000});await entry.click();
 return{page,errors,setup:page.locator('[data-school-clash=setup]'),touch:width<1000,opened};
}
async function selectTeam(c,hero,ally){for(const [i,h]of [hero,ally,hero,ally].entries()){await c.setup.locator('[data-team-slot="'+i+'"]').click();await c.setup.locator('[data-roster="'+h+'"]').click();}}
async function press(c,root,keys,ms=100,story=false){const {page,touch}=c,lookup={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',assist:'KeyI'};if(touch){const session=await page.context().newCDPSession(page);const points=await Promise.all(keys.map(async(k,i)=>{const r=await root.locator('['+(story?'data-story-input':'data-input')+'='+k+']').boundingBox();assert.ok(r&&r.width>20);return{x:r.x+r.width/2,y:r.y+r.height/2,id:i+1};}));await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await page.waitForTimeout(ms);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}else{for(const k of keys)await page.keyboard.down(lookup[k]);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(lookup[k]);}}
/** Walk only until the first wave actually spawns, then release movement.
 * Long fixed holds can cross the foes and leave the caster facing away. */
async function approachFirstWave(c,root){
 const {page,touch}=c;assert.equal(await root.getAttribute('data-story-enemies'),'0');
 if(touch){const cdp=await page.context().newCDPSession(page),r=await root.locator('[data-story-input=right]').boundingBox();assert.ok(r&&r.width>20);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});try{await page.waitForFunction(()=>+(document.querySelector('[data-school-clash=story]')?.dataset.storyEnemies??0)>0,null,{timeout:10000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}}
 else{await page.keyboard.down('KeyD');try{await page.waitForFunction(()=>+(document.querySelector('[data-school-clash=story]')?.dataset.storyEnemies??0)>0,null,{timeout:10000});}finally{await page.keyboard.up('KeyD');}}
 const state=await root.evaluate(el=>({x:+el.dataset.storyX,z:+el.dataset.storyZ,face:+el.dataset.storyFace,stun:+el.dataset.storyStun,meter:+el.dataset.storyMeter,targets:JSON.parse(el.dataset.storyRivals)}));
 assert.equal(state.face,1,'first wave approached facing forward');assert.equal(state.stun,0,'first wave opened before hostile hit');assert.ok(state.meter>=35,'assist gauge');
 const nearest=state.targets.filter(t=>t.hp>0&&t.x>=state.x-35&&Math.abs(t.z-state.z)<.38).sort((a,b)=>a.x-b.x)[0];
 assert.ok(nearest&&nearest.x-state.x<=250,JSON.stringify({reason:'real positive-facing target expected',...state}));
 assert.ok(state.targets.filter(t=>t.hp>0).every(t=>t.x>=state.x-35),JSON.stringify({reason:'must not walk through enemies',...state}));
 return state;
}
async function videoStart(page,name){
 if(!process.env.CLASH_DUO_VIDEO)return null;const dir=proof+'/capture-'+name;await mkdir(dir,{recursive:true});const c=await page.context().newCDPSession(page),frames=[],writes=[];let i=0,firstReady;const first=new Promise(resolve=>{firstReady=resolve});
 c.on('Page.screencastFrame',e=>{const file='frame-'+String(i++).padStart(5,'0')+'.jpg';frames.push({file,ts:e.metadata.timestamp??Date.now()/1000,wall:Date.now()/1000});if(i===1)firstReady();writes.push(writeFile(dir+'/'+file,Buffer.from(e.data,'base64')));void c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
 await c.send('Page.enable');await c.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:960,maxHeight:576,everyNthFrame:1});await Promise.race([first,new Promise((_,reject)=>setTimeout(()=>reject(Error('Screencast first frame timeout')),12000))]);await page.waitForTimeout(250);return{dir,c,frames,writes};
}
async function videoEnd(page,rec,p){if(!rec)return;await page.waitForFunction(id=>window.duoProof.audio.some(a=>a.src.includes('/'+id+'-b.ogg')&&a.ended>0),p.id,{timeout:10000});await page.waitForTimeout(350);await rec.c.send('Page.stopScreencast');await rec.c.detach();await Promise.all(rec.writes);assert.ok(rec.frames.length>10);await writeFile(rec.dir+'/frames.json',JSON.stringify(rec.frames,null,2));}
async function initCapture(page){await page.evaluate(()=>{window.duoMedia=[];Object.assign(window.duoProof,{audio:[],frames:[],cutin:false,wave:false,waveFrames:[],cameraFit:false,cover:[],captions:[],alive:true});});}
async function finishCapture(page,p,mode,width,lang=0){await page.waitForFunction(({id})=>{const a=window.duoProof.audio.filter(v=>v.src.includes('/'+id+'-'));return a.some(v=>v.src.includes('-a.ogg')&&v.progress>.06)&&a.some(v=>v.src.includes('-b.ogg')&&v.progress>.06&&v.ended>0);},{id:p.id},{timeout:16000});
 const r=await page.evaluate(()=>{const q=window.duoProof;q.alive=false;return{audio:q.audio,frames:q.frames,cutin:q.cutin,wave:q.wave,waveFrames:q.waveFrames,cameraFit:q.cameraFit,cover:q.cover,captions:q.captions,timeOrigin:performance.timeOrigin};});
 assert.ok(r.cutin,p.id+' cutin');if(mode==='training')assert.ok(r.cameraFit,p.id+' actual paired geometry camera fit');assert.ok(r.captions.some(c=>c.startsWith(p.members[0]+':0:')&&c.split('\n').at(-1)===pairSubtitle(p,0,lang))&&r.captions.some(c=>c.startsWith(p.members[1]+':1:')&&c.split('\n').at(-1)===pairSubtitle(p,1,lang)),JSON.stringify({id:p.id,captions:r.captions}));assert.equal(new Set(r.frames).size,8,JSON.stringify({id:p.id,frames:r.frames}));
 if(p.strikes.some(s=>s.travel))assert.ok(r.wave,p.id+' active wave animation');
 const a=r.audio.filter(v=>v.src.includes('/'+p.id+'-a.ogg')),b=r.audio.filter(v=>v.src.includes('/'+p.id+'-b.ogg'));assert.equal(a.length,1,p.id+' A duplicated');assert.equal(b.length,1,p.id+' B duplicated');assert.ok(a[0].started>0&&a[0].ended>0&&b[0].ended>0&&b[0].started>=a[0].ended-40,JSON.stringify({id:p.id,a,b}));
 await writeFile(proof+'/'+mode+'-'+width+'-'+p.id+'.json',JSON.stringify(r,null,2));return r;
}
try{
 if(process.env.CLASH_DUO_BELT_ONLY!=='1')for(const [width,height,offset,lang]of [[1200,720,0,'JAPANESE'],[390,844,1,'HIRAGANA'],[844,390,2,'ENGLISH']]){
  if(process.env.CLASH_DUO_WIDTH&&+process.env.CLASH_DUO_WIDTH!==width)continue;
  const pairs=PAIR_ASSISTS.filter((p,i)=>chosen?chosen.includes(p.id):p.composed?coverNew.indexOf(p.id)===offset:i%3===offset);if(!pairs.length)continue;
  for(const [index,p]of pairs.entries()){const c=await open(width,height,lang),{page,setup,errors}=c;const [hero,ally]=index%2?p.members.slice().reverse():p.members;await selectTeam(c,hero,ally);console.log('DUO SETUP',width,p.id,hero,ally);await setup.getByRole('button',{name:/^(練習|Training|れんしゅう)$/}).click();
   const m=page.locator('[data-school-clash=match]');await page.waitForFunction(()=>document.querySelector('[data-model-ready=true]')?.dataset.matchPhase==='fight',null,{timeout:120000});console.log('DUO READY',width,p.id);
   // Approach the training dummy through real inputs; no position or meter injection.
   for(let j=0;j<25&&+(await m.getAttribute('data-player-x'))<.45;j++)await press(c,m,['right'],130);
   assert.ok(+(await m.getAttribute('data-player-x'))>.1);const rec=await videoStart(page,'training-'+width+'-'+p.id);await initCapture(page);
   await press(c,m,['assist'],90);await page.waitForFunction(id=>document.querySelector('[data-pair-cutin="'+id+'"] img')?.naturalWidth>0,p.id,{timeout:8000});
   assert.equal(await m.getAttribute('data-player-pair'),p.id);
   if(index===0)await page.screenshot({path:proof+'/training-'+width+'-'+p.id+'-cutin.png'});
   await page.waitForFunction(()=>window.duoProof.frames.length>=5,null,{timeout:18000});if(index===0){if(p.strikes.some(v=>v.travel))await page.waitForFunction(()=>window.duoProof.waveFrames.some(n=>n>=5),null,{timeout:15000});await page.screenshot({path:proof+'/training-'+width+'-'+p.id+'-action.png'});}
   await page.waitForFunction(()=>document.querySelector('[data-player-pair-age]')?.dataset.playerPairAge==='-1',null,{timeout:16000});
   const hp=+await m.getAttribute('data-cpu-hp');assert.ok(hp<100,p.id+' no real damage');
   const r=await finishCapture(page,p,'training',width,lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0);checks.push({mode:'training',width,id:p.id,hero,ally,hp,frames:r.frames});await videoEnd(page,rec,p);assert.deepEqual(errors,[]);
   await m.getByRole('button',{name:/一時停止|Pause|いちじていし/}).click();await m.getByRole('button',{name:/キャラ選択へ|Character select|キャラせんたくへ/}).click();await setup.waitFor();
   console.log('REAL DUO',width,p.id,hp,r.frames);await page.close();
  }
 }
 // Representative actual belt-scroll story and roguelike games, via the normal v15 district/RPG entry.
 if((!chosen||process.env.CLASH_DUO_BELT_ONLY==='1')&&process.env.CLASH_DUO_TRAIN_ONLY!=='1')for(const [width,height,mode,pairIdx]of [[1200,720,'story',1],[844,390,'rogue',11],[1200,720,'story',PAIR_ASSISTS.findIndex(p=>p.id==='akari-lyria')],[844,390,'rogue',PAIR_ASSISTS.findIndex(p=>p.id==='ren-soma')]]){
  if(process.env.CLASH_DUO_BELT_MODE&&mode!==process.env.CLASH_DUO_BELT_MODE)continue;const p=PAIR_ASSISTS[pairIdx],c=await open(width,height),{page,setup,errors}=c;await selectTeam(c,...p.members);if(p.composed)await setup.locator('select').last().selectOption('0');await setup.locator(mode==='rogue'?'[data-clash-rogue-start]':'[data-clash-story-start]').click();const m=page.locator('[data-school-clash=story]');await m.waitFor();if(mode==='rogue'){await m.locator('[data-rogue-seed]').fill('12831');await m.locator('[data-rogue-start]').click();}await skipPair(page);await enterSchoolChapter(page,m);if(mode==='rogue')await m.locator('[data-rogue-route]').first().click();await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]')?.dataset.storyPhase==='play',null,{timeout:120000});
  const rec=await videoStart(page,mode+'-'+width+'-'+p.id);await initCapture(page);
  const opening=await approachFirstWave(c,m),hpBefore=opening.targets.reduce((v,e)=>v+e.hp,0);assert.ok(hpBefore>0,mode+' no target');
  await press(c,m,['assist'],100,true);await page.waitForFunction(id=>document.querySelector('[data-pair-cutin="'+id+'"] img')?.naturalWidth>0,p.id,{timeout:8000});await page.screenshot({path:proof+'/'+mode+'-'+width+'-cutin.png'});await page.waitForFunction(()=>window.duoProof.frames.length>=5,null,{timeout:20000});if(p.strikes.some(v=>v.travel))await page.waitForFunction(()=>window.duoProof.waveFrames.some(n=>n>=5),null,{timeout:15000});await page.screenshot({path:proof+'/'+mode+'-'+width+'-action.png'});await page.waitForFunction(()=>document.querySelector('[data-story-pair-age]')?.dataset.storyPairAge==='-1',null,{timeout:20000});
  const hp=JSON.parse(await m.getAttribute('data-story-rivals')).reduce((v,e)=>v+e.hp,0);assert.ok(hp<hpBefore);const r=await finishCapture(page,p,mode,width);checks.push({mode,width,id:p.id,hpBefore,hp,frames:r.frames});await videoEnd(page,rec,p);assert.deepEqual(errors,[]);await page.close();console.log('REAL BELT DUO',mode,p.id,hpBefore,hp);
 }
 // Separately demonstrate that turning away from the initial wave is a
 // real positional error: two mitigated hits, third cancels the attack and
 // cannot refund or automatically restart it. This is intentionally NOT
 // the normal uninterrupted attack tested above.
 if(process.env.CLASH_DUO_TRAIN_ONLY!=='1'&&process.env.CLASH_DUO_BELT_MODE!=='rogue')for(const boundary of ['first','second']){
  const p=PAIR_ASSISTS[1],c=await open(1200,720),{page,setup,errors}=c;await selectTeam(c,...p.members);await setup.locator('[data-clash-story-start]').click();const m=page.locator('[data-school-clash=story]');await m.waitFor();await skipPair(page);await enterSchoolChapter(page,m);await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]')?.dataset.storyPhase==='play',null,{timeout:120000});
  const opened=await approachFirstWave(c,m);await page.waitForTimeout(170);await press(c,m,['left'],35,true);
  await page.waitForFunction(()=>document.querySelector('[data-school-clash=story]')?.dataset.storyFace==='-1',null,{timeout:5000});
  const pre=await m.evaluate(el=>({hp:+el.dataset.storyHp,meter:+el.dataset.storyMeter,x:+el.dataset.storyX,targets:JSON.parse(el.dataset.storyRivals)}));
  assert.ok(pre.targets.filter(t=>t.hp>0).every(t=>t.x>=pre.x+35),JSON.stringify({reason:'intentional reverse facing',...pre}));
  assert.equal(await m.getAttribute('data-story-stun'),'0');await initCapture(page);
  // Control only the real A media clock to exercise both interruption boundaries,
  // independently of CI audio buffering and rendering schedules. Normal positive
  // runs play unmodified at 1x. B always keeps its native rate.
  await page.evaluate(rate=>{window.duoInterruptRate=rate;},boundary==='first'?.55:1.85);await press(c,m,['assist'],80,true);await page.waitForFunction(()=>!!document.querySelector('[data-pair-cutin]'),null,{timeout:8000});
  await page.waitForFunction(()=>{const el=document.querySelector('[data-school-clash=story]');return el?.dataset.storyPairAge==='-1'&&window.duoProof.cover.includes(0);},null,{timeout:18000});
  await page.waitForFunction(()=>window.duoMedia.length>0&&window.duoMedia.every(({media})=>media.paused),null,{timeout:3000});
  const r=await page.evaluate(()=>({proof:window.duoProof,story:{...document.querySelector('[data-school-clash=story]').dataset},media:window.duoMedia.map(({media,record})=>({src:record.src,paused:media.paused,muted:media.muted,time:media.currentTime}))}));
  const post=JSON.parse(r.story.storyRivals).reduce((v,e)=>v+e.hp,0),before=pre.targets.reduce((v,e)=>v+e.hp,0);
  assert.deepEqual(r.proof.cover.slice(0,3),[2,1,0],JSON.stringify(r.proof));assert.ok(r.proof.frames.length<8,'third hit must interrupt');assert.ok(+r.story.storyHp<pre.hp,'real incoming damage');assert.equal(post,before,'reverse facing caused a real miss');assert.ok(+r.story.storyPairCooldown>0,'no immediate retry');assert.ok(+r.story.storyMeter<=pre.meter-p.cost,'no refund');assert.equal(r.story.storyMove,'none');
  const a=r.proof.audio.filter(a=>a.src.includes('-a.ogg')),b=r.proof.audio.filter(a=>a.src.includes('-b.ogg'));
  assert.equal(a.length,1);assert.equal(a[0].plays,1);assert.ok(a[0].progress>.05);
  if(boundary==='first'){assert.equal(a[0].ended,0,'active first voice interrupted');assert.equal(b.length,0,'second voice never requested');}
  else{assert.ok(a[0].ended>0,'first voice naturally finished');assert.equal(b.length,1,'second voice was requested');assert.equal(b[0].ended,0,'second voice did not finish');assert.ok(b[0].pauseAt>0,'pending or playing second voice was cancelled');}
  const interrupted=boundary==='first'?a[0]:b[0];
  assert.ok(interrupted.pauseAt>0,'real pause invoked on interrupted recording');assert.ok(r.media.every(x=>x.paused),'all duo media stopped');assert.ok(r.media.find(x=>x.src===interrupted.src)?.muted,'interrupted media muted');
  await page.waitForTimeout(450);
  const quiet=await page.evaluate(()=>({audio:window.duoProof.audio,media:window.duoMedia.map(({media,record})=>({src:record.src,paused:media.paused,muted:media.muted,time:media.currentTime}))}));
  assert.equal(quiet.audio.length,r.proof.audio.length,'no queued callback restarted the duo');assert.deepEqual(quiet.media,r.media,'no media advanced after cancellation');assert.deepEqual(quiet.audio.map(a=>[a.plays,a.progress,a.ended]),r.proof.audio.map(a=>[a.plays,a.progress,a.ended]),'no late playback events');
  await press(c,m,['assist'],90,true);assert.notEqual(await m.getAttribute('data-story-move'),'assist','cooldown prevents immediate reactivation');assert.deepEqual(errors,[]);
  await writeFile(proof+'/cover-interruption-'+boundary+'.json',JSON.stringify({boundary,pre,opened,before,post,...r,quiet,errors},null,2));await page.screenshot({path:proof+'/cover-interruption-'+boundary+'.png'});checks.push({mode:'cover-interruption',boundary,id:p.id,cover:r.proof.cover,frames:r.proof.frames,hpBefore:pre.hp,hpAfter:+r.story.storyHp,cooldown:+r.story.storyPairCooldown});await page.close();
 }
 await writeFile(proof+'/pair-assists-all.json',JSON.stringify(checks,null,2));console.log(JSON.stringify({checks}));
}catch(e){for(const c of browser.contexts())for(const page of c.pages()){try{const d=await page.evaluate(()=>({proof:window.duoProof,main:[...document.querySelectorAll('[data-school-clash]')].map(el=>Object.assign({},el.dataset)),canvas:[...document.querySelectorAll('canvas[data-pair-rendered]')].map(el=>Object.assign({},el.dataset))}));console.error('DUO QA FAILURE STATE',JSON.stringify(d));await page.screenshot({path:proof+'/failure.png'});}catch{} }throw e;}finally{await browser.close();}
