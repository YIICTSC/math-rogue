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
let counter=5000;
window.portrait=id=>{state={...state,character:{...state.character,portrait:id}};cue=null;render()};
window.act=a=>{
 const h={side:'hero',cell:state.delve.cell},f={side:'foe',index:0,cell:state.delve.encounter.tactics.cells[0]};
 const incoming=['evade','down','hurt'].includes(a);
 const events=[{art:a==='cast'?'arcane':a==='special'?'cometfall':'slash',from:incoming?f:h,to:incoming?h:f,outcome:a==='evade'?'miss':'hit',hp:a==='down'?-state.hp:a==='evade'?0:-1}];
 cue={revision:++counter,events,...battleTiming(events),ending:a==="down"?state:undefined};render()
};
window.resetGroup(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 for(const [width,height] of [[1200,850]].filter(([w])=>!process.env.COMBAT_VIEWPORT||w===Number(process.env.COMBAT_VIEWPORT))){
  for(const manual of [true]){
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

   for(const id of ['f1','m1','f2','m2']){
    await p.evaluate(id=>window.portrait(id),id);await p.waitForTimeout(1100);
    for(const a of id.endsWith('2')?['strike']:['strike','cast','special','evade','hurt','down']){
      await p.evaluate(a=>{let t=performance.now.bind(performance),start=t(); performance.now=()=>start+(t()-start)*.12;window.act(a)},a);
      const sel=p.locator('[data-hero-action="'+a+'"][data-hero-action-frame="2"]').first();
      await sel.waitFor({state:'attached'});await p.screenshot({path:process.env.SHOTS+'/'+id+'-'+a+'.png'});
      await p.evaluate(()=>{delete performance.now});await p.waitForTimeout(180);
      console.log(id,a,'displayed');
    }
   }
   assert.deepEqual(errors,[]);await p.close()
  }
 }
}finally{await browser.close()}
