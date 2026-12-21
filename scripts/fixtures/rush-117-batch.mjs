import assert from 'node:assert/strict';
import {saltwindDriver,saltwindKeys,saltwindSave} from './saltwind-barter-rush-driver.mjs';
import {scaleDriver,scaleKeys,scaleSave,scaleRooms,scaleTrial} from './specimen-scale-rush-driver.mjs';
import {marbleDriver,marbleKeys,marbleSave} from './sunbeam-marble-works-rush-driver.mjs';
import {chalkDriver,chalkKeys,chalkSave} from './chalk-drift-rush-driver.mjs';
import {enterBatch89Full} from './rush-89-batch.mjs';

export const batch117Modes=[
 {"id":"yard/pocket-saltwind-barter-ports","type":"saltwind","shell":".saltwind-barter-ports","attr":"data-salt-","control":"data-salt-control","title":"[data-salt-scene=\"title\"]","titleName":"Piracy","author":"Bert van’t Veer","titleDisplay":"Saltwind Barter Ports","selection":"harbors","stage":"stage","cut":"cut","cases":["wrong-stock","depleted-dock","sail-through","one-cargo","pair-no-unload","host-clock"],keys:saltwindKeys,save:saltwindSave,driver:saltwindDriver,play:async(g,i)=>{if(i===8){await g.proveChangedStock();await g.arriveWithBoth();await g.press(16);await g.want('posts',1);await g.want('phase',1);}else await g.route(i);}},
 {"id":"yard/pocket-specimen-scale-bench","type":"specimenscale","shell":".specimen-scale-bench","attr":"data-scale-","control":"data-scale-control","title":"[data-scale-scene=\"title\"]","titleName":"Balancing Act","author":"Zachariah Falgout","titleDisplay":"Specimen Scale Bench","selection":"routes","stage":"stage","cut":"cut","cases":["equal-mass-wrong-arm","balance-unchecked","early-release","one-measured","three-real-tilts","host-clock"],keys:scaleKeys,save:scaleSave,driver:scaleDriver,play:async(g,i)=>{await g.stage(i===8?scaleTrial:scaleRooms[i]);await g.want('phase',1);}},
 {"id":"lab/pocket-sunbeam-marble-works","type":"marbleworks","shell":".sunbeam-marble-works","attr":"data-marble-","control":"data-marble-control","title":"[data-marble-scene=\"title\"]","titleName":"Come On Down","author":"jaychugstein","titleDisplay":"Sunbeam Marble Works","selection":"levels","stage":"room","cut":"host-cut","cases":["spring-no-ball","cup-no-spring","spring-wrong-cup","one-valid-cup","in-flight-no-toggle","host-clock"],keys:marbleKeys,save:marbleSave,driver:marbleDriver,play:(g,i)=>g.solve(i===8?-1:i)},
 {"id":"yard/pocket-chalk-drift-relay","type":"chalkdrift","shell":".chalk-drift-relay","attr":"data-chalk-","control":"data-chalk-control","title":"[data-chalk-scene=\"title\"]","titleName":"Motodrome Drifter","author":"gary909","titleDisplay":"Chalk Drift Relay","selection":"routes","stage":"stage","cut":"cut","cases":["steer-no-gate","one-crossing","chalkless-gate","two-chalkless-gates","idle","host-clock"],keys:chalkKeys,save:chalkSave,driver:chalkDriver,play:(g,i)=>g.drive(i)},
];
export function batch117Cases(){
 const sizes=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch117Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...sizes.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}
const pressAll=async(g,masks)=>{for(const k of masks)await g.press(k);};
export async function playBatch117Short({mode,test,driver:g,advance,hold,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();
 if(mode.type==='saltwind')await g.want('pos',8);
 else if(mode.type==='specimenscale'){await g.want('count',2);await g.want('specimen',0);await g.want('mass',2);await g.want('moment',-6);}
 else if(mode.type==='marbleworks'){await g.want('placed',0);await g.want('entry',3);await g.want('ticks',-1);}
 else if(mode.type==='chalkdrift'){await g.want('progress',0);await g.want('stock',2);}
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const beforeEnd=async target=>{
  await advance(Math.max(0,target-(await page.evaluate(()=>performance.now())-playAt)));
  await g.want('phase',0);assert.equal((await state()).tag,'play','still active under actual host deadline');
 };
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'true completion discovers this full game');
 }else if(mode.type==='saltwind'){
  if(test==='wrong-stock'){await g.play([2,16,32,16]);await g.want('ask',1);await g.want('give',2);await g.want('event',4);await g.want('cargo1',0);await g.want('trades',1);}
  else if(test==='depleted-dock'){await g.proveChangedStock();await g.want('trades',2);await g.want('posts',0);await proof('live-stock-refuses-empty-dock');}
  else if(test==='sail-through'){await g.play([4,2,2,2,2,2,2,2]);await g.want('pos',7);await g.want('posts',0);await g.want('pair',0);}
  else if(test==='one-cargo'){await g.play([2,16,16,2,2,2,2,2,4,16]);await g.want('pos',6);await g.want('event',6);await g.want('posts',0);await g.want('cargo0',2);await g.want('cargo1',0);}
  else if(test==='pair-no-unload'){await g.play([2,16,16]);await g.arriveWithBoth();await g.want('posts',0);await proof('different-pair-aboard-but-not-delivered');}
  else if(test==='host-clock'){await beforeEnd(10_890);await g.want('left',-1);await g.play([2,16]);await g.want('trades',1);await g.want('posts',0);}
 }else if(mode.type==='specimenscale'){
  if(test==='equal-mass-wrong-arm'){await g.place(2,3);await g.want('moment',-4);await g.misweigh();await g.want('cargo',0);await g.want('bad',1);await proof('equal-mass-different-arm-refused');}
  else if(test==='balance-unchecked'){await g.place(2,5);await g.want('moment',0);await g.want('cargo',0);}
  else if(test==='early-release'){
   await g.place(2,5);await g.want('moment',0);
   const up=await hold(32);try{await advance(148);assert(await g.n('age')>=2);await g.want('cargo',0);}finally{await up();}
   await advance(85);await g.want('age',0);await g.want('cargo',0);await g.want('bad',0);
  }else if(test==='one-measured'){await g.stage(scaleTrial,1);await g.want('cargo',1);await g.want('phase',0);}
  else if(test==='three-real-tilts'){for(let i=1;i<=3;i++){await g.misweigh();await g.want('bad',i);}await g.want('tries',0);await g.want('phase',2);}
  else if(test==='host-clock'){await g.place(2,5);await g.want('moment',0);await beforeEnd(10_900);const up=await hold(32);try{await advance(150);assert(await g.n('age')>=2);await g.want('cargo',0);}finally{await up();}await g.want('phase',0);}
 }else if(mode.type==='marbleworks'){
  if(test==='spring-no-ball'){await pressAll(g,[8,32]);await g.want('turns',1);await g.want('placed',0);assert.equal((await g.read('pegs'))?.[3],'4');}
  else if(test==='cup-no-spring'){await pressAll(g,[2,2,16]);await g.settle();await g.want('cup',4);await g.want('via',0);await g.want('placed',0);await g.want('strikes',1);}
  else if(test==='spring-wrong-cup'){await g.press(16);await g.settle();await g.want('via',1);await g.want('cup',2);await g.want('placed',0);assert.equal((await g.read('pegs'))?.[3],'5');}
  else if(test==='one-valid-cup'){await pressAll(g,[8,32,16]);await g.settle();await g.want('placed',1);await g.want('phase',0);assert.equal((await g.read('pegs'))?.[3],'5');}
  else if(test==='in-flight-no-toggle'){
   await pressAll(g,[8,32,16]);await g.want('flying',1);await pressAll(g,[32,16,2]);await g.want('turns',1);await g.want('entry',3);await g.want('balls',2);
   await g.settle();await g.want('placed',1);const pegs=await g.read('pegs');assert.equal(pegs?.[3],'5');await g.press(32);assert.equal(await g.read('pegs'),pegs);await g.want('turns',1);
  }else if(test==='host-clock'){await beforeEnd(10_830);await g.want('ticks',-1);await pressAll(g,[8,32]);await g.want('turns',1);await g.want('placed',0);}
 }else if(mode.type==='chalkdrift'){
  if(test==='steer-no-gate'){const y=await g.n('y');await g.held(4,340);assert(await g.n('y')<y);await g.want('progress',0);await g.want('stock',2);}
  else if(test==='one-crossing'){await g.crossing(8,0);await g.want('progress',1);await g.want('phase',0);}
  else if(test==='chalkless-gate'){await g.crossing(8,0,true);await g.want('stock',1);await g.want('phase',0);await proof('same-real-crossing-with-no-chalk-refused');}
  else if(test==='two-chalkless-gates'){await g.crossing(8,0,true);await g.crossing(8,0,true);await g.want('stock',0);await g.want('phase',2);}
  else if(test==='host-clock'){await beforeEnd(10_900);const y=await g.n('y');await g.held(4,245);assert(await g.n('y')<y);await g.want('progress',0);await g.want('phase',0);}
 }else throw Error('unregistered natural title '+mode.type);
 if(!wins)assert.equal(await saved(),null,'no false unlock');assert.equal(await record(),null,'short never writes full save');
}
export async function assertBatch117Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const result=await verdict.getAttribute('data-outcome'),ms=await page.evaluate(()=>performance.now())-playAt;
 const died=!wins&&(mode.type==='specimenscale'&&test==='three-real-tilts'||mode.type==='chalkdrift'&&test==='two-chalkless-gates');
 assert.equal(result,wins?'clear':died?'mistake':'time',mode.type+' '+test);
 await g.want('phase',wins?1:died?2:3);
 if(!wins&&!died){await g.want(mode.cut,1);assert(ms>=11_500&&ms<=15_000,'actual external deadline '+ms);}
 else assert(ms<12_000,'authentic result before deadline '+ms);
 if(!wins)assert.equal(await saved(),null);assert.equal(await record(),null);
}
export async function playBatch117Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const score=await g.n('score'),data=await record();assert(score>0);assert.equal(data?.open,2);
 if(mode.type==='chalkdrift')assert(data.records[0]>0);else assert.equal(data.best,score);
 await reach(async()=>(await saved())?.best===score,'real completed stage updates archive score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores card focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),data);await proof('genuine-stage-two-save');
}
