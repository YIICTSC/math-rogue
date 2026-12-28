import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync,mkdirSync } from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import DelveView from './Delve.tsx';
import {audioService} from '../../../services/audioService';
import {useBattleSound,battleSoundPlan} from './BattleEffects';
import {battleTiming,finalBattleFrame} from './battleFeedback';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {FOES,creatureArt} from './content';
import {recordFor,canCombatMove} from './delve';
import {fieldFloor,pathTo,pathsFrom,glancingSight} from './frontierWorld';
import {residentsAt,floorKey,neighbor} from './world';
import {tacticalSight,tacticalTarget,coverAt,coverBonus,approachParty,canTacticalStep,enemyTerrainEffect} from './fieldTactics';
import {visibleFoeForecast,tacticalCellForecast,tacticalTargetForecast} from './combatForecast';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);
audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
function App(){useBattleSound(cue);return <DelveView state={cue?.ending??state} cue={cue} send={send}
  t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>root.render(<App/>);
function send(action){
 const prior=state,events=[];
 const next=play(state,action,events);
 if(next===state)return false;
 state=next;
 const timing=battleTiming(events);
 cue=events.length?{revision:next.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 if(cue)window.actions.push({revision:cue.revision,events,plan:battleSoundPlan(cue).sort((a,b)=>a.delay-b.delay||a.index-b.index),duration:cue.duration});
 if(saveAdventure(next,prior.revision)!=='saved')throw Error('group combat save');
 render();
 if(cue){const rev=cue.revision;setTimeout(()=>{if(cue?.revision===rev){cue=null;render();}},timing.duration);}
 return true;
}
function setup(manual,seed){
 let s=play(startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1'},'quarter-group-'+seed),{type:'enter'});
 s.frontier.rules.tactical=manual;s.frontier.rules.weather=false;
 const locals=residentsAt(s.location).slice(0,3);
 for(const resident of locals)s.friends[resident.id]={resident,trust:5,offeredDay:0,visitedDay:0};
 s.followers=locals.map(r=>r.id);
 const floor=fieldFloor(s),record=recordFor(s,1);
 const target=Number(Object.keys(floor.features).find(i=>floor.features[i]==='pack'));
 record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==target);s.delve.light=14;
 const route=pathTo(pathsFrom(s.delve.cell,i=>floor.open.has(i)),s.delve.cell,target);
 for(const step of route)s=play(s,{type:'move',direction:'forward',target:step});
 if(s.delve.cell!==target)return null;
 // Probe the same real engine turn without committing it, to select a
 // deterministic encounter with at least two independently aimable foes.
 const preview=play(s,{type:'feature',verb:'confront'}),battle=preview.delve?.encounter;
 if(!battle||battle.enemies.length<2)return null;
 if(manual&&battle.enemies.filter((e,i)=>canCombatMove(preview,'spark',i)&&glancingSight(fieldFloor(preview),preview.delve.cell,battle.tactics.cells[i],6)).length<2)return null;
 if(manual){
   const step=[0,1,2,3].map(dir=>neighbor(preview.delve.cell,dir)).find(i=>canTacticalStep(preview,i)&&!Object.values(battle.tactics.party??{}).includes(i));
   if(step===undefined)return null;
   s.frontier.alterations[floorKey(s.location,s.delve.floor)]={dug:[],patches:{[step]:{terrain:'fire',until:null}}};
 }
 return s;
}
window.resetGroup=manual=>{
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 for(let seed=0;seed<128;seed++){state=setup(manual,seed);if(state)break;}
 if(!state)throw Error('could not find real multi-foe encounter');
 cue=null;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('setup save');
 render();
};
window.state=()=>({hero:state.delve.cell,enemies:state.delve.encounter?.enemies.map((e,i)=>({
 index:i,template:e.template,art:creatureArt(FOES[e.template]),hp:e.hp,cell:state.delve.encounter.tactics?.cells[i],spark:canCombatMove(state,'spark',i)
 })),turn:state.delve.encounter?.turn});
window.reopen=()=>{state=loadAdventures()[0];cue=null;render();};
window.plan=()=>{const floor=fieldFloor(state),f=visibleFoeForecast(state,floor);
 const near=[0,1,2,3].map(dir=>neighbor(state.delve.cell,dir)).filter(i=>canTacticalStep(state,i,floor));
 return {cover:coverBonus(state,floor),foes:f,steps:near.map(cell=>tacticalCellForecast(state,floor,cell,f)),
 target:state.delve.encounter.enemies.map((_,i)=>({spark:tacticalTargetForecast(state,floor,'spark',i),strike:tacticalTargetForecast(state,floor,'strike',i)}))};
};
window.modelProof=()=>{
 const s=structuredClone(state),b=s.delve.encounter;
 b.tactics={cells:[40],party:{},aim:null};
 b.allies=[];s.followers=[];b.enemies=b.enemies.slice(0,1);b.enemies[0].pinnedUntil=0;
 s.delve.cell=20;s.frontier.rules.weather=false;
 const key=floorKey(s.location,s.delve.floor);
 s.frontier.alterations[key]={dug:[],patches:{31:{terrain:'fire',until:null}}};
 const floor={...fieldFloor(s),open:new Set([40,31,22,21,20,39,38,29]),features:{}};
 approachParty(s,b,0,floor);const safe=b.tactics.cells[0];
 b.tactics.cells[0]=40;const direct={...floor,open:new Set([40,31,22,21,20])};
 approachParty(s,b,0,direct);const forced=b.tactics.cells[0];
 b.tactics.cells[0]=42;s.delve.cell=40;
 const ray={...floor,open:new Set([40,41,42])};
 const wall={...ray,open:new Set([40,42])};
 const range=tacticalSight(s,'strike',40,42,ray);
 const line=tacticalSight(s,'spark',40,42,ray),blocked=tacticalSight(s,'spark',40,42,wall);
 const clearTarget=tacticalTarget(s,'spark',0,ray),blockedTarget=tacticalTarget(s,'spark',0,wall);
 const c=coverAt(s,ray,40),same=coverBonus(s,ray);
 s.frontier.alterations[key].patches[40]={terrain:'steam',until:null};
 const steam=coverAt(s,ray,40);
 const hidden=visibleFoeForecast(s,wall).length;
 const visible=visibleFoeForecast(s,ray).length;
 return {safe,forced,range,line,blocked,clearTarget,blockedTarget,c,same,steam,hidden,visible,fire:enemyTerrainEffect('fire',1),wire:enemyTerrainEffect('wire',1)};
};
window.resetGroup(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.COMBAT_VIEWPORT||w===Number(process.env.COMBAT_VIEWPORT))){
  for(const manual of [false,true]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   p.setDefaultTimeout(7500);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
     const path='public'+new URL(r.request().url()).pathname;
     if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});
     return existsSync(path)?r.fulfill({path}):r.abort();
   });
   await p.goto('http://localhost/');
   for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
   await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));
   await p.addScriptTag({content:outputFiles[0].text});
   await p.evaluate(manual=>window.resetGroup(manual),manual);
   await p.getByRole('button',{name:'Confront',exact:true}).tap();
   const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');
   await board.waitFor();
   if(!manual&&await p.evaluate(()=>Boolean(window.state().enemies)))await p.getByRole('button',{name:'Pause',exact:true}).tap();
   const starting=await p.evaluate(()=>window.state());
   if(manual){
     const model=await p.evaluate(()=>window.modelProof());
     assert.equal(model.safe,39,'equal shortest safer path selected');
     assert.equal(model.forced,31,'hazard not avoided by making route impossible');
     assert.equal(model.range,'range');assert.equal(model.line,'clear');assert.equal(model.blocked,'blocked');
     assert.equal(model.clearTarget,true);assert.equal(model.blockedTarget,false);
     assert.equal(model.c,model.same);assert.equal(model.steam,model.c+2);
     assert.equal(model.hidden,0);assert.equal(model.visible,1);
     assert.deepEqual(model.fire,{damage:5,stagger:false});assert.deepEqual(model.wire,{damage:3,stagger:true});
     const preview=p.locator('[data-tactical-preview-select]');
     const plan=await p.evaluate(()=>window.plan());
     assert.equal(Number(await p.locator('[data-combat-forecast]').getAttribute('data-cover')),plan.cover);
     await preview.selectOption('spark');
     const layer=board.locator('[data-preview-overlay="spark"]');
     await layer.waitFor();assert(await layer.locator('[data-preview-range]').count()>0);
     const hazard=plan.steps.find(x=>x.terrain==='fire');
     assert(hazard&&hazard.ground.damage===4);
     const step=board.locator('button[data-tile="'+hazard.cell+'"]');
     assert.equal(await step.getAttribute('data-step-risk'),'true');
     await preview.selectOption('inspect');
     await step.tap();
     const confirm=p.locator('[data-confirm-tactical-step]');
     assert.equal(Number(await confirm.getAttribute('data-confirm-tactical-step')),hazard.cell);
     assert((await p.locator('[data-combat-forecast]').innerText()).includes('HP −4'));
     assert.equal(await p.evaluate(()=>window.state().turn),starting.turn,'inspect is read only');
     if(process.env.SHOTS&&(width===390||width===1200)){
       await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(30);
       await p.screenshot({path:process.env.SHOTS+'/inspect-'+width+'.jpg',type:'jpeg',quality:82});
       await p.evaluate(()=>window.languageForProof(false));
     }
     await preview.selectOption('threat');
     assert.equal(await board.locator('[data-preview-overlay="threat"]').count(),1);
     await preview.selectOption('spark');
   }else {
     assert.equal(await p.locator('[data-tactical-preview-select]').count(),0);
     assert.equal(await board.getAttribute('data-preview-overlay'),'automatic');
   }
   assert(starting.enemies.length>=2);
   const chips=p.locator('[data-quarter-target]');
   assert(await chips.count()>=2,'actual group exposes separate target choices');
   const candidates=await chips.evaluateAll(els=>els.map(el=>Number(el.dataset.quarterTarget)));
   const selected=candidates.find(i=>i!==candidates[0]&&(!manual||starting.enemies[i].spark))??candidates[1];
   const selectedChip=p.locator('[data-quarter-target="'+selected+'"]');
   await p.getByRole('button',{name:'Zoom battle in',exact:true}).tap();
   await selectedChip.tap();
   assert.equal(await selectedChip.getAttribute('aria-pressed'),'true');
   const selectedFoe=board.locator('[data-battle-foe="'+selected+'"]');
   await selectedFoe.waitFor();
   if(manual){
     const ray=board.locator('[data-preview-ray]');
     assert.equal(await ray.getAttribute('data-preview-ray'),'clear');
     assert.equal(Number(await ray.getAttribute('data-preview-target')),starting.enemies[selected].cell);
     assert.equal(Number(await ray.getAttribute('data-preview-origin')),starting.hero);
   }
   assert.equal(await selectedFoe.getAttribute('aria-pressed'),'true');
   await p.getByRole('button',{name:'Fit all combatants',exact:true}).tap();
   assert.equal(await board.getAttribute('data-zoom'),'0');
   const allFoes=await board.locator('button[data-foe]').evaluateAll(async nodes=>Promise.all(nodes.map(async el=>{
     const art=el.querySelector('[data-quarter-art]'),img=art.querySelector('img');await img.decode();
     return {index:Number(el.dataset.battleFoe),template:Number(el.dataset.foeTemplate),cell:Number(el.dataset.tile),art:art.dataset.quarterArt,src:img.src};
   })));
   assert.equal(new Set(allFoes.map(f=>f.cell)).size,allFoes.length,'distinct rendered native actor cells');
   assert(allFoes.every(f=>starting.enemies[f.index].template===f.template&&starting.enemies[f.index].art===f.art&&f.src.endsWith('/'+f.art+'.webp')));
   assert(await board.locator('[data-quarter-art^="residents/"]').count()>0,'actual resident source role standees rendered');
   assert.equal(await p.evaluate(()=>window.state().turn),starting.turn,'camera/target selection does not spend turn');
   const bbox=await board.boundingBox();
   assert(bbox.width>=100&&bbox.height>=50,'group board remains usable on all layouts');
   assert(await p.locator('.sa-quarter-control-strip').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'target toolbar fits viewport');
   if(process.env.SHOTS&&(width===390||width===1200)){
    await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(40);
    await p.screenshot({path:process.env.SHOTS+'/group-'+(manual?'tactical':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});
    await p.evaluate(()=>window.languageForProof(false));
   }
   if(manual){
    const spark=p.getByRole('button',{name:'Starlight',exact:true});assert(await spark.isEnabled(),'selected real foe is in actual spell range');
    await spark.tap();
   }else await p.getByRole('button',{name:'Resume combat',exact:true}).tap();
   await p.waitForFunction(()=>window.actions.length===1);
   if(!manual&&await p.evaluate(()=>Boolean(window.state().enemies)))await p.getByRole('button',{name:'Pause',exact:true}).tap();
   const action=await p.evaluate(()=>window.actions[0]);
   assert(action.events.some(e=>e.from.side==='hero'&&e.to.side==='foe'&&e.to.index===selected),'action targets selected native index');
   const impacts=await board.locator('[data-hit-foe]').evaluateAll(els=>els.map(el=>({
    index:Number(el.dataset.hitFoe),cell:Number(el.dataset.hitCell),x:parseFloat(el.style.getPropertyValue('--to-x')),
    expected:parseFloat(el.closest('[data-quarter-combat]').querySelector('[data-battle-foe="'+el.dataset.hitFoe+'"]')?.style.left)
   })));
   assert(impacts.some(e=>e.index===selected));
   for(const impact of impacts){
    const foe=allFoes.find(f=>f.index===impact.index);
    if(foe&&Number.isFinite(impact.expected)){assert(Math.abs(impact.x-impact.expected)<0.001,'effect centered on actual same-index foe');assert.equal(impact.cell,foe.cell);}
   }
   await p.waitForFunction(n=>window.sounds.length>=n,action.plan.length);
   await p.waitForTimeout(120);
   assert.deepEqual(await p.evaluate(()=>window.sounds),action.plan.map(a=>a.sound),'one sound call for each planned actual actor/art, no camera duplicate');
   assert.equal(await p.evaluate(()=>window.actions.length),1);
   if(await p.evaluate(()=>Boolean(window.state().enemies))){
    const turn=await p.evaluate(()=>window.state().turn);
    await p.evaluate(()=>window.reopen());
    await p.waitForFunction(turn=>window.state().turn===turn,turn);
    assert.equal(await p.evaluate(()=>window.state().turn),turn);
   }
   if(manual&&width===390){
     // Separate fresh real encounter: inspect confirmation must be the only
     // action that spends a turn and must execute the original fire hazard.
     await p.waitForTimeout(action.duration+100);
     await p.evaluate(()=>window.resetGroup(true));
     await p.getByRole('button',{name:'Confront',exact:true}).tap();
     await board.waitFor();
     const nextPlan=await p.evaluate(()=>window.plan());
     const hazard=nextPlan.steps.find(x=>x.terrain==='fire');
     const before=await p.evaluate(()=>window.state());
     await p.locator('[data-tactical-preview-select]').selectOption('inspect');
     await board.locator('button[data-tile="'+hazard.cell+'"]').tap();
     assert.equal(await p.evaluate(()=>window.state().turn),before.turn);
     await p.locator('[data-confirm-tactical-step]').tap();
     await p.waitForFunction(()=>window.actions.length===1);
     const movement=await p.evaluate(()=>window.actions[0]);
     assert(movement.events.some(e=>e.outcome==='move'&&e.to.side==='hero'&&e.to.cell===hazard.cell));
     assert(movement.events.some(e=>e.art==='fire'&&e.to.side==='hero'&&e.from.side==='hero'&&e.hp===-4&&e.to.cell===hazard.cell));
     assert.equal(await p.evaluate(()=>window.state().hero),hazard.cell);
     await p.evaluate(()=>window.reopen());
     assert.equal(await p.evaluate(()=>window.state().hero),hazard.cell);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS real tactical range/cover/inspect and preserved battle loop',width,height,manual?'tactical':'auto',starting.enemies.length,action.plan.length);
   await p.close();
  }
 }
}finally{await browser.close();}
