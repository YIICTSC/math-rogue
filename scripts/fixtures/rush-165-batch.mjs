import assert from 'node:assert/strict';
import {prismDriver,prismKeys,prismSave} from './prism-ball-driver.mjs';
import {blocksDriver,blocksKeys,blocksSave} from './newblocks-atelier-rows-driver.mjs';
import {fields,steerSeed} from './seed-train-observatory-driver.mjs';
import {keywayDriver,keywayKeys,keywaySave} from './keyway-archive-driver.mjs';
const basic=(slug,tag,title='title')=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="'+title+'"]',audioSilent:true});
const seedKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const seedSave='learning-rogue:seed-train-observatory:v1';
function byKey(o,keys){return {...o,hold:k=>{const mask=Number(Object.keys(keys).find(n=>keys[n]===k));assert(mask,'real physical key '+k);return o.hold(mask);}};}
const prism=o=>prismDriver(byKey(o,prismKeys)),keyway=o=>keywayDriver(byKey(o,keywayKeys));
function blocks(o){const d=blocksDriver(o),read=k=>d.value(k==='phase'?'status':k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'blocks '+k+'='+v);
 async function wholeRows(){for(let i=0;i<25;i++)await d.drop(i%5,[8,16,32][i%3]);await want('lines',5);await want('score',125);await want('phase',0);assert.equal(await d.value('grid'),'0'.repeat(50));}
 async function safeColumn(){const gap=await n('gap'),danger=await n('danger'),x=await n('x'),cells=String(await read('grid')).split('').map(Number);
  const height=col=>{for(let y=0;y<10;y++)if(cells[y*5+col])return 10-y;return 0;};
  const cols=[0,1,2,3,4].filter(k=>k!==gap&&k!==danger);cols.sort((a,b)=>height(a)-height(b)||Math.abs(x-a)-Math.abs(x-b)||a-b);assert(cols.length);return cols[0];
 }
 async function lateSafe(ms){const target=Math.ceil(ms*60/1000);let previous=-1;
  while(await n('age')<target){await want('phase',0);const placed=await n('placed');if(placed!==previous){await d.moveTo(await safeColumn());previous=placed;}
   await o.advance(Math.min(250,Math.max(17,(target-await n('age'))*1000/60)));}await want('phase',0);
 }
 async function qualify(){const x=await n('x');await d.moveTo(x===4?3:x+1);await d.moveTo(await safeColumn());}
 async function lateWin(){await want('phase',0);
  // A genuine tall column can obstruct side movement below row zero.
  // Finish the current safely steered tile, then cross at the new spawn.
  if(await n('y')>0){
   const column=await n('x');assert.notEqual(column,await n('gap'));assert.notEqual(column,await n('danger'));assert(await n('ghost')>0);
   await d.drop(column,8);await want('phase',0);await want('y',0);
  }
  await d.win();
 }
 return {...d,read,n,want,wholeRows,safeColumn,lateSafe,qualify,lateWin};
}
function heldControls(o,keys,tag){
 let current=0,cdp,points=new Map();
 async function point(bit){const cached=points.get(bit);if(cached)return cached;
  const node=o.host.locator('[data-'+tag+'-control="'+bit+'"]'),r=await node.boundingBox();
  assert(r&&r.width>=43.9&&r.height>=43.9,'real touch has full 44px target');
  assert(await node.evaluate(e=>{const q=e.getBoundingClientRect();return e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2));}),'actual key reachable');
  const p={x:r.x+r.width/2,y:r.y+r.height/2,id:bit};points.set(bit,p);return p;
 }
 async function set(mask){
  if(mask===current)return;const bits=Object.keys(keys).map(Number),off=bits.filter(b=>(current&b)&&!(mask&b)),on=bits.filter(b=>(mask&b)&&!(current&b));
  if(o.touch){cdp??=await o.page.context().newCDPSession(o.page);if(off.length){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:mask?await Promise.all(off.map(point)):[]});for(const bit of off)points.delete(bit);}
   if(on.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(on.map(point))});}
  else{for(const b of off)await o.page.keyboard.up(keys[b]);for(const b of on)await o.page.keyboard.down(keys[b]);}
  current=mask;
 }
 return {set};
}
function seed(o){
 const raw=k=>o.host.getAttribute('data-seed-'+k),read=async k=>{if(k==='scene'){const x=await raw('scene');return x==='menu'?'title':x;}if(k==='phase'){const v=Number(await raw('status'));return String(v===2&&Number(await raw('reason'))===2?3:v);}if(k==='cut')return String(Number(await raw('reason'))===2?1:0);return raw(k);};
 const n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'seed '+k+'='+v);
 const state=async()=>JSON.parse(await raw('state')),keys=heldControls(o,seedKeys,'seed');
 async function step(mask){const old=await n('clock');await keys.set(mask);await o.advance(16);for(let i=0;i<25&&await n('clock')===old;i++)await o.advance(1);const tick=await n('clock');assert(tick===old+1||await n('phase')!==0,'native tick '+old+'→'+tick);}
 async function press(k){const r=await o.hold(k);try{await o.advance(34);}finally{await r();}await o.advance(34);}
 async function launch(){await want('started',0);await step(16);await want('started',1);}
 async function drive(kind='win'){
  try{await launch();
   for(let i=0;i<3000&&await n('phase')===0;i++){let s=await state();const mask=kind==='win'||kind==='partial-loss'&&s[6]===0?steerSeed(k=>s[k]):0;await step(mask);}
   await want('phase',kind==='win'?1:2);
   if(kind==='win'){await want('remaining',0);assert(await n('collected')>0);}
   else{await want('reason',1);await want('lives',0);if(kind==='partial-loss')assert(await n('collected')>=1);}
  }finally{await keys.set(0);}
 }
 return {read,n,want,press,drive,advance:o.advance};
}
const hosted=async g=>{await g.want('left',-1);await g.want('untimed',1);};
export const batch165Modes=[
 {...basic('prism-ball-lab','prism'),id:'lab/pocket-prism-ball-lab',type:'prismball',titleName:'Diamonds',author:'RedBug / kyuranGames',titleDisplay:'Diamonds: Prism Ball Lab',keys:prismKeys,driver:prism,save:prismSave,cut:'cut',discoverOnReady:true,shortMs:25_000,lateMs:48_000,fullKind:'prism',
  trials:['idle','b-only','up-only','partial-loss','left-loss','host-clock'],nativeFails:['partial-loss','left-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('cleared',0);assert(await g.n('remaining')>0);},
  quiet:hosted,ordinaryQuiet:hosted,lateHold:g=>g.waitTicks(1200),
  play:g=>g.win(),fail:async(g,t)=>{if(t==='partial-loss'){await g.partial();await g.want('phase',0);}await g.lose();},progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='b-only')await g.press(32);else if(k==='up-only')await g.press(4);await g.want('phase',0);await g.want('cleared',0);}
 },
 {...basic('newblocks-atelier-rows','blocks'),id:'lab/pocket-newblocks-atelier-rows',type:'newblocks',titleName:'NewBlocksOnTheKid',author:'Kevin Bates',titleDisplay:'New Blocks: Atelier Rows',keys:blocksKeys,driver:blocks,save:blocksSave,cut:'cut',shortMs:18_000,lateMs:43_500,fullKind:'blocks',fullPhase:0,
  trials:['topout-a','topout-b','topout-down','safe-drop','safe-steer','host-clock'],nativeFails:['topout-a','topout-b','topout-down'],qualifiedTests:['topout-a','topout-b','topout-down','safe-drop','safe-steer','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('placed',0);await g.want('lines',0);},
  quiet:hosted,ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},lateHold:g=>g.lateSafe(43500),lateWin:g=>g.lateWin(),
  play:(g,i)=>i===8?g.win():g.wholeRows(),
  fail:async(g,t)=>{const btn=t==='topout-b'?32:t==='topout-down'?8:16;await g.drop(await g.n('danger'),btn);await g.want('phase',2);},
  progress:g=>g.press(4),
  negative:async(g,k)=>{if(k==='safe-drop'){await g.drop(await g.safeColumn(),8);await g.want('lines',0);}else await g.qualify();await g.lateSafe(16500);await g.want('phase',0);},
  clockPlay:async g=>{await g.qualify();await g.lateSafe(16500);await g.want('phase',0);}
 },
 {...basic('seed-train-observatory','seed','menu'),id:'yard/pocket-seed-train-observatory',type:'seedtrain',titleName:'Millipe',author:'Thomas Buckland (Dreamer2345)',titleDisplay:'Millipe: Seed-Train Observatory',keys:seedKeys,driver:seed,save:seedSave,cut:'cut',shortMs:24_000,lateMs:45_500,fullKind:'seed',
  trials:['idle','b-only','started-idle','partial-loss','direction-only','host-clock'],nativeFails:['started-idle','partial-loss'],qualifiedTests:['started-idle','partial-loss'],
  ready:async g=>{await g.want('phase',0);await g.want('started',0);await g.want('collected',0);},
  quiet:async g=>{await g.want('started',0);await g.want('phase',0);},ordinaryQuiet:async g=>{await g.want('started',0);await g.want('phase',0);},
  play:g=>g.drive(),fail:(g,t='partial-loss')=>g.drive(t),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='b-only')await g.press(32);else if(k==='direction-only')await g.press(4);await g.want('started',0);await g.want('phase',0);}
 },
 {...basic('keyway-archive','keyway'),id:'lab/pocket-keyway-archive',type:'keyway',titleName:'TheCrawl',author:'Andy Latham',titleDisplay:'The Crawl: Keyway Archive',keys:keywayKeys,driver:keyway,save:keywaySave,cut:'cut',discoverOnReady:true,shortMs:20_000,lateMs:46_000,fullKind:'keyway',
  trials:['map-only','jump-only','partial','revisit','wrong-door','host-clock'],nativeFails:['wrong-door'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('room',0);await g.want('inventory',0);await g.want('picked',0);},
  quiet:hosted,ordinaryQuiet:hosted,play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='map-only'){await g.press(32);await g.want('map',1);await g.press(32);await g.want('map',0);}else if(k==='jump-only'){await g.press(16);await g.want('room',0);}else if(k==='partial'||k==='revisit'){await g.shortPrepare(k==='revisit');await g.want('room',0);assert(await g.n('picked')>0);await g.want('phase',0);}await g.want('phase',0);}
 }
];
export function batch165Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch165Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes any complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only this cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch165Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);await noScore(record,saved,mode,reach,!!mode.discoverOnReady);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine short clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){if(mode.clockPlay)await mode.clockPlay(g);else{const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);}await g.want('phase',0);assert.equal((await state()).tag,'play');}
 else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch165Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch165Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 if(mode.fullKind==='seed'){if(index)await g.press(2);await g.want('selected',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);await g.want('started',0);return;}
 await g.press(16);
 if(mode.fullKind==='blocks'){await g.want('scene','field');await g.want('phase',0);return;}
 await g.want('scene','levels');await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch165Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch165Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.fullPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);
 if(mode.fullKind==='blocks'){assert.equal(save?.best,pts);assert.equal(save?.bestLines,5);assert.equal(save?.bestPlaced,25);assert.equal(save?.runs,1);assert.ok(save?.run);}
 else{assert.equal(save?.open,2);if(mode.fullKind==='seed')assert.equal(save?.best?.[0],pts);else if(mode.fullKind==='prism')assert.deepEqual(save,{open:2,best:pts,cleared:[0]});else assert.deepEqual(save,{open:2,best:pts});}
 await reach(async()=>(await saved())?.best===pts,'real full clear or endless row milestone updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');
 if(mode.fullKind==='blocks'){await g.want('resume',1);await enterBatch165Full(mode,g,host,0);await g.want('placed',25);await g.want('lines',5);await g.want('score',pts);assert.equal(await g.read('grid'),'0'.repeat(50));const restored=await record();assert.equal(restored.best,pts);assert.equal(restored.bestLines,5);assert.equal(restored.runs,1);}
 else{await g.want('open',2);await enterBatch165Full(mode,g,host,1);assert.deepEqual(await record(),save);}
 await proof('actual-full-cabinet-resume');
}