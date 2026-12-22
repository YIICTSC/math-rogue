import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {createServer} from 'vite';
import {EXPECTED_RUSH_COUNT,EXPECTED_RUSH_SHELVES} from './fixtures/pocket-native-expectations.mjs';
const route='/objective-qa',cache=await mkdtemp(join(tmpdir(),'rush-goals-'));
const out=process.env.RUSH_OBJECTIVE_OUTPUT;
if(out)await mkdir(out,{recursive:true});
const webkitMode=process.env.RUSH_OBJECTIVE_BROWSER==='webkit',engine=webkitMode?'webkit':'chromium';
const server=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:cache,logLevel:'error',
 optimizeDeps:{entries:['scripts/fixtures/after-school-rush.tsx'],noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rush-goal-real-launcher',configureServer(s){s.middlewares.use(route,async(_,res)=>{
  res.setHeader('Content-Type','text/html');
  res.end(await s.transformIndexHtml(route,'<!doctype html><html lang="ja" class="app-platform-ios"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}.app-shell{height:100dvh!important}.app-screen-stage,#root{height:100%}</style><div class="app-shell"><div class="app-screen-stage"><div id="root"></div></div></div><script type="module" src="/scripts/fixtures/after-school-rush.tsx"></script></html>'));
 });}}]});
await server.listen();
const url='http://127.0.0.1:'+server.httpServer.address().port+route;
const browser=webkitMode?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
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
 const dial=await browser.newPage();
 await dial.goto(url,{waitUntil:'domcontentloaded',timeout:90_000});
 const all=await dial.evaluate(async id=>{
  const {RUSH_OBJECTIVES:goals}=await import('/src/mini-games/after-school-rush/pocket/rushObjectives.ts');
  const {pocketList,pocketRound}=await import('/src/mini-games/after-school-rush/pocket/genreCatalog.ts');
  const {SPIRE_SAVE:spire}=await import('/src/mini-games/after-school-rush/pocket/spire/spireEntry.ts');
  return {goals,spire,live:pocketList().map(r=>r.key),cue:pocketList().find(r=>r.key===id).game.cue,
   seed:Array.from({length:8192},(_,i)=>i).find(i=>pocketRound(i,1,'puzzle').key===id)};
 },ring);
 await dial.close();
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
  [320,568,[26,0,16,0],0,'rush'],[844,390,[0,0,21,47],0,'rush'],
  [844,390,[0,47,21,0],1,'jikkuri'],[320,568,[26,0,16,0],1,'jikkuri'],
  [568,320,[0,0,12,30],2,'rush'],[390,844,[54,0,34,0],2,'jikkuri'],
 ].filter(([w,h])=>!process.env.RUSH_OBJECTIVE_VIEW||process.env.RUSH_OBJECTIVE_VIEW===w+'x'+h)){
  const label=engine+'-'+mode+'-'+langs[lang]+'-'+w+'x'+h;
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({ids,seed,save,ring,legacy,mode,spire})=>{
   Math.random=()=>seed/4294967296;
   if(mode==='jikkuri'){
    localStorage.setItem(save,JSON.stringify({v:1,entries:Object.fromEntries(ids.filter(k=>k!==ring&&k!=='roof/hopper-spire-pilot').map(k=>[k,{best:0}]))}));
    localStorage.setItem(spire,JSON.stringify({v:1,encountered:true,best:0}));
   }
   localStorage.setItem(legacy,'8249');
  },{ids,seed:all.seed,save,ring,legacy,mode,spire:all.spire});
  await p.clock.install({time:new Date('2026-12-21T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-21T00:00:02Z'));
  await p.goto(url+'?lang='+langs[lang],{waitUntil:'domcontentloaded',timeout:90_000});
  await p.evaluate(v=>v.forEach((n,i)=>document.documentElement.style.setProperty('--asr-safe-'+['top','right','bottom','left'][i],n+'px')),safe);
  for(const selector of ['[data-asr-open-start]','[data-asr-mode-choice="'+mode+'"]','[data-pocket-stage="puzzle"]']){
   const control=p.locator(selector);await control.waitFor({timeout:90_000});
   const b=await control.boundingBox();assert(b,selector);await p.mouse.click(b.x+b.width/2,b.y+b.height/2);
  }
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
  assert.deepEqual(report.before,report.after,'same LCD and lower native guide, before and after');
  assert.deepEqual(report.restored,report.after);
  const [[,,displayWidth,displayHeight],[,noteY]]=report.after;
  await shot('playing');
  assert(displayWidth>50&&Math.abs(displayWidth/displayHeight-2)<.04&&noteY>=report.after[0][1]+displayHeight-1,label+' existing 2:1 cabinet '+JSON.stringify(report.after.slice(0,2)));
  await game.focus();await p.keyboard.down('x');await wait(async()=>await game.getAttribute('data-ring-mode')==='2','true target preview');
  assert.equal(await help.innerText(),preview[lang]);assert.equal(await objective.innerText(),titles[lang]);
  await p.keyboard.up('x');await wait(async()=>await game.getAttribute('data-ring-mode')==='0','return to native controls');
  assert.equal(await help.innerText(),lower[lang]);assert.equal(await game.getAttribute('data-ring-board'),start);
  if(mode==='jikkuri'&&w===844){
   await p.clock.runFor(29_000);assert.equal(await app.getAttribute('data-asr-screen'),'play');
   assert.equal(await game.getAttribute('data-ring-board'),start);
  }
  if(mode==='rush'&&lang===2){
   await p.clock.runFor(Number(await p.locator('[data-asr-clock] meter').getAttribute('value'))+80);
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
  await shot('feedback');await p.context().close();console.log(label+' fits '+ids.length*3+' real localized objectives; original lower guide and native outcome unchanged.');
 }
}finally{await browser.close();await server.close();await rm(cache,{recursive:true,force:true});}
