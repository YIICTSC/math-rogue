import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const directory=await mkdtemp(join(tmpdir(),'island-visit-panel-')),require=createRequire(import.meta.url);
const src='./src/mini-games/gakuro-island/';
const domFixture=process.env.VISIT_PANEL_DOM==='1';
async function load(dev){
 const {outputFiles:[out]}=await build({
  stdin:{contents:`
   export {createElement,act} from 'react';
   export {renderToStaticMarkup} from 'react-dom/server';
   ${domFixture?"export {createRoot} from 'react-dom/client';":''}
   export * from '${src}IslandVisitPanel';
   export * from '${src}islandVisitPanelState';
   export * from '${src}islandVisitWire';
  `,resolveDir:process.cwd()},
  define:{'import.meta.env.DEV':String(dev)},loader:{'.css':'empty'},
  bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic'
 });
 const file=join(directory,dev?'development.cjs':'production.cjs');await writeFile(file,out.contents);return require(file);
}
const expiresAt=6000,now=1000,secret='TEST_PRIVATE_PLAYER_STATE_357',code='0123456789ABCDEF';
const map=Object.freeze({version:1,access:'view-only',width:3,height:2,terrain:Object.freeze(['grass','sand','sea','river','bridge','path'])});
try{
 const fake=()=>{throw Error('Pure UI rendering must not connect or mutate anything');};
 const unused={getSnapshot:fake,subscribe:fake,open:fake,request:fake,decide:fake,resume:fake,clear:fake};
 let window;
 if(domFixture){
  // Optional isolated DOM testing, never launches a browser or a connection.
  const {JSDOM}=require('jsdom');
  ({window}=new JSDOM('<div id="host"></div><div id="guest"></div>',{url:'http://localhost/'}));
  for(const key of ['document','HTMLElement','HTMLInputElement','Event','KeyboardEvent','MouseEvent'])globalThis[key]=window[key];
  globalThis.window=window;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  globalThis.requestAnimationFrame=fn=>{fn(0);return 0;};
  window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 }
 const m=await load(true),prod=await load(false);
 const render=(snapshot,lang=1,t=now)=>m.renderToStaticMarkup(m.createElement(m.IslandVisitPanelView,{snapshot,lang,now:t}));
 for(const lang of [0,1,2]){
  const entry=(lib,enabled,adapter)=>lib.renderToStaticMarkup(lib.createElement(lib.IslandVisitPanel,{lang,enabled,adapter}));
  assert.equal(entry(prod,true,unused),'');
  assert.equal(entry(m,false,unused),'');
  assert.equal(entry(m,true,undefined),'');
  assert.match(entry(m,true,unused),/aria-haspopup="dialog"/);
  assert.doesNotMatch(entry(m,true,unused),/data-island-visit-(panel|map)/);
  assert.match(render({phase:'idle'},lang),/<input type="checkbox"\/>/);
  const phases=['idle','opening','requesting','denied','ended','expired','waiting','paused','hosting','viewing'];
  for(const phase of phases){
   const snapshot={phase,expiresAt,code,canResume:true,role:'guest',guests:[{seat:2,approved:false,connected:true}],secret,map};
   const html=render(snapshot,lang);
   assert(html.includes(`data-island-visit-phase="${phase}"`));
   assert(html.includes('aria-live="polite"'));
   assert(!html.includes(secret));
   assert.equal(html.includes('data-island-visit-map'),phase==='viewing',phase);
   assert.equal(html.includes('<code '),phase==='hosting',phase);
  }
  for(const phase of ['waiting','paused','hosting','viewing']){
   const timedOut=render({phase,expiresAt,map,code,guests:[]},lang,expiresAt);
   assert(timedOut.includes('data-island-visit-phase="expired"'));
   assert.doesNotMatch(timedOut,/data-island-visit-map|<code /);
  }
  assert.doesNotMatch(render({phase:'viewing',map:{...map,inventory:{secret}},expiresAt},lang),/data-island-visit-map|TEST_PRIVATE/);
 }
 assert.equal(m.normalizeIslandVisitCode(' 0123456789abcdef '),code);
 assert.equal(m.normalizeIslandVisitCode('0123456789abcdef!'),null);
 const paths=m.islandVisitTerrainPaths(map).paths;
 assert.equal(paths.grass,'M0 0h1v1h-1z');assert.equal(paths.path,'M2 1h1v1h-1z');
 assert.equal(m.islandVisitTerrainPaths({...map,terrain:['grass']}),null);
 assert.equal(m.islandVisitTerrainPaths({...map,terrain:['x','sand','sea','river','bridge','path']}),null);
 const max=Object.freeze({...map,width:64,height:64,terrain:Object.freeze(Array(4096).fill('grass'))});
 assert(Object.isFrozen(m.islandVisitTerrainPaths(max).map.terrain));
 assert.equal((m.islandVisitTerrainPaths(max).paths.grass.match(/M/g)||[]).length,4096);
 const panelFiles=await Promise.all(['IslandVisitPanel.tsx','islandVisitPanelState.ts'].map(x=>readFile(src+x,'utf8')));
 for(const text of panelFiles)assert.doesNotMatch(text,/localStorage|sessionStorage|indexedDB|WebSocket|\bfetch\s*\(/);
 console.log('PASS visit UI: production/default off, three languages, consent, limited host/guest states, expiry privacy, terrain-only schema and strictly no storage/network.');

 if(domFixture){
  const {document}=window,guest=document.querySelector('#guest'),host=document.querySelector('#host');
  window.localStorage.setItem('normal-island-save',secret);window.sessionStorage.setItem('unrelated','keep');
  let fakeNow=now;
  const asHost={phase:'hosting',code,expiresAt,guests:[]};
  const listeners=[new Set(),new Set()],states=[m.ISLAND_VISIT_IDLE,m.ISLAND_VISIT_IDLE],calls=[];
  const emit=(role,snapshot)=>{states[role]=snapshot;for(const listener of listeners[role])listener();};
  const adapters=[0,1].map(role=>({
   getSnapshot:()=>states[role],subscribe:fn=>{listeners[role].add(fn);return()=>listeners[role].delete(fn);},
   open:input=>{calls.push(['open',input]);emit(0,asHost);},
   request:input=>{calls.push(['request',input]);emit(1,{phase:'waiting',expiresAt});emit(0,{...asHost,guests:[{seat:2,approved:false,connected:true}]});},
   decide:(choice,seat)=>{
    calls.push([choice,seat]);
    if(choice==='approve'){emit(0,{...asHost,guests:[{seat:2,approved:true,connected:true}]});emit(1,{phase:'viewing',map,expiresAt});}
    else{emit(0,asHost);emit(1,{phase:'ended'});}
   },
   resume:()=>{calls.push(['resume']);emit(1,{phase:'viewing',map,expiresAt});},
   clear:()=>{calls.push(['clear',role]);emit(role,m.ISLAND_VISIT_IDLE);}
  }));
  const roots=[m.createRoot(host),m.createRoot(guest)],getTime=()=>fakeNow;
  await m.act(async()=>roots.forEach((r,i)=>r.render(m.createElement(m.IslandVisitPanel,{lang:1,enabled:true,adapter:adapters[i],now:getTime}))));
  assert.deepEqual(listeners.map(s=>s.size),[0,0]);
  const click=async(el)=>{assert(el);await m.act(async()=>el.click());};
  const button=(root,text)=>[...root.querySelectorAll('button')].find(b=>b.textContent===text);
  await click(host.querySelector('[data-island-visit-entry]'));await click(guest.querySelector('[data-island-visit-entry]'));
  assert.deepEqual(listeners.map(s=>s.size),[1,1]);assert.deepEqual(calls,[]);
  const open=button(host,'Open invitation');assert(open.disabled);
  await click(open);assert.deepEqual(calls,[]);
  await click(host.querySelector('[type=checkbox]'));assert(!open.disabled);
  await click(open);
  const input=guest.querySelector('input:not([type=checkbox])');
  await m.act(async()=>{
   Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,code.toLowerCase());
   input.dispatchEvent(new window.Event('input',{bubbles:true}));
  });
  await click(button(guest,'Request a visit'));
  assert.deepEqual(calls.slice(0,2),[['open',{confirmed:true}],['request',code]]);
  assert(!guest.querySelector('[data-island-visit-map]'));assert(!guest.textContent.includes(code));
  await click(button(host,'Approve'));assert(guest.querySelector('[data-island-visit-map]'));
  await m.act(async()=>emit(1,{phase:'paused',role:'guest',canResume:true,expiresAt}));
  assert(!guest.querySelector('[data-island-visit-map]'));
  await click(button(guest,'Reconnect in this tab'));assert(guest.querySelector('[data-island-visit-map]'));
  await click(button(host,'Revoke access'));assert(!guest.querySelector('[data-island-visit-map]'));
  await m.act(async()=>{fakeNow=expiresAt;emit(1,{phase:'viewing',map,expiresAt});});
  assert(guest.querySelector('[data-island-visit-phase=expired]'));
  assert(!guest.querySelector('[data-island-visit-map]'));
  await m.act(async()=>guest.querySelector('dialog').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));
  assert(!guest.querySelector('dialog'));assert.equal(document.activeElement,guest.querySelector('[data-island-visit-entry]'));
  assert.equal(window.localStorage.getItem('normal-island-save'),secret);
  assert.equal(window.sessionStorage.getItem('unrelated'),'keep');
  assert.equal(window.localStorage.length,1);assert.equal(window.sessionStorage.length,1);
  await m.act(async()=>roots.forEach(r=>r.unmount()));
  assert.deepEqual(listeners.map(s=>s.size),[0,0]);
  window.close();
  console.log('PASS isolated two-view DOM: explicit consent, submit, waiting/approve, pause/restore, revoke, expired paint fence, Escape/focus, normal save bytes unchanged.');
 }
}finally{await rm(directory,{recursive:true,force:true});}

// Node's optional DOM-dependent React scheduler may retain a MessagePort after cleanup.
if(domFixture)process.exit(0);
