export const batch197NaturalSeeds=Object.freeze({"yard/pocket-bit-signal-survey":{"0":317342,"1":1887543,"2":86888,"3":1333697,"4":102042,"5":365579,"6":304348,"7":388741},"yard/pocket-specimen-hoist-workshop":{"0":45878,"1":26159,"2":25128,"3":361777,"4":1016050,"5":610059,"6":396356,"7":323245}});
import assert from 'node:assert/strict';
import {bitAnswer,bitDigit,bitKeys,bitSolve} from './bit-signal-survey-rush-driver.mjs';
import {unpackDiceAttrs,oracleDice,planDice,pickCommands,destinationCommands,diceCommands,assertDice} from './dice-archive-driver.mjs';
import {hoistDriver} from './specimen-hoist-driver.mjs';
import {fields,choose,route,makeSurveyDriver} from './star-assembly-driver.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true,keys,cut:'cut'});
function readers(o,tag){
 const read=k=>o.host.getAttribute('data-'+tag+'-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 async function tap(k){const off=await o.hold(k);await off();}
 return {read,n,want,tap};
}
function bit(o){
 const {read,n,want,tap}=readers(o,'bit');
 async function press(k){await tap(k);await o.advance(70);}
 async function reading(wrong=false){
  for(let i=0;i<4;i++){
   await o.reach(async()=>await n('ready')===1&&await n('x')<=84,'real moving bit read window');
   const truth=bitDigit(bitAnswer(await n('op'),await n('lhs'),await n('rhs')),await n('pos'));
   let lane=await n('top')===truth?0:1;if(wrong)lane=1-lane;
   if(await n('lane')!==lane)await press(lane?8:4);
   if(await n('ready')&&await n('x')<=90){await press(16);return;}
  }
  throw Error('physical read window missed');
 }
 async function win(){
  await bitSolve({read:n,tap:press,advance:()=>o.advance(100)});await want('phase',1);await want('reads',await n('mode')?10:5);
 }
 async function lose(k='wrong'){
  if(k==='empty'){
   for(let i=0;i<3&&!await n('phase');i++){await o.reach(async()=>!await n('ready'),'empty physical read');await press(16);}
   await want('energy',0);await want('reason',2);
  }else{await reading(true);await want('reason',1);}
  await want('phase',2);
 }
 async function partial(){await reading();await want('reads',1);await want('phase',0);}
 return {read,n,want,press,win,lose,partial,parameters:s=>want('stage',(s+2)&7)};
}
function dice(o){
 const {read,n,want,tap}=readers(o,'dice');
 const snapshot=()=>o.host.evaluate(el=>Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-dice-')).map(a=>[a.name.slice(10),a.value]))).then(unpackDiceAttrs);
 async function advanceTo(goal){for(let i=0;i<1500;i++){const t=await n('ticks');if(t===goal)return;assert(t<goal&&!await n('phase'),'exact native dice frame '+t+'/'+goal);await o.advance(Math.max(17,Math.min(1400,120*(goal-t-1))));}throw Error('no dice clock progress');}
 async function step(k){
  const before=await snapshot();assert.equal(before.phase,0);
  if(k)await tap(k);await advanceTo(before.ticks+1);
  const after=await snapshot();assert.deepEqual(after,oracleDice(before,k),'true native dice transfer/input '+k);assertDice(after,assert);return after;
 }
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);}else await step(k);}
 async function stream(seq){for(const key of seq)await step(key);return snapshot();}
 async function pick(src,pos){return stream(pickCommands(await snapshot(),src,pos).seq);}
 async function destination(dst,place=true){return stream(destinationCommands(await snapshot(),dst,place).seq);}
 async function transfer(moves){return stream(diceCommands(await snapshot(),moves).seq);}
 async function win(){const s=await snapshot(),p=planDice(s);assert(p.moves?.length);const f=await transfer(p.moves);assert.equal(f.phase,1);assert.equal(f.archives,2);assert.equal(f.active,0);assert(f.score>0);}
 async function lose(){await transfer([[2,1,0],[3,0,0],[0,0,3]]);while(!await n('phase')){const s=await snapshot(),from=s.piles[3].length?3:4;await transfer([[from,0,from===3?4:3]]);}await want('phase',2);await want('reason',2);await want('moves',14);assert(await n('legal')>0);}
 async function partial(){await pick(2,1);await want('load',2);await want('started',1);await want('moves',0);}
 return {read,n,want,press,step,snapshot,pick,destination,transfer,win,lose,partial};
}
function hoist(o){
 const {read,n,want,tap}=readers(o,'hoist'),d=hoistDriver(o.page,o.host,{touch:o.touch});
 async function press(k){await d.action(k);}
 async function win(stage){const trial=!!await n('trial'),which=trial?0:stage;return d.win(which,await n('variant'),trial);}
 async function lose(k='pulls'){return d.loss(0,await n('variant'),true,{exhaust:k==='effort'});}
 async function partial(){await d.play([[16,1]]);await want('starts',1);await want('phase',0);}
 return {...d,read,n,want,press,win,lose,partial,parameters:s=>want('variant',(s+2)&7)};
}
function survey(o){
 const {read,n,want,tap}=readers(o,'survey');
 const probe=()=>o.host.evaluate((el,f)=>Object.fromEntries(f.map(k=>[k,Number(el.getAttribute('data-survey-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
 async function tick(held=0,edge=0){
  const off=held?await o.hold(held):null;
  try{if(edge)await tap(edge);const before=await probe();for(let j=0;j<5;j++){await o.advance(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase||s.stage!==before.stage){assert(s.age<=before.age+1||s.stage!==before.stage);return s;}}return probe();}
  finally{if(off)await off();}
 }
 const d=makeSurveyDriver(probe,tick);
 const oneDelivery=()=>d.wait(q=>q.own>=1,800,q=>choose(q,{ignorePause:true}));
 async function safe(delivery=true){await d.mark();if(delivery)await oneDelivery();await d.dock();await want('phase',0);}
 async function win(){const s=await d.finish();assert.equal(s.phase,1);assert(s.own>=s.quota&&s.marks>=s.marksNeed&&s.pauses>=s.pauseNeed);}
 async function lose(k='missed'){
  if(k==='noise'){await safe();await d.wait(s=>s.assembly===s.assemblyGoal,1000);const s=await tick(0,32);assert(s.pauseTicks>0);await d.wait(q=>!q.pauseTicks,80);await d.wait(q=>q.px===11&&q.py===3,200,q=>[route(q,{x:11,y:3},false),0]);await d.wait(q=>q.phase===2,700);await want('reason',1);await want('integrity',0);}
  else{await d.wait(q=>q.phase===2,700);await want('reason',2);await want('marks',0);}
  await want('phase',2);
 }
 async function press(k){await tap(k);await o.advance(68);}
 return {...d,read,n,want,press,tick,probe,win,lose,safe,partial:()=>safe(false),waitMs:o.advance};
}
export const batch197Modes=[
 {...basic('bit-signal-survey','bit'),id:'yard/pocket-bit-signal-survey',type:'bitsignal',titleName:'BitWars (rules reference)',author:'Zachariah Falgout (RetrobitCoder)',titleDisplay:'Bit Signal Survey',driver:bit,save:'learning-rogue:bit-signal-survey:v1',keys:bitKeys,seeded:true,shortMs:18_000,lateMs:46_000,fullKind:'bit',discoverOnReady:true,progressBeforeWait:true,
  trials:['wrong','empty','partial','hint','directions','host-clock'],nativeFails:['wrong','empty'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('mode',0);await g.want('reads',0);await g.want('energy',3);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},
  play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();else if(k==='hint'){await g.press(32);await g.want('hint',1);await g.want('reads',0);}else if(k==='directions'){await g.press(8);await g.want('lane',1);await g.want('reads',0);}await g.want('phase',0);}
 },
 {...basic('dice-stack-archive','dice'),id:'lab/pocket-dice-stack-archive',type:'dicearchive',titleName:'Dice Solitaire (rules reference)',author:'zerkerX',titleDisplay:'Dice Stack Archive',driver:dice,save:'learning-rogue:dice-stack-archive:v1',shortMs:45_000,lateMs:49_000,fullKind:'dice',
  trials:['budget','partial','cancel','mismatch','idle','host-clock'],nativeFails:['budget'],qualifiedTests:['budget','partial','cancel','mismatch','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('level',0);await g.want('moves',0);await g.want('started',0);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},
  play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();else if(k==='cancel'){await g.partial();await g.press(32);await g.want('load',0);await g.want('cancels',1);}else if(k==='mismatch'){await g.partial();await g.destination(1);await g.want('badmismatch',1);}await g.want('moves',0);await g.want('phase',0);}
 },
 {...basic('specimen-hoist-workshop','hoist'),id:'yard/pocket-specimen-hoist-workshop',type:'specimenhoist',titleName:'Old Miner (rules reference)',author:'Jason Altekruse',titleDisplay:'Specimen Hoist Workshop',driver:hoist,save:'learning-rogue:specimen-hoist-workshop:v1',seeded:true,shortMs:20_000,lateMs:43_000,fullKind:'hoist',
  trials:['pulls','effort','partial','recall-idle','idle','host-clock'],nativeFails:['pulls','effort'],qualifiedTests:['pulls','effort','partial','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('trial',1);await g.want('starts',0);await g.want('qualified',0);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},
  play:(g,s)=>g.win(s),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();else if(k==='recall-idle'){await g.press(32);await g.want('starts',0);}else await g.want('starts',0);await g.want('phase',0);}
 },
 {...basic('star-assembly-survey','survey'),id:'yard/pocket-star-assembly-survey',type:'starassembly',titleName:'ArduSTAR (rules reference)',author:'UtMan88',titleDisplay:'Star Assembly Survey',driver:survey,save:'learning-rogue:star-assembly-survey:v1',shortMs:40_000,lateMs:47_000,fullKind:'survey',discoverOnReady:true,progressBeforeWait:true,
  trials:['missed','noise','mark-safe','delivery-safe','hold-safe','host-clock'],nativeFails:['missed','noise'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('marks',0);await g.want('own',0);},
  quiet:g=>g.want('host',1),ordinaryQuiet:g=>g.want('host',1),play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
  lateHold:async g=>{await g.safe();await g.waitMs(47_000);await g.want('phase',0);},
  negative:async(g,k)=>{await g.safe(k==='delivery-safe');await g.want('phase',0);}
 }
];
export function batch197Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch197Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch197Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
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
export async function assertBatch197Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}

export async function enterBatch197Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene',mode.fullKind==='bit'?'select':'levels');
 const field=mode.fullKind==='bit'?'choice':mode.fullKind==='hoist'?'selected':'stage';
 for(let i=0;i<8&&await g.n(field)!==index;i++)await g.press(2);await g.want(field,index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch197Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch197Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const zeros=[0,0,0,0,0,0,0],save=await record(),pts=await g.n('score');assert(pts>0);
 if(mode.fullKind==='bit'){
  assert.equal(pts,100);assert.equal(save.v,1);assert.deepEqual(save.cleared,[true,false,false,false,false,false,false,false]);assert.deepEqual(save.best,[pts,...zeros]);assert.deepEqual(save.wins,[1,...zeros]);assert.deepEqual(save.losses,[0,...zeros]);assert.equal(save.active,null);
 }else{
  assert.equal(save.open,2);assert.equal(save.best,pts);
  if(mode.fullKind==='dice'){assert.deepEqual(save.records,[await g.n('moves'),...zeros]);assert.equal(save.resume,null);}
  if(mode.fullKind==='hoist'){assert.deepEqual(save.scores,[pts,...zeros]);assert.equal(save.draft,null);}
  if(mode.fullKind==='survey'){assert.deepEqual(save.scores,[pts,...zeros]);assert.deepEqual(save.ticks,[await g.n('age'),...zeros]);}
 }
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch197Full(mode,g,host,1);
 if(mode.fullKind==='hoist')await g.frame(120);
 const after=await record();
 if(mode.fullKind==='bit'){assert.deepEqual({...after,active:null},save);assert.equal(after.active?.stage,1);}
 else if(mode.fullKind==='hoist'){assert.deepEqual({...after,draft:null},save);assert.equal(after.draft?.stage,1);}
 else assert.deepEqual(after,save);
 await proof('actual-full-cabinet-resume');
}
