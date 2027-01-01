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
import {fieldFloor,pathTo,pathsFrom,glancingSight,pourAt,terrainAt,igniteOilAt} from './${dir}/frontierWorld';
import {neighbor,floorKey,cellPoint} from './${dir}/world';
import {effectiveMoveRange,enemyEffectiveReach,enemyCanHit,moveRange,tacticalSight,targetMoveRange,tacticalBreach,BREACH_FOCUS,canTacticalStep,coverAt,approachParty} from './${dir}/fieldTactics';
import {residentsAt} from './${dir}/world';
import {partyRepositionChoices} from './${dir}/partyTactics';
import {dailySurface,surfaceKey} from './${dir}/outdoor';
import {heightAt} from './${dir}/battleElevation';
import {preparationReady} from './${dir}/combatDiscipline';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
const act=(s,a)=>play(s,{...a,revision:s.revision});
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 let first,second,pairs=0,restores=0,rejections=0;
 for(let i=0;i<100&&pairs<12;i++){
 let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'breach-proof-'+i);
 s=act(s,{type:'enter',layoutVersion:2});const f=fieldFloor(s),r=recordFor(s,1),target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
 if(!Number.isFinite(target)||!f.layout)continue;
 r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);r.seen=[...new Set([...r.seen,...r.cleared])];
 for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){
 s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});if(s.delve?.encounter)break;
 }
 if(s.delve?.cell!==target||s.delve?.encounter)continue;
 const fight=act(s,{type:'feature',verb:'confront'});if(!fight.delve?.encounter?.tactics)continue;
 const floor=fieldFloor(fight);let found=false;
 for(const from of floor.open){
 if(found||floor.features[from])continue;
 for(let dir=0;dir<4;dir++){
 const cell=neighbor(from,dir),state=structuredClone(fight),battle=state.delve.encounter,key=floorKey(state.location,1);
 state.delve.cell=from;state.frontier.gifts.chisel=1;state.floors[key].seen=[...floor.open];
 state.focus=maxFocus(state);state.hp=maxHp(state);battle.tactics.party={};battle.allies=[];
 const foe=[...floor.open].find(n=>Math.abs(cellPoint(n).x-cellPoint(from).x)+Math.abs(cellPoint(n).y-cellPoint(from).y)>5&&!floor.features[n]);
 if(foe==null)continue;
 battle.tactics.cells[0]=foe;battle.enemies.slice(1).forEach(x=>x.hp=0);
 const plan=tacticalBreach(state,cell,floor);if(!plan?.ready)continue;
 const before=JSON.stringify(state),action={type:'tactical-breach',cell},next=act(state,action);
 if(!next.delve?.encounter||next.delve.encounter.turn!==battle.turn+1)continue;
 const nf=fieldFloor(next);
 check(next!==state&&next.revision===state.revision+1,'breach rejected');check(JSON.stringify(state)===before,'mutated input');
 check(next.focus===state.focus-BREACH_FOCUS,'focus cost');
 check(nf.open.has(cell)&&!floor.open.has(cell),'actual wall remains closed');
 check(next.frontier.alterations[key].dug.includes(cell)&&terrainAt(next,cell,1,nf)==='floor','persistent dry floor');
 check(next.floors[key].seen.includes(cell)&&pathsFrom(from,n=>nf.open.has(n)).get(plan.other)?.steps===2,'new route length');
 const step=act(next,{type:'tactical-step',cell});if(step===next||step.delve.cell!==cell)continue;
 check(step.delve.encounter.turn===next.delve.encounter.turn,'step spent turn');
 check(play(state,{...action,revision:state.revision-1})===state,'stale accepted');
 check(act(state,{...action,cell:-1})===state,'invalid accepted');check(act(state,{...action,cell:from})===state,'open accepted');
 const empty=structuredClone(state);empty.focus=0;check(act(empty,action)===empty,'no focus accepted');
 const legacy=structuredClone(state);delete legacy.delve.encounter.tactics.movement;check(act(legacy,action)===legacy,'legacy accepted');
 const unlearned=structuredClone(state);delete unlearned.frontier.gifts.chisel;check(act(unlearned,action)===unlearned,'unlearned accepted');
 const cooling=structuredClone(state);cooling.frontier.used.chisel=state.time;check(act(cooling,action)===cooling,'cooldown accepted');
 const unseen=structuredClone(state);unseen.floors[key].seen=unseen.floors[key].seen.filter(n=>n!==plan.other);check(act(unseen,action)===unseen,'unknown passage accepted');
 check(act(next,action)===next,'already-open accepted');rejections+=9;
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 if(saveAdventure(state,null)!=='saved')continue;
 check(JSON.stringify(loadAdventures()[0])===JSON.stringify(state),'exact initial restore');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 check(saveAdventure(step,null)==='saved','opened route save rejected');check(JSON.stringify(loadAdventures()[0])===JSON.stringify(step),'exact step restore');
 restores+=2;pairs++;found=true;const fixture={s:state,next,step,plan,cell};first??=fixture;second=fixture;break;
 }
 }
 }
 check(first&&second&&pairs>=6,'missing breach fixtures '+JSON.stringify({pairs,rejections,restores}));
 window.fixtures={first,second};
 window.openFixture=kind=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(window.fixtures[kind].s,null)==='saved','open fixture');root.render(<SchoolTrpgEntry key={mode+kind} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.openFixture('first');
 return {pairs,rejections,restores};
};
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
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   for(const kind of ['first','second']){
     if(kind!=='first')await p.evaluate(kind=>window.openFixture(kind),kind);
     const fixture=await p.evaluate(kind=>window.fixtures[kind],kind);
     if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.expected.json',JSON.stringify(fixture.next));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.step.json',JSON.stringify(fixture.step));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.route.json',JSON.stringify({cell:fixture.cell,other:fixture.plan.other}));}
     await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();
     assert.deepEqual(await read(),fixture.s);
     await click('[data-ring-trigger]');await click('[data-ring-choice="party"]');await click('[data-ring-confirm="party"]');
   await click(p.getByRole('button',{name:/^(戦い方|Combat tutorial|たたかいかた)$/}));
   await click(p.locator('.sa-combat-advanced summary'));await click('[data-advanced-practice-start]');
   const guide=p.locator('[data-advanced-practice]');await guide.waitFor();assert.notEqual(await guide.getAttribute('data-advanced-ready'),'none');
     assert.deepEqual(await read(),fixture.s);await snapshot(kind+'-breach-guide');
     await p.locator('[data-tactical-preview-select]').selectOption('breach');
     await click('[data-breach-target="'+fixture.cell+'"]');
     assert.equal(await p.locator('[data-breach-target][aria-pressed=true]').count(),1);
     assert.deepEqual(await read(),fixture.s);
     const confirm=p.locator('[data-confirm-tactical-breach]');assert(await confirm.isEnabled());
     const box=await confirm.boundingBox(),summary=await p.locator('[data-breach-summary]').boundingBox();
     if(safe)for(const b of [box,summary])assert(b.x>=safe.left-1&&b.y>=safe.top-1&&b.x+b.width<=width-safe.right+1&&b.y+b.height<=height-safe.bottom+1,JSON.stringify(b));
     await snapshot(kind+'-breach');
     await click(confirm);await p.waitForFunction(n=>window.read().revision>n,fixture.s.revision);await p.waitForTimeout(1000);
     assert.deepEqual(await read(),fixture.next);await p.waitForFunction(()=>document.querySelector('[data-advanced-practice]')?.getAttribute('data-advanced-completed')?.includes('tactical-breach'));await snapshot(kind+'-opened');await click(guide.locator('button'));
     await click('[data-tile="'+fixture.cell+'"][data-step]');await p.waitForFunction(n=>window.read().revision>n,fixture.next.revision);
     assert.deepEqual(await read(),fixture.step);await snapshot(kind+'-walked');
     const after=await read();await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),after);
     await click(p.getByRole('button',{name:l.title,exact:true}));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'wall breach, real passage and exact resume');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
