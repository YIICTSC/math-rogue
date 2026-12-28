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
import {recordFor,foeIntent} from './delve';
import {fieldFloor,pathTo,pathsFrom,glancingSight} from './frontierWorld';
import {enemyCanHit} from './fieldTactics';
import {guardianProfile,guardianPattern,guardianSignature} from './guardianSignatures';
import {guardianTrophyActive,GUARDIAN_TROPHIES} from './guardianTrophies';
import {ROUTES} from './journeyContent';
import {townAt,addressKey,neighbor,SIDE} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false,collection=false;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);
audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
function App(){useBattleSound(cue);return collection||!state.delve?<JourneyCollection s={state} t={t} send={send}/>:
 <DelveView state={cue?.ending??state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>root.render(<App/>);
function beforeWarden(biome,manual,seed){
 let s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'guardian-proof-'+biome+'-'+seed);
 const sites=Array.from({length:81},(_,i)=>({world:s.location.world,x:i%9-4,y:Math.floor(i/9)-4})).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));
 const site=sites.find(a=>townAt(a).biome===biome);if(!site)return null;s.location=site;s.knownTowns[addressKey(site)]=site;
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
function closeGap(s){const b=s.delve?.encounter;if(b?.tactics){const floor=fieldFloor(s),cell=s.delve.cell;const near=[...floor.open].find(i=>i!==cell&&Math.abs(i%SIDE-cell%SIDE)+Math.abs(Math.floor(i/SIDE)-Math.floor(cell/SIDE))===1);if(near===undefined)throw Error('no adjacent tile');b.tactics.cells[0]=near;}return s;}
function send(action){
 const prior=state,events=[],next=play(state,action,events);if(next===state)return false;
 state=action.type==='feature'&&next.delve?.encounter?closeGap(next):next;const timing=battleTiming(events);
 cue=events.length?{revision:next.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 if(cue)window.actions.push({revision:cue.revision,events,plan:battleSoundPlan(cue).sort((a,b)=>a.delay-b.delay||a.index-b.index),duration:cue.duration});
 if(saveAdventure(next,prior.revision)!=='saved')throw Error('guardian save');
 render();if(cue){const rev=cue.revision;setTimeout(()=>{if(cue?.revision===rev){cue=null;render();}},timing.duration);}
 return true;
}
window.reset=manual=>{
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 state=setup('ember',manual);cue=null;collection=false;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.info=()=>{
 const b=state.delve?.encounter,e=b?.enemies[0],rec=e?state.journey.bestiary[e.template]:null;
 return {turn:b?.turn,light:state.delve?.light,focus:state.focus,inspiration:state.inspiration,proof:b?.guardianCountered,trophies:state.journey.guardianTrophies??{},equipped:state.journey.guardianRelic??null,relic:state.journey.relic,journal:state.journal[0]?.text,
  research:state.journey.combatResearch??{},battleResearch:b?.research,template:e?.template,art:e?creatureArt(FOES[e.template]):null,rec,cell:state.delve?.cell,foeCell:b?.tactics?.cells[0]};
};
window.seedNext=()=>{state.rng=rngFor(20);};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.collection=()=>{collection=true;cue=null;render();};
function rngFor(n){for(let rng=0;rng<10000;rng++)if(1+nextRandom({rng},20)===n)return rng;throw Error('seed');}


window.finish=()=>{state.delve.encounter.enemies[0].hp=1;state.rng=rngFor(20);};
window.proveModels=()=>{
 const rows=[];
 for(const manual of [false,true]){
  const init=closeGap(play(setup('ember',manual),{type:'feature',verb:'confront'})); const id=init.delve.encounter.enemies[0].template;
  init.rng=rngFor(20);let s=play(init,{type:'combat',move:'guard',target:0});
  if(!s.delve?.encounter?.research?.proof?.brace?.includes(id))throw Error('guard evidence absent');
  if(s.journey.combatResearch)throw Error('premature progress');
  let retreat=structuredClone(s);retreat.rng=rngFor(20);retreat=play(retreat,{type:'combat',move:'retreat',target:0});
  if(retreat.journey.combatResearch)throw Error('retreat awarded research');
  s.delve.encounter.enemies[0].hp=1;s.rng=rngFor(20);s=play(s,{type:'combat',move:'strike',target:0});
  if(s.journey.combatResearch?.brace?.length!==1)throw Error('no victory proof');
  const q=closeGap(play(setup('ember',manual),{type:'feature',verb:'confront'}));
  q.rng=rngFor(20);let studied=play(q,{type:'combat',move:'study',target:0});
  studied.rng=rngFor(20);studied.focus=5;let weak=play(studied,{type:'combat',move:'spark',target:0});
  if(!weak.delve?.encounter?.research?.proof?.insight?.includes(id)&&!weak.journey.combatResearch?.insight?.includes(id))throw Error('weakness proof absent');
  const quick=closeGap(play(setup('ember',manual),{type:'feature',verb:'confront'}));
  quick.rng=rngFor(20);const interrupted=play(quick,{type:'combat',move:'quick',target:0});
  if(!interrupted.delve?.encounter?.research?.proof?.interrupt?.includes(id))throw Error('interrupt proof absent');
  const known=structuredClone(init);const recorded=[0,1,2];for(const n of recorded)known.journey.bestiary[n]={encounters:1,victories:1,accords:0};known.journey.combatResearch={brace:recorded};known.focus=0;
  const baseline=structuredClone(known);delete baseline.journey.combatResearch;
  known.rng=baseline.rng=rngFor(20);
  const master=play(known,{type:'combat',move:'guard',target:0}),control=play(baseline,{type:'combat',move:'guard',target:0});
  if(master.focus!==control.focus+1||master.delve.encounter.research.used!==true)throw Error('mastery focus not applied');
  const next=structuredClone(master);next.delve.encounter.turn=1;next.focus=0;next.rng=rngFor(20);const reused=play(next,{type:'combat',move:'guard',target:0});
  if(reused.focus!==control.focus)throw Error('mastery second recovery');
  rows.push(id);
 }
 return rows;
};
window.reset(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 let checked=false;
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]])for(const manual of [false,true]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(12000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
 await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));await p.addScriptTag({content:outputFiles[0].text});
 if(!checked){assert.equal((await p.evaluate(()=>window.proveModels())).length,2);checked=true;}
 await p.evaluate(manual=>window.reset(manual),manual);
 await p.getByRole('button',{name:'Confront',exact:true}).tap();
 const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');await board.waitFor();
 if(!manual)await p.getByRole('button',{name:'Pause',exact:true}).tap();
 const before=await p.evaluate(()=>window.info());
 const foe=board.locator('button[data-battle-foe="0"]');await foe.locator('img').evaluate(img=>img.decode());
 await p.evaluate(()=>window.seedNext());
 await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();
 await p.getByRole('button',{name:'Use · Guard and counter',exact:true}).tap();
 await p.waitForFunction(()=>window.info().battleResearch?.proof?.brace?.length===1);
 const action=await p.evaluate(()=>window.actions[0]);assert(action.events.some(e=>e.art==='guard'));
 await p.waitForFunction(n=>window.sounds.length>=n,action.plan.length);await p.waitForTimeout(100);
 assert.deepEqual(await p.evaluate(()=>window.sounds),action.plan.map(x=>x.sound));
 await p.evaluate(()=>window.restore());await p.waitForFunction(()=>window.info().battleResearch?.proof?.brace?.length===1);
 await p.getByRole('button',{name:'Battle options',exact:true}).tap();
 const panel=p.locator('[data-combat-research]');await panel.waitFor();assert.equal(await panel.locator('[data-research-id="brace"]').getAttribute('data-research-pending'),'1');
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.languageForProof(true));await panel.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/research-battle-'+(manual?'manual':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));}
 await p.keyboard.press('Escape');
 // Close through the real modal control if Escape was not handled.
 if(await panel.isVisible())await p.getByRole('button',{name:'Close',exact:true}).tap();
 await p.evaluate(()=>window.finish());await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();await p.getByRole('button',{name:'Use · Strike',exact:true}).tap();
 await p.waitForFunction(()=>window.info().research.brace?.length===1);
 await p.getByRole('button',{name:'Return to town',exact:true}).tap();await p.evaluate(()=>window.restore());
 await panel.waitFor();const row=panel.locator('[data-research-id="brace"]');
 assert.equal(await row.getAttribute('data-research-count'),'1');assert((await row.locator('img').getAttribute('src')).endsWith('/'+before.art+'.webp'));await row.locator('img').evaluate(img=>img.decode());
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.languageForProof(true));await row.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/research-record-'+(manual?'manual':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});}
 assert.deepEqual(errs,[]);console.log('PASS real guardian guard, victory-only research and restored record',width,height,manual?'tactical':'auto');await p.close();
 }
}finally{await browser.close();}
