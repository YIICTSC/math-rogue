import assert from 'node:assert/strict';
import {deskMode,assertDeskFullSave} from './rush-213-desk-adapter.mjs';
import {driftingFootbridgeMode,assertDriftFullSave} from './rush-213-drift-adapter.mjs';
import {foldMode,assertFoldFullSave,assertFoldPartialSave,assertFoldRestored} from './rush-213-fold-adapter.mjs';
import {specimenMode,assertSpecimenFullSave,assertSpecimenActiveSave,assertSpecimenRestored} from './rush-213-specimen-adapter.mjs';
import {beginBridge,stepBridge,vector as driftVector} from './drifting-footbridge-reference.mjs';
export const batch213NaturalSeeds=Object.freeze({"yard/pocket-drifting-footbridge-relay":{"0":353270,"1":187391,"2":329816,"3":33097,"4":168586,"5":46019,"6":42348,"7":893965},"lab/pocket-reopening-corridor-survey":{"0":202526,"1":435015,"2":460904,"3":204745,"4":225722,"5":327747,"6":718124,"7":225621},"yard/pocket-misfiled-specimen-recovery":{"0":88846,"1":477407,"2":212664,"3":234769,"4":108370,"5":207947,"6":130500,"7":61085}});
export const batch213Modes=[{...deskMode,jikkuriFail:'idle'},{...driftingFootbridgeMode,jikkuriFail:'missing'},{...foldMode,jikkuriFail:'seals'},{...specimenMode}];
export function batch213Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch213Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never modifies full cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual participation discovers cabinet only');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null,'idle, no-buzz or unrelated input never discovers');
};
export async function playBatch213Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,false);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){
  if(mode.progressBeforeWait)await mode.progress(g);
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
  if(!mode.progressBeforeWait)await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'actual partial state remains nonterminal');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test,playAt);
 if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch213Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 try{
  const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
  assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
  await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
  if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' real host deadline '+dt);
  else assert(dt<mode.shortMs,mode.id+' actual native verdict before ordinary deadline '+dt);
  if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
 }finally{if(g.releaseInspection)await g.releaseInspection();}
}
export async function enterBatch213Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');
 const field=mode.fullKind==='driftingbridge'?'selected':'stage';
 for(let i=0;i<8&&await g.n(field)!==index;i++)await g.press(await g.n(field)>index?1:2);await g.want(field,index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch213Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch213Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save.open,2);assert.equal(save.best,pts);
 if(mode.fullKind==='instructiondesk')assertDeskFullSave(save,pts,await g.probe());
 if(mode.fullKind==='driftingbridge')assertDriftFullSave(save,pts,await g.n('activeticks'));
 if(mode.fullKind==='fold')assertFoldFullSave(save,await g.snapshot());
 if(mode.fullKind==='specimen')assertSpecimenFullSave(save,await g.snapshot());
 await reach(async()=>(await saved())?.best===pts,'true completed course updates the exact library record');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'actual Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch213Full(mode,g,host,1);
 if(mode.fullKind==='specimen')assert.deepEqual(await record(),{...save,active:{stage:1,history:[]}});
 else if(mode.fullKind==='fold')assert.deepEqual({...await record(),resume:null},save);
 else if(mode.fullKind==='driftingbridge')assert.deepEqual({...await record(),draft:null},save);
 else assert.deepEqual(await record(),save);
 if(mode.fullKind==='driftingbridge'){
  const before=await g.canonical();assert.equal(before.attach,1);assert.equal(before.markcount,1);
  await act(back);await card.waitFor();const partial=await record();assert.deepEqual({...partial,draft:null},save);assert.equal(partial.draft?.stage,1);assert(partial.draft.commands.length>0);
  const replay=beginBridge(0,1,1);for(const [mask,count] of partial.draft.commands)for(let n=0;n<count;n++)stepBridge(replay,mask);assert.equal(replay.attach,1);assert.equal(replay.markcount,1);
  const saveDelta=replay.age-before.age,expectedSaved={...before};assert(Number.isInteger(saveDelta)&&saveDelta>=0&&saveDelta<=6,'only observed live zero-input ticks may pass before Back saves');for(let n=0;n<saveDelta;n++)stepBridge(expectedSaved,0);assert.deepEqual(driftVector(replay),driftVector(expectedSaved),'actual attached position/history at save exactly matches 70-field independent replay');
  await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch213Full(mode,g,host,1);const restored=await g.snap();
  const elapsed=restored.age-replay.age;assert(Number.isInteger(elapsed)&&elapsed>=0&&elapsed<=6,'only actual zero-input native ticks may pass during the live mount');for(let n=0;n<elapsed;n++)stepBridge(replay,0);assert.deepEqual(driftVector(restored),driftVector(replay),'all 70 physical fields equal exact saved replay plus observed idle resume ticks');assert.equal(restored.attach,1);assert.equal(restored.markcount,1);
  assert.deepEqual({...await record(),draft:null},save);
  await g.resume();await g.want('phase',1);
 }else if(mode.fullKind==='fold'){
  const before=await g.partial(),partial=await record();assert.equal(before.found,1);assert(before.timer>0);assert.deepEqual({...partial,resume:null},save);assertFoldPartialSave(partial,before);
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch213Full(mode,g,host,1);assertFoldRestored(await g.snapshot(),before,partial);assert.deepEqual({...await record(),resume:null},save);
 }else if(mode.fullKind==='specimen'){
  const before=await g.partial(),partial=await record();assert.deepEqual({...partial,active:null},save);assertSpecimenActiveSave(partial,before);
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('resumable',1);await host.focus();await g.press(16);await g.want('scene','field');await g.want('stage',1);assertSpecimenRestored(await g.snapshot(),before);assert.deepEqual(await record(),partial);
 }
 await proof('actual-full-cabinet-resume');
}
