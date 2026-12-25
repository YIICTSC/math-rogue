import assert from 'node:assert/strict';
import {dewDriver,dewKeys,dewSave} from './dewdrop-colony-driver.mjs';
import {cityDriver,cityKeys,citySave,basicPlan,fullPlan} from './microcity-campus-grid-driver.mjs';
import {steerLantern} from './lantern-shelter-driver.mjs';
import {seedBounceDriver,seedBounceKeys,seedBounceSave} from './seed-bounce-rescue-driver.mjs';
const basic=(slug,tag,title='title')=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="'+title+'"]',audioSilent:true});
function byKey(o,keys,tag){if(!o.touch)return {...o,hold:k=>{const mask=Number(Object.keys(keys).find(n=>keys[n]===k));assert(mask,'real physical key '+k);return o.hold(mask);}};
 const controls=heldControls(o,keys,tag);let mask=0;
 return {...o,hold:async k=>{const bit=Number(Object.keys(keys).find(n=>keys[n]===k));assert(bit,'real physical key '+k);assert(!(mask&bit),'key already held '+k);mask|=bit;await controls.set(mask);return async()=>{mask&=~bit;await controls.set(mask);};}};}

const dew=o=>dewDriver(byKey(o,dewKeys,'dew'));
function city(o){const d=cityDriver(o),read=k=>d.value(k==='phase'?'status':k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'city '+k+'='+v);
 async function win(){if(await n('stage')===9){await d.win(await n('variant'));return;}
  const stage=await n('stage');await d.plan(fullPlan(stage),stage);for(let i=0;i<5&&await n('phase')===0;i++)await d.year();await want('phase',1);
 }
 return {...d,read,n,want,win};
}
const seedbounce=o=>({...seedBounceDriver(byKey(o,seedBounceKeys,'seed')),hold:o.hold});
const lanternKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const lanternSave='learning-rogue:lantern-shelter:v1';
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

function lantern(o){
 const raw=k=>o.host.getAttribute('data-lantern-'+k),read=async k=>{if(k==='scene'){const x=await raw('scene');return x==='menu'?'title':x;}if(k==='phase'){const v=Number(await raw('status'));return String(v===2&&Number(await raw('reason'))===2?3:v);}if(k==='cut')return String(Number(await raw('reason'))===2?1:0);return raw(k);};
 const n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'lantern '+k+'='+v);
 const state=async()=>JSON.parse(await raw('state')),keys=heldControls(o,lanternKeys,'lantern');
 async function step(mask){const old=await n('clock');await keys.set(mask);await o.advance(16);for(let i=0;i<25&&await n('clock')===old;i++)await o.advance(1);const tick=await n('clock');assert(tick===old+1||await n('phase')!==0,'native tick '+old+'→'+tick);}
 async function press(k){const r=await o.hold(k);try{await o.advance(34);}finally{await r();}await o.advance(34);}
 async function drive(kind='win'){
  try{for(let i=0;i<2500&&await n('phase')===0;i++){const s=await state();const play=kind==='win'||kind==='partial-loss'&&s[10]===0||!s[4];await step(play?steerLantern(k=>s[k],{center:kind!=='win'}):0);}
   await want('phase',kind==='win'?1:2);if(kind==='win'){await want('resolved',await n('total'));assert(await n('living')>=1);}else{await want('reason',1);await want('living',0);if(kind==='partial-loss')assert(await n('purified')>=1);}
  }finally{await keys.set(0);}
 }
 return {read,n,want,press,drive,advance:o.advance};
}
const hosted=async g=>{await g.want('left',-1);await g.want('untimed',1);};
export const batch169Modes=[
 {...basic('dewdrop-colony','dew'),id:'yard/pocket-dewdrop-colony',type:'dewdrop',titleName:'Orbs',author:'Jay Moskowitz (jmosk)',titleDisplay:'Orbs: Dewdrop Colony',keys:dewKeys,driver:dew,save:dewSave,cut:'cut',discoverOnReady:true,shortMs:24_000,lateMs:48_000,fullKind:'dew',
  trials:['direct-loss','partial-loss','a-only','shield-only','emit-only','host-clock'],nativeFails:['direct-loss','partial-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('splits',0);assert(await g.n('mass')>0);},
  quiet:hosted,ordinaryQuiet:hosted,lateHold:async g=>{await g.shield();await g.waitTicks(1200);},
  play:g=>g.win(),fail:async(g,t)=>{if(t==='partial-loss'){await g.partial();await g.want('phase',0);}await g.lose();},progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='a-only'){await g.press(16);await g.want('emitted',0);}await g.shield();if(k==='emit-only')await g.press(16);await g.want('phase',0);},
  clockPlay:async g=>{await g.shield();await g.waitTicks(550);await g.want('phase',0);}
 },
 {...basic('microcity-campus-grid','city'),id:'lab/pocket-microcity-campus-grid',type:'microcity',titleName:'MicroCity',author:'James Howard (jhhoward)',titleDisplay:'MicroCity: Campus Grid',keys:cityKeys,driver:city,save:citySave,cut:'cut',shortMs:24_000,lateMs:43_500,fullKind:'city',
  trials:['school-loss','cursor-only','tool-only','one-wire','ready-idle','host-clock'],nativeFails:['school-loss'],qualifiedTests:['school-loss','one-wire'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',9);await g.want('year',0);await g.want('actions',0);},
  quiet:hosted,ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},
  play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='cursor-only')await g.press(2);else if(k==='tool-only')await g.press(32);else if(k==='one-wire')await g.build(18,0,await g.n('variant'));await g.want('phase',0);await g.want('year',0);}
 },
 {...basic('lantern-shelter','lantern','menu'),id:'yard/pocket-lantern-shelter',type:'lanternshelter',titleName:'Night Raid',author:'Evan Barger',titleDisplay:'Night Raid: Lantern Shelter',keys:lanternKeys,driver:lantern,save:lanternSave,cut:'cut',shortMs:24_000,lateMs:45_500,fullKind:'lantern',
  trials:['idle','b-only','started-idle','partial-loss','direction-only','host-clock'],nativeFails:['started-idle','partial-loss'],qualifiedTests:['started-idle','partial-loss'],
  ready:async g=>{await g.want('phase',0);await g.want('started',0);await g.want('purified',0);},
  quiet:async g=>{await g.want('started',0);await g.want('phase',0);},ordinaryQuiet:async g=>{await g.want('started',0);await g.want('phase',0);},
  play:g=>g.drive(),fail:(g,t='partial-loss')=>g.drive(t),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='b-only')await g.press(32);else if(k==='direction-only')await g.press(4);await g.want('started',0);await g.want('phase',0);}
 },
 {...basic('seed-bounce-rescue','seed'),id:'lab/pocket-seed-bounce-rescue',type:'seedbounce',titleName:'FirePanic',author:'Simon Holmes (Press Play On Tape)',titleDisplay:'Fire Panic: Seed Bounce Rescue',keys:seedBounceKeys,driver:seedbounce,save:seedBounceSave,cut:'cut',discoverOnReady:true,shortMs:16_000,nativeFinite:true,fullKind:'seedbounce',
  trials:['idle','left-loss','right-loss','b-loss','two-drops','partial-loss'],nativeFails:['idle','left-loss','right-loss','b-loss','two-drops','partial-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('delivered',0);},
  quiet:hosted,ordinaryQuiet:hosted,play:g=>g.win(),
  fail:async(g,t='left-loss')=>{if(t==='left-loss')await g.lose();else if(t==='two-drops'){await g.twoDrops();await g.lose();}else if(t==='partial-loss'){await g.relay({stopWhen:async()=>await g.n('hits')>=1});assert(await g.n('hits')>=1);await g.lose();}else {const stop=t==='idle'?null:await g.hold(t==='right-loss'?2:32);try{for(let i=0;i<150&&await g.n('phase')===0;i++)await g.advance(50);}finally{if(stop)await stop();}await g.want('phase',2);}await g.want('misses',3);await g.want('reason',1);},
  progress:g=>g.press(4),negative:async()=>assert.fail('intrinsic bounce failures have real native outcomes')
 }
];
export function batch169Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch169Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes any complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only this cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch169Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);await noScore(record,saved,mode,reach,!!mode.discoverOnReady);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine short clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){if(mode.clockPlay)await mode.clockPlay(g);else{const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);}await g.want('phase',0);assert.equal((await state()).tag,'play');}
 else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch169Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}

export async function enterBatch169Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 if(mode.fullKind==='lantern'){if(index)await g.press(2);await g.want('selected',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);await g.want('started',0);return;}
 await g.press(16);
 if(mode.fullKind==='city'){await g.want('scene','select');if(index)await g.press(2);await g.want('selected',index);await g.press(16);}
 else{await g.want('scene','levels');await g.want('stage',index);await g.press(16);}
 await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch169Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch169Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);
 if(mode.fullKind==='lantern')assert.equal(save?.best[0],pts);
 else if(mode.fullKind==='city'){assert.equal(save?.scores[0],pts);assert.equal(save?.best,pts);assert.equal(save?.draft,null);await g.want('schoolsafe',1);}
 else if(mode.fullKind==='dew')assert.deepEqual(save,{open:2,best:pts,cleared:[0]});
 else {assert.deepEqual(save,{open:2,best:pts});await g.want('cartDelivered',3);}
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);
 await enterBatch169Full(mode,g,host,1);
 assert.deepEqual(await record(),save);await proof('actual-full-cabinet-resume');
}
