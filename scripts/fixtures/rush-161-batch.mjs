import assert from 'node:assert/strict';
import {boards,shortRoutes,pipeDriver,pipeSave,pipeKeys} from './pipes-starlight-conduit-driver.mjs';
import {fields,planFlight} from './lift-pulse-relay-driver.mjs';
import {nightlightDriver,nightlightSave,nightlightKeys} from './nightlight-inspection-driver.mjs';
import {driftDriver,driftSave,driftKeys,routes} from './crystal-drift-driver.mjs';
const basic=(slug,tag,title='title')=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="'+title+'"]',audioSilent:true});
const relayKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const relaySave='learning-rogue:lift-pulse-relay:v1';
function pipe(o){
 const d=pipeDriver(o),read=k=>d.value(k==='phase'?'status':k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'pipe '+k+'='+v);
 return {...d,read,n,want};
}
function byKey(o,keys){
 return {...o,hold:k=>{const mask=Number(Object.keys(keys).find(n=>keys[n]===k));assert(mask,'real physical '+k);return o.hold(mask);}};
}
function night(o){return nightlightDriver(byKey(o,nightlightKeys));}
function drift(o){return driftDriver(byKey(o,driftKeys));}
function relay(o){
 const raw=k=>o.host.getAttribute('data-relay-'+k),read=async k=>{
  if(k==='scene'){const s=await raw('scene');return s==='menu'?'title':s;}
  if(k==='phase'){const s=Number(await raw('status'));return String(s===2&&Number(await raw('reason'))===4?3:s);}
  if(k==='cut')return String(Number(await raw('reason'))===4?1:0);
  return raw(k);
 };
 const n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'relay '+k+'='+v);
 const snap=()=>o.host.evaluate((el,names)=>names.map(k=>Number(el.getAttribute('data-relay-'+k))),fields);
 let release=null;
 async function set(mask){if(mask&&!release)release=await o.hold(16);else if(!mask&&release){await release();release=null;}}
 async function step(mask){const clock=await n('clock');await set(mask);await o.advance(16);
  for(let a=0;a<25&&await n('clock')===clock;a++)await o.advance(1);
  const actual=await n('clock');assert(actual===clock+1||await n('phase')!==0,'one real native frame '+clock+'→'+actual);
 }
 async function press(k){const r=await o.hold(k);try{await o.advance(34);}finally{await r();}await o.advance(34);}
 async function launch(){await want('started',0);await step(16);await want('started',1);}
 async function drive(kind='win'){try{
  await launch();
  if(kind==='floor'||kind==='ceiling'){for(let i=0;i<360&&await n('phase')===0;i++)await step(kind==='floor'?0:i%2?16:0);}
  else for(let lap=0;lap<18&&await n('phase')===0;lap++){const a=await snap(),seq=planFlight(i=>a[i],{miss:kind==='miss'});assert(seq.length,'actual trajectory plan');for(const key of seq){if(await n('phase'))break;await step(key);}}
  await want('phase',kind==='win'?1:2);
  if(kind!=='win')await want('reason',kind==='miss'?1:kind==='floor'?3:2);
 }finally{await set(0);}}
 return {raw,read,n,want,drive,press,advance:o.advance};
}
const hosted=async g=>{await g.want('left',-1);await g.want('untimed',1);};
export const batch161Modes=[
 {...basic('pipes-starlight-conduit','pipe'),id:'lab/pocket-pipes-starlight-conduit',type:'pipestarlight',titleName:'Pipes',author:'Simon Holmes (Press Play On Tape)',titleDisplay:'Pipes: Starlight Conduit',keys:pipeKeys,driver:pipe,save:pipeSave,cut:'cut',shortMs:20_000,lateMs:45_000,fullKind:'pipes',
  trials:['cursor-only','endpoint-only','partial','erase','three-faults','host-clock'],nativeFails:['three-faults'],qualifiedTests:['partial','erase','three-faults'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('connected',0);await g.want('laid',0);},
  quiet:hosted,ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},
  play:async(g,i)=>g.solve(i===8?shortRoutes(await g.n('variant')):boards[i].routes),fail:async g=>g.fail(await g.n('variant')),progress:g=>g.press(2),
  negative:async(g,k)=>{const a=shortRoutes(await g.n('variant'))[0];
   if(k==='cursor-only')await g.moveTo(a[0]);
   else if(k==='endpoint-only'){await g.select(a[0]);await g.want('laid',0);}
   else if(k==='partial'){await g.route(a);await g.want('connected',1);}
   else if(k==='erase'){const original=await g.read('owner'),links=await g.read('links');await g.route(a,3);await g.want('laid',2);await g.press(32);await g.want('active',0);await g.want('connected',0);assert.equal(await g.read('owner'),original,'B really erases the active path');assert.equal(await g.read('links'),links);}
   await g.want('phase',0);}
 },
 {...basic('lift-pulse-relay','relay','menu'),id:'gym/pocket-lift-pulse-relay',type:'liftpulse',titleName:'Almost Pong',author:'jaguile6',titleDisplay:'Lift Pulse Relay',keys:relayKeys,driver:relay,save:relaySave,cut:'cut',shortMs:20_000,lateMs:45_500,fullKind:'relay',
  trials:['idle','b-only','floor','ceiling','miss','host-clock'],nativeFails:['floor','ceiling','miss'],qualifiedTests:['floor','ceiling','miss'],
  ready:async g=>{await g.want('phase',0);await g.want('started',0);await g.want('contacts',0);await g.want('goal',4);},
  quiet:async g=>{await g.want('phase',0);await g.want('started',0);},ordinaryQuiet:async g=>{await g.want('phase',0);await g.want('started',0);},
  play:g=>g.drive(),fail:(g,test='miss')=>g.drive(test),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='b-only')await g.press(32);await g.want('started',0);await g.want('phase',0);}
 },
 {...basic('nightlight-inspection','nightlight'),id:'lab/pocket-nightlight-inspection',type:'nightlight',titleName:'Lite Out',author:'Kevin/KMK (kmkroski)',titleDisplay:'Nightlight Inspection',keys:nightlightKeys,driver:night,save:nightlightSave,cut:'cut',discoverOnReady:true,shortMs:20_000,lateMs:46_000,fullKind:'night',
  trials:['cursor-only','preview','partial','idle','budget','host-clock'],nativeFails:['budget'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('moves',0);await g.want('board',7408378);},
  quiet:hosted,ordinaryQuiet:hosted,
  play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='cursor-only')await g.press(2);else if(k==='preview'){const b=await g.n('board');await g.press(32);await g.want('board',b);await g.want('moves',0);}else if(k==='partial'){await g.partial(1);await g.want('moves',1);}await g.want('phase',0);}
 },
 {...basic('crystal-drift','drift'),id:'lab/pocket-crystal-drift',type:'crystaldrift',titleName:'Tiny Dash',author:'Frank van de Ven',titleDisplay:'Crystal Drift Survey',keys:driftKeys,driver:drift,save:driftSave,cut:'cut',discoverOnReady:true,shortMs:20_000,lateMs:47_520,fullKind:'drift',
  trials:['idle','a-only','rock','crystal','crawler','host-clock'],nativeFails:['rock','crystal','crawler'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('goal',4);await g.want('collected',0);await g.want('moves',0);const rem=(await g.n('ticks'))%24;if(rem>3)await g.waitTicks(24-rem);},
  quiet:hosted,ordinaryQuiet:hosted,lateHold:g=>g.waitTicks(216),
  play:(g,i)=>g.win(i),fail:async(g,test)=>{if(test==='rock'){await g.route(routes[8].rockLoss);await g.want('phase',2);await g.want('reason',1);}else if(test==='crawler')await g.lose(2);else await g.lose(1);},progress:g=>g.press(16),
  negative:async(g,k)=>{if(k==='a-only')await g.press(16);await g.want('phase',0);await g.want('collected',0);}
 }
];
export function batch161Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch161Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes any complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only this cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch161Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);await noScore(record,saved,mode,reach,!!mode.discoverOnReady);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine short clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');}
 else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch161Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch161Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 if(mode.fullKind==='relay'){if(index)await g.press(2);await g.want('selected',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);await g.want('started',0);return;}
 await g.press(16);
 if(mode.fullKind==='pipes'){await g.want('scene','select');if(index)await g.press(2);await g.want('selected',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);return;}
 await g.want('scene','levels');await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch161Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch161Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);
 if(mode.fullKind==='relay')assert.equal(save?.best?.[0],pts);
 else if(mode.fullKind==='pipes'){assert.equal(save?.scores?.[0],pts);assert.equal(save?.best,pts);assert.equal(save?.draft,null);}
 else if(mode.fullKind==='night'){assert.equal(save?.best,pts);assert.equal(save?.serial,1);}
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);
 await enterBatch161Full(mode,g,host,1);
 if(mode.fullKind==='night'){assert.deepEqual(await record(),{...save,serial:save.serial+1});await g.want('seed',save.serial+1);}
 else assert.deepEqual(await record(),save);await proof('actual-full-cabinet-resume');
}