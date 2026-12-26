import assert from 'node:assert/strict';
import {plans} from './star-sigil-atelier-driver.mjs';
import {areaActions,shortWin as areaWin,shortLose as areaLose} from './size-matters-area-driver.mjs';
import {balloonDriver,balloonKeys,balloonSave} from './observatory-balloon-driver.mjs';
import {shortFirst,shortWin as fishWin,shortLose as fishLose,duplicateRoute,visitFish} from './panfish-observation-driver.mjs';
import {createBalloon} from './observatory-balloon-reference.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true,keys,cut:'cut',shortMs:20_000});
function readers(o,tag){
 const read=k=>o.host.getAttribute('data-'+tag+'-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 return {read,n,want};
}
function sigil(o){
 const {read,n,want}=readers(o,'sigil');
 const press=async k=>{const release=await o.hold(k);try{await o.advance(35);}finally{await release();}await o.advance(35);};
 async function mode(wanted){for(let i=0;i<6&&await n('mode')!==wanted;i++)await press(32);await want('mode',wanted);}
 async function delta(k,wanted,inc,dec){for(let i=0;i<10&&await n(k)!==wanted;i++)await press(await n(k)<wanted?inc:dec);await want(k,wanted);}
 async function draft([shape,size,rot,x,y]){
  await mode(0);await delta('x',x,2,1);await delta('y',y,8,4);
  if(await n('shape')!==shape){await mode(1);await delta('shape',shape,2,1);}
  if(await n('size')!==size){await mode(2);await delta('size',size,4,8);}
  if(await n('rot')!==rot){await mode(3);await delta('rot',rot,2,1);}
 }
 const stamp=async p=>{await draft(p);await press(16);};
 const undo=async()=>{await mode(4);await press(16);};
 async function win(index=8){for(const p of plans[index]){await want('phase',0);await stamp(p);}await want('phase',1);await want('extra',0);assert.equal(await n('correct'),await n('total'));}
 async function lose(){for(let j=0;j<10&&await n('phase')===0;j++)await press(16);await want('phase',2);await want('reason',1);await want('ink',0);}
 return {read,n,want,press,draft,stamp,undo,win,lose,advance:o.advance};
}
function beats(o,tag){
 const {read,n,want}=readers(o,tag);
 const send=async k=>{if(k){const release=await o.hold(k);await release();}};
 const press=async k=>{await send(k);await o.advance(40);};
 async function step(k=0){
  const before=await n('ticks');if(await n('phase')!==0)return;
  await send(k);await o.reach(async()=>await n('ticks')>=before+1||await n('phase')===3,tag+' real native beat');
  if(await n('phase')!==3)assert.equal(await n('ticks'),before+1,'one physical/idle beat');
 }
 async function stream(a){for(const bit of a){if(await n('phase')!==0)break;await step(bit);}}
 return {read,n,want,send,press,step,stream,advance:o.advance};
}
function area(o){
 const g=beats(o,'area'),{read,n,want,stream}=g;
 async function snap(){
  const cells=(await read('cells')).split('|').map(s=>s.split('').map(Number));
  const fields=['phase','feedback','kind','cursor','axis','cutAt','picked'];
  return {...Object.fromEntries(await Promise.all(fields.map(async k=>[k,await n(k.toLowerCase())]))),cells};
 }
 async function win(index=8){if(index===8)await stream(areaWin);else for(let i=0;i<40&&await n('phase')===0;i++){const a=areaActions(await snap());assert(a.length);await stream(a);}
  await want('phase',1);await want('done',index===8?3:3+index);await want('life',3);assert(await n('score')>0);}
 async function lose(){await stream(areaLose);await want('phase',2);await want('life',0);await want('wrong',3);}
 return {...g,win,lose};
}
function balloon(o){
 const tapControl=async k=>{const release=await o.hold(k);await release();};
 const d=balloonDriver({...o,tapControl,hold:k=>o.hold(Number(Object.keys(balloonKeys).find(n=>balloonKeys[n]===k)))});
 async function one(k){await d.jump(k);await d.want('phase',0);await d.want('strokes',1);assert(await d.n('air')>0);}
 // Jikkuri can start with any real seed. In natural Rush we additionally verify
 // the specific per-scenario witnessed seed for each of the eight variants.
 async function parameters(seed){
  const variant=await d.n('variant');assert(variant>=0&&variant<8);
  if(seed!==undefined)assert.equal(variant,(seed+2)&7);
  const x=createBalloon(0,true,variant);
  for(const k of ['limit','spring','pressrate','leak','goal'])await d.want(k,x[k]);
 }
 return {...d,one,parameters};
}
function panfish(o){
 const g=beats(o,'panfish'),{read,n,want,stream}=g;
 async function snap(){
  const weeds=(await read('weeds')).split(',').map(Number),fish=(await read('fish')).split('|').map(v=>{const a=v.split(',').map(Number);return Object.fromEntries(['kind','x','depth','need','interest','latch'].map((k,i)=>[k,a[i]]));});
  const fields=['phase','x','depth','slow','observed','found','count','integrity'];return {...Object.fromEntries(await Promise.all(fields.map(async k=>[k,await n(k)]))),weeds,fish};
 }
 async function win(index=8){if(index===8)await stream(fishWin);else for(let i=0;i<16&&await n('phase')===0;i++){const s=await snap(),next=s.fish.findIndex((_,j)=>!(s.observed&(1<<j)));assert(next>=0);await stream(visitFish(s,next));assert(await n('phase')===1||await n('found')>s.found);}
  await want('phase',1);await want('integrity',3);await want('found',await n('count'));await want('score',(await n('count'))*100+150);}
 async function lose(kind='weeds-loss'){const dup=kind==='duplicate-loss';await stream(dup?duplicateRoute:fishLose);await want('phase',2);await want('integrity',0);await want(dup?'duplicates':'obstructions',3);await want('reason',dup?2:3);}
 return {...g,win,lose};
}
const hosted=async g=>{await g.want('left',-1);await g.want('untimed',1);};
const sigilHosted=async g=>{await g.want('host',1);await g.want('short',1);};
const balloonHosted=async g=>{await g.want('cut',0);await g.parameters();};
const allArea=['three-errors','one-wrong','one-correct','preview','idle','host-clock'],allFish=['weeds-loss','duplicate-loss','one-species','move-only','idle','host-clock'];
export const balloonNaturalSeeds=Object.freeze({"0":1084278,"1":209807,"2":500824,"3":395449,"4":81650,"5":493123,"6":137028,"7":91021});
export const batch181Modes=[
 {...basic('star-sigil-atelier','sigil'),id:'lab/pocket-star-sigil-atelier',type:'starsigil',titleName:'Apprentice Wizard',author:'inajob (ina_ani)',titleDisplay:'Star Sigil Atelier',driver:sigil,save:'learning-rogue:star-sigil-atelier:v1',discoverOnReady:true,lateMs:43_000,fullKind:'sigil',
  trials:['ink-loss','one-stamp','undo-only','preview','idle','host-clock'],nativeFails:['ink-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('stamped',0);await g.want('ink',4);},
  quiet:sigilHosted,ordinaryQuiet:sigilHosted,play:(g,i=8)=>g.win(i),fail:g=>g.lose(),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='one-stamp'){await g.stamp(plans[8][0]);await g.want('stamped',1);}else if(k==='undo-only'){await g.stamp([4,1,0,3,3]);await g.undo();await g.want('stamped',0);await g.want('ink',2);}else if(k==='preview'){await g.draft(plans[8][0]);await g.want('stamped',0);}await g.want('phase',0);}
 },
 {...basic('size-matters-area-studio','area'),id:'lab/pocket-size-matters-area-studio',type:'sizemattersarea',titleName:'Size Matters',author:'Jay Chugstein (jaychugstein)',titleDisplay:'Size Matters: Area Studio',driver:area,save:'learning-rogue:size-matters-area-studio:v1',lateMs:43_000,tickQualification:true,fullKind:'area',
  trials:allArea,nativeFails:['three-errors'],qualifiedTests:allArea,
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('done',0);await g.want('life',3);await g.want('areas','8,9,0');},
  quiet:hosted,ordinaryQuiet:hosted,play:(g,i=8)=>g.win(i),fail:g=>g.lose(),progress:g=>g.step(2),
  negative:async(g,k)=>{if(k==='one-wrong'){await g.step(16);await g.want('wrong',1);}else if(k==='one-correct'){await g.stream([2,16]);await g.want('done',1);}else if(k==='preview'){await g.step(2);await g.want('cursor',1);await g.want('answers',0);}else await g.step(0);await g.want('phase',0);}
 },
 {...basic('observatory-balloon','balloon'),id:'roof/pocket-observatory-balloon',type:'observatoryballoon',titleName:'Balloon Babe',author:'Jay Chugstein',titleDisplay:'Observatory Balloon Workshop',keys:balloonKeys,driver:balloon,save:balloonSave,shortMs:12_000,lateMs:47_500,fullKind:'balloon',winPhase:4,lossPhase:5,cutPhase:6,fullPhase:4,seeded:true,
  trials:['low-loss','one-high','one-low','move-only','idle','host-clock'],nativeFails:['low-loss'],qualifiedTests:['low-loss','one-high','one-low','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('strokes',0);await g.want('air',0);await g.want('qualified',0);await g.parameters();},
  quiet:balloonHosted,ordinaryQuiet:balloonHosted,play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.jump(32),
  negative:async(g,k)=>{if(k==='one-high')await g.one(32);else if(k==='one-low')await g.one(16);else if(k==='move-only')await g.press(2);await g.want('phase',0);if(k==='move-only'||k==='idle')await g.want('qualified',0);}
 },
 {...basic('panfish-observation-tank','panfish'),id:'lab/pocket-panfish-observation-tank',type:'panfishobservation',titleName:'Pocket Panfish',author:'Jay Chugstein (jaychugstein)',titleDisplay:'Pocket Panfish: Underwater Observation Tank',driver:panfish,save:'learning-rogue:panfish-observation-tank:v1',lateMs:43_000,tickQualification:true,fullKind:'panfish',
  trials:allFish,nativeFails:['weeds-loss','duplicate-loss'],qualifiedTests:allFish,
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('found',0);await g.want('integrity',3);await g.want('count',2);},
  quiet:hosted,ordinaryQuiet:hosted,play:(g,i=8)=>g.win(i),fail:(g,k)=>g.lose(k),progress:g=>g.step(1),
  negative:async(g,k)=>{if(k==='one-species'){await g.stream(shortFirst);await g.want('found',1);await g.want('observed',1);}else if(k==='move-only'){await g.step(1);await g.want('moved',1);await g.want('found',0);}else await g.step(0);await g.want('phase',0);}
 }
];
export function batch181Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch181Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch181Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,!!mode.discoverOnReady||(!!mode.tickQualification&&await g.n('ticks')>0));
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'partial real action has not finished');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch181Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch181Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');await g.want('stage',index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch181Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch181Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);assert.equal(save?.best,pts);
 if(mode.fullKind==='sigil'){assert.deepEqual(save.records,[pts,0,0,0,0,0,0,0]);assert.deepEqual(save.stars,[3,0,0,0,0,0,0,0]);}
 else if(mode.fullKind==='balloon'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);assert.deepEqual(save.stars,[3,0,0,0,0,0,0,0]);assert.deepEqual(save.peaks,[await g.n('peak'),0,0,0,0,0,0,0]);}
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch181Full(mode,g,host,1);assert.deepEqual(await record(),save);
 await proof('actual-full-cabinet-resume');
}
