import assert from 'node:assert/strict';
import {airTagMode,assertAirTagFullSave} from './rush-209-air-tag-adapter.mjs';
import {wallLatchMode,assertWallFullSave} from './rush-209-wall-adapter.mjs';
import {labMode,assertLabFullSave,assertLabPartialSave,assertLabRestored} from './rush-209-lab-adapter.mjs';
import {envelopeMode,assertEnvelopeFullSave,assertEnvelopeActiveSave,assertEnvelopeRestored} from './rush-209-envelope-adapter.mjs';
export const batch209NaturalSeeds=Object.freeze({"yard/pocket-wall-latch-survey":{"0":1016798,"1":89255,"2":107232,"3":48881,"4":438746,"5":388947,"6":732564,"7":307133},"lab/pocket-two-stage-lab-contest":{"0":44030,"1":1159871,"2":15488,"3":621881,"4":76826,"5":19995,"6":1418276,"7":788029},"lab/pocket-perimeter-envelope-archive":{"0":138894,"1":149055,"2":40184,"3":776345,"4":312570,"5":134283,"6":336044,"7":202813}});
export const batch209Modes=[{...airTagMode,jikkuriFail:'idle'},{...wallLatchMode,jikkuriFail:'fuel'},{...labMode,jikkuriFail:'cpu'},{...envelopeMode}];
export function batch209Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch209Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never modifies full cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual participation discovers cabinet only');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null,'idle, no-buzz or unrelated input never discovers');
};
export async function playBatch209Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,false);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'&&mode.fullKind!=='airtag'){
  if(mode.progressBeforeWait)await mode.progress(g);
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
  if(!mode.progressBeforeWait)await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'actual partial state remains nonterminal');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test,playAt); // Air Tag keeps an actual B inspection hold through the host deadline.
 if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch209Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 try{
  const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
  assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
  await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
  if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' real host deadline '+dt);
  else assert(dt<mode.shortMs,mode.id+' actual native verdict before ordinary deadline '+dt);
  if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
 }finally{if(g.releaseInspection)await g.releaseInspection();}
}
export async function enterBatch209Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');
 const field=mode.fullKind==='walllatch'?'selected':'stage';
 for(let i=0;i<8&&await g.n(field)!==index;i++)await g.press(await g.n(field)>index?1:2);await g.want(field,index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch209Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch209Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save.open,2);assert.equal(save.best,pts);
 if(mode.fullKind==='airtag')assertAirTagFullSave(save,pts,await g.n('age'),await g.n('marks'));
 if(mode.fullKind==='walllatch')assertWallFullSave(save,pts,await g.n('fuel'));
 if(mode.fullKind==='lab')assertLabFullSave(save,await g.snapshot());
 if(mode.fullKind==='envelope')assertEnvelopeFullSave(save,await g.snapshot());
 await reach(async()=>(await saved())?.best===pts,'true completed course updates the exact library record');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'actual Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch209Full(mode,g,host,1);
 if(mode.fullKind==='envelope')assert.deepEqual(await record(),{...save,active:{stage:1,history:[]}});
 else assert.deepEqual(await record(),save);
 if(mode.fullKind==='lab'){
  const before=await g.partial(),partial=await record();assert.equal(before.committed,1);assert.deepEqual({...partial,resume:null},save);assertLabPartialSave(partial,before);
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch209Full(mode,g,host,1);assertLabRestored(await g.snapshot(),before);assert.deepEqual(await record(),partial);
 }else if(mode.fullKind==='walllatch'){
  const before=await g.partial();assert.equal(before.readmask,1);assert.equal(before.mode,3);
  await act(back);await card.waitFor();const partial=await record();assert.deepEqual({...partial,draft:null},save);assert.equal(partial.draft?.stage,1);assert(partial.draft.commands.length>0);
  await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch209Full(mode,g,host,1);const restored=await g.snap();
  for(const key of ['x','y','mode','wall','fuel','readmask','readings','latches','departs','chain','dup','qual'])assert.equal(restored[key],before[key],'actual attached-route restore '+key);
  assert.deepEqual({...await record(),draft:null},save);
 }else if(mode.fullKind==='envelope'){
  const before=await g.partial(),partial=await record();assert.deepEqual({...partial,active:null},save);assertEnvelopeActiveSave(partial,before);
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('resumable',1);await host.focus();await g.press(16);await g.want('scene','field');await g.want('stage',1);assertEnvelopeRestored(await g.snapshot(),before);assert.deepEqual(await record(),partial);
 }
 await proof('actual-full-cabinet-resume');
}
