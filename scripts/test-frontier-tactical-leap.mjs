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
import {recordFor,canCombatMove,delveDestination} from './${dir}/delve';
import {fieldFloor,pathTo,pathsFrom} from './${dir}/frontierWorld';
import {neighbor,floorKey,ENTRY_CELL} from './${dir}/world';
import {canTacticalStep,tacticalStepCost,tacticalLeap,LEAP_FOCUS} from './${dir}/fieldTactics';
import {heightAt} from './${dir}/battleElevation';
import {preparationReady} from './${dir}/combatDiscipline';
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
 for(const dir of [0,1,2,3]){
   const mid=neighbor(fight.delve.cell,dir),cell=neighbor(mid,dir),leap=tacticalLeap(fight,cell);
   if(heightAt(fight.delve.encounter,mid)!==heightAt(fight.delve.encounter,cell)||heightAt(fight.delve.encounter,mid)!==heightAt(fight.delve.encounter,fight.delve.cell))continue;
   if(!leap||leap.cost!==2||fieldFloor(fight).features[mid]||fieldFloor(fight).features[cell])continue;
   const next=act(fight,{type:'tactical-leap',cell});
   if(next===fight||next.hp!==fight.hp||next.fatigue!==fight.fatigue||next.delve.encounter?.tactics.movement!==1)continue;
   return {fight,leap,next};
 }
 return null;
}
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 let selected=null,proofs=0,rejected=0,roundTrips=0;
 for(let i=0;i<240&&proofs<8;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'movement-proof-'+i);
   while(s.level<4)awardExperience(s,xpGoal(s.level));s.hp=maxHp(s);s.focus=maxFocus(s);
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
   const {fight,next,leap}=p;
   const eq=(x,y,msg)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(msg)};
   eq([next.time,next.rng,next.delve.encounter.turn,next.delve.encounter.enemies],[fight.time,fight.rng,fight.delve.encounter.turn,fight.delve.encounter.enemies],'leap advanced enemy');
   if(next.delve.cell!==leap.cell||next.delve.previous!==leap.middle||next.focus!==fight.focus-LEAP_FOCUS||next.delve.encounter.tactics.movement!==1)throw Error('incorrect debit');
   const hazard=structuredClone(fight),key=floorKey(hazard.location,hazard.delve.floor);
   hazard.frontier.alterations[key]={dug:[],patches:{[leap.middle]:{terrain:'fire',until:null}}};
   const skip=act(hazard,{type:'tactical-leap',cell:leap.cell});
   if(skip===hazard||skip.hp!==hazard.hp||skip.fatigue!==hazard.fatigue)throw Error('intermediate hazard applied');
   const landing=structuredClone(hazard);landing.frontier.alterations[key].patches[leap.cell]={terrain:'fire',until:null};
   const burn=act(landing,{type:'tactical-leap',cell:leap.cell});
   if(burn===landing||burn.hp>=landing.hp)throw Error('landing hazard ignored');
   const back=structuredClone(skip);back.delve.encounter.guard=true;
   const walked=act(back,{type:'tactical-step',cell:leap.middle});
   if(walked===back||walked.delve.cell!==leap.middle||walked.hp>=back.hp)throw Error('walking back across skipped fire must still trigger it');
   const lockedLanding=structuredClone(next),real=fieldFloor(lockedLanding),lockedRecord=recordFor(lockedLanding,lockedLanding.delve.floor);lockedRecord.cleared=lockedRecord.cleared.filter(c=>c!==leap.cell);
   lockedLanding.delve.encounter.guard=true;
   const lockedFloor={...real,features:{...real.features,[leap.cell]:'trap'}};
   if(delveDestination(lockedLanding,lockedFloor,true)!==leap.middle||!canTacticalStep(lockedLanding,leap.middle,lockedFloor))throw Error('locked landing has no adjacent way back');
   for(const other of [0,1,2,3].map(dir=>neighbor(leap.cell,dir)).filter(c=>c!==leap.middle)){
     if(canTacticalStep(lockedLanding,other,lockedFloor))throw Error('locked landing permits escaping across unreached exit');
   }
   const running=structuredClone(next);running.delve.encounter.turn=3;
   const retreat=act(running,{type:'combat',move:'retreat',target:0});
   if(retreat===running||retreat.delve.encounter!==null||retreat.delve.cell!==ENTRY_CELL||retreat.delve.previous!==null)throw Error('retreat no longer resets stairs and previous');
   const round=act(next,{type:'combat',move:'guard',target:0});
   if(round.delve.encounter?.turn!==2||round.delve.encounter.tactics.movement!==3)throw Error('main action or refresh failed');
   for(const condition of ['legacy','focus','budget','enemy','occupied','linked','stale','invalid']){
     const bad=structuredClone(fight);
     if(condition==='legacy')delete bad.delve.encounter.tactics.movement;
     if(condition==='focus')bad.focus=1;
     if(condition==='budget')bad.delve.encounter.tactics.movement=1;
     if(condition==='enemy')bad.delve.encounter.tactics.cells[0]=leap.middle;
     if(condition==='occupied')bad.delve.encounter.tactics.cells[0]=leap.cell;
     if(condition==='linked')bad.delve.encounter.tactics.linked={foe:0,until:bad.delve.encounter.turn};
     const action={type:'tactical-leap',cell:condition==='invalid'?-1:leap.cell,revision:condition==='stale'?bad.revision-1:bad.revision};
     if(play(bad,action)!==bad)throw Error('accepted '+condition);rejected++;
   }
   const realFloor=fieldFloor(fight);
   for(const blocked of [leap.middle,leap.cell]){
     const floor={...realFloor,open:new Set(realFloor.open)};floor.open.delete(blocked);
     if(tacticalLeap(fight,leap.cell,floor))throw Error('wall crossed');rejected++;
   }
   for(const locked of [fight.delve.cell,leap.middle]){
     const bad=structuredClone(fight);recordFor(bad,bad.delve.floor).cleared=recordFor(bad,bad.delve.floor).cleared.filter(x=>x!==locked);
     const floor={...realFloor,features:{...realFloor.features,[locked]:'runes'}};
     if(tacticalLeap(bad,leap.cell,floor))throw Error('rune bypassed');rejected++;
   }
   const ally=structuredClone(fight);ally.delve.encounter.allies=[{id:'test-ally',hp:10,max:10}];ally.delve.encounter.tactics.party={'test-ally':leap.cell};
   if(tacticalLeap(ally,leap.cell,realFloor))throw Error('occupied ally landing');rejected++;
   const reach=[0,1,2,3].map(dir=>neighbor(fight.delve.cell,dir)).find(c=>c!==leap.middle&&realFloor.open.has(c)&&![0,1,2,3].map(dir=>neighbor(leap.cell,dir)).includes(c));
   if(reach!==undefined){
     const threatened=structuredClone(fight);threatened.delve.encounter.tactics.cells[0]=reach;threatened.delve.encounter.enemies[0].stagger=false;threatened.delve.encounter.guard=false;
     if(tacticalLeap(threatened,leap.cell,realFloor)?.cost!==3)throw Error('disengage surcharge missing');
     threatened.delve.encounter.tactics.movement=2;
     if(tacticalLeap(threatened,leap.cell,realFloor))throw Error('insufficient disengage budget');rejected++;
     threatened.delve.encounter.guard=true;
     if(tacticalLeap(threatened,leap.cell,realFloor)?.cost!==2)throw Error('guard did not remove surcharge');
   }
   for(const candidate of [fight,next,round]){
     localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
     if(saveAdventure(candidate,null)!=='saved')throw Error('save failed leap');
     eq(loadAdventures()[0],candidate,'exact save failed');roundTrips++;
   }
   proofs++;
   if(!selected){selected=s;selected.frontier.alterations[floorKey(selected.location,selected.delve.floor)]={dug:[],patches:{[leap.middle]:{terrain:"fire",until:null}}};}
 }
 if(!selected||proofs<8)throw Error('only '+proofs+' fixtures');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 if(saveAdventure(selected,null)!=='saved')throw Error('seed save failed');
 window.renderGame(mode);
 return {proofs,rejected,roundTrips};
};
window.route=()=>plan(window.read()).leap;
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
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   const change=async (before,selector)=>{await click(selector);await p.waitForFunction(n=>window.read().revision>n,before.revision);await p.waitForTimeout(500);return read();};
   await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();
   let s=await read();s=await change(s,p.getByRole('button',{name:l.confront,exact:true}));
   const budget=p.locator('[data-move-budget]');
   await budget.waitFor();assert.equal(await budget.getAttribute('data-move-budget'),'3');
   const box=await budget.boundingBox();if(safe)assert(box.x>=safe.left-1&&box.y>=safe.top-1&&box.x+box.width<=width-safe.right+1&&box.y+box.height<=height-safe.bottom+1,JSON.stringify(box));
   await snapshot('three');
   const first=s;
   await p.locator('[data-tactical-preview-select]').selectOption('leap');
   const tile=p.locator('[data-tactical-leap="'+route.cell+'"]').first();
   await tile.waitFor();await snapshot('leap-highlight');
   await click(tile);
   const confirm=p.locator('[data-confirm-tactical-leap="'+route.cell+'"]');
   await confirm.waitFor();
   const bounds=await confirm.boundingBox();assert(bounds&&bounds.width>=44&&bounds.height>=33&&bounds.x>=(safe?.left??0)-1&&bounds.y>=(safe?.top??0)-1&&bounds.x+bounds.width<=width-(safe?.right??0)+1&&bounds.y+bounds.height<=height-(safe?.bottom??0)+1);
   assert(await confirm.evaluate(el=>{const b=el.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return !!hit&&(el===hit||el.contains(hit));}),'confirmation clipped or covered');
   assert.deepEqual(await read(),first);await snapshot('leap-confirm');
   s=await change(s,confirm);
   assert.equal(s.delve.cell,route.cell);assert.equal(s.hp,first.hp);assert.equal(s.fatigue,first.fatigue);assert.equal(s.focus,first.focus-2);assert.equal(s.delve.encounter.turn,1);assert.equal(s.time,first.time);assert.equal(await budget.getAttribute('data-move-budget'),'1');
   await snapshot('leap-landed');
   await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await budget.waitFor();assert.deepEqual(await read(),s);
   s=await change(s,p.getByRole('button',{name:l.guard,exact:true}).first());assert.equal(s.delve.encounter.turn,2);assert.equal(s.time,first.time+1);assert.equal(await budget.getAttribute('data-move-budget'),'3');
   assert.deepEqual(errors,[]);console.log('PASS',width,'leap confirm, focus/movement debit, intermediate hazard skipped, landing hazard, exact resume, main action and refresh');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
