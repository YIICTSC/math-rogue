import assert from 'node:assert/strict';
import './test-frontier-wall-junction-model.mjs';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import DelveView from './Delve.tsx';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {recordFor} from './delve';
import {fieldFloor,pathTo,pathsFrom} from './frontierWorld';
import {neighbor,townAt,ACADEMY_WORLD} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main'));
let state,route,goal,kind,language=1;
const t=v=>v[language]??v[0],noop=()=>{};
window.wallLanguage=ja=>{language=typeof ja==='number'?ja:ja?0:1;render();};
function render(){root.render(<DelveView state={state} t={t} send={send} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>);}
function send(action){
 const old=state;state=play(state,action);if(old===state)return false;
 if(saveAdventure(state,old.revision)!=='saved')throw Error('save');render();return true;
}
window.reset=(manual,heading)=>{
 for(const key of ['learning_rogue_school_trpg_adventure_v1','learning_rogue_school_trpg_adventure_pending_v1'])localStorage.removeItem(key);
 state=startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1'},'dungeon-wall-fixture');
 state.frontier.rules.tactical=manual;state.frontier.rules.weather=false;
 state=play(state,{type:'gate',world:ACADEMY_WORLD});
 for(const direction of heading===null?[]:Array.isArray(heading)?heading:[heading])state=play(state,{type:'travel',direction});
 kind=townAt(state.location).biome;
 state=play(state,{type:'enter'});
 const floor=fieldFloor(state),record=recordFor(state,1);
 goal=Number(Object.keys(floor.features).find(i=>floor.features[i]==='pack'));
 route=pathTo(pathsFrom(state.delve.cell,i=>floor.open.has(i)),state.delve.cell,goal);
 if(!route.length||route.at(-1)!==goal)throw Error('pack route');
 record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==goal);
 state.delve.light=14;
 for(const step of route.slice(0,-1))state=play(state,{type:'move',direction:'forward',target:step});
 if(state.delve.cell===goal||![0,1,2,3].some(d=>neighbor(state.delve.cell,d)===goal))throw Error('prepack');
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.inspect=()=>{const floor=fieldFloor(state);const cell=state.delve.cell;
 const openings=[0,1,2,3].filter(d=>floor.open.has(neighbor(cell,d)));
 return {kind,cell,goal,heading:[0,1,2,3].find(d=>neighbor(cell,d)===goal),open:[...floor.open],openings};
};
window.restore=()=>{state=loadAdventures()[0];render();};
window.read=()=>state;
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const cases=[[390,844,1,'coast',true],[844,390,1,'coast',false],[568,320,1,'coast',true],[1200,850,1,'coast',false],[1200,850,3,'grove',true],[844,390,0,'alpine',false],[430,932,null,'academy',true],[1200,850,2,'ember',false],[1200,850,[1,0],'sky',true]].filter(([w])=>!process.env.WIDTH||w===Number(process.env.WIDTH));
try{
 for(const [width,height,heading,kind,manual] of cases){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();});
  await p.goto('http://localhost/');
  for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
  await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));
  await p.addScriptTag({content:outputFiles[0].text});
  await p.evaluate(([m,h])=>window.reset(m,h),[manual,heading]);
  const before=await p.evaluate(()=>window.inspect());
  if(kind)assert.equal(before.kind,kind);
  const map=p.getByRole('img',{name:'Survey route'});
  await map.waitFor();
  const openings=await map.locator('[data-quarter-passage]').evaluateAll(els=>els.map(el=>Number(el.dataset.quarterPassage)).sort());
  assert.deepEqual(openings,before.openings);
  const key=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][before.heading];
  await p.keyboard.press(key);
  await p.waitForFunction(goal=>window.inspect().cell===goal,before.goal);
  await p.getByRole('button',{name:'Confront',exact:true}).waitFor();
  await map.locator('[data-wall] [data-masonry]:not([data-masonry-fallback])').first().waitFor({state:'attached'});
  const walls=locator=>locator.evaluateAll(els=>els.map(el=>({key:el.dataset.wall??el.dataset.quarterWall,transform:el.getAttribute('transform'),slope:el.dataset.wallOrientation,face:el.dataset.wallFace,height:el.dataset.wallHeight,frame:el.dataset.wallTexture,phase:Number(el.dataset.wallTexturePhase),joins:[Number(el.dataset.wallJoinStart),Number(el.dataset.wallJoinEnd)],ends:[...el.querySelectorAll('[data-wall-end]')].map(e=>e.dataset.wallEnd),facePaint:el.querySelector('[data-wall-face-texture] path:nth-child(2)')?.getAttribute('fill'),kind:el.querySelector('[data-masonry]').dataset.masonry,cap:!!el.querySelector('[data-wall-cap]')})));
  const explored=await walls(map.locator('[data-wall]'));
  const current=await p.evaluate(()=>window.inspect());const open=new Set(current.open);
  function report(list){
   assert(list.length>0);
   for(const wall of list){
    const [cell,dir]=wall.key.split(':').map(Number),x=(cell%9-Math.floor(cell/9))*48,y=(cell%9+Math.floor(cell/9))*24;
    const neighbor=dir===0?cell-9:dir===1?(cell%9===8?-1:cell+1):dir===2?cell+9:(cell%9===0?-1:cell-1);
    assert(open.has(cell)&&!open.has(neighbor),'wall only on a blocked edge');
    assert.equal(wall.transform,`translate(${x+(dir<2?24:-24)} ${y+([1,2].includes(dir)?12:-12)}) scale(${dir%2?-1:1} 1)`);
    assert.equal(wall.slope,dir%2?'up-right':'down-right');
    assert.equal(wall.kind,current.kind);
    assert.equal(wall.frame,'continuous');
    assert.equal(wall.phase,((Math.round((x+(dir<2?24:-24))/48)%2)+2)%2);
    assert.match(wall.facePaint,new RegExp('wall-'+current.kind+'-'+wall.phase+'\\)$'));
    assert.equal(wall.ends.length,wall.joins.filter(h=>h<(wall.height==='full'?44:14)).length,'only true exposed wall ends');
    if([1,2].includes(dir))assert(wall.height==='cutaway'&&wall.cap,'front has solid cutaway cap');
   }
  }
  function junctions(list){
   const points=new Map();
   for(const wall of list){
    const [cell,dir]=wall.key.split(':').map(Number),x=(cell%9-Math.floor(cell/9))*48+(dir<2?24:-24),y=(cell%9+Math.floor(cell/9))*24+([1,2].includes(dir)?12:-12);
    for(const [n,sign] of [-1,1].entries()){
     const point=[x+24*sign*(dir%2?-1:1),y+12*sign].join(':');
     const entries=points.get(point)||[];entries.push({wall,n,dir});points.set(point,entries);
    }
   }
   let shared=0,straight=0,corner=0,steps=0,outer=0;
   for(const entries of points.values()){
    for(const a of entries){
     const h= a.wall.height==='full'?44:14;
     const neighbors=entries.filter(b=>b.wall.key!==a.wall.key);
     if(neighbors.length){shared++; assert.equal(a.wall.joins[a.n],Math.max(...neighbors.map(b=>b.wall.height==='full'?44:14)));}
     for(const b of neighbors){
      if(a.dir===b.dir){straight++;assert.notEqual(a.wall.phase,b.wall.phase,'shared world phase at straight join');}
      else corner++;
      if(h!==(b.wall.height==='full'?44:14))steps++;
     }
     if(!a.wall.joins[a.n])outer++;
    }
   }
   assert(shared>0&&corner>0,'known continuous faces and corner joins');
   return {straight,corner,steps,outer};
  }
  report(explored);const surveyJunctions=junctions(explored);
  if(shots){await p.evaluate(()=>window.wallLanguage(true));await p.getByRole('img',{name:'探索経路'}).waitFor();
    await p.screenshot({path:`${shots}/${before.kind}-survey-${width}.png`});await p.evaluate(()=>window.wallLanguage(false));}
  await p.getByRole('button',{name:'Confront',exact:true}).tap();
  const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');
  await board.waitFor();
  if(await p.getByRole('button',{name:'Continue to battle'}).count())await p.getByRole('button',{name:'Continue to battle'}).tap();
  if(!manual){const pause=p.getByRole('button',{name:'Pause',exact:true});if(await pause.count())await pause.tap();}
  await board.locator('[data-quarter-wall] [data-masonry]:not([data-masonry-fallback])').first().waitFor({state:'attached'});
  const combat=await walls(board.locator('[data-quarter-wall]'));report(combat);const combatJunctions=junctions(combat);
  const common=explored.filter(a=>combat.some(b=>a.key===b.key));assert(common.length>0,'common walls');
  for(const a of common){const b=combat.find(w=>w.key===a.key);
   for(const property of ['transform','slope','face','frame','kind','phase'])assert.equal(a[property],b[property],'identical '+property+' '+a.key);
   if(a.face==='front')assert.equal(a.height,b.height,'front cutaway shared');}
  await board.locator('svg.sa-quarter-combat-ground').evaluate(async svg=>await Promise.all([...svg.querySelectorAll('image')].map(el=>{const img=new Image;img.src=el.href.baseVal;return img.decode();})));
  if(shots){await p.evaluate(()=>window.wallLanguage(true));await p.waitForTimeout(30);
    await p.screenshot({path:`${shots}/${before.kind}-${manual?'tactical':'automatic'}-${width}.png`});await p.evaluate(()=>window.wallLanguage(false));}
  for(const language of [0,2,1]){
   await p.evaluate(language=>window.wallLanguage(language),language);
   await board.waitFor();
   assert.deepEqual((await walls(board.locator('[data-quarter-wall]'))).map(w=>[w.key,w.phase,w.facePaint]),combat.map(w=>[w.key,w.phase,w.facePaint]),'language cannot change wall topology or UV');
  }
  console.log('Junction topology', JSON.stringify({surveyJunctions,combatJunctions}));
  const saved=await p.evaluate(()=>JSON.stringify(window.read()));await p.evaluate(()=>window.restore());
  assert.equal(await p.evaluate(()=>JSON.stringify(window.read())),saved);
  assert.deepEqual(errors,[]);
  console.log('PASS same regional walls, blocked boundaries, four-direction passage markers, real movement/battle/reload',before.kind,width,height,manual?'tactical':'automatic',common.length);
  await p.close();
 }
}finally{await browser.close();}
