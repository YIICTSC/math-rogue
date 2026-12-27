export const batch193NaturalSeeds=Object.freeze({"lab/pocket-dividing-pond-lab":{"0":135278,"1":11391,"2":140144,"3":1436337,"4":213938,"5":1508923,"6":14540,"7":46757},"yard/pocket-five-path-blockade":{"0":105782,"1":54935,"2":194800,"3":1490625,"4":906962,"5":825315,"6":115020,"7":350293}});

import assert from 'node:assert/strict';
import {planPond} from './dividing-pond-reference.mjs';
import {fivePathDriver,fivePathSave,fivePathKeys} from './five-path-blockade-rush-driver.mjs';
import {unpackCarryAttrs,planStairs,assertCarryGeometry} from './stair-carry-driver.mjs';
import {fields,projectedOffset,makeWindDriver} from './wind-sway-driver.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true,keys,cut:'cut',shortMs:24_000});
function readers(o,tag){
 const read=k=>o.host.getAttribute('data-'+tag+'-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 async function tap(k){const off=await o.hold(k);await off();}
 return {read,n,want,tap};
}
function pond(o){
 const {read,n,want,tap}=readers(o,'pond');
 async function frames(count){const age=await n('age'),end=age+count;if(count>3)await o.advance(Math.max(0,Math.floor(count*1000/60)-35));for(let i=0;i<1000&&await n('age')<end&&!await n('phase');i++)await o.advance(1);const a=await n('age');assert(a===end||await n('phase')&&a<=end,'real native pond frames '+a+'/'+end);}
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(32);}else{const off=await o.hold(k);try{await frames(1);}finally{await off();}await frames(1);}}
 async function perform(commands){let held=0,off=null;try{for(const [mask,count] of commands){if(await n('phase'))break;if(mask!==held){if(off)await off();off=null;held=mask;if(mask)off=await o.hold(mask);}await frames(count);}}finally{if(off)await off();}}
 async function plan(opts){const elapsed=await n('age'),r=planPond(await n('trial'),await n('stage'),await n('variant'),{...opts,late:elapsed}),cmd=r.commands.map(x=>[...x]);if(elapsed){assert.equal(cmd[0][0],0);cmd[0][1]-=elapsed;assert(cmd[0][1]>=0);if(!cmd[0][1])cmd.shift();}return {r,cmd};}
 async function win(){const {r,cmd}=await plan({});await perform(cmd);await want('phase',1);await want('filled',r.filled);await want('closed',r.closed);await want('score',r.score);}
 async function lose(kind='collision'){const {cmd}=await plan({lose:kind!=='markers',exhaust:kind==='markers'});await perform(cmd);await want('phase',2);await want('reason',kind==='markers'?2:1);await want('miss',kind==='markers'?0:3);}
 async function partial(){const {cmd}=await plan({});const end=cmd.findIndex(x=>x[0]===16);assert(end>=0);await perform(cmd.slice(0,end+1));await want('starts',1);await want('phase',0);}
 return {read,n,want,press,frames,perform,win,lose,partial,parameters:s=>want('variant',(s+2)&7)};
}
function five(o){
 const raw=fivePathDriver({...o,tap:async k=>{const off=await o.hold(k);await off();await o.advance(70);}});
 const full=[0,2,[1,2,4],1,[2,4],1,[3,0,4],3];
 async function win(stage){if(await raw.n('mode')===0)return raw.win();const path=full[stage];for(const src of Array.isArray(path)?path:[path]){await raw.slide(src);await raw.cpu();}await raw.want('phase',1);await raw.want('legal',0);}
 async function partial(){let holder;for(let s=0;s<5;s++){await raw.cursor(s);const board=await raw.read('board'),hole=await raw.n('hole');if(+board[s]===1&&s!==hole){await raw.press(16);if(await raw.n('selected')===s){holder=s;break;}}}assert(holder!==undefined,'actual legal stone selection');await raw.want('moves',0);}
 return {...raw,win,partial,parameters:s=>raw.want('stage',(s+2)&7)};
}
function carry(o){
 const {read,n,want,tap}=readers(o,'carry');
 const snapshot=()=>o.host.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('carry')).map(([k,v])=>[k.slice(5).toLowerCase(),v]))).then(unpackCarryAttrs);
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);return;}const before=await n('ticks');await tap(k);for(let i=0;i<40&&await n('ticks')===before&&!await n('phase');i++)await o.advance(17);await want('ticks',before+1);}
 async function win(){const s=await snapshot(),plan=planStairs(s);assert(plan.inputs?.length);for(const k of plan.inputs)await press(k);await want('phase',1);const after=await snapshot();assert.equal(after.x,after.exit);assert(after.places>0&&after.climbs>0);assertCarryGeometry(after,assert);}
 async function lose(){for(let i=0;i<await n('limit')&&!await n('phase');i++)await press(8);await want('phase',2);await want('reason',1);await want('moves',await n('limit'));}
 async function partial(){await press(16);await want('held',1);await want('lifts',1);await want('phase',0);}
 return {read,n,want,press,snapshot,win,lose,partial};
}
function wind(o){
 const {read,n,want,tap}=readers(o,'wind');
 const probe=()=>o.host.evaluate((el,f)=>Object.fromEntries(f.map(k=>[k,Number(el.getAttribute('data-wind-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
 async function tick(_held=0,edge=0){if(edge)await tap(edge);const before=await probe();for(let j=0;j<5;j++){await o.advance(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase||s.stage!==before.stage){assert(s.age<=before.age+1||s.stage!==before.stage);return s;}}return probe();}
 const d=makeWindDriver(probe,tick);
 async function press(k){await tap(k);await o.advance(68);}
 async function win(){const s=await d.finish();assert.equal(s.phase,1);assert.equal(s.station,s.stations);assert(s.placed>=6&&s.quality>0);}
 async function lose(kind='miss'){for(let i=0;i<3;i++){const s=await d.read();if(s.phase)break;if(kind==='miss'){await d.wait(q=>!q.fall&&Math.abs(projectedOffset(q))>32);await tick(16,16);await d.wait(q=>!q.fall||q.phase);}else await d.drop(kind==='tilt'?11:i%2?-8:8,1);}await want('phase',2);await want('reason',kind==='miss'?1:kind==='tilt'?2:3);}
 async function partial(){const s=await d.drop();assert.equal(s.after.level,1);await want('phase',0);}
 return {...d,read,n,want,press,tick,probe,win,lose,partial};
}
export const batch193Modes=[
 {...basic('dividing-pond-lab','pond'),id:'lab/pocket-dividing-pond-lab',type:'dividingpond',titleName:'Jezz Ball (rules reference)',author:'Thomas Pietrzak / akkera102',titleDisplay:'Dividing Pond Lab',driver:pond,save:'learning-rogue:dividing-pond-lab:v1',seeded:true,shortMs:20_000,lateMs:46_000,fullKind:'pond',progressBeforeWait:true,
  trials:['collision','markers','partial','turn-only','idle','host-clock'],nativeFails:['collision','markers'],qualifiedTests:['collision','markers','partial','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('trial',1);await g.want('starts',0);await g.want('closed',0);await g.want('qualified',0);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();else if(k==='turn-only'){const before=await g.n('orient');await g.press(32);assert.notEqual(await g.n('orient'),before);await g.want('starts',0);}else await g.want('starts',0);await g.want('phase',0);}
 },
 {...basic('five-path-blockade','five'),id:'yard/pocket-five-path-blockade',type:'fivepath',titleName:'PongHauKi (rules reference)',author:'databhor',titleDisplay:'PongHauKi: Five-Path Blockade',driver:five,save:fivePathSave,keys:fivePathKeys,seeded:true,discoverOnReady:true,cutPhase:4,lateMs:46_000,fullKind:'five',
  trials:['native-blockade','select-only','cancel','directions','idle','host-clock'],nativeFails:['native-blockade'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('mode',0);await g.want('moves',0);await g.want('selected',-1);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},play:(g,stage)=>g.win(stage),fail:g=>g.lose(),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='select-only'||k==='cancel'){await g.partial();if(k==='cancel'){await g.press(32);await g.want('selected',-1);}}else if(k==='directions')await g.press(2);await g.want('moves',0);await g.want('phase',0);}
 },
 {...basic('stair-carry-workshop','carry'),id:'lab/pocket-stair-carry-workshop',type:'staircarry',titleName:'Block Dude (rules reference)',author:'Albert Filice',titleDisplay:'Stair Carry Workshop',driver:carry,save:'learning-rogue:stair-carry-workshop:v1',shortMs:36_000,lateMs:43_000,fullKind:'carry',
  trials:['budget','partial','blocked','turn','idle','host-clock'],nativeFails:['budget'],qualifiedTests:['budget','partial','turn','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('moves',0);await g.want('held',0);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();else if(k==='blocked'){await g.press(32);await g.want('moves',0);await g.want('started',0);}else if(k==='turn'){await g.press(8);await g.want('moves',1);}await g.want('phase',0);}
 },
 {...basic('wind-sway-tower-lab','wind'),id:'yard/pocket-wind-sway-tower-lab',type:'windsway',titleName:'ARDUBLOXX (rules reference)',author:'NoobGeek (NoobGeek-Ilia)',titleDisplay:'Wind-Sway Tower Lab',driver:wind,save:'learning-rogue:wind-sway-tower-lab:v1',shortMs:36_000,lateMs:46_000,fullKind:'wind',discoverOnReady:true,progressBeforeWait:true,
  trials:['miss','tilt','capacity','partial','idle','host-clock'],nativeFails:['miss','tilt','capacity'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('placed',0);await g.want('station',0);},
  quiet:g=>g.want('host',1),ordinaryQuiet:g=>g.want('host',1),play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='partial')await g.partial();await g.want('phase',0);}
 }
];
export function batch193Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch193Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch193Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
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
export async function assertBatch193Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}

export async function enterBatch193Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene',mode.fullKind==='five'?'select':'levels');
 if(mode.fullKind==='pond'){
  for(let i=0;i<8&&await g.n('selected')!==index;i++)await g.press(2);await g.want('selected',index);
 }else if(mode.fullKind==='five')await g.want('choice',index);
 else await g.want('stage',index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch193Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch193Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const zeros=[0,0,0,0,0,0,0],save=await record(),pts=await g.n('score');assert(pts>0);
 if(mode.fullKind==='five'){
  assert.equal(save.v,1);assert.deepEqual(save.cleared,[true,false,false,false,false,false,false,false]);
  assert.deepEqual(save.best,[pts,...zeros]);assert.deepEqual(save.wins,[1,...zeros]);assert.deepEqual(save.losses,[0,...zeros]);assert.deepEqual(save.draws,[0,...zeros]);assert.equal(save.active,null);
 }else{
  assert.equal(save?.open,2);assert.equal(save?.best,pts);
  if(mode.fullKind==='pond'){assert.deepEqual(save.scores,[pts,...zeros]);assert.equal(save.draft,null);}
  if(mode.fullKind==='carry')assert.deepEqual(save.records,[await g.n('moves'),...zeros]);
  if(mode.fullKind==='wind'){assert.deepEqual(save.moves,[await g.n('attempts'),...zeros]);assert.deepEqual(save.scores,[pts,...zeros]);}
 }
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch193Full(mode,g,host,1);
 if(mode.fullKind==='pond')await g.frames(120); // real autosave after its documented frame cadence, not a fabricated draft
 const after=await record();
 if(mode.fullKind==='pond'){assert.deepEqual({...after,draft:null},save);assert.equal(after.draft?.stage,1);}
 else if(mode.fullKind==='five'){assert.deepEqual({...after,active:null},save);if(after.active)assert.equal(after.active.stage,1);}
 else assert.deepEqual(after,save);
 await proof('actual-full-cabinet-resume');
}
