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
import {townAt,addressKey,neighbor} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false,collection=false;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);
audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
function App(){useBattleSound(cue);return collection||!state.delve?<JourneyCollection s={state} t={t} send={send}/>:
 <DelveView state={cue?.ending??state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} showStats={noop}/>;}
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
 if(manual&&biome==='coast'&&!enemyCanHit(b,0,'drain',probe.delve.cell,fieldFloor(probe)))return null;
 s.delve.light=MAX_LIGHT;return s;
}
function setup(biome,manual){
 for(let seed=0;seed<256;seed++){const s=beforeWarden(biome,manual,seed);if(s)return s;}
 throw Error('no natural regional guardian path '+biome);
}
function send(action){
 const prior=state,events=[],next=play(state,action,events);if(next===state)return false;
 state=next;const timing=battleTiming(events);
 cue=events.length?{revision:next.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 if(cue)window.actions.push({revision:cue.revision,events,plan:battleSoundPlan(cue).sort((a,b)=>a.delay-b.delay||a.index-b.index),duration:cue.duration});
 if(saveAdventure(next,prior.revision)!=='saved')throw Error('guardian save');
 render();if(cue){const rev=cue.revision;setTimeout(()=>{if(cue?.revision===rev){cue=null;render();}},timing.duration);}
 return true;
}
window.reset=manual=>{
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 state=setup('coast',manual);state.journey.expeditions[ROUTES.find(r=>r.biome==='coast').id]={clears:1,best:1};state.journey.relic='coast';cue=null;collection=false;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.info=()=>{
 const b=state.delve?.encounter,e=b?.enemies[0],rec=e?state.journey.bestiary[e.template]:null;
 return {turn:b?.turn,light:state.delve?.light,focus:state.focus,inspiration:state.inspiration,proof:b?.guardianCountered,trophies:state.journey.guardianTrophies??{},equipped:state.journey.guardianRelic??null,relic:state.journey.relic,journal:state.journal[0]?.text,
  template:e?.template,art:e?creatureArt(FOES[e.template]):null,rec,cell:state.delve?.cell,foeCell:b?.tactics?.cells[0]};
};
window.seedNext=(face=20)=>{state.rng=rngFor(face);};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.collection=()=>{collection=true;cue=null;render();};
function rngFor(n){for(let rng=0;rng<10000;rng++)if(1+nextRandom({rng},20)===n)return rng;throw Error('seed');}

function enterWardenFromTown(s,depth=2){
 s=play(s,{type:'enter',floor:depth});
 const floor=fieldFloor(s),record=recordFor(s,depth),target=floor.seal;
 record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==target);
 const route=pathTo(pathsFrom(s.delve.cell,i=>floor.open.has(i)),s.delve.cell,target);
 for(const step of route){s.delve.light=MAX_LIGHT;s.delve.threat=0;s=play(s,{type:'move',direction:'forward',target:step});}
 if(s.delve.cell!==target||s.delve.encounter)throw Error('second guardian route');
 s.delve.light=MAX_LIGHT;s=play(s,{type:'feature',verb:'confront'});
 if(!s.delve.encounter?.guardian)throw Error('second guardian encounter');
 return s;
}
function resolve(s,method){
 const copy=structuredClone(s);copy.rng=rngFor(20);const events=[];
 if(method==='fight'){copy.delve.encounter.enemies[0].hp=1;return play(copy,{type:'combat',move:'strike',target:0},events);}
 if(method==='bypass')return play(copy,{type:'bypass-encounter',inspiration:false,revision:copy.revision},events);
 return play(copy,{type:'combat',move:'parley',target:0},events);
}
window.proveModels=()=>{
 const rows=[],towns={};
 for(const biome of BIOME_IDS)for(const manual of [false,true]){
  const s=play(setup(biome,manual),{type:'feature',verb:'confront'}),b=s.delve.encounter,e=b.enemies[0],profile=guardianProfile(e.template);
  b.turn=FOES[e.template].pattern.indexOf(profile.intent)+1;
  if(manual){const floor=fieldFloor(s),adj=[0,1,2,3].map(i=>neighbor(s.delve.cell,i)).find(i=>floor.open.has(i));b.tactics.cells[0]=adj;b.tactics.party={};}
  s.rng=rngFor(15);s.inspiration=1;s.delve.light=MAX_LIGHT;
  const move=biome==='grove'?'strike':biome==='sky'?'quick':biome==='alpine'?'heavy':'guard';
  const counter=play(s,{type:'combat',move,target:0},[]);
  if(!counter.delve.encounter?.guardianCountered||counter.journey.guardianTrophies?.[biome])throw Error('counter cannot award prematurely '+biome);
  const early=resolve(s,'parley');if(early.delve.encounter||early.journey.guardianTrophies?.[biome])throw Error('uncountered agreement granted trophy '+biome);
  const past=structuredClone(s);past.journey.bestiary[e.template].signatureSeen=1;past.journey.bestiary[e.template].signatureCounters=1;const historyOnly=resolve(past,'parley');if(historyOnly.journey.guardianTrophies?.[biome])throw Error('prior encounter counter granted trophy '+biome);
  const skip=resolve(counter,'bypass');if(skip.delve.encounter||skip.journey.guardianTrophies?.[biome])throw Error('bypass granted trophy '+biome);
  const removed={type:'declare',statement:'Magic words',stat:'might',inspiration:false};
  if(play(counter,removed)!==counter)throw Error('removed free declaration still changes battle '+biome);
  if(play(counter,{type:'bypass-encounter',inspiration:false,revision:counter.revision-1})!==counter)throw Error('stale bypass allowed '+biome);
  const inspired=structuredClone(counter);inspired.rng=rngFor(20);inspired.inspiration=1;
  const won=play(inspired,{type:'bypass-encounter',inspiration:true,revision:inspired.revision},[]);
  if(won.delve.encounter||!won.journal.some(j=>j.check?.faces.length===2&&j.text[1].includes('slip past')))throw Error('inspired contextual bypass did not roll twice '+biome);
  const depleted=structuredClone(counter);depleted.inspiration=0;
  if(play(depleted,{type:'bypass-encounter',inspiration:true,revision:depleted.revision})!==depleted)throw Error('no inspiration should block inspired attempt '+biome);
  const fail=structuredClone(counter);fail.rng=rngFor(1);const failure=play(fail,{type:'bypass-encounter',inspiration:false,revision:fail.revision},[]);
  if(!failure.delve?.encounter||failure.delve.encounter.turn!==fail.delve.encounter.turn+1||failure.gold!==fail.gold||
     !failure.journal.some(j=>j.check?.faces[0]===1&&j.text[1].includes('detected')))throw Error('failed bypass must consume enemy turn without reward '+biome);
  const retreat=structuredClone(counter);retreat.rng=rngFor(20);const escaped=play(retreat,{type:'combat',move:'retreat',target:0},[]);
  if(escaped.delve.encounter||escaped.journey.guardianTrophies?.[biome])throw Error('retreat granted trophy '+biome);
  const method=manual?'fight':'parley',cleared=resolve(counter,method),proof=cleared.journey.guardianTrophies?.[biome];
  if(cleared.delve.encounter||!proof||proof.template!==e.template||proof.method!==method||cleared.journey.guardianRelic)throw Error('resolution not awarded '+biome+' '+method);
  const duplicate=structuredClone(counter);duplicate.journey.guardianTrophies=structuredClone(cleared.journey.guardianTrophies);duplicate.journey.bestiary[e.template]=structuredClone(cleared.journey.bestiary[e.template]);
  const again=resolve(duplicate,method);
  if(JSON.stringify(again.journey.guardianTrophies)!==JSON.stringify(cleared.journey.guardianTrophies))throw Error('duplicate trophy '+biome);
  if(play(counter,{type:'equip-guardian-relic',biome})!==counter)throw Error('equipping during encounter allowed');
  let town=play(cleared,{type:'leave-delve'});town.journey.expeditions[ROUTES.find(r=>r.biome===biome).id]={clears:1,best:1};
  const old=play(town,{type:'equip-relic',biome}),worn=play(old,{type:'equip-guardian-relic',biome});
  if(!guardianTrophyActive(worn,biome)||worn.journey.relic!==null)throw Error('shared slot not respected '+biome);
  const locked=BIOME_IDS.find(i=>i!==biome);if(play(worn,{type:'equip-guardian-relic',biome:locked})!==worn)throw Error('locked seal equipped');
  const normal=play(worn,{type:'equip-relic',biome});if(normal.journey.guardianRelic!==null||normal.journey.relic!==biome)throw Error('expedition relic did not replace seal');
  if(!manual)towns[biome]=worn;
  rows.push({biome,manual,method,template:e.template});
 }
 // Carry each legitimately earned and equipped seal into the second real
 // regional guardian encounter, contrast identical RNG and conditions with
 // no seal. All six passive effects are checked against the actual engine.
 for(const biome of BIOME_IDS){
  const equipped=structuredClone(towns[biome]);equipped.frontier.rules.tactical=false;
  const empty=play(equipped,{type:'equip-guardian-relic',biome:null});
  const withSeal=enterWardenFromTown(equipped),without=enterWardenFromTown(empty);
  for(const s of [withSeal,without]){
   s.rng=rngFor(15);s.lastMealAt=s.time;s.delve.light=MAX_LIGHT;s.hp=maxHp(s)-10;s.focus=2;s.xp=0;
   const b=s.delve.encounter,e=b.enemies[0];
   if(biome==='alpine'||biome==='ember')b.turn=FOES[e.template].pattern.indexOf('heavy')+1;
   if(biome==='sky')e.known=true;
   if(biome==='ember'||biome==='sky')s.focus=maxFocus(s);
  }
  const eventsA=[],eventsB=[];
  const move=biome==='academy'?'study':biome==='grove'?'parley':biome==='coast'?'strike':biome==='alpine'?'guard':biome==='ember'?'heavy':'quick';
  if(biome==='grove'){withSeal.rng=rngFor(20);without.rng=rngFor(20);}
  const a=play(withSeal,{type:'combat',move,target:0},eventsA),z=play(without,{type:'combat',move,target:0},eventsB);
  if(a===withSeal||z===without)throw Error('passive test action invalid '+biome);
  const heroDamage=events=>-events.find(e=>e.from.side==='hero'&&e.to.side==='foe'&&e.hp<0)?.hp;
  const enemyDamage=events=>-events.find(e=>e.from.side==='foe'&&e.to.side==='hero'&&e.hp<0)?.hp;
  let success;
  if(biome==='academy')success=a.focus===z.focus+1;
  if(biome==='grove')success=!a.delve.encounter&&!z.delve.encounter&&a.hp===z.hp+2;
  if(biome==='coast')success=a.delve.light===z.delve.light+1;
  if(biome==='alpine')success=enemyDamage(eventsA)===enemyDamage(eventsB)-1;
  if(biome==='ember')success=heroDamage(eventsA)>heroDamage(eventsB);
  if(biome==='sky'){
    const attackCheck=s=>s.journal.find(j=>j.check&&j.text[1].includes('damage to'))?.check;
    success=attackCheck(a)?.bonus===attackCheck(z)?.bonus+1;
    const unknownA=structuredClone(withSeal),unknownB=structuredClone(without);unknownA.delve.encounter.enemies[0].known=false;unknownB.delve.encounter.enemies[0].known=false;
    const ua=play(unknownA,{type:'combat',move,target:0},[]),ub=play(unknownB,{type:'combat',move,target:0},[]);
    if(attackCheck(ua)?.bonus!==attackCheck(ub)?.bonus)throw Error('unknown weakness seal applied');
  }
  if(!success)throw Error('passive bonus not real '+biome+' '+JSON.stringify({eventsA,eventsB,focus:[a.focus,z.focus],hp:[a.hp,z.hp],light:[a.delve?.light,z.delve?.light],checks:[a.journal[0],z.journal[0]]}));
 }
 // Legacy save compatibility and malformed trophy records/equipment stacking.
 const legacy=structuredClone(towns.coast);delete legacy.journey.guardianTrophies;delete legacy.journey.guardianRelic;
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 if(saveAdventure(legacy,null)!=='saved'||!loadAdventures()[0])throw Error('legacy trophy fields cannot load');
 const bad=structuredClone(towns.coast);bad.journey.relic='coast';
 if(saveAdventure(bad,legacy.revision)!=='unavailable')throw Error('stacked relic save accepted');
 const forged=structuredClone(towns.coast);forged.journey.guardianTrophies.coast.template=0;
 if(saveAdventure(forged,legacy.revision)!=='unavailable')throw Error('wrong guardian identity accepted');
 return rows;
};
window.reset(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 let checked=false;
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.COMBAT_VIEWPORT||w===Number(process.env.COMBAT_VIEWPORT))){
  for(const manual of [false,true]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   p.setDefaultTimeout(10000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
    const path='public'+new URL(r.request().url()).pathname;
    if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});
    return existsSync(path)?r.fulfill({path}):r.abort();
   });
   await p.goto('http://localhost/');
   for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
   await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));
   await p.addScriptTag({content:outputFiles[0].text});
   if(!checked){const models=await p.evaluate(()=>window.proveModels());assert.equal(models.length,12);assert.equal(new Set(models.map(m=>m.template)).size,6);
    console.log('PASS six actual guardian seals × fight/parley, all six equipped engine effects, no duplicate/bypass/retreat, specific normal/inspired/stale/failure checks, old saves');checked=true;}
   await p.evaluate(manual=>window.reset(manual),manual);
   await p.getByRole('button',{name:'Confront',exact:true}).tap();
   const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');await board.waitFor();
   if(!manual)await p.getByRole('button',{name:'Pause',exact:true}).tap();
   const tell=p.locator('[data-guardian-tell]');await tell.waitFor();
   assert.equal(await tell.getAttribute('data-guardian-active'),'true');
   assert.equal(await tell.getAttribute('data-guardian-current'),'drain');
   assert.equal(await tell.getAttribute('data-guardian-next'),'hex');
   const before=await p.evaluate(()=>window.info());
   const foe=board.locator('button[data-battle-foe="0"]');await foe.waitFor();
   assert.equal(await foe.getAttribute('data-guardian-signature'),'true');
   assert((await foe.locator('img').getAttribute('src')).endsWith('/'+before.art+'.webp'));await foe.locator('img').evaluate(img=>img.decode());
   if(manual)assert(await board.locator('[data-guardian-danger-cell]').count()>0,'actual threatened tiles visible');
   const rect=await board.boundingBox();assert(rect.width>100&&rect.height>50,'guardian board usable all sizes '+JSON.stringify(rect));
   assert(await tell.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'tell text fits');
   if(process.env.SHOTS&&(width===390||width===1200)){
    await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(35);
    await p.screenshot({path:process.env.SHOTS+'/guardian-'+(manual?'tactical':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});
    await p.evaluate(()=>window.languageForProof(false));
   }
   if(manual)await p.getByRole('button',{name:'Guard and counter',exact:true}).tap();
   else await p.getByRole('button',{name:'Resume combat',exact:true}).tap();
   await p.waitForFunction(()=>window.actions.length===1);
   if(!manual)await p.getByRole('button',{name:'Pause',exact:true}).tap();
   const action=await p.evaluate(()=>window.actions[0]),after=await p.evaluate(()=>window.info());
   assert.equal(after.rec.signatureSeen,1);assert.equal(after.rec.signatureCounters,1);assert.equal(after.proof,true);assert.equal(Object.keys(after.trophies).length,0);
   assert.equal(await tell.locator('[data-guardian-proof]').getAttribute('data-guardian-proof'),'ready');
   assert.equal(after.inspiration,Math.min(5,before.inspiration+1));assert.equal(after.light,before.light);
   assert(action.events.some(e=>e.art==='guard'&&e.from.side==='hero'));
   await p.waitForFunction(n=>window.sounds.length>=n,action.plan.length);await p.waitForTimeout(100);
   assert.deepEqual(await p.evaluate(()=>window.sounds),action.plan.map(a=>a.sound));

   await p.evaluate(()=>window.restore());await p.waitForFunction(()=>window.info().proof===true);
   await p.evaluate(()=>window.seedNext());
   if(manual){
     await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();
     await p.getByRole('button',{name:'Use · Parley',exact:true}).tap();
   }else{
     await p.getByRole('button',{name:'Battle options',exact:true}).tap();
     await p.getByRole('button',{name:'Parley',exact:true}).tap();
   }
   await p.waitForFunction(()=>!!window.info().trophies.coast);
   const proof=await p.evaluate(()=>window.info());assert.equal(proof.trophies.coast.template,before.template);
   assert.equal(proof.trophies.coast.method,'parley');assert.equal(proof.equipped,null);assert.equal(proof.relic,'coast');
   assert(proof.journal[1].includes('Earned Tideglass lantern seal'));
   await p.getByRole('button',{name:'Return to town',exact:true}).tap();
   const panel=p.locator('[data-guardian-trophies="1"]');await panel.waitFor();
   const card=panel.locator('[data-guardian-trophy="coast"]');assert.equal(await card.getAttribute('data-guardian-trophy-owned'),'true');
   assert((await card.locator('img').getAttribute('src')).endsWith('/'+before.art+'.webp'));await card.locator('img').evaluate(img=>img.decode());
   assert(await panel.locator('[data-guardian-trophy="grove"] button').isDisabled());
   await card.getByRole('button',{name:'Tideglass lantern seal · Equip',exact:true}).tap();
   assert.equal(await panel.locator('[data-active-guardian-relic]').getAttribute('data-active-guardian-relic'),'coast');
   assert.equal(await p.evaluate(()=>window.info().relic),null);
   const old=p.locator('[data-expedition-relic="coast"] button');await old.tap();
   assert.equal(await panel.locator('[data-active-guardian-relic]').getAttribute('data-active-guardian-relic'),'none');
   assert.equal(await p.evaluate(()=>window.info().relic),'coast');
   await card.getByRole('button',{name:'Tideglass lantern seal · Equip',exact:true}).tap();
   await p.evaluate(()=>window.restore());await p.waitForFunction(()=>window.info().equipped==='coast');
   assert.equal(await p.evaluate(()=>window.info().relic),null);
   assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'trophy card fits');
   if(process.env.SHOTS&&(width===390||width===1200)){
     await p.evaluate(()=>window.languageForProof(true));await card.scrollIntoViewIfNeeded();
     await p.screenshot({path:process.env.SHOTS+'/guardian-trophy-'+(manual?'tactical':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});
   }
   // Separate native UI replay: do not change the original trophy victory/playback.
   await p.evaluate(manual=>{window.languageForProof(false);window.reset(manual)},manual);
   await p.getByRole('button',{name:'Confront',exact:true}).tap();await board.waitFor();
   if(!manual)await p.getByRole('button',{name:'Pause',exact:true}).tap();
   await p.getByRole('button',{name:'Battle options',exact:true}).tap();
   const bypass=p.locator('[data-encounter-bypass]');await bypass.waitFor();
   assert.equal(await p.getByRole('button',{name:/^Declare(?: an action)?$/}).count(),0);
   assert.equal(await p.getByRole('dialog').locator('textarea').count(),0);
   assert.match(await bypass.locator('[data-bypass-check]').textContent(), /DC \d+.*Finesse/);
   const normalBypass=bypass.locator('[data-bypass-normal]');
   await normalBypass.scrollIntoViewIfNeeded();
   assert(await normalBypass.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>20&&r.height>20&&r.x>=0&&r.x+r.width<=innerWidth+1&&r.y>=0&&r.y+r.height<=innerHeight+1}),'context action fits the viewport');
   if(process.env.SHOTS){
     await p.evaluate(()=>window.languageForProof(true));await normalBypass.scrollIntoViewIfNeeded();
     await p.screenshot({path:process.env.SHOTS+'/bypass-option-'+(manual?'tactical':'auto')+'-'+width+'.jpg',type:'jpeg',quality:86});
     await p.evaluate(()=>window.languageForProof(false));
   }
   await p.evaluate(()=>window.seedNext(20));const startBypass=await p.evaluate(()=>window.info());
   const button=manual&&startBypass.inspiration>0?bypass.locator('[data-bypass-inspired]'):normalBypass;
   await button.tap();await p.waitForFunction(()=>window.info().turn===undefined);
   const resultBypass=await p.evaluate(()=>window.info());
   assert.equal(Object.keys(resultBypass.trophies).length,0);
   assert(resultBypass.journal[1].includes('slip past'));
   await p.evaluate(()=>window.restore());await p.waitForFunction(()=>window.info().turn===undefined);
   assert.equal(Object.keys((await p.evaluate(()=>window.info())).trophies).length,0);
   assert.deepEqual(errors,[]);console.log('PASS real coast counter → parley → seal; separate contextual bypass/no trophy and save',width,height,manual?'tactical':'auto');
   await p.close();
  }
 }
}finally{await browser.close();}
