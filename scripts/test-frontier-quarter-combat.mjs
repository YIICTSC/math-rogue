import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import DelveView from './Delve.tsx';
import {audioService} from '../../../services/audioService';
import {useBattleSound} from './BattleEffects';
import {battleTiming,finalBattleFrame} from './battleFeedback';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {FOES,creatureArt} from './content';
import {recordFor} from './delve';
import {fieldFloor,pathTo,pathsFrom} from './frontierWorld';
import {neighbor,ENTRY_CELL,residentsAt} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main'));
const noop=()=>{};
let japanese=false;
const t=v=>japanese?v[0]:(v[1]??v[0]);
window.languageForProof=value=>{japanese=value;render();};
let state,cue=null;
window.sounds=[];
audioService.playAttackEffectSound=(sound)=>window.sounds.push(sound);
audioService.playStatusEffectSound=(sound)=>window.sounds.push(sound);
function App(){useBattleSound(cue);return <DelveView state={cue?.ending??state} cue={cue} send={send}
 t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>root.render(<App/>);
const move=(s,target)=>play(s,{type:'move',direction:'forward',target});
function send(action){
 const prior=state,events=[];
 const next=play(state,action,events);
 if(next===state)return false;
 state=next;
 const timing=battleTiming(events);
 cue=events.length?{revision:state.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 saveAdventure(next,prior.revision);
 render();
 if(cue){const revision=cue.revision;setTimeout(()=>{if(cue?.revision===revision){cue=null;render()}},timing.duration);}
 return true;
}
window.reset=(manual,surprise)=>{
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 // Start through the real adventure and dungeon entrance transitions.
 state=play(startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1'},'quarter-combat-fixture'),{type:'enter'});
 state.frontier.rules.tactical=manual;
 state.frontier.rules.weather=false;
 const locals=residentsAt(state.location).slice(0,3);
 for(const resident of locals)state.friends[resident.id]={resident,trust:5,offeredDay:0,visitedDay:0};
 state.followers=surprise?[]:locals.map(r=>r.id);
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
 cue=null;window.sounds=[];if(saveAdventure(state,null)!=='saved')throw Error('initial fixture save failed');render();
};
window.combatState=()=>({cell:state.delve.cell,encounter:state.delve.encounter,turn:state.delve.encounter?.turn,
 creatures:state.delve.encounter?.enemies.map(e=>'sprites/school-adventure/'+creatureArt(FOES[e.template])+'.webp')});
window.restore=()=>{const slots=loadAdventures();if(!slots.length)throw Error('battle save missing');state=slots[0];cue=null;render();};
window.hasStep=()=>Boolean(state.delve?.encounter?.tactics);
window.reset(false,false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.COMBAT_VIEWPORT||w===Number(process.env.COMBAT_VIEWPORT))){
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
  for(const [manual,surprise] of [[false,false],[true,false],[false,true],[true,true]]){
    await p.evaluate(([a,b])=>window.reset(a,b),[manual,surprise]);
    // If running without a previously seen introduction, dismiss it through normal UI.
    if(surprise){
      await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][await p.evaluate(()=>window.combatState().cell-window.patrolDestination===9?0:window.patrolDestination-window.combatState().cell===1?1:window.patrolDestination-window.combatState().cell===9?2:3)]);
    }else await p.getByRole('button',{name:'Confront',exact:true}).tap();
    const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');
    await board.waitFor();
    assert.equal(await p.evaluate(()=>window.combatState().encounter.bound),!surprise);
    if(await p.getByRole('button',{name:'Continue to battle'}).count())await p.getByRole('button',{name:'Continue to battle'}).tap();
    if(!manual){const pause=p.getByRole('button',{name:'Pause',exact:true});if(await pause.count())await pause.tap();}
    const enemy=board.locator('button[data-foe]').first();
    await enemy.waitFor();
    const source=await enemy.locator('img').getAttribute('src');
    assert((await p.evaluate(()=>window.combatState().creatures)).some(name=>source.endsWith(name)), 'actual foe art path');
    await enemy.locator('img').evaluate(img=>img.decode());
    await board.locator('.sa-quarter-combat-ground').evaluate(async svg=>{
     const urls=[...svg.querySelectorAll('image')].map(im=>im.href.baseVal);
     await Promise.all(urls.map(url=>{const img=new Image;img.src=url;return img.decode()}));
    });
    const current=await p.evaluate(()=>window.combatState());
    assert(board&&await board.locator('[data-quarter-terrain]').count()>1);
    const bbox=await board.boundingBox(), sprite=await enemy.locator('img').boundingBox();
    assert(bbox.width>100&&bbox.height>55,bbox);
    assert(sprite.height>=19&&sprite.width>=12,JSON.stringify(sprite));
    assert(sprite.x>=bbox.x-2&&sprite.y>=bbox.y-2&&sprite.x+sprite.width<=bbox.x+bbox.width+2&&sprite.y+sprite.height<=bbox.y+bbox.height+2,'enemy within board');
    await enemy.tap();
    await p.getByRole('button',{name:'Zoom battle in',exact:true}).tap();
    assert.equal(await board.getAttribute('data-zoom'),'1');
    await p.getByRole('button',{name:'Pan right',exact:true}).tap();
    await p.getByRole('button',{name:'Fit all combatants',exact:true}).tap();
    assert.equal(await board.getAttribute('data-zoom'),'0');
    assert.equal(await p.evaluate(()=>window.combatState().turn),current.turn,'camera is presentation only');
    if(process.env.SHOTS&&!surprise&&(width===390||width===1200)){
      await p.evaluate(()=>window.languageForProof(true));
      await p.waitForTimeout(40);
      await p.screenshot({path:process.env.SHOTS+'/ja-'+(manual?'tactical':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});
      await p.evaluate(()=>window.languageForProof(false));
    }
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+(manual?'tactical':'auto')+'-'+(surprise?'patrol':'pack')+'-'+width+'.png'});
    if(manual){
      const step=board.locator('button[data-step]').first();
      const next=Number(await step.getAttribute('data-tile'));
      const heading=[-9,1,9,-1].indexOf(next-current.cell);
      assert(heading>=0,'step is cardinal');
      const pad=p.locator('[data-tactical-move="'+heading+'"]');
      assert(await pad.isEnabled(),'tactical cross enables legal step');
      if(width===1200)await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][heading]);
      else await pad.tap();
      const moved=await p.evaluate(()=>window.combatState());
      assert.equal(moved.cell,next,'compass input moves to correct native cell');
      assert.equal(moved.turn,current.turn+1);
      await p.evaluate(()=>window.restore());
      await p.waitForFunction(n=>window.combatState().cell===n,next);
      assert.equal(await p.evaluate(()=>window.combatState().turn),moved.turn);
      const caster=p.getByRole('button',{name:'Starlight',exact:true});
      const prior=await p.evaluate(()=>window.sounds.length);
      if(await caster.count()&&await caster.isEnabled())await caster.tap();
      else {const action=p.locator('.sa-tactical-moves button').filter({hasText:'Spell'}).first();
       if(await action.isEnabled())await action.tap();else await p.locator('.sa-tactical-moves button').filter({hasText:'Guard'}).tap();}
      await board.locator('[data-battle-art]').first().waitFor({state:'attached'});
      const hit=board.locator('[data-battle-art][data-hit-cell]').first();
      if(await hit.count()){
       const [x,expected]=await hit.evaluate(el=>[
         parseFloat(el.style.getPropertyValue('--to-x')),
         parseFloat(el.closest('[data-quarter-combat]').querySelector('[data-tile="'+el.dataset.hitCell+'"]')?.style.left)
       ]);if(Number.isFinite(expected))assert(Math.abs(x-expected)<0.001,'projected effect anchor');
      }
      if(process.env.SHOTS&&width===1200&&!surprise){
        // Freeze an actual animated impact only when the decoded effect image
        // is visibly at its native animation position; resume immediately after proof.
        await p.waitForFunction(()=>{
          const effect=[...document.querySelectorAll('.sa-strike-landing')].find(el=>{
            const img=el.querySelector('img');
            return img?.naturalWidth>0&&Number(getComputedStyle(el).opacity)>.65;
          });
          if(!effect)return false;
          effect.getAnimations().forEach(a=>a.pause());
          window.proofImpact=effect;
          return true;
        },null,{timeout:4000});
        await p.screenshot({path:process.env.SHOTS+'/impact-'+width+'.jpg',type:'jpeg',quality:82});
        await p.evaluate(()=>window.proofImpact?.getAnimations().forEach(a=>a.play()));
      }
      await p.waitForFunction(n=>window.sounds.length>n,prior);
    }else{
      await p.getByRole('button',{name:'Resume combat',exact:true}).tap();
      await p.waitForFunction(n=>window.combatState().turn>n||!window.combatState().encounter,current.turn,{timeout:5000});
      await p.waitForFunction(()=>window.sounds.length>0);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,manual?'tactical':'auto',surprise?'patrol':'pack');
  }
  await p.close();
 }
}finally{await browser.close();}
