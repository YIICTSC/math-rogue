import assert from 'node:assert/strict';
import {tresDriver,tresKeys,tresSave,boards,shortWin,shortLoss} from './tres-number-tile-driver.mjs';
import {pulseDriver,pulseKeys,pulseSave,pulseFullPaths,pulseFullAges,pulseFullScores} from './obs-pulse-reversal-rush-driver.mjs';
import {bridgeDriver,bridgeKeys,bridgeSave} from './bridge-builder-skyway-driver.mjs';
import {uptimeDriver,uptimeKeys,uptimeSave} from './keykat-it-uptime-desk-rush-driver.mjs';
const rootCabin=(name,tag)=>({shell:'.'+name,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',selection:'levels',stage:'stage',audioSilent:true});
function pulse(o){
 const g=pulseDriver(o),read=async k=>{const v=await g.read(k);return k==='scene'&&v==='select'?'levels':v;},n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'pulse '+k+'='+v);
 const press=async k=>{const release=await o.hold(k);try{await o.advance(34);}finally{await release();}await o.advance(34);};
 return {...g,read,n,want,press,advance:o.advance};
}
function bridge(o){
 const g=bridgeDriver(o),read=k=>g.value(k==='phase'?'status':k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'bridge '+k+'='+v);
 // Standalone gameplay can naturally settle for 1800 ms. Rush feedback
 // advances automatically much sooner after an actual terminal crossing.
 // Poll the genuine native result in small steps instead of skipping it.
 async function crossing(length){const before=await g.n('crossed');await g.lay(length??await g.center());
  await o.reach(async()=>await g.n('status')!==0||await g.n('crossed')>before,'actual bridge crossing result');
  if(await g.n('status')===0)await g.wait('phase',0);
 }
 return {...g,read,n,want,crossing,advance:o.advance};
}
function uptime(o){
 const g=uptimeDriver(o),read=async k=>{const v=await g.read(k);if(k==='scene')return v==='select'?'levels':v;if(k==='stage')return String(Math.max(0,Number(v)-1));return v;},n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'uptime '+k+'='+v);
 async function full(){
  for(let i=0;i<140&&await g.n('phase')===0;i++){const state=await g.read('state'),fault=[...state].findIndex(z=>z==='1');if(fault>=0)await g.repair(fault);else await o.advance(250);}
  await want('phase',1);assert((await n('unique'))>=3);assert((await n('age'))>=390);
 }
 // The natural blackout ends this real shift at about 45 s. Observe it
 // before the Jikkuri host's brief feedback advances to the next view.
 async function lose(){const age=await g.n('age');if(age<1290)await o.advance(Math.floor((1290-age)*1000/30));
  await want('phase',2);await want('active',1);
 }
 return {...g,read,n,want,full,lose,advance:o.advance};
}
const quiet=async g=>{await g.want('untimed',1);await g.want('left',-1);};
const ordinary=async g=>{await g.want('untimed',0);await g.want('left',-1);};
const pulseSituations={
 'idle-hp':{edges:[],end:275,reason:1,delivered:0,accepted:0},
 'direction-only':{edges:[],end:275,reason:1,delivered:0,accepted:0,direction:true},
 'off-target':{edges:[90],end:327,reason:2,delivered:0,accepted:1},
 'one-receiver':{edges:[15],end:377,reason:2,delivered:1,accepted:1},
 'both-slots-busy':{edges:[100,101,102],end:275,reason:1,delivered:0,accepted:2,rejected:1},
 'partial-route':{edges:[15,25,57,109],end:275,reason:1,delivered:1,accepted:4}
};
async function pulseFailure(g,k){const f=pulseSituations[k]??pulseSituations['idle-hp'];if(f.direction)await g.press(2);
 await g.path(f.edges,f.end);await g.want('phase',2);await g.want('reason',f.reason);await g.want('delivered',f.delivered);await g.want('accepted',f.accepted);if(f.rejected)await g.want('rejected',f.rejected);
}
export const batch153Modes=[
 {...rootCabin('tres-number-tile-merge','tres'),id:'lab/pocket-tres-number-tile-merge',type:'tresnumbertilemerge',titleName:'Tres',author:'Casey Gold (cajogold)',titleDisplay:'Tres: Number Tile Merge',keys:tresKeys,driver:tresDriver,save:tresSave,cut:'cut',shortMs:18_000,lateMs:44_000,
  trials:['two-slides','help-only','one-slide','idle','jam','host-clock'],fatal:'jam',
  ready:async g=>{await g.want('phase',0);await g.want('level',9);await g.want('moves',0);},
  quiet,ordinaryQuiet:ordinary,play:(g,i)=>g.route(i===8?shortWin:boards[i].win),fail:async g=>{await g.route(shortLoss);await g.want('phase',2);await g.want('legal',0);},
  progress:g=>g.press(16),
  negative:async(g,k)=>{if(k==='two-slides'){await g.route(shortWin.slice(0,2));await g.want('moves',2);await g.want('max',4);}
    else if(k==='one-slide'){await g.route(shortWin.slice(0,1));await g.want('moves',1);}
    else if(k==='help-only'){await g.press(16);await g.want('help',1);await g.press(32);await g.want('moves',0);}
    await g.want('phase',0);}
 },
 {...rootCabin('obs-pulse-reversal','pulse'),id:'yard/pocket-obs-pulse-reversal',type:'obspulsereversal',titleName:'OBS (One Button Shooter)',author:'Press Play On Tape',titleDisplay:'OBS: Pulse Reversal Courier',keys:pulseKeys,driver:pulse,save:pulseSave,cut:'cut',discoverOnReady:true,fullKind:'array',nativeFinite:true,shortMs:14_000,
  trials:Object.keys(pulseSituations),nativeFails:Object.keys(pulseSituations),
  ready:async g=>{await g.want('phase',0);await g.want('goal',2);await g.want('delivered',0);},
  quiet,ordinaryQuiet:ordinary,play:async(g,i)=>{if(i===8)await g.win();else{await g.path(pulseFullPaths[i],pulseFullAges[i]);await g.want('phase',1);await g.want('score',pulseFullScores[i]);}},
  fail:pulseFailure,
  negative:async()=>assert.fail('all these trajectories genuinely finish by native optical failure'),
  progress:g=>g.press(2)
 },
 {...rootCabin('skyway-bridge','bridge'),id:'yard/pocket-bridge-builder-skyway',type:'skywaybridge',titleName:'LATE: Bridge Builder',author:'Владимир Борисов (core1024)',titleDisplay:'Bridge Builder: After-school Skyway',keys:bridgeKeys,driver:bridge,save:bridgeSave,discoverOnFirst:true,fullKind:'bridge',shortMs:16_000,lateMs:44_000,
  trials:['first-cross-only','b-only','too-short','idle','too-long','host-clock'],nativeFails:['too-short','too-long'],
  ready:async g=>{await g.want('phase',0);await g.want('crossed',0);await g.want('target',2);},
  quiet:g=>g.want('phase',0),ordinaryQuiet:g=>g.want('phase',0),
  play:async(g,i)=>{const target=i===8?2:8;for(let n=0;n<target;n++)await g.crossing();await g.want('phase',1);await g.want('crossed',target);await g.want('score',target*150);},
  fail:async(g,k)=>{await g.crossing(k==='too-long'?42:1);await g.want('phase',2);await g.want('crossed',0);},
  progress:g=>g.press(32),negative:async(g,k)=>{if(k==='first-cross-only'){await g.crossing();await g.want('crossed',1);await g.want('score',150);}else if(k==='b-only')await g.press(32);await g.want('phase',0);}
 },
 {...rootCabin('keykat-it-uptime-desk','uptime'),id:'yard/pocket-keykat-it-uptime-desk',type:'uptimedesk',titleName:'keykat-it',author:'pngwen',titleDisplay:'KeyKat IT: Uptime Desk',keys:uptimeKeys,driver:uptime,save:uptimeSave,cut:'cut',discoverOnReady:true,fullKind:'uptime',manualSelect:true,shortMs:20_000,
  trials:['off-only','healthy-a','one-repair','idle','repeat-repair','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('goal',2);await g.want('unique',0);},
  quiet,ordinaryQuiet:ordinary,play:(g,i)=>i===8?g.win():g.full(),fail:g=>g.lose(),
  lateHold:async g=>{await g.repair(1);await g.want('unique',1);await g.advance(42_800);await g.want('phase',0);},
  lateWin:async g=>{await g.repair(5);await g.want('phase',1);await g.want('unique',2);},
  progress:g=>g.press(2),negative:async(g,k)=>{if(k==='off-only'){await g.off(1);await g.want('off',1);await g.want('unique',0);}
   else if(k==='healthy-a'){assert.equal((await g.read('state'))[0],'0');await g.cursor(0);await g.press(16);await g.want('off',0);}
   else if(k==='one-repair'||k==='repeat-repair'){await g.repair(1);await g.want('unique',1);if(k==='repeat-repair'){await g.press(16);await g.press(32);await g.want('unique',1);await g.want('restored',1);}}
   await g.want('phase',0);}
 }
];
export function batch153Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch153Modes.flatMap(m=>[
  [1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
  ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!(m.discoverOnFirst&&m.trials[i]==='first-cross-only'),false,false,null,null,null,null,m.trials[i]]),
 ]);
}
const noRecord=async(record,saved,mode,reach,g)=>{
 assert.equal(await record(),null,'trial cannot mutate full-game cabinet storage');
 if(mode.discoverOnReady||(mode.discoverOnFirst&&await g.n('crossed')>0)){await reach(async()=>!!(await saved()),'real ready cabinet records the encounter');assert.deepEqual(await saved(),{best:0},'ordinary encounter alone earns no full-game score');}
 else assert.equal(await saved(),null,'this cabinet requires a clear to reveal its full entry');
};
export async function playBatch153Short({mode,test,driver:g,wins,host,record,saved,reach,advance,page,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await (mode.ordinaryQuiet??mode.quiet)(g);
 await noRecord(record,saved,mode,reach,g);
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'genuine host clear discovers its actual full cabinet');assert.equal(await record(),null);
 } else {
  if((test===mode.fatal||mode.nativeFails?.includes(test)))await mode.fail(g,test);
  else if(test==='host-clock'){
   const late=mode.shortMs-1_400;
   await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
   await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');
  } else await mode.negative(g,test);
  await noRecord(record,saved,mode,reach,g);
 }
}
export async function assertBatch153Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=(await page.evaluate(()=>performance.now()))-playAt;
 const fatal=!wins&&(test===mode.fatal||mode.nativeFails?.includes(test));
 assert.equal(outcome,wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native result within timer '+dt);
 if(!wins)await noRecord(record,saved,mode,reach,g);
 else assert.equal(await record(),null);
}
export async function enterBatch153Full(mode,g,host,index) {
 await g.want('scene','title');await host.focus();await g.press(16);
 if(mode.fullKind==='bridge'){await g.want('scene','field');await g.want('target',8);return;}
 await g.want('scene','levels');
 if(mode.manualSelect)while((await g.n('stage'))<index)await g.press(2);
 await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch153Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null,'not yet in the full version');
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 const credit=mode.packageOnlyLicense?['SOURCE.txt','BUILD.txt']:['COPYING.txt','SOURCE.txt','BUILD.txt'];
 for(const n of credit)assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 if(mode.packageOnlyLicense){
  const source=await host.locator('a[href$="SOURCE.txt"]').evaluate(a=>a.href);
  const license=await page.request.get(new URL('COPYING.txt',source).href);
  assert(license.ok()&&(await license.text()).includes(mode.licensePhrase??'Permission is hereby granted'));
 }
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch153Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');
 assert(pts>0);
 if(mode.fullKind==='bridge'){assert.deepEqual(save,{best:1200,crosses:8,perfect:8,tries:1});assert.equal(pts,1200);}
 else if(mode.fullKind==='array'){assert.equal(save?.v,1);assert.equal(save?.open,2);assert.equal(save?.best?.[0],pts);assert.equal(save?.cleared?.[0],true);}
 else if(mode.fullKind==='uptime'){assert.equal(save?.v,1);assert.equal(save?.open,2);assert.equal(save?.best?.[0],pts);assert.equal(save?.average?.[0],await g.n('average'));assert.equal(save?.repairs?.[0],await g.n('unique'));assert.equal(save?.completed,1);}
 else{assert.equal(save?.open??save?.unlocked,2);assert.equal(save?.best??save?.scores?.[0],pts);}
 await reach(async()=>(await saved())?.best===pts,'real full play updates its own library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back restores focus to exact archive card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');
 if(mode.fullKind==='bridge'){await g.want('best',1200);await enterBatch153Full(mode,g,host,0);await g.want('crossed',0);}
 else{await g.want('open',2);await enterBatch153Full(mode,g,host,1);}
 if(mode.fullKind==='bridge')assert.deepEqual(await record(),{...save,tries:2},'genuine new run increments attempts only');else assert.deepEqual(await record(),save);await proof('actual-cleared-full-cabinet-resume');
}
