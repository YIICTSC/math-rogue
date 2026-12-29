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
import {FOES,CALLINGS,regionalWardenIndex,creatureArt} from './content';
import {callingSignature,callingPracticeCount,finishCallingPractice} from './callingPractice';
import {techniqueFor} from './battleTechniques';
import {foeIntel} from './foeIntel';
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
function App(){useBattleSound(cue);React.useEffect(()=>{if(!cue)return;const revision=cue.revision;const timer=setTimeout(()=>{if(cue?.revision===revision){cue=null;render();}},cue.duration);return()=>clearTimeout(timer);},[cue?.revision]);return collection||!state.delve?<JourneyCollection s={state} t={t} send={send}/>:
 <DelveView state={cue?.ending??state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>root.render(<App/>);
function beforeWarden(biome,manual,seed,calling='scout',previous){
 let s=previous?play(previous,{type:'leave-delve'}):startAdventure({...defaultCharacter(),name:'Aoi',calling,deathRule:'return-town'},'calling-proof-'+biome+'-'+seed);
 if(!s)return null;
 s.hp=maxHp(s);s.focus=maxFocus(s);s.lastMealAt=s.time;
 const sites=Array.from({length:81},(_,i)=>({world:s.location.world,x:i%9-4,y:Math.floor(i/9)-4})).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));
 const choices=sites.filter(a=>townAt(a).biome===biome&&!(s.deepest[addressKey(a)]>0));const site=choices[seed%choices.length];if(!site)return null;s.location=site;s.knownTowns[addressKey(site)]=site;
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
function setup(biome,manual,calling="scout",previous){
 for(let seed=0;seed<256;seed++){const s=beforeWarden(biome,manual,seed,calling,previous);if(s)return s;}
 throw Error('no natural regional guardian path '+biome);
}
function closeGap(s){const b=s.delve?.encounter;if(b?.tactics){const floor=fieldFloor(s),cell=s.delve.cell;const near=[...floor.open].find(i=>i!==cell&&Math.abs(i%SIDE-cell%SIDE)+Math.abs(Math.floor(i/SIDE)-Math.floor(cell/SIDE))===1);if(near===undefined)throw Error('no adjacent tile');b.tactics.cells[0]=near;}return s;}
function send(action){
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
 state=setup('ember',manual);state.callingPractice=5;state.gear.find(g=>g.id===state.equipment.weapon).power=30;cue=null;collection=false;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.info=()=>{
 const b=state.delve?.encounter,e=b?.enemies[0];
 return {count:callingPracticeCount(state),status:b?.callingPractice??'none',combo:b?.combo,turn:b?.turn,focus:state.focus,hp:state.hp,enemy:e?.hp,art:e?creatureArt(FOES[e.template]):null};
};
function rngFor(n){for(let rng=0;rng<10000;rng++)if(1+nextRandom({rng},20)===n)return rng;throw Error('seed');}
window.seedNext=()=>{state.rng=rngFor(20);};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.nextBattle=manual=>{
 const revision=state.revision;state=setup('ember',manual,'scout',state);state.gear.find(g=>g.id===state.equipment.weapon).power=15;
 if(saveAdventure(state,revision)!=='saved')throw Error('new encounter save');cue=null;render();
};
function fight(s,move='strike'){
 for(let i=0;i<8&&s.delve?.encounter;i++){s.rng=rngFor(20);const next=play(s,{type:'combat',move,target:0});if(next===s)throw Error('attack refused');s=next;}
 if(s.delve?.encounter||!s.delve)throw Error('no battle resolution');
 return s;
}
window.model=manual=>{
 for(const calling of Object.keys(CALLINGS)){
  let s=closeGap(play(setup('ember',manual,calling),{type:'feature',verb:'confront'}));
  const b=s.delve.encounter,move=callingSignature(s),tech=techniqueFor(move);
  if(!move||tech.calling!==calling)throw Error('incorrect signature');
  if(tech.needsKnown)b.enemies[0].known=true;
  if(move==='medicAid')s.hp=maxHp(s)-5;
  s.rng=rngFor(20);
  const master=structuredClone(s);master.callingPractice=6;
  const action={type:'combat',move,target:0};
  const old=JSON.stringify(s),base=play(s,action),bonus=play(master,action);
  if(base===s||!base.delve?.encounter||!bonus.delve?.encounter||JSON.stringify(s)!==old||
    base.delve.encounter.callingPractice!=='performed'||bonus.delve.encounter.callingPractice!=='bonus'||
    bonus.delve.encounter.combo!==Math.min(4,base.delve.encounter.combo+1)||bonus.focus!==base.focus)throw Error('calling technique effect '+calling);
  if(base.callingPractice!==undefined||bonus.callingPractice!==6)throw Error('premature practice');
  if(calling==='scout'){
   const capped=structuredClone(master);capped.delve.encounter.combo=4;
   const cappedResult=play(capped,action);if(cappedResult.delve.encounter.combo!==4||cappedResult.delve.encounter.callingPractice!=='performed')throw Error('combo cap/credit');
   cappedResult.delve.encounter.combo=0;cappedResult.rng=rngFor(20);
   const spent=play(cappedResult,action);if(spent.delve.encounter.combo!==1||spent.delve.encounter.callingPractice!=='bonus')throw Error('reserved bonus not available');
  }
  const ordinary=play(s,{type:'combat',move:'guard',target:0});
  if(ordinary.delve?.encounter?.callingPractice)throw Error('guard should not count');
  if(tech.attack&&manual){
   const miss=structuredClone(s);miss.rng=rngFor(1);const next=play(miss,action);
   if(next.delve?.encounter?.callingPractice)throw Error('attack miss counted '+calling);
  }
  const poor=structuredClone(s);poor.focus=0;if(play(poor,action)!==poor)throw Error('unavailable technique '+calling);
 }
 // A real warden victory completes the selected calling's new third regional task.
 {
  let trainee=closeGap(play(setup('ember',manual,'vanguard'),{type:'feature',verb:'confront'}));
  // The setup world isn't necessarily the academy map; locate distinct regional coordinates.
  const choices=Array.from({length:81},(_,i)=>({world:trainee.location.world,x:i%9-4,y:Math.floor(i/9)-4}));
  const a=choices.find(p=>townAt(p).biome!=='ember'),b=choices.find(p=>townAt(p).biome!=='ember'&&townAt(p).biome!==townAt(a).biome);
  if(!a||!b)throw Error('three apprenticeship biomes');
  trainee.knownTowns[addressKey(a)]=a;trainee.knownTowns[addressKey(b)]=b;
  trainee.time=Math.max(trainee.time,57);trainee.lastMealAt=trainee.time;trainee.frontier.hydration=trainee.time;
  trainee.callingApprenticeship={calling:'vanguard',startedDay:1,records:[{activity:'work',town:addressKey(a),day:1},{activity:'craft',town:addressKey(b),day:2}]};
  const retreat=structuredClone(trainee);retreat.rng=rngFor(20);const escaped=play(retreat,{type:'combat',move:'retreat',target:0});
  if(escaped.callingApprenticeship.records.length!==2)throw Error('retreat earned apprenticeship');
  trainee.gear.find(g=>g.id===trainee.equipment.weapon).power=40;
  const win=fight(trainee);
  if(win.counters.combats!==trainee.counters.combats+1||win.callingApprenticeship.records.length!==3||win.callingApprenticeship.records[2].activity!=='victory')throw Error('actual apprenticeship victory');
 }
 // Six genuinely resolved encounters in one saved-character state, with different ruin addresses.
 let s;
 for(let n=0;n<6;n++){
  s=closeGap(play(setup('ember',manual,'scout',s),{type:'feature',verb:'confront'}));
  s.gear.find(g=>g.id===s.equipment.weapon).power=30;
  s.rng=rngFor(20);s=play(s,{type:'combat',move:'scoutMark',target:0});
  s.rng=rngFor(20);s=play(s,{type:'combat',move:'scoutMark',target:0});
  if(callingPracticeCount(s)!==n||s.delve.encounter.callingPractice!=='performed')throw Error('duplicate or premature');
  s=fight(s);if(callingPracticeCount(s)!==n+1)throw Error('actual victory missing practice');
 }
 const old=s;let seventh=closeGap(play(setup('ember',manual,'scout',s),{type:'feature',verb:'confront'}));
 seventh.gear.find(g=>g.id===seventh.equipment.weapon).power=30;
 seventh.rng=rngFor(20);seventh=play(seventh,{type:'combat',move:'scoutMark',target:0});
 if(seventh.delve.encounter.callingPractice!=='bonus')throw Error('mastery not awarded');
 const combo=seventh.delve.encounter.combo;seventh.rng=rngFor(20);seventh=play(seventh,{type:'combat',move:'scoutMark',target:0});
 if(seventh.delve.encounter.combo!==combo||seventh.delve.encounter.callingPractice!=='bonus')throw Error('double bonus');
 seventh=fight(seventh);if(callingPracticeCount(seventh)!==6)throw Error('uncapped practice');
 const fail=closeGap(play(setup('ember',manual,'envoy'),{type:'feature',verb:'confront'}));
 fail.rng=rngFor(20);const prepared=play(fail,{type:'combat',move:'envoyDistract',target:0});
 const abandoned=structuredClone(prepared);finishCallingPractice(abandoned,abandoned.delve.encounter,'bypass');
 if(callingPracticeCount(abandoned)!==0)throw Error('bypass credited');
 const duplicate=structuredClone(prepared);finishCallingPractice(duplicate,duplicate.delve.encounter,'fight');finishCallingPractice(duplicate,duplicate.delve.encounter,'fight');
 if(callingPracticeCount(duplicate)!==1)throw Error('credit was not idempotent');
 const retreat=structuredClone(prepared);retreat.rng=rngFor(20);const escaped=play(retreat,{type:'combat',move:'retreat',target:0});
 if(escaped.delve?.encounter||callingPracticeCount(escaped)!==0)throw Error('retreat credited');
 prepared.rng=rngFor(20);const accord=play(prepared,{type:'combat',move:'parley',target:0});
 if(accord.delve?.encounter||callingPracticeCount(accord)!==1)throw Error('agreement did not count');
 return true;
};
window.reset(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 const tested=new Set();
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]])for(const manual of [false,true]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
 await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));await p.addScriptTag({content:outputFiles[0].text});
 await p.evaluate(manual=>window.reset(manual),manual);if(!tested.has(manual)){assert(await p.evaluate(manual=>window.model(manual),manual));tested.add(manual);}
 await p.getByRole('button',{name:'Confront',exact:true}).tap();
 const before=await p.evaluate(()=>window.info());const actor=p.locator('[data-quarter-art="'+before.art+'"] img').first();await actor.waitFor();await actor.evaluate(img=>img.decode());
 async function use(name,shot){
  await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();
  if(shot&&process.env.SHOTS&&(width===390||width===1200)){
   const panel=p.locator('[data-calling-signature="scoutMark"]');await panel.waitFor();
   await p.evaluate(()=>window.languageForProof(true));await panel.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/calling-'+shot+'-'+width+'-'+manual+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));
  }
  await p.evaluate(()=>window.seedNext());await p.getByRole('button',{name:'Use · '+name,exact:true}).tap();
  const actions=await p.evaluate(()=>window.actions);const sounds=actions.flatMap(x=>x.plan.map(a=>a.sound));
  await p.waitForFunction(n=>window.sounds.length>=n,sounds.length);assert.deepEqual(await p.evaluate(()=>window.sounds),sounds);
 }
 await use('Scout’s mark','before');await p.waitForFunction(()=>window.info().status==='performed');assert.equal((await p.evaluate(()=>window.info())).count,5);
 await p.evaluate(()=>window.restore());assert.equal((await p.evaluate(()=>window.info())).status,'performed');
 for(let i=0;i<4&&(await p.evaluate(()=>window.info())).enemy>0;i++)await use('Strike');
 await p.waitForFunction(()=>window.info().count===6);await p.evaluate(()=>window.restore());assert.equal((await p.evaluate(()=>window.info())).count,6);
 await p.evaluate(manual=>window.nextBattle(manual),manual);await p.getByRole('button',{name:'Confront',exact:true}).tap();
 const initial=await p.evaluate(()=>window.info());await use('Scout’s mark','mastered');const bonus=await p.evaluate(()=>window.info());assert.equal(bonus.combo,initial.combo+1);assert.equal(bonus.status,'bonus');
 await use('Scout’s mark');const repeat=await p.evaluate(()=>window.info());assert.equal(repeat.combo,bonus.combo);
 await p.evaluate(()=>window.restore());assert.deepEqual(await p.evaluate(()=>window.info()),repeat);
 assert.deepEqual(errs,[]);console.log('PASS real profession technique, mastery, once-only combo, actual enemy/sounds/save',width,height,manual?'tactical':'auto');await p.close();
 }
}finally{await browser.close();}
