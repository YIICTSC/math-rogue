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
import {partyPositions} from './fieldTactics';
import {rescueStatus,rescueHp,RESCUE_FOCUS} from './companionRescue';
import {guardianProfile,guardianPattern,guardianSignature} from './guardianSignatures';
import {guardianTrophyActive,GUARDIAN_TROPHIES} from './guardianTrophies';
import {ROUTES} from './journeyContent';
import {townAt,addressKey,neighbor,SIDE,residentsAt} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false,collection=false;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);
audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
function App(){useBattleSound(cue);
 React.useEffect(()=>{
  if(!cue)return;
  const revision=cue.revision;
  const timer=setTimeout(()=>{if(cue?.revision===revision){cue=null;render();}},cue.duration);
  return ()=>clearTimeout(timer);
 },[cue?.revision]);
 return collection||!state.delve?<JourneyCollection s={state} t={t} send={send}/>:
 <DelveView state={cue?.ending??state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
const render=()=>root.render(<App/>);
function beforeWarden(biome,manual,seed){
 let s=startAdventure({...defaultCharacter(),name:'Aoi',calling:'scout',deathRule:'return-town'},'guardian-proof-'+biome+'-'+seed);
 const sites=Array.from({length:81},(_,i)=>({world:s.location.world,x:i%9-4,y:Math.floor(i/9)-4})).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));
 const site=sites.find(a=>townAt(a).biome===biome);if(!site)return null;s.location=site;s.knownTowns[addressKey(site)]=site;
 const local=residentsAt(site).find(r=>r.role==='smith'||r.role==='keeper')??residentsAt(site)[0];
 s.friends[local.id]={resident:local,trust:6,offeredDay:0,visitedDay:0};s.followers=[local.id];
 s.frontier.rules.tactical=manual;s.frontier.rules.weather=false;
 s=play(s,{type:'enter'});const floor=fieldFloor(s),record=recordFor(s,1),target=floor.seal;
 record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==target);
 const route=pathTo(pathsFrom(s.delve.cell,i=>floor.open.has(i)),s.delve.cell,target);
 for(const step of route){s.delve.light=MAX_LIGHT;s.delve.threat=0;s=play(s,{type:'move',direction:'forward',target:step});}
 if(s.delve.cell!==target||s.delve.encounter)return null;
 const probe=play(s,{type:'feature',verb:'confront'}),b=probe.delve?.encounter;
 if(!b?.guardian||b.enemies[0].template!==regionalWardenIndex(biome)||manual&&[...fieldFloor(probe).open].filter(i=>i!==probe.delve.cell&&glancingSight(fieldFloor(probe),probe.delve.cell,i,1)).length<2)return null;

 s.delve.light=MAX_LIGHT;return s;
}
function setup(biome,manual){
 for(let seed=0;seed<256;seed++){const s=beforeWarden(biome,manual,seed);if(s)return s;}
 throw Error('no natural regional guardian path '+biome);
}
function closeGap(s){
 const b=s.delve?.encounter;if(b?.tactics){
  const floor=fieldFloor(s),cell=s.delve.cell;
  const near=[...floor.open].filter(i=>i!==cell&&glancingSight(floor,cell,i,1));
  if(near.length<2)throw Error('fixture requires two adjacent tiles');
  b.tactics.cells[0]=near[0];b.tactics.party={[s.followers[0]]:near[1]};
 }
 return s;
}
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
 state=closeGap(play(setup('ember',manual),{type:'feature',verb:'confront'}));cue=null;
 const id=state.followers[0],b=state.delve.encounter;
 b.allies[0].hp=1; // A companion barely survived the previous exchange; actual guard action below causes the fall.
 state.hp=maxHp(state);state.focus=maxFocus(state);
 let ko=false;
 for(let turn=0;turn<4&&!ko;turn++){
  const action={type:'combat',move:'guard',target:0};
  for(let rng=0;rng<1000;rng++){
   const probe=structuredClone(state);probe.rng=rng;const ev=[],next=play(probe,action,ev);
   if(next.delve?.encounter?.allies[0].hp===0&&ev.some(e=>e.to.side==='party'&&e.to.id===id&&e.hp<0)){
    state=next;ko=true;break;
   }
  }
  if(!ko){state=play(state,action);if(!state.delve?.encounter)throw Error('premature battle end');}
 }
 if(!ko||rescueStatus(state,id)!=='ready')throw Error('no genuine knockout '+rescueStatus(state,id));
 state.focus=maxFocus(state);state.hp=maxHp(state);
 // Find a deterministic next response with survivor so the loaded state can demonstrate persistence.
 let seeded=false;for(let rng=0;rng<2000;rng++){
  const probe=structuredClone(state);probe.rng=rng;const next=play(probe,{type:'rescue-companion',id,revision:probe.revision});
  if(next.delve?.encounter?.allies[0].hp>0){state.rng=rng;seeded=true;break;}
 }
 if(!seeded)throw Error('no safe deterministic rescue response');
 collection=false;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.info=()=>{
 const b=state.delve.encounter,id=state.followers[0],ally=b.allies[0];
 return {id,hp:ally.hp,max:ally.max,focus:state.focus,turn:b.turn,used:b.rescueUsed??false,status:rescueStatus(state,id),art:creatureArt(FOES[b.enemies[0].template])};
};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.model=()=>{
 const a=state,id=a.followers[0],b=a.delve.encounter,ally=b.allies[0],act={type:'rescue-companion',id,revision:a.revision};
 const old=JSON.stringify(a),events=[],next=play(a,act,events);
 if(JSON.stringify(a)!==old||next===a||next.focus!==a.focus-RESCUE_FOCUS||next.delve.encounter.turn!==b.turn+1||
   !next.delve.encounter.rescueUsed||events[0]?.hp!==rescueHp(ally)||events[0]?.art!=='heal'||events[0]?.to.id!==id||
   events.some(e=>e.from.side==='party'&&e.from.id===id))throw Error('rescue model/cue');
 if(play(next,{...act,revision:next.revision})!==next||play(a,{...act,revision:a.revision-1})!==a)throw Error('stale/repeat');
 const repeat=structuredClone(next);repeat.delve.encounter.allies[0].hp=0;if(rescueStatus(repeat,id)!=='used'||play(repeat,{...act,revision:repeat.revision})!==repeat)throw Error('second rescue');
 const poor=structuredClone(a);poor.focus=2;if(play(poor,act)!==poor)throw Error('focus gate');
 const living=structuredClone(a);living.delve.encounter.allies[0].hp=1;if(play(living,act)!==living)throw Error('alive gate');
 if(b.tactics){
  const overlap=structuredClone(a);overlap.delve.encounter.tactics.party[id]=a.delve.cell;
  if(rescueStatus(overlap,id)!=='position'||play(overlap,act)!==overlap)throw Error('overlap rescue');
  const floor=fieldFloor(a),far=[...floor.open].find(c=>!glancingSight(floor,a.delve.cell,c,2));
  if(far!==undefined){const remote=structuredClone(a);remote.delve.encounter.tactics.party[id]=far;if(play(remote,act)!==remote)throw Error('range rescue');}
 }
 return true;
};
window.reset(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]])for(const manual of [false,true]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(15000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
 await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));await p.addScriptTag({content:outputFiles[0].text});
 await p.evaluate(manual=>window.reset(manual),manual);assert(await p.evaluate(()=>window.model()));
 const before=await p.evaluate(()=>window.info());
 assert.equal(before.hp,0);assert.equal(before.status,'ready');
 const actor=p.locator('[data-quarter-art="'+before.art+'"] img').first();await actor.waitFor();await actor.evaluate(img=>img.decode());
 await p.getByRole('button',{name:'Battle options',exact:true}).tap();
 const rescue=p.locator('[data-rescue-id]');await rescue.waitFor();assert(await rescue.isEnabled());
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.languageForProof(true));await rescue.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/rescue-before-'+width+'-'+manual+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));}
 await rescue.tap();await p.waitForFunction(()=>window.info().used);
 const after=await p.evaluate(()=>window.info());assert(after.hp>0);assert.equal(after.focus,before.focus-3);assert.equal(after.turn,before.turn+1);
 const actions=await p.evaluate(()=>window.actions),last=actions.at(-1);assert(last.events[0].art==='heal'&&last.events[0].to.id===before.id);
 assert(last.events[0].hp===Math.ceil(before.max/3));const sounds=actions.flatMap(x=>x.plan.map(a=>a.sound));assert(sounds.includes('heal'));await p.waitForFunction(n=>window.sounds.length>=n,sounds.length);assert.deepEqual(await p.evaluate(()=>window.sounds),sounds);
 await p.evaluate(()=>window.restore());assert.deepEqual(await p.evaluate(()=>window.info()),after);
 await p.keyboard.press('Escape');
 if(await p.locator('[data-rescue-used="true"]').isVisible())await p.getByRole('button',{name:'Close',exact:true}).first().tap();
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(100);await p.screenshot({path:process.env.SHOTS+'/rescue-after-'+width+'-'+manual+'.jpg',type:'jpeg',quality:82});}
 assert.deepEqual(errs,[]);console.log('PASS real companion knockout, once-per-fight rescue, focus/turn/HP, actual enemy and audio, save',width,height,manual?'tactical':'auto');await p.close();
 }
}finally{await browser.close();}
