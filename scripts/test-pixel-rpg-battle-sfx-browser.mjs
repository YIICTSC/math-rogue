// Real application launcher and accepted UI combat commands. Test-only checkpoints
// arrange authentic card definitions/encounters without playing hours of story.
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs';
const platform=process.env.VITE_APP_PLATFORM||'web',web=platform==='web',ios=platform==='ios';
process.env.VITE_WEB_PERFORMANCE_MODE=web?'true':'false';
process.env.VITE_WEB_PRELOAD_ENABLED='false';
process.env.VITE_ENABLE_DEBUG_FEATURES='false';
if(!web)process.env.VITE_PAID_EDITION='true';
if(platform==='android')process.env.VITE_ANDROID_BUNDLED_ASSETS='true';
const dir=await mkdtemp(join(tmpdir(),'traveler-sfx-'+platform+'-')),proof=process.env.TRAVELER_SFX_PROOF;
const server=await createServer({cacheDir:join(dir,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'traveler-sfx-checkpoints',enforce:'pre',transform(code,id){
 if(!id.endsWith('/pixel-rpg/PixelRpg.tsx'))return;
 const anchor='return <><main className="pixel-rpg"';
 assert(code.includes(anchor),'checkpoint uses the actual Pixel RPG screen');
 return code.replace(anchor,'globalThis.__travelerSfx={state,battle,overlay,animation,changeState,changeBattle,beginBattle,present,openTitle};'+anchor);
}}]});
let browser,p;const requests=[];let rejectOgg=false,rejectAll=false;
const pathKind=/\/(?:web-audio\/)?sfx\/(?:attack|status)-effects\/[^?]+\.(?:ogg|mp3)/;
try{
 await server.listen();const origin=server.resolvedUrls.local[0];
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:ios?{width:390,height:844}:{width:1280,height:800},locale:'ja-JP',hasTouch:true,isMobile:ios});
 await context.route(/^https?:\/\//,route=>{
  const url=new URL(route.request().url());if(url.origin!==new URL(origin).origin)return route.abort();
  if(pathKind.test(url.pathname)){requests.push(url.pathname);if(rejectAll&&/\/attack-effects\/wind\.(?:ogg|mp3)$/.test(url.pathname)||rejectOgg&&url.pathname.endsWith('.ogg'))return route.fulfill({status:404,body:'explicit absence/fallback test'});}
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
  window.__fx={cues:[],played:[],generic:[],osc:[],voice:[]};
  const sourceStart=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=sourceStart.apply(this,args),a=window.__fx.service;
    if(a){for(const [lane,set] of a.activeSfxSources)if(lane.startsWith('traveler-battle/')&&set.has(this)){
      const asset=lane.slice('traveler-battle/'.length);
      window.__fx.played.push({lane,asset,time:performance.now(),mode:'buffer',duration:this.buffer?.duration,exact:this.buffer===a.sfxBuffers[asset],state:this.context.state,volume:a.getSfxVolume()});
    }}
    return result;
  };
  const htmlPlay=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){
    const element=this,started=htmlPlay.apply(element,args),a=window.__fx.service;
    if(a)for(const [lane,set] of a.activeHtmlSfx)if(lane.startsWith('traveler-battle/')&&set.has(element)){
      void started.then(()=>window.__fx.played.push({lane,asset:lane.slice('traveler-battle/'.length),src:element.currentSrc||element.src,time:performance.now(),mode:'html',duration:element.duration,ready:element.readyState,paused:element.paused,muted:element.muted,volume:element.volume})).catch(()=>{});
    }
    return started;
  };
  const old=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.__fx.osc.push(performance.now());return old.apply(this,args);};
 });
 p=await context.newPage();p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
 async function welcome(){await dismissWebPlayLimitNotice(p);for(const name of ['あとで','後で','ランキングに参加しない','あとで決める']){const b=p.getByText(name,{exact:true}).filter({visible:true}).first();if(await b.isVisible())await b.click({timeout:1200}).catch(()=>{});}}
 await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});const menu=btn('ミニゲーム'),game=p.locator('button[data-mini-game-id=PIXEL_RPG]');
 await menu.waitFor({timeout:80000});for(let i=0;i<8;i++){await welcome();if(await game.isVisible())break;await menu.click({timeout:2400}).catch(()=>{});if(await game.waitFor({timeout:2000}).then(()=>true,()=>false))break;}
 assert(await game.isVisible(),'normal locked/unlocked launcher');assert.equal(await game.getAttribute('data-mini-game-locked'),null);await game.click();
 const start=btn('この条件で開始'),summary=p.locator('.mode-selection-summary');
 for(let i=0;i<8;i++){await welcome();if(await summary.isVisible())break;await p.waitForTimeout(160);}await summary.waitFor();
 if(!await start.isVisible()){const panel=p.locator('.mode-selection-units'),addition=panel.getByRole('button',{name:/あわせていくつ|1[けケ桁][たタ]?のたし算/}).filter({visible:true}).first();await (await addition.isVisible()?addition:panel.locator('button.group:visible').first()).click();}
 await start.waitFor();assert(await start.isEnabled());await start.click();await p.locator('.pr-title h1').waitFor();assert.match(await p.locator('.pr-title h1').innerText(),/知識の旅人と失われた世界/);
 await btn('新しく冒険する').click();await p.locator('.pr-hero-select').waitFor();await btn('この旅人で進む').click();await p.locator('.pr-save-list article').first().getByRole('button').click();await p.locator('.pr-story').waitFor();
 for(let i=0;i<12&&await p.locator('.pr-story:visible').count();i++)await p.locator('.pr-window .pr-sticky button:visible').click();await p.locator('.pr-story:visible').waitFor({state:'hidden'});await p.locator('.pr-field').waitFor();
 await p.evaluate(async()=>{
  const {audioService:a}=await import('/src/services/audioService.ts');window.__fx.service=a;
  const original=a.playTravelerBattleEffect.bind(a);a.playTravelerBattleEffect=(cue,options)=>{window.__fx.cues.push({...cue,time:performance.now()});return original(cue,options);};
  const generic=a.playSound.bind(a);a.playSound=(k)=>{window.__fx.generic.push({k,time:performance.now()});return generic(k);};
  for(const method of ['playDungeons2VoiceFile','playHighSchoolVoiceFile','playMagicVoiceFile','playLanternWarVoiceFile','playDungeonChronicleVoiceFile']){const play=a[method].bind(a);a[method]=(...args)=>{window.__fx.voice.push(method);return play(...args);};}
  const {travelerCardArtPaths}=await import('/src/mini-games/pixel-rpg/CardArtwork.tsx');
  const root='/card-illustrations/',name='ノートで防御.webp',nfd=root+encodeURIComponent(name.normalize('NFD'))+'?v=1',nfc=root+encodeURIComponent(name.normalize('NFC'))+'?v=1',unknown=root+'unknown-card.webp';
  const paths=travelerCardArtPaths([nfd,nfc,unknown]);if(JSON.stringify(paths)!==JSON.stringify([nfc,nfd,unknown]))throw Error('Japanese artwork canonical candidate order/unknown fallback');
  a.setSfxVolume(1);a.setVoiceVolume(1);await a.unlockAudio();
 });
 async function begin(region,boss,profile='elementary',rateFx='normal',reduceFx=false){
  await p.evaluate(async({region,boss,profile,rateFx,reduceFx})=>{
   const g=window.__travelerSfx,w=await import('/src/mini-games/pixel-rpg/world.ts'),a=await import('/src/mini-games/pixel-rpg/adventure.ts'),c=await import('/src/mini-games/pixel-rpg/catalog.ts');
   const id=c.HERO_LIST.find(x=>x.origin===profile)?.id??g.state.leader,base=a.newAdventure(id,12345,{...g.state.settings,rateFx,reduceFx}),map=w.mapId(region,0);
   const state={...base,map,at:w.area(map).start,stage:region,flags:['battle-tutorial']};g.present(undefined);g.changeBattle(undefined);g.changeState(state);
  },{region,boss,profile,rateFx,reduceFx});await p.locator('.pr-field').waitFor();
  await p.evaluate(({region,boss})=>{const g=window.__travelerSfx;g.beginBattle(g.state,{region,boss,variant:0,key:'real-sfx-proof:'+region});},{region,boss});
  await p.locator('.pr-combat').waitFor();await p.locator('.pr-encounter-intro').waitFor({state:'hidden'});
 }
 async function ready(names){
  await p.evaluate(async names=>{const a=window.__fx.service;await a.preloadSfx(names);},names);
  await p.waitForFunction(names=>names.every(name=>window.__fx.service.sfxBuffers[name]?.duration>0),names);
 }
 async function prepare(key,{hp=180,weak,enemyIntent,block=0,playerBlock=0,limit,heroHp,rateFx,reduceFx}={}){
  await p.evaluate(({key,hp,weak,enemyIntent,block,playerBlock,limit,heroHp,rateFx,reduceFx})=>{
   const g=window.__travelerSfx,b=g.battle,p=b.party[0];const hand=[key,'DEFEND','field-note','opening','remedy'].map((key,i)=>({id:b.serial+1+i,value:{key}}));
   const next={...b,serial:hand.at(-1).id,party:[{...p,energy:5,actions:0,block:playerBlock,hand,...(heroHp?{hp:Math.max(1,p.max-20)}:{}),...(limit?{limit}:{} )},...b.party.slice(1)],enemies:[{...b.enemies[0],hp,max:Math.max(hp,b.enemies[0].max),...(weak?{weakness:weak}:{}),...(enemyIntent?{intent:enemyIntent}:{}),block},...b.enemies.slice(1)]};
   if(rateFx||reduceFx!==undefined)g.changeState({...g.state,settings:{...g.state.settings,...(rateFx?{rateFx}:{}),...(reduceFx!==undefined?{reduceFx}:{})}});
   g.changeBattle(next);window.__fx.cues=[];window.__fx.played=[];window.__fx.generic=[];window.__fx.osc=[];window.__fx.voice=[];
  },{key,hp,weak,enemyIntent,block,playerBlock,limit,heroHp,rateFx,reduceFx});
  await p.locator('.pr-hand-card').first().waitFor();
 }
 const get=()=>p.evaluate(()=>({cues:window.__fx.cues,played:window.__fx.played,generic:window.__fx.generic,osc:window.__fx.osc,voice:window.__fx.voice}));
 const asset=(kind,effect)=>(kind==='attack'?'attack-effects/':'status-effects/')+effect;
 async function actual(name){
  await p.waitForFunction(n=>window.__fx.played.some(c=>c.asset===n&&(c.mode==='buffer'?c.exact&&c.state==='running'&&c.duration>0&&c.volume>0:!c.paused&&!c.muted&&c.ready>=2&&c.volume>0)),name,{timeout:8000});
 }
 async function card(expect,{shot,duplicate=false}={}){
  const bgm=await p.evaluate(()=>window.__fx.service.getCurrentBgmPlayback()?.type);
  if(shot&&web){
   await p.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.pr-hand img.pr-card-art')];return imgs.length>=5&&imgs.every(x=>x.complete&&x.naturalWidth>0&&!x.currentSrc.includes('unknown-card'));},null,{timeout:12000});
   console.log('ART ready',shot,await p.locator('.pr-hand img.pr-card-art').evaluateAll(xs=>xs.map(x=>decodeURIComponent(new URL(x.currentSrc).pathname))));
  }
  await p.keyboard.press('1');if(duplicate)await p.keyboard.press('1');
  if(shot&&web){const cue=p.locator('.pr-play-cue');await cue.waitFor({state:'visible'});const shown=await cue.innerText();assert(shown.trim());await p.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.pr-play-cue img.pr-card-art')];return imgs.length>0&&imgs.every(x=>x.complete&&x.naturalWidth>0&&!x.currentSrc.includes('unknown-card'));},null,{timeout:3000});await p.waitForTimeout(35);
   if(proof){await mkdir(proof,{recursive:true});const picture=await p.screenshot({path:join(proof,shot+'.jpg'),type:'jpeg',quality:77});console.log('TRAVELER_SCREEN_'+shot+'='+picture.toString('base64'));}}
  await actual(expect);await p.locator('.pr-play-cue').waitFor({state:'hidden'});await p.waitForTimeout(60);
  const receipt=await get();assert(receipt.cues.some(x=>asset(x.kind,x.effect)===expect));assert(!receipt.generic.some(x=>['attack','damage','finisher_explosion','buff','block'].includes(x.k)),'old generic sound must not double');
  if(duplicate){const q=receipt.cues.filter(x=>asset(x.kind,x.effect)===expect);assert.equal(q.length,1);assert.equal(await p.evaluate(()=>window.__travelerSfx.battle.party[0].hand.length),4,'duplicate key during locked animation cannot consume next card');}
  assert.equal(await p.evaluate(()=>window.__fx.service.getCurrentBgmPlayback()?.type),bgm,'attack does not restart/change BGM scene');
  return receipt;
 }
 await begin(0,false);await ready(['attack-effects/slash','attack-effects/fire','attack-effects/critical','status-effects/block','status-effects/heal','attack-effects/impact','attack-effects/wind','attack-effects/lightning','attack-effects/drain']);
 await prepare('STRIKE',{weak:'fire'});
 await card('attack-effects/slash',{shot:'slash-landscape',duplicate:true});
 if(web)await p.setViewportSize({width:390,height:844});
 await prepare('IRON_WAVE');await card('attack-effects/impact');
 await prepare('job:mage',{weak:'fire'});const r=await card('attack-effects/fire',{shot:'magic-portrait'});await actual('attack-effects/critical');
 const main=r.cues.find(x=>x.effect==='fire'),accent=r.cues.find(x=>x.effect==='critical');assert(main&&accent&&accent.reason==='weak-point'&&accent.at>main.at);assert(accent.time-main.time>=Math.max(0,accent.at-main.at-35)&&accent.time-main.time<accent.at-main.at+180,'timing relative to animation');
 await prepare('DEFEND');await card('status-effects/block');
 await prepare('remedy',{heroHp:true});await card('status-effects/heal');
 await prepare('STRIKE',{enemyIntent:'attack',playerBlock:100});await p.getByRole('button',{name:/ターン終了/}).click();await actual('status-effects/block');await p.waitForTimeout(450);
 await prepare('STRIKE',{enemyIntent:'attack'});await p.getByRole('button',{name:/ターン終了/}).click();await actual('attack-effects/impact');await p.waitForTimeout(450);
 await prepare('STRIKE',{enemyIntent:'venom'});await p.getByRole('button',{name:/ターン終了/}).click();await actual('status-effects/poison');await p.waitForTimeout(450);
 // Elementary protagonist remains unvoiced. The existing voice service is
 // unaffected; spell playback is a distinct SFX bus even with voice volume on.
 assert.equal((await get()).voice.length,0,'elementary battle voice still silent');
 if(web)await p.setViewportSize({width:1280,height:800});
 await begin(2,true,'magic');await prepare('job:summoner',{weak:'storm',hp:450});const q=await card('attack-effects/lightning',{shot:'boss-skill-landscape'});assert(q.cues.some(x=>x.effect==='critical'));
 await prepare('job:mage',{weak:'fire',hp:1,rateFx:'instant'});
 await p.keyboard.press('1');await actual('attack-effects/fire');await p.waitForTimeout(120);assert(await p.locator('.pr-outcome').count()||await p.evaluate(()=>window.__travelerSfx.battle.enemies[0].hp===0),'instant lethal actual damage');
 // Reduced effects still produce actual audio with SFX volume, even without particles.
 await begin(0,false,'high-school','quick',true);await prepare('job:archer',{weak:'fire'});
 await p.evaluate(()=>window.__fx.service.setSfxVolume(.5));await card('attack-effects/wind');
 const half=await p.evaluate(()=>{const a=window.__fx.service;return {gain:a.sfxGain.gain.value,volume:a.getSfxVolume()};});assert.equal(half.volume,.5);assert(Math.abs(half.gain-.5)<.05);
 await prepare('STRIKE');await p.evaluate(()=>window.__fx.service.setSfxVolume(0));await p.keyboard.press('1');await p.waitForTimeout(650);assert.equal((await get()).played.length,0,'SFX zero silent');
 await prepare('STRIKE');await p.evaluate(()=>{const a=window.__fx.service;a.setSfxVolume(1);a.toggleMute();});await p.keyboard.press('1');await p.waitForTimeout(650);assert.equal((await get()).played.length,0,'master mute silent');
 await p.evaluate(()=>window.__fx.service.toggleMute());
 // Existing OGG -> existing same-effect MP3 fallback on Web, and native MP3 on other builds.
 if(web){
  rejectOgg=true;await p.evaluate(()=>{const a=window.__fx.service;delete a.sfxBuffers['attack-effects/wind'];});await ready(['attack-effects/wind']);
  const last=await p.evaluate(()=>window.__fx.service.sfxBuffers['attack-effects/wind']?.duration);assert(last>0);assert(requests.some(x=>/\/web-audio\/sfx\/attack-effects\/wind\.ogg$/.test(x))&&requests.some(x=>/\/sfx\/attack-effects\/wind\.mp3$/.test(x)));
  await prepare('job:archer');await card('attack-effects/wind');rejectOgg=false;
 }else assert(!requests.some(x=>/\/web-audio\/sfx\/(?:attack|status)-effects\/.*\.ogg$/.test(x)),'native platform chooses packaged MP3');
 // Missing recording remains silent; no new generated/synth substitute.
 rejectAll=true;await p.evaluate(()=>{const a=window.__fx.service;delete a.sfxBuffers['attack-effects/wind'];});await prepare('job:archer');await p.keyboard.press('1');await p.waitForTimeout(700);
 const missing=await get();assert(missing.cues.some(c=>c.effect==='wind'));assert.equal(missing.played.filter(x=>x.asset==='attack-effects/wind').length,0);assert(!missing.generic.some(x=>x.k==='attack'||x.k==='buff'));rejectAll=false;
 // Mid-command exit cancels scoped audio; subsequent scenes keep their own music.
 await begin(0,false,'elementary');await prepare('job:mage',{weak:'fire'});await p.keyboard.press('1');await actual('attack-effects/fire');
 await p.evaluate(()=>window.__travelerSfx.openTitle());await p.locator('.pr-title h1').waitFor();await p.waitForTimeout(500);
 const scoped=await p.evaluate(()=>{const a=window.__fx.service;return [...a.activeSfxSources.keys(),...a.activeHtmlSfx.keys()].filter(k=>k.startsWith('traveler-battle/'));});assert.deepEqual(scoped,[]);
 assert.deepEqual(errors,[]);console.log('PASS',platform,'actual launched battle UI slash/elemental/weakness/guard/heal/enemy/boss/instant/reduced, recording playback, volume/mute, fallback/silent absence and scoped exit.');
}catch(error){if(p)console.error('Traveler SFX screen:',(await p.locator('body').innerText().catch(()=>'' )).slice(0,1800),await p.url(),await p.evaluate(()=>({cues:window.__fx?.cues,played:window.__fx?.played,generic:window.__fx?.generic})).catch(()=>''));throw error;}
finally{await browser?.close();await server.close();await rm(dir,{recursive:true,force:true});}
