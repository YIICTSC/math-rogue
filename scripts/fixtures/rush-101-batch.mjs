import assert from 'node:assert/strict';
import {foldAtlasDriver,foldAtlasKeys,foldAtlasSave} from './fold-atlas-rush-driver.mjs';
import {nookDriver,nookKeys,nookSave,nookTrial,nookRooms} from './sunpatch-nook-rush-driver.mjs';
import {trioDriver,trioKeys,trioSave} from './market-trio-conveyor-rush-driver.mjs';
import {warpDriver,warpKeys,warpSave} from './warp-shuttle-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch101Modes=[
 {id:'yard/pocket-fold-atlas-circuit',type:'foldatlas',shell:'.fold-atlas-circuit',attr:'data-fold-',control:'data-fold-control',title:'[data-fold-scene="title"]',titleName:"Shattered Lands",author:"tuxinator2009",titleDisplay:"Fold Atlas Circuit",selection:'halls',stage:'stage',cut:'cut',keys:foldAtlasKeys,save:foldAtlasSave,driver:foldAtlasDriver,play:(g,i)=>g.route(i),cases:["repeat-border","missing-edges","unsigned-loop","chart-only","held-edge","host-clock"]},
 {id:'yard/pocket-sunpatch-nap-nook',type:'sunpatch',shell:'.sunpatch-nap-nook',attr:'data-nook-',control:'data-nook-control',title:'[data-nook-scene="title"]',titleName:"Tower of Pain",author:"Fran J. Alvarez",titleDisplay:"Sunpatch Nap Nook",selection:'routes',stage:'stage',cut:'cut',keys:nookKeys,save:nookSave,driver:nookDriver,play:async(g,i)=>{await g.room(i===8?nookTrial:nookRooms[i]);await g.want('phase',1);},cases:["partial","wrong-station","unheard","native-faults","idle","host-clock"]},
 {id:'lab/pocket-market-trio-conveyor',type:'markettrio',shell:'.market-trio-conveyor',attr:'data-trio-',control:'data-trio-control',title:'[data-trio-scene="title"]',titleName:"Row Farm",author:"Glitsch3n",titleDisplay:"Market Trio Conveyor",selection:'levels',stage:'room',cut:'host-cut',keys:trioKeys,save:trioSave,driver:trioDriver,play:(g)=>g.solve(),cases:["wrong-order","wrong-lane","idle","one-receipt","aligned-then-steer-away","braked-unsorted"]},
 {id:'yard/pocket-warp-shuttle-sprint',type:'warpshuttle',shell:'.warp-shuttle-sprint',attr:'data-warp-',control:'data-warp-control',title:'[data-warp-scene="title"]',titleName:"Phos",author:"DLeinHellios (Dial)",titleDisplay:"Warp Shuttle Sprint",selection:'routes',stage:'stage',cut:'cut',keys:warpKeys,save:warpSave,driver:warpDriver,play:async(g,i)=>{await g.drive(i);await g.want('phase',1);},cases:["first-stitch","no-clamp","wrong-span","native-width","brief-clamp","host-clock"]},
];

export function batch101Cases(){
 const negativeViewports=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch101Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...negativeViewports.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}

export async function playBatch101Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof,hold}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='foldatlas')await g.want('room',0);
 else if(mode.type==='sunpatch'){await g.want('slot',7);await g.want('p1',4);}
 else if(mode.type==='markettrio')await g.want('count',2);
 else if(mode.type==='warpshuttle'){await g.want('x',5);await g.want('stock',2);}
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const until=async target=>{await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));};
 const beforeEnd=async(target=10_800)=>{
  await until(target);await g.want('phase',0);
  assert.equal((await state()).tag,'play','cabinet remains operable before the authorized Rush cutoff');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'the real canonical clear discovers this archive');
 }else if(mode.type==='foldatlas'){
  if(test==='repeat-border'){await g.walk('RL');await g.want('room',0);await g.want('cross',1);await g.want('phase',2);await proof('real-repeated-border');}
  else if(test==='missing-edges'){await g.walk('RA');await g.want('room',1);await g.want('cross',1);await g.want('phase',0);}
  else if(test==='unsigned-loop'){await g.route(8,false);await g.want('used',15);await g.want('room',0);await g.want('phase',0);}
  else if(test==='chart-only'){await g.walk('BRDLUA');await g.want('chart',1);await g.want('room',0);await g.want('cross',0);await proof('chart-preview-cannot-draw-boundaries');}
  else if(test==='held-edge'){await g.held(2,570);await g.want('room',1);await g.want('cross',1);}
  else if(test==='host-clock'){await beforeEnd(10_800);await g.want('left',-1);await g.walk('D');await g.want('room',4);await g.want('cross',1);}
 }else if(mode.type==='sunpatch'){
  if(test==='partial'){await g.room(nookTrial,1);await g.want('cargo',1);}
  else if(test==='wrong-station'){await g.listen(1);await g.station(0);await g.want('bad',1);await g.want('cargo',0);await g.want('attention',2);}
  else if(test==='unheard'){await g.move(nookTrial.stations[1]);await g.press(32);await g.want('ready',0);await g.press(16);await g.want('cargo',0);await g.want('bad',1);}
  else if(test==='native-faults'){
   await g.move(nookTrial.stations[0]);
   for(const faults of [1,2,3]){await g.press(16);await g.want('bad',faults);}
   await g.want('phase',2);await g.want('attention',0);
  }else if(test==='host-clock'){await beforeEnd(11_500);await g.press(32);await g.want('ready',1);await g.want('cargo',0);await g.want('phase',0);}
 }else if(mode.type==='markettrio'){
  await g.want('ticks',-1); // All carts naturally dock before the host expires; a genuine bad dock, not a false timeout.
  if(test==='wrong-order'){await g.arrive({fixOrder:false});await g.want('phase',2);await g.want('sent',0);}
  else if(test==='wrong-lane'){await g.arrive({fixLane:false});await g.want('phase',2);await g.want('sent',0);}
  else if(test==='idle'){await g.want('phase',2);await g.want('sent',0);}
  else if(test==='one-receipt'){await g.arrive();await g.want('sent',1);await proof('first-real-triplet-insufficient');await g.want('index',1);await g.want('phase',2);await g.want('sent',1);}
  else if(test==='aligned-then-steer-away'){
   await g.aim();const wanted=await g.n('goal');await g.want('track',wanted);await g.want('spin',0);assert(await g.n('pos')>0);
   await proof('visible-alignment-alone-does-not-qualify');await g.press(wanted===0?8:4);assert.notEqual(await g.n('track'),wanted);
   await g.launchDock();await g.want('phase',2);await g.want('sent',0);
  }else if(test==='braked-unsorted'){
   const pos=await g.n('pos');await g.press(32);await g.want('brake',1);assert(await g.n('pos')>pos);
   await g.launchDock();await g.want('phase',2);await g.want('sent',0);
  }
 }else if(mode.type==='warpshuttle'){
  if(test==='first-stitch'){await g.stitch(8,0);await g.want('progress',1);await g.want('rate',80);}
  else if(test==='no-clamp'){await g.align(3,2);await g.want('stable',1);await g.want('progress',0);}
  else if(test==='wrong-span'){await g.align(4,3);await g.want('stable',0);await g.frame(67);await g.held(16,680);await g.want('stock',1);await g.want('progress',0);}
  else if(test==='native-width'){await g.wrongWidth(8,0);await g.wrongWidth(8,0);await g.want('stock',0);await g.want('phase',2);}
  else if(test==='brief-clamp'){await g.align(3,2);await g.frame(67);await g.held(16,100);await g.want('stock',2);await g.want('progress',0);}
  else if(test==='host-clock'){await beforeEnd(10_900);await g.press(1);await g.want('x',4);await g.want('phase',0);}
 }else throw Error('unknown natural set '+mode.type);
 if(!wins)assert.equal(await saved(),null,'only the complete genuine route unlocks this cabinet');
 assert.equal(await record(),null,'short does not touch the separate full edition save');
}

export async function assertBatch101Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=await page.evaluate(()=>performance.now())-playAt;
 const nativeLoss=!wins&&(mode.type==='foldatlas'&&test==='repeat-border'||mode.type==='sunpatch'&&test==='native-faults'||mode.type==='markettrio'||mode.type==='warpshuttle'&&test==='native-width');
 assert.equal(outcome,wins?'clear':nativeLoss?'mistake':'time',mode.type+' '+test+' reports a truthful loss/win');
 await g.want('phase',wins?1:nativeLoss?2:3);
 if(!wins&&!nativeLoss){await g.want(mode.cut,1);assert(dt>=11_500&&dt<=15_000,'only the actual Rush clock can end the still-active trial '+dt);}
 else assert(dt<12_000,'real cabinet events resolve within the allowed host interval '+dt);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}

export async function playBatch101Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),store=await record();assert(score>0);assert.equal(store?.open,2);
 if(mode.type==='warpshuttle')assert(store.records[0]>0);else assert.equal(store.best,score);
 await reach(async()=>(await saved())?.best===score,'actual complete stage sets the archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores focus to this cabinet card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),store);await proof('genuine-stage-two-save');
}
