import assert from 'node:assert/strict';
import {stackLeapMode,assertStackLeapFullSave} from './rush-205-stack-adapter.mjs';
import {glimmerMode,assertGlimmerFullSave} from './rush-205-glimmer-adapter.mjs';
import {buzzMode,assertBuzzFullSave,assertBuzzRestored} from './rush-205-buzz-adapter.mjs';
import {notebookMode,assertNotebookFullSave,assertNotebookFullNext} from './rush-205-notebook-adapter.mjs';
export const batch205NaturalSeeds=Object.freeze({"lab/pocket-hidden-glimmer-survey":{"0":153734,"1":532847,"2":93904,"3":204225,"4":411242,"5":69179,"6":528836,"7":336917},"lab/pocket-quick-buzz-quiz-meet":{"0":867054,"1":285319,"2":319688,"3":103185,"4":125698,"5":117075,"6":387292,"7":275077},"lab/pocket-forked-field-notebook":{"0":764774,"1":83439,"2":523936,"3":82641,"4":302258,"5":715107,"6":143500,"7":135069}});
export const batch205Modes=[{...stackLeapMode},{...glimmerMode},{...buzzMode},{...notebookMode,fullPhase:5}];
export function batch205Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch205Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never modifies full cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual participation discovers cabinet only');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null,'idle, no-buzz or unrelated input never discovers');
};
export async function playBatch205Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,false);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'&&mode.fullKind!=='stackleap'){
  if(mode.progressBeforeWait)await mode.progress(g);
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
  if(!mode.progressBeforeWait)await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'actual partial state remains nonterminal');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test); // Stack keeps an actual B inspection hold through the host deadline.
 if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch205Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 try{
  const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
  assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
  await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
  if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' real host deadline '+dt);
  else assert(dt<mode.shortMs,mode.id+' actual native verdict before ordinary deadline '+dt);
  if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
 }finally{if(g.releaseInspection)await g.releaseInspection();}
}
export async function enterBatch205Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');
 const field=mode.fullKind==='glimmer'?'selected':'stage';
 for(let i=0;i<8&&await g.n(field)!==index;i++)await g.press(await g.n(field)>index?1:2);await g.want(field,index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch205Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch205Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save.open,2);assert.equal(save.best,pts);
 if(mode.fullKind==='stackleap')assertStackLeapFullSave(save,pts,await g.n('age'),await g.n('alive'));
 if(mode.fullKind==='glimmer')assertGlimmerFullSave(save,pts);
 if(mode.fullKind==='buzz')assertBuzzFullSave(save,await g.snapshot());
 if(mode.fullKind==='notebook')assertNotebookFullSave(save,await g.snapshot());
 await reach(async()=>(await saved())?.best===pts,'true completed course updates exact library record');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'actual Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch205Full(mode,g,host,1);
 if(mode.fullKind==='notebook')assertNotebookFullNext(save,await record());
 else if(mode.fullKind==='glimmer'){
  // A real first record of the next course creates an actual native history.
  await g.partial();const current=await record();assert.deepEqual({...current,draft:null},save);assert.equal(current.draft?.stage,1);assert(current.draft.commands.length>0);
 }else assert.deepEqual(await record(),save);
 if(mode.fullKind==='buzz'){
  await g.humanRound();const before=await g.snapshot(),partial=await record();
  assert.equal(before.committed,1);assert.deepEqual({...partial,resume:null},save);
  assert.deepEqual(partial.resume,{stage:1,completed:before.committed,humanright:before.humanright,humancorrect:before.humancorrect,cpuright:before.cpuright,cpucorrect:before.cpucorrect,mutual:before.mutual,timeouts:before.timeouts});
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch205Full(mode,g,host,1);assertBuzzRestored(await g.snapshot(),before);assert.deepEqual(await record(),partial);
 }else if(mode.fullKind==='glimmer'){
  const before=await g.n('records');assert.equal(before,1);
  await act(back);await card.waitFor();const partial=await record();assert.equal(partial.draft?.stage,1);
  await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch205Full(mode,g,host,1);await g.want('records',before);assert.deepEqual({...await record(),draft:null},save);
 }else if(mode.fullKind==='notebook'){
  const before=await g.partial();const partial=await record();
  assert.deepEqual({...partial,active:null},save);assert.deepEqual(partial.active,{stage:1,history:[16]});
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('resumable',1);await host.focus();await g.press(16);await g.want('scene','field');await g.want('stage',1);
  const restored=await g.snapshot();assert.deepEqual({...restored,age:0},{...before,age:0});assert.deepEqual(await record(),partial);
 }
 await proof('actual-full-cabinet-resume');
}
