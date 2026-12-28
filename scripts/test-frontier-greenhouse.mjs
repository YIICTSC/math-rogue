import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures} from './save';
import {addressKey} from './world';
import {roomKey,yardRooms,validRoomSettings} from './plot';
import {greenhouseBeds} from './household';
import {cropPlan,cropHours,cropYield,validCrops} from './crops';
import {yardHistoryStatus} from './yardHistory';
import {copyFor} from './ui';
const check=(ok,label)=>{if(!ok)throw Error(label)};
const home=s=>s.workshop[addressKey(s.location)];
const step=(s,a)=>{const n=play(s,a);check(n!==s,'action '+JSON.stringify(a));return n;};
const room=s=>roomKey(yardRooms(home(s))[0]);
const settings=(s,purpose)=>step(s,{type:'yard-room',room:room(s),name:'霜の温室',purpose,roof:2});
const edge=(s,cell,direction,operation)=>step(s,{type:'edge-wall',cell,direction,operation,material:2});
const action=(s,mode,kind='grain',cropId)=>({type:'crop',mode,kind,cropId,town:addressKey(s.location),revision:s.revision});
function make(id,purpose='greenhouse'){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 s.time=516;s.lastMealAt=516;s.frontier.hydration=516;s.workshop[addressKey(s.location)]={level:2,planted:[]};
 s.gold=100;s.goods.timber=100;s.goods.ore=100;s.goods.seed=5;
 s=step(s,{type:'yard-floor-area',from:6,to:18,material:0,revision:s.revision});
 for(const [cell,piece] of [[8,10000140],[16,10000060],[19,10000140]])s=step(s,{type:'plot',cell,piece});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=edge(s,cell,direction,'place');
 s=edge(s,11,-1,'door');s=edge(s,7,-5,'window');
 return settings(s,purpose);
}
let base=make('greenhouse-model');
check(greenhouseBeds(home(base)).has(8)&&greenhouseBeds(home(base)).size===1,'only indoor protected planter');
check(validRoomSettings(home(base).roomSettings,home(base)),'valid greenhouse purpose');
check(cropPlan(base,home(base),'grain').ready===base.time+24,'eight hours saved in frost week');
for(const altered of [settings(base,'garden'),edge(base,11,-1,'toggle'),edge(base,7,-5,'plain'),edge(base,18,1,'remove'),step(base,{type:'plot',cell:16,piece:null})]){
 check(greenhouseBeds(home(altered)).size===0&&!cropPlan(altered,home(altered),'grain').protected,'construction conditions matter');
}
const spring={...base,time:10};check(!cropPlan(spring,home(spring),'grain').protected,'nonfrost retains normal growth');
const sow=action(base,'sow');let planted=step(base,sow);
check(planted.goods.seed===base.goods.seed-1&&planted.time===base.time+1&&home(planted).crops[0].protected&&home(planted).crops[0].ready===base.time+24&&play(planted,sow)===planted,'real seed, clock and replay');
check(!cropPlan(planted,home(planted),'grain').protected,'second outdoor bed is normal');
const altered=edge(planted,7,-5,'plain');check(home(altered).crops[0].ready===home(planted).crops[0].ready,'no time changes after sowing');
const malformed=structuredClone(home(planted).crops);malformed[0].ready--;check(!validCrops(malformed,planted.time),'forged shortened date rejected');
check(saveAdventure(planted,null)==='saved','save greenhouse');
const restored=loadAdventures().find(x=>x.id===planted.id);check(JSON.stringify(home(restored))===JSON.stringify(home(planted)),'exact saved house/crop');
let current=make('greenhouse-ui','garden');
const root=createRoot(document.querySelector('main')),t=copyFor(window.language);
function render(){root.render(<><button data-rest onClick={()=>{current=step(current,{type:'rest',rest:'home'});render()}}>8h home rest</button><PlotBuilder home={home(current)} s={current} t={t} send={a=>{const old=current;current=play(current,a);render();return old!==current}}/></>)}
window.model=()=>({time:current.time,seed:current.goods.seed,grain:current.goods.grain,crops:home(current).crops??[],protected:greenhouseBeds(home(current)).size,purpose:home(current).roomSettings[room(current)].purpose});
let savedRevision=null;window.persist=()=>{const result=saveAdventure(current,savedRevision);if(result==='saved')savedRevision=current.revision;const restored=loadAdventures().find(x=>x.id===current.id);return [result,JSON.stringify(home(restored))===JSON.stringify(home(current))];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,locale] of [[568,320,'ENGLISH'],[390,844,'JAPANESE'],[844,390,'HIRAGANA'],[1200,850,'JAPANESE']]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(value=>window.language=value,locale);
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
  await p.goto('http://localhost/');for(const css of ['adventure','frontierLayout','frontierParameters'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-room-settings] summary').tap();
  await p.locator('[data-room-purpose]').selectOption('greenhouse');
  await p.locator('[data-room-save]').tap();await p.waitForFunction(()=>window.model().purpose==='greenhouse');
  await p.locator('[data-crop-panel] summary').tap();
  const sow=p.locator('[data-crop-sow="grain"]');assert.equal(await sow.getAttribute('data-greenhouse-protected'),'true');assert.equal(await p.locator('[data-greenhouse-beds]').getAttribute('data-greenhouse-beds'),'1');
  const before=await p.evaluate(()=>window.model());await sow.tap();await p.waitForFunction(()=>window.model().crops.length===1);
  assert.equal(await sow.getAttribute('data-greenhouse-protected'),null);
  assert.equal(await p.locator('[data-greenhouse-crop]').count(),1);
  const planted=await p.evaluate(()=>window.model());assert.equal(planted.seed,before.seed-1);assert.equal(planted.crops[0].ready,before.time+24);assert.deepEqual(await p.evaluate(()=>window.persist()),['saved',true]);
  if(process.env.SHOTS&&[390,1200].includes(width)){
   mkdirSync(process.env.SHOTS,{recursive:true});
   await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
   await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/greenhouse-yard-'+width+'.jpg',type:'jpeg',quality:85});
   await p.locator('[data-crop-panel]').screenshot({path:process.env.SHOTS+'/greenhouse-crops-'+width+'.jpg',type:'jpeg',quality:85});
  }
  const harvest=p.locator('[data-crop-harvest]');assert.equal(await harvest.isDisabled(),true);
  for(let i=0;i<3;i++)await p.locator('[data-rest]').tap();
  assert.equal(await harvest.isEnabled(),true);await harvest.tap();await p.waitForFunction(()=>window.model().crops.length===0);
  const after=await p.evaluate(()=>window.model());assert.equal(after.grain,before.grain+3);assert.equal(after.time,before.time+26);
  assert.deepEqual(await p.evaluate(()=>window.persist()),['saved',true]);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
  console.log('Greenhouse room, winter crop sow and real harvest/save',width,height,locale,'passed');await p.close();
 }
}finally{await browser.close();}
