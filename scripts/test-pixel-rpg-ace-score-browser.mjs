// Real normal launcher, the genuine Pixel RPG React screen, and actual HTML media.
// Only checkpoints for the long chapter progression are test-instrumented; no audio is mocked.
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs';
const platform=process.env.VITE_APP_PLATFORM||'web';
const web=platform==='web';
const ios=platform==='ios';
process.env.VITE_WEB_PERFORMANCE_MODE=web?'true':'false';
process.env.VITE_WEB_PRELOAD_ENABLED='false';
process.env.VITE_ENABLE_DEBUG_FEATURES='false';
if(!web)process.env.VITE_PAID_EDITION='true';
if(platform==='android')process.env.VITE_ANDROID_BUNDLED_ASSETS='true';
const K='knowledge-traveler',L='lost-world';
const pathFor=(arc,cue,ext='mp3')=>(ext==='ogg'?'web-audio/':'')+'bgm-new/'+arc+'/ace/'+cue+'.'+ext;
const dir=await mkdtemp(join(tmpdir(),'pixel-score-'+platform+'-'));
const server=await createServer({cacheDir:join(dir,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'pixel-rpg-long-chapter-checkpoints',enforce:'pre',transform(code,id){
 if(!id.endsWith('/pixel-rpg/PixelRpg.tsx'))return;
 const anchor='return <><main className="pixel-rpg"';
 assert(code.includes(anchor),'checkpoint must use actual screen');
 return code.replace(anchor,'globalThis.__pixelScore={state,battle,overlay,changeState,changeBattle,beginBattle,present,apply,openTitle};'+anchor);
}}]});
let browser,p;
const played=new Set(),requests=[];
let rejectedOgg=false;
try{
 await server.listen();const origin=server.resolvedUrls.local[0];
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--mute-audio']});
 const context=await browser.newContext({viewport:ios?{width:390,height:844}:{width:1280,height:800},locale:'ja-JP',hasTouch:true,isMobile:ios});
 await context.route(/^https?:\/\//,route=>{
  const url=new URL(route.request().url());
  if(url.origin!==new URL(origin).origin)return route.abort();
  if(/\/bgm-new\/(knowledge-traveler|lost-world)\/ace\//.test(url.pathname)){
   requests.push(url.pathname);
   if(rejectedOgg&&url.pathname.endsWith('.ogg'))return route.fulfill({status:404,body:'explicit alternate-codec fallback test'});
  }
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
  window.__pixelMedia=[];const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){if(this.currentSrc||this.src)window.__pixelMedia.push(this);return play.apply(this,args);};
 });
 p=await context.newPage();p.setDefaultTimeout(30000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
 const service=()=>p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return a.getCurrentBgmPlayback();});
 const audio=(op,value)=>p.evaluate(async({op,value})=>{const{audioService:a}=await import('/src/services/audioService.ts');
  if(op==='mode')a.setBgmMode(value);
  if(op==='volume')a.setBgmVolume(value);
  if(op==='mute')a.toggleMute();
  if(op==='unlock')await a.unlockAudio();
  if(op==='background')a.handleAppBackground();
  if(op==='foreground')await a.handleAppForeground();
  if(op==='theme')await a.setBgmTheme(value);
  return {mode:a.getBgmMode(),theme:a.getBgmTheme(),volume:a.getBgmVolume(),sfx:a.getSfxVolume(),voice:a.getVoiceVolume()};
 },{op,value});
 const active=()=>p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.currentHtmlAudio;
  return x?{src:x.currentSrc||x.src,time:x.currentTime,ready:x.readyState,paused:x.paused,muted:x.muted,loop:x.loop}:null;
 });
 async function episode(arc,cue,ext=ios||rejectedOgg?'mp3':'ogg'){
  const expected=pathFor(arc,cue,ext);
  try{
   await p.waitForFunction(async suffix=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.currentHtmlAudio;
    const playing=[...new Set(window.__pixelMedia)].filter(y=>!y.paused&&!y.muted&&y.readyState>=2&&/\/bgm(?:-new)?\//.test(y.currentSrc));
    return x&&x.readyState>=2&&x.currentTime>.18&&!x.paused&&!x.muted&&x.loop&&new URL(x.currentSrc).pathname.endsWith('/'+suffix)&&playing.length===1&&playing[0]===x;
   },expected,{timeout:30_000});
  }catch(e){console.error('Missing audible episode',expected,await active(),await service(),requests.slice(-8),errors);throw e;}
  assert.equal((await service()).options?.newModeAsset,pathFor(arc,cue));
  played.add(arc+'/'+cue);
  console.log('PLAY',platform,expected);
 }
 async function remember(){// Allow the global gesture-unlock retry from a preceding screen transition to settle before testing continuity.
 await p.waitForTimeout(450);await p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');window.__priorPixelMedia=a.currentHtmlAudio;});}
 async function same(){await p.waitForTimeout(250);const report=await p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const old=window.__priorPixelMedia,x=a.currentHtmlAudio;return {same:!!x&&old===x,previous:old?.currentSrc,current:x?.currentSrc,time:x?.currentTime,context:a.ctx?.state,playbackGeneration:a.playbackGeneration};});if(!report.same)console.error('Unexpected media replacement',report);return report.same;}
 async function welcome(){
  await dismissWebPlayLimitNotice(p);
  for(const name of ['あとで','後で','ランキングに参加しない','あとで決める']){
   const b=p.getByText(name,{exact:true}).filter({visible:true}).first();
   if(await b.isVisible())await b.click({timeout:1200}).catch(()=>{});
  }
 }
 await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
 const menu=btn('ミニゲーム'),game=p.locator('button[data-mini-game-id=PIXEL_RPG]');
 await menu.waitFor({timeout:80000});
 for(let i=0;i<8;i++){await welcome();if(await game.isVisible())break;await menu.click({timeout:2400}).catch(()=>{});if(await game.waitFor({timeout:2000}).then(()=>true,()=>false))break;}
 assert(await game.isVisible(),'Real normal launcher');assert.equal(await game.getAttribute('data-mini-game-locked'),null);
 await game.click();
 const start=btn('この条件で開始'),summary=p.locator('.mode-selection-summary');
 for(let i=0;i<8;i++){await welcome();if(await summary.isVisible())break;await p.waitForTimeout(160);}
 await summary.waitFor();
 if(!await start.isVisible()){
  const panel=p.locator('.mode-selection-units');
  const addition=panel.getByRole('button',{name:/あわせていくつ|1[けケ桁][たタ]?のたし算/}).filter({visible:true}).first();
  await (await addition.isVisible()?addition:panel.locator('button.group:visible').first()).click();
 }
 await start.waitFor();assert(await start.isEnabled());await start.click();
 await p.locator('.pr-title h1').waitFor();assert.match(await p.locator('.pr-title h1').innerText(),/知識の旅人と失われた世界/);
 await audio('mode','NEW');await audio('unlock');
 await episode(K,'01-title');await remember();
 await btn('新しく冒険する').click();await p.locator('.pr-hero-select').waitFor();
 await episode(K,'01-title');assert(await same(),'Hero selection keeps title song playing');
 await btn('この旅人で進む').click();await p.locator('.pr-save-list article').first().getByRole('button').click();
 await p.locator('.pr-story').waitFor();await episode(K,'01-title');assert(await same(),'Opening keeps title song playing');
 async function finishDialog(){
  for(let i=0;i<12&&await p.locator('.pr-story:visible').count();i++)await p.locator('.pr-window .pr-sticky button:visible').click();
  await p.locator('.pr-story:visible').waitFor({state:'hidden'});
 }
 await finishDialog();await p.locator('.pr-field').waitFor();await episode(K,'02-field');await remember();
 await p.keyboard.press('ArrowUp');await episode(K,'02-field');assert(await same(),'Movement/HUD does not restart the field cue');
 await p.keyboard.press('x');await p.locator('.pr-journal-tabs').waitFor();await episode(K,'02-field');assert(await same(),'Journal retains field cue');
 await p.locator('.pr-window button[data-pr-close]').click();await episode(K,'02-field');
 console.log('PASS normal unlocked title, character selection, opening, first village, movement and journal');
 // Prepare actual campaign states for otherwise hours-long routes. Real UI, real
 // adventure/battle logic and scene effects still execute; final HP is set only
 // to skip prolonged combat for the music coverage.
 async function checkpoint(region,site=0,stage=region){
  await p.evaluate(async({region,site,stage})=>{
   const g=window.__pixelScore;const w=await import('/src/mini-games/pixel-rpg/world.ts');
   const map=w.mapId(region,site),a=w.area(map);
   g.present(undefined);g.changeBattle(undefined);
   g.changeState({...g.state,map,at:a.start,stage,flags:[...new Set([...g.state.flags,'battle-tutorial'])],vehicle:'foot'});
  },{region,site,stage});await p.locator('.pr-field').waitFor();
 }
 async function startFight(region,boss){
  await p.evaluate(({region,boss})=>{const g=window.__pixelScore;g.beginBattle(g.state,{region,boss,variant:0,key:'pixel-score-test:'+region});},{region,boss});
  await p.locator('.pr-combat').waitFor();await p.locator('.pr-encounter-intro').waitFor({state:'hidden'});
 }
 async function clearFight(){
  await p.evaluate(()=>{const g=window.__pixelScore;g.changeBattle({...g.battle,outcome:'win',enemies:g.battle.enemies.map(e=>({...e,hp:0}))});});
  await p.locator('.pr-outcome').waitFor();
 }
 await checkpoint(0,4);
 await startFight(0,true);await episode(K,'03-battle');
 await clearFight();await episode(K,'04-ending');await remember();
 await p.locator('.pr-outcome').getByRole('button',{name:'続ける'}).click();
 await p.locator('.pr-story').waitFor();await episode(K,'04-ending');assert(await same(),'Chapter reward dialogue retains victorious song');await finishDialog();
 await checkpoint(5,0);await episode(L,'02-field');
 // Actual first keeper interaction in the city; no text-name heuristics.
 await p.evaluate(async()=>{const g=window.__pixelScore;const w=await import('/src/mini-games/pixel-rpg/world.ts');const a=await import('/src/mini-games/pixel-rpg/adventure.ts');const keeper=w.area(g.state.map).points.find(x=>x.kind==='keeper');g.apply(s=>a.interact(s,keeper));});
 await p.locator('.pr-story').waitFor();await episode(L,'01-title');await remember();
 if(await btn('次へ').count()){await btn('次へ').click();await episode(L,'01-title');assert(await same(),'Whole chapter introduction uses same media');}
 await finishDialog();await episode(L,'02-field');
 await p.evaluate(async()=>{const g=window.__pixelScore;const w=await import('/src/mini-games/pixel-rpg/world.ts');const a=await import('/src/mini-games/pixel-rpg/adventure.ts');g.apply(s=>a.interact(s,w.area(s.map).points.find(x=>x.kind==='keeper')));});
 await p.locator('.pr-story').waitFor();await episode(L,'02-field');await finishDialog();
 await checkpoint(5,4);await startFight(5,true);await episode(L,'03-battle');
 await clearFight();await episode(L,'04-ending');await remember();
 await p.locator('.pr-outcome').getByRole('button',{name:'続ける'}).click();await p.locator('.pr-story-ending').waitFor();await episode(L,'04-ending');
 assert(await same(),'The actual final narrative continues the final victory score');await finishDialog();await episode(L,'02-field');
 assert.equal(played.size,8,'All selected tracks were really decoded/playing in this platform');
 if(!ios){rejectedOgg=true;await checkpoint(0);await episode(K,'02-field','mp3');assert(requests.some(x=>x.endsWith('/knowledge-traveler/ace/02-field.ogg')));rejectedOgg=false;await checkpoint(5);await episode(L,'02-field','ogg');}
 else assert(!requests.some(x=>x.endsWith('.ogg')),'iOS never requests omitted Web-only OGG');
 const initial=await audio('volume',.63);await sleep(200);
 await remember();await audio('volume',.35);await episode(L,'02-field');assert(await same(),'Volume selection does not restart BGM');
 await audio('mute');await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return !a.currentHtmlAudio||a.currentHtmlAudio.muted;});
 await audio('mute');await episode(L,'02-field');
 const volume=await audio('volume',.63);assert.equal(volume.sfx,initial.sfx);assert.equal(volume.voice,initial.voice);
 await audio('mode','STUDY');
 await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.currentHtmlAudio;return a.getBgmMode()==='STUDY'&&(!x||x.paused||x.muted);});
 const noNew=requests.length;await checkpoint(0);await sleep(400);assert.equal(requests.length,noNew,'Study cannot load the soundtrack');
 await audio('mode','OSCILLATOR');await sleep(250);assert.equal(requests.length,noNew);assert(!(await service()).options?.newModeAsset);
 await audio('mode','OLD');await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return a.getBgmMode()==='OLD'&&a.getCurrentBgmPlayback()?.type==='pixel-rpg-village'&&!a.getCurrentBgmPlayback()?.options?.newModeAsset;});
 if(web||ios){
  await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return !!a.currentHtmlAudio&&(a.currentHtmlAudio.currentSrc.includes('/bgm/rest.mp3')||a.currentHtmlAudio.currentSrc.includes('/web-audio/bgm/rest.ogg'))&&!a.currentHtmlAudio.paused;});await remember();
  await checkpoint(5);await sleep(200);assert(await same(),'The shared previous OLD village cue continues across chapter boundary');
 }else await checkpoint(5);
 await audio('mode','NEW');await episode(L,'02-field');
 // Use actual Journal -> save and return -> games, rather than directly unmounting the view.
 await p.keyboard.press('x');await p.locator('.pr-journal-tabs').waitFor();await btn('記録').click();await btn('タイトルへ戻る').click();await btn('記録して戻る').click();await episode(K,'01-title');
 await btn('ゲーム一覧').click();await p.locator('.pr-title').waitFor({state:'hidden'});
 await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');const x=a.getCurrentBgmPlayback();return x&&!x.options?.newModeAsset&&!x.type.startsWith('pixel-rpg-');});
 assert.deepEqual(errors,[]);
 console.log('PASS',platform,'all eight real songs; same track continuity, chapter separation, actual final ending, codec fallback, mute/volume, OLD/STUDY/OSCILLATOR, normal exit restores surrounding music.');
 function sleep(ms){return p.waitForTimeout(ms)}
}catch(error){if(p)console.error('Pixel score current screen:',(await p.locator('body').innerText().catch(()=>'' )).slice(0,1500),await p.url());throw error;}
finally{await browser?.close();await server.close();await rm(dir,{recursive:true,force:true});}
