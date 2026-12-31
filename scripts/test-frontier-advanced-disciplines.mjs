import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,statSync,createReadStream,mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname,resolve} from 'node:path';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {adventureTransition as play} from './${dir}/engine';
import {startAdventure,defaultCharacter,awardExperience,xpGoal,maxHp,maxFocus,nextRandom} from './${dir}/state';
import {saveAdventure,loadAdventures} from './${dir}/save';
import {recordFor,canCombatMove} from './${dir}/delve';
import {fieldFloor,pathTo,pathsFrom} from './${dir}/frontierWorld';
import {neighbor,floorKey} from './${dir}/world';
import {canTacticalStep,tacticalStepCost} from './${dir}/fieldTactics';
import {preparationReady,guardFocusBonus,resolveCheckBonus,unchosenDisciplines} from './${dir}/combatDiscipline';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
window.steps=s=>[0,1,2,3].map(dir=>({dir,cell:neighbor(s.delve.cell,dir)})).filter(a=>canTacticalStep(s,a.cell)).map(a=>({...a,cost:tacticalStepCost(s,a.cell)}));
const act=(s,a)=>play(s,{...a,revision:s.revision});
function plan(initial){
 const fight=act(initial,{type:'feature',verb:'confront'});
 if(fight===initial||fight.delve?.encounter?.enemies.length!==1||fight.delve.encounter.tactics?.movement!==3)return null;
 const b=fight.delve.encounter;
 for(const a of window.steps(fight)){
  const next=act(fight,{type:'tactical-step',cell:a.cell});
  if(!next.delve?.encounter||next.hp!==fight.hp||next.fatigue!==fight.fatigue||next.delve.encounter.tactics.movement!==2)continue;
  const back=window.steps(next).find(x=>x.cell===fight.delve.cell&&x.cost===2);
  if(!back)continue;
  const last=act(next,{type:'tactical-step',cell:back.cell});
  if(last.delve?.encounter?.tactics.movement!==0||last.hp!==fight.hp||last.fatigue!==fight.fatigue)continue;
  const round=act(last,{type:'combat',move:'guard',target:0});
  if(round.delve?.encounter?.tactics.movement!==3||round.delve.encounter.turn!==2)continue;
  return {fight,a,back,next,last,round};
 }
 return null;
}
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 let selected=null,proofs=0,rejected=0,roundTrips=0;
 for(let i=0;i<240&&proofs<8;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'growth-proof-'+i);
   while(s.level<12)awardExperience(s,xpGoal(s.level));s.hp=maxHp(s);s.focus=maxFocus(s);
   s=act(s,{type:'combat-discipline',id:'readyGuard'});
   s=act(s,{type:'enter',layoutVersion:2});
   const f=fieldFloor(s),r=recordFor(s,1);
   const target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
   if(!Number.isFinite(target)||!f.layout)continue;
   r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);
   r.seen=[...new Set([...r.seen,...r.cleared])];
   for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){
     s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});
     if(s.delve?.encounter)break;
   }
   if(s.delve?.cell!==target||s.delve?.encounter)continue;
   s.hp=maxHp(s);s.focus=maxFocus(s);
   const p=plan(s);if(!p)continue;
   const {fight,next,last,round,a,back}=p;
   const eq=(x,y,msg)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(msg)};
   eq([next.time,next.rng,next.delve.encounter.turn,next.delve.encounter.enemies],[fight.time,fight.rng,fight.delve.encounter.turn,fight.delve.encounter.enemies],'first step advanced enemy');
   eq([last.time,last.rng,last.delve.encounter.turn,last.delve.encounter.enemies],[fight.time,fight.rng,fight.delve.encounter.turn,fight.delve.encounter.enemies],'withdraw advanced enemy');
   if(window.steps(last).length||act(last,{type:'tactical-step',cell:a.cell})!==last)throw Error('overspent');
   if(act(fight,{type:'tactical-step',cell:fight.delve.encounter.tactics.cells[0]})!==fight||act(fight,{type:'tactical-step',cell:-1})!==fight)throw Error('invalid collision');
   rejected+=3;
   const guarded=act(next,{type:'combat-preparation',id:'readyGuard',target:0});
   if(guarded===next||tacticalStepCost(guarded,back.cell)!==1||act(guarded,{type:'tactical-step',cell:back.cell}).delve.encounter.tactics.movement!==1)throw Error('guard surcharge');
   const legacy=structuredClone(fight);delete legacy.delve.encounter.tactics.movement;
   const old=act(legacy,{type:'tactical-step',cell:a.cell});
   if(old.delve?.encounter?.turn!==2||old.delve.encounter.tactics.movement!==undefined)throw Error('classic changed');
   for(const candidate of [fight,next,last,round,legacy]){
     localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
     if(saveAdventure(candidate,null)!=='saved')throw Error('save failed movement '+candidate.delve.encounter.tactics.movement);
     eq(loadAdventures()[0],candidate,'exact save failed');roundTrips++;
   }
   for(const value of [-1,4,1.5,'2']){
      const invalid=structuredClone(fight);invalid.delve.encounter.tactics.movement=value;
      localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
      if(saveAdventure(invalid,null)==='saved')throw Error('invalid movement stored');rejected++;
   }
   // All six choices are exercised in actual reducer scenarios, before UI seeding.
   const take=(base,id)=>{const a=act(base,{type:'combat-discipline',id});if(a===base)throw Error('choice rejected '+id);return a};
   const use=(b,id)=>{const a=act(b,{type:'combat-preparation',id,target:0});if(a===b)throw Error('preparation rejected '+id);if(a.time!==b.time||a.rng!==b.rng||a.delve.encounter.turn!==b.delve.encounter.turn)throw Error('preparation ended round');if(act(a,{type:'combat-preparation',id,target:0})!==a)throw Error('repeat accepted');return a};
   const start=(base)=>act(base,{type:'feature',verb:'confront'});
   const saveExact=(a)=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');if(saveAdventure(a,null)!=='saved')throw Error('save failed new tier');eq(loadAdventures()[0],a,'new tier saved exactly');roundTrips++};
   const stride=take(s,'readyStride');if(act(stride,{type:'combat-discipline',id:'readyMend'})!==stride)throw Error('repeat tier');
   const walk=plan(stride);const topped=use(walk.last,'readyStride');
   if(topped.delve.encounter.tactics.movement!==2||topped.focus!==walk.last.focus-3)throw Error('stride');
   if(preparationReady(walk.fight,'readyStride',0))throw Error('full stride');
   saveExact(topped);rejected+=2;
   let mend=take(s,'readyMend');mend=structuredClone(mend);mend.hp=maxHp(mend)-4;
   const mb=start(mend),healed=use(mb,'readyMend');if(healed.hp!==maxHp(mb)||healed.focus!==mb.focus-4)throw Error('mend');saveExact(healed);
   let guard=take(s,'guardMeditation');guard=structuredClone(guard);guard.focus=0;
   const gb=start(guard),normal=structuredClone(gb);delete normal.combatDiscipline[10];
   const g1=act(gb,{type:'combat',move:'guard',target:0}),g0=act(normal,{type:'combat',move:'guard',target:0});
   if(guardFocusBonus(gb)!==2||g1.focus<=g0.focus)throw Error('guard focus');
   saveExact(g1);
   let resolve=take(s,'criticalResolve');resolve=structuredClone(resolve);resolve.hp=Math.floor(maxHp(resolve)/2);
   const rb=plan(resolve).next, plain=structuredClone(rb);delete plain.combatDiscipline[10];
   if(resolveCheckBonus(rb)!==2||resolveCheckBonus(plain)!==0)throw Error('resolve threshold');
   const r1=act(rb,{type:'combat',move:'strike',target:0}),r0=act(plain,{type:'combat',move:'strike',target:0});
   const bonus=x=>x.journal.find(j=>j.check)?.check?.bonus;
   if(bonus(r1)!==bonus(r0)+2)throw Error('resolve attack check');
   const root=take(s,'readyRoot'),rootFight=plan(root).next;
   const pinned=use(rootFight,'readyRoot');if(pinned.delve.encounter.enemies[0].pinnedUntil!==rootFight.delve.encounter.turn+1||pinned.delve.encounter.enemies[0].markedUntil!==rootFight.delve.encounter.turn+3||pinned.focus!==rootFight.focus-5)throw Error('pin/mark');saveExact(pinned);
   const ward=take(s,'readyWard'),wb=start(ward),warded=use(wb,'readyWard');if(!warded.delve.encounter.guard||!warded.delve.encounter.riposte||warded.focus!==wb.focus-5)throw Error('ward');saveExact(warded);
   for(const id of ['readyStride','readyMend','readyRoot','readyWard']){const poor=structuredClone(id==='readyStride'?walk.last:id==='readyMend'?mb:id==='readyRoot'?rootFight:wb);poor.focus=0;if(act(poor,{type:'combat-preparation',id,target:0})!==poor)throw Error('insufficient focus');rejected++;}
   const lowLevel=structuredClone(s);lowLevel.level=6;if(act(lowLevel,{type:'combat-discipline',id:'readyStride'})!==lowLevel)throw Error('premature choice');rejected++;
   const auto=structuredClone(wb);delete auto.delve.encounter.tactics;
   if(preparationReady(auto,'readyWard',0)||guardFocusBonus(auto)!==0||resolveCheckBonus(auto)!==0)throw Error('auto changed');
   const invalid=structuredClone(s);invalid.combatDiscipline[8]='readyWard';localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');if(saveAdventure(invalid,null)==='saved')throw Error('invalid tier persisted');rejected++;
   proofs++;
   selected??=s;
 }
 if(!selected||proofs<8)throw Error('only '+proofs+' fixtures');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 if(saveAdventure(selected,null)!=='saved')throw Error('seed save failed');
 window.renderGame(mode);
 return {proofs,rejected,roundTrips};
};
window.route=()=>{const p=plan(window.read());return [p.a,p.back]};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff2':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const mime={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><main></main>');return;}
 if(path==='/w141-proof.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(outputFiles[0].text);return;}
 const f=resolve('public'+path);
 if(existsSync(f)&&statSync(f).isFile()){res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream','Content-Length':statSync(f).size});createReadStream(f).pipe(res);return;}res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
console.log('Entry bundle built');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});

const modes=[['JAPANESE',1200,850],['ENGLISH',390,844],['HIRAGANA',568,320]];
const labels={
 JAPANESE:{resume:/続き|再開/,confront:'対峙する',title:'タイトルへ',gear:'持ち物',return:'地上へ戻る',tech:'戦闘の技',strike:'通常攻撃',guard:'防御・反撃',close:'閉じる',equip:'装備'},
 ENGLISH:{resume:/Continue/,confront:'Confront',title:'Title',gear:'Gear',return:'Return to town',tech:'Combat techniques',strike:'Strike',guard:'Guard and counter',close:'Close',equip:'Equip'},
 HIRAGANA:{resume:/つづ|さいかい/,confront:'たいじする',title:'タイトルへ',gear:'もちもの',return:'ちじょうへ もどる',tech:'せんとうの わざ',strike:'こうげき',guard:'防御・反撃',close:'とじる',equip:'装備'},
};
const shot=process.env.SHOTS; if(shot)mkdirSync(shot,{recursive:true});
try{
 for(const [lang,width,height] of modes.filter(([,w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
   console.log('Starting',lang,width,height);
   const l=labels[lang],p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   const safe=width===390?{top:44,bottom:34,left:0,right:0}:width===568?{top:0,bottom:21,left:34,right:34}:null;
   if(safe){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
   await p.goto(origin);console.log('Page ready',width);
   for(const f of ['adventure','frontierLayout','cityField','cityInterior','regionExpedition','communityCoop','publicWorks','workshopCatalog','townPlaza','frontierCombat','frontierParameters','homesteadField'])await p.addStyleTag({path:dir+'/'+f+'.css'});
   await p.addScriptTag({url:origin+'/w141-proof.js'});const details=await p.evaluate(mode=>window.seed(mode),lang);console.log('Model proof',width,details);
   const route=await p.evaluate(()=>window.route());
   if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE,await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.route.json',JSON.stringify(route));}
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{const modal=p.locator('dialog[open]:has([data-combat-discipline]),dialog[open]:has([data-combat-preparations])');if(safe&&await modal.count()){const box=await modal.boundingBox();assert(box.x>=safe.left-1&&box.y>=safe.top-1&&box.x+box.width<=width-safe.right+1&&box.y+box.height<=height-safe.bottom+1,'safe modal '+JSON.stringify(box));}if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   const change=async (before,selector)=>{await click(selector);await p.waitForFunction(n=>window.read().revision>n,before.revision);await p.waitForTimeout(500);return read();};
   await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();
   let s=await read();assert.equal(s.level,12);
   await click('.sa-hero-parameters');await p.locator('dialog[open]').waitFor();
   await click('[data-discipline-shortcut]');await p.locator('[data-combat-discipline]').waitFor();
   const close=()=>p.locator('dialog[open] [data-gamepad-back]').last();
   for(const id of ['readyStride','guardMeditation','readyWard'])s=await change(s,'[data-discipline-learn='+id+']');
   assert(await p.locator('[data-discipline-learn=readyMend]').isDisabled());assert(await p.locator('[data-discipline-learn=criticalResolve]').isDisabled());assert(await p.locator('[data-discipline-learn=readyRoot]').isDisabled());await snapshot('new-tiers');await click(close());
   s=await change(s,p.getByRole('button',{name:l.confront,exact:true}));
   const budget=p.locator('[data-move-budget]');
   await budget.waitFor();assert.equal(await budget.getAttribute('data-move-budget'),'3');
   const box=await budget.boundingBox();if(safe)assert(box.x>=safe.left-1&&box.y>=safe.top-1&&box.x+box.width<=width-safe.right+1&&box.y+box.height<=height-safe.bottom+1,JSON.stringify(box));
   await snapshot('three');
   const first=s, pad=p.locator('[data-field-pad=tactical-move]');
   s=await change(s,pad.locator('[data-tactical-move="'+route[0].dir+'"]'));
   assert.equal(s.delve.encounter.turn,1);assert.equal(s.time,first.time);assert.equal(await budget.getAttribute('data-move-budget'),'2');
   assert.equal(await p.locator('[data-step][data-tile="'+route[1].cell+'"]').getAttribute('data-step-cost'),'2');await snapshot('withdrawal');
   s=await change(s,pad.locator('[data-tactical-move="'+route[1].dir+'"]'));assert.equal(s.delve.encounter.turn,1);assert.equal(s.time,first.time);assert.equal(await budget.getAttribute('data-move-budget'),'0');
   for(const b of await pad.locator('button').all())assert(await b.isDisabled());
   await snapshot('spent');
   await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await budget.waitFor();assert.deepEqual(await read(),s);assert.equal(await budget.getAttribute('data-move-budget'),'0');
   const tech=p.getByRole('button',{name:l.tech,exact:true});await click(tech);
   assert(await p.locator('[data-combat-preparation=readyStride]').isEnabled());
   const spent=s;s=await change(s,'[data-combat-preparation=readyStride]');assert.equal(s.focus,spent.focus-3);assert.equal(s.delve.encounter.turn,1);assert.equal(s.delve.encounter.tactics.movement,2);
   assert(await p.locator('[data-combat-preparation=readyWard]').isDisabled());await snapshot('stride-used');await click(close());
   const guard=p.getByRole('button',{name:l.guard,exact:true}).first();s=await change(s,guard);assert.equal(s.delve.encounter.turn,2);assert.equal(s.time,first.time+1);assert.equal(await budget.getAttribute('data-move-budget'),'3');await snapshot('next-turn');
   await click(tech);assert(await p.locator('[data-combat-preparation=readyWard]').isEnabled());const before=s;
   s=await change(s,'[data-combat-preparation=readyWard]');assert.equal(s.focus,before.focus-5);assert(s.delve.encounter.guard&&s.delve.encounter.riposte);assert.equal(s.delve.encounter.turn,before.delve.encounter.turn);await snapshot('ward-used');await click(close());
   await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await budget.waitFor();assert.deepEqual(await read(),s);
   assert.deepEqual(errors,[]);console.log('PASS',width,'three new tier choices, 3→2→0→2 movement, free preparation + ward, main action, exact resume and six real skill models');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
