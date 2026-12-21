import assert from 'node:assert/strict';
import {ebbtideDriver,ebbtideKeys,ebbtideSave} from './ebbtide-rush-driver.mjs';
import {footworkDriver,footworkKeys,footworkSave,footworkTrial,footworkCourts} from './split-footwork-rush-driver.mjs';
import {postcardDriver,postcardKeys,postcardSave} from './automaton-postcard-slide-rush-driver.mjs';
import {mistDriver,mistKeys,mistSave} from './mist-canopy-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch97Modes=[
 {id:'yard/pocket-ebbtide-lock-survey',type:'ebbtide',shell:'.ebbtide-lock-survey',attr:'data-ebbtide-',control:'data-ebbtide-control',title:'[data-ebbtide-scene="title"]',titleName:"Dark & Under",author:"Garage Collective",titleDisplay:"Ebbtide Lock Survey",selection:'halls',stage:'stage',cut:'cut',keys:ebbtideKeys,save:ebbtideSave,driver:ebbtideDriver,play:(g,i)=>g.route(i),cases:["bare","retreat","partial","chart","idle","host-clock"]},
 {id:'gym/pocket-split-footwork',type:'footwork',shell:'.split-footwork',attr:'data-footwork-',control:'data-footwork-control',title:'[data-footwork-scene="title"]',titleName:"AthleticBoy",author:"Frank van de Ven",titleDisplay:"After-School Split Footwork",selection:'routes',stage:'stage',cut:'cut',keys:footworkKeys,save:footworkSave,driver:footworkDriver,play:async(g,i)=>{await g.court(i===8?footworkTrial:footworkCourts[i]);await g.want('phase',1);},cases:["partial","wrong-lane","held-edge","native-reserve","idle","host-clock"]},
 {id:'lab/pocket-automaton-postcard-slide',type:'postcard',shell:'.automaton-postcard-slide',attr:'data-postcard-',control:'data-postcard-control',title:'[data-postcard-scene="title"]',titleName:"Slide-XL",author:"Frank van de Ven",titleDisplay:"Automaton Postcard Slide",selection:'levels',stage:'room',cut:'host-cut',keys:postcardKeys,save:postcardSave,driver:postcardDriver,play:(g,i)=>g.solve(i===8?-1:i),cases:["idle","partial","wrong-edge","preview","undo","host-clock"]},
 {id:'yard/pocket-mist-canopy-lab',type:'mistcanopy',shell:'.mist-canopy-lab',attr:'data-mist-',control:'data-mist-control',title:'[data-mist-scene="title"]',titleName:"To",author:"waday",titleDisplay:"Mist Canopy Lab",selection:'routes',stage:'stage',cut:'cut',keys:mistKeys,save:mistSave,driver:mistDriver,play:async(g,i)=>{await g.drive(i);await g.want('phase',1);},cases:["covered-scan","partial","held-waste","scan-no-guard","idle","host-clock"]},
];

export function batch97Cases(){
 const negativeViewports=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch97Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...negativeViewports.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}

export async function playBatch97Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof,hold}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='ebbtide')await g.want('pos',23);
 else if(mode.type==='footwork')await g.want('phase',0);
 else if(mode.type==='postcard')await g.want('blank',4);
 else if(mode.type==='mistcanopy')await g.want('phase',0);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const until=async target=>{await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));};
 const beforeEnd=async(target=10_800)=>{
  await until(target);await g.want('phase',0);
  assert.equal((await state()).tag,'play','cabinet remains operable before the authorized Rush cutoff');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'the real canonical clear discovers this archive');
 }else if(mode.type==='ebbtide'){
  if(test==='bare'){
   await g.route(8,'bare');await g.want('pos',31);await g.want('closed',1);await g.want('marks',0);
   await proof('actual-exit-rejects-unrecorded-readings');
  }else if(test==='retreat'){
   await g.closed();await g.want('marks',0);await g.want('phase',0);await proof('leave-closes-gate-then-backtracking-refused');
  }else if(test==='partial'){
   await g.walk('RUA');await g.want('marks',1);await g.want('closed',0);
  }else if(test==='chart'){
   await g.walk('RUABRRRA');await g.want('pos',13);await g.want('chart',1);await g.want('marks',1);await g.want('closed',0);
   await proof('viewing-chart-does-not-move-or-record');
  }else if(test==='host-clock'){
   await beforeEnd();await g.want('left',-1);await g.walk('RUA');await g.want('marks',1);
  }
 }else if(mode.type==='footwork'){
  if(test==='partial'){await g.court(footworkTrial,1);await proof('one-real-footwork-stamp');}
  else if(test==='wrong-lane'){await g.land(footworkTrial[0],{wrongLane:true});await g.want('bad',1);await g.want('cargo',0);}
  else if(test==='held-edge'){const release=await hold(16);try{await advance(520);}finally{await release();}await g.want('x',11);await g.want('steps',1);await g.want('last',0);await g.want('cargo',0);}
  else if(test==='native-reserve'){await g.press(16);await g.want('cool',0);await g.press(16);await g.want('cool',0);await g.press(48);await g.want('phase',2);}
  else if(test==='host-clock'){await beforeEnd(11_500);await g.want('cargo',0);}
 }else if(mode.type==='postcard'){
  if(test==='partial'){await g.press(8);await g.want('blank',7);await g.want('moves',1);}
  else if(test==='wrong-edge'){await g.press(4);await g.want('blank',1);await g.press(4);await g.want('blank',1);await g.want('moves',1);}
  else if(test==='preview'){await g.press(32);await g.want('preview',1);await g.press(8);await g.press(2);await g.want('blank',4);await g.want('moves',0);}
  else if(test==='undo'){await g.press(8);await g.want('moves',1);await g.press(16);await g.want('blank',4);await g.want('moves',0);}
  else if(test==='host-clock'){await beforeEnd(10_900);await g.want('ticks',-1);await g.press(8);await g.want('blank',7);await g.want('moves',1);}
 }else if(mode.type==='mistcanopy'){
  if(test==='covered-scan'){await g.scan(8,0,true);await g.want('marks',0);await g.want('progress',0);await g.want('slot',0);assert(await g.n('charge')<52);await proof('covered-scan-cannot-supply-exposed-reading');}
  else if(test==='partial'){await g.scan(8,0);await g.want('marks',1);await g.want('progress',1);await g.want('guard',0);await proof('real-first-scan-only');}
  else if(test==='held-waste'){await g.held(32,5500);await g.want('stock',1);await g.want('guard',0);await g.want('marks',0);assert(await g.n('charge')<=1);await g.want('phase',0);await proof('holding-cover-spends-supply');}
  else if(test==='scan-no-guard'){await g.scan(8,0);await g.scan(8,1);await g.want('marks',3);await g.want('progress',2);await g.want('guard',0);await g.want('stock',1);await g.want('phase',0);}
  else if(test==='host-clock'){await beforeEnd(10_760);await g.press(2);await g.want('slot',2);await g.want('phase',0);}
 }else throw Error('unknown natural set '+mode.type);
 if(!wins)assert.equal(await saved(),null,'only the complete genuine route unlocks this cabinet');
 assert.equal(await record(),null,'short does not touch the separate full edition save');
}

export async function assertBatch97Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=await page.evaluate(()=>performance.now())-playAt;
 const nativeLoss=!wins&&(mode.type==='ebbtide'&&test==='bare'||mode.type==='footwork'&&test==='native-reserve');
 assert.equal(outcome,wins?'clear':nativeLoss?'mistake':'time',mode.type+' '+test+' reports a truthful loss/win');
 await g.want('phase',wins?1:nativeLoss?2:3);
 if(!wins&&!nativeLoss){await g.want(mode.cut,1);assert(dt>=11_500&&dt<=15_000,'only the actual Rush clock can end the still-active trial '+dt);}
 else assert(dt<12_000,'real cabinet events resolve within the allowed host interval '+dt);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}

export async function playBatch97Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt',...(mode.type==='mistcanopy'?['NOTICE.txt']:[])])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),store=await record();assert(score>0);assert.equal(store?.open,2);
 if(mode.type==='mistcanopy')assert(store.records[0]>0);else assert.equal(store.best,score);
 await reach(async()=>(await saved())?.best===score,'actual complete stage sets the archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores focus to this cabinet card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),store);await proof('genuine-stage-two-save');
}
