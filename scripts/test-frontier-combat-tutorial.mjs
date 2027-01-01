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
 const b=fight.delve.encounter;
 for(const a of window.steps(fight)){
  if(heightAt(b,a.cell)!==heightAt(b,fight.delve.cell))continue;
  const next=act(fight,{type:'tactical-step',cell:a.cell});
  if(!next.delve?.encounter||next.hp!==fight.hp||next.fatigue!==fight.fatigue||next.delve.encounter.tactics.movement!==2)continue;
  const back=window.steps(next).find(x=>x.cell===fight.delve.cell&&x.cost===2);
  if(!back)continue;
  const last=act(next,{type:'tactical-step',cell:back.cell});
  if(last.delve?.encounter?.tactics.movement!==0||last.hp!==fight.hp||last.fatigue!==fight.fatigue)continue;
  const round=act(last,{type:'combat',move:'guard',target:0});
  if(round.delve?.encounter?.tactics.movement!==3||round.delve.encounter.turn!==2)continue;
  const middle=act(next,{type:'combat',move:'guard',target:0});
  if(!middle.delve?.encounter)continue;
  const attack=['strike','spark'].find(m=>{const result=act(middle,{type:'combat',move:m,target:0});return result!==middle&&result.delve?.encounter});
  if(!attack)continue;
  const advanced=act(act(middle,{type:'combat',move:attack,target:0}),{type:'combat-preparation',id:'readyGuard',target:0});
  if(advanced.delve?.encounter?.preparedTurn!==advanced.delve?.encounter?.turn)continue;
  return {fight,a,back,next,last,round,attack};
 }
 return null;
}
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_frontier_battle_motion','off');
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
   proofs++;
   selected??=s;
 }
 if(!selected||proofs<8)throw Error('only '+proofs+' fixtures');
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 if(saveAdventure(selected,null)!=='saved')throw Error('seed save failed');
 window.renderGame(mode);
 return {proofs,rejected,roundTrips};
};
window.route=()=>{const p=plan(window.read());return [p.a,p.back,p.attack]};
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
   const intro=p.locator('.sa-combat-lesson').first();await intro.waitFor();assert.equal(await intro.locator('li').count(),3);
   const advanced=p.locator('.sa-combat-advanced');await advanced.locator('summary').click();assert.equal(await advanced.locator('ol').count(),2);assert.equal(await advanced.locator('ol').first().locator('li').count(),3);assert.equal(await advanced.locator('ol').last().locator('li').count(),3);assert(await advanced.locator('[data-advanced-practice-start]').isVisible());
   await snapshot('advanced');await advanced.locator('summary').click();
   await click(p.locator('.sa-battle-continue.sa-primary'));
   const guide=p.locator('.sa-combat-practice');await guide.waitFor();assert.equal(await guide.getAttribute('data-practice-count'),'0');
   const safeBox=async a=>{const b=await a.boundingBox();assert(b);if(safe)assert(b.x>=safe.left-1&&b.y>=safe.top-1&&b.x+b.width<=width-safe.right+1&&b.y+b.height<=height-safe.bottom+1,JSON.stringify(b));};
   await safeBox(guide);await snapshot('move');
   const pad=p.locator('[data-field-pad=tactical-move]');
   s=await change(s,pad.locator('[data-tactical-move="'+route[0].dir+'"]'));
   assert.equal(await guide.getAttribute('data-practice-count'),'1');
   const guard=p.getByRole('button',{name:l.guard,exact:true}).first();
   await safeBox(guard);s=await change(s,guard);assert.equal(await guide.getAttribute('data-practice-count'),'2');
   await snapshot('attack');
   const spark=lang==='JAPANESE'?'星灯':lang==='ENGLISH'?'Spell':'ほしあかり';
   const attack=route[2]==='strike'?p.getByRole('button',{name:l.strike,exact:true}).first():p.locator('.sa-tactical-moves button').filter({hasText:new RegExp(spark)}).first();
   if(await attack.count()===0)throw Error('attack selector');
   s=await change(s,attack);assert.equal(await guide.getAttribute('data-practice-count'),'3');assert.equal(await guide.getAttribute('data-practice-next'),'done');await snapshot('complete');
   await click(p.getByRole('button',{name:l.tech,exact:true}).first());const pre=p.locator('[data-combat-preparation=readyGuard]');await pre.waitFor();
   const previous=s;s=await change(s,pre);assert.equal(s.focus,previous.focus-2);assert.equal(s.delve.encounter.turn,previous.delve.encounter.turn);
   await click(p.getByRole('button',{name:l.close,exact:true}).first());assert.equal(await guide.getAttribute('data-practice-prep'),'true');await snapshot('advanced-success');
   await click(guide.locator('button'));assert.equal(await guide.count(),0);
   await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());assert.deepEqual(await read(),s);
   const menu=p.getByRole('button',{name:lang==='JAPANESE'?/戦闘メニュー/:lang==='ENGLISH'?/Battle options/:/せんとう メニュー/}).first();await click(menu);
   const help=p.getByRole('button',{name:lang==='JAPANESE'?'戦い方':lang==='ENGLISH'?'Combat tutorial':'たたかいかた',exact:true});await click(help);
   await p.locator('.sa-combat-lesson').first().waitFor();await click(p.locator('.sa-battle-continue').last());assert.equal(await guide.count(),0);assert.deepEqual(await read(),s);
   assert.deepEqual(errors,[]);console.log('PASS',width,'actual movement guard attack, guide completion, dismiss, reopen, exact save');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
