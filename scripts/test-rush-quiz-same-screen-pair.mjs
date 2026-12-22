import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {chooseRushProblems,openRushLauncher,startRushMix} from './fixtures/rush-title-navigation.mjs';
import {checkRushLayout,measureQuiz,optionSelector,sizedCases,useQuizViewport} from './fixtures/rush-landscape-quiz-geometry.mjs';
const out=process.env.QA_OUTPUT??'tmp/rush-quiz-layout';
const preview=process.env.QA_CANDIDATE??'http://127.0.0.1:4173/';
const release='https://learning-rogue.yishigeict.chatgpt.site/';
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

const product=await readFile('src/mini-games/after-school-rush/rushMobileLayout.css','utf8');
const lower=product.indexOf('/* Match the shared question-left / answers-right layout');
const up=product.indexOf('/* The host cue is the round goal only.');
assert(lower>=0&&up>lower);
const patch=product.slice(lower,up);
try{
 const context=await browserContext(),page=await context.newPage();
 try{
  page.setDefaultTimeout(40000);
  await initial(page,release,'AFTER_SCHOOL_RUSH','KANJI');
  const {quiz,advance,until}=await genuineGameOver(page);
  for(const v of sizedCases){
   await useQuizViewport(page,v,tool==='webkit'&&v.w<1100);
   await advance(100);
   const base=await measureQuiz(page);
   if(v.name==='wide-landscape'||v.name==='phone-landscape-844')assert(base.overlay&&base.layout.y<30,'actual unmodified site reproduces banner overlap');
   await page.screenshot({path:join(out,tool+'-published-before-'+v.name+'.png'),animations:'disabled'});
   const css=await page.addStyleTag({content:patch});
   const after=await measureQuiz(page);
   checkRushLayout(after,v);
   if(v.w<v.h){
    assert.deepEqual([after.banner,after.question,after.controls,after.layout],[base.banner,base.question,base.controls,base.layout],'portrait computed geometry unchanged');
   }
   details.push({v,base,after});
   console.log('PASS actual paired '+tool+' '+v.name+' '+JSON.stringify({base:base.banner,beforeY:base.layout.y,overlayBefore:base.overlay,after:after.banner,afterY:after.layout.y,overlayAfter:after.overlay,controls:after.answers.map(o=>[o.h,o.hit]),title:after.title}));
   await page.screenshot({path:join(out,tool+'-product-css-paired-'+v.name+'.png'),animations:'disabled'});
   await css.evaluate(node=>node.remove());
  }
  await useQuizViewport(page,sizedCases[1],tool==='webkit');await page.addStyleTag({content:patch});
  const opts=quiz.locator(optionSelector);
  for(let i=0;i<3;i++){
   const scope=await quiz.getAttribute('data-gamepad-initial-scope');
   await doAct(opts.first());await advance(1900);
   if(i<2)await until(async()=>await quiz.getAttribute('data-gamepad-initial-scope')!==scope,'normal next question');
  }
  await until(()=>page.locator('.asr-results').isVisible(),'actual result follows three answers');
  console.log('PASS actual paired CSS session normal results');
 }finally{await context.close();}
}finally{await browser.close();await writeFile(join(out,tool+'-paired-measurements.json'),JSON.stringify(details,null,2)+'\n');}
