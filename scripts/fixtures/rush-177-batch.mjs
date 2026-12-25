import assert from 'node:assert/strict';
import {reaperDriver,reaperKeys,reaperSave} from './banana-reaper-orchard-bell-driver.mjs';
import {plannedBatch,lateBatch} from './alignment-twinstone-driver.mjs';
import {shapeDriver,shapeKeys,shapeSave} from './shape-rotation-atelier-driver.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true,keys,cut:'cut',shortMs:20_000});
function readers(o,tag){
 const read=k=>o.host.getAttribute('data-'+tag+'-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 return {read,n,want};
}
function reaper(o){
 const g=reaperDriver(o),read=k=>g.value(k==='phase'?'status':k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'reaper '+k+'='+v);
 return {...g,read,n,want};
}
function radical(o){
 const {read,n,want}=readers(o,'radical');
 // The host's physical mask driver uses simultaneous CDP touch contacts for
 // a true held clutch+D-pad shift, never a keyboard substitute on touch.
 const press=async bit=>{const release=await o.hold(bit);try{await o.advance(70);}finally{await release();}await o.advance(70);};
 async function shift(good=true){
  const target=await n('shifts'),faults=await n('faults'),dir=await n('h-mode')?2:4;
  const release=await o.hold(16|dir);
  try{
   await o.reach(async()=>await n('shift')>0,'actual clutch gear transition');
   if(good)await want('shifts',target+1);
  }finally{await release();}
  if(!good)await want('faults',faults+1);await o.advance(70);
 }
 async function win(){
  await shift();await shift();assert(await n('shifts')>=2);
  let release=null;
  try{
   for(let i=0;i<200&&await n('phase')===0;i++){
    const heat=await n('heat');
    if(!release&&heat<=27)release=await o.hold(32);
    else if(release&&heat>=53){await release();release=null;}
    await o.advance(140);
   }
  }finally{if(release)await release();}
  await want('phase',1);assert(await n('distance')>=await n('goal'));assert(await n('shifts')>=2);
 }
 async function lose(kind='heat-loss'){
  if(kind==='clutch-loss'){for(let i=0;i<3;i++)await shift(false);await want('reason',2);}
  else{const release=await o.hold(32);try{await want('phase',2);}finally{await release();}await want('reason',1);}
  await want('phase',2);
 }
 return {read,n,want,press,shift,win,lose,advance:o.advance};
}
function alignment(o){
 const {read,n,want}=readers(o,'alignment');
 const send=async bit=>{if(bit){const release=await o.hold(bit);await release();}};
 const press=async bit=>{await send(bit);await o.advance(34);};
 async function step(bit=0){
  const before=await n('ticks');if(await n('phase')!==0)return;
  await send(bit);await o.reach(async()=>await n('ticks')>=before+1||await n('phase')===3,'actual twin gravity beat');
  if(await n('phase')!==3)assert.equal(await n('ticks'),before+1,'one real beat per input, not an injected rack state');
 }
 async function stream(a){for(const bit of a){if(await n('phase')!==0)break;await step(bit);}}
 async function win(index=8){await stream(plannedBatch(index===8?0:index,index===8));await want('phase',1);assert(await n('matched')>=await n('goal'));}
 async function late(){await stream(lateBatch());}
 async function lose(kind='idle'){
  const actions=kind==='drop-only'?Array(8).fill(32):kind==='swap-only'?[16]:kind==='swap-drop'?[16,32]:kind==='select-only'?[2]:[];
  await stream(actions);
  for(let t=0;t<120&&await n('phase')===0;t++)await step(0);
  await want('phase',2);await want('health',0);await want('overflows',3);
 }
 return {read,n,want,press,step,stream,win,late,lose,advance:o.advance};
}
function shape(o){
 const tapControl=async bit=>{const release=await o.hold(bit);await release();};
 return shapeDriver({...o,tapControl,hold:key=>o.hold(Number(Object.keys(shapeKeys).find(n=>shapeKeys[n]===key)))});
}
async function wasteShape(g,count=1){
 const o=await g.list('orient'),t=await g.list('target');const i=o.findIndex((v,index)=>v===t[index]);assert(i>=0,'visible already aligned part');
 await g.moveTo(i);for(let j=0;j<count;j++)await g.rotate(j%2?16:32);await g.want('phase',0);
}
const hosted=async g=>{await g.want('left',-1);await g.want('untimed',1);};
const reaperOrdinary=async g=>{await g.want('left',-1);await g.want('untimed',0);};
const radicalHosted=async g=>{await g.want('host',1);await g.want('short',1);};
export const batch177Modes=[
 {...basic('banana-reaper-orchard-bell','reaper'),id:'yard/pocket-banana-reaper-orchard-bell',type:'bananareaper',titleName:'BananaReaper',author:'poevoid',titleDisplay:'Banana Reaper: Orchard Bell',keys:reaperKeys,driver:reaper,save:reaperSave,lateMs:43_500,fullKind:'reaper',
  trials:['early-loss','one-early','observe-only','move-only','idle','host-clock'],nativeFails:['early-loss'],qualifiedTests:['early-loss','one-early','observe-only','move-only','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('trial',1);await g.want('stage',0);await g.want('score',0);await g.want('actions',0);},
  quiet:hosted,ordinaryQuiet:reaperOrdinary,play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='one-early'){await g.harvest(1);await g.want('early',1);}else if(k==='observe-only'){await g.press(32);await g.want('inspect',1);}else if(k==='move-only'){await g.press(2);assert(await g.n('moves')>0);}await g.want('phase',0);}
 },
 {...basic('radical-gear-workshop','radical'),id:'yard/pocket-radical-gear-workshop',type:'radicalgear',titleName:'Radical Racing Rivalry',author:'Catalin G. Manciu (NK0d3R)',titleDisplay:'Radical Gear Workshop',driver:radical,save:'learning-rogue:radical-gear-workshop:v1',discoverOnReady:true,lateMs:43_500,fullKind:'radical',
  trials:['heat-loss','clutch-loss','one-shift','shift-only','idle','host-clock'],nativeFails:['heat-loss','clutch-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('gear',1);await g.want('shifts',0);await g.want('distance',0);},
  quiet:radicalHosted,ordinaryQuiet:radicalHosted,play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='one-shift'){await g.shift();await g.want('shifts',1);}else if(k==='shift-only'){await g.shift();await g.shift();await g.want('shifts',2);}await g.want('phase',0);}
 },
 {...basic('alignment-twinstone','alignment'),id:'lab/pocket-alignment-twinstone',type:'alignmenttwinstone',titleName:'Alignment',author:'schneiderik',titleDisplay:'Alignment: Twinstone Sorting Lab',driver:alignment,save:'learning-rogue:alignment-twinstone:v1',lateMinMs:22_000,lateHold:async()=>{},lateWin:async g=>{await g.late();await g.want('phase',1);await g.want('ticks',192);await g.want('wave',12);await g.want('health',1);await g.want('drops',0);},fullKind:'alignment',
  trials:['idle','drop-only','swap-only','swap-drop','select-only','host-clock'],nativeFails:['idle','drop-only','swap-only','swap-drop','select-only'],qualifiedTests:['idle','drop-only','swap-only','swap-drop','select-only','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('ticks',0);await g.want('matched',0);await g.want('health',3);},
  quiet:hosted,ordinaryQuiet:hosted,play:(g,index=8)=>g.win(index),fail:(g,k)=>g.lose(k),
  timeoutPlay:async g=>{await g.late();await g.want('phase',3);},negative:async()=>assert.fail('alignment negatives have genuine native outcomes')
 },
 {...basic('shape-rotation-atelier','shape'),id:'lab/pocket-shape-rotation-atelier',type:'shaperotation',titleName:'Arduboy Match-The-Shape',author:'darekbx',titleDisplay:'Shape Match: Rotation Atelier',keys:shapeKeys,driver:shape,save:shapeSave,lateMs:47_000,fullKind:'shape',
  trials:['budget','one-rotation','two-waste','move-only','idle','host-clock'],nativeFails:['budget'],qualifiedTests:['budget','one-rotation','two-waste','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('moves',0);await g.want('qualified',0);},
  quiet:hosted,ordinaryQuiet:hosted,play:g=>g.win(),fail:g=>g.lose(),progress:g=>wasteShape(g),
  negative:async(g,k)=>{if(k==='one-rotation')await wasteShape(g);else if(k==='two-waste')await wasteShape(g,2);else if(k==='move-only')await g.press(2);await g.want('phase',0);if(k==='move-only'||k==='idle')await g.want('qualified',0);}
 }
];
export function batch177Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch177Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch177Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 await noScore(record,saved,mode,reach,!!mode.discoverOnReady);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){if(mode.timeoutPlay)await mode.timeoutPlay(g);else{const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');}}
 else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch177Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);await g.want('phase',wins?1:fatal?2:3);await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch177Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);
 if(mode.fullKind==='reaper'){await g.want('scene','select');if(index)await g.press(2);await g.want('selected',index);}
 else{await g.want('scene','levels');await g.want('stage',index);}
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch177Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch177Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);assert.equal(save?.best,pts);
 if(mode.fullKind==='reaper'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);assert.equal(save.draft,null);}
 else if(mode.fullKind==='radical'){assert.equal(save.times.length,8);assert.equal(save.leads.length,8);assert(save.times[0]>0&&save.leads[0]>0);assert(save.times.slice(1).every(n=>n===0)&&save.leads.slice(1).every(n=>n===0));}
 else if(mode.fullKind==='shape'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);assert.deepEqual(save.stars,[await g.n('stars'),0,0,0,0,0,0,0]);}
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch177Full(mode,g,host,1);
 if(mode.fullKind==='reaper'){
  await g.press(2);await reach(async()=>(await record())?.draft?.stage===1&&(await record()).draft.commands.some(([mask,count])=>(mask&2)&&count>0),'genuine second orchard active draft');
  const resumed=await record(),{draft,...stable}=resumed;assert.deepEqual({...stable,draft:null},save);assert(draft.commands.every(([mask,count])=>Number.isInteger(mask)&&mask>=0&&mask<=63&&Number.isInteger(count)&&count>0));
 }else assert.deepEqual(await record(),save);
 await proof('actual-full-cabinet-resume');
}
