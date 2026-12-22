import assert from 'node:assert/strict';
import {traitDriver,traitKeys,traitSave} from './trait-sorting-rush-driver.mjs';
import {stampDriver,stampSave} from './beatstamp-rush-driver.mjs';
import {shadowSurveyDriver,shadowSurveyKeys,shadowSurveySave} from './shadow-window-survey-rush-driver.mjs';
import {hatchDriver,hatchSave} from './water-stop-hatches-rush-driver.mjs';
import {assertBatch121Verdict,playBatch121Full} from './rush-121-batch.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const masks=Object.fromEntries(Object.entries(keys).map(([n,key])=>[key,Number(n)]));
function stamp(p){
 const game=stampDriver({...p,hold:key=>p.hold(masks[key])});
 return {...game,press:n=>game.press(keys[n])};
}
function hatch(p){
 const game=hatchDriver({...p,hold:key=>p.hold(masks[key])});
 return {...game,press:n=>game.press(keys[n])};
}
export const batch129Modes=[
 {id:'lab/pocket-trait-sorting-desk',type:'traitdesk',shell:'.trait-sorting-desk',attr:'data-trait-',control:'data-trait-control',
  title:'[data-trait-scene="title"]',titleName:'Quarto!',author:'OBONO',titleDisplay:'Three-Trait Sorting Desk',
  selection:'levels',stage:'stage',cut:'cut',keys:traitKeys,save:traitSave,driver:traitDriver,
  cases:['correct-unchecked','only-one','duplicate-card','wrong-trait','three-bad-inspections','host-clock'],fatal:'three-bad-inspections',
  ready:async g=>{await g.want('phase',0);await g.want('assigned',0);await g.want('groups',2);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},
  play:async(g,i)=>{await g.solve(i===8?-1:i);await g.want('valid',i===8?3:7);},
  fail:async g=>{await g.inspect();await g.want('fault',1);await g.want('ink',2);await g.press(16);await g.press(16);await g.want('phase',2);},
 },
 {id:'yard/pocket-beatstamp-workshop',type:'beatstamp',shell:'.beatstamp-workshop',attr:'data-stamp-',control:'data-stamp-control',
  title:'[data-stamp-scene="title"]',titleName:'DanceRow',author:'Vincentius Madya',titleDisplay:'Beatstamp Workshop',
  selection:'levels',stage:'stage',cut:'cut',keys,save:stampSave,driver:stamp,
  cases:['wrong-pattern','queued-cancelled','one-stamped','missed-beat','three-early-stamps','host-clock'],fatal:'three-early-stamps',
  ready:async g=>{await g.want('phase',0);await g.want('marked',0);await g.want('need',2);},
  quiet:async g=>g.want('left',-1),
  play:async(g,i)=>{if(i===8)await g.solveShort();else await g.solveFirstFull();await g.want('marked',i===8?2:3);},
  fail:async g=>{await g.solveLoss();await g.want('ink',0);},
 },
 {id:'lab/pocket-shadow-window-survey',type:'shadowwindow',shell:'.shadow-window-survey',attr:'data-shadow-',control:'data-shadow-control',
  title:'[data-shadow-scene="title"]',titleName:'ArduRogue',author:'tiberiusbrown',titleDisplay:'Shadow Window Survey',
  selection:'levels',stage:'stage',cut:'cut',keys:shadowSurveyKeys,save:shadowSurveySave,driver:shadowSurveyDriver,
  cases:['off-station','view-without-stamp','repeat-first-window','one-occlusion','three-occlusions','host-clock'],fatal:'three-occlusions',
  ready:async g=>{await g.want('phase',0);await g.want('marked',0);await g.want('gate',0);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},
  play:async(g,i)=>{await g.solve(i===8?-1:i);await g.want('marked',3);},
  fail:async g=>{await g.blocked();await g.want('ink',0);},
 },
 {id:'yard/pocket-water-stop-hatches',type:'waterhatch',shell:'.water-stop-hatches',attr:'data-hatch-',control:'data-hatch-control',
  title:'[data-hatch-scene="title"]',titleName:'Space Cab',author:'Vampirics and filmote',titleDisplay:'Water Stop Hatches',
  selection:'levels',stage:'stage',cut:'cut',keys,save:hatchSave,driver:hatch,lateMs:46_000,
  cases:['pump-while-unparked','parked-not-pumping','one-stop-only','half-filled-paused','three-real-spills','host-clock'],fatal:'three-real-spills',
  ready:async g=>{await g.want('phase',0);await g.want('done',0);await g.want('need',2);},
  quiet:async g=>g.want('left',-1),
  play:async g=>{await g.solve();await g.want('phase',1);},
  fail:async g=>{for(let i=1;i<=3;i++){await g.park();await g.spill();await g.want('spills',i);}await g.want('phase',2);await g.want('done',0);},
 },
];
export function batch129Cases(){
 const sizes=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch129Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...sizes.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}
export async function playBatch129Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await g.want('left',-1);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 if(wins){await mode.play(g,8);await reach(async()=>!!(await saved()),'short real play discovers the full game');}
 else if(test===mode.fatal)await mode.fail(g);
 else if(test==='host-clock'){
  await advance(Math.max(0,10_750-(await page.evaluate(()=>performance.now())-playAt)));
  if(mode.type==='traitdesk'){await g.press(16);await g.want('assigned',1);}
  if(mode.type==='beatstamp'){await g.press(1);await g.want('queued',1);}
  if(mode.type==='shadowwindow'){await g.run([2,4,16]);await g.want('marked',1);}
  if(mode.type==='waterhatch'){await g.press(32);await g.want('event',8);await g.want('done',0);}
  await g.want('left',-1);await g.want('phase',0);assert.equal((await state()).tag,'play');
 }else if(mode.type==='traitdesk'){
  if(test==='correct-unchecked'){await g.arrange();await g.want('valid',3);await g.want('checks',0);}
  else if(test==='only-one'){await g.place(0,2,2);await g.want('assigned',1);await g.want('checks',0);}
  else if(test==='duplicate-card'){await g.place(0,2,2);await g.row(1);await g.token(2);await g.press(16);await g.want('assigned',1);await g.want('event',5);}
  else if(test==='wrong-trait'){await g.arrange();await g.row(0);await g.tag(0,1);await g.inspect();await g.want('fault',2);await g.want('assigned',3);await g.want('ink',2);await proof('physically-placed-tray-wrong-feature');}
  else throw Error(test);
 }else if(mode.type==='beatstamp'){
  if(test==='wrong-pattern'){await g.press(2);await g.want('ink',2);await g.want('marked',0);}
  else if(test==='queued-cancelled'){await g.queue();await g.want('ready',1);await g.press(32);await g.want('queued',0);await g.want('ink',3);}
  else if(test==='one-stamped'){await g.queue();await g.seal();await g.want('marked',1);await g.want('phase',0);}
  else if(test==='missed-beat'){await g.queue();await g.want('ready',1);await advance(2_000);await g.want('ink',2);await g.want('ready',0);await g.want('marked',0);}
  else throw Error(test);
 }else if(mode.type==='shadowwindow'){
  if(test==='off-station'){await g.run([16,32]);await g.want('ink',3);await g.want('used',0);await g.want('gate',0);}
  else if(test==='view-without-stamp'){await g.run([2,4]);await g.want('view',1);await g.want('marked',0);}
  else if(test==='repeat-first-window'){await g.run([2,4,16,16]);await g.want('used',1);await g.want('marked',1);}
  else if(test==='one-occlusion'){await g.run([2,4,8,32,4,16]);await g.want('view',0);await g.want('ink',2);await g.want('blocked',1);await proof('actual-shutter-occlusion');}
  else throw Error(test);
 }else if(mode.type==='waterhatch'){
  if(test==='pump-while-unparked'){await g.press(32);await g.want('event',8);await g.want('filling',0);}
  else if(test==='parked-not-pumping'){
   await g.park();const x=await g.n('x'),y=await g.n('y');await g.press(2);await g.want('x',x);await g.want('y',y);await g.want('filling',0);
  }else if(test==='one-stop-only'){await g.one();await g.want('done',1);await g.want('phase',0);}
  else if(test==='half-filled-paused'){
   await g.park();await g.load();await advance(225);assert((await g.n('north'))>0||(await g.n('south'))>0);await g.press(32);
   await g.want('filling',0);await g.want('done',0);await g.want('docked',1);await proof('actual-two-tank-partial');
  }else throw Error(test);
 }
 if(!wins)assert.equal(await saved(),null,'no false discovery on real negative input');
 assert.equal(await record(),null,'a short round cannot write the full cabinet save');
}
export const assertBatch129Verdict=assertBatch121Verdict;
export const playBatch129Full=playBatch121Full;
