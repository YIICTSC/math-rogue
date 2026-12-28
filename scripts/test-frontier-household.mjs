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
import {roomKey,yardRooms} from './plot';
import {householdSpots,HOUSEHOLD_BED,HOUSEHOLD_TABLE} from './household';
const check=(ok,label)=>{if(!ok)throw new Error(label)};
const home=s=>s.workshop[addressKey(s.location)];
function step(s,a){const n=play(s,a);check(n!==s,'step '+JSON.stringify(a));return n}
function make(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 s.time=12;s.lastMealAt=12;s.workshop[addressKey(s.location)]={level:2,planted:[]};s.gold=100;
 s.goods.timber=60;s.goods.ore=60;s.goods.ration=4;s.hp=2;s.focus=0;s.fatigue=5;
 for(const [cell,piece] of [[6,HOUSEHOLD_BED],[16,HOUSEHOLD_TABLE],[13,32]])s=step(s,{type:'plot',cell,piece});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=step(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 const r=yardRooms(home(s))[0];check(r.cells.length===9,'room9');
 s=step(s,{type:'yard-room',room:roomKey(r),name:'陽だまりの間',purpose:'living',roof:2});
 return s;
}
const cmd=(s,service,cell,furniture)=>({type:'household',service,cell,furniture,room:roomKey(yardRooms(home(s))[0]),town:addressKey(s.location),revision:s.revision});
let sealed=make('sealed');check(householdSpots(home(sealed)).length===0,'no household through sealed walls');
check(play(sealed,cmd(sealed,'sleep',11,6))===sealed,'sealed rest rejected');
let furnished=step(sealed,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});
check(householdSpots(home(furnished)).some(p=>p.service==='sleep'&&p.cell===11),'bed spot');
check(householdSpots(home(furnished)).some(p=>p.service==='meal'&&p.cell===12),'meal spot');
check(play(furnished,cmd(furnished,'sleep',10,6))===furnished,'outside rejected');
let mealCmd=cmd(furnished,'meal',12,16),meal=step(furnished,mealCmd);
check(meal.goods.ration===furnished.goods.ration-1&&meal.hp>furnished.hp&&meal.time===furnished.time+1,'real meal');
check(play(meal,mealCmd)===meal,'stale action rejected');
let bedCmd=cmd(meal,'sleep',11,6),rest=step(meal,bedCmd);
check(rest.time===meal.time+6&&rest.hp>=meal.hp&&rest.fatigue===0,'real rest');
check(play(rest,bedCmd)===rest,'stale rest rejected');
const legacy=step(furnished,{type:'rest',rest:'home'});check(legacy.time===furnished.time+8,'legacy rest unchanged');
let chairless=step(furnished,{type:'plot',cell:13,piece:null});
check(!householdSpots(home(chairless)).some(p=>p.service==='meal'),'real chair required');
let roofless=step(furnished,{type:'edge-wall',cell:18,direction:1,operation:'remove'});
check(!householdSpots(home(roofless)).length,'removed boundary invalidates room');
let guest=step(furnished,{type:'yard-room',room:roomKey(yardRooms(home(furnished))[0]),name:'客室',purpose:'guest',roof:2});
check(householdSpots(home(guest)).some(p=>p.service==='sleep')&&!householdSpots(home(guest)).some(p=>p.service==='meal'),'guest use');
check(saveAdventure(rest,null)==='saved','save');let restored=loadAdventures().find(x=>x.id===rest.id);
check(restored.time===rest.time&&restored.goods.ration===rest.goods.ration&&householdSpots(home(restored)).length===householdSpots(home(rest)).length,'restore');
let current=step(make('household-ui'),{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});
const root=createRoot(document.querySelector('main'));
function render(){root.render(<PlotBuilder home={home(current)} s={current} t={v=>v[0]} send={a=>{const old=current;current=play(current,a);render();return old!==current}}/>)}
window.model=()=>({hp:current.hp,time:current.time,ration:current.goods.ration,fatigue:current.fatigue});
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
 return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-household-life]').waitFor();
 await p.locator('[data-plot="10"]').tap();
 await p.getByRole('button',{name:'ここから試し歩き'}).tap();
 await p.locator('[data-door-toggle]').tap();
 await p.locator('[data-yard-walk="1"]').tap();
 await p.locator('[data-household-service="sleep"]').waitFor();
 assert.equal(await p.locator('[data-plot="11"][data-household-plot="true"]').count(),1);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-household-life]').screenshot({path:process.env.SHOTS+'/household-bed-'+width+'.png'});await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/household-yard-'+width+'.png'});}
 await p.locator('[data-yard-walk="1"]').tap();
 if(process.env.SHOTS)await p.locator('[data-household-life]').screenshot({path:process.env.SHOTS+'/household-meal-'+width+'.png'});
 const before=await p.evaluate(()=>window.model());
 await p.locator('[data-household-service="meal"]').tap();
 await p.waitForFunction(n=>window.model().ration===n,before.ration-1);
 await p.locator('[data-household-service="sleep"]').tap();
 await p.waitForFunction(n=>window.model().time===n,before.time+7);
 assert.equal((await p.evaluate(()=>window.model())).fatigue,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('Household '+width+'x'+height+' passed');
}}finally{await browser.close();}
