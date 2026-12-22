import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {build} from 'esbuild';
import {chooseRushProblems,startRushMix} from './fixtures/rush-title-navigation.mjs';

const application='http://127.0.0.1:4523/',output=process.env.QA_OUTPUT;
const waveKey='learning-rogue:licensed-pocket-wave:v1';
const waveSave=JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:7}}});
const server=spawn(process.execPath,['./node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4523','--strictPort'],{stdio:['ignore','inherit','inherit']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const layoutFailures=[];
const idleCandidates=new Set([
 'lab/pocket-star-number-grid','lab/pocket-sunset-tesserae-box','lab/pocket-automaton-postcard-slide',
 'lab/pocket-arrow-lift-courier','lab/pocket-glaze-stamp-guild','lab/pocket-sunbeam-marble-works',
 'yard/pocket-star-lantern-escort','yard/pocket-icicle-tray-keeper','yard/pocket-campus-cart-survey','lab/pocket-constellation-junction',
]);
const dealer=await build({stdin:{contents:"export {pocketRound} from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound}=await import('data:text/javascript;base64,'+Buffer.from(dealer.outputFiles[0].text).toString('base64'));
let idleSeed=-1,idleTrio=[];
for(let n=0;n<262_144;n++){
 const entries=[1,2,3].map(round=>pocketRound(n,round));
 if(entries.every(e=>idleCandidates.has(e.key)&&e.game.seconds<=13)){idleSeed=n;idleTrio=entries.map(e=>e.key);break;}
}
assert(idleSeed>=0,'find an ordinary real three-cabinet draw with bounded native idle rounds');
console.log('ARCHIVE THEME real idle draw',idleSeed,idleTrio);
const selectors={frame:'[data-asr-full-player]',title:'.asr-rush-home',setup:'.asr-pocket-title',timer:'.asr-time[data-asr-clock]',lobby:'.asr-pocket-shelf',results:'.asr-results',native:'.asr-native-cabinet'};
const color={
 plate:'rgb(36, 22, 35)',raised:'rgb(52, 32, 44)',ink:'rgb(23, 12, 25)',paper:'rgb(255, 243, 239)',
 aqua:'rgb(137, 231, 235)',red:'rgb(232, 60, 75)',amber:'rgb(255, 226, 157)',line:'rgb(196, 109, 118)',
};
const css=(l,k)=>l.evaluate((e,p)=>getComputedStyle(e)[p],k);
const hoverBg=async(l,rest,raised)=>{const state=await l.evaluate(e=>({value:getComputedStyle(e).backgroundColor,active:e.matches(':hover,:focus-visible')}));assert.equal(state.value,state.active?raised:rest);};
const colorContrast=(a,b)=>{
 const l=s=>s.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
 const x=l(a),y=l(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
};
const contrast=async(l,label)=>assert(colorContrast(await css(l,'color'),await css(l,'backgroundColor'))>=4.5,label+' 4.5:1 contrasted normal text');
const reachable=async(l,wide,by,limit,label)=>{
 const r=await l.boundingBox();
 assert(r&&r.width>=44&&r.height>=44&&r.x>=limit.left-.75&&r.y>=limit.top-.75&&r.x+r.width<=wide-limit.right+.75&&r.y+r.height<=by-limit.bottom+.75,label+' fits '+JSON.stringify(r));
 assert(await l.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),label+' is actionable by pointer');
};
async function device(play,w,h,limit,opt={}){
 const bezel=play.locator('.arduboy-display').first(),r=await bezel.boundingBox();
 assert(r&&r.width>90&&r.height>45&&r.x>=limit.left-1&&r.x+r.width<=w-limit.right+1, 'LCD lies within safe horizontal viewport');
 const edges=await bezel.evaluate(el=>{const g=getComputedStyle(el);return ['borderLeftWidth','borderRightWidth','borderTopWidth','borderBottomWidth'].map(k=>parseFloat(g[k]));});
 assert(Math.abs((r.width-edges[0]-edges[1])-2*(r.height-edges[2]-edges[3]))<=1.25,'clear playable aperture still 2:1');
 const input=play.locator('.arduboy-dpad button:visible,.arduboy-ab button:visible');
 assert(await input.count()>=4,'real cabinet physical controls remain visible');
 for(const key of await input.all())await reachable(key,w,h,limit,'native input');
 assert.equal(await play.locator('.arduboy-console').first().evaluate(e=>getComputedStyle(e).getPropertyValue('--case-face').trim()),'#d4c5c7');
 if(opt.center)assert(Math.abs((r.x+r.width/2)-(w+limit.left-limit.right)/2)<=1.5,'landscape LCD centered between real/simulated notches: '+JSON.stringify({r,available:[w,h,limit]}));
}
async function compareArchiveLayers(p,label,w,safe) {
 const geometry=await p.evaluate(()=>{
  const body=document.querySelector('.asr-library-player-body');
  const rect=(sel)=>{
   const el=document.querySelector(sel),r=el?.getBoundingClientRect(),g=el&&getComputedStyle(el);
   return r&&{x:r.x,w:r.width,center:r.x+r.width/2,pad:[g.paddingLeft,g.paddingRight],gutter:g.scrollbarGutter};
  };
  const measure=()=>({inner:[innerWidth,document.documentElement.clientWidth,visualViewport?.width],stage:rect('.app-screen-stage'),wrapper:rect('.asr-library-player'),body:rect('.asr-library-player-body'),pilot:rect('.bv-pilot'),well:rect('.arduboy-case-well'),lcd:rect('.arduboy-display')});
  const styled=measure();
  // Reapply the shipped touch viewport's 'auto' gutter in the same real cabinet, then restore it.
  const original=body.style.getPropertyValue('scrollbar-gutter'),priority=body.style.getPropertyPriority('scrollbar-gutter');
  body.style.setProperty('scrollbar-gutter','auto','important');
  let clean;
  try{clean=measure();}finally{if(original)body.style.setProperty('scrollbar-gutter',original,priority);else body.style.removeProperty('scrollbar-gutter');}
  return {styled,clean};
 });
 const expected=(w+safe.left-safe.right)/2;
 console.log('ARCHIVE NOTCH COMPARISON',label,JSON.stringify({expected,...geometry}));
 assert.equal(geometry.styled.body.gutter,'stable both-edges','balanced gutters apply only in landscape archive');
 assert.equal(geometry.clean.body.gutter,'auto','preexisting scroll policy was also measured');
 const d=geometry.styled.lcd.center-expected;
 if(Math.abs(d)>1.5)layoutFailures.push({label,offset:d,oldOffset:geometry.clean.lcd.center-expected});
}

let browsers=[];
try {
 if(output)await mkdir(output,{recursive:true});
 for(let i=0;i<160;i++){if((await fetch(application).catch(()=>null))?.ok)break;assert.equal(server.exitCode,null);
  if(i===159)throw Error('Production preview not ready');await sleep(250);}
 const desk=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const phone=await webkit.launch();
 browsers=[desk,phone];
 for(const [label,b,w,h,touch,safe] of [
  ['phone-landscape',phone,844,390,true,{top:0,left:47,right:0,bottom:18}],
  ['desktop',desk,1280,800,false,{top:0,left:0,right:0,bottom:0}],
  ['phone-portrait',phone,390,844,true,{top:44,left:0,right:0,bottom:24}],
  ['compact-portrait',phone,320,568,true,{top:0,left:0,right:0,bottom:0}],
 ]){
  const cx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,locale:'ja-JP',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await cx.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(application).origin?route.continue():route.abort());
   await cx.addInitScript(({waveKey,waveSave,safe})=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    if(!localStorage.getItem(waveKey))localStorage.setItem(waveKey,waveSave);
    // Use the same optional hooks as native Wordmark/Rush safe-area layout; only test simulates insets.
    const setInsets=()=>{for(const [edge,v] of Object.entries(safe))document.documentElement.style.setProperty('--asr-safe-'+edge,v+'px');};
    if(document.documentElement)setInsets();else document.addEventListener('DOMContentLoaded',setInsets,{once:true});
   },{waveKey,waveSave,safe});
   const p=await cx.newPage(),errors=[];p.setDefaultTimeout(40_000);p.on('pageerror',e=>errors.push(e.message));
   const act=(l,options)=>touch?l.tap(options):l.click(options);
   const shot=async(name)=>{if(output)await p.screenshot({path:join(output,label+'-'+name+'.png'),animations:'disabled'});};
   await p.goto(application,{waitUntil:'domcontentloaded'});
   await p.locator('#startup-status').waitFor({state:'hidden',timeout:90_000});
   const launcher=p.getByRole('button',{name:'ミニゲーム',exact:true});
   await launcher.waitFor({timeout:90_000});
   const limitNotice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
   let opened=false;
   for(let attempt=0;attempt<14;attempt++){
    // The real Web announcement can arrive a frame after the startup status clears.
    if(await limitNotice.isVisible()){
     await act(limitNotice.getByRole('button',{name:'わかった！',exact:true}));
     await limitNotice.waitFor({state:'hidden'});
    }
    try{await act(launcher,{timeout:1250});opened=true;break;}
    catch(err){if(err?.name!=='TimeoutError'||attempt===13)throw err;}
   }
   assert(opened,'normal launcher is genuinely activated');
   await p.locator('.mini-launch-grid').waitFor();
   await act(p.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]'));
   await chooseRushProblems(p,act);
   if(!touch)await p.mouse.move(0,0);
   const title=p.locator(selectors.title);await title.waitFor();
   const art=title.locator('.asr-rush-illustration img');await art.evaluate(img=>img.decode());
   assert.match(await art.evaluate(img=>img.currentSrc),new RegExp('arduboy-title-'+(w<h?'portrait':'landscape')+'\\.webp$'));
   assert.equal(await css(title.locator('[data-asr-open-start]'),'backgroundColor'),color.red,'original title primary matches theme');
   await shot('unchanged-title');
   await act(p.getByRole('button',{name:'図鑑',exact:true}));
   const shelf=p.locator(selectors.lobby);await shelf.waitFor();
   assert.equal(await css(shelf,'borderTopColor'),color.line);
   const unlocked=shelf.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
   const locked=shelf.locator('[data-asr-library-entry][data-asr-locked="true"]').first();
   assert.equal(await unlocked.isEnabled(),true);assert.equal(await locked.isDisabled(),true);
   await hoverBg(unlocked,color.plate,color.raised);
   assert.equal(await css(unlocked.locator('[data-pocket-status]'),'color'),color.aqua);
   await contrast(unlocked,'unlocked card');await contrast(locked,'locked card');
   const tab=shelf.locator('[data-pocket-genre=race]');
   await act(tab);assert.equal(await tab.getAttribute('aria-pressed'),'true');
   assert.equal(await css(tab,'borderTopColor'),color.aqua);
   await shot('shelf-selected');
   await act(shelf.getByRole('button',{name:'すべて',exact:true}));
   const still=unlocked.locator('img.asr-game-thumb').first();
   if(await still.count()){const size=await still.evaluate(async image=>{await image.decode();const d=image.getBoundingClientRect();return [d.width,d.height];});
    assert(size[0]>0&&Math.abs(size[0]-2*size[1])<1.5,'real shelf still fits its sharp 2:1 frame');}
   await shot('shelf-all');
   await act(unlocked);
   const frame=p.locator(selectors.frame);await frame.waitFor();await frame.locator('.arduboy-display').first().waitFor();
   const back=frame.locator('[data-asr-library-back]');await reachable(back,w,h,safe,'archive back');
   assert.equal(await css(frame.locator('.asr-library-player-nav'),'backgroundColor'),color.plate);
    assert.equal(await css(frame.locator('.bv-pilot'),'backgroundImage'),'none','full cabinet lives on the same host backdrop');
    assert.equal(await css(frame.locator('.bv-header h1'),'color'),color.amber);
   await shot('archive-play');
    if(label==='phone-landscape')await compareArchiveLayers(p,label,w,safe);
    await device(frame,w,h,safe,{center:w>h&&label!=='phone-landscape'});
   await act(back);await unlocked.waitFor();await p.waitForFunction(()=>document.activeElement?.getAttribute('data-asr-library-entry')==='gym/pocket-breakout-v');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),waveKey),waveSave,'theme cannot alter existing saved games');
   await act(p.getByRole('button',{name:/タイトルへ/}).first());
   const t0=new Date('2026-12-01T00:00:00Z');
   await p.clock.install({time:t0});await p.clock.pauseAt(new Date(t0.getTime()+3000));
   const clock=ms=>p.clock.runFor(ms);
   const reach=async(test,message,ms=75,attempts=160)=>{for(let i=0;i<attempts;i++){if(await test())return;await clock(ms);if(i%10===0)await sleep(14);}assert(await test(),message);};
   await act(p.locator('[data-asr-open-start]'));
   const setup=p.locator(selectors.setup);await setup.waitFor();
   const start=setup.locator('[data-asr-start-mode="rush"]').or(setup.getByRole('button',{name:/^(ミックスラッシュ|Mix Rush)$/})).first();
   assert.equal(await css(setup,'borderTopColor'),color.line);
   await hoverBg(start,color.red,'rgb(255, 223, 200)');await contrast(start,'start');
   const modeCards=setup.locator('[data-asr-mode-choice]');
   assert.equal(await modeCards.count(),2,'both modes appear on the real setup');
   for(const option of await modeCards.all()){
    await reachable(option,w,h,safe,'setup mode option');
    const fit=await option.evaluate(el=>{
     const box=el.getBoundingClientRect(),heading=el.querySelector('b'),description=el.querySelector('span');
     if(!heading||!description||!heading.textContent.trim()||!description.textContent.trim())return false;
     const primary=heading.getBoundingClientRect(),detail=description.getBoundingClientRect();
     const range=document.createRange();range.selectNodeContents(description);
     const lines=Array.from(range.getClientRects());
     const inside=r=>r.left>=box.left+.5&&r.right<=box.right-.5&&r.top>=box.top+.5&&r.bottom<=box.bottom-.5;
     return inside(primary)&&inside(detail)&&primary.bottom+2<=detail.top&&lines.length>=1&&lines.every(inside);
    });
    assert(fit,'mode label and description occupy separate, contained rows');
   }
   await shot('setup');
   const discovery=setup.locator('[data-asr-mode-choice="jikkuri"]');
   await act(discovery);
   assert.equal(await discovery.getAttribute('aria-pressed'),'true');
   await shot('setup-discovery');
   await act(setup.locator('[data-asr-mode-choice="rush"]'));
   // Back through the real title then use the navigation fixture (shared with release checks).
   await act(p.getByRole('button',{name:/タイトルへ/}).first());
   // Choose only the initial RNG seed; the genuine normal deal, all idle
   // outcomes, and the following three questions still run through the app.
   await p.evaluate(n=>{window.__themeOriginalRandom=Math.random;Math.random=()=>n/2**32;},idleSeed);
   await startRushMix(p,act);
   await p.evaluate(()=>{Math.random=window.__themeOriginalRandom;delete window.__themeOriginalRandom;});
   const game=p.locator(selectors.native);await reach(()=>game.isVisible(),'real round reaches ready');
   assert.equal(await game.getAttribute('data-asr-entry'),idleTrio[0],'actual launch used the independently bounded ordinary shuffle');
   assert.equal(await css(game,'borderTopColor'),color.line);
   await shot('ready');
   const timer=p.locator(selectors.timer);await reach(()=>timer.isVisible(),'real round HUD loads');
   assert.equal(await css(timer,'backgroundColor'),'rgb(28, 21, 32)');
   await reach(()=>game.locator('.arduboy-display').first().isVisible(),'trial playable LCD mounts');
   await device(game,w,h,safe);
   await shot('trial');
   await act(p.getByRole('button',{name:'一時停止',exact:true}));
   const pause=p.locator('.asr-pause');await pause.waitFor();assert.equal(await css(pause.locator('section'),'borderTopColor'),color.line);
   await contrast(pause.locator('[data-asr-resume]'),'resume');
   await shot('pause');
   await act(pause.locator('[data-asr-resume]'));
   const verdict=game.locator('.asr-verdict');
   await reach(()=>verdict.isVisible(),'a real idle trial ends',145,260);
   assert.equal(await css(verdict,'color'),'rgb(255, 155, 146)');
   await shot('feedback');
   if(label!=='compact-portrait'){
    const quiz=p.locator('[data-asr-quiz]');
    await reach(()=>quiz.isVisible(),'ordinary session reaches final three questions',175,420);
    const answers=quiz.locator('button[data-gamepad-zone=challenge-options]');
    await reach(()=>answers.first().isVisible(),'the deferred subject renders its actual answer choices',100,100);
    const board=quiz.locator('[data-gamepad-initial-scope^="unit-board-"]');
    if(await board.isVisible())await act(board.locator('button[data-gamepad-zone=unit-board-return]'));
    assert.equal(await css(quiz.locator('.basic-challenge-question'),'borderTopColor'),color.line);
    await hoverBg(answers.first(),color.raised,'rgb(255, 223, 200)');await contrast(answers.first(),'quiz answer');
    await reachable(quiz.locator('.unit-board-open-button'),w,h,safe,'quiz help button');
    await shot('quiz');
    for(let q=0;q<3;q++){
     const s=await quiz.locator('.basic-challenge-question').innerText(),n=s.match(/([0-9]+)\s*\+\s*([0-9]+)/);
     assert(n,s);await act(answers.getByText(String(+n[1]+ +n[2]),{exact:true}));await clock(1800);
    }
    const results=p.locator(selectors.results);await reach(()=>results.isVisible(),'real results after three genuine answers');
    assert.equal(await css(results.locator('.asr-results-summary > strong'),'color'),color.amber);
    await contrast(results.locator('.asr-primary'),'results retry');
    await shot('results');
    // New mode shares the same surface and replaces the clock, not the reachability tests.
    await act(results.getByRole('button',{name:/タイトルへ/}));
    await act(p.locator('[data-asr-open-start]'));
    const jikkuri=p.locator('[data-asr-mode-choice="jikkuri"]');
    if(await jikkuri.count()){
     await act(jikkuri);assert.equal(await jikkuri.getAttribute('aria-pressed'),'true');
     await shot('setup-jikkuri');
     await act(p.locator('[data-asr-start-mode="jikkuri"]'));
     const leisurely=p.locator('[data-asr-mode="jikkuri"] [data-asr-untimed]');
     await reach(()=>leisurely.isVisible(),'untimed mode has its own value');
     assert.equal(await css(leisurely,'color'),color.aqua);
     assert.equal(await p.locator(selectors.timer).count(),0);
     await shot('trial-jikkuri');
    }
   }
   assert.deepEqual(errors,[],label+' JavaScript clean');
   console.log('PASS Rush title-derived palette, real launcher and play/quiz/archive, contrast/controls/safe viewport',label,w,h);
  }finally{await cx.close();}
 }
 assert.deepEqual(layoutFailures,[],'2:1 archive LCD should center between landscape notches');
}finally{for(const b of browsers)await b.close();server.kill('SIGTERM');}
