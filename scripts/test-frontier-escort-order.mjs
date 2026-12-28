import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PeoplePanel} from './Town';
import DelveView from './Delve.tsx';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure,maxHp,maxFocus} from './state';
import {residentRoutine,residentsAt,floorKey,SIDE} from './world';
import {FOES} from './content';
import {formParty,companionTurn,interceptHeroAttack} from './party';
import {fieldFloor,neighbors} from './frontierWorld';
import {rescueCompanion,RESCUE_FOCUS} from './companionRescue';
import {saveAdventure,loadAdventures} from './save';
import {battleTiming} from './battleFeedback';
import {ESCORT_HINT} from './frontierContent';
const root=createRoot(document.querySelector('main')),noop=()=>{};
const check=(value,message)=>{if(!value)throw Error(message);};
let state,cue=null,locale=1,actions=[];
const t=v=>v[locale]??v[0];
let models=0;
const message=s=>s.journal.filter(entry=>entry.text[1]?.includes('intercepts the attack aimed at the hero!'));
const command=(s,order,id=s.followers[0])=>play(s,{type:'field',operation:{kind:'order',id,order}});
function town(){
 let s=startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1',calling:'scout'},'escort-order-proof');
 const member=residentsAt(s.location).find(r=>r.role==='reader'&&residentRoutine(r,s.time).present)??residentsAt(s.location).find(r=>residentRoutine(r,s.time).present);
 check(member,'real resident present');
 s.friends[member.id]={resident:member,trust:6,visitedDay:0,offeredDay:0};
 // A known bond is fixture setup; the ordinary legal recruit reducer must accept.
 s=play(s,{type:'social',id:member.id,verb:'recruit'});
 check(s.followers.includes(member.id),'recruited local resident');
 return s;
}
let lane=[1,2,3,4,5,6].map(x=>4*SIDE+x);
const hex=FOES.findIndex(v=>v.pattern.includes('hex')),melee=FOES.findIndex(v=>v.pattern.includes('strike'));
function encounter(s,manual,kind='both'){
 s=structuredClone(s);s.frontier.rules.tactical=manual;s.frontier.rules.weather=false;
 s=play(s,{type:'enter'});
 check(s.delve,'real enter');
 const generated=fieldFloor(s);
 lane=Array.from({length:SIDE-2},(_,row)=>[1,2,3,4,5,6].map(x=>(row+1)*SIDE+x)).find(line=>line.every(cell=>!['runes','guardian'].includes(generated.features[cell])))??lane;
 const d=s.delve,id=s.followers[0],hero=kind==='move'?lane[2]:lane[1],escort=lane[0];
 const cells=kind==='both'?[lane[2],lane[3]]:kind==='out'?[lane[2]]:[lane[4]];
 // A controlled known-floor encounter fixture provides exact reach and RNG
 // comparisons; damage/actions/saves below are the real game reducer.
 s.frontier.alterations[floorKey(s.location,d.floor)]={dug:lane,patches:{}};
 d.cell=hero;d.previous=null;d.light=12;d.threat=0;
 s.hp=maxHp(s);s.focus=maxFocus(s);s.lastMealAt=s.time;
 const template=kind==='out'?melee:hex;
 const enemies=cells.map(()=>({template,pattern:FOES[template].pattern.indexOf(kind==='out'?'strike':'hex'),hp:40,max:40,power:8,known:true,stagger:false}));
 d.encounter={guardian:false,bound:false,cell:hero,turn:1,enemies,allies:formParty(s),combo:0,guard:false,surprise:false,...(manual?{tactics:{cells,aim:null,party:{[id]:escort}}}:{})};
 check(!manual||lane.every(cell=>fieldFloor(s).open.has(cell)),'board legal');
 return s;
}
const guard={type:'combat',move:'guard',target:0};
function hits(s,event){return event.filter(e=>e.from.side==='foe'&&(e.hp??0)<0);}
function seek(s,predicate){
 for(let seed=0;seed<1000;seed++){
  const copy=structuredClone(s);copy.rng=(seed*2654435761)>>>0;
  const events=[],next=play(copy,guard,events);
  if(next!==copy&&next.delve?.encounter&&predicate(copy,next,events))return copy;
 }
 throw Error('no deterministic encounter trace');
}
function model(){
 const fresh=town(),id=fresh.followers[0],original=JSON.stringify(fresh);
 let set=command(fresh,'escort');
 check(set!==fresh&&set.frontier.orders[id]==='escort'&&set.time===fresh.time&&set.gold===fresh.gold&&JSON.stringify(fresh)===original,'legal no-cost order in town');
 check(command(set,'invalid')===set&&command(set,'escort','unknown')===set,'invalid order gates');
 const originalRoutine=residentRoutine(set.friends[id].resident,set.time);
 check(JSON.stringify(originalRoutine)===JSON.stringify(residentRoutine(fresh.friends[id].resident,fresh.time)),'daily schedule unaffected');
 check(command(set,null).frontier.orders[id]===undefined,'return to unchanged automatic');
 const dismissed=play(set,{type:'social',id,verb:'dismiss'});
 check(!dismissed.followers.includes(id)&&dismissed.frontier.orders[id]===undefined,'dismiss clears role');
 // Each escort pays its own action. A failed reach check does not spend the
 // next legal interception; a successful one cannot be repeated or saved.
 const second=residentsAt(set.location).find(r=>r.id!==id&&residentRoutine(r,set.time).present);
 check(second,'second resident');
 const pair=structuredClone(set);pair.friends[second.id]={resident:second,trust:6,visitedDay:0,offeredDay:0};
 const pairTown=command(play(pair,{type:'social',id:second.id,verb:'recruit'}),'escort',second.id);
 const paired=encounter(pairTown,false),ready=companionTurn(paired,paired.delve.encounter);
 check(ready.size===2&&!interceptHeroAttack(paired,paired.delve.encounter,ready,()=>false)&&ready.size===2,'reach failure preserves both opportunities');
 check(interceptHeroAttack(paired,paired.delve.encounter,ready,()=>true)?.id===id&&ready.size===1,'first escort spends its only interception');
 check(interceptHeroAttack(paired,paired.delve.encounter,ready,()=>true)?.id===second.id&&ready.size===0,'second escort spends its own only interception');
 check(!interceptHeroAttack(paired,paired.delve.encounter,ready,()=>true),'no third free interception');
 for(const manual of [false,true]){
  const fixture=encounter(set,manual);
  check(command(fixture,'support')===fixture,'no in-combat reorder');
  let interceptions=0,twoAttacks=0;
  for(let seed=0;seed<60;seed++){
   const s=structuredClone(fixture);s.rng=(seed*2654435761)>>>0;const events=[],old=JSON.stringify(s),next=play(s,guard,events);
   check(JSON.stringify(s)===old&&next!==s&&next.delve.encounter.turn===2,'real immutable turn');
   check(events.some(e=>e.from.side==='party'&&e.from.id===id&&e.art==='guard'),'escort braces');
   check(!events.some(e=>e.from.side==='party'&&e.from.id===id&&e.to.side!=='party'),'no offense or healing');
   check(!next.delve.encounter.allies[0].braced,'transient brace cleared');
   const logs=message(next).length-message(s).length;
   check(logs<=1&&events.filter(e=>e.escort===true).length===logs,'one interception event and log per actual redirect');
   if(logs===1){interceptions++;check(next.journal.some(entry=>entry.text[1]?.includes('Escort:')),'visible round summary names protector');check(hits(s,events).some(e=>e.to.side==='party'&&e.to.id===id&&e.outcome==='block'),'interception is real blocked damage');}
   if(logs===1&&hits(s,events).some(e=>e.to.side==='hero'))twoAttacks++;
   models++;
  }
  check(interceptions>0&&twoAttacks>0,'a second hero-targeted attack still hits hero '+manual+' intercepts='+interceptions+' both='+twoAttacks);
  const picked=seek(fixture,(before,next,events)=>message(next).length===message(before).length+1&&next.hp<before.hp&&next.delve.encounter.allies[0].hp<before.delve.encounter.allies[0].hp);
  const auto=structuredClone(picked);delete auto.frontier.orders[id];
  const oldEvents=[],oldNext=play(auto,guard,oldEvents);
  check(oldNext!==auto&&!message(oldNext).length,'default never gains escort effect');
  let ko=structuredClone(picked);ko.delve.encounter.allies[0].hp=0;
  const ev=[],down=play(ko,guard,ev);
  check(!message(down).length&&!ev.some(e=>e.from.side==='party'),'fallen allies cannot escort');
  const rescueBase=structuredClone(ko);rescueBase.focus=maxFocus(rescueBase);const rescueEvents=[];
  const rescue=play(rescueBase,{type:'rescue-companion',id,revision:rescueBase.revision},rescueEvents);
  check(rescue!==rescueBase&&rescue.delve.encounter.rescueUsed===true&&!message(rescue).length&&!rescueEvents.some(e=>e.from.side==='party'),'rescued ally skips escort this turn');
  // The recovery remains one rescue per encounter, not a new healing system.
  const direct=structuredClone(rescueBase);check(rescueCompanion(direct,id,direct.revision)&&direct.focus===rescueBase.focus-RESCUE_FOCUS,'exact rescue point cost');
  check(rescue.focus<=rescueBase.focus-RESCUE_FOCUS,'real rescue consumes points; hex may drain more');
  if(manual){
   let away=encounter(set,true,'out'),awayEvents=[];
   away=seek(away,(_s,n,e)=>hits(_s,e).some(x=>x.to.side==='hero'));
   const unprotected=play(away,guard,awayEvents);
   check(message(unprotected).length===0&&awayEvents.some(e=>e.to.side==='hero'&&e.from.side==='foe'&&e.hp<0),'escort outside enemy range cannot intercept');
   const walk=encounter(set,true,'move'),walkEvents=[],moved=play(walk,guard,walkEvents);
   check(moved.delve.encounter.tactics.party[id]===lane[1]&&neighbors(walk.delve.encounter.tactics.party[id]).includes(lane[1]),'escort takes exactly one legal step');
   check(walkEvents.some(e=>e.from.side==='party'&&e.outcome==='move')&&!message(moved).length,'movement turn cannot intercept');
  }
 }
 return models;
}
function App(){
 React.useEffect(()=>{if(!cue)return;const revision=cue.revision,handle=setTimeout(()=>{if(cue?.revision===revision){cue=null;render();}},cue.duration);return()=>clearTimeout(handle);},[cue?.revision]);
 return state.delve?<DelveView state={state} cue={cue} send={send} t={t} modalOpen={false} onCampViewChange={noop} declare={noop} showStats={noop}/>:<PeoplePanel state={state} t={t} send={send} startParty/>;
}
function render(){root.render(<App/>);}
function send(a){const prior=state,events=[],next=play(state,a,events);if(next===prior)return false;
 state=next;cue=events.length?{revision:next.revision,events,...battleTiming(events)}:null;actions.push({a,events});
 check(saveAdventure(next,prior.revision)==='saved','real state save');render();return true;}
window.reset=lang=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');localStorage.removeItem('learning_rogue_school_trpg_adventure_pending_v1');state=town();locale=lang;cue=null;actions=[];check(saveAdventure(state,null)==='saved','initial save');render();};
window.info=()=>({id:state.followers[0],order:state.frontier.orders[state.followers[0]],hp:state.hp,allyHp:state.delve?.encounter?.allies[0].hp,turn:state.delve?.encounter?.turn,intercepts:message(state).length,actions,saved:JSON.stringify(loadAdventures()[0])===JSON.stringify(state)});
window.begin=manual=>{check(state.frontier.orders[state.followers[0]]==='escort','real town selector must choose escort');const prior=state;state=seek(encounter(state,manual),(a,b,e)=>message(b).length===message(a).length+1&&b.hp<a.hp&&b.delve.encounter.allies[0].hp<a.delve.encounter.allies[0].hp);check(saveAdventure(state,prior.revision)==='saved','battle fixture save');render();};
window.restore=()=>{state=loadAdventures()[0];cue=null;render();};
window.model=model;
window.reset(1);
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
for(const [width,height,lang,manual] of [[568,320,1,false],[390,844,0,true],[844,390,2,true],[1200,850,0,false]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(45000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await p.route('**/*',r=>{const file='public'+new URL(r.request().url()).pathname;return file==='public/'?r.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'}):existsSync(file)?r.fulfill({path:file}):r.abort();});
 await p.goto('http://local.test/');
 for(const css of ['adventure','frontierLayout','frontierCombat','frontierParameters','townPlaza','workshopCatalog'])await p.addStyleTag({path:dir+'/'+css+'.css'});
 await p.evaluate(()=>localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen'));await p.addScriptTag({content:outputFiles[0].text});
 await p.evaluate(l=>window.reset(l),lang);
 if(width===568)assert.equal(await p.evaluate(()=>window.model()),120);
 const order=p.locator('[data-follower-order]');await order.waitFor();await order.selectOption('escort');
 await p.waitForFunction(()=>window.info().order==='escort');
 const hint=p.locator('[data-escort-hint]');await hint.waitFor();assert.match(await hint.innerText(),lang===0?/攻撃・手当ての代わりに/:lang===1?/Instead of attacking or healing/:/こうげき・てあての/);
 assert((await p.evaluate(()=>window.info())).saved);
 if(process.env.SHOTS&&width===390){await hint.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/escort-town-390.jpg',type:'jpeg',quality:86});}
 await p.evaluate(m=>window.begin(m),manual);
 await p.locator('[data-battle-command-dock]').waitFor();
 if(!manual){const pause=p.getByRole('button',{name:lang===0?'一時停止':'Pause',exact:true});await pause.tap();}
 const guardBtn=p.getByRole('button',{name:lang===1?'Guard and counter':'防御・反撃',exact:true});
 await guardBtn.waitFor();const before=await p.evaluate(()=>window.info());
 await guardBtn.tap();
 const feedback=p.locator('[data-escort-feedback]');await feedback.waitFor();assert.match(await feedback.getAttribute('title'),lang===0?/護衛：.*引き受けた/:lang===1?/Escort: .* intercepted the attack/:/ごえい：.*こうげきを うけた/);
 assert(await feedback.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.x>=0&&r.right<=innerWidth+1;}));
 await p.waitForFunction(turn=>window.info().turn===turn+1,before.turn);
 const after=await p.evaluate(()=>window.info());assert.equal(after.intercepts,before.intercepts+1);assert(after.hp<before.hp&&after.allyHp<before.allyHp);assert(after.saved);
 const event=after.actions.at(-1).events;assert(event.some(e=>e.from.side==='foe'&&e.to.side==='party'&&e.to.id===after.id&&e.outcome==='block'&&e.escort===true&&e.hp<0));assert(event.some(e=>e.from.side==='foe'&&e.to.side==='hero'&&e.hp<0));
 if(process.env.SHOTS&&width===1200)await p.screenshot({path:process.env.SHOTS+'/escort-battle-1200.jpg',type:'jpeg',quality:86});
 const menu=p.getByRole('button',{name:lang===0?'戦闘メニュー':lang===1?'Battle options':'せんとう メニュー',exact:true});await menu.tap();
 const badge=p.locator('[data-battle-escort]');await badge.waitFor();assert.equal(await badge.innerText(),lang===0?'護衛':lang===1?'Escort':'ごえい');
 if(process.env.SHOTS&&width===1200){await badge.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/escort-party-1200.jpg',type:'jpeg',quality:86});}
 await p.evaluate(()=>window.restore());const restored=await p.evaluate(()=>window.info());
 assert.equal(restored.order,'escort');assert.equal(restored.turn,after.turn);assert.equal(restored.allyHp,after.allyHp);assert.equal(restored.hp,after.hp);assert(restored.saved);
 assert.deepEqual(errors,[]);console.log('PASS escort order selector/hint → real paid-in-HP interception and second hero hit → save/reload',width,height,manual?'tactical':'auto');await p.close();
}
}finally{await browser.close();}
