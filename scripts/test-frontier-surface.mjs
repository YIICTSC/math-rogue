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
import {dailySurface,surfaceFloor,surfaceGround,surfaceKey,surfaceFoeIndex,surfaceFoeIndices,surfaceEncounterMembers,surfaceTrailPath,SURFACE_CENTER} from './outdoor';
import {startAdventure,defaultCharacter} from './state';
import {FOES,creatureArt} from './content';
import {ACADEMY_WORLD,addressKey,dayAt,townAt} from './world';
import {landscape} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY, SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main')), noop=()=>{};
let japanese=false;const t=v=>japanese?v[0]:(v[1]??v[0]);
window.previewLocale=value=>{japanese=value;render();};
const check=(v,m)=>{if(!v)throw Error(m)};
const fresh=(id='surface-fixture',x=0,y=0,day=1)=>{
 const s=startAdventure({...defaultCharacter(),name:'Field test',portrait:'f1',deathRule:'return-town'},id);
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;
 s.frontier.rules.weather=false;s.gear[0].power=80;s.gear[0].weapon='bow';s.level=12;s.character.stats.finesse=12;
 s.gear.push({id:'fixture-coat',slot:'coat',rarity:'common',power:20,found:1});s.equipment.coat='fixture-coat';s.hp=20+s.character.stats.might*3+s.level*3;return s;
};
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{
 clear();let s=fresh('model'),samples=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]])for(let d=1;d<=16;d++){
  const local={...s,location:{world:ACADEMY_WORLD,x,y},time:(d-1)*24+9};
  const trip=dailySurface(local);
  check(trip,'visible encounter missing '+x+','+y+' day '+d);
  const region=townAt(local.location).biome;
  const members=surfaceEncounterMembers(trip),indices=surfaceFoeIndices(trip);
  const expected=[1,2,1,2,3,1,2,['alpine','ember','sky'].includes(region)?4:3][(d-1)%8];
  check(members.length===expected,'regional group/day pattern '+region+' day '+d);
  check(members.every(member=>FOES[member.template].theme===region&&!FOES[member.template].warden),'regional enemy IDs');
  check(members[0].template===trip.template&&members[0].cell===trip.foeCell,'primary member stable');
  check(JSON.stringify(dailySurface({...local,level:50,followers:['fake']}))===JSON.stringify(trip),'no level/party reroll');
  const ground=surfaceGround(trip), map=landscape(region,x,y),blocked=new Set(members.map(member=>member.cell));
  const approach=surfaceTrailPath(map,12,trip.cell,blocked);
  check(approach.length&&!approach.some(cell=>blocked.has(cell))&&ground.open.includes(SURFACE_CENTER)&&
    new Set(indices).size===members.length&&indices.every(i=>i!==SURFACE_CENTER&&ground.open.includes(i)),'reachable distinct real clearing');
  check(surfaceFloor(trip).stairs===-1&&!Object.keys(surfaceFloor(trip).features).length,'no dungeon fixtures');
  samples++;
 }
 // A second deterministic sample exercises generated-world geography and
 // all region layouts, not only the hand-authored central towns.
 const generated=fresh('sample-generated');const generatedWorld='surface-generated-proof';
 for(let n=0;n<50;n++)for(let d=1;d<=8;d++){
  const x=(n*17)%53-26,y=(n*29)%67-33;
  const local={...generated,location:{world:generatedWorld,x,y},time:(d-1)*24+9};
  const trip=dailySurface(local),region=townAt(local.location).biome;
  check(trip,'generated encounter missing '+x+','+y+' '+d);
  const members=surfaceEncounterMembers(trip),indices=surfaceFoeIndices(trip),map=landscape(region,x,y),blocked=new Set(members.map(m=>m.cell));
  const expected=[1,2,1,2,3,1,2,['alpine','ember','sky'].includes(region)?4:3][d-1];
  const route=surfaceTrailPath(map,12,trip.cell,blocked);
  check(members.length===expected&&route.length&&!route.some(cell=>blocked.has(cell))&&new Set(indices).size===members.length&&
    indices.every(i=>surfaceGround(trip).open.includes(i))&&members.every(m=>FOES[m.template].theme===region),'generated group path/positions');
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
 let tactical=fresh('manual-surface',0,0,4);tactical.frontier.rules.tactical=true;
 const manualTrip=dailySurface(tactical);tactical=play(tactical,{type:'surface-encounter',cell:manualTrip.cell,event:false});
 check(JSON.stringify(tactical.delve.encounter.tactics.cells)===JSON.stringify(surfaceFoeIndices(manualTrip))&&tactical.delve.encounter.enemies.length===2,'same visible group tiles in manual battle');
 const step=[...fieldFloor(tactical).open].find(cell=>canTacticalStep(tactical,cell));
 check(step!==undefined,'manual field tactical step available');
 const moved=play(tactical,{type:'tactical-step',cell:step});
 check(moved.delve.cell===step&&moved.surfaceTrip.cell===manualTrip.cell&&moved.delve.encounter.turn===1&&moved.time===tactical.time&&moved.delve.encounter.tactics.movement<3,'manual moves do not corrupt trail origin or advance turn');
 const classic=structuredClone(tactical);delete classic.delve.encounter.tactics.movement;
 const classicMoved=play(classic,{type:'tactical-step',cell:step});
 check(classicMoved.delve.encounter.turn===2&&classicMoved.delve.encounter.tactics.movement===undefined,'old active field uses classic turns');
 check(saveAdventure(moved,null)==='saved','manual fight save');
 const manual=loadAdventures().find(s=>s.id==='manual-surface');
 check(manual?.delve.cell===step&&manual.surfaceTrip.cell===manualTrip.cell&&manual.delve.encounter.tactics.cells.length===2,'manual fight reload');
 // Persist a first-wave surface record without the new member field.
 let legacy=fresh('legacy-surface');let legacyTrip=dailySurface(legacy);legacy=play(legacy,{type:'surface-encounter',cell:legacyTrip.cell,event:false});delete legacy.surfaceTrip.foes;
 check(saveAdventure(legacy,null)==='saved','legacy single-foe record can save');
 check(surfaceEncounterMembers(loadAdventures().find(x=>x.id==='legacy-surface').surfaceTrip).length===1,'legacy group fallback');
 // Real group defeat uses existing town-rescue rule, no clear/reward.
 let defeat=fresh('defeat-surface',0,-1,8);const danger=dailySurface(defeat);defeat=play(defeat,{type:'surface-encounter',cell:danger.cell,event:false});
 check(defeat.delve.encounter.enemies.length===4,'dangerous pack');
 const wins=defeat.counters.combats,defeats=defeat.defeats;defeat.hp=1;
 for(let n=0;n<12&&defeat.delve;n++)defeat=play(defeat,{type:'combat',move:'guard',target:0});
 check(!defeat.delve&&defeat.defeats===defeats+1&&!defeat.surfaceTrip&&!defeat.surfaceClears&&defeat.counters.combats===wins,'pack defeat no reward or stale return');
 // Retrying a group after retreat must keep all initial IDs and positions.
 let group=fresh('group',0,1,5);const groupTrip=dailySurface(group);group=play(group,{type:'surface-encounter',cell:groupTrip.cell,event:true});
 const groupGold=group.gold;
 while(group.delve?.encounter.turn<3)group=play(group,{type:'combat',move:'guard',target:0});
 group=play(group,{type:'combat',move:'retreat',target:0});
 check(!group.delve&&group.gold===groupGold&&group.surfaceTrip.cell===groupTrip.cell&&!group.surfaceClears,'group retreat');
 const sameTrip=dailySurface(group);check(JSON.stringify(surfaceEncounterMembers(sameTrip))===JSON.stringify(surfaceEncounterMembers(groupTrip)),'group retry deterministic');
 group=play(group,{type:'surface-encounter',cell:groupTrip.cell,event:true});
 const groupWins=group.counters.combats;
 for(let n=0;n<20&&group.delve;n++){
  const target=group.delve.encounter.enemies.findIndex(enemy=>enemy.hp>0);
  group=play(group,{type:'combat',move:'strike',target});
 }
 check(!group.delve&&group.counters.combats===groupWins+1&&group.gold>groupGold&&group.surfaceTrip.cell===groupTrip.cell&&!dailySurface(group),'group victory once exact return '+JSON.stringify({d:group.delve,trip:group.surfaceTrip,wins:group.counters.combats,gold:group.gold,day:dayAt(group.time),clears:group.surfaceClears}));
 check(saveAdventure(group,null)==='saved','group win save');
 const savedGroup=loadAdventures().find(x=>x.id==='group');
 check(savedGroup.surfaceTrip.cell===groupTrip.cell&&!dailySurface(savedGroup),'group daily clear persisted');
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
window.reset=(manual=false,x=0,y=0,day=1)=>{clear();s=fresh('surface-fixture',x,y,day);s.frontier.rules.tactical=manual;key++;if(saveAdventure(s,null)!=='saved')throw Error('fixture save');render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.state=()=>({cell:s.surfaceTrip?.cell,world:addressKey(s.location),surface:s.delve?.surface??false,clears:s.counters.combats,gold:s.gold,template:s.delve?.encounter.enemies[0].template,expected:dailySurface(s)?.template,art:s.delve?creatureArt(FOES[s.delve.encounter.enemies[0].template]):null,day:dayAt(s.time),members:s.surfaceTrip?surfaceEncounterMembers(s.surfaceTrip):[],arts:s.delve?.encounter.enemies.map(enemy=>creatureArt(FOES[enemy.template]))??[],alive:s.delve?.encounter.enemies.flatMap((enemy,i)=>enemy.hp>0?[i]:[])??[],battleCells:s.delve?.encounter.tactics?.cells??[],foeIndices:s.surfaceTrip?surfaceFoeIndices(s.surfaceTrip):[],foeIndex:s.surfaceTrip?surfaceFoeIndex(s.surfaceTrip):null,blocked:s.surfaceTrip?surfaceGround(s.surfaceTrip).blocked:{}});
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
try {
 for(const [width,height,manual,x,y,day] of [[568,320,false,0,0,2],[390,844,false,-1,0,5],[844,390,false,1,0,4],[1200,850,false,0,-1,8],[568,320,true,0,0,2],[390,844,true,0,1,2],[844,390,true,1,0,4],[1200,850,true,1,-1,4]]){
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
  if(width===568){assert.equal(await p.evaluate(()=>window.verify()),496);}
  await p.evaluate(([manual,x,y,day])=>window.reset(manual,x,y,day),[manual,x,y,day]);
  await p.locator('[data-enter-trail]').tap();
  const target=p.locator('[data-surface-hunt]');
  await target.waitFor();
  const cell=await target.getAttribute('data-surface-hunt');
  await target.tap();
  const markers=p.locator('[data-surface-creature]');const marker=p.locator('[data-surface-member="0"]');
  await p.locator('[data-trail="'+cell+'"]').waitFor();
  await marker.waitFor();
  const template=Number(await marker.getAttribute('data-surface-creature'));
  const markerRecords=await markers.evaluateAll(nodes=>nodes.map(n=>({index:Number(n.getAttribute('data-surface-member')),template:Number(n.getAttribute('data-surface-creature')),cell:Number(n.getAttribute('data-surface-tile')),src:n.querySelector('image').href.baseVal})).sort((a,b)=>a.index-b.index));
  assert.equal(markerRecords.length,Number(await target.getAttribute('data-surface-count')));
  assert(markerRecords.length>=2&&new Set(markerRecords.map(m=>m.cell)).size===markerRecords.length);
  await markers.evaluateAll(async nodes=>{await Promise.all(nodes.map(node=>{const img=new Image;img.src=node.querySelector('image').href.baseVal;return img.decode()}))});
  for(const m of markerRecords)assert.equal(await p.locator('[data-step="'+m.cell+'"]').getAttribute('aria-disabled'),'true','spatially occupied enemy tile');
  const actorDisplay=await markers.evaluateAll(nodes=>nodes.map(node=>{
    const svg=node.querySelector('[data-quarter-svg-art]'),image=svg.querySelector('image'),mode=svg.dataset.quarterSourceAlpha;
    const foot=svg.dataset.quarterGroundAnchor.split(',').map(Number),size=Number(svg.getAttribute('width'));
    const x=Number(svg.getAttribute('x')),y=Number(svg.getAttribute('y')),mask=image.getAttribute('mask');
    const id=mask?.slice(5,-1),definition=id&&document.getElementById(id);
    return {key:svg.dataset.quarterSvgArt,mode,mask,hasMask:Boolean(definition?.querySelector('path')&&definition.querySelector('path').getAttribute('d')),xDelta:Math.abs(x+size*foot[0]/100),lift:-(y+size*foot[1]/100),size};
  }));
  assert(actorDisplay.every(a=>a.xDelta<.01&&a.lift>=-.01&&a.lift<10&&a.size>=60&&a.size<90),'exact projected ground and flying lift');
  assert(actorDisplay.every(a=>a.mode==='mask'?a.mask&&a.hasMask:!a.mask&&!a.hasMask),'hand-fit opaque masks versus unmodified native alpha');
  assert.equal(new Set(actorDisplay.filter(a=>a.mask).map(a=>a.mask)).size,actorDisplay.filter(a=>a.mask).length,'unique per-actor mask ids');
  const depth=await p.locator('[data-trail-actor-depth]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.trailActorDepth)));
  assert(depth.every((y,i)=>i===0||y>=depth[i-1]),'field scenery, hero and actual creatures sorted in same depth pass '+JSON.stringify(depth));
  // Verify actual SVG rasterization, not just the mask attribute: the legacy
  // source is RGB and its corners become clear through the same fitted mask.
  const pixels=await markers.evaluateAll(async nodes=>Promise.all(nodes.map(async node=>{
    const svg=node.querySelector('[data-quarter-svg-art]'),source=svg.querySelector('image').href.baseVal;
    const blob=await (await fetch(source)).blob(),data=await new Promise((resolve,reject)=>{const read=new FileReader();read.onload=()=>resolve(read.result);read.onerror=reject;read.readAsDataURL(blob)});
    const sample=async url=>{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=c.height=100;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,100,100);const px=ctx.getImageData(0,0,100,100).data;let transparent=0,opaque=0;for(let i=3;i<px.length;i+=4){if(px[i]<8)transparent++;if(px[i]>230)opaque++;}return {transparent,opaque}};
    const copy=svg.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('x','0');copy.setAttribute('y','0');copy.setAttribute('width','100');copy.setAttribute('height','100');copy.removeAttribute('style');copy.querySelector('image').setAttribute('href',data);
    const actual=await sample('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy)));
    return {mode:svg.dataset.quarterSourceAlpha,original:await sample(data),actual};
  })));
  for(const v of pixels){if(v.mode==='mask')assert(v.actual.transparent>v.original.transparent+300&&v.actual.opaque>1500,'opaque card corners now genuinely transparent');else assert(Math.abs(v.actual.transparent-v.original.transparent)<120&&Math.abs(v.actual.opaque-v.original.opaque)<150,'native alpha art is retained');}

  if(shots)await p.locator('[data-trail]').screenshot({path:shots+'/surface-approach-'+(manual?'tactical-':'')+width+'.jpg',type:'jpeg',quality:88});
  const before=await p.evaluate(()=>window.state());
  assert.equal(before.surface,false);
  await p.locator('[data-surface-hit="0"] circle').first().tap();
  await p.waitForFunction(()=>window.state().surface);
  const encounter=await p.evaluate(()=>window.state());
  assert.equal(encounter.template,template);assert.deepEqual(markerRecords.map(m=>({template:m.template,cell:m.cell})),encounter.members);assert(markerRecords.every((m,i)=>m.src.endsWith(encounter.arts[i]+'.webp')));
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
  const foes=board.locator('button[data-foe]');
  assert.equal(await foes.count(),encounter.members.length);
  const boardFoes=await foes.evaluateAll((nodes,indices)=>nodes.map(n=>({i:indices.indexOf(Number(n.dataset.tile)),cell:Number(n.dataset.tile),src:n.querySelector('img').src})).sort((a,b)=>a.i-b.i),encounter.foeIndices);
  assert.deepEqual(boardFoes.map(m=>m.cell),encounter.foeIndices,'all foes stay on their actual initial trail cells');
  assert(boardFoes.every((m,i)=>m.src.endsWith(encounter.arts[i]+'.webp')));
  await foes.evaluateAll(async nodes=>{await Promise.all(nodes.map(n=>n.querySelector('img').decode()))});
  const blocked=await board.locator('[data-quarter-blocked]').evaluateAll(elements=>elements.map(el=>[el.getAttribute('data-cell'),el.getAttribute('data-quarter-blocked')]));
  assert(blocked.every(([i,type])=>encounter.blocked[i]===type),'decorations follow exact field collision map');
  assert.equal(await board.locator('[data-quarter-blocked][data-quarter-blocked="tree"]').count(),await board.locator('[data-quarter-tree]').count(),'each visible tree collision has the actual regional tree art');
  await board.locator('svg.sa-quarter-combat-ground').evaluate(async svg=>{
    await Promise.all([...svg.querySelectorAll('image')].map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()}));
  });
  if(shots){
    await p.evaluate(()=>window.previewLocale(true));await p.waitForTimeout(40);
    await p.screenshot({path:shots+'/surface-group-'+(manual?'tactical-':'')+width+'.jpg',type:'jpeg',quality:82});
    await p.evaluate(()=>window.previewLocale(false));
  }
  if(manual){
   for(let i=0;i<12&&(await p.evaluate(()=>window.state().surface));i++){
    const current=await p.evaluate(()=>window.state());
    const target=current.alive[0],button=board.locator('button[data-foe][data-tile="'+current.battleCells[target]+'"]');
    await button.tap();
    const strike=p.locator('.sa-tactical-moves button').first();
    assert(await strike.isEnabled(),'nearby group foe reachable by bow');
    await strike.tap();await p.waitForTimeout(120);
   }
  }
  const resume=p.getByRole('button',{name:'Resume combat',exact:true});
  if(await resume.count())await resume.tap();
  await p.waitForFunction(()=>!window.state().surface,null,{timeout:25000});
  await p.locator('[data-trail="'+cell+'"]').waitFor();
  const after=await p.evaluate(()=>window.state());
  assert.equal(after.world,before.world);assert.equal(after.clears,before.clears+1);assert(after.gold>before.gold);
  assert.equal(await target.count(),0);
  if(shots){await p.evaluate(()=>window.previewLocale(true));await p.waitForTimeout(45);await p.locator('[data-trail]').screenshot({path:shots+'/surface-group-return-'+(manual?'tactical-':'')+width+'.jpg',type:'jpeg',quality:88});await p.evaluate(()=>window.previewLocale(false));}
  await p.evaluate(()=>window.reopen());
  await p.locator('[data-trail="'+cell+'"]').waitFor();
  assert.equal(await target.count(),0);
  await p.locator('[data-leave-trail]').tap();
  await p.locator('[data-enter-trail]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS group surface actual trail→distinct foe tiles→battle→same tile→save/reload',width,height,manual?'tactical':'auto');
  await p.close();
 }
} finally {await browser.close();}
