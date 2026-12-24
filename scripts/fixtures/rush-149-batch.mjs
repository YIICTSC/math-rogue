import assert from 'node:assert/strict';
import {crownDriver,crownKeys,crownSave} from './microcheckers-crown-path-rush-driver.mjs';
import {starDriver,controls as starKeys,starSave,matches,shortWin,shortLoss,shortDraw} from './single-ennead-starcard-driver.mjs';
import {fields,heartSave,pilot} from './heart-courier-driver.mjs';
import {driver as gridDriver,boards,solve,cyberKeys,cyberSave} from './cyber-grid-driver.mjs';
const rootCabin=(name,tag)=>({shell:'.'+name,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',selection:'levels',stage:'stage',audioSilent:true});
function crown(o){
 const g=crownDriver(o),read=async k=>{
  const v=await g.read(k==='stage'?'mode':k);
  if(k==='scene')return v==='mode'?'levels':v;
  if(k==='stage')return String(Math.max(0,Number(v)-1));
  if(k==='phase')return v==='4'?'3':v;
  return v;
 },n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'crown '+k+'='+v);
 return {...g,read,n,want,advance:o.advance};
}
function star(o){const g=starDriver(o);return {...g,read:g.value,want:g.wait,advance:o.advance};}
const heartKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
function heart({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-heart-'+(k==='score'?'points':k)),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'heart '+k+'='+v);
 const snapshot=()=>host.evaluate((el,names)=>({...Object.fromEntries(names.map(k=>[k,Number(el.getAttribute('data-heart-'+k))])),drops:JSON.parse(el.getAttribute('data-heart-drops')||'[]'),rays:JSON.parse(el.getAttribute('data-heart-rays')||'[]')}),fields);
 async function press(k){const release=await hold(k);try{await advance(35);}finally{await release();}await advance(35);}
 async function run(opts={},until=Infinity){let s=await snapshot();
  for(let i=0;i<3000&&!s.phase&&s.age<until;i++){const k=pilot(s,opts);if(k)await press(k);else await advance(100);s=await snapshot();}
  if(Number.isFinite(until)){assert(s.age>=until&&s.phase===0,s.age+' genuine ongoing flight');}
  else{assert.equal(s.phase,1,JSON.stringify(s));assert(s.hearts>=s.quota&&s.clouds>=s.needCloud);}
  return s;
 }
 async function death(){let s=await snapshot();for(let i=0;i<1600&&!s.phase;i++){
  const y=(28+s.row*8)*4,d=s.drops.filter(o=>o.type===2&&o.y<y+10).sort((a,b)=>b.y-a.y)[0];
  if(d&&d.lane!==s.lane)await press(d.lane<s.lane?1:2);else await advance(100);s=await snapshot();
 }assert.equal(s.phase,2);assert.equal(s.shields,0);}
 return {read,n,want,press,advance,run,death,snapshot};
}
function grid(o){return {...gridDriver(o),advance:o.advance};}
const ordinary=async g=>{await g.want('untimed',0);await g.want('left',-1);};
const quiet=async g=>{await g.want('untimed',1);await g.want('left',-1);};
const fullCrown=[[46,39],[55,46],[62,55],[46,37],[37,23],[53,46],[40,33],[46,37],[55,37],[44,35],[35,17],[17,3],[3,10],[10,28],[42,28],[28,10],[23,5],[5,19],[19,33],[49,42],[58,40],[37,19]];
async function playCrownFull(g){for(const [from,to] of fullCrown){await g.hop(from,to);if(await g.n('turn')===0)await g.cpu();}await g.want('phase',1);await g.want('turns',39);await g.want('score',508);}
export const batch149Modes=[
 {...rootCabin('microcheckers-crown-path','crown'),id:'lab/pocket-microcheckers-crown-path',type:'microcheckers',titleName:'MicroCheckers',author:'Jez Swanson',titleDisplay:'MicroCheckers: Crown Path',keys:crownKeys,driver:crown,save:crownSave,cut:'cut',discoverOnReady:true,fullKind:'crown',shortMs:35_000,lateMs:44_000,
  trials:['first-chain','selected-only','cancelled-selection','idle','opponent-win','host-clock'],fatal:'opponent-win',
  ready:async g=>{await g.want('phase',0);await g.want('mode',0);await g.want('turns',0);},
  quiet,ordinaryQuiet:ordinary,play:(g,i)=>i===8?g.win():playCrownFull(g),fail:g=>g.lose(),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='first-chain'){await g.firstChain();await g.want('chain',1);}
   else if(k==='selected-only'||k==='cancelled-selection'){await g.cursor(46);await g.press(32);await g.want('selected',46);if(k==='cancelled-selection'){await g.press(16);await g.want('selected',-1);}}
   await g.want('phase',0);}
 },
 {...rootCabin('starcard-court','star'),id:'yard/pocket-single-ennead-starcard',type:'starcardcourt',titleName:'Single Ennead',author:'Jay Chan (Corruptio)',titleDisplay:'Single Ennead: Starcard Court',keys:starKeys,driver:star,save:starSave,shortMs:16_000,lateMs:43_500,
  trials:['first-card-only','selected-only','loss','idle','draw','host-clock'],nativeFails:['loss','draw'],
  ready:async g=>{await g.want('phase',0);await g.want('level',8);await g.want('placed',6);},
  quiet:g=>g.want('phase',0),ordinaryQuiet:g=>g.want('phase',0),
  play:(g,i)=>g.play(matches[i].win),
  fail:async(g,k)=>{await g.play(k==='draw'?shortDraw:shortLoss);await g.want('phase',2);if(k==='draw'){await g.want('player',5);await g.want('rival',5);}else{await g.want('player',4);await g.want('rival',6);}},
  progress:g=>g.press(2),negative:async(g,k)=>{if(k==='first-card-only'){await g.place(...shortWin[0]);await g.want('placed',8);}
   else if(k==='selected-only'){await g.choose(3);await g.press(16);await g.want('mode',1);await g.want('placed',6);}
   await g.want('phase',0);}
 },
 {...rootCabin('love-rush-heart-courier','heart'),id:'yard/pocket-love-rush-heart-courier',type:'heartcourier',titleName:'LoveRush',author:'Stephane Cote (vampirics)',titleDisplay:'LoveRush: Heart Courier',keys:heartKeys,driver:heart,save:heartSave,cut:'cut',shortMs:24_000,
  trials:['hearts-only','move-only','pulse-only','idle','cloud-depletion','host-clock'],fatal:'cloud-depletion',
  ready:async g=>{await g.want('phase',0);await g.want('room',8);await g.want('clouds',0);},
  quiet,ordinaryQuiet:ordinary,play:g=>g.run(),fail:g=>g.death(),progress:g=>g.press(2),
  lateHold:g=>g.run({delayCloudUntil:10_000},950),lateWin:g=>g.run(),
  negative:async(g,k)=>{if(k==='hearts-only'){const s=await g.run({delayCloudUntil:10_000},250);assert(s.hearts>=3);await g.want('clouds',0);}
   else if(k==='move-only')await g.press(2);else if(k==='pulse-only')await g.press(16);await g.want('phase',0);}
 },
 {...rootCabin('cyber-symbol-grid','cyber'),id:'lab/pocket-cyber-symbol-grid',type:'cybersymbolgrid',titleName:'Cyberhack',author:'Filmote / Press Play On Tape',titleDisplay:'CyberHack: Symbol Grid Workshop',keys:cyberKeys,driver:grid,save:cyberSave,cut:'cut',shortMs:26_000,lateMs:44_000,
  trials:['first-pattern','used-cell','review-only','idle','buffer-failure','host-clock'],fatal:'buffer-failure',
  ready:async g=>{await g.want('phase',0);await g.want('level',10);await g.want('count',0);},
  quiet,ordinaryQuiet:ordinary,play:(g,i)=>g.route(solve(boards[i===8?10:i])),
  fail:async g=>{await g.route(solve(boards[10],'loss'));await g.want('phase',2);assert((await g.n('matched'))<180);},
  progress:g=>g.press(2),negative:async(g,k)=>{if(k==='first-pattern'){await g.route(boards[10].witness.slice(0,4));await g.want('mask',1);await g.want('matched',90);}
   else if(k==='used-cell'){await g.choose(boards[10].witness[0]);await g.want('count',1);await g.press(16);await g.want('count',1);}
   else if(k==='review-only'){await g.press(32);await g.want('review',1);await g.press(16);await g.want('count',0);await g.press(32);await g.want('review',0);}
   await g.want('phase',0);}
 }
];
export function batch149Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch149Modes.flatMap(m=>[
  [1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
  ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady,false,false,null,null,null,null,m.trials[i]]),
 ]);
}
const noRecord=async(record,saved,mode,reach)=>{
 assert.equal(await record(),null,'trial cannot mutate full-game cabinet storage');
 if(mode.discoverOnReady){await reach(async()=>!!(await saved()),'real ready cabinet records the encounter');assert.deepEqual(await saved(),{best:0},'ordinary encounter alone earns no full-game score');}
 else assert.equal(await saved(),null,'this cabinet requires a clear to reveal its full entry');
};
export async function playBatch149Short({mode,test,driver:g,wins,host,record,saved,reach,advance,page,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await (mode.ordinaryQuiet??mode.quiet)(g);
 await noRecord(record,saved,mode,reach);
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'genuine host clear discovers its actual full cabinet');assert.equal(await record(),null);
 } else {
  if((test===mode.fatal||mode.nativeFails?.includes(test)))await mode.fail(g,test);
  else if(test==='host-clock'){
   const late=mode.shortMs-1_400;
   await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
   await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');
  } else await mode.negative(g,test);
  await noRecord(record,saved,mode,reach);
 }
}
export async function assertBatch149Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=(await page.evaluate(()=>performance.now()))-playAt;
 const fatal=!wins&&(test===mode.fatal||mode.nativeFails?.includes(test));
 assert.equal(outcome,wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native result within timer '+dt);
 if(!wins)await noRecord(record,saved,mode,reach);
 else assert.equal(await record(),null);
}
export async function enterBatch149Full(mode,g,host,index) {
 await g.want('scene','title');await host.focus();await g.press(16);await g.want('scene','levels');
 if(mode.manualSelect)while((await g.n('stage'))<index)await g.press(2);
 await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch149Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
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
 await enterBatch149Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');
 assert(pts>0);
 if(mode.fullKind==='crown'){assert.equal(save?.v,1);assert.equal(save?.wins[0],1);assert.equal(save?.best[0],pts);assert.equal(pts,508);}
 else{assert.equal(save?.open??save?.unlocked,2);assert.equal(save?.best??save?.scores?.[0],pts);}
 await reach(async()=>(await saved())?.best===pts,'real full play updates its own library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back restores focus to exact archive card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');
 if(mode.fullKind==='crown'){await enterBatch149Full(mode,g,host,0);await g.want('turns',0);await g.want('black',12);await g.want('white',12);}
 else{await g.want('open',2);await enterBatch149Full(mode,g,host,1);}
 assert.deepEqual(await record(),save);await proof('actual-cleared-full-course-two-resume');
}
