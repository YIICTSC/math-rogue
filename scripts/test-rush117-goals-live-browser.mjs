import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {build} from 'esbuild';
import {root,label as site,receipt,approvedSite,collect,confirmSeen} from './rush117-goals-live-shared.mjs';
import {openRushLauncher,chooseRushProblems} from './fixtures/rush-title-navigation.mjs';
import {EXPECTED_RUSH_COUNT,EXPECTED_RUSH_SHELVES} from './fixtures/pocket-native-expectations.mjs';
const out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
const engine=process.env.QA_BROWSER??'webkit';
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
const ring='lab/pocket-ring-puzzle',save='learning-rogue:licensed-pocket-wave:v1',legacy='learning-rogue:after-school-rush:best:v1';
const titles=['数字を見本どおりに並べよう。','Match the numbers to the target.','すうじを みほんどおりに ならべよう。'];
const lower=[
 '十字で列や行を選び、Aを押したまま十字で回す。Bを押している間は完成図。',
 'Pick a row or column with the D-pad. Hold A and press a direction to turn it; hold B to see the target.',
 'じゅうじで れつ・ぎょうを えらぶ。Aを おしたまま じゅうじで まわす。Bを おしている あいだは みほん。',
];
const preview=['完成図を表示中。Bを離すと戻る。','Showing the target. Release B to return.','みほんを ひょうじちゅう。Bを はなすと もどる。'];
const langs=['JAPANESE','ENGLISH','HIRAGANA'];
try{
 const approved=await approvedSite();
 const exact=await build({stdin:{contents:`
  export {RUSH_OBJECTIVES} from './src/mini-games/after-school-rush/pocket/rushObjectives';
  export {pocketList,pocketRound} from './src/mini-games/after-school-rush/pocket/genreCatalog';
  export {SPIRE_SAVE} from './src/mini-games/after-school-rush/pocket/spire/spireEntry';
 `,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
 const api=await import('data:text/javascript;base64,'+Buffer.from(exact.outputFiles[0].text).toString('base64'));
 const all={goals:api.RUSH_OBJECTIVES,spire:api.SPIRE_SAVE,live:api.pocketList().map(r=>r.key),
   cue:api.pocketList().find(r=>r.key===ring).game.cue,
   seed:Array.from({length:8192},(_,i)=>i).find(i=>api.pocketRound(i,1,'puzzle').key===ring)};
 const ids=Object.keys(all.goals).sort();
 assert.equal(ids.length,EXPECTED_RUSH_COUNT);
 assert.deepEqual(ids,[...all.live].sort());assert.deepEqual(ids,Object.values(EXPECTED_RUSH_SHELVES).flat().sort());
 assert.deepEqual(all.goals[ring],titles);assert(Number.isInteger(all.seed));
 for(const [id,t] of Object.entries(all.goals)){
  assert.equal(t.length,3);assert(t.every(goal=>goal.length>5&&goal.length<=64),id);
  assert(t[0].endsWith('。')&&t[1].endsWith('.')&&t[2].endsWith('。'),id);
  assert(!t.some(goal=>/(D-pad|\bpress\b|\bbutton\b|十字キー|じゅうじキー|ボタン)/i.test(goal)),id+' button instructions');
  assert(!/[\u3400-\u9fff]/u.test(t[2]),id+' kana still has kanji');
 }
 for(const [w,h,safe,lang,mode] of [
  [390,844,[54,0,34,0],0,'rush'],
  [844,390,[0,0,21,47],0,'jikkuri'],
  [568,320,[0,0,12,30],0,'rush'],
  [320,568,[26,0,16,0],0,'jikkuri'],
 ]){
  const label=site+'-'+engine+'-'+mode+'-'+langs[lang]+'-'+w+'x'+h;
  const c=await browser.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1,serviceWorkers:'block'});
  try{
  await c.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===root.origin?route.continue():route.abort());
  await c.addInitScript(({ids,save,ring,legacy,mode,spire,lang,safe})=>{
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('pixel_spire_language_mode_v1',lang);
   if(mode==='jikkuri'){
    localStorage.setItem(save,JSON.stringify({v:1,entries:Object.fromEntries(ids.filter(k=>k!==ring&&k!=='roof/hopper-spire-pilot').map(k=>[k,{best:0}]))}));
    localStorage.setItem(spire,JSON.stringify({v:1,encountered:true,best:0}));
   }
   localStorage.setItem(legacy,'8249');
   const setInsets=()=>safe.forEach((n,i)=>document.documentElement.style.setProperty('--asr-safe-'+['top','right','bottom','left'][i],n+'px'));
   if(document.documentElement)setInsets();else document.addEventListener('DOMContentLoaded',setInsets,{once:true});
  },{ids,save,ring,legacy,mode,spire:all.spire,lang:langs[lang],safe});
  const p=await c.newPage(),errors=[];p.setDefaultTimeout(25_000);p.on('pageerror',e=>errors.push(e.message));
  const seen=collect(p,approved);
  const act=l=>l.tap();
  await p.goto(root.href,{waitUntil:'domcontentloaded',timeout:90000});
  await p.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
  await openRushLauncher(p,act);
  await act(p.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]'));
  await chooseRushProblems(p,act);
  const startMenu=p.locator('[data-asr-open-start]');await startMenu.waitFor();
  if(w===390){
   await act(p.getByRole('button',{name:'図鑑',exact:true}));
   const rows=p.locator('[data-asr-library-entry]');
   await rows.first().waitFor();
   const live=await rows.evaluateAll(e=>e.map(x=>x.getAttribute('data-asr-library-entry')).sort());
   assert.deepEqual(live,ids,'ordinary published menu roster has every mapped game (and only those)');
   assert.deepEqual(live,Object.keys(receipt.thumbs).sort(),'ordinary roster equals packaged asset catalog');
   if(out)await p.screenshot({path:join(out,label+'-actual-117-game-library.png'),animations:'disabled'});
   await act(p.getByRole('button',{name:/タイトルへ/}).first());
  }
  await act(startMenu);
  await act(p.locator('[data-asr-mode-choice="'+mode+'"]'));
  await p.evaluate(n=>{window.__restoreRng=Math.random;Math.random=()=>n/2**32;},all.seed);
  const t=new Date('2026-12-21T00:00:00Z');
  await p.clock.install({time:t});await p.clock.pauseAt(new Date(t.getTime()+1500));
  const puzzle=p.locator('[data-pocket-stage="puzzle"]');
  await act(puzzle);
  await p.evaluate(()=>{Math.random=window.__restoreRng;delete window.__restoreRng;});
  const app=p.locator('main.asr-root'),objective=p.locator('[data-asr-objective]'),cab=p.locator('.asr-native-cabinet'),game=p.locator('.ring-puzzle-pilot'),help=game.locator('figcaption');
  const shot=async stage=>{if(out)await p.screenshot({path:join(out,label+'-'+stage+'.png')});};
  const wait=async (fn,reason)=>{
   for(let i=0;i<160;i++){if(await fn())return;await p.clock.runFor(22);await new Promise(r=>setTimeout(r,5));}
   assert(await fn(),reason);
  };
  assert.equal(await app.getAttribute('data-asr-screen'),'ready');assert.equal(await app.getAttribute('data-asr-mode'),mode);
  assert.equal(await cab.getAttribute('data-asr-entry'),ring);assert.equal(await objective.innerText(),titles[lang]);assert.equal(await game.count(),0);
  await shot('ready');await p.clock.runFor(1640);
  await wait(async()=>await game.count()>0&&await game.getAttribute('data-ring-phase')==='2','real playable ring board');
  assert.equal(await objective.innerText(),titles[lang]);assert.equal(await help.innerText(),lower[lang]);
  const start=await game.getAttribute('data-ring-board');
  assert.equal(await p.locator('[data-asr-clock]').count(),mode==='rush'?1:0);
  assert.equal(await p.locator('[data-asr-untimed]').count(),mode==='jikkuri'?1:0);
  assert.equal(await cab.getAttribute('data-asr-outcome'),null);
  if(mode==='jikkuri')assert.equal(await p.evaluate(([k,id])=>JSON.parse(localStorage.getItem(k)).entries[id]??null,[save,ring]),null,'opening is not a clear');
  await p.evaluate(()=>document.fonts.ready);
  const report=await p.evaluate(({goals,safe,legacyCue})=>{
   const h=document.querySelector('[data-asr-objective]'),p=h.parentElement,lcd=p.querySelector('canvas'),note=p.querySelector('figcaption');
   const text=h.textContent,cls=h.className;
   const box=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height];};
   const frames=()=>[box(lcd),box(note),note.textContent];
   const after=frames(),device=p.querySelector('.asr-cabinet-content').getBoundingClientRect(),misses=[];
   // The same rendered heading and actual safe-area grid, no test mutation of game state.
   for(const [id,strings] of Object.entries(goals))for(const [lang,s] of strings.entries()){
    h.textContent=s;const r=new Range();r.selectNodeContents(h);
    const lines=[...r.getClientRects()],a=h.getBoundingClientRect(),lineHeight=parseFloat(getComputedStyle(h).lineHeight);
    // Range rectangles include font ascent/descent outside the line box.
    // Judge actual line-box layout, horizontal fit, and body overlap separately.
    if(h.scrollWidth>h.clientWidth+1||lines.length>2||lines.some(b=>b.left<a.left-1||b.right>a.right+1||b.bottom-Math.max(0,(b.height-lineHeight)/2)>device.top+1||b.left<safe[3]||b.right>innerWidth-safe[1]+1))
     misses.push({id,lang,text:s,h:box(h),lines:lines.map(b=>[b.x,b.y,b.width,b.height]),limit:device.top});
   }
   h.textContent=legacyCue;h.classList.remove('asr-round-objective');const before=frames();
   h.textContent=text;h.className=cls;
   return {after,before,restored:frames(),misses};
  },{goals:all.goals,safe,legacyCue:all.cue[lang]??all.cue[0]});
  for(const e of report.misses)console.log('HEADING_OVERFLOW '+e.id+' '+e.lang+' '+e.text);
  assert.equal(report.misses.length,0,label+' actual overflow: '+JSON.stringify(report.misses.slice(0,5)));
  const delta=Math.max(...report.before.slice(0,2).flatMap((r,i)=>r.map((v,j)=>Math.abs(v-report.after[i][j]))));
  assert(delta<.25,'appearance-only heading change moves neither LCD nor lower guide by a visible pixel: '+delta);
  assert.equal(report.before[2],report.after[2],'lower help text unchanged');
  assert.deepEqual(report.restored,report.after);
  const [[,,displayWidth,displayHeight],[,noteY]]=report.after;
  await shot('playing');
  console.log('REAL SCREEN',label,JSON.stringify({head:await objective.boundingBox(),guide:await help.boundingBox(),lcd:report.after[0],mode,localized:titles[lang],layoutDeltaCssPx:delta}));
  const top=await objective.boundingBox();
  assert(top&&top.x>=safe[3]-1&&top.x+top.width<=w-safe[1]+1&&top.y>=safe[0]-1,'header remains inside safe viewport');
  assert(displayWidth>50&&Math.abs(displayWidth/displayHeight-2)<.04&&noteY>=report.after[0][1]+displayHeight-1,label+' existing 2:1 cabinet '+JSON.stringify(report.after.slice(0,2)));
  await game.focus();await p.keyboard.down('x');await wait(async()=>await game.getAttribute('data-ring-mode')==='2','true target preview');
  assert.equal(await help.innerText(),preview[lang]);assert.equal(await objective.innerText(),titles[lang]);await shot('b-hold-preview');
  await p.keyboard.up('x');await wait(async()=>await game.getAttribute('data-ring-mode')==='0','return to native controls');
  assert.equal(await help.innerText(),lower[lang]);assert.equal(await game.getAttribute('data-ring-board'),start);
  if(mode==='jikkuri'&&w===844){
   await p.clock.runFor(29_000);assert.equal(await app.getAttribute('data-asr-screen'),'play');
   assert.equal(await game.getAttribute('data-ring-board'),start);
  }
  if(mode==='rush'&&w===568){
   const remain=Number(await p.locator('[data-asr-clock] meter').getAttribute('value'));
   assert(remain>0&&remain<=120000,'ordinary Rush has a finite positive countdown');
   await p.clock.runFor(remain+80);
   assert.equal(await cab.getAttribute('data-asr-outcome'),'time');
  }else{
   const key=async(k,down=true)=>{await p.keyboard[down?'down':'up'](k);await p.clock.runFor(85);};
   const tap=async k=>{await key(k);await key(k,false);};
   await tap('ArrowRight');assert.equal(await game.getAttribute('data-ring-x'),'1');
   await key('z');await tap('ArrowUp');await key('z',false);assert.equal(await game.getAttribute('data-ring-moves'),'1');
   await key('z');await tap('ArrowLeft');await key('z',false);
   await wait(async()=>await cab.getAttribute('data-asr-outcome')==='clear','only real native solve clears');
   assert.equal(await game.getAttribute('data-ring-moves'),'2');
   if(mode==='jikkuri')assert.deepEqual(await p.evaluate(([k,id])=>JSON.parse(localStorage.getItem(k)).entries[id],[save,ring]),{best:0});
  }
  assert.equal(await app.getAttribute('data-asr-screen'),'feedback');
  assert.equal(await objective.innerText(),titles[lang]);assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacy),'8249');
  assert.deepEqual(errors,[]);
  await shot('feedback');const served=await confirmSeen(seen,approved,/\/assets\/.*\.(js|css)$|\/arcade\/ring-puzzle-pilot\/core\.wasm$/);
  console.log('PASS actual '+label,JSON.stringify({seed:all.seed,mode,objectives:ids.length,localeStrings:ids.length*3,rf:report.after,served}));
  }finally{await c.close();}
 }
}finally{await browser.close();}
