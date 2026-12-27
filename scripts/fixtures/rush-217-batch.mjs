import assert from 'node:assert/strict';
import {courtMode,assertCourtFullSave,assertCourtActive} from './rush-217-court-adapter.mjs';
import {fallingTwinMode,assertTwinFullSave} from './rush-217-twin-adapter.mjs';
import {notchMode,assertNotchFullSave} from './rush-217-notch-adapter.mjs';
import {hiddenShapeMode,assertShapeFullSave,assertShapeActiveSave,assertShapeRestored} from './rush-217-shape-adapter.mjs';
import {CourtReference} from './marker-court-reference.mjs';
import {beginTwin,stepTwin,vector} from './falling-twin-reference.mjs';
import {restoreNotch,oracleNotch} from './linked-notch-record-race-driver.mjs';
export const batch217NaturalSeeds=Object.freeze({"lab/pocket-falling-twin-cluster-lab":{"0":543654,"1":20999,"2":32456,"3":162913,"4":358634,"5":943587,"6":312756,"7":189829},"lab/pocket-linked-notch-record-race":{"0":1429030,"1":47607,"2":881920,"3":233297,"4":734858,"5":130203,"6":210012,"7":60461},"lab/pocket-hidden-shape-match":{"0":1051878,"1":109863,"2":479656,"3":108945,"4":560250,"5":40499,"6":67516,"7":743901}});
// Unique permutation of all eight real variants; overflow needs6; rival terminal fast4 and host no-terminal slow6/3.
export const batch217Modes=[courtMode,{...fallingTwinMode,caseVariants:[0,1,2,6,4,5,3,7],jikkuriFail:'finite'},{...notchMode,caseVariants:[0,1,2,7,4,5,6,3],jikkuriFail:'budget'},hiddenShapeMode];
export function batch217Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch217Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never modifies full cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual participation discovers cabinet only');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null,'idle, no-buzz or unrelated input never discovers');
};
export async function playBatch217Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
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
export async function assertBatch217Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 try{
  const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
  assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
  await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
  if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' real host deadline '+dt);
  else assert(dt<mode.shortMs,mode.id+' actual native verdict before ordinary deadline '+dt);
  if(!wins)await noScore(record,saved,mode,reach,mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
 }finally{if(g.releaseInspection)await g.releaseInspection();}
}
export async function enterBatch217Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 if(mode.fullKind==='hiddenshape'&&Number(await g.n('resumable'))===1){await g.press(16);await g.want('scene','field');await g.want('stage',index);return;}
 await g.press(16);await g.want('scene','levels');
 const field=mode.fullKind==='fallingtwin'?'selected':'stage';
 for(let i=0;i<8&&await g.n(field)!==index;i++)await g.press(await g.n(field)>index?1:2);await g.want(field,index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
const compareCourt=(a,b)=>assert.deepEqual(Object.values(a),b.fields());
export async function playBatch217Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch217Full(mode,g,host,0);const win=await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save.open,2);assert.equal(save.best,pts);
 if(mode.fullKind==='markercourt')assertCourtFullSave(save,pts,await g.probe());
 if(mode.fullKind==='fallingtwin')assertTwinFullSave(save,pts,await g.n('bestchain'));
 if(mode.fullKind==='notch')assertNotchFullSave(save,await g.snapshot());
 if(mode.fullKind==='hiddenshape')assertShapeFullSave(save,await g.snapshot());
 await reach(async()=>(await saved())?.best===pts,'true completed course updates the exact library record');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'actual Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch217Full(mode,g,host,1);
 if(mode.fullKind==='markercourt'){
  assert.deepEqual(await record(),save);
  const before=await g.partial(1),partial=await record();assert.equal(before.pending,1);assert.equal(before.selected,-1);assert.deepEqual({...partial,active:null},save);assertCourtActive(partial.active,before);
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch217Full(mode,g,host,1);
  const after=await g.probe(),r=new CourtReference(1,false,!!after.untimed);for(const n of partial.active.moves)assert.equal(r.click(n),1);assert.equal(r.restoreAge(partial.active.age),1);const elapsed=after.age-r.age;assert(elapsed>=0&&elapsed<=8,'only inert native remount frames');for(let i=0;i<elapsed;i++)r.tick(0,0);compareCourt(after,r);assert.equal(after.pending,1);assert.equal(after.selected,-1);g.restoreOracle(partial.active,!!after.untimed);
  await g.resume(1);await g.want('phase',1);
 }else if(mode.fullKind==='fallingtwin'){
  assert.deepEqual({...await record(),draft:null},save);const before=await g.airDraft();assert.equal(before.mode,1);assert.equal(before.pairlive,1);
  await act(back);await card.waitFor();const partial=await record();assert.deepEqual({...partial,draft:null},save);assert.equal(partial.draft.stage,1);
  assert.equal(before.variant,1,'full course one uses its own fixed variant');const r=beginTwin(0,1,1);for(const [mask,count] of partial.draft.commands)for(let i=0;i<count;i++)stepTwin(r,mask);const savedDelta=r.age-before.age;assert(savedDelta>=0&&savedDelta<12);
  const expected={...before};for(let i=0;i<savedDelta;i++)stepTwin(expected,0);assert.deepEqual(vector(r),vector(expected));
  await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch217Full(mode,g,host,1);
  const after=await g.snap(),elapsed=after.age-r.age;assert(elapsed>=0&&elapsed<12);for(let i=0;i<elapsed;i++)stepTwin(r,0);assert.deepEqual(vector(after),vector(r),'exact moving twin and board recovered after observed zero-input ticks');
  await g.resumeAir();await g.want('phase',1);
 }else if(mode.fullKind==='notch'){
  assert.deepEqual({...await record(),resume:null},save);const before=await g.partial();assert(before.cpuactions>0);
  await act(back);await card.waitFor();const partial=await record();assert.deepEqual({...partial,resume:null},save);assert.equal(partial.resume.stage,1);
  const r=restoreNotch(1,partial.resume.history);assert(r);const savedDelta=r.ticks-before.ticks;assert(savedDelta>=0&&savedDelta<=6);let expected=before;for(let i=0;i<savedDelta;i++)expected=oracleNotch(expected,0);assert.deepEqual(r,expected,'actual saved room, hand, queue and independent rival');
  await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await enterBatch217Full(mode,g,host,1);
  const after=await g.snapshot(),elapsed=after.ticks-r.ticks;assert(elapsed>=0&&elapsed<=6);let restored=r;for(let i=0;i<elapsed;i++)restored=oracleNotch(restored,0);assert.deepEqual(after,restored);
  await g.win(1);await g.want('phase',1);
 }else if(mode.fullKind==='hiddenshape'){
  assert.deepEqual({...await record(),active:null},save);const before=await g.partial(),partial=await record();assert.deepEqual({...partial,active:null},save);assertShapeActiveSave(partial,before);
  await act(back);await card.waitFor();await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('resumable',1);await enterBatch217Full(mode,g,host,1);
  assertShapeRestored(await g.snapshot(),before);assert.deepEqual(await record(),partial);
  await g.win(1);await g.want('phase',1);
 }
 const endSave=await record();assert.equal(endSave.open,3);assert.ok(endSave.best>=save.best);await proof('actual-full-cabinet-resume');
}
