// Actual normal launcher and audio-observed UI screens; the status checkpoints
// merely open real report/quiz views to test music, not simulation or mechanics.
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs';
const platform=process.env.VITE_APP_PLATFORM||'web',web=platform==='web',ios=platform==='ios';
process.env.VITE_WEB_PERFORMANCE_MODE=web?'true':'false';
process.env.VITE_WEB_PRELOAD_ENABLED='false';process.env.VITE_ENABLE_DEBUG_FEATURES='false';
if(!web)process.env.VITE_PAID_EDITION='true';
if(platform==='android')process.env.VITE_ANDROID_BUNDLED_ASSETS='true';
const asset=(cue,ext='mp3')=>(ext==='ogg'?'web-audio/':'')+'bgm-new/vr-training/ace/'+cue+'.'+ext;
const dir=await mkdtemp(join(tmpdir(),'vr-score-'+platform+'-'));
const server=await createServer({cacheDir:join(dir,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'vr-music-report-view-checkpoint',enforce:'pre',transform(code,id){
 if(!id.endsWith('/gakurogear/GakuroGear.tsx'))return;
 const anchor='return <div className={`gear-shell';
 assert(code.includes(anchor),'Test must use real training screen');
 return code.replace(anchor,'globalThis.__vrScoreReport=(status,done)=>{if(live.current)live.current.status=status;setHud(previous=>({...previous,status}));setTutorials([]);setQuizDone(done);};'+anchor);
}}]});
let browser,p,rejectedOgg=false;
const requests=[],played=new Set(),sfx=[];
try{
 await server.listen();const origin=server.resolvedUrls.local[0];
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:ios?{width:844,height:390}:{width:1280,height:800},locale:'ja-JP',hasTouch:true,isMobile:ios});
 await context.route(/^https?:\/\//,route=>{
  const u=new URL(route.request().url());
  if(u.origin!==new URL(origin).origin)return route.abort();
  if(u.pathname.includes('/bgm-new/vr-training/ace/')){
   requests.push(u.pathname);if(rejectedOgg&&u.pathname.endsWith('.ogg'))return route.fulfill({status:404,body:'force same-recording alternate codec'});
  }
  if(u.pathname.includes('/sfx/gakuro-vr/'))sfx.push(u.pathname);
  return route.continue();
 });
 await context.addInitScript(()=>{
  localStorage.setItem('pixel_spire_math_correct_count_v1','6100');
  localStorage.setItem('pixel_spire_clear_count_v1','7');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  localStorage.setItem('pixel_spire_problem_set_view_v1','standard');
  localStorage.setItem('pixel_spire_bgm_mode_v1','NEW');
  window.__vrMedia=[];const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){if(this.currentSrc||this.src)window.__vrMedia.push(this);return play.apply(this,args);};
 });
 p=await context.newPage();p.setDefaultTimeout(40000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
 const title=p.locator('[data-game-title=vr]');
 const service=()=>p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return a.getCurrentBgmPlayback();});
 const audio=(op,value)=>p.evaluate(async({op,value})=>{const{audioService:a}=await import('/src/services/audioService.ts');
  if(op==='mode')a.setBgmMode(value);if(op==='volume')a.setBgmVolume(value);if(op==='mute')a.toggleMute();if(op==='unlock')await a.unlockAudio();
  if(op==='select')a.playVrSound('select');
  return {mode:a.getBgmMode(),volume:a.getBgmVolume(),sfx:a.getSfxVolume(),voice:a.getVoiceVolume()};
 },{op,value});
 const active=()=>p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.currentHtmlAudio;return x?{src:x.currentSrc,time:x.currentTime,ready:x.readyState,paused:x.paused,muted:x.muted}:null});
 async function episode(cue,ext=ios||rejectedOgg?'mp3':'ogg'){
  const expected=asset(cue,ext);
  try{await p.waitForFunction(async suffix=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.currentHtmlAudio;
   const playing=[...new Set(window.__vrMedia)].filter(y=>!y.paused&&!y.muted&&y.readyState>=2&&/\/bgm(?:-new)?\//.test(y.currentSrc));
   return x&&x.readyState>=2&&x.currentTime>.18&&!x.paused&&!x.muted&&x.loop&&new URL(x.currentSrc).pathname.endsWith('/'+suffix)&&playing.length===1&&playing[0]===x;
  },expected,{timeout:40000});}catch(e){console.error('Missing audible cue',expected,await active(),await service(),requests.slice(-6),errors);throw e;}
  assert.equal((await service()).options?.newModeAsset,asset(cue));played.add(cue);console.log('PLAY',platform,expected);
 }
 async function remember(){await p.waitForTimeout(450);await p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');window.__vrPrior=a.currentHtmlAudio??a.currentSource;});}
 async function same(){await p.waitForTimeout(250);return p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return !!window.__vrPrior&&(a.currentHtmlAudio??a.currentSource)===window.__vrPrior;});}
 async function welcome(){
  await dismissWebPlayLimitNotice(p);
  for(const name of ['あとで','後で','ランキングに参加しない','あとで決める']){
   const b=p.getByText(name,{exact:true}).filter({visible:true}).first();if(await b.isVisible())await b.click({timeout:1200}).catch(()=>{});
  }
 }
 await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
 const launch=p.locator('.start-menu-online-games').getByRole('button',{name:'VR',exact:true});
 await launch.waitFor({timeout:80000});
 for(let i=0;i<12;i++){await welcome();if(await title.isVisible())break;await launch.click({timeout:2400}).catch(()=>{});if(await title.waitFor({timeout:2200}).then(()=>true,()=>false))break;}
 await title.waitFor();
 await audio('mode','NEW');await audio('unlock');await episode('01-title');
 await btn('オンラインの部屋を作る').click();await p.locator('.online-entry-shell').waitFor();await episode('02-lobby');
 await p.locator('.online-entry-header button').click();await title.waitFor();await episode('01-title');
 const selectLesson=async()=>{
  await p.locator('[data-online-lesson=vr]').waitFor();await episode('06-study');
  const start=btn('この条件で開始');
  const summary=p.locator('.mode-selection-summary');await summary.waitFor();
  if(!await start.isVisible()){
   const units=p.locator('.mode-selection-units');
   const add=units.getByRole('button',{name:/あわせていくつ|1[けケ桁][たタ]?のたし算/}).filter({visible:true}).first();
   await (await add.isVisible()?add:units.locator('button.group:visible').first()).click();
  }
  await start.waitFor();assert(await start.isEnabled());await start.click();
 };
 await btn('ステルスミッション').click();await selectLesson();
 const stage=p.locator('.gear-stage-select');await stage.waitFor();await episode('02-lobby');await remember();
 // Character editor is a regular VR view, which keeps the shared lobby cue.
 await p.locator('[data-avatar-editor]').click();await p.locator('.gear-avatar-backdrop').waitFor();await episode('02-lobby');assert(await same(),'Editor keeps lobby song');await p.keyboard.press('Escape');await p.locator('.gear-avatar-backdrop').waitFor({state:'hidden'});await episode('02-lobby');
 await btn(/^訓練開始/).click();await p.locator('.gear-play-surface.gear-stealth').waitFor();await episode('03-stealth');await remember();
 await p.waitForTimeout(700);assert(await same(),'Live HUD updates never restart same soundtrack');
 // Open only the real report/quiz views; no action/weapon or movement tests.
 await p.evaluate(()=>window.__vrScoreReport('clear',false));await p.locator('[data-gamepad-question-screen]').waitFor();await episode('06-study');
 for(let i=0;i<3;i++){
  const option=p.locator('[data-gamepad-question-screen] button[style*="width"]:enabled').first();
  await option.waitFor();await option.click();await p.waitForTimeout(950);
 }
 await p.getByRole('heading',{name:'MISSION COMPLETE'}).waitFor();await episode('07-success');
 await btn('ミッション選択へ').click();await stage.waitFor();await episode('02-lobby');
 await p.locator('.gear-difficulties button').filter({hasText:/61.*80/}).click();await btn(/^訓練開始/).click();
 await p.locator('.gear-play-surface.gear-stealth').waitFor();await episode('04-advanced');
 await p.evaluate(()=>window.__vrScoreReport('timeout',true));await p.getByRole('heading',{name:'TIME UP'}).waitFor();await episode('08-retry');
 await btn('ミッション選択へ').click();await stage.waitFor();await episode('02-lobby');await p.locator('.gear-header button').first().click();await title.waitFor();await episode('01-title');
 // Actual solo survival entry, without exercising gameplay mechanics.
 await btn('バトルトレーニング').click();await p.locator('.online-entry-shell').waitFor();await episode('02-lobby');
 await btn(/^問題を選んでソロ対戦/).click();await selectLesson();
 await p.locator('.gear-online-battle.gear-royale').waitFor();await episode('05-survival');
 await btn('退室').click();await title.waitFor();await episode('01-title');
 assert.equal(played.size,8,'All eight songs played through real game music hooks');
 // The unrelated Secret Mission keeps the original shared legacy hook.
 await p.locator('.vr-secret-banner').click();await p.locator('.sm-back').filter({hasText:/^戻る$/}).waitFor();
 await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.getCurrentBgmPlayback();return x&&!x.options?.newModeAsset&&x.type==='kocho_setup';});
 await p.locator('.sm-back').filter({hasText:/^戻る$/}).click();await title.waitFor();await episode('01-title');
 if(!ios){
  rejectedOgg=true;await btn('オンラインの部屋を作る').click();await episode('02-lobby','mp3');
  assert(requests.some(x=>x.endsWith('/02-lobby.ogg')));
  rejectedOgg=false;await p.locator('.online-entry-header button').click();await episode('01-title','ogg');
 }else assert(!requests.some(x=>x.endsWith('.ogg')),'iOS omits web-only format');
 const levels=await audio('volume',.63);await remember();await audio('volume',.35);await episode('01-title');assert(await same(),'Volume does not restart track');
 await audio('mute');await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return !a.currentHtmlAudio||a.currentHtmlAudio.muted;});
 await audio('mute');await episode('01-title');
 const restored=await audio('volume',.63);assert.equal(restored.sfx,levels.sfx);assert.equal(restored.voice,levels.voice);
 await audio('select');await p.waitForTimeout(250);assert(sfx.some(x=>x.includes('/select.')),'Existing VR UI effect requested, not replaced by BGM changes');
 // Existing VR legacy scene overrides are intentionally preserved in non-NEW.
 const vrLegacy=await p.evaluate(async()=>{const{vrTrack,vrTrainingTrack}=await import('/src/mini-games/gakurogear/audio.ts');const samples=['title','avatar','lesson','lobby','training','royale','quiz','clear','fail'];return samples.map(s=>[vrTrack(s,61),vrTrainingTrack(s,61)]);});
 for(const [old,next] of vrLegacy){assert.equal(old.type,next.type);assert.equal(old.options.mode,next.options.mode);assert.equal(old.options.theme,next.options.theme);assert(!old.options.newModeAsset);assert(next.options.newModeAsset);}
 await audio('mode','OLD');await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.getCurrentBgmPlayback();return a.getBgmMode()==='OLD'&&x?.type==='kocho_setup'&&!x.options?.newModeAsset&&(a.currentHtmlAudio||a.currentSource);});
 const n=requests.length;await remember();
 await btn('オンラインの部屋を作る').click();await p.locator('.online-entry-shell').waitFor();assert(await same(),'OLD unchanged title cue stays continuous in setup');assert.equal(requests.length,n);
 await audio('mode','STUDY');await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.currentHtmlAudio;return a.getBgmMode()==='STUDY'&&(!x||x.paused||x.muted)&&!a.currentSource;});
 await p.locator('.online-entry-header button').click();await title.waitFor();await p.waitForTimeout(350);assert.equal(requests.length,n);
 await audio('mode','OSCILLATOR');await p.waitForTimeout(350);assert.equal(requests.length,n);assert(!(await service()).options?.newModeAsset);
 await audio('mode','NEW');await episode('01-title');
 await title.locator('.game-launch-back').click();await title.waitFor({state:'hidden'});
 await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.getCurrentBgmPlayback();return x&&!x.options?.newModeAsset&&x.type==='menu';});
 assert.deepEqual(errors,[]);
 console.log('PASS',platform,'eight real scores, actual menu/avatar/lesson/training/report/retry/survival UI; same-file continuity, fallback, legacy Secret Mission and OLD/STUDY/OSC, volume/mute, existing UI SFX and exit recovery.');
}catch(error){if(p)console.error('VR score current screen:',(await p.locator('body').innerText().catch(()=>'' )).slice(0,1600),await p.url());throw error;}
finally{await browser?.close();await server.close();await rm(dir,{recursive:true,force:true});}
