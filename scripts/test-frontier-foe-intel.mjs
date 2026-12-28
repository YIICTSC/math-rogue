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
 let s=startAdventure({...defaultCharacter(),name:'Aoi',calling:'scout',deathRule:'return-town'},'guardian-proof-'+biome+'-'+seed);
 if(${process.env.TEMPER_PROOF==='1'}) {
  const id=s.equipment.weapon, prior=s.gear.find(g=>g.id===id).power;
  s.goods.ore=5;s.goods.timber=2;
  const revision=s.revision;s=play(s,{type:'temper-gear',id,choice:'reinforce',revision});
  if(s.gear.find(g=>g.id===id).power!==prior+1||s.gear.find(g=>g.id===id).tempered!=='reinforced')throw Error('weapon temper');
 }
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
 return {intel:b?foeIntel(state,0,b.tactics?fieldFloor(state):undefined):null,turn:b?.turn,light:state.delve?.light,focus:state.focus,inspiration:state.inspiration,proof:b?.guardianCountered,trophies:state.journey.guardianTrophies??{},equipped:state.journey.guardianRelic??null,relic:state.journey.relic,journal:state.journal[0]?.text,
  research:state.journey.combatResearch??{},battleResearch:b?.research,template:e?.template,art:e?creatureArt(FOES[e.template]):null,rec,cell:state.delve?.cell,foeCell:b?.tactics?.cells[0]};
};
window.seedNext=()=>{state.rng=rngFor(20);};
window.temperDamage=()=>{
 const base=structuredClone(state),reinforced=structuredClone(state),gear=base.gear.find(g=>g.id===base.equipment.weapon);
 if(gear.tempered!=='reinforced')throw Error('missing upgrade');
 gear.power--;delete gear.tempered;
 base.rng=reinforced.rng=rngFor(20);
 const priorEvents=[],nextEvents=[],action={type:'combat',move:'strike',target:0};
 play(base,action,priorEvents);play(reinforced,action,nextEvents);
 const hit=events=>-events.find(e=>e.to.side==='foe'&&e.outcome==='hit')?.hp;
 if(!Number.isFinite(hit(priorEvents))||hit(nextEvents)<hit(priorEvents))throw Error('power failed to change damage');
 return [hit(priorEvents),hit(nextEvents)];
};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.collection=()=>{collection=true;cue=null;render();};
function rngFor(n){for(let rng=0;rng<10000;rng++)if(1+nextRandom({rng},20)===n)return rng;throw Error('seed');}



window.model=manual=>{
 let s=closeGap(play(setup('ember',manual),{type:'feature',verb:'confront'}));
 const b=s.delve.encounter,e=b.enemies[0],floor=b.tactics?fieldFloor(s):undefined;
 const a=foeIntel(s,0,floor);if(a.next!==undefined||a.marked!==0)throw Error('early intel');
 e.known=true;e.markedUntil=b.turn+2;e.pinnedUntil=b.turn+1;e.stagger=true;
 const before=JSON.stringify(s),v=foeIntel(s,0,floor);
 if(v.next!==FOES[e.template].pattern[b.turn%FOES[e.template].pattern.length]||v.marked!==3||v.pinned!==(manual?2:0)||!v.stagger||v.intent!==foeIntent(b,e)||JSON.stringify(s)!==before)throw Error('simultaneous state projection');
 b.turn+=3;e.stagger=false;const after=foeIntel(s,0,floor);if(after.marked||after.pinned||after.stagger)throw Error('expired state');
 if(manual){const far=[...floor.open].find(c=>!glancingSight(floor,s.delve.cell,c,6));if(far!==undefined){b.tactics.cells[0]=far;if(foeIntel(s,0,floor)!==null)throw Error('hidden intelligence leaked');}}
 return true;
}
window.reset(false);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 let checked=false;
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.COMBAT_VIEWPORT||w===Number(process.env.COMBAT_VIEWPORT)))for(const manual of [false,true]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(15000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
 await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));await p.addScriptTag({content:outputFiles[0].text});
 if(!checked){assert(await p.evaluate(()=>window.model(false)&&window.model(true)));checked=true;}
 await p.evaluate(manual=>window.reset(manual),manual);
 await p.getByRole('button',{name:'Confront',exact:true}).tap();
 const board=p.locator('[data-quarter-combat="'+(manual?'tactical':'automatic')+'"]');await board.waitFor();
 if(!manual)await p.getByRole('button',{name:'Pause',exact:true}).tap();
 const hud=p.locator('[data-foe-intel="0"]');await hud.waitFor();assert.equal(await hud.getAttribute('data-next-intent'),null);
 const prior=await p.evaluate(()=>window.info());assert.equal(await hud.getAttribute('data-current-intent'),prior.intel.intent);
 await p.evaluate(()=>window.seedNext());
 await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();await p.getByRole('button',{name:'Use · Read weakness',exact:true}).tap();
 await p.waitForFunction(()=>!!window.info().intel?.next);
 await p.waitForFunction(()=>window.sounds.length>=window.actions.flatMap(x=>x.plan).length);
 const known=await p.evaluate(()=>window.info());await p.waitForFunction(n=>document.querySelector('[data-foe-intel="0"]')?.dataset.nextIntent===n,known.intel.next);
 assert.equal(await hud.getAttribute('data-current-intent'),known.intel.intent);
 await p.evaluate(()=>window.seedNext());await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();await p.getByRole('button',{name:'Use · Scout’s mark',exact:true}).tap();
 await p.waitForFunction(()=>window.info().intel?.marked>0);
 await p.waitForFunction(()=>window.sounds.length>=window.actions.flatMap(x=>x.plan).length);
 const marked=await p.evaluate(()=>window.info());assert.equal(marked.intel.marked,3);
 await p.waitForFunction(n=>document.querySelector('[data-foe-intel="0"]')?.dataset.marked===String(n),3);
 assert.equal(await hud.getAttribute('data-current-intent'),marked.intel.intent);
 assert.equal(await hud.getAttribute('data-next-intent'),marked.intel.next);
 assert.equal(await hud.locator('[data-intel-status="marked"]').count(),1);
 const rect=await board.boundingBox(); // Original Ember guardian tactical stage at 568×320 is 52.90625px high. Preserve that established board (guardian proof uses >50).
 assert(rect.width>100&&rect.height>(width===568&&manual?50:55),JSON.stringify(rect));
 if(width===568&&manual)assert(rect.height>=52.8,'short guardian board must not shrink below measured original');
 await p.evaluate(()=>window.restore());await p.waitForFunction(()=>window.info().intel?.marked===3);
 await p.getByRole('button',{name:'Battle options',exact:true}).tap();
 const card=p.locator('[data-foe-intel-card="0"]');await card.waitFor();
 assert.equal(await card.locator('[data-foe-intel="0"]').getAttribute('data-marked'),'3');
 assert.equal(await card.locator('[data-foe-intel="0"]').getAttribute('data-next-intent'),marked.intel.next);
 assert((await card.locator('img').getAttribute('src')).endsWith('/'+marked.art+'.webp'));await card.locator('img').evaluate(i=>i.decode());
 assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.languageForProof(true));await card.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/foe-intel-panel-'+(manual?'manual':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));}
 await p.keyboard.press('Escape');if(await card.isVisible())await p.getByRole('button',{name:'Close',exact:true}).tap();
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.languageForProof(true));await p.waitForTimeout(40);await p.screenshot({path:process.env.SHOTS+'/foe-intel-hud-'+(manual?'manual':'auto')+'-'+width+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.languageForProof(false));}
 if(process.env.TEMPER_PROOF==='1'){
  const damage=await p.evaluate(()=>window.temperDamage());
  assert(damage[1]>damage[0],JSON.stringify(damage));
  console.log('PASS actual weapon power benefit',width,height,manual?'tactical':'auto',damage);
 }
 await p.evaluate(()=>window.seedNext());await p.getByRole('button',{name:'Combat techniques',exact:true}).tap();await p.getByRole('button',{name:'Use · Strike',exact:true}).tap();
 await p.waitForFunction(()=>window.info().intel?.marked===0||!window.info().intel);
 const actions=await p.evaluate(()=>window.actions);const attack=actions.at(-1);
 assert(attack.events.some(e=>e.to.side==='foe'&&e.outcome==='hit'));
 const expect=actions.flatMap(x=>x.plan.map(a=>a.sound));await p.waitForFunction(n=>window.sounds.length>=n,expect.length);
 assert.deepEqual(await p.evaluate(()=>window.sounds),expect);
 assert.deepEqual(errs,[]);console.log('PASS actual study, next intent, mark duration, save and consumption',width,height,manual?'tactical':'auto');await p.close();
 }
}finally{await browser.close();}
