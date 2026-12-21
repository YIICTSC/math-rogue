import assert from 'node:assert/strict';
import {prismHallDriver,prismHallKeys,prismHallSave} from './prism-imprint-rush-driver.mjs';
import {aviaryDriver,aviaryKeys,aviarySave,aviaryTrial,aviaryRoutes} from './dusk-aviary-rush-driver.mjs';
import {tesseraeDriver,tesseraeKeys,tesseraeSave} from './sunset-tesserae-box-rush-driver.mjs';
import {wireDriver,wireKeys,wireSave} from './livewire-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch93Modes=[
 {id:"yard/pocket-prism-imprint-hall",type:"imprinthall",shell:'.prism-imprint-hall',attr:'data-prism-hall-',control:'data-prism-hall-control',title:'[data-prism-hall-scene="title"]',titleName:"Lasers",author:"OBONO",titleDisplay:"Prism Imprint Hall",selection:'halls',stage:'stage',cut:'cut',keys:prismHallKeys,save:prismHallSave,driver:prismHallDriver,play:(g,i)=>g.route(i),cases:["gap","charge","one-print","wrong-phase","idle","host-clock"]},
 {id:"yard/pocket-dusk-aviary-guide",type:"duskaviary",shell:'.dusk-aviary-guide',attr:'data-aviary-',control:'data-aviary-control',title:'[data-aviary-scene="title"]',titleName:"Lion Tamer",author:"Press Play On Tape (Simon Holmes)",titleDisplay:"Dusk Aviary Guide",selection:'routes',stage:'stage',cut:'cut',keys:aviaryKeys,save:aviarySave,driver:aviaryDriver,play:async(g,i)=>{await g.route(i===8?aviaryTrial:aviaryRoutes[i]);await g.want('phase',1);},cases:["wrong-perch","partial","recall-partial","idle","dry-recall","host-clock"]},
 {id:"lab/pocket-sunset-tesserae-box",type:"tesserae",shell:'.sunset-tesserae-box',attr:'data-sunset-',control:'data-sunset-control',title:'[data-sunset-scene="title"]',titleName:"SameGame",author:"OBONO",titleDisplay:"Sunset Tesserae Box",selection:'levels',stage:'room',cut:'host-cut',keys:tesseraeKeys,save:tesseraeSave,driver:tesseraeDriver,play:(g,i)=>g.solve(i===8?-1:i),cases:["idle","partial","singleton","dead-end","undo","host-clock"]},
 {id:"yard/pocket-livewire-lantern",type:"livewire",shell:'.livewire-lantern',attr:'data-livewire-',control:'data-livewire-control',title:'[data-livewire-scene="title"]',titleName:"Cooties Attack",author:"The Programming Raccoon (graziel666)",titleDisplay:"Livewire Lantern",selection:'routes',stage:'stage',cut:'cut',keys:wireKeys,save:wireSave,driver:wireDriver,play:async(g,i)=>{await g.drive(i);await g.want('phase',1);},cases:["wrong-order","one-lamp","recall","wall-stock","idle","host-clock"]},
];

export function batch93Cases(){
 const negativeViewports=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch93Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...negativeViewports.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}

export async function playBatch93Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='imprinthall')await g.want('x',9);
 else if(mode.type==='duskaviary')await reach(async()=>await g.n('ld')>0,'actual released birds');
 else if(mode.type==='tesserae')await g.want('left',5);
 else if(mode.type==='livewire')await g.want('attempts',3);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const until=async target=>{await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));};
 const beforeEnd=async(target=11_000)=>{
  await until(target);await g.want('phase',0);
  assert.equal((await state()).tag,'play','cabinet remains operable before the authorized Rush cutoff');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'the real canonical clear discovers this archive');
 }else if(mode.type==='imprinthall'){
  if(test==='gap'||test==='charge'){
   await g.route(8,test);await g.want('x',117);await g.want('marks',0);await g.want('charge',test==='gap'?0:3);
   await proof(test==='gap'?'actual-gap-to-exit':'actual-absorbed-but-unprinted');
  }else if(test==='one-print'){
   await g.gate(8,0);await g.gate(8,1,'charge');await g.walk(117);
   await g.want('marks',1);await g.want('phase',0);
  }else if(test==='wrong-phase'){
   await g.wrongFirst(8,3);await g.want('faults',3);await g.want('phase',2);await g.want('marks',0);
  }else if(test==='host-clock'){
   await beforeEnd();await g.want('left',-1);await g.press(32);await g.want('polarity',1);
  }
 }else if(mode.type==='duskaviary'){
  if(test==='wrong-perch'){
   await g.aim(0,2);await g.waitAge(42);await g.press(16);
   assert((await g.n('rejected'))>0);await g.want('cargo',0);
  }else if(test==='partial'){
   await g.fly(aviaryTrial[0],true);assert([1,2].includes(await g.n('cargo')));await proof('one-real-bird-only');
  }else if(test==='recall-partial'){
   await g.aim(1,2);await g.waitAge(62);await g.press(32);await g.want('rd',92);
   await g.waitAge(92);await g.press(16);await g.want('cargo',2);await proof('real-delayed-bird-only');
  }else if(test==='dry-recall'){
   await g.press(32);await g.want('recall',-1);await g.want('ld',42);await g.want('cargo',0);
  }else if(test==='host-clock'){
   await g.aim(1,2);
   for(let i=0;i<3;i++){if(i)await g.want('miss',i);await g.waitAge(62);await g.press(32);await g.want('rd',92);}
   await beforeEnd(11_550);await g.want('miss',2);await g.want('cargo',0);await g.want('recall',1);
  }
 }else if(mode.type==='tesserae'){
  if(test==='partial'){await g.lift(30);await g.want('left',3);await proof('one-of-two-removed');}
  else if(test==='singleton'){await g.aim(32);await g.want('group',1);await g.press(16);await g.want('left',5);await g.want('moves',0);}
  else if(test==='dead-end'){await g.lift(24);await g.lift(30);await g.want('phase',2);await g.want('left',1);await proof('recoverable-dead-end');await g.press(32);await g.want('phase',0);assert((await g.n('left'))>1,'Undo lets a dead-ended board continue without unlocking');}
  else if(test==='undo'){await g.lift(30);await g.want('left',3);await g.press(32);await g.want('left',5);await g.want('moves',0);}
  else if(test==='host-clock'){await beforeEnd(10_800);await g.want('ticks',-1);await g.lift(30);await g.want('left',3);}
 }else if(mode.type==='livewire'){
  if(test==='wrong-order'){await g.wrongOrder();await g.want('progress',0);}
  else if(test==='one-lamp'||test==='recall'){
   await g.drive(8,4);await g.want('progress',1);await proof('first-lamp-only');
   if(test==='recall'){await g.press(32);await g.want('progress',0);}
  }else if(test==='wall-stock'){
   for(const left of [2,1,0]){await g.press(1|16);await g.want('attempts',left);}
   await g.want('phase',2);await g.want('progress',0);
  }else if(test==='host-clock'){
   await beforeEnd(10_750);await g.cell(2,32,true);await g.want('live',1);await g.want('phase',0);
  }
 }else throw Error('unknown natural set '+mode.type);
 if(!wins)assert.equal(await saved(),null,'only the complete genuine route unlocks this cabinet');
 assert.equal(await record(),null,'short does not touch the separate full edition save');
}

export async function assertBatch93Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=await page.evaluate(()=>performance.now())-playAt;
 const nativeLoss=!wins&&(mode.type==='imprinthall'&&test==='wrong-phase'||mode.type==='duskaviary'&&test!=='host-clock'||mode.type==='livewire'&&test==='wall-stock');
 assert.equal(outcome,wins?'clear':nativeLoss?'mistake':'time',mode.type+' '+test+' reports a truthful loss/win');
 await g.want('phase',wins?1:nativeLoss?2:3);
 if(!wins&&!nativeLoss){await g.want(mode.cut,1);assert(dt>=11_500&&dt<=15_000,'only the actual Rush clock can end the still-active trial '+dt);}
 else assert(dt<12_000,'real cabinet events resolve within the allowed host interval '+dt);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}

export async function playBatch93Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),store=await record();assert(score>0);assert.equal(store?.open,2);
 if(mode.type==='livewire')assert(store.records[0]>0);else assert.equal(store.best,score);
 await reach(async()=>(await saved())?.best===score,'actual complete stage sets the archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores focus to this cabinet card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),store);await proof('genuine-stage-two-save');
}
