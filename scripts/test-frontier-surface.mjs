import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import DelveView from './Delve.tsx';
import {adventureTransition as play} from './engine';
import {fieldFloor} from './frontierWorld';
import {canTacticalStep} from './fieldTactics';
import {dailySurface,surfaceFloor,surfaceGround,surfaceKey,surfaceFoeIndex,SURFACE_CENTER} from './outdoor';
import {startAdventure,defaultCharacter} from './state';
import {FOES,creatureArt} from './content';
import {addressKey,dayAt,townAt} from './world';
import {landscape} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY, SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main')), noop=()=>{};
let japanese=false;const t=v=>japanese?v[0]:(v[1]??v[0]);
window.previewLocale=value=>{japanese=value;render();};
const check=(v,m)=>{if(!v)throw Error(m)};
const fresh=(id='surface-fixture')=>{
 const s=startAdventure({...defaultCharacter(),name:'Field test',portrait:'f1',deathRule:'return-town'},id);
 s.frontier.rules.weather=false; s.gear[0].power=70; return s;
};
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{
 clear();let s=fresh('model'),samples=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]])for(let d=1;d<=8;d++){
  const local={...s,location:{...s.location,x,y},time:(d-1)*24+9};
  const trip=dailySurface(local);
  check(trip,'visible encounter missing '+x+','+y+' day '+d);
  const region=townAt(local.location).biome;
  check(FOES[trip.template].theme===region&&!FOES[trip.template].warden,'regional enemy');
  const ground=surfaceGround(trip), map=landscape(region,x,y);
  check(map.path(12,trip.cell).length&&ground.open.includes(SURFACE_CENTER)&&ground.open.includes(surfaceFoeIndex(trip))&&ground.open.length>=12,'reachable real clearing');
  check(surfaceFloor(trip).stairs===-1&&!Object.keys(surfaceFloor(trip).features).length,'no dungeon fixtures');
  samples++;
 }
 check(saveAdventure(s,null)==='saved','original save');
 check(!loadAdventures()[0].surfaceTrip,'old record remains valid');
 // Record a genuine dungeon map before the surface battle.
 s=play(s,{type:'enter'});s=play(s,{type:'leave-delve'});
 const floors=JSON.stringify(s.floors), deepest=JSON.stringify(s.deepest), location=addressKey(s.location);
 const trip=dailySurface(s), startDay=dayAt(s.time);
 check(play(s,{type:'surface-encounter',cell:12,event:false})===s,'arbitrary target rejected');
 let battle=play(s,{type:'surface-encounter',cell:trip.cell,event:true});
 check(battle.delve.surface&&battle.delve.cell===SURFACE_CENTER&&battle.delve.encounter.enemies[0].template===trip.template,'matching real surface encounter');
 check(JSON.stringify(battle.floors)===floors&&fieldFloor(battle).stairs===-1,'isolated from underground map');
 check(play(battle,{type:'surface-encounter',cell:trip.cell,event:false})===battle,'re-entry while fighting rejected');
 check(play(battle,{type:'leave-surface'})===battle,'escape via trail action rejected');
 check(saveAdventure(battle,0)==='saved','save mid encounter');
 const loaded=loadAdventures()[0];
 check(loaded.delve.surface&&loaded.surfaceTrip.cell===trip.cell&&loaded.surfaceTrip.event,'reload battle and event route');
 battle=loaded;
 const originalGold=battle.gold;
 // Guaranteed retreat via real guard turns, not a synthetic victory.
 while(battle.delve?.encounter.turn<3)battle=play(battle,{type:'combat',move:'guard',target:0});
 battle=play(battle,{type:'combat',move:'retreat',target:0});
 check(!battle.delve&&battle.gold===originalGold&&battle.surfaceTrip.cell===trip.cell&&addressKey(battle.location)===location,'retreat origin no reward');
 check(!battle.surfaceClears?.[location]&&dayAt(battle.time)===startDay,'retreat does not expend daily event');
 battle.frontier.rules.tactical=false;
 const retry=dailySurface(battle);battle=play(battle,{type:'surface-encounter',cell:retry.cell,event:true});
 // A surface patch must never be written to an existing underground key.
 battle.frontier.alterations[surfaceKey(battle.surfaceTrip)]={dug:[],patches:{40:{terrain:'puddle',until:null}}};
 const victories=battle.counters.combats, beforeGold=battle.gold;
 for(let i=0;i<15&&battle.delve;i++)battle=play(battle,{type:'combat',move:'strike',target:0});
 check(!battle.delve&&battle.counters.combats===victories+1&&battle.gold>beforeGold,'real battle rewards once');
 check(battle.surfaceTrip.cell===trip.cell&&battle.surfaceClears[location]===dayAt(battle.time)&&!dailySurface(battle),'same day exhausted');
 check(JSON.stringify(battle.floors)===floors&&JSON.stringify(battle.deepest)===deepest&&!battle.frontier.alterations[surfaceKey(battle.surfaceTrip)],'underground progress unaffected and transient patch cleaned');
 check(play(battle,{type:'surface-encounter',cell:trip.cell,event:false})===battle,'duplicate reward blocked');
 check(saveAdventure(battle,loaded.revision)==='saved','save victory');
 const resumed=loadAdventures()[0];
 check(resumed.surfaceTrip.cell===trip.cell&&resumed.surfaceClears[location]===dayAt(battle.time)&&!dailySurface(resumed),'saved return and reward guard');
 resumed.time+=24;
 check(dailySurface(resumed),'new day has a new hunt');
 const leave=play(resumed,{type:'leave-surface'});
 check(!leave.surfaceTrip&&leave.surfaceClears[location]===battle.surfaceClears[location],'leave trail keeps reward ledger');
 // Manual tactical mode must use the same connected real field and save independently.
 let tactical=fresh('manual-surface');tactical.frontier.rules.tactical=true;
 const manualTrip=dailySurface(tactical);tactical=play(tactical,{type:'surface-encounter',cell:manualTrip.cell,event:false});
 check(tactical.delve.encounter.tactics.cells[0]===surfaceFoeIndex(manualTrip),'same visible enemy tile in manual battle');
 const step=[...fieldFloor(tactical).open].find(cell=>canTacticalStep(tactical,cell));
 check(step!==undefined,'manual field tactical step available');
 const moved=play(tactical,{type:'tactical-step',cell:step});
 check(moved.delve.cell===step&&moved.surfaceTrip.cell===manualTrip.cell&&moved.delve.encounter.turn===2,'manual moves do not corrupt trail origin');
 check(saveAdventure(moved,null)==='saved','manual fight save');
 const manual=loadAdventures().find(s=>s.id==='manual-surface');
 check(manual?.delve.cell===step&&manual.surfaceTrip.cell===manualTrip.cell&&manual.delve.encounter.tactics.cells.length===1,'manual fight reload');
 return samples;
};
let s, key=0;
function render(){
 const main=document.querySelector('main');main.toggleAttribute('data-town-view',!s.delve);main.toggleAttribute('data-delve',!!s.delve);
 root.render(s.delve?<DelveView key={'battle'+key} state={s} t={t} send={send} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>:
  <WorldMap key={'map'+key} state={s} t={t} send={send}/>);
}
function send(action){
 const prev=s; const next=play(s,action);if(next===prev)return false;
 s=next;if(saveAdventure(s,prev.revision)!=='saved')throw Error('runtime save');
 render();return true;
}
window.reset=(manual=false)=>{clear();s=fresh();s.frontier.rules.tactical=manual;key++;if(saveAdventure(s,null)!=='saved')throw Error('fixture save');render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.state=()=>({cell:s.surfaceTrip?.cell,world:addressKey(s.location),surface:s.delve?.surface??false,clears:s.counters.combats,gold:s.gold,template:s.delve?.encounter.enemies[0].template,expected:dailySurface(s)?.template,art:s.delve?creatureArt(FOES[s.delve.encounter.enemies[0].template]):null,day:dayAt(s.time),foeIndex:s.surfaceTrip?surfaceFoeIndex(s.surfaceTrip):null,blocked:s.surfaceTrip?surfaceGround(s.surfaceTrip).blocked:{}});
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
try {
 for(const [width,height,manual] of [[568,320,false],[390,844,false],[844,390,false],[1200,850,false],[390,844,true],[1200,850,true]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{
   const file='public'+new URL(route.request().url()).pathname;
   if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(file)?route.fulfill({path:file}):route.abort();
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});
  await p.addStyleTag({path:dir+'/frontierLayout.css'});
  await p.addStyleTag({path:dir+'/frontierCombat.css'});
  await p.addStyleTag({path:dir+'/frontierParameters.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===568){assert.equal(await p.evaluate(()=>window.verify()),48);await p.evaluate(()=>window.reset());}
  if(manual)await p.evaluate(()=>window.reset(true));
  await p.locator('[data-enter-trail]').tap();
  const target=p.locator('[data-surface-hunt]');
  await target.waitFor();
  const cell=await target.getAttribute('data-surface-hunt');
  await target.tap();
  const marker=p.locator('[data-surface-creature]');
  await p.locator('[data-trail="'+cell+'"]').waitFor();
  await marker.waitFor();
  const template=Number(await marker.getAttribute('data-surface-creature'));
  const src=await marker.locator('image').getAttribute('href');
  await marker.locator('image').evaluate(async node=>{const img=new Image;img.src=node.href.baseVal;await img.decode()});
  if(shots&&width===1200)await p.locator('[data-trail]').screenshot({path:shots+'/surface-approach.jpg',type:'jpeg',quality:82});
  const before=await p.evaluate(()=>window.state());
  assert.equal(before.surface,false);
  await target.tap();
  await p.waitForFunction(()=>window.state().surface);
  const encounter=await p.evaluate(()=>window.state());
  assert.equal(encounter.template,template);assert(src.endsWith(encounter.art+'.webp'));
  // Pause auto-combat until screenshot/reload verification, or the first-time tutorial.
  await p.evaluate(()=>window.reopen());
  await p.waitForFunction(()=>window.state().surface);
  assert.equal((await p.evaluate(()=>window.state())).cell,Number(cell));
  const tutorial=p.getByRole('button',{name:'Continue to battle'});
  if(await tutorial.count())await tutorial.tap();
  const pause=p.getByRole('button',{name:'Pause',exact:true});
  if(await pause.count())await pause.tap();
  const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"][data-surface="true"]');
  await board.waitFor();
  assert.equal(await board.locator('[data-quarter-wall]').count(),0,'outdoor battle has no dungeon walls');
  assert.equal(await p.getByRole('button',{name:'Automap',exact:true}).count(),0,'no unrelated dungeon map overlay');
  assert.equal(await p.locator('.sa-delve-tools .sa-lamp').count(),0,'no dungeon lamp in field battle');
  const foe=board.locator('button[data-foe]').first();
  assert.equal(Number(await foe.getAttribute('data-tile')),encounter.foeIndex,'foe stays on the exact trail encounter adjacent tile');
  assert((await foe.locator('img').getAttribute('src')).endsWith(encounter.art+'.webp'));
  await foe.locator('img').evaluate(img=>img.decode());
  const blocked=await board.locator('[data-quarter-blocked]').evaluateAll(elements=>elements.map(el=>[el.getAttribute('data-cell'),el.getAttribute('data-quarter-blocked')]));
  assert(blocked.every(([i,type])=>encounter.blocked[i]===type),'decorations follow exact field collision map');
  assert.equal(await board.locator('[data-quarter-blocked][data-quarter-blocked="tree"]').count(),await board.locator('[data-quarter-tree]').count(),'each visible tree collision has the actual regional tree art');
  await board.locator('svg.sa-quarter-combat-ground').evaluate(async svg=>{
    await Promise.all([...svg.querySelectorAll('image')].map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()}));
  });
  if(shots&&(width===1200||width===390)){
    await p.evaluate(()=>window.previewLocale(true));await p.waitForTimeout(40);
    await p.screenshot({path:shots+'/surface-battle-'+(manual?'tactical-':'')+width+'.jpg',type:'jpeg',quality:82});
    await p.evaluate(()=>window.previewLocale(false));
  }
  if(manual){await foe.tap();const strike=p.locator('.sa-tactical-moves button').first();assert(await strike.isEnabled(),'adjacent real foe can be struck');await strike.tap();}
  const resume=p.getByRole('button',{name:'Resume combat',exact:true});
  if(await resume.count())await resume.tap();
  await p.waitForFunction(()=>!window.state().surface,null,{timeout:16000});
  await p.locator('[data-trail="'+cell+'"]').waitFor();
  const after=await p.evaluate(()=>window.state());
  assert.equal(after.world,before.world);assert.equal(after.clears,before.clears+1);assert(after.gold>before.gold);
  assert.equal(await target.count(),0);
  await p.evaluate(()=>window.reopen());
  await p.locator('[data-trail="'+cell+'"]').waitFor();
  assert.equal(await target.count(),0);
  await p.locator('[data-leave-trail]').tap();
  await p.locator('[data-enter-trail]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS surface real trail→actual foe→battle→same tile→save/reload',width,height,manual?'tactical':'auto');
  await p.close();
 }
} finally {await browser.close();}
