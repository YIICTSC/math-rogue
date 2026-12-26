import assert from 'node:assert/strict';
import {routes as kleinRoutes} from './klein-corridor-driver.mjs';
import {unpackSignalAttrs,planSignalSettings,configureSignals,at,tile} from './timed-signal-driver.mjs';
import {caravanDriver,caravanSave,caravanKeys} from './knight-caravan-driver.mjs';
import {ringDriver,ringSave,ringKeys} from './symmetry-ring-workshop-driver.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true,keys,cut:'cut',shortMs:24_000});
function readers(o,tag){
 const read=k=>o.host.getAttribute('data-'+tag+'-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 return {read,n,want};
}
function klein(o){
 const {read,n,want}=readers(o,'klein');
 const tick=async(t=1)=>o.advance(t*34);
 async function press(k){const off=await o.hold(k);try{await tick();}finally{await off();}await tick();}
 async function start(){if(await n('mode')===0&&!await n('phase')){await press(16);await want('mode',1);}}
 async function leg(k,steps){
  const target=await n('steps')+steps;await press(k);
  for(let i=0;i<1000&&await n('steps')<target&&!await n('phase');i++)await o.advance(17);
  if(!await n('phase'))await want('steps',target);
  return n('phase');
 }
 async function through(count){const route=kleinRoutes[await n('stage')];assert(route);for(let i=0;i<count;i++){await leg(...route[i]);await want('collected',i+1);if(i+1<route.length)await want('phase',0);}}
 async function win(){await start();await through(kleinRoutes[await n('stage')].length);await want('phase',1);await want('collected',await n('total'));assert(await n('mirror')>=await n('need'));}
 async function loss(k='post-loss'){
  await start();if(k==='self-loss'){await through(2);await leg(2,1);await leg(8,1);await leg(1,1);}
  else{await leg(4,1);await leg(1,1);}
  await want('phase',2);await want('reason',k==='self-loss'?1:2);
 }
 async function partial(){await start();await leg(2,2);await want('steps',2);await want('phase',0);await want('collected',0);}
 return {read,n,want,press,start,leg,through,win,loss,partial,advance:o.advance};
}
function signal(o){
 const {read,n,want}=readers(o,'signal');
 const snapshot=()=>o.host.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('signal')).map(([k,v])=>[k.slice(6).toLowerCase(),v]))).then(unpackSignalAttrs);
 const send=async key=>{const off=await o.hold(key);await off();};
 async function advanceTo(goal){
  for(let i=0;i<1000;i++){
   const t=await n('ticks');if(t===goal)return;assert(t<goal,'exact signal tick overshot '+goal);assert.equal(await n('phase'),0);
   await o.advance(Math.max(17,Math.min(1400,160*(goal-t-1))));
  }throw Error('signal exact tick missing '+goal);
 }
 async function beats(count){if(count)await advanceTo(await n('ticks')+count);}
 async function press(k){
  if(await read('scene')!=='field'||await n('phase')){await send(k);await o.advance(34);return;}
  const t=await n('ticks');await send(k);await advanceTo(t+1);
 }
 async function configure(target){
  const s=await snapshot(),values=target??planSignalSettings(s);
  for(const k of configureSignals(s,values)){await press(k);await want('phase',0);}
  const q=await snapshot();for(const [k,v] of Object.entries(values))assert.equal(q.settings[k],v,'actual signal edited cell '+k);
 }
 async function launch(){await press(32);await want('running',1);await want('clock',0);}
 async function finish(){for(let i=0;i<500;i++){const s=await snapshot();if(!s.running)return s;assert.equal(s.phase,0);assert(s.clock<=32);await o.advance(17);}throw Error('actual signal batch failed to resolve');}
 function checkWin(s){assert.equal(s.phase,1);assert.equal(s.running,0);assert.equal(s.count,0);assert.equal(s.splits,1);assert.equal(s.detected,1);assert.equal(s.switchHits,1);assert.equal(s.gatePass,1);const d=s.first===1?s.arrivalB-s.arrivalA:s.arrivalA-s.arrivalB;assert(s.arrivalA>0&&s.arrivalB>0&&d>=s.minGap&&d<=s.maxGap);assert(s.routeMoves>0&&s.holdTicks>0);assert.equal(s.score,500+s.attempts*40);}
 async function win(){await configure();await launch();checkWin(await finish());await want('score',620);}
 async function wrong(reason){const s=await snapshot(),t=planSignalSettings(s);if(reason===1)t[at(s,tile.TURN_A)]=0;else if(reason===2)t[at(s,tile.DELAY_BRANCH)]=3;else t[at(s,tile.DELAY_B)]=0;await configure(t);}
 async function loss(k='bad-route'){
  const reason=k==='bad-order'?3:1;await wrong(reason);
  for(let i=2;i>=0;i--){await launch();const s=await finish();assert.equal(s.reason,reason);assert.equal(s.attempts,i);assert.equal(s.phase,i?0:2);}
 }
 async function partial(){await press(16);await want('edits',1);await want('started',1);await want('phase',0);}
 async function rejected(){await wrong(3);await launch();const s=await finish();assert.equal(s.phase,0);assert.equal(s.reason,3);assert.equal(s.attempts,2);}
 return {read,n,want,snapshot,press,configure,launch,finish,win,loss,partial,rejected,beats,advance:o.advance};
}
function adapter(driver,keyMap,o){
 const tapControl=async k=>{const off=await o.hold(k);await off();};
 return driver({...o,tapControl,hold:k=>o.hold(Number(Object.keys(keyMap).find(n=>keyMap[n]===k)))});
}
const caravan=o=>adapter(caravanDriver,caravanKeys,o);
const ring=o=>adapter(ringDriver,ringKeys,o);
const kleinQuiet=async g=>{await g.want('host',1);await g.want('short',1);};
const signalQuiet=async g=>{await g.want('left',-1);await g.want('untimed',1);};
const caravanQuiet=async g=>{await g.want('left',-1);await g.want('untimed',1);};
const caravanOrdinary=async g=>{await g.want('left',-1);await g.want('untimed',0);};
const ringQuiet=async g=>{await g.want('cut',0);};
export const batch189Modes=[
 {...basic('klein-corridor-trail','klein'),id:'yard/pocket-klein-corridor-trail',type:'kleincorridor',titleName:'Nielk',author:'Greyson Potter (gkpotter)',titleDisplay:'Klein Corridor Trail',driver:klein,save:'learning-rogue:klein-corridor-trail:v1',shortMs:22_000,discoverOnReady:true,lateMs:46_000,fullKind:'klein',
  trials:['post-loss','self-loss','guide-only','direction-only','idle','host-clock'],nativeFails:['post-loss','self-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('scene','field');await g.want('phase',0);await g.want('stage',8);await g.want('mode',0);await g.want('head-x',11);await g.want('head-y',2);await g.want('collected',0);},
  quiet:kleinQuiet,ordinaryQuiet:kleinQuiet,play:g=>g.win(),fail:(g,k)=>g.loss(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='guide-only'){await g.press(32);await g.want('guide',0);}else if(k==='direction-only'){await g.press(4);}await g.want('mode',0);await g.want('steps',0);await g.want('phase',0);}
 },
 {...basic('timed-signal-junction','signal'),id:'lab/pocket-timed-signal-junction',type:'timedsignal',titleName:'Mostly Logic (rules reference)',author:'MostlyBuilds',titleDisplay:'Timed Signal Junction',driver:signal,save:'learning-rogue:timed-signal-junction:v1',lateMs:43_000,fullKind:'signal',
  trials:['bad-route','bad-order','one-rejected-batch','setup-only','idle','host-clock'],nativeFails:['bad-route','bad-order'],qualifiedTests:['bad-route','bad-order','one-rejected-batch','setup-only','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('attempts',3);await g.want('running',0);await g.want('edits',0);await g.want('batches',0);await g.want('started',0);},
  quiet:signalQuiet,ordinaryQuiet:signalQuiet,play:g=>g.win(),fail:(g,k)=>g.loss(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='one-rejected-batch')await g.rejected();else if(k==='setup-only')await g.partial();else{await g.press(2);await g.want('started',0);}await g.want('phase',0);}
 },
 {...basic('knight-caravan-crossing','caravan'),id:'lab/pocket-knight-caravan-crossing',type:'knightcaravan',titleName:'Hippodrome (rules reference)',author:'Miguel Riaza Valverde',titleDisplay:'Knight Caravan Crossing',driver:caravan,save:caravanSave,keys:caravanKeys,lateMs:47_500,fullKind:'caravan',
  trials:['budget-loss','one-move','selected-only','invalid-capture','direction-only','host-clock'],nativeFails:['budget-loss'],qualifiedTests:['budget-loss','one-move','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('moves',0);await g.want('couriers',36864);await g.want('blocks',32);await g.want('target',6);},
  quiet:caravanQuiet,ordinaryQuiet:caravanOrdinary,play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.partial(1),
  negative:async(g,k)=>{if(k==='one-move')await g.partial(1);else if(k==='selected-only'){await g.moveTo(12);await g.press(16);await g.want('selected',12);await g.want('moves',0);}else if(k==='invalid-capture'){await g.moveTo(12);await g.press(16);await g.moveTo(15);await g.press(16);await g.want('moves',0);await g.want('invalid',1);}else{await g.press(2);await g.want('moves',0);}await g.want('phase',0);}
 },
 {...basic('symmetry-ring-workshop','ring'),id:'lab/pocket-symmetry-ring-workshop',type:'symmetryring',titleName:'Attaboy (Arduboy unofficial port, rules reference only)',author:'Ben Schraeder (schraederbr)',titleDisplay:'Symmetry Ring Workshop',driver:ring,save:ringSave,keys:ringKeys,shortMs:20_000,lateMs:45_000,fullKind:'ring',
  trials:['overflow','budget','partial','cursor-only','idle','host-clock'],nativeFails:['overflow','budget'],qualifiedTests:['overflow','budget','partial','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('count',7);await g.want('moves',0);await g.want('park',-1);},
  quiet:ringQuiet,ordinaryQuiet:ringQuiet,play:(g,stage)=>g.win(stage),fail:(g,k)=>k==='budget'?g.budget():g.overflow(),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();else if(k==='cursor-only'){await g.press(2);await g.want('moves',0);}await g.want('phase',0);}
 }
];
export function batch189Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch189Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch189Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,!!mode.discoverOnReady||(!!mode.tickQualification&&await g.n('ticks')>0));
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){
  if(mode.progressBeforeWait)await mode.progress(g);
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));if(!mode.progressBeforeWait)await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'partial real action has not finished');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch189Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch189Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');await g.want('stage',index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch189Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt',...(mode.extraNotice?[mode.extraNotice]:[])])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch189Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);assert.equal(save?.best,pts);
 if(mode.fullKind==='klein'){assert.deepEqual(save.moves,[await g.n('steps'),0,0,0,0,0,0,0]);assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);}
 else if(mode.fullKind==='caravan'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);assert.deepEqual(save.moveRecords,[await g.n('moves'),0,0,0,0,0,0,0]);}
 else if(mode.fullKind==='ring'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);assert.deepEqual(save.stars,[await g.n('stars'),0,0,0,0,0,0,0]);assert.deepEqual(save.chains,[await g.n('maxchain'),0,0,0,0,0,0,0]);}
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch189Full(mode,g,host,1);assert.deepEqual(await record(),save);
 await proof('actual-full-cabinet-resume');
}
