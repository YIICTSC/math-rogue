// A real unlocked App route, real StarTide screen/hook and actual decoded music.
// The test-only World harness positions a save at the long campaign scenes;
// it never replaces audio playback, nor runs an alternate game implementation.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {advanceStarStory} from './helpers/star-tide-story.mjs';
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs';
import {starTideScoreCases as cases,starTideLegacyAsset as legacyAsset,starTideAsset as asset} from './helpers/star-tide-soundtrack-cases.mjs';

const bundle=await build({entryPoints:['src/mini-games/star-tide/music.ts'],write:false,bundle:true,format:'esm',platform:'node'});
const M=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const fileFor = c => M.starMusicFor(c).options.newModeAsset;
assert.equal(cases.length,52);assert.equal(new Set(cases.map(x=>fileFor(x.context))).size,52);
const chapterCases = cases.slice(16);
for(const {name,context:c} of cases) {
 assert.equal(fileFor(c),asset(name,'mp3'));
 assert.deepEqual(M.starMusicFor({...c,question:true}),c.page==='play'?M.STAR_MUSIC.study:M.starMusicFor(c),'Learning takes priority only in play');
}
for(let chapter=0;chapter<12;chapter++){
 const tier=Math.floor(chapter/4),field=chapterCases[chapter].name,dungeon=chapterCases[12+chapter].name,story=chapterCases[24+chapter].name;
 for(let room=0;room<24;room++){
  assert.equal(fileFor({page:'play',chapter,room}),asset(room<8?field:dungeon,'mp3'));
  assert.equal(fileFor({page:'play',chapter,room,battle:true}),asset(cases[10+tier].name,'mp3'));
 }
 assert.equal(fileFor({page:'play',chapter,room:23,boss:true,battle:true}),asset(chapter===11?cases[9].name:cases[13+tier].name,'mp3'));
 for(const room of [0,4,12,20])assert.equal(fileFor({page:'talk',chapter,room}),asset(story,'mp3'));
 assert.equal(fileFor({page:'journal',chapter,room:23,journalFromEnding:true,community:false}),asset('08-ending','mp3'));
 assert.equal(fileFor({page:'journal',chapter,room:23,journalFromEnding:true,community:true}),asset('09-community-ending','mp3'));
}
// Assert the exact prior tracks, including deliberate legacy OLD/NEW scene overrides.
const regionLegacy=Array(12).fill('bgm-new/star-tide/map.mp3');
const dungeonLegacy=['bgm/dungeon_music.mp3','bgm-new/dungeon_library.mp3','bgm/dungeon_science.mp3','bgm-new/dungeon_science.mp3','bgm/dungeon_library.mp3','bgm-new/school_psyche.mp3','bgm/magic-male/event.mp3','bgm/dungeon_music.mp3','bgm-new/dungeon_music.mp3','bgm-new/dungeon_roof.mp3','bgm-new/magic-male/event.mp3','bgm-new/magic-female/relic_select.mp3'];
const storyLegacy=['bgm/event.mp3','bgm-new/magic-female/event.mp3','bgm-new/high-school/event.mp3','bgm/high-school/event.mp3','bgm/magic-male/rest.mp3','bgm-new/magic-male/event.mp3','bgm/magic-male/event.mp3','bgm-new/magic-female/event.mp3','bgm-new/high-school/event.mp3','bgm-new/magic-female/event.mp3','bgm/magic-male/event.mp3','bgm-new/magic-female/relic_select.mp3'];
const commonLegacy=['bgm-new/star-tide/menu.mp3','bgm/magic-male/event.mp3','bgm-new/star-tide/star_tide_sky.mp3','bgm-new/star-tide/star_tide_sky.mp3','bgm/rest.mp3','bgm-new/magic-female/math.mp3','bgm-new/magic-female/victory.mp3','bgm-new/star-tide/reward.mp3','bgm-new/star-tide/reward.mp3','bgm-new/star-tide/boss.mp3',...Array(3).fill('bgm-new/star-tide/battle.mp3'),...Array(3).fill('bgm-new/star-tide/boss.mp3')];
assert.deepEqual(cases.map(x=>legacyAsset(M.starMusicFor(x.context))),[...commonLegacy,...regionLegacy,...dungeonLegacy,...storyLegacy]);
console.log('PASS 52 unique scene assignments, all 12 chapters × 24 rooms, tier boundaries, 48 conversations, ending variants and exact previous fallback routes.');
if(process.argv.includes('--routing-only'))process.exit(0);
for(const {name,context} of cases)for(const extension of ['mp3','ogg'])assert((await fs.stat('public/'+asset(name,extension))).size>0,name);
for(const path of new Set([...commonLegacy,...regionLegacy,...dungeonLegacy,...storyLegacy]))assert((await fs.stat('public/'+path)).size>0,path);

const platform=process.env.VITE_APP_PLATFORM||'web';
const full=platform==='web';
process.env.VITE_WEB_PERFORMANCE_MODE=full?'true':'false';
process.env.VITE_WEB_PRELOAD_ENABLED='false';
if(platform!=='web')process.env.VITE_PAID_EDITION='true';
const prefix='/bgm-new/star-tide/ace/';
const server=await createServer({configFile:'./vite.config.ts',cacheDir:'node_modules/.vite-star-tide-score-'+platform,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:true},plugins:[{name:'star-tide-test-checkpoint',enforce:'pre',transform(code,id){
 if(!id.endsWith('/star-tide/StarTide.tsx'))return;
 const anchor=/const\s+view\s*=\s*(?:React\.)?useRef\(\s*page\s*\)\s*;/;
 assert(anchor.test(code),'Actual Star Tide source checkpoint');
 return code.replace(anchor,match=>'globalThis.__starMusicGame={w,setPage,setQuestion,refresh};'+match);
}}]});
let browser;
try {
 await server.listen();
 const origin=server.resolvedUrls.local[0],errors=[],requests=[];
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROME_BINARY_FOR_TESTS||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--mute-audio']});
 const context=await browser.newContext({locale:'ja-JP',viewport:platform==='ios'?{width:390,height:844}:{width:1280,height:800},hasTouch:platform==='ios',isMobile:platform==='ios'});
 let rejectedExt='';
 await context.route(/^https?:\/\//,route=>{
  const url=new URL(route.request().url());if(url.origin!==new URL(origin).origin)return route.abort();
  if(url.pathname.includes(prefix)){requests.push(url.pathname);if(rejectedExt&&url.pathname.endsWith(rejectedExt))return route.fulfill({status:404,body:'proof: intentionally unavailable'});}
  return route.continue();
 });
 await context.addInitScript(()=>{
  localStorage.setItem('pixel_spire_math_correct_count_v1','4100');
  localStorage.setItem('pixel_spire_clear_count_v1','7');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  localStorage.setItem('pixel_spire_problem_set_view_v1','standard');
  window.__starMedia=[];const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){const source=this.currentSrc||this.src;if(source)window.__starMedia.push({media:this,source});return play.apply(this,args);};
 });
 const p=await context.newPage();
 p.setDefaultTimeout(30_000);p.on('pageerror',e=>errors.push(e.message));
 const service=()=>p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return a.getCurrentBgmPlayback();});
 const audio=(action,parameter)=>p.evaluate(async({action,parameter})=>{const{audioService:a}=await import('/src/services/audioService.ts');
  if(action==='mode')a.setBgmMode(parameter);if(action==='theme')await a.setBgmTheme(parameter);if(action==='volume')a.setBgmVolume(parameter);if(action==='mute')a.toggleMute();if(action==='background')a.handleAppBackground();if(action==='foreground')await a.handleAppForeground();if(action==='unlock')await a.unlockAudio();
  return {mode:a.getBgmMode(),theme:a.getBgmTheme(),volume:a.getBgmVolume()};
 },{action,parameter});
 async function episode(name,ext=platform==='ios'?'mp3':'ogg'){
  const suffix=asset(name,ext);
  await p.waitForFunction(suffix=>{const active=[...new Set(window.__starMedia.filter(({media,source})=>/\/bgm(?:-new)?\//.test(source)&&media.currentSrc===source&&!media.paused&&!media.muted&&media.readyState>=2).map(({media})=>media))];
   return active.length===1&&new URL(active[0].currentSrc).pathname.endsWith('/'+suffix)&&active[0].currentTime>0;
  },suffix,{timeout:25_000}).catch(async e=>{console.error(name,await service(),await p.evaluate(()=>window.__starMedia.slice(-5).map(({source,media})=>({source,current:media.currentSrc,paused:media.paused,muted:media.muted,time:media.currentTime,ready:media.readyState}))),errors);throw e;});
  assert.equal((await service()).options.newModeAsset,asset(name,'mp3'));
 }
 async function welcome(){
  await dismissWebPlayLimitNotice(p);
  for(const name of ['あとで','後で','ランキングに参加しない','あとで決める']){
   const button=p.getByText(name,{exact:true}).filter({visible:true}).first();
   if(await button.isVisible())await button.click({timeout:1200}).catch(()=>{});
  }
 }
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 async function launch(){
  await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90_000});
  const menu=button('ミニゲーム'),game=p.locator('button[data-mini-game-id=STAR_TIDE]');
  await menu.waitFor({timeout:80_000});
  for(let i=0;i<8;i++){
   await welcome();if(await game.isVisible())break;
   await menu.click({timeout:2400}).catch(()=>{});if(await game.waitFor({timeout:2000}).then(()=>true,()=>false))break;
  }
  assert(await game.isVisible(),'Star Tide must be found in normal selector: '+(await p.locator('body').innerText()).slice(0,1200));
  assert.equal(await game.getAttribute('data-mini-game-locked'),null,'4000-solved requirement is met');
  await game.click();
  const start=button('この条件で開始'),summary=p.locator('.mode-selection-summary');
  for(let i=0;i<8;i++){await welcome();if(await summary.isVisible())break;await p.waitForTimeout(160);}
  await summary.waitFor();
  // On a fresh profile this button is actually labelled "単元を選択してください"
  // until a unit is chosen. Do not wait on the absent enabled label.
  if(!await start.isVisible()){
   const unitPanel=p.locator('.mode-selection-units');
   console.log('Actual selectable units:',(await unitPanel.innerText()).slice(0,700));
   const addition=unitPanel.getByRole('button',{name:/あわせていくつ|1[けケ桁][たタ]?のたし算/}).filter({visible:true}).first();
   const unit=await addition.isVisible()?addition:unitPanel.locator('button.group:visible').first();
   await unit.click();
  }
  await start.waitFor();
  assert(await start.isEnabled());await start.click();
  await p.locator('.st-title').waitFor();
  await audio('mode','NEW');await audio('unlock');
 }
 await launch();
 await episode('01-title');
 await button(/航海を(?:続ける|はじめる)/).click();await episode('02-prologue');
 await advanceStarStory(p);await episode('41-story-01');await button('人と記憶をつなぐ').click();await episode('17-field-01');
 console.log('PASS real normal-game entrance, title, opening, first story decision and field');
 // Only the 52-scene matrix uses a stopped-motion checkpoint; the Game,
 // real presentation, area entry, combat/gate logic and audio lease remain live.
 await p.evaluate(()=>{const w=window.__starMusicGame.w;w.tick=function(){};});
 async function select(c){
  await p.evaluate(c=>{
   const{w,setPage,setQuestion,refresh}=window.__starMusicGame;
   const combat=!!(c.boss||c.battle||c.victory);
   const ending=c.page==='ending',departure=c.page==='glider';
   Object.assign(w.s,{chapter:c.chapter,maxChapter:c.chapter>0||c.sky||departure?11:0,room:c.room,realm:c.sky?'sky':'surface',gate:null,pendingTravel:null,ending,postgame:false,seconds:w.s.seconds+5,cleared:combat?[]:[c.chapter+':'+(c.sky?'sky':c.room)],beacons:ending?Array.from({length:12},(_,i)=>i):c.chapter>0||c.sky||departure?[0]:[],glideAwakened:!departure&&(c.chapter>0||!!c.sky||ending),choices:Array(12).fill(1),quests:[]});
   if(c.community)w.s.quests=Array.from({length:18},(_,i)=>Math.floor(i/3)+':'+(i%3));
   w.x=c.camp?15.5:2.5;w.y=c.camp?10.5:7.5;
   w.enter();
   if(!combat)w.enemies=[];
   if(c.battle){const e=w.enemies.find(e=>e.hp>0);if(!e)throw Error('Expected spawned real enemies');w.x=e.x-.8;w.y=e.y;}
   if(c.question){w.s.studySeconds=181;if(!w.requestStudy('exit',1))throw Error('Expected real study gate');}
   setQuestion(!!c.question);setPage(c.page);refresh(v=>v+1);
  },c);
 }
 if(full||platform==='ios'){
  for(const test of cases){
   if(test.name==='07-victory'){
    await select({page:'play',chapter:0,room:23,boss:true});await episode('14-boss-early');
    await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;for(const e of w.enemies)w.damageEnemy(e,e.hp+1,false);w.clean();refresh(v=>v+1);});
   }else await select(test.context);
   await episode(test.name);console.log('Played actual',test.name,platform==='ios'?'.mp3':'.ogg');
  }
 }
 if(full){
  await select({page:'play',chapter:2,room:1});await episode('19-field-03');
  await p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');window.__previousStarMedia=a.currentHtmlAudio;});
  const sameMedia=()=>p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return window.__previousStarMedia===a.currentHtmlAudio;});
  await p.evaluate(()=>window.__starMusicGame.refresh(v=>v+1));await p.waitForTimeout(250);
  assert(await sameMedia(),'HUD updates must not restart music');
  await button('冒険手帳').click();await episode('19-field-03');
  assert(await sameMedia(),'Opening the actual journal retains the surrounding track');
  await button('再開').click();await episode('19-field-03');

  await select({page:'play',chapter:0,room:0});
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;w.x=w.npc.x;w.y=w.npc.y;refresh(v=>v+1);});
  await button('A 装備武器・調べる').click();await p.locator('.st-talk-stage').waitFor();await episode('41-story-01');
  await button(/^冒険へ戻る/).last().click();await episode('17-field-01');

  await select({page:'play',chapter:0,room:1,battle:true});await episode('11-battle-early');
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;for(const e of w.enemies)e.x=30;refresh(v=>v+1);});
  await p.waitForTimeout(500);await episode('11-battle-early');
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;w.s.seconds+=4;refresh(v=>v+1);});await episode('17-field-01');
  await select({page:'play',chapter:0,room:23,boss:true});await episode('14-boss-early');
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;for(const e of w.enemies)w.damageEnemy(e,e.hp+1,false);w.clean();refresh(v=>v+1);});await episode('07-victory');
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;w.s.seconds+=4;refresh(v=>v+1);});await episode('29-dungeon-01');

  await select({page:'play',chapter:0,room:23});
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;w.s.studySeconds=0;w.s.beacons=[];w.s.glideAwakened=false;w.exit(1);refresh(v=>v+1);});
  await p.getByRole('dialog',{name:'風渡りの帆',exact:true}).waitFor();await episode('03-departure');
  await advanceStarStory(p,/風の道へ/);await button(/風の道へ/).click();await episode('17-field-01');
  await select({page:'play',chapter:0,room:0});
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;w.s.beacons=[0];w.s.glideAwakened=true;w.s.studySeconds=0;w.x=15.5;w.y=3.5;refresh(v=>v+1);});
  await button('A 装備武器・調べる').click();assert.equal(await p.evaluate(()=>window.__starMusicGame.w.s.realm),'sky');await episode('04-sky');
  await p.evaluate(()=>{const{w,refresh}=window.__starMusicGame;w.x=2.5;w.y=7.5;refresh(v=>v+1);});
  await button('A 装備武器・調べる').click();assert.equal(await p.evaluate(()=>window.__starMusicGame.w.s.realm),'surface');await episode('17-field-01');

  await select({page:'ending',chapter:11,room:23,community:true});await episode('09-community-ending');
  await advanceStarStory(p,/航海帳を見る/);await button('航海帳を見る').click();await episode('09-community-ending');
  await button('再開').click();await episode('09-community-ending');
  console.log('PASS real conversation, journal, sky launch/return, battle hold, boss defeat/return, community ending journal and all 52 decoded scene cues.');
 }else if(platform!=='ios'){
  for(const name of ['04-sky','06-study','10-final-boss','30-dungeon-02','52-story-12','09-community-ending']){
   await select(cases.find(x=>x.name===name).context);await episode(name);
  }
  console.log('PASS',platform,'actual dedicated native-path playback across title, opening, travel, learning, combat, dungeon, narration and ending');
 }
 await select({page:'play',chapter:1,room:1});await episode('18-field-02');
 await audio('volume',0);await p.waitForFunction(()=>window.__starMedia.some(({source,media})=>source.includes('/18-field-02.')&&!media.paused&&media.muted));
 await audio('volume',.6);await episode('18-field-02');
 await audio('mute');await p.waitForFunction(()=>window.__starMedia.some(({source,media})=>source.includes('/18-field-02.')&&!media.paused&&media.muted));
 await audio('mute');await episode('18-field-02');
 await audio('background');await p.waitForFunction(()=>!window.__starMedia.some(({source,media})=>source.includes('/18-field-02.')&&!media.paused&&!media.muted));
 await audio('foreground');await episode('18-field-02');
 const noDedicated=()=>p.waitForFunction(()=>!window.__starMedia.some(({source,media})=>source.includes('/bgm-new/star-tide/ace/')&&!media.paused&&!media.muted));
 for(const mode of ['STUDY','OLD','OSCILLATOR']){
  const state=await audio('mode',mode);assert.equal(state.mode,mode);await noDedicated();
  await p.waitForFunction(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return !a.getCurrentBgmPlayback()?.options?.newModeAsset;});
  if(mode==='OLD'&&full){
   await p.waitForFunction(()=>window.__starMedia.some(({source,media})=>source.includes('/bgm-new/star-tide/map.ogg')&&!media.paused&&!media.muted&&media.currentTime>0));
   await p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');window.__oldStarMedia=a.currentHtmlAudio;});
   for(const chapter of [2,1]){
    await select({page:'play',chapter,room:1});await p.waitForTimeout(250);
    assert(await p.evaluate(async()=>{const{audioService:a}=await import('/src/services/audioService.ts');return a.currentHtmlAudio===window.__oldStarMedia;}),'OLD shared field BGM continues without restart across regions');
   }
  }
 }
 await audio('mode','NEW');await episode('18-field-02');
 const previousTheme=(await audio('theme','high-school')).theme;assert.equal(previousTheme,'high-school');await episode('18-field-02');
 if(platform!=='ios'){
  rejectedExt='.ogg';
  await select({page:'title',chapter:0,room:0});await episode('01-title','mp3');
  assert(requests.some(x=>x.endsWith('/01-title.ogg'))&&requests.some(x=>x.endsWith('/01-title.mp3')));
 }
 else assert.equal(requests.filter(x=>x.endsWith('.ogg')).length,0,'iOS uses bundled MP3, never the omitted web-audio tree');
 if(!await p.locator('.st-title').isVisible())await select({page:'title',chapter:0,room:0});
 await p.locator('.st-title-back').click();
 await button('ミニゲーム').waitFor();
 await noDedicated();
 const restored=await service();
 assert.equal(restored.type,'menu');assert.equal(restored.options?.newModeAsset,undefined);
 assert.equal((await audio('unlock')).theme,'high-school');assert.deepEqual(errors,[]);
 console.log('PASS',platform,'volume/mute, app lifecycle, OLD/STUDY/OSC modes, same-recording fallback, exit restores surrounding BGM without changing saved theme.');
 await context.close();
} finally {await browser?.close();await server.close();}
