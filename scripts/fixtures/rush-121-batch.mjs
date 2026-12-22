import assert from 'node:assert/strict';
import {compassDriver,compassId,compassKeys,compassSave,compassWrong,compassCourses} from './compass-turn-observatory-rush-driver.mjs';
import {escortDriver} from './star-lantern-escort-rush-driver.mjs';
import {thermalDriver,thermalTape,MASK} from './rush-cohort121-thermal.mjs';
import {wingDriver,wingId,wingKeys} from './paperwing-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

const thermalKeys=Object.fromEntries(Object.entries(MASK).map(([name,n])=>[n,name]));
function integratedThermal({host,hold,advance,reach}){
 const read=k=>host.getAttribute('data-thermal-'+k);
 const n=async k=>Number(await read(k));
 const want=(k,v)=>reach(()=>read(k).then(t=>t===String(v)),'thermal '+k+'='+v);
 const press=async(num,ms=62)=>{const done=await hold(num);try{await advance(ms);}finally{await done();}await advance(58);};
 const t=thermalDriver({hit:k=>press(MASK[k]),advance,read});
 async function human(){
  const tape=thermalTape(-1,'solve'),survey=thermalTape(-1,'survey');
  assert.deepEqual(tape.slice(0,survey.length),survey);
  await advance(2700);
  for(const name of survey){await press(MASK[name]);await advance(230);}
  await want('calibration',1);await advance(2350);
  for(const name of tape.slice(survey.length)){await press(MASK[name]);await advance(230);}
 }
 return {...t,read,n,want,press,human};
}
function integratedWing({page,touch,advance,reach}){
 const g=wingDriver(page,{touch,advance});
 const read=async k=>String(await g.n(k.replace(/-([a-z])/g,(_match,l)=>l.toUpperCase())));
 return {...g,read,want:(k,v)=>reach(()=>read(k).then(t=>t===String(v)),'wing '+k+'='+v)};
}
function integratedEscort(params){
 const g=escortDriver(params);
 const press=async k=>{const up=await params.hold(k);try{await params.advance(65);}finally{await up();}await params.advance(65);};
 return {...g,read:g.attr,n:g.num,want:g.seek,press};
}
export const batch121Modes=[
 {id:compassId,type:'compassturn',shell:'.compass-turn-observatory',attr:'data-compass-',control:'data-compass-control',
  title:'[data-compass-scene="title"]',titleName:'Tiny Dungeon',author:'Lorandil',titleDisplay:'Compass Turn Observatory',
  selection:'levels',stage:'stage',cut:'cut',keys:compassKeys,save:compassSave,driver:compassDriver,
  cases:['held-entry','preview-only','wrong-bearing','empty-ink','first-mark','host-clock'],fatal:'empty-ink',
  play:async(g,i)=>{await g.solve(i);await g.want('phase',1);await g.want('marked',i===8?2:3);},
  ready:async(g)=>{await g.want('phase',0);await g.want('pos',10);await g.want('bearing',0);await g.want('marked',0);await g.want('left',-1);},
  quiet:async(g)=>g.want('left',-1),
  late:async(g)=>{await g.press(2);await g.want('turns',1);await g.want('marked',0);},
  continuedWin:async(g)=>{await g.solve(8,5);await g.want('marked',1);return async()=>{await g.drive(compassCourses[8].slice(5));await g.want('phase',1);};},
  fail:async(g)=>{await g.drive(compassWrong);await g.want('pos',14);await g.want('bearing',0);await g.drive([16,16,16]);await g.want('ink',0);await g.want('phase',2);},
 },
 {id:'yard/pocket-star-lantern-escort',type:'starlanternescort',shell:'.star-lantern-escort',attr:'data-escort-',control:'data-escort-control',
  title:'[data-escort-scene="title"]',titleName:'VIRUS LQP-79',author:'TEAM a.r.g.',titleDisplay:'Star Lantern Escort Roll',
  selection:'routes',stage:'stage',cut:'cut',keys:compassKeys,save:'learning-rogue:star-lantern-escort:v1',driver:integratedEscort,
  cases:['first-only','both-off-mat','leader-on-rim','real-break','three-real-breaks','host-clock'],fatal:'three-real-breaks',
  play:async(g,i)=>{if(i===8){await g.first();await g.second();await g.rim();await g.finish();}else await g.solveStage();await g.want('phase',1);},
  ready:async(g)=>{await g.want('phase',0);await g.want('count',2);await g.want('seen',0);await g.want('left',-1);},
  quiet:async(g)=>g.want('left',-1),
  late:async(g)=>{await g.want('seen',0);await g.want('cargo',0);await g.want('left',-1);},
  fail:async(g)=>{await g.first();for(let i=1;i<=3;i++){await g.gust();await g.want('loss',i);if(i<3)await g.recover();}await g.want('phase',2);},
 },
 {id:'lab/pocket-thermal-specimen-trail',type:'thermaltrail',shell:'.thermal-specimen-trail',attr:'data-thermal-',control:'data-thermal-control',
  title:'[data-thermal-scene="title"]',titleName:'Minesweeper',author:'SuperSolik',titleDisplay:'Thermal Specimen Trail',
  selection:'levels',stage:'room',cut:'host-cut',keys:thermalKeys,save:'learning-rogue:thermal-specimen-trail:v1',driver:integratedThermal,shortMs:28_000,
  cases:['disconnected','route-no-sweep','unflagged-clue','wrong-matched-count','two-hot-vents','host-clock'],fatal:'two-hot-vents',
  play:async(g,i)=>{await g.tape(i===8?-1:i);await g.want('beacons',2);await g.want('calibration',1);await g.want('heat',0);await g.want('phase',1);},
  ready:async(g)=>{await g.want('phase',0);await g.want('cursor',15);await g.want('beacons',0);await g.want('calibration',0);},
  quiet:async(g)=>g.want('untimed',1),
  late:async(g)=>{await g.press(1);await g.want('cursor',14);await g.want('beacons',0);},
  fail:async(g)=>{await g.tape(-1,'twoHeat');await g.want('heat',2);await g.want('phase',2);},
 },
 {id:wingId,type:'paperwing',shell:'.paperwing-formation',attr:'data-wing-',control:'data-wing-control',
  title:'[data-wing-scene="title"]',titleName:'Galaxion',author:'tako2',titleDisplay:'Paperwing Formation Lab',
  selection:'routes',stage:'stage',cut:'cut',keys:wingKeys,save:'learning-rogue:paperwing-formation:v1',saveFormat:'records',points:'points',driver:integratedWing,
  cases:['formed-without-crossing','one-active-wing','lost-formation-lock','off-axis','three-real-refusals','host-clock'],fatal:'three-real-refusals',
  play:async(g,i)=>{await g.clear(i===8?2:3);await g.want('phase',1);},
  ready:async(g)=>{await g.want('phase',0);await g.want('stock',3);await g.want('progress',0);},
  quiet:async(g)=>g.want('left',-1),
  late:async(g)=>{await g.want('x',416);await g.want('y',392);await g.want('stock',3);await g.want('progress',0);},
  fail:async(g)=>{
   await g.aim();
   for(let i=2;i>=0;i--){
    const skipped=await g.cross(1);assert.equal(skipped.stock,i);assert.equal(skipped.progress,0);assert.equal(skipped.report,2);
    if(i>0){await g.change(8);await g.reach(f=>f.y>f.archY*8+38);await g.change(0);await g.aim();}
   }
   await g.want('phase',2);
  },
 },
];
export function batch121Cases(){
 const sizes=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch121Modes.flatMap(mode=>[
  [...(mode.type==='thermaltrail'?[390,844,true]:[1280,800,false]),true,mode,false,false,false,null,null,null,null,'solve'],
  [mode.type==='thermaltrail'?320:568,mode.type==='thermaltrail'?568:320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...sizes.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}
export async function playBatch121Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();await mode.ready(g);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 if(wins){
  if(mode.type==='thermaltrail'){
   await g.human();await g.want('phase',1);await g.want('beacons',2);await g.want('calibration',1);await g.want('heat',0);
   const elapsed=await page.evaluate(()=>performance.now())-playAt;
   assert(elapsed>14_000&&elapsed<28_000,'real small-screen touch path leaves thinking time '+elapsed);
  }else await mode.play(g,8);
  await reach(async()=>!!(await saved()),'true completion discovers the full cabinet');
 }else if(test===mode.fatal){
  await mode.fail(g);
 }else if(test==='host-clock'){
  await advance(Math.max(0,(mode.shortMs??12_000)-1_110-(await page.evaluate(()=>performance.now())-playAt)));
  await g.want('phase',0);assert.equal((await state()).tag,'play','still active under actual Rush deadline');
  await mode.late(g);await g.want('phase',0);
 }else if(mode.type==='compassturn'){
  if(test==='held-entry'){
   await g.press(2,450);await g.want('turns',1);await g.want('pos',11);await g.want('steps',1);
   await g.press(2);await g.want('event',5);await g.want('turns',1);await g.want('pos',11);await proof('real-held-and-blocked-are-not-entry');
  }else if(test==='preview-only'){
   await g.press(32);await g.want('preview',1);await g.want('turns',0);await g.want('bearing',0);await g.want('pos',10);
  }else if(test==='wrong-bearing'){
   await g.drive(compassWrong);await g.want('pos',14);await g.want('bearing',0);await g.press(16);
   await g.want('ink',2);await g.want('denied',1);await g.want('marked',0);await proof('actual-station-wrong-bearing');
  }else if(test==='first-mark'){
   await g.solve(8,5);await g.want('marked',1);await g.want('phase',0);
  }else throw Error('unknown Compass negative '+test);
 }else if(mode.type==='starlanternescort'){
  await g.first();
  if(test==='first-only'){await g.want('seen',1);await g.want('cargo',1);await g.want('mat',0);}
  else if(test==='both-off-mat'){await g.second();await g.want('cargo',2);await g.want('mat',0);await g.want('phase',0);}
  else if(test==='leader-on-rim'){await g.second();await g.rim();await g.want('leader',23);assert(await g.n('mat')<2);await proof('real-line-not-yet-all-on-mat');}
  else if(test==='real-break'){await g.gust();await g.want('loss',1);await g.want('cargo',0);await g.want('phase',0);}
  else throw Error('unknown escort negative '+test);
 }else if(mode.type==='thermaltrail'){
  if(test==='disconnected'){await g.tape(-1,test);await g.want('beacons',0);await g.want('calibration',0);await g.want('phase',0);}
  else if(test==='route-no-sweep'){await g.tape(-1,'connectWithoutSweep');await g.want('beacons',2);await g.want('calibration',0);await g.want('phase',0);}
  else if(test==='unflagged-clue'){await g.tape(-1,'clueMismatch');await g.want('beacons',0);await g.want('calibration',0);await g.want('heat',0);await g.want('phase',0);}
  else if(test==='wrong-matched-count'){await g.tape(-1,'wrongMatchedCount');await g.want('beacons',0);await g.want('calibration',0);await g.want('phase',0);}
  else throw Error('unknown Thermal negative '+test);
 }else if(mode.type==='paperwing'){
  if(test==='formed-without-crossing'){await g.guideBoth();await g.aim();await g.want('steady',16);await g.want('stock',3);await g.want('progress',0);}
  else if(test==='one-active-wing'){await g.press(16);await g.aim();const miss=await g.cross(1);assert.equal(miss.lastFit,1);assert.equal(miss.lastFlags,1);assert.equal(miss.stock,2);assert.equal(miss.progress,0);}
  else if(test==='lost-formation-lock'){await g.guideBoth();await g.aim();await g.press(32);const miss=await g.cross(1);assert.equal(miss.lastLock,0);assert.equal(miss.stock,2);assert.equal(miss.progress,0);}
  else if(test==='off-axis'){await g.change(4);await g.reach(f=>f.y<f.archY*8-32);await g.change(0);
   const f=await g.attrs();assert(Math.abs(f.x-f.archX)>f.wide*8);assert.equal(f.stock,3);assert.equal(f.progress,0);assert.equal(f.report,0);}
  else throw Error('unknown Paperwing negative '+test);
 }else throw Error('unknown new cabinet '+mode.type+' '+test);
 if(!wins)assert.equal(await saved(),null,'no false unlock');
 assert.equal(await record(),null,'the short round cannot write the full save');
}
export async function assertBatch121Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const outcome=await verdict.getAttribute('data-outcome'),ms=await page.evaluate(()=>performance.now())-playAt;
 const fatal=!wins&&test===mode.fatal,deadline=mode.shortMs??12_000;
 assert.equal(outcome,wins?'clear':fatal?'mistake':'time',mode.type+' '+test);
 await g.want('phase',wins?1:fatal?2:3);
 if(!wins&&!fatal){await g.want(mode.cut,1);assert(ms>=deadline-500&&ms<=deadline+3000,'actual external deadline '+ms);}
 else assert(ms<deadline,'authentic result before its configured host deadline '+ms);
 if(!wins)assert.equal(await saved(),null);
 assert.equal(await record(),null);
}
export async function playBatch121Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n(mode.points??'score'),data=await record();assert(score>0);assert.equal(data?.open,2);
 if(mode.saveFormat==='records')assert(data.records[0]>0);else assert.equal(data.best,score);
 await reach(async()=>(await saved())?.best===score,'the real full game clears and updates archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores the same card focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),data);await proof('genuine-stage-two-save');
}
