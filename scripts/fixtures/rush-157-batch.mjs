import assert from 'node:assert/strict';
import {lewordDriver,lewordKeys,lewordSave,wordsFor,solutionIndex} from './leword-vocabulary-driver.mjs';
import {curlyDriver,curlyKeys,curlySave} from './tictaccurly-star-lines-driver.mjs';
import {steer,dataFields} from './bounce-gravity-rush-driver.mjs';
import {terraceDriver,terraceKeys,terraceSave,boards as terraceBoards} from './crate-terrace-workshop-driver.mjs';

const basic=(name,tag,title='title')=>({shell:'.'+name,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="'+title+'"]',audioSilent:true});
const bounceKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
// Actual simultaneous contacts: B is physically held before a directional touch,
// not an injected movement or a replacement callback. Keyboard likewise retains
// the held key until every real step completes.
function heldControls(o,keys,tag){
 let current=0,cdp,points=new Map();
 async function point(bit){const cached=points.get(bit);if(cached)return cached;
  const node=o.host.locator('[data-'+tag+'-control="'+bit+'"]'),r=await node.boundingBox();
  assert(r&&r.width>=43.9&&r.height>=43.9,'real touch has a full 44px target');
  assert(await node.evaluate(e=>{const q=e.getBoundingClientRect();return e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2));}),'actual key is reachable');
  const p={x:r.x+r.width/2,y:r.y+r.height/2,id:bit};points.set(bit,p);return p;
 }
 async function set(mask){
  if(mask===current)return;const bits=Object.keys(keys).map(Number),off=bits.filter(b=>(current&b)&&!(mask&b)),on=bits.filter(b=>(mask&b)&&!(current&b));
  if(o.touch){cdp??=await o.page.context().newCDPSession(o.page);
   if(off.length){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:mask?await Promise.all(off.map(point)):[]});for(const bit of off)points.delete(bit);}
   if(on.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(on.map(point))});
  }else{for(const b of off)await o.page.keyboard.up(keys[b]);for(const b of on)await o.page.keyboard.down(keys[b]);}
  current=mask;
 }
 async function holdKey(key){const bit=Number(Object.keys(keys).find(x=>keys[x]===key));assert(bit,'physical key '+key);await set(current|bit);return ()=>set(current&~bit);}
 return {set,holdKey};
}
function curly(o){const d=curlyDriver(o),read=async k=>{
  if(k==='phase'){const status=Number(await d.value('status'));return String(status===4?3:status===3?2:status);}
  if(k==='score')return String((await d.n('status'))===1?150:0);
  return d.value(k);
 },n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'curly '+k+'='+v);
 async function full(){for(const cell of [0,3,1,4,2])await d.place(cell);await want('phase',1);await want('moves',5);}
 return {...d,read,n,want,full,advance:o.advance};
}
function bounce(o){
 const raw=k=>o.host.getAttribute('data-bounce-'+k),read=async k=>{
  if(k==='phase'){const status=Number(await raw('status'));return String(status===2&&Number(await raw('reason'))===2?3:status);}
  if(k==='scene'){const x=await raw('scene');return x==='menu'?'title':x==='board'?'field':x;}
  return raw(k);
 };
 const n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'bounce '+k+'='+v);
 const keys=heldControls(o,bounceKeys,'bounce');
 const snap=()=>o.host.evaluate((e,fields)=>fields.map(k=>Number(e.getAttribute('data-bounce-'+k))),dataFields);
 async function drive(heat=false,until=null){let w=await n('walls');
  try{for(let i=0;i<5000;i++){const a=await snap(),get=j=>a[j];if(get(0)||until!==null&&get(3)>=until)return;
    const target=heat?get(get(5)>0?25:26):get(21+get(3)),mask=steer(get,target,heat?1e9:w);w=get(17);
    await keys.set(mask);await o.advance(17);
  }assert.fail('actual elastic route did not finish');}finally{await keys.set(0);}
 }
 async function press(k){const release=await o.hold(k);try{await o.advance(34);}finally{await release();}await o.advance(34);}
 return {raw,read,n,want,drive,press,advance:o.advance};
}
function terrace(o){const contacts=heldControls(o,terraceKeys,'terrace');const d=terraceDriver({...o,hold:contacts.holdKey});
 return {...d,advance:o.advance};
}
const quiet=async g=>{await g.want('untimed',1);await g.want('left',-1);};
const ordinary=async g=>{await g.want('untimed',0);await g.want('left',-1);};
export const batch157Modes=[
 {...basic('leword-vocabulary','leword'),id:'lab/pocket-leword-vocabulary',type:'lewordvocabulary',titleName:'LeWord',author:'Press Play On Tape',titleDisplay:'LeWord: Vocabulary Lab',keys:lewordKeys,driver:lewordDriver,save:lewordSave,cut:'cut',shortMs:40_000,lateMs:45_000,fullKind:'words',
  trials:['partial','help-only','wrong-once','invalid','exhausted','host-clock'],nativeFails:['exhausted'],qualifiedTests:['wrong-once','exhausted'],
  ready:async g=>{await g.want('phase',0);await g.want('level',8);await g.want('accepted',0);await g.want('len',0);await g.want('english',0);},
  quiet,ordinaryQuiet:ordinary,play:async(g,i)=>g.win(i,(await g.n('english'))===1,await g.n('variant')),fail:g=>g.lose(),progress:g=>g.press(2),
  negative:async(g,k)=>{const words=wordsFor(8,false),which=solutionIndex(8,1);
   if(k==='partial'){await g.type(words[which]);await g.want('len',5);await g.want('accepted',0);}
   else if(k==='help-only'){await g.press(32);await g.want('help',1);await g.press(16);await g.want('help',0);await g.want('turn',0);}
   else if(k==='wrong-once'){await g.guess(words[(which+1)%6]);await g.want('turn',1);assert((await g.read('marks')).startsWith('2,2,0,1,0'));}
   else if(k==='invalid'){const bad=String.fromCodePoint(Number((await g.read('keys')).split(',')[0])).repeat(5);await g.guess(bad);await g.want('invalid',1);await g.want('turn',0);}
   await g.want('phase',0);}
 },
 {...basic('tictaccurly-star-lines','curly'),id:'lab/pocket-tictaccurly-star-lines',type:'tictaccurly',titleName:'TicTacCurly',author:'Curly (curlyc)',titleDisplay:'TicTacCurly: After-school Star Lines',keys:curlyKeys,driver:curly,save:curlySave,cut:'cut',shortMs:18_000,lateMs:44_000,fullKind:'curly',
  trials:['cursor-only','occupied','defend-only','idle','wrong','host-clock'],nativeFails:['wrong'],qualifiedTests:['defend-only','wrong'],
  ready:async g=>{await g.want('phase',0);await g.want('moves',4);await g.want('humanmoves',0);},
  quiet,ordinaryQuiet:ordinary,play:(g,i)=>i===8?g.win():g.full(),fail:g=>g.lose(),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='cursor-only'){const c=await g.n('cursor');await g.moveTo((c+1)%9);await g.want('moves',4);}
   else if(k==='occupied'){const b=await g.board();await g.moveTo(b.findIndex(x=>x!==0));await g.press(16);await g.want('moves',4);}
   else if(k==='defend-only'){await g.defend();await g.want('moves',6);await g.want('humanmoves',1);}
   await g.want('phase',0);}
 },
 {...basic('bounce-gravity-observatory','bounce','menu'),id:'yard/pocket-bounce-gravity-observatory',type:'bouncegravity',titleName:'The Bounce: Arduboy Edition',author:'Joshimuz',titleDisplay:'Bounce Gravity Observatory',keys:bounceKeys,driver:bounce,save:bounceSave(),shortMs:24_000,lateMs:45_500,fullKind:'bounce',
  trials:['brake-only','idle','heat','up-only','jump-only','host-clock'],nativeFails:['heat'],qualifiedTests:['brake-only','heat','up-only','jump-only','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('trial',1);await g.want('lives',3);},
  quiet:g=>g.want('phase',0),ordinaryQuiet:g=>g.want('phase',0),
  play:async(g,i)=>{await g.drive();await g.want('phase',1);assert(await g.n('score')>=400);},
  fail:async g=>{await g.drive(true);await g.want('phase',2);await g.want('reason',1);await g.want('lives',0);},progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='brake-only')await g.press(32);else if(k==='up-only')await g.press(4);else if(k==='jump-only')await g.press(16);await g.want('phase',0);}
 },
 {...basic('crate-terrace-workshop','terrace'),id:'lab/pocket-crate-terrace-workshop',type:'crateterrace',titleName:'Crates3D',author:'Brian (briansm-github)',titleDisplay:'Terrace Crate Workshop',keys:terraceKeys,driver:terrace,save:terraceSave,cut:'cut',discoverOnReady:true,shortMs:24_000,lateMs:44_000,fullKind:'terrace',
  trials:['rotate-only','b-only','partial','idle','jam','host-clock'],nativeFails:['jam'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('moves',0);},
  quiet:async g=>{await g.want('phase',0);await g.want('left',-1);},ordinaryQuiet:g=>g.want('phase',0),
  play:(g,i)=>g.win(i),fail:g=>g.lose(),progress:g=>g.press(16),
  negative:async(g,k)=>{if(k==='rotate-only'){for(let i=0;i<4;i++)await g.press(16);await g.want('rotation',0);await g.want('moves',0);}
   else if(k==='b-only'){await g.press(32);await g.want('moves',0);}
   else if(k==='partial'){await g.route(terraceBoards[8].win.slice(0,4),[2]);await g.want('pushes',1);await g.want('matched',0);}
   await g.want('phase',0);}
 }
];
function bounceSave(){return 'learning-rogue:bounce-gravity-observatory:v1';}
export function batch157Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch157Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes any complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only this cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch157Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);await noScore(record,saved,mode,reach,!!mode.discoverOnReady);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine short clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g);
 else if(test==='host-clock'){const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');}
 else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch157Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch157Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 if(mode.fullKind==='bounce'){if(index)await g.press(2);await g.want('selected',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);return;}
 await g.press(16);
 if(mode.fullKind==='curly'){await g.want('scene','setup');while((await g.n('mode'))!==3)await g.press(8);await g.press(16);await g.want('scene','field');await g.want('mode',3);return;}
 await g.want('scene','levels');await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch157Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch157Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');assert(pts>0);
 if(mode.fullKind==='curly'){assert.equal(pts,150);assert.equal(save?.mode,3);assert.equal(save?.rounds,1);assert.deepEqual(save?.records?.[3],[1,0,0,2]);}
 else if(mode.fullKind==='bounce'){assert.equal(save?.open,2);assert.equal(save?.best?.[0],pts);}
 else if(mode.fullKind==='words')assert.deepEqual(save,{open:2,best:pts,cleared:1,plays:1});
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');
 if(mode.fullKind==='curly'){await g.want('rounds',1);await enterBatch157Full(mode,g,host,0);await g.want('starter',2);}
 else{await g.want('open',2);await enterBatch157Full(mode,g,host,1);}
 assert.deepEqual(await record(),save);await proof('actual-full-cabinet-resume');
}
