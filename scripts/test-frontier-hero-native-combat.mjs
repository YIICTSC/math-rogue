import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';

const contactColumn=(a,action)=>Math.min(a.frames.length-1,action==='down'?a.frames.length-1:action==='hurt'?1:2);
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {HERO_ACTION_ATLASES,validHeroActionAtlas,heroActionDirectionAvailable,heroActionPlan,activeHeroAction,heroActionFrame,heroActionContactColumn} from './heroActionArt';
import {battleSoundPlan} from './BattleEffects';
import {project} from './quarter';
import DelveView from './Delve.tsx';
import {TownOverview} from './Town';
import {audioService} from '../../../services/audioService';
import {useBattleSound} from './BattleEffects';
import {battleTiming,finalBattleFrame} from './battleFeedback';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter,maxFocus} from './state';
import {FOES,creatureArt} from './content';
import {recordFor} from './delve';
import {fieldFloor,pathTo,pathsFrom} from './frontierWorld';
import {neighbor,ENTRY_CELL,residentsAt} from './world';
import {canTacticalStep} from './fieldTactics';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main'));
const noop=()=>{};
let japanese=false;
const t=v=>japanese?v[0]:(v[1]??v[0]);
window.languageForProof=value=>{japanese=value;render();};
let state,cue=null;window.catalog=HERO_ACTION_ATLASES;window.decodes=[];const NativeImage=window.Image;window.Image=function(...args){const image=new NativeImage(...args);image.addEventListener('load',()=>{if(image.src.includes('/hero-actions/'))window.decodes.push([new URL(image.src).pathname,image.naturalWidth,image.naturalHeight]);});return image;};
window.expected=null;
window.inspectRegistry=async()=>{let atlases=0,frames=0,accepted=0,poses=0;const files=new Set();
 for(const [portrait,actions] of Object.entries(HERO_ACTION_ATLASES))for(const [action,a] of Object.entries(actions)){
  if(!validHeroActionAtlas(portrait,action,a)||files.has(a.file))throw Error('invalid or duplicate production atlas '+portrait+'/'+action);
  files.add(a.file);const image=new Image();image.src='/'+a.file;await image.decode();
  if(image.naturalWidth!==a.cell*a.frames.length||image.naturalHeight!==a.cell*4)throw Error('native atlas dimensions '+a.file);
  atlases++;frames+=4*a.frames.length;accepted+=(a.directions?.length??4)*a.frames.length;poses+=(a.directions?.length??4)*(['strike','cast','special','evade','hurt','down'].includes(action)?1:a.frames.length);
 }return {atlases,frames,accepted,held:frames-accepted,poses};};
window.sounds=[];
audioService.playAttackEffectSound=(sound)=>window.sounds.push(sound);
audioService.playStatusEffectSound=(sound)=>window.sounds.push(sound);
function App(){useBattleSound(cue);if(!cue?.ending&&!state.delve)return <TownOverview state={state} send={send} t={t} declare={noop} showMap={noop} showRoutes={noop} showField={noop}/>;return <DelveView state={cue?.ending??state} cue={cue} send={send}
 t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>flushSync(()=>root.render(<App/>));
const move=(s,target)=>play(s,{type:'move',direction:'forward',target});
function send(action){
 const prior=state,events=[];
 const next=play(state,action,events);
 if(next===state)return false;
 state=next;
 const timing=battleTiming(events);
 cue=events.length?{revision:state.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 if(saveAdventure(next,prior.revision)!=='saved')throw Error('battle saving failed');
 if(action.type==='combat')window.expected={action,time:next.time,revision:next.revision,events, duration:timing.duration, sounds:battleSoundPlan(cue).map(v=>v.sound), saved:JSON.stringify(loadAdventures()[0]),state:JSON.stringify(state)};
 render();
 if(cue){const revision=cue.revision;setTimeout(()=>{if(cue?.revision===revision){cue=null;render()}},timing.duration);}
 return true;
}
window.reset=(manual,surprise,portrait='f1',fixture='quarter-combat-fixture')=>{
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 // Start through the real adventure and dungeon entrance transitions.
 state=play(startAdventure({...defaultCharacter(),name:'Aoi',portrait},fixture),{type:'enter'});
 state.frontier.rules.tactical=manual;
 state.frontier.rules.weather=false;
 const locals=residentsAt(state.location).slice(0,3);
 for(const resident of locals)state.friends[resident.id]={resident,trust:5,offeredDay:0,visitedDay:0};
 state.followers=[];
 const floor=fieldFloor(state);
 const record=recordFor(state,1);
 // Prepare a previously explored corridor and walk it using the real rules.
 // Clear blocking incidental traps/runes to isolate the combat fixture.
 const target=Number(Object.keys(floor.features).find(i=>floor.features[i]==='pack'));
 const route=pathTo(pathsFrom(state.delve.cell,i=>floor.open.has(i)),state.delve.cell,target);
 if(!route.length||route.at(-1)!==target)throw Error('pack route');
 record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==target);
 state.delve.light=14;
 if(!surprise){for(const step of route)state=move(state,step);if(state.delve.cell!==target)throw Error('cannot walk to natural pack');}
 else {
   // Actual threat-triggered patrol encounter, not a prebuilt battle object.
   const start=state.delve.cell;
   const dest=[0,1,2,3].map(d=>neighbor(start,d)).find(n=>n!==ENTRY_CELL&&floor.open.has(n));
   if(dest===undefined)throw Error('patrol route');
   state.delve.light=0;state.delve.threat=8;state.delve.direction=[0,1,2,3].find(d=>neighbor(start,d)===dest);
   window.patrolDestination=dest;
 }
 cue=null;window.expected=null;window.sounds=[];window.decodes=[];if(saveAdventure(state,null)!=='saved')throw Error('initial fixture save failed');render();
};
window.combatState=()=>({cell:state.delve.cell,encounter:state.delve.encounter,turn:state.delve.encounter?.turn,
 creatures:state.delve.encounter?.enemies.map(e=>'sprites/school-adventure/'+creatureArt(FOES[e.template])+'.webp')});
// Select a deterministic seed by running the real engine on a clone. Only the
// subsequent actual Guard tap creates the tested miss/cue and save.
const rowOf=(s,from,to)=>{const a=project(from),b=project(to),dx=b.x-a.x,dy=b.y-a.y;return dx>0?(dy<0?0:1):dx<0?(dy>0?2:3):s.delve.direction;};
const missSeed=(s,wanted)=>{const action={type:'combat',move:'guard',target:0};
 for(let seed=0;seed<2048;seed++){const before=structuredClone(s);before.rng=seed;const events=[];const after=play(before,action,events);
 const miss=events.find(e=>e.outcome==='miss'&&e.to.side==='hero'&&e.from.side==='foe'&&(wanted===undefined||wanted.includes(rowOf(s,e.to.cell,e.from.cell))));
 if(miss&&after!==before&&after.delve?.encounter)return {seed,miss};}
 return null;};
window.prepareSpecial=()=>{state.level=10;state.xp=0;state.focus=maxFocus(state);if(saveAdventure(state,state.revision)!=='saved')throw Error('special fixture save');render();};
window.prepareEvade=wanted=>{const found=missSeed(state,wanted);if(found){state.rng=found.seed;if(saveAdventure(state,state.revision)!=='saved')throw Error('evade seed save');}return found;};
// Choose a real legal movement route on cloned state, then replay every step by
// genuine tactical UI controls. Never reposition an actor or invent a cue.
window.findEvadeRoute=wanted=>{const q=[{s:state,path:[]}],seen=new Set();
 while(q.length){const {s,path}=q.shift();const d=s.delve,b=d?.encounter;if(!b?.tactics||s.hp<5)continue;
 const k=d.cell+':'+b.tactics.cells.join(',')+':'+b.turn+':'+s.hp+':'+b.enemies.map(x=>x.hp).join(',');if(seen.has(k))continue;seen.add(k);
 if(b.tactics.cells.some((cell,i)=>b.enemies[i].hp>0&&wanted.includes(rowOf(s,d.cell,cell)))&&missSeed(s,wanted))return path;
 if(path.length>=6)continue;
 const choices=[0,1,2,3].map(dir=>neighbor(d.cell,dir)).filter(cell=>canTacticalStep(s,cell)).map(cell=>({type:'tactical-step',cell}));
 choices.push({type:'combat',move:'guard',target:0});
 for(const action of choices){const after=play(s,action,[]);if(after!==s&&after.delve?.encounter)q.push({s:after,path:[...path,action]});}
 }return null;};
window.findCastRoute=wanted=>{const q=[{s:state,path:[]}],seen=new Set();
 while(q.length){const {s,path}=q.shift();const d=s.delve,b=d?.encounter;if(!b?.tactics||s.hp<5)continue;
 const k=d.cell+':'+b.tactics.cells.join(',')+':'+b.turn+':'+s.hp+':'+b.enemies.map(x=>x.hp).join(',');if(seen.has(k))continue;seen.add(k);
 const target=b.tactics.cells.findIndex((cell,i)=>b.enemies[i].hp>0&&wanted===rowOf(s,d.cell,cell));
 if(target>=0){const events=[],after=play(s,{type:'combat',move:'spark',target},events);
 if(after!==s&&events.some(e=>e.art==='arcane'&&e.from.side==='hero'&&e.to.side==='foe'))return {path,target};}
 if(path.length>=6)continue;
 const choices=[0,1,2,3].map(dir=>neighbor(d.cell,dir)).filter(cell=>canTacticalStep(s,cell)).map(cell=>({type:'tactical-step',cell}));
 choices.push({type:'combat',move:'guard',target:0});
 for(const action of choices){const after=play(s,action,[]);if(after!==s&&after.delve?.encounter)q.push({s:after,path:[...path,action]});}
 }return null;};
const hurtSeed=(s,wanted)=>{const action={type:'combat',move:'strike',target:0};
 for(let seed=0;seed<2048;seed++){const before=structuredClone(s);before.rng=seed;const events=[];const after=play(before,action,events);
 const hits=events.filter(e=>e.outcome==='hit'&&e.hp<0&&e.to.side==='hero'&&e.from.side==='foe');
 const hit=hits.find(e=>wanted===undefined||rowOf(s,e.to.cell,e.from.cell)===wanted);
 if(hit&&after!==before&&after.hp>0&&after.delve?.encounter&&(wanted===undefined||hits.every(e=>rowOf(s,e.to.cell,e.from.cell)===wanted)))return {seed,hit};}
 return null;};
window.prepareHurt=wanted=>{const found=hurtSeed(state,wanted);if(found){state.rng=found.seed;if(saveAdventure(state,state.revision)!=='saved')throw Error('hurt seed save');}return found;};
window.findHurtRoute=wanted=>{const q=[{s:state,path:[]}],seen=new Set();
 while(q.length){const {s,path}=q.shift(),d=s.delve,b=d?.encounter;if(!b?.tactics||s.hp<5)continue;
 const k=d.cell+':'+b.tactics.cells.join(',')+':'+b.turn+':'+s.hp+':'+b.enemies.map(x=>x.hp).join(',');if(seen.has(k))continue;seen.add(k);
 if(b.tactics.cells.some((cell,i)=>b.enemies[i].hp>0&&rowOf(s,d.cell,cell)===wanted)&&hurtSeed(s,wanted))return path;
 if(path.length>=6)continue;
 const choices=[0,1,2,3].map(dir=>neighbor(d.cell,dir)).filter(cell=>canTacticalStep(s,cell)).map(cell=>({type:'tactical-step',cell}));
 choices.push({type:'combat',move:'guard',target:0});
 for(const action of choices){const after=play(s,action,[]);if(after!==s&&after.delve?.encounter)q.push({s:after,path:[...path,action]});}
 }return null;};

// Prepare a valid one-HP rescue-rule fixture, then choose a seed using the real engine.
// Only the subsequent Strike tap generates the lethal event and saved defeat.
window.prepareDown=wanted=>{const action={type:'combat',move:'strike',target:0};
 for(let seed=0;seed<2048;seed++){const before=structuredClone(state);before.hp=1;before.character.deathRule='return-town';before.rng=seed;const events=[];const after=play(before,action,events);
 const hit=events.find(e=>e.outcome==='hit'&&e.hp===-1&&e.to.side==='hero'&&e.from.side==='foe'&&(wanted===undefined||rowOf(before,e.to.cell,e.from.cell)===wanted));
 if(hit&&after!==before&&!after.delve&&after.defeats===before.defeats+1&&after.hp>0&&after.fallenAt===null){
 state.hp=before.hp;state.character.deathRule=before.character.deathRule;state.rng=seed;
 if(saveAdventure(state,state.revision)!=='saved')throw Error('down seed save');render();return {seed,hit,defeats:before.defeats,hp:after.hp,fee:before.gold-after.gold};}}
 return null;};
const m6ActionSeed=(s,wanted,kind)=>{
 const b=s.delve?.encounter;if(!b?.tactics)return null;
 for(let target=0;target<b.enemies.length;target++){
  if(b.enemies[target].hp<=0||rowOf(s,s.delve.cell,b.tactics.cells[target])!==wanted)continue;
  const action={type:'combat',move:kind==='cast'?'spark':'strike',target};
  for(let seed=0;seed<32;seed++){
   const before=structuredClone(s);before.rng=seed;const events=[];const after=play(before,action,events);
   if(after===before||after.hp<=0||!events.some(e=>e.from.side==='hero'&&e.to.side==='foe'&&(kind==='cast'?e.art==='arcane':e.art==='slash')))continue;
   const cue={revision:after.revision,events,...battleTiming(events),ending:before.delve?.encounter&&!after.delve?.encounter?finalBattleFrame(before,events):undefined};
   const clips=heroActionPlan(cue,before.delve.direction,p=>project(p.cell),after.hp),a=HERO_ACTION_ATLASES.m6[kind],frames=new Set();let samples=0;
   for(let n=0;n<cue.duration;n+=16){const clip=activeHeroAction(clips,n);if(clip?.action===kind&&clip.facing===wanted){frames.add(heroActionFrame(a,clip,n).col);samples++;}}
   if(samples>=3&&frames.size===1&&frames.has(heroActionContactColumn(a,kind)))return {seed,target,frames:[...frames],duration:cue.duration};
  }
 }
 return null;
};
window.findM6Route=(wanted,kind)=>{
 const q=[{s:state,path:[]}],seen=new Set();
 while(q.length){const {s,path}=q.shift(),d=s.delve,b=d?.encounter;if(!b?.tactics||s.hp<5)continue;
 const k=d.cell+':'+b.tactics.cells.join(',')+':'+b.turn+':'+s.hp+':'+b.enemies.map(x=>x.hp).join(',');if(seen.has(k))continue;seen.add(k);
 if(b.tactics.cells.some((cell,i)=>b.enemies[i].hp>0&&rowOf(s,d.cell,cell)===wanted)){const proof=m6ActionSeed(s,wanted,kind);if(proof)return {path,proof};}
 if(path.length>=6)continue;
 const choices=[0,1,2,3].map(dir=>neighbor(d.cell,dir)).filter(cell=>canTacticalStep(s,cell)).map(cell=>({type:'tactical-step',cell}));
 choices.push({type:'combat',move:'guard',target:0});
 for(const action of choices){const after=play(s,action,[]);if(after!==s&&after.delve?.encounter)q.push({s:after,path:[...path,action]});}
 }return null;
};
window.prepareM6=(wanted,kind)=>{const found=m6ActionSeed(state,wanted,kind);if(found){state.rng=found.seed;if(saveAdventure(state,state.revision)!=='saved')throw Error('m6 seed save');}return found;};
window.restore=()=>{const slots=loadAdventures();if(!slots.length)throw Error('battle save missing');state=slots[0];cue=null;render();};
window.proof=()=>({state:JSON.stringify(state),saved:JSON.stringify(loadAdventures()[0]),sounds:window.sounds,expected:window.expected,cueActive:Boolean(cue)});
window.direction=(from,to)=>{const a=project(from),b=project(to),dx=b.x-a.x,dy=b.y-a.y;return dx>0?(dy<0?0:1):dx<0?(dy>0?2:3):state.delve.direction};
window.reset(false,false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const until=async(fn,label)=>{for(let i=0;i<200;i++){if(await fn())return;await delay(20);}assert.fail(label)};
let checkedRegistry=false;
const requiredPortraits=['f1','m1','f2','m2'];
const battleProofs=[[390,844,'f1'],[844,390,'m1'],[568,320,'f2'],[1200,850,'m2'],[390,844,'f3'],[844,390,'m3'],[568,320,'f4'],[1200,850,'m4'],[1200,850,'m5'],[1200,850,'m6']];
try{
 for(const [width,height,portrait] of battleProofs.filter(([w,,id])=>(!process.env.SIZES||process.env.SIZES.split(',').includes(String(w)))&&(!process.env.PORTRAITS||process.env.PORTRAITS.split(',').includes(id)))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'no-preference'}),errors=[];
  p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
  if(process.env.CPU_THROTTLE){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_THROTTLE)});}
  let missing=false, missingRequests=0;const heroRequests=[];
  await p.route('**/*',r=>{
    const path='public'+new URL(r.request().url()).pathname;
    if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});
    if(path.includes('/hero-actions/'))heroRequests.push(path);
    if(missing&&path===`public/sprites/frontier-quarter/hero-actions/${portrait}/strike.webp`){missingRequests++;return r.abort();}
    return existsSync(path)?r.fulfill({path}):r.abort();
  });
  const origin=new Date(2026,0,1);
  await p.clock.install({time:origin});
  await p.goto('http://localhost/');
  for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters','cityField','townPlaza'])await p.addStyleTag({path:dir+'/'+file+'.css'});
  await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));
  await p.addScriptTag({content:outputFiles[0].text});
  const hero=p.locator('.sa-quarter-hero'),board=p.locator('[data-quarter-combat="automatic"]');
  const inspectRegistry=async()=>{if(checkedRegistry)return;
    // Catalog is additive: every currently registered image must decode and meet
    // the existing release floor, including new heroes/actions beyond these selected real battle routes.
    const registry=await p.evaluate(()=>window.catalog);
    for(const id of requiredPortraits)assert(registry[id]?.strike,'required true strike '+id);
    for(const id of ['f1','m1'])for(const action of ['cast','special','evade','hurt','down'])assert(registry[id]?.[action],'required existing '+id+'/'+action);
    const complete=await p.evaluate(()=>window.inspectRegistry());
    assert(complete.atlases>=14&&complete.frames>=224,'production atlas floor');
    assert.equal(complete.atlases,Object.values(registry).reduce((n,a)=>n+Object.keys(a).length,0),'every registry entry inspected');
    assert.equal(complete.frames,Object.values(registry).flatMap(Object.values).reduce((n,a)=>n+4*a.frames.length,0),'every physical directional frame counted');
    assert.equal(complete.accepted,Object.values(registry).flatMap(Object.values).reduce((n,a)=>n+(a.directions?.length??4)*a.frames.length,0),'only verified directional frames counted');
    assert.equal(complete.held,complete.frames-complete.accepted);
    if(process.env.REQUIRE_ALL_HERO_ACTIONS==='1'){assert.equal(Object.keys(registry).length,40);assert.equal(complete.atlases,240);assert.equal(complete.poses,960);}
    assert.equal(complete.poses,Object.entries(registry).flatMap(([id,actions])=>Object.entries(actions)).reduce((n,[action,a])=>n+(a.directions?.length??4)*(['strike','cast','special','evade','hurt','down'].includes(action)?1:a.frames.length),0),'runtime poses counted separately from original physical art');
    checkedRegistry=true;console.log('PASS full dynamically registered native atlas catalog',complete);
  };
  const catalog=await p.evaluate(id=>window.catalog[id],portrait);
  // The four released strike routes are always required. New portraits are
  // exercised as soon as their real strike is registered; absence is not a pass.
  if(!catalog?.strike&&!requiredPortraits.includes(portrait)){
    await inspectRegistry();console.log('NOT REGISTERED for real strike proof',portrait);
    assert.deepEqual(errors,[]);await p.close();continue;
  }
  assert(catalog?.strike,'required real combat strike '+portrait);
  const tapFrozen=async(control)=>{
    assert(await control.isEnabled(),'real control available');
    await control.evaluate(el=>el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
    const rect=await control.boundingBox();assert(rect,'control geometry');
    assert(await control.evaluate((el,r)=>el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),rect),'real frozen control receives pointer');
    await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  };
  const reset=async(reduced=false,motionOff=false)=>{
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    await p.evaluate(([id,off])=>{localStorage.setItem('learning_rogue_frontier_battle_motion',off?'off':'on');window.reset(false,false,id);},[portrait,motionOff]);
    // The actual auto-combat interval is 850 ms. Freeze time before
    // confrontation to prevent slow CI from executing a hidden first turn
    // while the real pause button mounts. Both commands remain genuine taps.
    const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();
    // The battle has not started, so fast-forwarding to a comfortably future
    // clock value avoids a CPU-throttled protocol round trip overtaking it.
    await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+5000));
    await tapFrozen(confront);
    await until(()=>board.isVisible(),'actual battle mounted');
    await tapFrozen(p.getByRole('button',{name:'Pause',exact:true}));
    await until(()=>p.getByRole('button',{name:'Resume combat',exact:true}).isVisible(),'actual pause committed');
    assert.equal(await p.evaluate(()=>window.combatState().turn),1,'no unattended auto turn before fixture commands');
    await p.clock.resume();
    if(!reduced&&!motionOff)await until(()=>p.evaluate(({id,files,missing})=>files.every(([action,a])=>missing&&action==='strike'||window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4)),{id:portrait,files:Object.entries(catalog),missing}),'real production atlas native decode');
    await hero.waitFor();assert.equal(await board.getAttribute('data-motion-enabled'),String(!motionOff));
  };
  const strike=async(name,action,show,tag,full=false)=>{
    const control=p.getByRole('button',{name,exact:true});assert(await control.isEnabled());
    const foe=board.locator('button[data-foe][aria-pressed=true]').first();await foe.waitFor();
    const to=Number(await foe.getAttribute('data-tile')),from=Number(await board.locator('[data-hero]').getAttribute('data-tile'));
    const row=await p.evaluate(([a,b])=>window.direction(a,b),[from,to]);
    if(show&&catalog[action]?.directions&&!catalog[action].directions.includes(row))show=false;
    await control.scrollIntoViewIfNeeded();
    const rect=await control.boundingBox();
    const beforeFreeze=await p.evaluate(()=>window.combatState().turn);
    const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
    assert.equal(await p.evaluate(()=>window.combatState().turn),beforeFreeze,'paused combat cannot auto-advance while clock freezes');
    // Real pointer coordinates while the animation clock is frozen; never dispatch a model action.
    const hit=await control.evaluate((el,r)=>el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),rect);assert(hit,'real button receives pointer');
    await p.evaluate(()=>{window.expected=null;window.sounds=[];});
    await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
    await until(()=>p.evaluate(()=>Boolean(window.expected)),'actual combat input');
    const first=await p.evaluate(()=>window.proof());assert.equal(first.expected.action.type,'combat');
    const frames=new Set();let samples=0;
    const requiredFrames=show?1:0;
    if(show)await until(async()=>await hero.getAttribute('data-hero-action')===action,'real action '+action+' starts');
    for(const n of [0,...Array(14).fill(16)]){
      if(n){await p.clock.runFor(n);await delay(40);}
      if(show){
       if(await hero.getAttribute('data-hero-action')!==action)continue; // incoming hurt may supersede an outgoing pose
       const physicalRow=catalog[action].rows?.[row]??row;
       assert.equal(Number(await hero.getAttribute('data-hero-action-row')),physicalRow,'actual attack facing');
       const col=Number(await hero.getAttribute('data-hero-action-frame')),fresh=!frames.has(col);frames.add(col);samples++;
       const a=catalog[action];assert.equal(col,contactColumn(a,action),'fixed native contact pose');
       assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file,'production atlas href');
       const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,physicalRow*a.cell,a.cell,a.cell].join(' '));
       assert(Math.abs(Number(await crop.getAttribute('x'))+a.feet[physicalRow][col][0]*256-a.standingFeet[row][0]*256)<.001,'ground x');
       assert(Math.abs(Number(await crop.getAttribute('y'))+a.feet[physicalRow][col][1]*256-a.standingFeet[row][1]*256)<.001,'ground y');
       if(shots&&fresh&&(portrait==='m5'||frames.size===1||frames.size===requiredFrames))await p.screenshot({path:`${shots}/${portrait}-${tag}-${width}-frame${col}.png`});
      }else{
       const active=await hero.getAttribute('data-hero-action');
       if(tag==='reduced'||tag==='disabled')assert.equal(active,null);
       else assert.notEqual(active,action,'unavailable action never enters display');
       if(!n)assert.equal(active,null,'unavailable outgoing pose initially uses standing art');
       if(active){assert(catalog[active],'only other registered response is visible');assert.equal(await hero.locator('image').getAttribute('href'),'/'+catalog[active].file);}
       else assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/'+portrait+'.webp');
      }
      if(show&&samples>=4)break;
    }
    if(show){assert(samples>=2,'native pose observed at multiple combat times');assert.deepEqual([...frames],[contactColumn(catalog[action],action)],'native pose fixed throughout observed clip');}
    await p.clock.runFor(first.expected.duration+300);
    await until(()=>p.evaluate(()=>!window.proof().cueActive),'actual cue expires');
    const battleEnded=!JSON.parse(first.state).delve?.encounter;
    if(battleEnded){
      // A lethal hit preserves the battle only for its ending cue. The real
      // dungeon view then replaces the quarter-combat DOM, not its hero pose.
      assert(JSON.parse(first.state).delve,'fixture victory stays in the dungeon');
      await board.waitFor({state:'detached'});
      await p.getByRole('group',{name:'Movement controls',exact:true}).waitFor();
      await p.getByRole('button',{name:'Return to town',exact:true}).waitFor();
      assert.equal(await hero.count(),0,'ending battle hero removed from the exploration HUD');
      if(shots)await p.screenshot({path:`${shots}/${portrait}-${tag}-${width}-exploration-return.png`});
    }else{
      await until(async()=>await hero.count()===1&&await hero.getAttribute('data-hero-action')===null,'standing after nonlethal cue');
      assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/'+portrait+'.webp','standing atlas after surviving combat');
    }
    const final=await p.evaluate(()=>window.proof());
    assert.equal(final.state,first.state,'animation does not alter gameplay time/state');assert.equal(final.saved,first.saved,'animation does not alter saved state');
    assert.deepEqual(final.sounds,first.expected.sounds,'sound plan exactly once');
    await p.clock.resume();
    return {frames:[...frames],events:first.expected.events,sounds:final.sounds,state:first.state,saved:first.saved,battleEnded};
  };
  const m5Hurt=async()=>{
    const a=catalog.hurt;assert(a,'audited m5 hurt catalog');
    if(a.frames.length===1){assert.deepEqual(a.rows??[0,1,2,3],[0,1,2,3]);assert.deepEqual(a.directions??[0,1,2,3],[0,1,2,3]);}else{assert.deepEqual(a.rows,[3,0,1,2]);assert.deepEqual(a.directions,[0,1,2]);}
    for(const direction of [0,1,2,3]){
      await p.evaluate(d=>{localStorage.setItem('learning_rogue_frontier_battle_motion','on');window.reset(true,false,'m5',d<2?'quarter-combat-fixture':'quarter-hurt-fixture-'+d+'-1');},direction);
      const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();
      const tactical=p.locator('[data-quarter-combat="tactical"]');await tactical.waitFor();
      await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),a),'hurt atlas decoded');
      const control=p.getByRole('button',{name:'Strike',exact:true}),guard=p.getByRole('button',{name:'Guard and counter',exact:true});
      const path=await p.evaluate(d=>window.findHurtRoute(d),direction);assert(path,'legal route for hurt facing '+direction);
      for(const act of path){const step=act.type==='tactical-step'?tactical.locator('button[data-step][data-tile="'+act.cell+'"]'):guard;
        await step.tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'real route turn finished');}
      const prepared=await p.evaluate(d=>window.prepareHurt(d),direction);assert(prepared,'legal deterministic nonlethal hit direction '+direction);
      assert.equal(await p.evaluate(({from,to})=>window.direction(to.cell,from.cell),prepared.hit),direction);
      await control.scrollIntoViewIfNeeded();const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
      await p.evaluate(()=>{window.expected=null;window.sounds=[];});await tapFrozen(control);
      await until(()=>p.evaluate(()=>Boolean(window.expected)),'real strike');
      const first=await p.evaluate(()=>window.proof());assert(first.expected.events.some(e=>e.outcome==='hit'&&e.hp<0&&e.to.side==='hero'&&e.from.side==='foe'));
      const after=JSON.parse(first.state);assert(after.hp>0&&after.delve.encounter);assert.equal(first.saved,first.state);
      const frames=new Set(),accepted=!a.directions||a.directions.includes(direction);let standingObserved=false,samples=0;
      for(let n=0;n<=first.expected.duration+32;n+=16){
        if(n){await p.clock.runFor(16);await delay(35);}
        const active=await hero.getAttribute('data-hero-action');
        if(!accepted){assert.notEqual(active,'hurt','NW incompatible art must stay hidden');if(!active){assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/m5.webp');if(await hero.getAttribute('viewBox')==='256 256 256 256'){if(!standingObserved&&shots)await p.screenshot({path:shots+'/m5-hurt-NW-held-cue-'+width+'.png'});standingObserved=true;}}continue;}
        if(active!=='hurt')continue;
        const physical=Number(await hero.getAttribute('data-hero-action-row')),col=Number(await hero.getAttribute('data-hero-action-frame'));
        assert.equal(physical,a.rows?.[direction]??direction);assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file);
        const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,physical*a.cell,a.cell,a.cell].join(' '));
        assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[physical][col][0]-a.standingFeet[direction][0])*256)<.001);
        assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[physical][col][1]-a.standingFeet[direction][1])*256)<.001);
        if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/m5-hurt-direction'+direction+'-frame'+col+'-'+width+'.png'});
        frames.add(col);samples++;if(samples>=4)break;
      }
      if(accepted){assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,'hurt')],'fixed hurt contact pose');}else assert(standingObserved&&frames.size===0,'NW fallback actually displayed');
      await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'hurt cue expires');
      const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
      assert.equal(await hero.getAttribute('data-hero-action'),null,'standing return');assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/m5.webp');
      await p.evaluate(()=>window.restore());assert.equal((await p.evaluate(()=>window.proof())).state,first.state,'exact reload after hurt');
      if(!accepted&&shots)await p.screenshot({path:shots+'/m5-hurt-NW-standing-'+width+'.png'});
      await p.clock.resume();console.log('PASS real m5 nonlethal hurt facing',direction,'row',a.rows?.[direction]??direction,accepted?[...frames]:'standing fallback','state/save/SFX',prepared.seed,'route steps',path.length);
    }
  };
  const m5Down=async()=>{
    const a=catalog.down;assert(a,'audited m5 down catalog');
    if(a.frames.length===1){assert.deepEqual(a.rows??[0,1,2,3],[0,1,2,3]);assert.deepEqual(a.directions??[0,1,2,3],[0,1,2,3]);}else{assert.deepEqual(a.rows,[3,0,1,2]);assert.deepEqual(a.directions,[0,1,3]);}
    for(const direction of [0,1,2,3]){
      await p.evaluate(d=>{localStorage.setItem('learning_rogue_frontier_battle_motion','on');window.reset(true,false,'m5',d<2?'quarter-combat-fixture':'quarter-hurt-fixture-'+d+'-1');},direction);
      const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();
      const tactical=p.locator('[data-quarter-combat="tactical"]');await tactical.waitFor();
      await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),a),'down atlas decoded');
      const control=p.getByRole('button',{name:'Strike',exact:true}),guard=p.getByRole('button',{name:'Guard and counter',exact:true});
      const path=await p.evaluate(d=>window.findHurtRoute(d),direction);assert(path,'legal route for down facing '+direction);
      for(const act of path){const step=act.type==='tactical-step'?tactical.locator('button[data-step][data-tile="'+act.cell+'"]'):guard;
        await step.tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'real route turn finished');}
      const prepared=await p.evaluate(d=>window.prepareDown(d),direction);assert(prepared,'natural lethal hit direction '+direction);
      assert.equal(await p.evaluate(({from,to})=>window.direction(to.cell,from.cell),prepared.hit),direction);
      await control.scrollIntoViewIfNeeded();const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
      await p.evaluate(()=>{window.expected=null;window.sounds=[];});await tapFrozen(control);
      await until(()=>p.evaluate(()=>Boolean(window.expected)),'real strike with one HP');
      const first=await p.evaluate(()=>window.proof()),after=JSON.parse(first.state);assert(first.expected.events.some(e=>e.outcome==='hit'&&e.hp===-1&&e.to.side==='hero'&&e.from.side==='foe'));
      assert.equal(after.defeats,prepared.defeats+1);assert.equal(after.hp,prepared.hp);assert.equal(after.delve,null);assert.equal(after.fallenAt,null);assert.equal(first.saved,first.state,'rescue already persisted');
      const frames=new Set(),accepted=!a.directions||a.directions.includes(direction);let standingObserved=false,samples=0;
      for(let n=0;n<first.expected.duration;n+=16){
        if(n){await p.clock.runFor(16);await delay(35);}
        if(await hero.count()!==1)continue;
        const active=await hero.getAttribute('data-hero-action');
        if(!accepted){assert.notEqual(active,'down','SW incompatible art must stay hidden');if(!active&&await hero.getAttribute('viewBox')==='0 256 256 256'){assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/m5.webp');if(!standingObserved&&shots)await p.screenshot({path:shots+'/m5-down-SW-held-cue-'+width+'.png'});standingObserved=true;}continue;}
        if(active!=='down')continue;
        const physical=Number(await hero.getAttribute('data-hero-action-row')),col=Number(await hero.getAttribute('data-hero-action-frame'));
        assert.equal(physical,a.rows?.[direction]??direction);assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file);
        const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,physical*a.cell,a.cell,a.cell].join(' '));
        assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[physical][col][0]-a.standingFeet[direction][0])*256)<.001);
        assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[physical][col][1]-a.standingFeet[direction][1])*256)<.001);
        if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/m5-down-direction'+direction+'-frame'+col+'-'+width+'.png'});
        frames.add(col);samples++;if(samples>=4)break;
      }
      if(accepted){assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,'down')],'fixed prone contact pose');}else assert(standingObserved&&frames.size===0,'SW fallback actually displayed');
      await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'down cue expires');
      await tactical.waitFor({state:'detached'});await p.locator('[data-city-field]').waitFor();assert.equal(await hero.count(),0,'actual town scene replaces the defeated dungeon');
      if(shots)await p.screenshot({path:shots+'/m5-down-direction'+direction+'-town-rescue-'+width+'.png'});
      const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
      await p.evaluate(()=>window.restore());await p.locator('[data-city-field]').waitFor();assert.equal((await p.evaluate(()=>window.proof())).state,first.state,'exact reload of rescue');
      await p.clock.resume();console.log('PASS real m5 lethal down facing',direction,'row',a.rows?.[direction]??direction,accepted?[...frames]:'standing fallback','rescue/state/save/SFX',prepared.seed,'route steps',path.length);
    }
  };
  const m6Actions=async()=>{
    assert.deepEqual(catalog.strike.rows??[0,1,2,3],catalog.strike.frames.length===1?[0,1,2,3]:[1,0,2,3]);assert.deepEqual(catalog.strike.directions??[0,1,2,3],[0,1,2,3]);
    assert.deepEqual(catalog.cast.rows??[0,1,2,3],[0,1,2,3]);assert.deepEqual(catalog.cast.directions??[0,1,2,3],[0,1,2,3]);assert.equal(catalog.cast.frames.length,1);
    for(const kind of ['strike','cast'])for(const direction of [0,1,2,3]){
      const fixture=kind==='strike'?(direction===2?'quarter-hurt-fixture-2-1':'quarter-cast-fixture-1'):(direction<2?'quarter-combat-fixture':'quarter-hurt-fixture-'+direction+'-1');
      await p.evaluate(f=>{localStorage.setItem('learning_rogue_frontier_battle_motion','on');window.reset(true,false,'m6',f);},fixture);
      const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();
      const tactical=p.locator('[data-quarter-combat="tactical"]');await tactical.waitFor();
      const a=catalog[kind];await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),a),'m6 atlas decoded');
      const control=p.getByRole('button',{name:kind==='strike'?'Strike':'Starlight',exact:true}),guard=p.getByRole('button',{name:'Guard and counter',exact:true});
      const route=await p.evaluate(([d,k])=>window.findM6Route(d,k),[direction,kind]);assert(route,'legal m6 route '+kind+'/'+direction);
      for(const act of route.path){const step=act.type==='tactical-step'?tactical.locator('button[data-step][data-tile="'+act.cell+'"]'):guard;
        await step.tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'m6 route turn finished');}
      const prepared=await p.evaluate(([d,k])=>window.prepareM6(d,k),[direction,kind]);assert(prepared,'deterministic actual m6 action proof');
      const foe=tactical.locator('button[data-foe][data-battle-foe="'+prepared.target+'"]');if(await foe.getAttribute('aria-pressed')!=='true')await foe.tap();
      await control.scrollIntoViewIfNeeded();const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
      await p.evaluate(()=>{window.expected=null;window.sounds=[];});await tapFrozen(control);
      await until(()=>p.evaluate(()=>Boolean(window.expected)),'actual m6 combat action');
      const first=await p.evaluate(()=>window.proof()),event=first.expected.events.find(e=>e.from.side==='hero'&&e.to.side==='foe'&&(kind==='cast'?e.art==='arcane':e.art==='slash'));assert(event,'actual outgoing event');
      assert.equal(await p.evaluate(e=>window.direction(e.from.cell,e.to.cell),event),direction);
      const frames=new Set(),accepted=!a.directions||a.directions.includes(direction);let standingObserved=false,samples=0;
      for(let n=0;n<first.expected.duration;n+=16){
        if(n){await p.clock.runFor(16);await delay(35);}
        if(await hero.count()!==1)continue;
        const active=await hero.getAttribute('data-hero-action');
        if(!accepted){assert.notEqual(active,kind,'NE incompatible cast must stay hidden');if(!active&&await hero.getAttribute('viewBox')==='0 0 256 256'){assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/m6.webp');if(!standingObserved&&shots)await p.screenshot({path:shots+'/m6-cast-NE-held-'+width+'.png'});standingObserved=true;}continue;}
        if(active!==kind)continue;
        const physical=Number(await hero.getAttribute('data-hero-action-row')),col=Number(await hero.getAttribute('data-hero-action-frame'));
        assert.equal(physical,a.rows?.[direction]??direction);assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file);
        const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,physical*a.cell,a.cell,a.cell].join(' '));
        assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[physical][col][0]-a.standingFeet[direction][0])*256)<.001);
        assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[physical][col][1]-a.standingFeet[direction][1])*256)<.001);
        if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/m6-'+kind+'-direction'+direction+'-frame'+col+'-'+width+'.png'});
        frames.add(col);samples++;if(samples>=4)break;
      }
      if(accepted){assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,kind)],'fixed m6 contact pose');}else assert(standingObserved&&frames.size===0,'NE actual standing fallback');
      await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'m6 cue expires');
      const after=JSON.parse(first.state);if(after.delve?.encounter){assert.equal(await hero.getAttribute('data-hero-action'),null);assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/m6.webp');}
      else{await tactical.waitFor({state:'detached'});assert.equal(await hero.count(),0,'ended battle restores exploration');}
      const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
      await p.evaluate(()=>window.restore());assert.equal((await p.evaluate(()=>window.proof())).state,first.state,'exact m6 save reload');await p.clock.resume();
      console.log('PASS m6 actual',kind,'facing',direction,'row',a.rows?.[direction]??direction,accepted?[...frames]:'standing fallback','state/save/SFX',prepared.seed,'route steps',route.path.length);
    }
  };
  if(process.env.M6_ONLY){assert.equal(portrait,'m6');await inspectRegistry();await m6Actions();assert.deepEqual(errors,[]);await p.close();continue;}
  if(process.env.DOWN_ONLY){assert.equal(portrait,'m5');await inspectRegistry();await m5Down();assert.deepEqual(errors,[]);await p.close();continue;}
  if(process.env.HURT_ONLY){assert.equal(portrait,'m5');await inspectRegistry();await m5Hurt();assert.deepEqual(errors,[]);await p.close();continue;}
  // Each portrait starts in a fresh browser context. No global registry
  // audit (which deliberately downloads every file) can warm this proof.
  const assertColdQuiet=async(label)=>{
    await delay(100);assert.equal(heroRequests.length,0,label);
    assert.equal(await p.evaluate(()=>window.decodes.length),0,label+' native decode');
  };
  await reset(false,true);await assertColdQuiet('cold game motion OFF');
  const off=await strike('Strike','strike',false,'disabled');await assertColdQuiet('motion OFF through a real attack');
  await reset(true);await assertColdQuiet('cold OS reduced');
  const silentMotion=await strike('Strike','strike',false,'reduced');await assertColdQuiet('OS reduced through a real attack');
  await reset();
  const a=await strike('Strike','strike',true,'strike');
  assert(heroRequests.length>=Object.keys(catalog).length,'enabled battle requests selected real action atlases');
  const selectedRequests=heroRequests.length;
  for(const quiet of [off,silentMotion]){
    assert.equal(quiet.state,a.state,'disabled/reduced motion does not change combat state');
    assert.equal(quiet.saved,a.saved,'disabled/reduced motion does not alter saved state');
    assert.deepEqual(quiet.sounds,a.sounds,'disabled/reduced motion retains combat sound');
  }
  console.log('Actual battle atlas HTTP',portrait,width,height,'motion OFF=0, OS reduced=0, enabled='+selectedRequests);
  await inspectRegistry();
  await reset();
  const cast=await strike('Starlight','cast',!!catalog.cast,'cast');
  if((portrait==='f4'||portrait==='m4')&&catalog.special){
    await reset();await p.evaluate(()=>window.prepareSpecial());
    await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();
    const special=await strike('Use · Falling dusk star','special',true,'special');
    assert(special.events.some(e=>e.art==='cometfall'&&e.from.side==='hero'),'actual unlocked special event');
    assert.deepEqual(special.frames,[contactColumn(catalog.special,'special')],'fixed special contact pose');
    console.log('PASS real unlocked special, fixed contact pose',portrait,width,height,special.frames);
  }
  if(portrait==='f1'){
    // Reproduce the actual ending path in a deterministic prepared battle:
    // two normal player commands on one natural encounter, not injected HP/cues.
    await reset();const weaken=await strike('Strike','strike',true,'victory-setup');
    assert(!weaken.battleEnded,'fixture opening strike leaves an enemy for the spell');
    const victory=await strike('Starlight','cast',true,'victory');
    assert(victory.battleEnded,'second real player command defeats the remaining enemy');
    console.log('PASS two-command real battle victory and exploration restoration',portrait,width,height);
  }
  if(portrait==='m5'){
    // A surviving enemy's genuine response can interrupt the outgoing clip.
    // Two ordinary real strikes finish this natural encounter, allowing the
    // second strike's full wind-up, impact and follow-through to be visible.
    await reset();const weaken=await strike('Strike','strike',true,'strike-setup');
    assert(!weaken.battleEnded,'first real m5 hit leaves a surviving enemy');
    const victory=await strike('Strike','strike',true,'strike-complete',true);
    assert(victory.battleEnded,'second real m5 hit wins the encounter');
    assert.deepEqual(victory.frames,[contactColumn(catalog.strike,'strike')],'m5 strike displays fixed contact pose');
    console.log('PASS real m5 two-strike victory, complete strike frames and return to exploration',portrait,width,height,victory.frames);
  }
  if(portrait==='m5'&&catalog.cast){
    for(const direction of [0,1,2,3]){
      const tactical=p.locator('[data-quarter-combat="tactical"]');let route=null;
      for(let attempt=0;attempt<12&&!route;attempt++){
        await p.evaluate(([id,attempt])=>window.reset(true,false,id,attempt?'quarter-cast-fixture-'+attempt:undefined),[portrait,attempt]);
        const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();await tactical.waitFor();
        await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),catalog.cast),'cast atlas decode');
        route=await p.evaluate(d=>window.findCastRoute(d),direction);
      }
      assert(route,'actual legal cast route '+direction);
      const guard=p.getByRole('button',{name:'Guard and counter',exact:true});
      for(const act of route.path){const step=act.type==='tactical-step'?tactical.locator('button[data-step][data-tile="'+act.cell+'"]'):guard;await step.tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'real cast route turn completed');}
      const foe=tactical.locator('button[data-foe][data-battle-foe="'+route.target+'"]');if(await foe.getAttribute('aria-pressed')!=='true')await foe.tap();
      const a=catalog.cast,row=a.rows?.[direction]??direction,accepted=a.directions===undefined||a.directions.includes(direction);
      const control=p.getByRole('button',{name:'Starlight',exact:true});await control.scrollIntoViewIfNeeded();assert(await control.isEnabled());
      await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+5000));await p.evaluate(()=>{window.expected=null;window.sounds=[];});
      await tapFrozen(control);await until(()=>p.evaluate(()=>Boolean(window.expected)),'real cast input');
      const first=await p.evaluate(()=>window.proof()),castEvent=first.expected.events.find(e=>e.art==='arcane'&&e.from.side==='hero'&&e.to.side==='foe');assert(castEvent,'real cast event');assert.equal(await p.evaluate(e=>window.direction(e.from.cell,e.to.cell),castEvent),direction);
      const frames=new Set();let samples=0;
      for(let ms=0;ms<170;ms+=16){
        if(ms){await p.clock.runFor(16);await delay(35);}
        const art=await hero.getAttribute('data-hero-action');
        if(!accepted){assert.notEqual(art,'cast','held NW never renders wrong row');if(ms===48){assert.equal(await hero.getAttribute('viewBox'),'256 256 256 256');assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/m5.webp');if(shots)await p.screenshot({path:shots+'/m5-cast-nw-fallback-'+width+'.png'});}continue;}
        if(art!=='cast')continue;
        const col=Number(await hero.getAttribute('data-hero-action-frame'));assert.equal(Number(await hero.getAttribute('data-hero-action-row')),row);
        const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,row*a.cell,a.cell,a.cell].join(' '));
        assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[row][col][0]-a.standingFeet[direction][0])*256)<.001);assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[row][col][1]-a.standingFeet[direction][1])*256)<.001);
        if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/m5-cast-direction'+direction+'-frame'+col+'-'+width+'.png'});frames.add(col);samples++;
      }
      if(accepted){assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,'cast')],'real cast fixed contact pose');}else assert.equal(frames.size,0,'held cast stays hidden');
      await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'real cast cue expires');const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
      await p.clock.resume();console.log('PASS m5 real tactical cast',direction,'physical row',row,accepted?'native':'held fallback',[...frames],'state/save/SFX');
    }
  }
  if((portrait==='m4'||portrait==='m5'||portrait==='f4')&&catalog.evade){
    for(const wanted of portrait==='m5'?[[0],[1,2,3]]:[undefined]){
    await p.evaluate(id=>window.reset(true,false,id),portrait);
    const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();
    const tactical=p.locator('[data-quarter-combat="tactical"]');await tactical.waitFor();
    await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),catalog.evade),'evade atlas native');
    const guard=p.getByRole('button',{name:'Guard and counter',exact:true});
    // Enemies may need to approach first. Each setup turn is a real UI input.
    if(wanted&&wanted[0]!==0){
      const path=await p.evaluate(rows=>window.findEvadeRoute(rows),wanted);assert(path,'actual legal route to supported evade direction');
      for(const act of path){const step=act.type==='tactical-step'?tactical.locator('button[data-step][data-tile=\"'+act.cell+'\"]'):guard;await step.tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'real route turn completed');}
    }
    let prepared=null;
    for(let turn=0;turn<7&&!prepared;turn++){
      prepared=await p.evaluate(rows=>window.prepareEvade(rows),wanted);
      if(!prepared){await guard.tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'setup turn completed');}
    }
    assert(prepared,'deterministic natural tactical miss seed');
    const expectedRow=await p.evaluate(({from,to})=>window.direction(to.cell,from.cell),prepared.miss);
    await guard.scrollIntoViewIfNeeded();const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
    await p.evaluate(()=>{window.expected=null;window.sounds=[];});await tapFrozen(guard);
    await until(()=>p.evaluate(()=>Boolean(window.expected)),'real guard input');
    const first=await p.evaluate(()=>window.proof());assert(first.expected.events.some(e=>e.outcome==='miss'&&e.to.side==='hero'&&e.from.side==='foe'),'real engine miss');
    const frames=new Set();let samples=0;const a=catalog.evade;const accepted=a.directions===undefined||a.directions.includes(expectedRow);
    if(wanted)assert(wanted.includes(expectedRow),'actual miss direction selected');
    for(let n=0;n<=first.expected.duration+32;n+=16){
      if(n){await p.clock.runFor(16);await delay(35);}
      if(!accepted){assert.equal(await hero.getAttribute('data-hero-action'),null,'held direction always standing');assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/'+portrait+'.webp');if(n===208){assert.equal(await hero.getAttribute('viewBox'),'0 0 256 256','held NE clip uses correct directional standing crop');if(shots)await p.screenshot({path:shots+'/'+portrait+'-evade-ne-fallback-'+width+'.png'});}continue;}
      if(await hero.getAttribute('data-hero-action')!=='evade')continue;
      const row=Number(await hero.getAttribute('data-hero-action-row')),col=Number(await hero.getAttribute('data-hero-action-frame'));
      assert.equal(row,expectedRow);assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file);
      const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,row*a.cell,a.cell,a.cell].join(' '));
      assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[row][col][0]-a.standingFeet[row][0])*256)<.001);
      assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[row][col][1]-a.standingFeet[row][1])*256)<.001);
      if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/'+portrait+'-evade-direction'+expectedRow+'-'+width+'-frame'+col+'.png'});
      frames.add(col);samples++;if(samples>=4)break;
    }
    if(accepted){assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,'evade')],'real miss retains native evade contact pose');}else assert.equal(frames.size,0,'held direction never draws the atlas');
    await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'miss cue expires');
    const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
    assert.equal(await hero.getAttribute('data-hero-action'),null,'return to standing');
    await p.clock.resume();console.log('PASS real tactical miss evade '+(accepted?'frames':'held standing fallback')+', state/save/SFX',portrait,width,height,[...frames],prepared.seed,'row',expectedRow);
    }
  }
  if(portrait==='m5'&&catalog.hurt)await m5Hurt();
  if(portrait==='m5'&&catalog.down)await m5Down();
  if(portrait==='m6')await m6Actions();
  if((portrait==='m4'||portrait==='f4')&&catalog.hurt){
    await p.evaluate(id=>window.reset(true,false,id),portrait);
    const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();
    const tactical=p.locator('[data-quarter-combat="tactical"]');await tactical.waitFor();
    await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),catalog.hurt),'hurt atlas native');
    const guard=p.getByRole('button',{name:'Strike',exact:true});
    // Enemies may need to approach first. Each setup turn is a real UI input.
    let prepared=null;
    for(let turn=0;turn<7&&!prepared;turn++){
      prepared=await p.evaluate(()=>window.prepareHurt());
      if(!prepared){await p.getByRole('button',{name:'Guard and counter',exact:true}).tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'setup turn completed');}
    }
    assert(prepared,'deterministic natural tactical hit seed');
    const expectedRow=await p.evaluate(({from,to})=>window.direction(to.cell,from.cell),prepared.hit);
    await guard.scrollIntoViewIfNeeded();const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
    await p.evaluate(()=>{window.expected=null;window.sounds=[];});await tapFrozen(guard);
    await until(()=>p.evaluate(()=>Boolean(window.expected)),'real strike input');
    const first=await p.evaluate(()=>window.proof());assert(first.expected.events.some(e=>e.outcome==='hit'&&e.hp<0&&e.to.side==='hero'&&e.from.side==='foe'),'real engine nonlethal hit');
    const frames=new Set();let samples=0;const a=catalog.hurt;
    for(let n=0;n<=first.expected.duration+32;n+=16){
      if(n){await p.clock.runFor(16);await delay(35);}
      if(await hero.getAttribute('data-hero-action')!=='hurt')continue;
      const row=Number(await hero.getAttribute('data-hero-action-row')),col=Number(await hero.getAttribute('data-hero-action-frame'));
      assert.equal(row,expectedRow);assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file);
      const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,row*a.cell,a.cell,a.cell].join(' '));
      assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[row][col][0]-a.standingFeet[row][0])*256)<.001);
      assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[row][col][1]-a.standingFeet[row][1])*256)<.001);
      if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/'+portrait+'-hurt-'+width+'-frame'+col+'.png'});
      frames.add(col);samples++;if(samples>=4)break;
    }
    assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,'hurt')],'real hit retains native hurt contact pose');
    await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'hurt cue expires');
    const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
    assert.equal(await hero.getAttribute('data-hero-action'),null,'return to standing');
    await p.clock.resume();console.log('PASS real tactical hit hurt frames, state/save/SFX',portrait,width,height,[...frames],prepared.seed);
  }
  if((portrait==='m4'||portrait==='f4')&&catalog.down){
    await p.evaluate(id=>window.reset(true,false,id),portrait);
    const confront=p.getByRole('button',{name:'Confront',exact:true});await confront.waitFor();await confront.tap();
    const tactical=p.locator('[data-quarter-combat="tactical"]');await tactical.waitFor();
    await until(()=>p.evaluate(a=>window.decodes.some(([path,w,h])=>path==='/'+a.file&&w===a.cell*a.frames.length&&h===a.cell*4),catalog.down),'down atlas native');
    const control=p.getByRole('button',{name:'Strike',exact:true});
    let prepared=null;
    for(let turn=0;turn<7&&!prepared;turn++){
      prepared=await p.evaluate(()=>window.prepareDown());
      if(!prepared){await p.getByRole('button',{name:'Guard and counter',exact:true}).tap();await until(()=>p.evaluate(()=>!window.proof().cueActive),'setup turn completed');}
    }
    assert(prepared,'deterministic real tactical lethal-hit seed');
    const expectedRow=await p.evaluate(({from,to})=>window.direction(to.cell,from.cell),prepared.hit);
    await control.scrollIntoViewIfNeeded();const now=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(now+5000));
    await p.evaluate(()=>{window.expected=null;window.sounds=[];});await tapFrozen(control);
    await until(()=>p.evaluate(()=>Boolean(window.expected)),'real strike input with one HP');
    const first=await p.evaluate(()=>window.proof()),after=JSON.parse(first.state);
    assert(first.expected.events.some(e=>e.outcome==='hit'&&e.hp===-1&&e.to.side==='hero'&&e.from.side==='foe'),'real engine lethal hit');
    assert.equal(after.defeats,prepared.defeats+1);assert.equal(after.hp,prepared.hp);assert.equal(after.delve,null);assert.equal(after.fallenAt,null);assert.equal(first.saved,first.state,'rescue already persisted');
    const frames=new Set();let samples=0;const a=catalog.down;
    for(let n=0;n<first.expected.duration;n+=16){
      if(n){await p.clock.runFor(16);await delay(35);}
      if(await hero.count()!==1||await hero.getAttribute('data-hero-action')!=='down')continue;
      const row=Number(await hero.getAttribute('data-hero-action-row')),col=Number(await hero.getAttribute('data-hero-action-frame'));
      assert.equal(row,expectedRow);assert.equal(await hero.locator('image').getAttribute('href'),'/'+a.file);
      const crop=hero.locator('svg');assert.equal(await crop.getAttribute('viewBox'),[col*a.cell,row*a.cell,a.cell,a.cell].join(' '));
      assert(Math.abs(Number(await crop.getAttribute('x'))+(a.feet[row][col][0]-a.standingFeet[row][0])*256)<.001);
      assert(Math.abs(Number(await crop.getAttribute('y'))+(a.feet[row][col][1]-a.standingFeet[row][1])*256)<.001);
      if(!frames.has(col)&&shots)await p.screenshot({path:shots+'/'+portrait+'-down-'+width+'-frame'+col+'.png'});
      frames.add(col);samples++;if(samples>=4)break;
    }
    assert(samples>=2);assert.deepEqual([...frames],[contactColumn(a,'down')],'real lethal hit retains prone contact pose');
    await p.clock.runFor(first.expected.duration+300);await until(()=>p.evaluate(()=>!window.proof().cueActive),'down cue expires');
    await tactical.waitFor({state:'detached'});await p.locator('[data-city-field]').waitFor();assert.equal(await hero.count(),0,'actual town scene replaces the defeated dungeon');
    if(shots)await p.screenshot({path:shots+'/'+portrait+'-down-'+width+'-town-rescue.png'});
    const final=await p.evaluate(()=>window.proof());assert.equal(final.state,first.state);assert.equal(final.saved,first.saved);assert.deepEqual(final.sounds,first.expected.sounds);
    await p.evaluate(()=>window.restore());await p.locator('[data-city-field]').waitFor();assert.equal((await p.evaluate(()=>window.proof())).state,first.state,'restoring rescue save preserves actual state');
    await p.clock.resume();console.log('PASS real tactical lethal hit down frames and town rescue, state/save/SFX',portrait,width,height,[...frames],prepared.seed);
  }
  missing=true;await reset();const failedArt=await strike('Strike','strike',false,'missing');assert.equal(failedArt.state,a.state,'missing image does not change combat state');assert.deepEqual(failedArt.sounds,a.sounds,'missing art retains combat sound');assert(missingRequests>0,'registered strike was actually unavailable');
  console.log('PASS native production atlas',portrait,width,height,'strike frames',a.frames,'cast frames',cast.frames,'cast ended battle',cast.battleEnded,'decoded',Object.keys(catalog).length,'real combat state/save/sounds unchanged; OS reduced motion');
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await browser.close();}
