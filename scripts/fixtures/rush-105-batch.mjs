import assert from 'node:assert/strict';
import {mosslightDriver,mosslightKeys,mosslightSave} from './mosslight-rush-driver.mjs';
import {guideDriver,guideKeys,guideSave,guideTrial,guideCourses} from './sunbeam-guide-rush-driver.mjs';
import {trailDriver,trailKeys,trailSave} from './kana-trail-tickets-rush-driver.mjs';
import {Trail} from './kana-trail-tickets.mjs';
import {photoDriver,photoKeys,photoSave} from './windowlight-photo-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch105Modes=[
 {id:'yard/pocket-mosslight-breath-survey',type:'mosslight',shell:'.mosslight-breath-survey',attr:'data-moss-',control:'data-moss-control',title:'[data-moss-scene="title"]',titleName:"Glove",author:"fuopy",titleDisplay:"Mosslight Breath Survey",selection:'halls',stage:'stage',cut:'cut',keys:mosslightKeys,save:mosslightSave,driver:mosslightDriver,play:(g,i)=>g.route(i),cases:["dry-depletion","charge-alone","unsigned-exit","one-reading","premature-exit","host-clock"]},
 {id:'yard/pocket-sunbeam-crossing-guide',type:'sunbeamguide',shell:'.sunbeam-crossing-guide',attr:'data-guide-',control:'data-guide-control',title:'[data-guide-scene="title"]',titleName:"The Social Distance Game",author:"Marcus Sanatan",titleDisplay:"Sunbeam Crossing Guide",selection:'routes',stage:'stage',cut:'cut',keys:guideKeys,save:guideSave,driver:guideDriver,play:async(g,i)=>{await g.stage(i===8?guideTrial:guideCourses[i]);await g.want('phase',1);},cases:["partial","wrong-marker","danger-resolved","three-collisions","idle","host-clock"]},
 {id:'lab/pocket-kana-trail-tickets',type:'kanatrail',shell:'.kana-trail-tickets',attr:'data-trail-',control:'data-trail-control',title:'[data-trail-scene="title"]',titleName:"Bananonsense",author:"OBONO",titleDisplay:"Kana Trail Tickets",selection:'levels',stage:'room',cut:'host-cut',keys:trailKeys,save:trailSave,driver:trailDriver,play:(g,i)=>g.solve(i===8?-1:i),cases:["partial","aligned-only","foil","out-of-ink","wrong-axis","host-clock"]},
 {id:'yard/pocket-windowlight-photo-run',type:'windowlightphoto',shell:'.windowlight-photo-run',attr:'data-photo-',control:'data-photo-control',title:'[data-photo-scene="title"]',titleName:"Evade 2",author:"Modus Create, Inc.",titleDisplay:"Windowlight Photo Run",selection:'routes',stage:'stage',cut:'cut',keys:photoKeys,save:photoSave,driver:photoDriver,play:(g,i)=>g.drive(i),cases:["partial","aim-only","occluded","wrong-focus-stock","idle","host-clock"]},
];

export function batch105Cases(){
 const negativeViewports=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch105Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...negativeViewports.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}

export async function playBatch105Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof,hold}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='mosslight')await g.want('room',6);
 else if(mode.type==='sunbeamguide')await g.want('count',2);
 else if(mode.type==='kanatrail')await g.want('index',0);
 else if(mode.type==='windowlightphoto')await g.want('progress',0);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const until=async target=>{await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));};
 const beforeEnd=async(target=10_800)=>{
  await until(target);await g.want('phase',0);
  assert.equal((await state()).tag,'play','cabinet remains operable before the authorized Rush cutoff');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'a genuine full round discovered the archival cabinet');
 }else if(mode.type==='mosslight'){
  if(test==='dry-depletion'){await g.press(2);await g.want('wet',1);await g.want('phase',2);await g.want('air',0);await proof('real-air-depletion');}
  else if(test==='charge-alone'){await g.walk([4,2]);await g.press(32);await g.want('origin',1);assert(await g.n('pending')>0);await g.want('pending',0);await g.want('flow',0);await g.want('stamp',0);}
  else if(test==='unsigned-exit'){await g.route(8,Infinity,false);await g.want('stamp',2);await g.want('room',11);await g.want('phase',0);}
  else if(test==='one-reading'){await g.route(8,2);await g.want('stamp',1);assert(await g.n('flow')>0);await g.press(4);await g.want('room',2);await proof('one-reading-is-not-enough');}
  else if(test==='premature-exit'){await g.walk([4,2]);await g.press(32);await g.walk([2,8,2,2,2]);await g.want('room',11);await g.press(16);await g.want('event',5);await g.want('stamp',0);}
  else if(test==='host-clock'){await beforeEnd(10_900);await g.want('left',-1);await g.press(4);await g.want('room',0);}
 }else if(mode.type==='sunbeamguide'){
  if(test==='partial'){await g.stage(guideTrial,1);await g.want('cargo',1);}
  else if(test==='wrong-marker'){await g.press(16);await g.want('rejected',1);await g.want('cargo',0);}
  else if(test==='danger-resolved'){await g.collide(0);await g.want('bad',1);await g.want('cargo',0);await proof('real-cart-contact-is-not-a-crossing');}
  else if(test==='three-collisions'){for(let i=0;i<3;i++)await g.collide(0);await g.want('phase',2);}
  else if(test==='host-clock'){await beforeEnd(11_050);await g.press(32);assert(await g.n('hold')>0);await g.want('cargo',0);}
 }else if(mode.type==='kanatrail'){
  await g.want('ticks',-1);
  if(test==='partial'){await g.stamp(Trail.short[0]);await g.want('sent',1);}
  else if(test==='aligned-only'){await g.aim(Trail.short[0]);await g.want('x',Trail.short[0].x);await g.want('y',Trail.short[0].y);await g.want('axis',Trail.short[0].axis);await g.want('sent',0);}
  else if(test==='foil'){await g.press(16);await g.want('ink',2);await g.want('sent',0);}
  else if(test==='out-of-ink'){for(let i=0;i<3;i++)await g.press(16);await g.want('phase',2);await g.want('sent',0);}
  else if(test==='wrong-axis'){await g.stamp(Trail.short[0]);await g.want('sent',1);await g.want('index',1);await g.stamp({...Trail.short[1],axis:0});await g.want('ink',2);await g.want('sent',1);}
  else if(test==='host-clock'){await beforeEnd(10_850);await g.stamp(Trail.short[0]);await g.want('sent',1);await g.want('phase',0);}
 }else if(mode.type==='windowlightphoto'){
  if(test==='partial'){await g.snap(8,0);await g.want('progress',1);}
  else if(test==='aim-only'){await g.prepare(8,0);await g.position('x',64);await g.seek(4);await g.want('progress',0);}
  else if(test==='occluded'){await g.behindForeground();await g.want('last',3);await g.want('progress',0);await proof('true-foreground-obstruction');}
  else if(test==='wrong-focus-stock'){await g.wrongFocus(8,0);await g.wrongFocus(8,0);await g.want('phase',2);}
  else if(test==='host-clock'){await beforeEnd(10_900);const x=await g.n('x');await g.held(2,250);assert(await g.n('x')>x);await g.want('phase',0);}
 }else throw Error('unknown natural suite '+mode.type);
 if(!wins)assert.equal(await saved(),null,'only a real completed round discovers the archive');
 assert.equal(await record(),null,'short does not touch the separate full edition save');
}

export async function assertBatch105Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=await page.evaluate(()=>performance.now())-playAt;
 const nativeLoss=!wins&&(mode.type==='mosslight'&&test==='dry-depletion'||mode.type==='sunbeamguide'&&test==='three-collisions'||mode.type==='kanatrail'&&test==='out-of-ink'||mode.type==='windowlightphoto'&&test==='wrong-focus-stock');
 assert.equal(outcome,wins?'clear':nativeLoss?'mistake':'time',mode.type+' '+test+' reports a truthful loss/win');
 await g.want('phase',wins?1:nativeLoss?2:3);
 if(!wins&&!nativeLoss){await g.want(mode.cut,1);assert(dt>=11_500&&dt<=15_000,'only the actual Rush clock can end the still-active trial '+dt);}
 else assert(dt<12_000,'real cabinet events resolve within the allowed host interval '+dt);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}

export async function playBatch105Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),store=await record();assert(score>0);assert.equal(store?.open,2);
 if(mode.type==='windowlightphoto')assert(store.records[0]>0);else assert.equal(store.best,score);
 await reach(async()=>(await saved())?.best===score,'actual complete stage sets the archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores focus to this cabinet card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),store);await proof('genuine-stage-two-save');
}
