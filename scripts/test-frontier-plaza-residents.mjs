import './frontier-webp.mjs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {townDistricts} from './TownDistrictView';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {residentsAt,residentRoutine} from './world';
const initial=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'plaza-ui');
const clock=(s,time)=>({...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}});
let current=clock(initial,20),locale=0;
const people=residentsAt(current.location);
const root=createRoot(document.querySelector('main'));
const render=()=>root.render(<WorldMap state={current} t={v=>v[locale]??v[0]} send={a=>{const old=current;current=play(current,a);render();return old!==current}}/>);
window.clock=(h,role)=>{current=clock({...current,followers:role?[people.find(x=>x.role===role).id]:[]},h);render()};
window.language=n=>{locale=n;render()};
window.remote=()=>{const r=residentsAt({...current.location,x:current.location.x+1})[1];current={...current,followers:[r.id],friends:{...current.friends,[r.id]:{resident:r,trust:4,visitedDay:0,offeredDay:0}}};render();return r.id};
window.snapshot=()=>({time:current.time,revision:current.revision,friends:current.friends,location:current.location});
window.expected=()=>townDistricts(current).filter(g=>g.id==='square'||g.id==='party').flatMap(g=>g.people.map(p=>({role:p.resident.role,id:p.resident.id,follower:p.follower}))).sort((a,b)=>a.role.localeCompare(b.role));
render();
`},bundle:true,write:false,loader:{'.css':'empty'},jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'no-preference'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{margin:auto;height:100dvh}button{padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main" data-town-view="true"></main></div>'});
 return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addStyleTag({path:dir+'/townPlaza.css'});await p.addStyleTag({path:dir+'/cityField.css'});await p.addStyleTag({path:dir+'/cityInterior.css'});await p.addScriptTag({content:outputFiles[0].text});
 const switches=p.locator('.sa-atlas-switch>button');
 await switches.last().waitFor({state:'visible'});
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/map-before-'+width+'.jpg',type:'jpeg'});}
 const geometry=await switches.evaluateAll(nodes=>nodes.map(el=>{
  const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  const parent=el.parentElement,style=getComputedStyle(parent),c=parent.getBoundingClientRect();
  return {label:el.textContent,rect:{x:b.x,y:b.y,w:b.width,h:b.height},hit:el.contains(hit),actual:hit?.outerHTML.slice(0,180),layout:style.display,columns:style.gridTemplateColumns,parent:{x:c.x,y:c.y,w:c.width,h:c.height}};
 }));
 console.log('Map header buttons '+width+'×'+height+' '+JSON.stringify(geometry));
 assert(geometry.every(x=>x.rect.w>=24&&x.rect.h>=24&&x.hit),'Map header buttons must be physically tappable: '+JSON.stringify(geometry));
 await p.locator('[data-enter-trail]').tap();await p.locator('[data-visit-plaza]').tap();
 await p.locator('[data-plaza="square"]').waitFor();
 async function check(){
   const expected=await p.evaluate(()=>window.expected());
   await p.waitForFunction(expected=>JSON.stringify([...document.querySelectorAll('[data-plaza-resident]')].map(e=>({role:e.getAttribute('data-plaza-resident'),id:e.getAttribute('data-plaza-resident-id'),follower:e.getAttribute('data-plaza-party')==='true'})).sort((a,b)=>a.role.localeCompare(b.role)))===JSON.stringify(expected),expected);
   assert.deepEqual(await p.locator('[data-plaza-resident]').evaluateAll(x=>x.map(e=>({role:e.getAttribute('data-plaza-resident'),id:e.getAttribute('data-plaza-resident-id'),follower:e.getAttribute('data-plaza-party')==='true'})).sort((a,b)=>a.role.localeCompare(b.role))),expected);
   assert.equal(await p.locator('[data-plaza-resident] [data-resident-full-body]').count(),expected.length);
   await p.locator('[data-plaza-resident] image').evaluateAll(x=>Promise.all(x.map(el=>{const i=new Image();i.src=el.href.baseVal;return i.decode()})));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 }
 await check();
 const before=await p.evaluate(()=>window.snapshot());
 const intended=await p.locator('[data-plaza-resident="smith"]').getAttribute('data-plaza-resident-id');
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/plaza-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-plaza-resident="smith"] > rect').tap();
 await p.waitForFunction(()=>{const el=document.querySelector('[data-walker]');return el&&Number(el.getAttribute('data-walker'))<240&&el.getAttribute('data-plaza-hero-face')==='3';});
 await p.locator('[data-plaza="resident"]').waitFor();
 assert.equal(await p.locator('.sa-resident-picker select').inputValue(),intended);
 assert.deepEqual(await p.evaluate(()=>window.snapshot()),before);
 await p.locator('[data-resident-talk]').tap();const after=await p.evaluate(()=>window.snapshot());
 assert.equal(after.time,before.time+1);assert.ok(after.friends[intended].trust>=1);
 await p.locator('[data-plaza-back]').tap();await check();
 assert.equal(await p.locator('[data-walker]').getAttribute('data-walker'),'213');assert.equal(await p.locator('[data-walker]').getAttribute('data-plaza-hero-face'),'3');
 for(const h of [5,8,12,19,23,3]){await p.evaluate(h=>window.clock(h),h);await check();}
 assert.equal(await p.locator('[data-plaza-resident]').count(),0);
 await p.evaluate(()=>window.clock(3,'smith'));await check();
 assert.equal(await p.locator('[data-plaza-resident="smith"][data-plaza-party="true"]').count(),1);
 await p.locator('[data-plaza-name="smith"]').tap();await p.locator('[data-plaza="resident"]').waitFor();
 assert.equal(await p.locator('.sa-resident-picker select').inputValue(),intended);
 await p.locator('[data-plaza-back]').tap();
 const remote=await p.evaluate(()=>window.remote());
 await p.locator('[data-plaza-resident][data-plaza-remote="true"]').waitFor();
 assert.equal(await p.locator('[data-plaza-resident][data-plaza-remote="true"]').getAttribute('data-plaza-resident-id'),remote);
 const remoteBefore=await p.evaluate(()=>window.snapshot());
 await p.locator('[data-plaza-resident][data-plaza-remote="true"] > rect').tap();await p.locator('[data-plaza="party"] .sa-party').waitFor();
 assert.equal(await p.locator('[data-plaza="party"] .sa-companion-order').count(),1);
 assert.deepEqual(await p.evaluate(()=>window.snapshot()),remoteBefore);
 await p.locator('[data-plaza-back]').tap();await p.evaluate(()=>window.clock(12));await check();
 await p.locator('[data-plaza-districts]').tap();await p.locator('[data-plaza="districts"] [data-town-districts]').waitFor();
 assert.equal(await p.locator('[data-town-district="dining"] [data-resident-full-body]').count(),5);assert.equal(await p.locator('[data-town-district="market"] [data-district-resident="broker"]').count(),1);
 if(process.env.SHOTS){await p.locator('[data-town-district="dining"]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/dining-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-district-resident="host"]').tap();await p.locator('.sa-resident-picker select').waitFor();assert.match(await p.locator('.sa-resident-picker select').inputValue(),/\/host$/);
 await p.locator('[data-plaza-back]').tap();await p.evaluate(()=>window.clock(3));await check();
 await p.locator('[data-plaza-districts]').tap();assert.equal(await p.locator('[data-town-district="homes"] button:disabled').count(),6);
 assert.deepEqual(errors,[]);await p.close();
 console.log('Real plaza routes and resident schedules '+width+'x'+height+' passed');
}}finally{await browser.close();}
