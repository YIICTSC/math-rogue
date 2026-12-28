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
import {startAdventure,defaultCharacter,nextRandom,MAX_LIGHT} from './state';
import {FOES,BIOME_IDS,regionalWardenIndex,creatureArt} from './content';
import {recordFor,foeIntent} from './delve';
import {fieldFloor,pathTo,pathsFrom,glancingSight} from './frontierWorld';
import {enemyCanHit} from './fieldTactics';
import {guardianProfile,guardianPattern,guardianSignature} from './guardianSignatures';
import {townAt,addressKey,neighbor} from './world';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main')),noop=()=>{};
let state,cue=null,ja=false,collection=false,serial=0,allowAuto=true;
const t=v=>ja?v[0]:(v[1]??v[0]);
window.languageForProof=v=>{ja=v;render();};
window.sounds=[];window.actions=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);
audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
function App(){useBattleSound(cue);return collection||(!state.delve&&!cue?.ending)?<JourneyCollection s={state} t={t} send={send}/>:
 <DelveView key={serial} state={cue?.ending??state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>;}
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
 if(action.type==='auto-combat'&&!allowAuto)return false;
 const prior=state,events=[],next=play(state,action,events);if(next===state)return false;
 state=next;const timing=battleTiming(events);
 cue=events.length?{revision:next.revision,events,...timing,ending:prior.delve?.encounter&&!next.delve?.encounter?finalBattleFrame(prior,events):undefined}:null;
 if(cue)window.actions.push({revision:cue.revision,events,plan:battleSoundPlan(cue).sort((a,b)=>a.delay-b.delay||a.index-b.index),duration:cue.duration});
 if(saveAdventure(next,prior.revision)!=='saved')throw Error('guardian save');
 render();if(cue){const rev=cue.revision;setTimeout(()=>{if(cue?.revision===rev){cue=null;render();}},timing.duration);}
 return true;
}
window.reset=manual=>{
 serial++;allowAuto=true;
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 state=setup('coast',manual);cue=null;collection=false;window.actions=[];window.sounds=[];
 if(saveAdventure(state,null)!=='saved')throw Error('initial save');render();
};
window.info=()=>{
 const b=state.delve.encounter,e=b?.enemies[0],rec=e?state.journey.bestiary[e.template]:null;
 return {turn:b?.turn,light:state.delve.light,focus:state.focus,inspiration:state.inspiration,
  template:e?.template,art:e?creatureArt(FOES[e.template]):null,rec,cell:state.delve.cell,foeCell:b?.tactics?.cells[0]};
};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.protectionFixture=(manual)=>{
 window.reset(manual);allowAuto=false;
 state=play(state,{type:'feature',verb:'confront'});
 state.frontier.conditions.ward=state.time+1;
 state.delve.encounter.enemies[0].stagger=true;
 const prior=loadAdventures()[0];
 if(saveAdventure(state,prior.revision)!=='saved')throw Error('protection setup');
 cue=null;render();
};
window.recoveryFixture=(manual)=>{
 window.reset(manual);allowAuto=false;
 state=play(state,{type:'feature',verb:'confront'});state.hp=1;
 for(let rng=0;rng<10000;rng++){
  state.rng=rng;
  const next=play(state,{type:'combat',move:'guard',target:0},[]);
  if(next.defeats===state.defeats+1)break;
  if(rng===9999)throw Error('no natural threat loss');
 }
 const prior=loadAdventures()[0];
 if(saveAdventure(state,prior.revision)!=='saved')throw Error('loss setup');
 cue=null;render();
};
window.recoveryInfo=()=>({defeats:state.defeats,hp:state.hp,delve:!!state.delve,fallenAt:state.fallenAt,gold:state.gold,conditions:Object.keys(state.frontier.conditions),time:state.time});
window.collection=()=>{collection=true;cue=null;render();};
function rngFor(n){for(let rng=0;rng<10000;rng++)if(1+nextRandom({rng},20)===n)return rng;throw Error('seed');}
window.proveModels=()=>{
 const rows=[];
 for(const biome of BIOME_IDS)for(const manual of [false,true]){
  let s=play(setup(biome,manual),{type:'feature',verb:'confront'});
  const b=s.delve.encounter,e=b.enemies[0],profile=guardianProfile(e.template),pattern=FOES[e.template].pattern;
  // Real regional encounter, snap to first signature and place the actual warden
  // adjacent on an open tile for controlled range/attack comparison.
  b.turn=pattern.indexOf(profile.intent)+1;
  if(manual){const floor=fieldFloor(s),adj=[0,1,2,3].map(i=>neighbor(s.delve.cell,i)).find(i=>floor.open.has(i));b.tactics.cells[0]=adj;b.tactics.party={};}
  s.rng=rngFor(15);s.inspiration=1;s.delve.light=MAX_LIGHT;
  const clone=structuredClone(s),events=[];
  const move=biome==='grove'?'strike':biome==='sky'?'quick':biome==='alpine'?'heavy':'guard';
  const next=play(s,{type:'combat',move,target:0},events),rec=next.journey.bestiary[e.template];
  if(next===s||!next.delve?.encounter||rec.signatureSeen!==1||rec.signatureCounters!==1||next.inspiration!==2)
   throw Error('counter failed '+biome+' manual='+manual+' '+JSON.stringify({move,rec,events,turn:next.delve?.encounter?.turn,focus:next.focus}));
  if(biome==='coast'&&next.delve.light!==s.delve.light)throw Error('guarded tide lost lamp');
  if((biome==='grove'||biome==='sky'||biome==='alpine')&&events.some(v=>v.from.side==='foe'&&v.art==='heal'))throw Error('signature not interrupted');
  if((biome==='grove'||biome==='sky'||biome==='alpine')&&!events.some(v=>v.from.side==='hero'&&v.to.side==='foe'&&v.hp<0))throw Error('fixture lacked actual strike');
  // A repeated counter on the same guardian is recorded but cannot farm inspiration.
  const repeat=structuredClone(s);repeat.journey.bestiary[e.template]=structuredClone(rec);repeat.inspiration=2;
  const again=play(repeat,{type:'combat',move,target:0},[]);
  if(again.journey.bestiary[e.template].signatureCounters!==2||again.inspiration!==2)throw Error('reward repeated '+biome);
  // No signature record on a different authored intent.
  const quiet=structuredClone(s);
  quiet.delve.encounter.turn=pattern.findIndex(i=>i!==profile.intent)+1;
  const ordinary=play(quiet,{type:'combat',move:'guard',target:0},[]);
  if(ordinary.journey.bestiary[e.template].signatureSeen!==undefined)throw Error('ordinary intent falsely recorded');
  if(biome==='coast'&&!manual){
   const raw=structuredClone(clone);raw.rng=rngFor(10);
   const unguarded=play(raw,{type:'combat',move:'strike',target:0},[]);
   if(unguarded.delve.light!==raw.delve.light-3||unguarded.journey.bestiary[e.template].signatureCounters)throw Error('unguarded tide still needs real counter');
  }
  rows.push({biome,manual,move,template:e.template,signature:profile.intent,seen:rec.signatureSeen,counters:rec.signatureCounters});
 }
 // Explicit non-counters remain dangerous, and the forge signature alone
 // waits when all party members are outside its actual range.
 const grove=play(setup('grove',false),{type:'feature',verb:'confront'}),ge=grove.delve.encounter.enemies[0];
 ge.hp=ge.max-10;const healEvents=[],healed=play(grove,{type:'combat',move:'guard',target:0},healEvents);
 if(!healEvents.some(e=>e.art==='heal'&&e.from.side==='foe'&&e.hp>0)||healed.journey.bestiary[ge.template].signatureCounters)throw Error('uncountered root renewal did not heal');
 const forge=play(setup('ember',true),{type:'feature',verb:'confront'}),fb=forge.delve.encounter;
 if(enemyCanHit(fb,0,'heavy',forge.delve.cell,fieldFloor(forge)))throw Error('forge outside-range fixture');
 const oldFoeCell=fb.tactics.cells[0],forgeEvents=[],escaped=play(forge,{type:'combat',move:'guard',target:0},forgeEvents);
 if(escaped.delve.encounter.tactics.cells[0]!==oldFoeCell||forgeEvents.some(e=>e.from.side==='foe')||escaped.journey.bestiary[fb.enemies[0].template].signatureCounters!==1)throw Error('forge signature did not dissipate outside range');
 const sky=play(setup('sky',false),{type:'feature',verb:'confront'}),se=sky.delve.encounter.enemies[0];sky.rng=rngFor(10);
 const hexed=play(sky,{type:'combat',move:'strike',target:0},[]);
 if(hexed.focus!==sky.focus-2||hexed.journey.bestiary[se.template].signatureCounters)throw Error('unguarded astral hex not preserved');
 // Optional legacy fields are not required; malformed counter > seen must fail.
 const legacy=play(setup('coast',false),{type:'feature',verb:'confront'});
 const key=legacy.delve.encounter.enemies[0].template;
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');
 if(saveAdventure(legacy,null)!=='saved'||!loadAdventures()[0])throw Error('legacy counters cannot load');
 const bad=structuredClone(legacy);bad.journey.bestiary[key].signatureSeen=1;bad.journey.bestiary[key].signatureCounters=2;
 if(saveAdventure(bad,legacy.revision)!=='unavailable')throw Error('invalid signature counts accepted');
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
   p.setDefaultTimeout(25000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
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
    console.log('PASS six regional guardian signatures × auto/tactical, controls and one-time rewards');checked=true;}
   await p.evaluate(manual=>window.reset(manual),manual);
   await p.getByRole('button',{name:'Confront',exact:true}).tap();
   const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');await board.waitFor();
   if(!manual)await p.getByRole('button',{name:'Pause',exact:true}).tap();
   const tell=p.locator('[data-guardian-tell]');await tell.waitFor();
   assert.equal(await tell.getAttribute('data-guardian-active'),'true');
   assert.equal(await tell.getAttribute('data-guardian-current'),'drain');
   assert.equal(await tell.getAttribute('data-guardian-next'),'hex');
   assert.equal(await tell.locator('[data-guardian-urgent]').innerText(),'Guard or study');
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
   assert.equal(after.rec.signatureSeen,1);assert.equal(after.rec.signatureCounters,1);
   assert.equal(after.inspiration,Math.min(5,before.inspiration+1));assert.equal(after.light,before.light);
   assert(action.events.some(e=>e.art==='guard'&&e.from.side==='hero'));
   await p.waitForFunction(n=>window.sounds.length>=n,action.plan.length);await p.waitForTimeout(100);
   assert.deepEqual(await p.evaluate(()=>window.sounds),action.plan.map(a=>a.sound));
   await p.evaluate(()=>window.restore());await p.waitForFunction(n=>window.info().rec.signatureCounters===n,1);
   if(process.env.SHOTS&&manual&&width===390){await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(30);await p.screenshot({path:process.env.SHOTS+'/guardian-counter-390.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));}
   await p.evaluate(()=>window.collection());const entry=p.locator('[data-guardian-bestiary="'+before.template+'"]');await entry.waitFor();
   assert((await entry.innerText()).includes('Counters 1'));
   if(process.env.SHOTS&&manual&&width===390){await p.evaluate(()=>window.languageForProof(true));await entry.scrollIntoViewIfNeeded();await entry.locator('xpath=..').screenshot({path:process.env.SHOTS+'/guardian-bestiary-390.jpg',type:'jpeg',quality:85});}
   await p.evaluate(manual=>window.protectionFixture(manual),manual);
   if(!manual){const pause=p.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.tap();}
   await p.locator('[data-combat-protection="ward"]').waitFor({timeout:25000});
   await p.waitForFunction(()=>document.querySelector('[data-combat-protection=ward]')?.getAttribute('aria-label')?.includes('Hero defense +2'));
   assert.equal(await tell.getAttribute('data-guardian-active'),'false');assert.equal(await tell.getAttribute('data-guardian-interrupted'),'true');
   assert.equal(await tell.locator('[data-guardian-urgent]').count(),0);
   assert.equal(await board.locator('[data-guardian-signature]').count(),0);
   assert((await p.locator('[data-combat-protection=ward]').innerText()).includes('DEF +2'));
   if(process.env.SHOTS){await p.evaluate(()=>window.languageForProof(true));await p.screenshot({path:process.env.SHOTS+'/guardian-protection-'+width+'-'+manual+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));}
   await p.getByRole('button',{name:'Guard and counter',exact:true}).tap();
   await p.waitForFunction(()=>window.actions.length===1);
   await p.locator('[data-combat-protection="ward"]').waitFor({state:'detached'});
   await p.evaluate(manual=>window.recoveryFixture(manual),manual);
   if(!manual){const pause=p.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.tap();}
   const lossBefore=await p.evaluate(()=>window.recoveryInfo());
   await p.getByRole('button',{name:'Guard and counter',exact:true}).tap();
   await p.waitForFunction(()=>window.recoveryInfo().defeats===1);
   const rescued=await p.evaluate(()=>window.recoveryInfo());
   assert(!rescued.delve&&rescued.hp>0&&rescued.fallenAt===null&&rescued.gold<lossBefore.gold&&rescued.time>lossBefore.time);
   await p.evaluate(()=>window.restore());assert.deepEqual(await p.evaluate(()=>window.recoveryInfo()),rescued);
   assert.deepEqual(errors,[]);console.log('PASS real coast guardian tell, guarded counter and reward, ward expiry, interrupted turn, actual loss/recovery, audio and save',width,height,manual?'tactical':'auto');
   await p.close();
  }
 }
}finally{await browser.close();}
