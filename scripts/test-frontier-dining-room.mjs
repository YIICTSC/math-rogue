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
import {householdSpots,HOUSEHOLD_TABLE} from './household';
import {yardHistoryStatus} from './yardHistory';
import {copyFor} from './ui';
const check=(ok,label)=>{if(!ok)throw Error(label)};
const home=s=>s.workshop[addressKey(s.location)];
const step=(s,a)=>{const n=play(s,a);check(n!==s,'action '+JSON.stringify(a));return n;};
const room=s=>roomKey(yardRooms(home(s))[0]);
const settings=(s,purpose)=>step(s,{type:'yard-room',room:room(s),name:'木漏れ日の食堂',purpose,roof:2});
const edge=(s,cell,direction,operation)=>step(s,{type:'edge-wall',cell,direction,operation,material:2});
function make(id,purpose='dining'){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 s.time=12;s.lastMealAt=12;s.frontier.hydration=12;s.workshop[addressKey(s.location)]={level:2,planted:[]};
 s.gold=100;s.goods.timber=100;s.goods.ore=100;s.goods.ration=2;s.hp=2;s.focus=0;s.fatigue=5;
 s=step(s,{type:'yard-floor-area',from:6,to:18,material:0,revision:s.revision});
 check(yardHistoryStatus(s).undoKind==='yard-floor-area','rectangle foundation history');
 for(const [cell,piece] of [[8,10000032],[16,HOUSEHOLD_TABLE],[13,32]])s=step(s,{type:'plot',cell,piece});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=edge(s,cell,direction,'place');
 s=edge(s,11,-1,'door');
 return settings(s,purpose);
}
const dining=s=>householdSpots(home(s)).find(p=>p.service==='pantry-meal'&&p.cell===12);
const cmd=(s,service='pantry-meal')=>({type:'household',service,cell:12,furniture:16,room:room(s),town:addressKey(s.location),revision:s.revision});
const deposit=(s,amount)=>step(s,{type:'pantry',mode:'deposit',good:'ration',amount,town:addressKey(s.location),revision:s.revision});
let base=make('dining-model');
check(dining(base)&&validRoomSettings(home(base).roomSettings,home(base)),'dining topology, new save enum');
check(play(base,cmd(base))===base,'no stored ration');
const supplied=deposit(base,2);
check(supplied.goods.ration===0&&home(supplied).pantry.ration===2,'ration store');
const oldCmd=cmd(supplied),served=step(supplied,oldCmd);
check(served.goods.ration===0&&home(served).pantry.ration===1&&served.time===supplied.time+1&&served.hp>supplied.hp&&served.focus>supplied.focus,'stored ration feeds, time and recovery');
check(served.gold===supplied.gold&&served.xp===supplied.xp&&served.inspiration===supplied.inspiration&&JSON.stringify(served.goods)===JSON.stringify(supplied.goods),'no free resources');
check(play(served,oldCmd)===served&&play(served,{...cmd(served),cell:6})===served&&play(served,{...cmd(served),town:'remote'})===served,'stale/remote/wrong cell blocked');
let compare=structuredClone(supplied);compare.goods.ration=1;
const regular=step(compare,cmd(compare,'meal'));
for(const k of ['hp','focus','fatigue','time','lastMealAt'])check(regular[k]===served[k],'meal effect unchanged '+k);
check(home(regular).pantry.ration===2&&regular.goods.ration===0,'ordinary meal remains bag-only');
let one=deposit(base,1);let last=step(one,cmd(one));check(!home(last).pantry,'last stored ration removes empty record');
let chairless=step(supplied,{type:'plot',cell:13,piece:null});check(!dining(chairless)&&play(chairless,cmd(chairless))===chairless,'real seat needed');
let noCab=step(supplied,{type:'plot',cell:8,piece:null});check(!dining(noCab)&&play(noCab,cmd(noCab))===noCab&&home(noCab).pantry.ration===2,'cabinet needed, stock preserved');
let blocked=step(supplied,{type:'plot',cell:7,piece:32});check(!dining(blocked)&&play(blocked,cmd(blocked))===blocked,'cabinet has no reachable adjoining plot');
let wrong=settings(supplied,'living');check(!dining(wrong)&&play(wrong,cmd(wrong))===wrong&&householdSpots(home(wrong)).some(p=>p.service==='meal'),'only dedicated dining room serves home stock');
let sealed=edge(supplied,11,-1,'plain');check(!dining(sealed)&&play(sealed,cmd(sealed))===sealed,'no entrance');
let roofless=edge(supplied,18,1,'remove');check(!dining(roofless),'no roof');
let away=structuredClone(supplied);away.journey.expedition={};check(play(away,cmd(away))===away,'away not allowed');
check(saveAdventure(served,null)==='saved','save dining');
const restored=loadAdventures().find(x=>x.id===served.id);
check(restored.time===served.time&&home(restored).pantry.ration===1&&home(restored).roomSettings[room(restored)].purpose==='dining'&&dining(restored),'reload new room and stock');
let current=make('dining-ui','living');
const root=createRoot(document.querySelector('main')),t=copyFor(window.language);
function render(){root.render(<PlotBuilder home={home(current)} s={current} t={t} send={a=>{const old=current;current=play(current,a);render();return old!==current}}/>)}
window.model=()=>({time:current.time,hp:current.hp,focus:current.focus,bag:current.goods.ration,stored:home(current).pantry?.ration??0,purpose:home(current).roomSettings[room(current)].purpose});
window.persist=()=>{const result=saveAdventure(current,null);const restored=loadAdventures().find(x=>x.id===current.id);return [result,restored.goods.ration,home(restored).pantry?.ration,home(restored).roomSettings[room(restored)].purpose,restored.time];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,locale,walk] of [[568,320,'ENGLISH','Test walk here'],[390,844,'JAPANESE','ここから試し歩き'],[844,390,'HIRAGANA','ためしあるき'],[1200,850,'JAPANESE','ここから試し歩き']]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.addInitScript(value=>window.language=value,locale);
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
  await p.goto('http://localhost/');for(const css of ['adventure','frontierLayout','frontierParameters'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-room-settings] summary').tap();
  await p.locator('[data-room-purpose]').selectOption('dining');
  await p.locator('[data-room-save]').tap();await p.waitForFunction(()=>window.model().purpose==='dining');
  await p.locator('[data-pantry-good]').selectOption('ration');
  await p.locator('[data-pantry-deposit="2"]').tap();await p.waitForFunction(()=>window.model().stored===2&&window.model().bag===0);
  await p.locator('[data-plot="10"]').tap();await p.getByRole('button',{name:walk,exact:true}).tap();
  await p.locator('[data-door-toggle]').tap();
  await p.locator('[data-yard-walk="1"]').tap();await p.locator('[data-yard-walk="1"]').tap();
  const service=p.locator('[data-household-service="pantry-meal"]');
  await service.waitFor();assert.equal(await service.isEnabled(),true);assert.equal(await p.locator('[data-household-service="meal"]').isDisabled(),true);
  const before=await p.evaluate(()=>window.model());
  if(process.env.SHOTS){
   mkdirSync(process.env.SHOTS,{recursive:true});
   await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
   await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/dining-yard-'+width+'.png'});
   await p.locator('[data-household-life]').screenshot({path:process.env.SHOTS+'/dining-actions-'+width+'.png'});
  }
  await service.tap();await p.waitForFunction(()=>window.model().stored===1);
  const after=await p.evaluate(()=>window.model());assert.equal(after.bag,0);assert.equal(after.time,before.time+1);assert.ok(after.hp>before.hp&&after.focus>before.focus);
  assert.deepEqual(await p.evaluate(()=>window.persist()),['saved',0,1,'dining',after.time]);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
  console.log('Dining room pantry service + plot walk + save',width,height,locale,'passed');await p.close();
 }
}finally{await browser.close();}
