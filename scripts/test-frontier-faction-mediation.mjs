import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';
import {PeoplePanel} from './Town';import {adventureTransition as play} from './engine';import {defaultCharacter,startAdventure} from './state';import {FACTIONS,mediationQuote,standing} from './factions';import {townAt,residentsAt,addressKey,atOffset,dayAt} from './world';import {marketPrice,travelHours} from './life';import {saveAdventure,loadAdventures,deleteAdventure} from './save';import {GOOD_IDS} from './content';
const check=(b,m)=>{if(!b)throw Error(m)};
const addresses=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:'bellreach',x,y}));
const make=(location,id='mediation-model')=>{const s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);s.location=location;s.knownTowns={[addressKey(location)]:location};return s};
const clock=(s,time)=>({...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}});
const act=(s,id)=>({type:'faction-mediation',resident:id,revision:s.revision});
function ready(location,id='mediation-model'){
 let s=clock(make(location,id),8);
 const broker=residentsAt(location).find(r=>r.role==='broker');
 const local=townAt(location).biome,rival=FACTIONS[local].rival;
 const other=addresses.find(a=>townAt(a).biome===rival);
 s.knownTowns[addressKey(other)]=other;
 s=play(s,{type:'social',id:broker.id,verb:'talk'});
 s=clock(s,32);s=play(s,{type:'social',id:broker.id,verb:'talk'});
 s.fieldwork.standing[local]=6;s.fieldwork.standing[rival]=2;
 s.goods[FACTIONS[local].gift]=3;s.goods[FACTIONS[rival].gift]=3;
 return {s,broker,local,rival,other};
}
let count=0;
for(const loc of addresses){
 const {s,broker,local,rival,other}=ready(loc,'mediation-'+townAt(loc).biome);
 const id=broker.id,q=mediationQuote(s,id);check(q.allowed,'eligible');
 const unvisited={...s,knownTowns:{[addressKey(loc)]:loc}};check(play(unvisited,act(unvisited,id))===unvisited,'visit rival required');
 const untrusted={...s,friends:{}};check(play(untrusted,act(untrusted,id))===untrusted,'trust required');
 const sleeping=clock(s,48);check(play(sleeping,act(sleeping,id))===sleeping,'working hours');
 const empty={...s,goods:{...s.goods,[FACTIONS[rival].gift]:0}};check(play(empty,act(empty,id))===empty,'cost blocked atomically');
 check(play(s,{...act(s,id),revision:s.revision-1})===s,'stale action');
 check(play(s,act(s,residentsAt(loc).find(r=>r.role==='host').id))===s,'only broker');
 const unilateral=play(s,{type:'faction-favor',resident:id});check(standing(unilateral,local)===8&&standing(unilateral,rival)===1,'old unilateral still works');check(play(unilateral,act(unilateral,id))===unilateral,'shared quota');
 const result=play(s,act(s,id));check(standing(result,local)===7&&standing(result,rival)===3,'both helpful');
 check(result.time===s.time+2&&result.gold===s.gold&&result.revision===s.revision+1,'real time and no free gold');
 check(GOOD_IDS.every(g=>result.goods[g]===s.goods[g]-(q.costs[g]??0)),'exact receipt');
 check(result.fieldwork.lastFavor[local]===dayAt(s.time)&&result.fieldwork.lastFavor[rival]===dayAt(s.time),'both daily slots');
 check(play(result,act(result,id))===result,'repeat denied');check(play(result,{type:'faction-favor',resident:id})===result,'unilateral denied same day');
 const atRival={...result,location:other};const rb=residentsAt(other).find(r=>r.role==='broker');check(play(atRival,{type:'faction-favor',resident:rb.id})===atRival,'remote other favor same day denied');
 const before={...result,fieldwork:{...result.fieldwork,standing:{...s.fieldwork.standing}}};
 check(marketPrice(result,'relic',false)===marketPrice(before,'relic',false)-1,'actual allied price');
 const rivalBefore={...before,location:other};
 check(marketPrice(atRival,'relic',false)===marketPrice(rivalBefore,'relic',false)-1,'actual rival friendly price');
 const wallet={...result,gold:100};const purchased=play(wallet,{type:'trade',good:'thread',sell:false});check(purchased.gold===100-marketPrice(wallet,'thread',false)&&purchased.goods.thread===wallet.goods.thread+1,'actual market purchase at new price');
 check([0,1,2,3].some(d=>travelHours(result,atOffset(loc,d))<travelHours(before,atOffset(loc,d))),'actual allied road discount');
 check(saveAdventure(result,null)==='saved','save');const restored=loadAdventures().find(k=>k.id===result.id);check(JSON.stringify(restored.fieldwork)===JSON.stringify(result.fieldwork),'round-trip both standings');deleteAdventure(result.id);
 count++;
}
const {s,broker,local,rival}=ready(addresses[0],'mediation-ui');
let current=s,language=0;const root=createRoot(document.querySelector('main'));
function draw(){flushSync(()=>root.render(<PeoplePanel state={current} send={a=>{const next=play(current,a);const changed=next!==current;current=next;draw();return changed}} t={v=>v[language]??v[0]}/>))}
window.setLang=l=>{language=l;draw()};window.broker=broker.id;window.state=()=>({current,local,rival,price:marketPrice(current,'relic',false),count});
window.reload=()=>{const expected=loadAdventures().find(k=>k.id===current.id)?.revision??null;check(saveAdventure(current,expected)==='saved','ui save');current=loadAdventures().find(k=>k.id===current.id);draw()};
draw();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const file='public'+new URL(r.request().url()).pathname;if(file==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(file)?r.fulfill({path:file}):r.abort()});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
 const select=p.locator('.sa-resident-picker select');await select.selectOption(await p.evaluate(()=>window.broker));
 const panel=p.locator('[data-faction-mediation]'),button=p.locator('[data-mediate-factions]');await panel.waitFor();assert.equal(await button.isDisabled(),false);
 const before=await p.evaluate(()=>window.state());assert.equal(before.count,6);
 for(const [language,expected] of [[1,'Support the joint project'],[2,'きょうどうけいかくに きょうりょくする'],[0,'共同計画に協力する']]){await p.evaluate(l=>window.setLang(l),language);assert.ok((await button.textContent()).includes(expected));}
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await panel.screenshot({path:process.env.SHOTS+'/faction-mediation-before-'+width+'.jpg',type:'jpeg'});}
 await button.tap();await p.waitForFunction(()=>document.querySelector('[data-mediate-factions]')?.disabled);const after=await p.evaluate(()=>window.state());
 assert.equal(after.current.fieldwork.standing[after.local],7);assert.equal(after.current.fieldwork.standing[after.rival],3);assert.equal(after.current.gold,before.current.gold);assert.equal(after.price,before.price-1);
 await p.evaluate(()=>window.reload());assert.equal(await button.isDisabled(),true);assert.deepEqual(await p.evaluate(()=>window.state().current.fieldwork),after.current.fieldwork);
 if(process.env.SHOTS){await panel.screenshot({path:process.env.SHOTS+'/faction-mediation-after-'+width+'.jpg',type:'jpeg'});}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await p.close();console.log('PASS bilateral mediation, 6 regional models, shared quota, actual market/road effects, save',width,height);
}}finally{await browser.close()}
