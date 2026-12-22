import assert from 'node:assert/strict';
import {root,label,approvedSite,collect,confirmSeen} from './rush-quiz-official-browser-receipt.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {chooseRushProblems,openRushLauncher,startRushMix} from './fixtures/rush-title-navigation.mjs';
import {checkRushLayout,measureQuiz,optionSelector,sizedCases,useQuizViewport} from './fixtures/rush-landscape-quiz-geometry.mjs';
const out=process.env.QA_OUTPUT??'tmp/rush-quiz-layout';
const preview=process.env.QA_CANDIDATE??'http://127.0.0.1:4173/';
const release=root.href;
const fingerprints=await approvedSite();
const tool=process.env.QA_BROWSER??'chromium';
const browser=await(tool==='webkit'?webkit:chromium).launch(tool==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}:undefined);
const capture=process.env.QA_ONLY??'both';
await mkdir(out,{recursive:true});
const details=[];
const doAct=l=>l.tap();
const nap=()=>new Promise(r=>setTimeout(r,10));
async function initial(page,root,id='AFTER_SCHOOL_RUSH',subject='KANJI',answer='CHOICE'){
 await page.goto(root,{waitUntil:'domcontentloaded',timeout:90000});
 await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
 await openRushLauncher(page,doAct);
 const menu=page.locator('button[data-mini-game-id="'+id+'"]');
 if(!await menu.isVisible()){
  const browse=page.getByRole('button',{name:/^(すべて|全て|すべてのゲーム)$/}).first();
  if(await browse.isVisible())await doAct(browse);
 }
 await doAct(menu);
 const picker=page.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
 await picker.waitFor({timeout:40000});
 if(subject==='ADDITION')await chooseRushProblems(page,doAct);
 else{
  const tab=picker.getByRole('button',{name:'漢字',exact:true}).first();
  await tab.waitFor();
  await doAct(tab);
  const year=picker.getByRole('button',{name:/^小学2年/}).first();
  await year.waitFor();await doAct(year);
  if(answer!=='CHOICE')await doAct(picker.getByRole('button',{name:answer==='WRITING'?'書き':'入力',exact:true}).first());
  await doAct(picker.getByRole('button',{name:'この条件で開始',exact:true}).first());
 }
}
async function genuineGameOver(page){
 const btn=page.locator('[data-asr-open-start]');
 await btn.waitFor({timeout:40000});
 const start=new Date('2026-12-22T00:00:00Z');
 await page.clock.install({time:start});await page.clock.pauseAt(new Date(start.getTime()+2000));
 await page.evaluate(()=>{window.__rngBack=Math.random;Math.random=()=>76/2**32;});
 await startRushMix(page,doAct);
 await page.evaluate(()=>{Math.random=window.__rngBack;delete window.__rngBack;});
 const advance=ms=>page.clock.runFor(ms);
 const until=async(pred,msg,step=35,limit=350)=>{
  for(let i=0;i<limit;i++){if(await pred())return;await advance(step);if(!(i%8))await nap();}
  throw Error(msg);
 };
 const app=page.locator('main.asr-root');
 const cabinet=page.locator('.asr-native-cabinet');
 for(let n=1;n<=3;n++){
  await until(async()=>await app.getAttribute('data-asr-screen')==='results'||await cabinet.count()&&await cabinet.getAttribute('data-asr-round')===String(n)&&['play','feedback'].includes(await cabinet.getAttribute('data-asr-phase')),'timed gameplay '+n);
  if(await app.getAttribute('data-asr-screen')==='results')break;
  const live=page.locator('[data-asr-clock] meter');
  const t=await live.count()?Number(await live.getAttribute('value')):0;
  if(t>250){
   let left=t-250;
   while(left>0){const hop=Math.min(4000,left);await advance(hop);left-=hop;}
  }
  await until(async()=>n===3&&(await app.getAttribute('data-asr-screen'))==='results'||await cabinet.count()&&['time','mistake'].includes(await cabinet.getAttribute('data-asr-outcome')),'real lost life '+n,90,145);
  await advance(820);
 }
 const quiz=page.locator('[data-asr-quiz] > [data-gamepad-question-screen]');
 await until(()=>quiz.isVisible(),'real Game Over hands off to the shared quiz',50,500);
 return {quiz,advance,until};
}
async function browserContext(){
 const context=await browser.newContext({viewport:{width:1536,height:710},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'ja-JP',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.addInitScript(()=>{
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  localStorage.setItem('pixel_spire_math_correct_count_v1','5000');
 });
 return context;
}
async function rush(root,kind,subject){
 const ctx=await browserContext(),page=await ctx.newPage();
 page.setDefaultTimeout(40000);
 const errs=[];page.on('pageerror',e=>errs.push(e.message));const loaded=collect(page,fingerprints);
 try{
  await initial(page,root,'AFTER_SCHOOL_RUSH',subject);
  if(subject==='KANJI'){
   const book=page.getByRole('button',{name:'図鑑',exact:true});await book.waitFor();await doAct(book);
   const tiles=page.locator('[data-asr-library-entry]');await tiles.first().waitFor();assert.equal(await tiles.count(),121);
   await doAct(page.getByRole('button',{name:/タイトルへ/}).first());
  }
  const {quiz,advance,until}=await genuineGameOver(page);
  const shot=async name=>page.screenshot({path:join(out,tool+'-'+kind+'-'+subject+'-'+name+'.png'),animations:'disabled',timeout:16000});
  const opts=quiz.locator(optionSelector);
  if(subject==='ADDITION'){
   const board=quiz.locator('[data-gamepad-initial-scope^="unit-board-"]');
   const boardButton=quiz.locator('.unit-board-open-button');
   const v=sizedCases[1];await useQuizViewport(page,v,tool==='webkit');
   const state=()=>quiz.getAttribute('data-gamepad-initial-scope');
   const q1=await state();
   await until(()=>board.isVisible(),'actual first-visit unit board');
   await doAct(board.locator('[data-gamepad-zone=unit-board-close]'));await advance(1100);
   assert.equal(await state(),q1,'X must not answer beneath board');assert(await opts.evaluateAll(a=>a.every(b=>!b.disabled)));
   await doAct(boardButton);await until(()=>board.isVisible(),'reopen unit board');
   await doAct(board.locator('[data-gamepad-zone=unit-board-return]'));await advance(1100);
   assert.equal(await state(),q1,'footer must not answer beneath board');assert(await opts.evaluateAll(a=>a.every(b=>!b.disabled)));
   const geometry=await measureQuiz(page);checkRushLayout(geometry,v);
   await shot('unit-board-clean-close');
  }else{
   assert.match(await quiz.getAttribute('data-gamepad-initial-scope'),/^kanji-challenge-/);
   assert.match(await quiz.locator('.reward-hint-banner').innerText(),/ゲームオーバー。最後に3問/);
   for(const v of sizedCases){
    if(kind==='before'&&!['wide-landscape','phone-landscape-844','phone-portrait'].includes(v.name))continue;
    await useQuizViewport(page,v,tool==='webkit'&&v.w<1100);
    await advance(90);const row=await measureQuiz(page);
    details.push({kind,subject,viewport:v.name,...row});
    console.log(kind,tool,subject,v.name,JSON.stringify(row));
    await shot(v.name);
    if(kind==='after')checkRushLayout(row,v);
    else if(v.name==='wide-landscape'){
     assert(risky(row,v),'reported real baseline overlap/top bias reproduced');
    }
   }
  }
  if(kind==='after'){
   for(let i=0;i<3;i++){
    const scope=await quiz.getAttribute('data-gamepad-initial-scope');
    const q=await quiz.locator('.basic-challenge-question').innerText();
    const n=q.match(/([0-9]+)\s*\+\s*([0-9]+)/);
    await doAct(subject==='ADDITION'&&n?opts.getByText(String(Number(n[1])+Number(n[2])),{exact:true}):opts.first());
    await advance(1900);
    if(i<2)await until(async()=>await quiz.getAttribute('data-gamepad-initial-scope')!==scope,'next question follows exactly one answer');
   }
   await until(()=>page.locator('.asr-results').isVisible(),'genuine three answers return to results');
   assert(!await quiz.count());
  }
  assert.deepEqual(errs,[]);
  const bytes=await confirmSeen(loaded,fingerprints);console.log('PASS actual production quiz by official immutable bytes',label,subject,JSON.stringify(bytes));
 }finally{await ctx.close();}
}
function risky(row,v){return row.overlay||row.bannerPosition==='absolute'&&row.banner.y<45&&(row.banner.y+row.layout.b)/2<v.h*.40;}


try{
 await rush(release,'after','KANJI');await rush(release,'after','ADDITION');
}finally{await browser.close();await writeFile(join(out,tool+'-measurements.json'),JSON.stringify(details,null,2)+'\n');}
