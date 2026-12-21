import assert from 'node:assert/strict';
import {ridgeRopeDriver,ridgeRopeKeys,ridgeRopeSave,ridgeRopeRoutes} from './ridge-rope-rush-driver.mjs';
import {bowlDriver,bowlKeys,bowlSave,bowlTrial,bowlCourses} from './arcane-bowl-rush-driver.mjs';
import {liftDriver,liftKeys,liftSave} from './arrow-lift-courier-rush-driver.mjs';
import {coilDriver,coilKeys,coilSave} from './polaris-coil-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch109Modes=[
 {id:'yard/pocket-ridge-rope-partners',type:'ridgerope',shell:'.ridge-rope-partners',attr:'data-rope-',control:'data-rope-control',title:'[data-rope-scene="title"]',titleName:"Hello Commander",author:"Felipe Manga",titleDisplay:"Ridge Rope Partners",selection:'halls',stage:'stage',cut:'cut',keys:ridgeRopeKeys,save:ridgeRopeSave,driver:ridgeRopeDriver,play:async(g,i)=>{if(i===8){await g.blockedOnlyByRope();await g.recoverTether();}else await g.route(i);},cases:["taut-only","preview-only","one-lookout","exhausted","occupied","host-clock"]},
 {id:'gym/pocket-arcane-panel-bowl',type:'arcanebowl',shell:'.arcane-panel-bowl',attr:'data-bowl-',control:'data-bowl-control',title:'[data-bowl-scene="title"]',titleName:"Puck the Duck",author:"Jay Chugstein",titleDisplay:"Arcane Panel Bowl",selection:'routes',stage:'stage',cut:'cut',keys:bowlKeys,save:bowlSave,driver:bowlDriver,play:async(g,i)=>{if(i===8)await g.proveGate();else await g.stage(bowlCourses[i]);await g.want('phase',1);},cases:["one-panel","solid-front","same-ring-retry","five-real-misses","idle","host-clock"]},
 {id:'lab/pocket-arrow-lift-courier',type:'arrowlift',shell:'.arrow-lift-courier',attr:'data-lift-',control:'data-lift-control',title:'[data-lift-scene="title"]',titleName:"Puzzle Banana",author:"Mr.Blinky",titleDisplay:"Arrow Lift Courier",selection:'levels',stage:'room',cut:'host-cut',keys:liftKeys,save:liftSave,driver:liftDriver,play:(g,i)=>g.solve(i===8?-1:i),cases:["ashore","walk-into-water","one-real-ride","cannot-ram-dock","survey-reset","host-clock"]},
 {id:'yard/pocket-polaris-coil-ferry',type:'polariscoil',shell:'.polaris-coil-ferry',attr:'data-coil-',control:'data-coil-control',title:'[data-coil-scene="title"]',titleName:"Particles' Segregation",author:"MariEss",titleDisplay:"Polaris Coil Ferry",selection:'routes',stage:'stage',cut:'cut',keys:coilKeys,save:coilSave,driver:coilDriver,play:(g,i)=>g.drive(i),cases:["partial","too-brief","one-physical-dock","two-wrong-polarities","idle","host-clock"]},
];

export function batch109Cases(){
 const negativeViewports=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch109Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...negativeViewports.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}

export async function playBatch109Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof,hold}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='ridgerope'){await g.want('p0',6);await g.want('p1',12);}
 else if(mode.type==='arcanebowl'){await g.want('size',6);await g.want('lane',1);}
 else if(mode.type==='arrowlift')await g.want('pos',27);
 else if(mode.type==='polariscoil')await g.want('progress',0);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const until=async target=>{await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));};
 const beforeEnd=async(target=10_800)=>{
  await until(target);await g.want('phase',0);
  assert.equal((await state()).tag,'play','physical cabinet remains operable before the authorized host cutoff');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'a genuine complete route discovered the arcade full game');
 }else if(mode.type==='ridgerope'){
  if(test==='taut-only'){await g.blockedOnlyByRope();await proof('budget-affordable-but-rope-taut');}
  else if(test==='preview-only'){await g.held(2,530);await g.want('preview',7);await g.want('fuel0',6);await g.want('steps',0);}
  else if(test==='one-lookout'){await g.walk(ridgeRopeRoutes[8].plan.slice(0,-2));await g.want('p0',9);await g.want('p1',14);await g.want('phase',0);}
  else if(test==='exhausted'){await g.walk([2,16,1,16,2,16,1,16]);await g.want('fuel0',0);await g.want('phase',2);}
  else if(test==='occupied'){await g.press(8);await g.want('reason',1);await g.press(16);await g.want('event',3);await g.want('steps',0);}
  else if(test==='host-clock'){await beforeEnd(10_900);await g.want('left',-1);await g.step(2);await g.want('p0',7);await g.want('p1',12);}
 }else if(mode.type==='arcanebowl'){
  if(test==='one-panel'){await g.stage(bowlTrial,1);await g.want('cargo',1);}
  else if(test==='solid-front'){await g.foul(1,1,1);await g.want('cargo',0);await g.want('flat',0);await proof('physical-front-panel-blocks-rear');}
  else if(test==='same-ring-retry'){await g.stage(bowlTrial,1);await g.aim(1,1,0);await g.fire();await g.want('cargo',1);}
  else if(test==='five-real-misses'){
   await g.aim(0,0,0);for(let i=1;i<=5;i++){assert.equal(await g.fire(),1);await g.want('fault',i);}await g.want('phase',2);await g.want('shots',0);
  }else if(test==='host-clock'){await beforeEnd(10_640);await g.aim(0,0,0);assert.equal(await g.fire(),1);await g.want('fault',1);await g.want('phase',0);}
 }else if(mode.type==='arrowlift'){
  await g.want('ticks',-1);
  if(test==='ashore'){await g.press(32);await g.want('rides',0);await g.want('pos',27);}
  else if(test==='walk-into-water'){await g.press(2);await g.want('pos',28);await g.want('rider',0);await g.press(2);await g.want('pos',28);await g.want('rides',0);}
  else if(test==='one-real-ride'){await g.press(2);await g.press(32);await g.want('rides',1);await g.want('mask',1);await g.want('pos',29);}
  else if(test==='cannot-ram-dock'){await g.press(2);await g.press(32);await g.press(32);await g.press(32);await g.want('rides',2);await g.want('pos',30);await g.press(2);await g.want('parcel',1);await g.want('mask',1);await g.want('ready',0);}
  else if(test==='survey-reset'){await g.press(2);await g.press(32);await g.want('rides',1);await g.press(16);await g.want('survey',1);await g.press(32);await g.want('pos',27);await g.want('rides',0);await g.want('ticks',-1);}
  else if(test==='host-clock'){await beforeEnd(10_850);await g.press(2);await g.press(32);await g.want('rides',1);await g.want('phase',0);}
 }else if(mode.type==='polariscoil'){
  if(test==='partial'){await g.drivePair(8,0);await g.want('progress',1);}
  else if(test==='too-brief'){await g.held(16,95);await g.want('progress',0);}
  else if(test==='one-physical-dock'){await g.singleDock();await g.want('last',1);await g.want('stock',1);await g.want('phase',0);await proof('only-one-physical-pole-docked');}
  else if(test==='two-wrong-polarities'){await g.wrongPolarity(8,0);await g.wrongPolarity(8,0);await g.want('phase',2);await g.want('stock',0);}
  else if(test==='host-clock'){await beforeEnd(10_850);const x=await g.n('x');await g.held(1,190);assert(await g.n('x')<x);await g.want('phase',0);}
 }else throw Error('unknown natural game '+mode.type);
 if(!wins)assert.equal(await saved(),null,'only true completion discovers this cabinet');
 assert.equal(await record(),null,'short does not touch the separate full save');
}

export async function assertBatch109Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=await page.evaluate(()=>performance.now())-playAt;
 const nativeLoss=!wins&&(mode.type==='ridgerope'&&test==='exhausted'||mode.type==='arcanebowl'&&test==='five-real-misses'||mode.type==='polariscoil'&&test==='two-wrong-polarities');
 assert.equal(outcome,wins?'clear':nativeLoss?'mistake':'time',mode.type+' '+test+' reports a truthful loss/win');
 await g.want('phase',wins?1:nativeLoss?2:3);
 if(!wins&&!nativeLoss){await g.want(mode.cut,1);assert(dt>=11_500&&dt<=15_000,'only the actual Rush clock can end the still-active trial '+dt);}
 else assert(dt<12_000,'real cabinet events resolve within the allowed host interval '+dt);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}

export async function playBatch109Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),store=await record();assert(score>0);assert.equal(store?.open,2);
 if(mode.type==='polariscoil')assert(store.records[0]>0);else assert.equal(store.best,score);
 await reach(async()=>(await saved())?.best===score,'actual complete stage sets the archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores focus to this cabinet card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),store);await proof('genuine-stage-two-save');
}
