import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {adventureTransition as play} from './engine';
import {freightOffer,freightHere,freightRecord,freightPay,FREIGHT_REGIONS} from './trailFreight';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';

import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset,weatherIndexAt} from './world';
import {landscape,neighbors,worldCell,fieldPoint} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import {landmarkHere,landmarkCell} from './landmarks';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let lang=1;const t=v=>v[lang]??v[0];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'shelter-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.gate=()=>worldCell(2,-10);window.neighbors=neighbors;
window.study=()=>({biome:townAt(s.location).biome,cell:landmarkCell(s),correct:landmarkHere(s).correct,clue:t(landmarkHere(s).clue),record:s.fieldwork.landmarks?.[townAt(s.location).biome]??null,time:s.time,standing:s.fieldwork.standing[townAt(s.location).biome]??0,stored:loadAdventures()[0]});
window.coast=()=>{for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)if(townAt({world:ACADEMY_WORLD,x,y}).biome==='coast')return [x,y];throw Error('missing coast');};
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});


const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 const sheetOnly=process.env.SHEET_ONLY==='1';
 const layouts=sheetOnly?[[320,568],[390,844],[568,320],[844,390],[1200,850]].flatMap(([w,h])=>[0,1,2].map(l=>[w,h,0,0,l])):[[390,844,-1,0,0],[844,390,1,0,2],[568,320,0,1,1],[1200,850,0,-1,0]];
 for(const [width,height,x,y,language] of layouts.filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','cityField.css','cityInterior.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(sheetOnly){
   // Same exact coastal field study as the failed Scholar journey, through
   // actual route, study and reward buttons in each size and language.
   const coast=await p.evaluate(()=>window.coast());await p.evaluate(([x,y,l])=>{window.reset(x,y);window.locale(l)},[...coast,language]);
   await p.locator('[data-enter-trail]').tap();await p.locator('[data-trail]').waitFor();
   await p.addStyleTag({content:'.sa-main{margin-top:'+(width<=height?118:height<541?104:94)+'px;margin-bottom:36px}'});
   const pane=p.locator('[data-trail-actions]'),body=pane.locator('[data-trail-sheet-body]'),toggle=pane.locator('[data-trail-details-toggle]');
   const open=async()=>{if(!await pane.getAttribute('data-trail-details-expanded'))await toggle.tap();await pane.locator('.sa-trail-sheet-head').waitFor();};
   const before=await p.evaluate(()=>window.study());assert.equal(before.biome,'coast');
   await open();const route=p.locator('[data-landmark-route]');await route.tap();await p.locator('[data-trail="'+before.cell+'"]').waitFor();await open();await route.tap();await pane.locator('[data-landmark-panel]').waitFor();
   assert((await pane.locator('[data-landmark-panel]').textContent()).includes(before.clue));
   const hit=async locator=>{
    // Use the ordinary scrolling API; never force a click or dispatch a game
    // command. Check the actual target and fixed header at nine inset points.
    await locator.scrollIntoViewIfNeeded();
    const result=await locator.evaluate(n=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};const r=rect(n),p=n.closest('[data-trail-actions]'),body=p.querySelector('[data-trail-sheet-body]'),head=p.querySelector('.sa-trail-sheet-head'),close=head.querySelector('button');const b=rect(body),h=rect(head),c=rect(close),q=rect(p);const hits=e=>{const v=rect(e);return [.25,.5,.75].flatMap(x=>[.25,.5,.75].map(y=>e.contains(document.elementFromPoint(v.x+v.w*x,v.y+v.h*y))));};return {r,b,h,c,q,hit:hits(n),close:hits(close),scroll:body.scrollTop,overflow:body.scrollWidth>body.clientWidth+1,quick:getComputedStyle(p.querySelector('.sa-trail-quick')).position};});
    assert(result.r.y>=result.b.y-1&&result.r.bottom<=result.b.bottom+1&&result.h.bottom<=result.b.y&&result.hit.every(Boolean)&&result.close.every(Boolean)&&!result.overflow&&result.quick!=='sticky'&&result.r.h>=27&&result.c.h>=29,JSON.stringify({width,height,language,result}));
    return result;
   };
   const observe=pane.locator('[data-landmark-observe]');const measured=await hit(observe);if(shots&&language===1)await p.screenshot({path:shots+'/study-observe-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});await observe.tap();
   const observed=await p.evaluate(()=>window.study());assert(observed.record.observed!==undefined&&observed.time===before.time+1);assert.equal(observed.stored.fieldwork.landmarks.coast.observed,observed.record.observed);
   const answer=pane.locator('[data-landmark-answer="'+before.correct+'"]');await hit(answer);await answer.tap();
   const solved=await p.evaluate(()=>window.study());assert(solved.record.solved!==undefined&&solved.time===observed.time+1);assert(solved.stored.inspiration>observed.stored.inspiration);
   const reward=pane.locator('[data-landmark-choice="guild"]');await hit(reward);await reward.tap();await pane.locator('[data-landmark-complete="guild"]').waitFor();
   const filed=await p.evaluate(()=>window.study());assert.equal(filed.record.choice,'guild');assert.equal(filed.standing,solved.standing+2);assert.deepEqual(filed.stored.fieldwork.landmarks.coast,filed.record);
   // Scroll the long body to its last entry: Close remains outside it and
   // still hit-testable. It restores the same field position and save.
   await body.evaluate(n=>n.scrollTop=n.scrollHeight);const closeHit=await toggle.evaluate(n=>{const r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert(closeHit);await toggle.tap();
   assert.equal(await pane.getAttribute('aria-modal'),null);assert.equal(await p.locator('[data-trail]').getAttribute('data-trail'),String(before.cell));assert.deepEqual((await p.evaluate(()=>window.study())).stored,filed.stored);assert.deepEqual(errors,[]);await p.close();
   console.log('PASS coast trail sheet actual observe-answer-guild, 9-point actions+fixed Close, exact save',width,height,language,JSON.stringify(measured));continue;
  }
  const checkPad=async(stage,pad,actions)=>{const field=await p.locator(stage).boundingBox(),controls=await p.locator(pad).boundingBox(),rail=await p.locator(actions).boundingBox();assert(field&&controls&&rail);assert(controls.x>=field.x-3&&controls.x-field.x<=14,JSON.stringify({stage,field,controls}));assert(field.y+field.height-(controls.y+controls.height)>=-3&&field.y+field.height-(controls.y+controls.height)<=20,JSON.stringify({stage,field,controls}));assert(rail.x>=controls.x+controls.width,JSON.stringify({stage,controls,rail}));return field;};
  if(!process.env.TRAIL_ONLY){
  await checkPad('.sa-travel-screen','[data-field-pad=road-step]','.sa-travel-actions');
  await p.locator('[data-open-continent]').tap();
  await p.locator('[data-continent] canvas').waitFor();
  await checkPad('.sa-continent-body','[data-field-pad=continent-step]','.sa-continent-actions');
  if(process.env.MAP_ONLY){
    const map=p.locator('[data-continent] canvas'),box=await map.boundingBox(),[cols,rows]=(await map.getAttribute('data-continent-grid')).split('x').map(Number),[x,y]=(await map.getAttribute('data-continent-center')).split(',').map(Number);
    const px=box.width*.4,py=box.height*.25;
    await map.tap({position:{x:px,y:py}});
    const expected=(x+Math.floor(px*cols/box.width)-Math.floor((cols-1)/2))+','+(y+Math.floor(py*rows/box.height)-Math.floor((rows-1)/2));
    await p.locator('[data-continent-target='+JSON.stringify(expected)+']').waitFor();
    const before=(await p.evaluate(()=>window.data())).location;await p.locator('[data-continent-step="1"]').tap();assert.notEqual((await p.evaluate(()=>window.data())).location,before);
    if(shots)await p.screenshot({path:shots+'/continent-full-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});
    assert.equal(Math.min(cols,rows),21);
    const oldCenter=(await map.getAttribute('data-continent-center')).split(',').map(Number);
    const dragX=box.width*.16,dragY=box.height*.1;await p.mouse.move(box.x+box.width*.2,box.y+box.height*.2);await p.mouse.down();await p.mouse.move(box.x+box.width*.2+dragX,box.y+box.height*.2+dragY,{steps:5});await p.mouse.up();
    const shifted=(await map.getAttribute('data-continent-center')).split(',').map(Number);assert.deepEqual(shifted,[oldCenter[0]-Math.round(dragX*cols/box.width),oldCenter[1]-Math.round(dragY*rows/box.height)]);
    await p.locator('[data-continent-zoom="21"]').tap();await p.locator('[data-continent-zoom="81"]').waitFor();
    assert.equal(Math.min(...(await map.getAttribute('data-continent-grid')).split('x').map(Number)),81);
    await p.locator('[data-continent-zoom="81"]').tap();await p.locator('[data-continent-zoom="21"]').waitFor();
    await p.locator('[data-continent] button').first().tap();await p.locator('[data-road-step]').first().waitFor();
    assert.deepEqual(errors,[]);await p.close();console.log('PASS full continent actual selection and step',width,height,cols,rows);continue;
  }
  await p.locator('[data-continent] button').first().tap();
  await p.locator('[data-road-step]').first().waitFor();
  await p.locator('[data-map-city]').tap();
  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  await p.locator('[data-city-position="0,0"]').waitFor();
  await p.keyboard.press('ArrowUp');
  await p.locator('[data-city-position="0,-1"]').waitFor();
  await checkPad('.sa-city-stage','[data-field-pad=city-step]','.sa-city-guide');
  if(shots)await p.screenshot({path:shots+'/city-controls-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});
  await p.evaluate(()=>{const d=document.createElement('dialog');d.innerHTML='<input aria-label="Guard"/>';document.body.append(d);d.showModal()});
  await p.keyboard.press('ArrowLeft');await p.keyboard.press('a');assert.equal(await position(),'0,-1','modal prevents movement');
  await p.evaluate(()=>{const d=document.querySelector('dialog[open]');d.close();d.remove()});
  await p.locator('[data-city-step="2"]').tap();
  await p.locator('[data-city-position="0,0"]').waitFor();
  for(let i=0;i<4;i++)await p.keyboard.press('ArrowLeft');
  await p.locator('[data-city-position="-3,0"]').waitFor();
  assert.equal(await position(),'-3,0');
  await p.locator('[data-city-enter]').tap();
  await p.locator('[data-plaza="market"]').waitFor();
  await p.locator('[data-plaza-back]').tap();
  await p.locator('[data-city-position="-3,0"]').waitFor();
  for(let i=0;i<6;i++)await p.keyboard.press('d');
  await p.locator('[data-city-position="3,0"]').waitFor();
  await p.locator('[data-city-enter]').tap();
  await p.locator('[data-city-interior=inn]').waitFor();
  await p.locator('[data-interior-guide]').tap();
  await p.locator('[data-interior-service]').tap();
  await p.locator('[data-sleep]').waitFor();
  }
  await p.evaluate(([x,y,lang])=>{window.reset(x,y);window.locale(lang)},[x,y,language]);await p.locator('[data-enter-trail]').tap();
  const trail=p.locator('[data-trail]'),pane=p.locator('[data-trail-actions]'),steps=p.locator('[data-trail-move]');await trail.waitFor();
  // Simulate the space consumed by the ordinary surrounding game HUD;
  // the actual WorldMap component is untouched and still runs real transitions.
  await p.addStyleTag({content:'.sa-main{margin-top:'+ (width<=height?118:height<541?104:94)+'px;margin-bottom:36px}'});
  const mapBox=()=>trail.boundingBox();
  const bounds=await mapBox();
  await checkPad('.sa-trail-stage','[data-field-pad=trail-move]','.sa-trail-action-pane');
  const before=await p.evaluate(()=>window.data());
  assert.equal(await steps.count(),4);
  assert(bounds.width>=145 && bounds.height>=70,JSON.stringify({width,height,bounds}));
  const playRects=()=>p.evaluate(()=>{const q=s=>document.querySelector(s), r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
    return {stage:r(q('[data-trail]')),guide:r(q('[data-trail-navigator]')),buttons:[...document.querySelectorAll('[data-trail-move]')].map(r),pane:r(q('[data-trail-actions]'))};});
  const rects=await playRects();
  for(const b of rects.buttons){assert(b[0]>=0&&b[1]>=0&&b[0]+b[2]<=width+1&&b[1]+b[3]<=height+1&&b[2]>=27&&b[3]>=25,JSON.stringify({width,height,b}));}
  const canScroll=await pane.evaluate(e=>e.scrollHeight>e.clientHeight);
  if(width<1200)assert(canScroll,'compact action rail not scrollable');
  if(canScroll){await pane.evaluate(e=>e.scrollTop=e.scrollHeight);assert(await pane.evaluate(e=>e.scrollTop>0));}
  assert.deepEqual(await playRects(),rects,'map or controls moved with content rail');
  await pane.evaluate(e=>e.scrollTop=0);
  const activityMenu=p.locator('[data-trail-details-toggle]');
  const entry=await activityMenu.boundingBox(),panel=await pane.boundingBox();
  assert(entry&&panel&&entry.y>=panel.y&&entry.y+entry.height<=panel.y+panel.height+1,'activity sheet toggle always fits inside compact HUD');
  await activityMenu.tap();
  await pane.locator('[data-site-route],[data-site-survey]').first().waitFor();
  assert.equal(await pane.getAttribute('data-trail-details-expanded'),'true');
  assert.equal(await pane.getAttribute('aria-modal'),'true');
  assert(await p.locator('[data-leave-trail]').evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(hit===el||el.contains(hit))}),'the expanded activities reader must not cover Back to map');
  if(shots)await p.screenshot({path:shots+'/trail-activities-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});
  await activityMenu.tap();
  assert.equal(await pane.getAttribute('aria-modal'),null);
  assert.deepEqual(await playRects(),rects,'closing the activity sheet restores the field and controls');

  await activityMenu.focus();await p.keyboard.press('Enter');
  assert.equal(await pane.getAttribute('aria-modal'),'true');
  assert(await activityMenu.evaluate(e=>document.activeElement===e),'keyboard focus follows the independent Close control');
  await p.keyboard.press('Enter');assert.equal(await pane.getAttribute('aria-modal'),null);
  assert(await activityMenu.evaluate(e=>document.activeElement===e),'keyboard focus returns to Activities');
  await activityMenu.tap();assert.equal(await pane.getAttribute('aria-modal'),'true');
  await p.keyboard.press('Escape');
  await p.locator('[data-trail-actions]:not([data-trail-details-expanded])').waitFor();
  assert.equal(await pane.getAttribute('aria-modal'),null,'Escape dismisses the expanded activity reader');
  assert.deepEqual(await playRects(),rects,'Escape restores pinned field geometry');

  const button=p.locator('[data-trail-move]:enabled').first(),heading=Number(await button.getAttribute('data-trail-move'));
  const next=await p.evaluate(d=>window.neighbors(12)[d],heading);
  await button.tap();
  await p.locator('[data-trail="'+next+'"]').waitFor();
  assert.equal(await p.locator('[data-trail-hero-face]').getAttribute('data-trail-hero-face'),String(heading));
  assert.deepEqual(await playRects(),rects,'map or controls moved following a touch step');
  assert.deepEqual(await p.evaluate(()=>window.data()),before,'ordinary step mutated adventure save');
  // The same direction ID drives keyboard and touch; selected controls must keep focus.
  await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][(heading+2)%4]);
  await p.locator('[data-trail="12"]').waitFor();
  await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][heading]);
  await p.locator('[data-trail="'+next+'"]').waitFor();
  // One adjacent real route preview and completion via the pinned controls.
  const select=p.locator('[data-trail-destination]');
  await select.selectOption('12');
  await p.locator('[data-trail-guide-status="preview"]').waitFor();
  await p.locator('[data-trail-follow]').tap();
  await p.locator('[data-trail="12"]').waitFor();
  assert.equal(await p.locator('[data-trail-guide-status]').getAttribute('data-trail-guide-status'),'arrived');
  assert.equal(await p.locator('[data-trail-hero-face]').getAttribute('data-trail-hero-face'),String((heading+2)%4));
  assert.deepEqual(await playRects(),rects,'map or controls moved on route completion');
  if(shots){await pane.evaluate(e=>e.scrollTop=0);await p.screenshot({path:shots+'/trail-controls-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});}
  // Interact with the real town gate/route destination from the contextual
  // action rail. An actual survey changes time and earned goods, unlike walking.
  const task=p.locator('[data-task]').first(),start=await p.evaluate(()=>window.data());
  assert(await task.isEnabled());
  await task.tap();
  const after=await p.evaluate(()=>window.data());
  assert(after.time>start.time);
  assert(Object.keys(after.goods).some(k=>after.goods[k]>start.goods[k]));
  assert.deepEqual(await playRects(),rects,'action displaced playfield');
  await p.locator('[data-leave-trail]').click();await p.locator('[data-enter-trail]').waitFor();await p.locator('[data-enter-trail]').click();await trail.waitFor();
  assert.equal((await p.evaluate(()=>window.data())).time,after.time);
  assert.deepEqual(errors,[]);
  console.log('PASS pinned map, independently scrolling action rail, touch step, route completion and saved harvest',width,height,language,JSON.stringify(bounds),JSON.stringify(rects.buttons));
  await p.close();
 }
}finally{await browser.close()}
