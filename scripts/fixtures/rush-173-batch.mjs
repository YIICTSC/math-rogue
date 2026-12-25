import assert from 'node:assert/strict';
import {towerDriver,towerKeys,towerSave} from './jumping-jack-windgate-driver.mjs';
import {prismDriver,prismKeys,prismSave,routes as prismRoutes} from './prism-cargo-driver.mjs';
import {skyHarvestDriver,skyHarvestKeys,skyHarvestSave} from './sky-harvest-driver.mjs';
import {triformDriver,triformKeys,triformSave,routes as triRoutes} from './tri-form-relay-driver.mjs';
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true});
function heldControls(o,keys,tag){
 let current=0,cdp,points=new Map();
 async function point(bit){const cached=points.get(bit);if(cached)return cached;
  const node=o.host.locator('[data-'+tag+'-control="'+bit+'"]'),r=await node.boundingBox();
  assert(r&&r.width>=43.9&&r.height>=43.9,'actual touch has full 44px target');
  assert(await node.evaluate(e=>{const q=e.getBoundingClientRect();return e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2));}),'actual key reachable');
  const p={x:r.x+r.width/2,y:r.y+r.height/2,id:bit};points.set(bit,p);return p;
 }
 async function set(mask){if(mask===current)return;const bits=Object.keys(keys).map(Number),off=bits.filter(b=>(current&b)&&!(mask&b)),on=bits.filter(b=>(mask&b)&&!(current&b));
  if(o.touch){cdp??=await o.page.context().newCDPSession(o.page);if(off.length){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:mask?await Promise.all(off.map(point)):[]});for(const bit of off)points.delete(bit);}
   if(on.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(on.map(point))});}
  else{for(const b of off)await o.page.keyboard.up(keys[b]);for(const b of on)await o.page.keyboard.down(keys[b]);}
  current=mask;
 }
 return {set};
}
function byKey(o,keys,tag){
 if(!o.touch)return {...o,hold:k=>{const mask=Number(Object.keys(keys).find(n=>keys[n]===k));assert(mask,'real physical key '+k);return o.hold(mask);}};
 const controls=heldControls(o,keys,tag);let mask=0;
 return {...o,hold:async k=>{const bit=Number(Object.keys(keys).find(n=>keys[n]===k));assert(bit&&!(mask&bit),'real physical key '+k);mask|=bit;await controls.set(mask);return async()=>{mask&=~bit;await controls.set(mask);};}};
}
function tower(o){const d=towerDriver(o),read=k=>d.value(k==='phase'?'status':k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'tower '+k+'='+v);return {...d,read,n,want};}
const prism=o=>prismDriver(byKey(o,prismKeys,'prism'));
const harvest=o=>skyHarvestDriver(byKey(o,skyHarvestKeys,'harvest'));
const triform=o=>triformDriver(byKey(o,triformKeys,'triform'));
const hosted=async g=>{await g.want('left',-1);await g.want('untimed',1);};
export const batch173Modes=[
 {...basic('jumping-jack-windgate','tower'),id:'roof/pocket-jumping-jack-windgate',type:'windgatetower',titleName:'Jumping Jack',author:'marggines',titleDisplay:'Jumping Jack: Windgate Tower',keys:towerKeys,driver:tower,save:towerSave,cut:'cut',shortMs:20_000,lateMs:43_500,fullKind:'tower',
  trials:['natural-fall','move-only','up-only','idle','b-only','host-clock'],nativeFails:['natural-fall'],qualifiedTests:['natural-fall','move-only','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('trial',1);await g.want('stage',0);await g.want('layer',0);await g.want('target',3);await g.want('actions',0);},
  quiet:hosted,ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);},play:g=>g.win(),fail:g=>g.lose(),
  progress:async g=>{await g.press(2);assert(await g.n('actions')>0);},
  negative:async(g,k)=>{if(k==='move-only'){await g.press(2);assert(await g.n('actions')>0);}else if(k==='up-only')await g.press(4);else if(k==='b-only')await g.press(32);await g.want('phase',0);await g.want('layer',0);}
 },
 {...basic('prism-cargo-path','prism'),id:'lab/pocket-prism-cargo-path',type:'prismcargo',titleName:'LaserTank (Arduboy FX port)',author:'Peter Brown / Jim Kindley',titleDisplay:'Prism Cargo Path',keys:prismKeys,driver:prism,save:prismSave,cut:'cut',discoverOnReady:true,shortMs:20_000,lateMs:47_000,fullKind:'prism',
  trials:['fall-water','b-preview','a-only','one-bridge','idle','host-clock'],nativeFails:['fall-water'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('actions',0);await g.want('bridges',0);await g.want('goal',1);},
  quiet:hosted,ordinaryQuiet:hosted,play:(g,i=8)=>g.win(i),fail:g=>g.lose(),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='b-preview'){await g.press(32);await g.want('pulses',0);await g.want('bridges',0);}else if(k==='a-only'){await g.press(16);await g.want('bridges',0);}else if(k==='one-bridge'){await g.route(prismRoutes[8].win.slice(0,8));await g.want('bridges',1);await g.want('reflections',1);}await g.want('phase',0);}
 },
 {...basic('sky-harvest','harvest'),id:'yard/pocket-sky-harvest',type:'skyharvest',titleName:'Pyoro (Arduboy adaptation reference)',author:'Thesola10',titleDisplay:'Sky Harvest: Falling Canopies',keys:skyHarvestKeys,driver:harvest,save:skyHarvestSave,cut:'cut',discoverOnReady:true,shortMs:20_000,nativeFinite:true,fullKind:'harvest',
  trials:['idle','first-miss-loss','partial-one-loss','partial-two-loss','left-then-loss','right-then-loss'],nativeFails:['idle','first-miss-loss','partial-one-loss','partial-two-loss','left-then-loss','right-then-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('caught',0);await g.want('quota',3);},
  quiet:hosted,ordinaryQuiet:hosted,play:g=>g.win(),fail:async(g,k='idle')=>{if(k==='first-miss-loss')await g.firstMiss();else if(k==='partial-one-loss')await g.partial(1);else if(k==='partial-two-loss')await g.partial(2);else if(k==='left-then-loss'||k==='right-then-loss')for(let i=0;i<6;i++)await g.step(k==='left-then-loss'?1:2);await g.lose();},
  progress:g=>g.press(16),negative:async()=>assert.fail('intrinsic harvest failures have actual native outcomes')
 },
 {...basic('tri-form-relay','triform'),id:'yard/pocket-tri-form-relay',type:'triformrelay',titleName:'MannBärSchwein (Arduboy Game Jam 5 rules reference)',author:'PMunch',titleDisplay:'Tri-Form Relay',keys:triformKeys,driver:triform,save:triformSave,cut:'cut',discoverOnReady:true,shortMs:20_000,lateMs:47_250,fullKind:'triform',
  trials:['fall-valley','wrong-gate','form-only','jump-only','partial-relay','host-clock'],nativeFails:['fall-valley'],qualifiedTests:[],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('form',0);await g.want('collected',0);await g.want('gates',0);},
  quiet:hosted,ordinaryQuiet:hosted,lateHold:g=>g.waitTicks(315),play:(g,i=8)=>g.win(i),fail:g=>g.lose(),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='wrong-gate'){await g.press(32);await g.route([2,2,2,2,2]);assert(await g.n('blocked')>0);await g.want('gates',0);await g.want('collected',0);}else if(k==='form-only'){await g.route([32,32,32]);await g.want('form',0);}else if(k==='jump-only')await g.press(16);else if(k==='partial-relay'){await g.route(triRoutes[8].win.slice(0,6));await g.want('collected',1);await g.want('gates',1);await g.want('ground',1);}await g.want('phase',0);}
 }
];
export function batch173Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch173Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch173Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);await noScore(record,saved,mode,reach,!!mode.discoverOnReady);
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');}
 else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch173Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch173Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);
 if(mode.fullKind==='tower'){await g.want('scene','select');if(index)await g.press(2);await g.want('selected',index);await g.press(16);}
 else{await g.want('scene','levels');await g.want('stage',index);await g.press(16);}
 await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch173Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch173Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);
 if(mode.fullKind==='tower'){assert.equal(save?.scores[0],pts);assert.equal(save?.best,pts);assert.equal(save?.draft,null);}
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);
 assert.deepEqual(await record(),save,'the completed board record survives reload before the next real board starts');
 await enterBatch173Full(mode,g,host,1);
 if(mode.fullKind==='tower'){
  // Windgate saves its actual active stage and physical input history. Starting
  // stage two can legitimately write an idle frame before this observation.
  await g.press(2);await reach(async()=>{const r=await record();return r?.draft?.stage===1&&r.draft.commands.some(([mask,n])=>(mask&2)!==0&&n>0);},'next real moving tower saves its actual input history');
  const resumed=await record();assert.deepEqual({...resumed,draft:null},save,'completed first tower and unlock record remain byte-equivalent');
  assert.equal(resumed.draft.stage,1);assert(resumed.draft.commands.every(([mask,n])=>Number.isInteger(mask)&&(mask&~19)===0&&Number.isInteger(n)&&n>0));await g.want('phase',0);
 }else assert.deepEqual(await record(),save);
 await proof('actual-full-cabinet-resume');
}
