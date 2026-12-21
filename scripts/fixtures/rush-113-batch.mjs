import assert from 'node:assert/strict';
import {moonshadeDriver,moonshadeKeys,moonshadeSave} from './moonshade-clearance-rush-driver.mjs';
import {liftDriver,liftKeys,liftSave,liftTrial,liftRooms} from './starhouse-lift-rush-driver.mjs';
import {glazeDriver,glazeKeys,glazeSave} from './glaze-stamp-guild-rush-driver.mjs';
import {echoDriver,echoKeys,echoSave} from './echo-dial-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch113Modes=[
 {"id":"yard/pocket-moonshade-clearance-hall","type":"moonshade","shell":".moonshade-clearance-hall","attr":"data-hall-","control":"data-hall-control","title":"[data-hall-scene=\"title\"]","titleName":"Castle Boy","author":"ZappedCow & Increment","titleDisplay":"Moonshade Clearance Hall","selection":"halls","stage":"stage","cut":"cut","notice":false,"cases":["upright-obstruction","stand-inside","return-through-entry","crouched-stamp","one-real-seal","host-clock"],keys:moonshadeKeys,save:moonshadeSave,driver:moonshadeDriver,play:async(g,i)=>{if(i===8){await g.standBlocked();await g.afterDenied();}else await g.route(i);}},
 {"id":"yard/pocket-starhouse-lift-keeper","type":"starlift","shell":".starhouse-lift-keeper","attr":"data-lift-","control":"data-lift-control","title":"[data-lift-scene=\"title\"]","titleName":"Beam ’Em Up","author":"Ben Combee","titleDisplay":"Starhouse Lift Keeper","selection":"routes","stage":"stage","cut":"cut","notice":true,"cases":["one-cradle","only-lateral","release-falls","lower-safe-only","three-collisions","host-clock"],keys:liftKeys,save:liftSave,driver:liftDriver,play:async(g,i)=>{await g.stage(i===8?liftTrial:liftRooms[i]);await g.want('phase',1);}},
 {"id":"lab/pocket-glaze-stamp-guild","type":"glazeguild","shell":".glaze-stamp-guild","attr":"data-glaze-","control":"data-glaze-control","title":"[data-glaze-scene=\"title\"]","titleName":"BEGEMMED","author":"TEAM a.r.g. / JO3RI","titleDisplay":"Glaze Stamp Guild","selection":"levels","stage":"room","cut":"host-cut","notice":false,"cases":["preview-only","select-cancel","wrong-axis-real-run","one-real-stamp","fired-stamp-locked","host-clock"],keys:glazeKeys,save:glazeSave,driver:glazeDriver,play:(g,i)=>g.solve(i===8?-1:i)},
 {"id":"yard/pocket-echo-dial-receiver","type":"echodial","shell":".echo-dial-receiver","attr":"data-echo-","control":"data-echo-control","title":"[data-echo-scene=\"title\"]","titleName":"TeenyTank","author":"Jez Swanson","titleDisplay":"Echo Dial Receiver","selection":"routes","stage":"stage","cut":"cut","notice":false,"cases":["idle","tuned-no-receive","brief-hold","real-partial","frequency-only-twice","host-clock"],keys:echoKeys,save:echoSave,driver:echoDriver,play:(g,i)=>g.drive(i)},
];
export function batch113Cases(){
 const viewport=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch113Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...viewport.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}
const pressAll=async(g,masks)=>{for(const k of masks)await g.press(k);};
export async function playBatch113Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='moonshade')await g.want('pos',10);
 else if(mode.type==='starlift'){await g.want('count',2);await g.want('head',30);await g.want('y',55);}
 else if(mode.type==='glazeguild'){await g.want('stamps',0);await g.want('ticks',-1);}
 else if(mode.type==='echodial'){await g.want('progress',0);await g.want('stock',2);}
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const beforeEnd=async target=>{
  await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));await g.want('phase',0);
  assert.equal((await state()).tag,'play','physical cabinet remains active before the real host cutoff');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'genuine short completion unlocks the archive');
 }else if(mode.type==='moonshade'){
  if(test==='upright-obstruction'){await g.press(2);await g.want('event',5);await g.want('blocked',1);await g.want('pos',10);await g.want('steps',0);}
  else if(test==='stand-inside'){await g.standBlocked();await proof('real-roof-forbids-standing');}
  else if(test==='return-through-entry'){await g.play([32,2,1,32]);await g.want('steps',2);await g.want('passes',0);await g.want('low',0);}
  else if(test==='crouched-stamp'){await g.play([32,2,2,2,16]);await g.want('passes',1);await g.want('wrong',1);await g.want('marks',0);}
  else if(test==='one-real-seal'){await g.play([32,2,2,2,32,16]);await g.want('marks',1);await g.want('passes',1);await g.want('phase',0);}
  else if(test==='host-clock'){await beforeEnd(10_850);await g.want('left',-1);await g.press(32);await g.held(2,480);await g.want('pos',13);await g.want('passes',1);await g.want('marks',0);}
 }else if(mode.type==='starlift'){
  if(test==='one-cradle'){await g.stage(liftTrial,1);await g.want('cargo',1);await g.want('phase',0);}
  else if(test==='only-lateral'){await g.slide(42);await g.want('x',42);await g.want('y',55);await g.want('cargo',0);}
  else if(test==='release-falls'){await g.raiseTo(49);await advance(180);assert(await g.n('y')>49);assert(await g.n('drop')>0);await g.want('cargo',0);}
  else if(test==='lower-safe-only'){await g.raiseTo(37);await g.damage();await g.want('safe',1);await g.want('bad',1);await g.want('cargo',0);}
  else if(test==='three-collisions'){await g.slide(42);for(let i=1;i<=3;i++){await g.damage();await g.want('bad',i);if(i<3)await g.waitRecovery();}await g.want('phase',2);}
  else if(test==='host-clock'){await beforeEnd(10_870);await g.raiseTo(49);await g.want('cargo',0);await g.want('phase',0);}
 }else if(mode.type==='glazeguild'){
  if(test==='preview-only'){await g.press(16);await g.want('guide',1);await g.want('stamps',0);}
  else if(test==='select-cancel'){const budget=await g.n('moves'),board=await g.read('board');assert(budget>0);await g.press(32);await g.want('armed',1);await g.press(32);await g.want('armed',0);await g.want('moves',budget);await g.want('stamps',0);assert.equal(await g.read('board'),board);}
  else if(test==='wrong-axis-real-run'){await pressAll(g,[1,8,32,8]);await g.want('glints',1);await g.want('stamps',0);await g.want('moves',2);const b=await g.read('board');assert(b&&b[2]===b[7]&&b[7]===b[12]&&b[6]===b[7]&&b[7]!==b[8]);await proof('real-three-wrong-axis');}
  else if(test==='one-real-stamp'){await pressAll(g,[32,4]);await g.want('stamps',1);await g.want('locks',448);await g.want('phase',0);}
  else if(test==='fired-stamp-locked'){await pressAll(g,[32,4]);await g.want('stamps',1);const fixed=await g.read('board'),budget=await g.n('moves');await pressAll(g,[1,8,32,4]);await g.want('stamps',1);await g.want('moves',budget);await g.want('event',6);assert.equal(await g.read('board'),fixed);}
  else if(test==='host-clock'){await beforeEnd(10_870);await g.want('ticks',-1);await pressAll(g,[32,4]);await g.want('stamps',1);await g.want('phase',0);}
 }else if(mode.type==='echodial'){
  if(test==='tuned-no-receive'){await g.prepare(8,0);await g.want('coherent',1);await g.want('progress',0);}
  else if(test==='brief-hold'){await g.prepare(8,0);await g.held(32,105);await g.want('progress',0);await g.want('stock',2);}
  else if(test==='real-partial'){await g.capture(8,0);await g.want('progress',1);await g.want('phase',0);}
  else if(test==='frequency-only-twice'){await g.freqOnly(8,0);await g.freqOnly(8,0);await g.want('stock',0);await g.want('phase',2);}
  else if(test==='host-clock'){await beforeEnd(10_900);const f=await g.n('freq');await g.press(2);assert.notEqual(await g.n('freq'),f);await g.want('phase',0);}
 }else throw Error('unregistered natural title '+mode.type);
 if(!wins)assert.equal(await saved(),null,'no false unlock');assert.equal(await record(),null,'short never writes full save');
}
export async function assertBatch113Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const result=await verdict.getAttribute('data-outcome'),ms=await page.evaluate(()=>performance.now())-playAt;
 const died=!wins&&(mode.type==='starlift'&&test==='three-collisions'||mode.type==='echodial'&&test==='frequency-only-twice');
 assert.equal(result,wins?'clear':died?'mistake':'time',mode.type+' '+test);
 await g.want('phase',wins?1:died?2:3);
 if(!wins&&!died){await g.want(mode.cut,1);assert(ms>=11_500&&ms<=15_000,'actual external deadline '+ms);}
 else assert(ms<12_000,'genuine completion/native loss before deadline '+ms);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}
export async function playBatch113Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt',...(mode.notice?['NOTICE.txt']:[])])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),store=await record();assert(score>0);assert.equal(store?.open,2);
 if(mode.type==='echodial')assert(store.records[0]>0);else assert.equal(store.best,score);
 await reach(async()=>(await saved())?.best===score,'actual stage updates the archive only on completion');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores original card focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),store);await proof('genuine-stage-two-save');
}
