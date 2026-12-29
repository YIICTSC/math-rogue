import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import DelveView from './Delve.tsx';
import {JourneyCollection} from './JourneyPanel';
import {audioService} from '../../../services/audioService';
import {useBattleSound,battleSoundPlan} from './BattleEffects';
import {battleTiming,finalBattleFrame} from './battleFeedback';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter,nextRandom,MAX_LIGHT,maxHp,maxFocus} from './state';
import {FOES,BIOME_IDS,regionalWardenIndex,creatureArt} from './content';
import {foeIntel} from './foeIntel';
import {recordFor,foeIntent} from './delve';
import {fieldFloor,pathTo,pathsFrom,glancingSight} from './frontierWorld';
import {enemyCanHit} from './fieldTactics';
import {guardianProfile,guardianPattern,guardianSignature} from './guardianSignatures';
import {guardianTrophyActive,GUARDIAN_TROPHIES} from './guardianTrophies';
import {ROUTES} from './journeyContent';
import {townAt,addressKey,neighbor,SIDE,residentsAt} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false,collection=false;window.allowAuto=false;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);
audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
function App(){useBattleSound(cue);React.useEffect(()=>{if(!cue)return;const revision=cue.revision;const timer=setTimeout(()=>{if(cue?.revision===revision){cue=null;render();}},cue.duration);return()=>clearTimeout(timer);},[cue?.revision]);return collection||!state.delve?<JourneyCollection s={state} t={t} send={send}/>:
 <DelveView state={cue?.ending??state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>root.render(<App/>);
function beforeWarden(biome,manual,seed){
 let s=startAdventure({...defaultCharacter(),name:'Aoi',calling:'scout',deathRule:'return-town'},'guardian-proof-'+biome+'-'+seed);
 const sites=Array.from({length:81},(_,i)=>({world:s.location.world,x:i%9-4,y:Math.floor(i/9)-4})).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));
 const site=sites.find(a=>townAt(a).biome===biome);if(!site)return null;s.location=site;s.knownTowns[addressKey(site)]=site;
 const local=residentsAt(site)[0];s.friends[local.id]={resident:local,trust:5,offeredDay:0,visitedDay:0};s.followers=[local.id];
 s.frontier.rules.tactical=manual;s.frontier.rules.weather=false;
 s=play(s,{type:'enter'});const floor=fieldFloor(s),record=recordFor(s,1),target=floor.seal;
 record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==target);
 const route=pathTo(pathsFrom(s.delve.cell,i=>floor.open.has(i)),s.delve.cell,target);
 for(const step of route){s.delve.light=MAX_LIGHT;s.delve.threat=0;s=play(s,{type:'move',direction:'forward',target:step});}
 if(s.delve.cell!==target||s.delve.encounter)return null;
 const probe=play(s,{type:'feature',verb:'confront'}),b=probe.delve?.encounter;
 if(!b?.guardian||b.enemies[0].template!==regionalWardenIndex(biome))return null;

 s.delve.light=MAX_LIGHT;return s;
}
function setup(biome,manual){
 for(let seed=0;seed<256;seed++){const s=beforeWarden(biome,manual,seed);if(s)return s;}
 throw Error('no natural regional guardian path '+biome);
}
function closeGap(s){const b=s.delve?.encounter;if(b?.tactics){const floor=fieldFloor(s),cell=s.delve.cell;const near=[...floor.open].find(i=>i!==cell&&!Object.values(b.tactics.party??{}).includes(i)&&Math.abs(i%SIDE-cell%SIDE)+Math.abs(Math.floor(i/SIDE)-Math.floor(cell/SIDE))===1);if(near===undefined)throw Error('no adjacent tile');b.tactics.cells[0]=near;}return s;}
function send(action){
 if(action.type==='auto-combat'&&!window.allowAuto)return false;
 const prior=state,events=[],next=play(state,action,events);if(next===state)return false;
 state=action.type==='feature'&&next.delve?.encounter?closeGap(next):next;const timing=battleTiming(events);
 cue=events.length?{revision:next.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 if(cue)window.actions.push({revision:cue.revision,events,plan:battleSoundPlan(cue).sort((a,b)=>a.delay-b.delay||a.index-b.index),duration:cue.duration});
 if(saveAdventure(next,prior.revision)!=='saved')throw Error('guardian save');
 render();
 return true;
}
window.reset=manual=>{
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 state=setup('ember',manual);cue=null;collection=false;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.info=()=>{const b=state.delve?.encounter,e=b?.enemies[0];return {turn:b?.turn,target:e?.template,hp:e?.hp,art:e?creatureArt(FOES[e.template]):null,focus:state.focus,followers:state.followers.length,formation:state.journey.formation,known:e?.known??false,aim:b?.tactics?.aim};};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.seedNext=()=>{for(let rng=0;rng<10000;rng++)if(1+nextRandom({rng},20)===20){state.rng=rng;return;}};
window.reset(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
const baseline=process.env.HUD_BASELINE==='1';
try{
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1200,850]])for(const manual of [false,true]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
 await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));await p.addScriptTag({content:outputFiles[0].text});
 await p.evaluate(manual=>window.reset(manual),manual);await p.getByRole('button',{name:'Confront',exact:true}).tap();
 const info=await p.evaluate(()=>window.info());const actor=p.locator('[data-quarter-art="'+info.art+'"] img').first();await actor.waitFor();await actor.evaluate(img=>img.decode());
 const board=p.locator('.sa-quarter-combat');await board.waitFor();
 await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(100);
 const metrics=await p.evaluate(()=>{
  const rect=sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,scrollW:e.scrollWidth,clientW:e.clientWidth};};
  return {ratio:document.querySelector('.sa-quarter-combat').style.aspectRatio.split('/').map(Number),board:rect('.sa-quarter-combat'),stage:rect('.sa-delve-view'),dock:rect('.sa-delve-actions'),caption:rect('.sa-quarter-combat-caption')};
 });
 console.log(baseline?'BASELINE':'ADAPTIVE',width,height,manual?'tactical':'auto',JSON.stringify(metrics));
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+(baseline?'before':'after')+'-'+width+'-'+manual+'.jpg',type:'jpeg',quality:82});
 await p.evaluate(()=>window.languageForProof(false));assert.deepEqual(errs,[]);
 if(!baseline){
  assert(Math.abs(metrics.board.w/metrics.board.h-metrics.ratio[0]/metrics.ratio[1])<.015,'preserve actual board aspect');
  assert(metrics.board.x>=metrics.stage.x-1&&metrics.board.b<=metrics.stage.b+1,'board stays in stage');
  assert(metrics.dock.y>=metrics.stage.b-1||metrics.dock.x>=metrics.stage.x+metrics.stage.w-1,'dock does not cover scene');
  const dock=p.locator('[data-battle-command-dock]');
  if(manual){
   const portrait=height>=width,host=portrait?'.sa-tactical-portrait-pad':'.sa-quarter-combat-caption';
   const pad=p.locator(host+' [data-field-pad="tactical-move"]');await pad.waitFor();
   assert.equal(await p.locator('[data-field-pad="tactical-move"] button').count(),4,'only one set of direction controls');
   const padMetrics=await pad.evaluate(pad=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}};
    const buttons=[...pad.querySelectorAll('button')].map(b=>{const box=rect(b),hit=document.elementFromPoint(box.x+box.w/2,box.y+box.h/2);return {...box,hit:hit===b||b.contains(hit)}});
    return {pad:rect(pad),buttons,dock:rect(document.querySelector('.sa-delve-actions')),moves:rect(document.querySelector('.sa-tactical-moves')),quick:rect(document.querySelector('.sa-delve-quick'))};
   });
   assert(padMetrics.buttons.every(b=>b.hit),'each direction button center stays unobscured');
   if(portrait){
    const {pad,dock,moves,quick}=padMetrics;
    assert(pad.x<=dock.x+2&&pad.b>=dock.b-2&&pad.y>=metrics.stage.b-1,'portrait direction pad occupies the bottom-left action dock');
    assert(pad.r<=Math.min(moves.x,quick.x)+1,'portrait pad does not overlap the action buttons');
    assert(padMetrics.buttons.every(b=>b.w>=32&&b.h>=32),'portrait direction buttons are comfortably tappable');
   }
   console.log('DIRECTION PAD',width,height,JSON.stringify(padMetrics));
  }
  assert(await dock.locator('[data-command-target="0"]').isVisible());
  await dock.locator('[data-command-target] img').evaluate(img=>img.decode());
  assert(await dock.locator('[data-command-formation="adaptive"]').isVisible());
  assert((await p.getByLabel('Battle status').innerText()).includes('Party 2/2'));
  if(width===320&&manual){assert(metrics.board.h>=120,'short portrait board too small');}
  if(width===568){assert(metrics.board.h>= (manual?120:155),'short landscape board too small');}
  if(width===844){assert(metrics.board.h>= (manual?175:220),'landscape board too small');}
  if(width===390){assert(metrics.board.w>metrics.stage.w*.9,'portrait board too narrow');}
  if(width===1200){assert(metrics.board.w>800,'desktop board too narrow');}
  const tell=dock.locator('[data-guardian-tell]');
  const toggle=tell.locator('button[aria-expanded]');
  if(width>height&&height<=450)assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  else assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  if(await toggle.getAttribute('aria-expanded')==='true')await toggle.tap();
  assert(!(await tell.locator('.sa-guardian-counter-hint').isVisible()));
  await toggle.tap();await tell.locator('.sa-guardian-counter-hint').waitFor();
  await toggle.tap();assert(!(await tell.locator('.sa-guardian-counter-hint').isVisible()));
  const strike=dock.getByRole('button',{name:'Strike',exact:true});
  if(!manual){
   assert(await strike.isDisabled());await dock.getByRole('button',{name:'Pause',exact:true}).tap();
   await p.waitForFunction(()=>document.querySelector('[data-battle-command-dock]')?.dataset.autoPaused==='true');
   assert(await strike.isEnabled());
   const before=await p.evaluate(()=>window.info());await p.evaluate(()=>{window.allowAuto=true;});
   await p.waitForTimeout(1000);assert.deepEqual(await p.evaluate(()=>window.info()),before);
  } else {assert(await strike.isEnabled());assert(await dock.getByRole('button',{name:'Aim',exact:true}).isEnabled());}
  await dock.getByRole('button',{name:'Battle options',exact:true}).tap();
  const dialog=p.getByRole('dialog');await dialog.getByLabel('Combat formation').selectOption('shelter');
  await dialog.getByRole('button',{name:'Close',exact:true}).tap();
  assert(await dock.locator('[data-command-formation="shelter"]').isVisible());
  const run=async (button)=>{
   const turn=(await p.evaluate(()=>window.info())).turn;
   await p.evaluate(()=>window.seedNext());await button.tap();
   await p.waitForFunction(n=>(window.info().turn??n+1)>n,turn);
   const plans=await p.evaluate(()=>window.actions.flatMap(a=>a.plan.map(x=>x.sound)));
   await p.waitForFunction(n=>window.sounds.length>=n,plans.length);
   assert.deepEqual(await p.evaluate(()=>window.sounds),plans);
   if(await dock.isVisible())await button.waitFor({state:'attached'});
  };
  await run(dock.getByRole('button',{name:'Read weakness',exact:true}));
  assert((await p.evaluate(()=>window.info())).known);
  await run(strike);
  const saved=await p.evaluate(()=>window.info());await p.evaluate(()=>window.restore());
  assert.deepEqual(await p.evaluate(()=>window.info()),saved);
  if(!manual&&saved.turn){
   await dock.getByRole('button',{name:'Resume combat',exact:true}).tap();
   await p.waitForFunction(turn=>(window.info().turn??turn+1)>turn,saved.turn);
   await p.evaluate(()=>{window.allowAuto=false;});
  }
  assert.deepEqual(errs,[]);console.log('PASS command dock, direct actions, forecast disclosure, formation, actual audio and save',width,height,manual?'tactical':'auto');
 }
 await p.close();
 }
}finally{await browser.close();}
