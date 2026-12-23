import assert from 'node:assert/strict';
import {stairDriver,stairControls,stairSave,stairShort} from './white-stair-rush-driver.mjs';
import {relayDriver,relayKeys,relaySave} from './reflection-club-relay-rush-driver.mjs';
import {plans,routeSpecs} from './climate-tray-lab.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const letter={L:1,R:2,U:4,D:8,A:16,B:32};
const climateNames={1:'left',2:'right',4:'up',8:'down',16:'a',32:'b'};
function buttonDriver({host,hold,advance,reach},prefix,readMap={},timing=[49,42]){
 const read=async k=>{
  const field=readMap[k];
  if(typeof field==='function')return field(host);
  return host.getAttribute(prefix+(field??k));
 };
 const n=async k=>{
  const v=await read(k);
  return v===null?NaN:Number(v);
 };
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),prefix+k+'='+String(v));
 async function press(k){
  const up=await hold(k);
  try{await advance(timing[0]);}finally{await up();}
  await advance(timing[1]);
 }
 async function route(seq){for(const k of seq)await press(letter[k]??k);}
 return {read,n,want,press,route};
}
async function mapped(host,attr,method){const x=await host.getAttribute(attr);return x===null?x:method(x);}
function climateDriver(opts){
 const g=buttonDriver(opts,'data-climate-',{
  scene:async host=>(await host.getAttribute('data-climate-ready'))==='yes'?mapped(host,'data-climate-page',v=>({board:'field',level:'levels'})[v]??v):null,
  stage:host=>mapped(host,'data-climate-stage',v=>String(Number(v)-1)),
  left:'clock',
  open:()=>opts.page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:climate-tray-lab:v1')??'{}').open??1),
 });
 async function drive(seq,index,check=true){
  let pos=routeSpecs[index].rows.join('').indexOf('S');
  const initial=await g.n('tile');assert.equal(initial,pos);
  const delta={L:-1,R:1,U:-13,D:13};
  for(const k of seq){
   const assignment=k==='A'?await g.read('assignment'):null;
   await g.press(letter[k]);
   if(delta[k]){pos+=delta[k];await g.want('tile',pos);}
   else if(k==='A'&&check)await opts.reach(async()=>(await g.read('assignment'))!==assignment,'actual cover reassignment');
  }
 }
 return {...g,drive};
}
const orders=[
 [4,6,4,18,6],[3,4,3,11,4],[2,6,4,13,6],[4,2,2,10,5],
 [5,8,3,17,6],[6,6,5,19,7],[1,8,6,15,5],[7,4,4,17,6],[5,10,2,18,8],[7,8,5,22,8],
];
const values=[[1,3],[2,4],[1,3]],prices=[[2,4],[2,3],[1,3]];
export function lotRoute(index) {
 const spec=orders[index];
 const options=values.map(([a,b],j)=>{
  const rows=[];
  for(let x=0;x<=spec[4];x++)for(let y=0;y<=spec[4];y++)if(x*a+y*b===spec[j])rows.push([x,y]);
  return rows;
 });
 for(const a of options[0])for(const b of options[1])for(const c of options[2]){
  const packs=[a,b,c];
  const total=packs.flat().reduce((sum,x)=>sum+x,0);
  const cost=packs.reduce((sum,[small,big],i)=>sum+small*prices[i][0]+big*prices[i][1],0);
  if(total<=spec[4]&&cost<=spec[3])return packs.map(([small,big])=>'L'+'A'.repeat(small)+'R'+'A'.repeat(big)+'D').join('')+'A';
 }
 throw new Error('Expected safe order configuration '+index);
}
function lotDriver(opts){
 return buttonDriver(opts,'data-lot-',{
  scene:host=>mapped(host,'data-lot-scene',v=>({board:'field',route:'levels'})[v]??v),
  stage:host=>mapped(host,'data-lot-stage',v=>String(Number(v)-1)),
  phase:host=>mapped(host,'data-lot-phase',v=>({2:'3',3:'2'})[v]??v),
  open:'unlocked',
  left:'ticks',
 },[53,55]);
}

export const batch133Modes=[
 {id:'yard/pocket-white-stair-model-room',type:'whitestair',shell:'.white-stair-model-room',
  attr:'data-stair-',control:'data-stair-control',title:'[data-stair-scene="title"]',
  titleName:'Stairs Sweep',author:'OBONO',titleDisplay:'White Stair Model Room',
  selection:'levels',stage:'stage',cut:'cut',keys:stairControls,save:stairSave,driver:stairDriver,
  shortMs:12_000,lateMs:35_000,trials:['rise-too-high','one-stamp','shelf-only','idle-unplayed','three-marks-wrong','host-clock'],fatal:'three-marks-wrong',
  ready:async g=>{await g.want('phase',0);await g.want('marked',0);},
  quiet:async g=>g.want('left',-1),
  play:async(g,i)=>g.solve(i===8?-1:i),
  fail:async g=>g.fail(),
  progress:async g=>g.first(),
  negative:async(g,name)=>{
   if(name==='rise-too-high')await g.rejectUphill();
   else if(name==='one-stamp')await g.first();
   else if(name==='shelf-only'){await g.press(stairShort[0]);await g.want('rows',1);await g.want('marked',0);}
   else if(name==='idle-unplayed')await g.want('marked',0);
   else throw Error(name);
  },
 },
 {id:'gym/pocket-reflection-club-relay',type:'reflectionrelay',shell:'.reflection-club-relay',
  attr:'data-relay-',control:'data-relay-control',title:'[data-relay-scene="title"]',
  titleName:'Bounce',author:'Zachariah Falgout (RetrobitCoder)',titleDisplay:'Reflection Club Relay',
  selection:'levels',stage:'stage',cut:'cut',keys:relayKeys,save:relaySave,driver:relayDriver,
  shortMs:12_000,lateMs:35_000,trials:['serve-not-returned','left-paddle-without-serve','gate-without-receiver','idle-unplayed','two-real-misses','host-clock'],fatal:'two-real-misses',
  ready:async g=>{await g.want('phase',0);await g.want('ready',1);await g.want('contacts',0);},
  quiet:async g=>g.want('untimed',1),
  ordinaryQuiet:async g=>g.want('untimed',0),
  play:async(g,i)=>g.play(i),
  fail:async g=>g.fail(),
  progress:async g=>{await g.press(16);await g.want('ready',0);},
  negative:async(g,name)=>{
   if(name==='serve-not-returned'){await g.press(16);await g.want('ready',0);await g.want('contacts',0);}
   else if(name==='left-paddle-without-serve'){await g.press(1|4);await g.want('ready',1);await g.want('contacts',0);}
   else if(name==='gate-without-receiver')await g.missingReceiver();
   else if(name==='idle-unplayed')await g.want('ready',1);
   else throw Error(name);
  },
 },
 {id:'yard/pocket-climate-tray-lab',type:'climatetray',shell:'.climate-tray',
  attr:'data-climate-',control:'data-climate-control',controlValues:climateNames,
  title:'[data-climate-page="title"]',titleName:'RAYNE THE ROGUE',author:'shdwwzrd',titleDisplay:'Climate Tray Lab',
  selection:'levels',stage:'stage',keys,save:'learning-rogue:climate-tray-lab:v1',core:'climate-tray-lab.wasm',driver:climateDriver,
  discoverOnReady:true, localGate:true, packageOnlyLicense:true, scoreFromSave:true, cut:null,
  shortMs:45_000,lateMs:51_000,trials:['specific-cover','greenhouse-not-submitted','wrong-station','idle-unplayed','real-unprotected-loss','host-clock'],fatal:'real-unprotected-loss',
  ready:async g=>{await g.want('phase',0);await g.want('tile',14);await g.want('health','3,3');},
  quiet:async g=>g.want('left',0),
  play:async(g,i)=>{const index=i===8?0:i+1;await g.drive(plans[index],index);await g.want('phase',1);},
  fail:async g=>{await g.drive('RRRR',0);await g.want('phase',2);},
  progress:async g=>{await g.press(2);await g.want('tile',15);},
  negative:async(g,name)=>{
   if(name==='specific-cover'){await g.drive('RA',0);await g.want('phase',0);}
   else if(name==='greenhouse-not-submitted'){await g.drive(plans[0].slice(0,-1),0);await g.want('tile',23);await g.want('phase',0);}
   else if(name==='wrong-station'){await g.press(32);await g.want('tile',14);await g.want('phase',0);}
   else if(name==='idle-unplayed')await g.want('health','3,3');
   else throw Error(name);
  },
 },
 {id:'lab/pocket-art-supply-lot',type:'artsupplylot',shell:'.art-supply-lot',
  attr:'data-lot-',control:'data-lot-control',title:'[data-lot-scene="title"]',
  titleName:'Arduboy Stonk Simulator',author:'Benjamin Martin',titleDisplay:'Art Supply Lot',
  selection:'levels',stage:'stage',cut:'cut',keys,save:'learning-rogue:art-supply-lot:v1',driver:lotDriver,
  manualSelect:true,soundLabel:'Game sounds',discoverOnReady:true,localGate:true,
  shortMs:26_000,lateMs:43_000,trials:['partial-order','exact-order-not-sealed','real-refund','idle-unplayed','three-bad-seals','host-clock'],fatal:'three-bad-seals',
  ready:async g=>{await g.want('phase',0);await g.want('boxes',0);await g.want('units','0,0,0');},
  quiet:async g=>g.want('left',-1),
  play:async(g,i)=>{await g.route(lotRoute(i===8?0:i+1));await g.want('phase',1);},
  fail:async g=>{await g.route('UAAA');await g.want('phase',2);await g.want('mistakes',3);},
  progress:async g=>{await g.press(16);await g.want('boxes',1);},
  negative:async(g,name)=>{
   if(name==='partial-order'){await g.route('RA');await g.want('boxes',1);await g.want('units','3,0,0');}
   else if(name==='exact-order-not-sealed'){await g.route(lotRoute(0).slice(0,-1));await g.want('units','4,6,4');await g.want('phase',0);}
   else if(name==='real-refund'){await g.route('RAB');await g.want('boxes',0);await g.want('units','0,0,0');}
   else if(name==='idle-unplayed')await g.want('boxes',0);
   else throw Error(name);
  },
 },
];

export function batch133Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch133Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...touch.map(([w,h,t],i)=>[w,h,t,false,mode,!mode.discoverOnReady,false,false,null,null,null,null,mode.trials[i]]),
 ]);
}
const noRecord=async(record,saved,mode,reach)=>{
 assert.equal(await record(),null,'trial cannot mutate full-game cabinet storage');
 if(mode.discoverOnReady){await reach(async()=>!!(await saved()),'real ready cabinet records the encounter');assert.deepEqual(await saved(),{best:0},'ordinary encounter alone earns no full-game score');}
 else assert.equal(await saved(),null,'this cabinet requires a clear to reveal its full entry');
};
export async function playBatch133Short({mode,test,driver:g,wins,host,record,saved,reach,advance,page,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await (mode.ordinaryQuiet??mode.quiet)(g);
 await noRecord(record,saved,mode,reach);
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'genuine host clear discovers its actual full cabinet');assert.equal(await record(),null);
 } else {
  if(test===mode.fatal)await mode.fail(g);
  else if(test==='host-clock'){
   const late=mode.shortMs-1_400;
   await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
   await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');
  } else await mode.negative(g,test);
  await noRecord(record,saved,mode,reach);
 }
}
export async function assertBatch133Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=(await page.evaluate(()=>performance.now()))-playAt;
 const fatal=!wins&&test===mode.fatal;
 assert.equal(outcome,wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native result within timer '+dt);
 if(!wins)await noRecord(record,saved,mode,reach);
 else assert.equal(await record(),null);
}
async function enter(mode,g,host,index) {
 await g.want('scene','title');await host.focus();await g.press(16);await g.want('scene','levels');
 if(mode.manualSelect)while((await g.n('stage'))<index)await g.press(2);
 await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch133Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null,'not yet in the full version');
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 const credit=mode.packageOnlyLicense?['SOURCE.txt','BUILD.txt']:['COPYING.txt','SOURCE.txt','BUILD.txt'];
 for(const n of credit)assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 if(mode.packageOnlyLicense){
  const source=await host.locator('a[href$="SOURCE.txt"]').evaluate(a=>a.href);
  const license=await page.request.get(new URL('COPYING.txt',source).href);
  assert(license.ok()&&(await license.text()).includes('Permission is hereby granted'));
 }
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enter(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=mode.scoreFromSave?save?.best:await g.n('score');
 assert(pts>0);assert.equal(save?.open??save?.unlocked,2);
 assert.equal(save?.best??save?.scores?.[0],pts);
 await reach(async()=>(await saved())?.best===pts,'real full play updates its own library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back restores focus to exact archive card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enter(mode,g,host,1);
 assert.deepEqual(await record(),save);await proof('actual-cleared-full-course-two-resume');
}
