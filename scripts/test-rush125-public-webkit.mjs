import assert from 'node:assert/strict';
import {webkit} from 'playwright';
import {build} from 'esbuild';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {root,label,approvedSite,collect,confirmSeen,thumbnail} from './rush125-live-shared.mjs';
import {openRushLauncher,chooseRushProblems} from './fixtures/rush-title-navigation.mjs';
import {batch125Modes} from './fixtures/rush-125-batch.mjs';
import {EXPECTED_RUSH_COUNT,EXPECTED_RUSH_SHELVES} from './fixtures/pocket-native-expectations.mjs';
const ids=Object.values(EXPECTED_RUSH_SHELVES).flat().sort();
assert.equal(EXPECTED_RUSH_COUNT,125);assert.equal(ids.length,125);
const out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
const compiled=await build({stdin:{contents:"export { SPIRE_SAVE } from './src/mini-games/after-school-rush/pocket/spire/spireEntry'; export {RUSH_OBJECTIVES} from './src/mini-games/after-school-rush/pocket/rushObjectives';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {SPIRE_SAVE:spire,RUSH_OBJECTIVES}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const storage='learning-rogue:licensed-pocket-wave:v1';
const solution=[
 [844,390,[0,0,21,47],'icicletray'],
 [390,844,[54,0,34,0],'campuscart'],
 [932,430,[0,59,21,0],'constellation'],
 [390,844,[54,0,34,0],'pulserail'],
];
let b;
try{
 const official=await approvedSite();b=await webkit.launch();
 for(const [width,height,safe,type] of solution){
  const mode=batch125Modes.find(m=>m.type===type),id=mode.id,slug=id.split('/pocket-')[1];
  const cx=await b.newContext({viewport:{width,height},locale:'ja-JP',hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   await cx.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===root.origin?r.continue():r.abort());
   await cx.addInitScript(({storage,ids,id,spire,safe})=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    if(!localStorage.getItem(storage)){
     const old=Object.fromEntries(ids.filter(k=>k!==id&&k!=='roof/hopper-spire-pilot').map(k=>[k,{best:0}]));
     localStorage.setItem(storage,JSON.stringify({v:1,entries:old}));
     localStorage.setItem(spire,JSON.stringify({v:1,encountered:true,best:0}));
    }
    const inset=()=>safe.forEach((n,i)=>document.documentElement.style.setProperty('--asr-safe-'+['top','right','bottom','left'][i],n+'px'));
    if(document.documentElement)inset();else document.addEventListener('DOMContentLoaded',inset,{once:true});
   },{storage,ids,id,spire,safe});
   const page=await cx.newPage(),errors=[];
   page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
   const loaded=collect(page,official);
   const act=l=>l.tap();
   const shot=async name=>{if(out)await page.screenshot({path:join(out,label+'-webkit-'+type+'-'+name+'.png'),animations:'disabled'});};
   await page.goto(root.href,{waitUntil:'domcontentloaded',timeout:90000});
   await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
   await openRushLauncher(page,act);
   await act(page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]'));
   await chooseRushProblems(page,act);
   await act(page.locator('[data-asr-open-start]'));await act(page.locator('[data-asr-mode-choice="jikkuri"]'));
   assert.equal(await page.locator('[data-asr-unseen]').getAttribute('data-asr-unseen'),'1');
   const now=new Date('2026-12-22T00:00:00Z');
   await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+2000));
   await act(page.locator('[data-asr-start-mode="jikkuri"]'));
   const advance=ms=>page.clock.runFor(ms),host=page.locator(mode.shell);
   const reach=async(fn,msg)=>{for(let t=0;t<180;t++){if(await fn())return;await advance(25);if(!(t%10))await new Promise(r=>setTimeout(r,8));}assert(await fn(),type+' missing '+msg);};
   const objective=page.locator('[data-asr-objective="'+id+'"]');
   await reach(()=>objective.isVisible(),'this unseen-only Ready target');
   assert.equal(await objective.innerText(),RUSH_OBJECTIVES[id][0]);
   await thumbnail(page.locator('.asr-round-showcase img.asr-game-thumb'),id);
   await shot('authentic-ready-frame');
   await reach(async()=>await page.locator('[data-asr-screen="play"][data-asr-mode="jikkuri"]').count()>0,'true Jikkuri through normal launcher');
   const hold=async mask=>{
    const keys=Object.keys(mode.keys).map(Number).filter(k=>mask&k);
    await host.focus();for(const k of keys)await page.keyboard.down(mode.keys[k]);
    return async()=>{for(const k of keys.toReversed())await page.keyboard.up(mode.keys[k]);};
   };
   const g=mode.driver({host,hold,reach,advance,page,touch:false});
   await g.want('scene','field');await mode.ready(g);await mode.quiet(g);
   assert.equal(await page.locator('[data-asr-clock]').count(),0);await page.locator('[data-asr-untimed]').waitFor();
   const frame=await host.locator('canvas').boundingBox(),goal=await objective.boundingBox(),help=await host.locator('figcaption').boundingBox();
   const inSafe=r=>r&&r.x>=safe[3]-1&&r.x+r.width<=width-safe[1]+1&&r.y>=safe[0]-1&&r.y+r.height<=height-safe[2]+1;
   assert(inSafe(frame)&&Math.abs(frame.width/frame.height-2)<.04,JSON.stringify({frame,safe}));
   assert(inSafe(goal)&&goal.y+goal.height<=frame.y);
   assert(inSafe(help)&&help.y>=frame.y+frame.height-1,JSON.stringify({help,safe}));
   for(const button of await host.locator('['+mode.control+']:visible').all()){
    const r=await button.boundingBox();assert(inSafe(r)&&r.width>=44&&r.height>=44,JSON.stringify({r,safe}));
    assert(await button.evaluate(node=>{const t=node.getBoundingClientRect();return node.contains(document.elementFromPoint(t.x+t.width/2,t.y+t.height/2));}));
   }
   const saved=()=>page.evaluate(([k,id])=>JSON.parse(localStorage.getItem(k)).entries[id]??null,[storage,id]);
   const full=()=>page.evaluate(k=>localStorage.getItem(k),mode.save);
   assert.equal(await saved(),null);assert.equal(await full(),null);
   const playAt=await page.evaluate(()=>performance.now());
   const past=17_100;
   if(mode.lateHold) await mode.lateHold(g);
   else for(let ms=26_000;ms>0;ms-=6000)await advance(Math.min(6000,ms));
   const elapsed=await page.evaluate(()=>performance.now())-playAt;
   assert(elapsed>past, 'actually played beyond the timed variant deadline: '+elapsed);
   await g.want('phase',0);await mode.quiet(g);
   assert.equal(await saved(),null);assert.equal(await page.locator('[data-asr-clock]').count(),0);
   await shot('still-live-past-normal-deadline');
   if(mode.lateWin)await mode.lateWin(g);else await mode.play(g,8);
   await reach(()=>page.locator('.asr-verdict[data-outcome="clear"]').isVisible(),'authentic delayed solve');
   await g.want(mode.cut,0);await reach(async()=>!!(await saved()),'true Jikkuri archive persisted');assert.equal(await full(),null);
   await shot('actual-untimed-discovery');
   const seen=await confirmSeen(loaded,official,{test:u=>/\/assets\/.*\.(js|css)$/.test(u)||u.endsWith('/arcade/'+slug+'/core.wasm')});
   assert.deepEqual(errors,[]);
   console.log('PASS public WebKit iOS viewport',JSON.stringify({site:root.href,id,width,height,safe,frame,goal,help,elapsed,study:'untimed -> actual archive unlock',seen}));
  }finally{await cx.close();}
 }
}finally{await b?.close();}
