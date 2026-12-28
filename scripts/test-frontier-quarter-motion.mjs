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
import {actorKey,quarterMotionPlan,quarterMotionSamples,quarterPopupSlot} from './quarterMotion';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {FOES,creatureArt} from './content';
import {recordFor,canCombatMove} from './delve';
import {fieldFloor,pathTo,pathsFrom,glancingSight} from './frontierWorld';
import {residentsAt} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
window.proveRepeated=()=>{
 const from={side:'hero',cell:40},a={side:'foe',index:0,cell:41},b={side:'foe',index:1,cell:32};
 const events=[{art:'slash',outcome:'hit',from,to:a,hp:-3},{art:'slash',outcome:'hit',from,to:b,hp:-4},
 {art:'slash',outcome:'hit',from,to:a,hp:-2},{art:'slash',outcome:'hit',from:a,to:from,hp:-1}];
 const cue={revision:100,events,...battleTiming(events)};
 const position=p=>({x:p.cell%9*50,y:Math.floor(p.cell/9)*25});
 const plan=quarterMotionPlan(cue,position);
 if(quarterPopupSlot(cue,0).x!==0||quarterPopupSlot(cue,1).x!==0||quarterPopupSlot(cue,2).x===0)throw Error("repeat hit label separation");
 return Array.from(plan,([key,clips])=>({key,clips,normal:quarterMotionSamples(clips,cue.duration,false,false),reduced:quarterMotionSamples(clips,cue.duration,false,true)}));
};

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
window.resetGroup(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.COMBAT_VIEWPORT||w===Number(process.env.COMBAT_VIEWPORT))){
  for(const manual of [false,true]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===568?'reduce':'no-preference'});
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
   const repeated=await p.evaluate(()=>window.proveRepeated());
   const first=repeated.find(x=>x.key==='foe/0'),second=repeated.find(x=>x.key==='foe/1');
   assert.equal(first.clips.filter(c=>c.kind==='hit').length,2);
   assert.equal(second.clips.filter(c=>c.kind==='hit').length,1);
   assert(first.normal.some(x=>x.flash>.5)&&first.normal.some(x=>Math.abs(x.x)>.5));
   assert(first.reduced.every(x=>x.x===0&&x.y===0));
   assert(first.normal.at(-1).x===0&&first.normal.at(-1).y===0);
   const motion=p.getByRole('button',{name:'Combat motion',exact:true});
   await motion.tap();assert.equal(await board.getAttribute('data-motion-enabled'),'false');
   await motion.tap();assert.equal(await board.getAttribute('data-motion-enabled'),'true');
   const starting=await p.evaluate(()=>window.state());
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
   await p.waitForFunction(()=>Array.from(document.querySelectorAll('[data-quarter-animated]')).some(el=>el.getAnimations().length));
   const moving=await board.locator('[data-quarter-animated]').evaluateAll(els=>els.map(el=>({key:el.closest('button').dataset.battleFoe??el.closest('button').dataset.tacticalAlly??'hero',frames:el.getAnimations().flatMap(a=>a.effect.getKeyframes()).map(f=>f.transform)})));
   if(width===568)assert(moving.every(a=>a.frames.every(f=>!f||/^translate\(0px,\s*0px\)$/.test(f))), 'OS reduced motion honored in real battle');
   else assert(moving.some(a=>a.key==='hero'&&a.frames.some(f=>f&&f!=='translate(0px, 0px)'&&f!=='translate(0px,0px)')), 'hero art really moves');
   if(process.env.SHOTS&&(width===390||width===1200)){
     await p.waitForFunction(()=>Array.from(document.querySelectorAll('[data-quarter-impact][data-hit-foe] .sa-strike-landing')).some(el=>Number(getComputedStyle(el).opacity)>.75));
     await p.screenshot({path:process.env.SHOTS+'/motion-effect-'+(manual?'tactical':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});
   }
   const impacts=await board.locator('[data-hit-foe]').evaluateAll(els=>els.map(el=>({
    index:Number(el.dataset.hitFoe),cell:Number(el.dataset.hitCell),x:parseFloat(el.style.getPropertyValue('--to-x')),
    expected:parseFloat(el.closest('[data-quarter-combat]').querySelector('[data-battle-foe="'+el.dataset.hitFoe+'"]')?.style.left)
   })));
   assert(impacts.some(e=>e.index===selected));
   const landingCheck=await board.locator('[data-quarter-impact] .sa-strike-landing').evaluateAll(els=>els.map(el=>({
     actual:parseFloat(getComputedStyle(el).top),
     expected:parseFloat(el.parentElement.style.getPropertyValue('--to-y'))*el.closest('.sa-battle-effects').clientHeight/100
   })));
   assert(landingCheck.length>0&&landingCheck.every(v=>Math.abs(v.actual-v.expected)<=1.2),'vertical impact matches actual projected body for every target');
   for(const impact of impacts){
    const foe=allFoes.find(f=>f.index===impact.index);
    if(foe&&Number.isFinite(impact.expected)){assert(Math.abs(impact.x-impact.expected)<0.001,'effect centered on actual same-index foe');assert.equal(impact.cell,foe.cell);}
   }
   // Camera and layout changes while a cue plays must not replay its audio
   // or reset the animation revision.
   await p.evaluate(()=>document.querySelector('.sa-quarter-camera button[aria-label="Zoom battle in"]')?.click());
   await p.evaluate(()=>document.querySelector('.sa-quarter-camera button[aria-label="Fit all combatants"]')?.click());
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
   assert.deepEqual(errors,[]);
   console.log('PASS repeated timeline + real moving multi-foe impact and sound',width,height,manual?'tactical':'auto',starting.enemies.length,action.plan.length);
   await p.close();
  }
 }
}finally{await browser.close();}
