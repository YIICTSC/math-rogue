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
import {neighbor,floorKey,cellPoint,ENTRY_CELL} from './${dir}/world';
import {effectiveMoveRange,enemyEffectiveReach,enemyCanHit,moveRange,tacticalSight,targetMoveRange,tacticalBreach,BREACH_FOCUS,canTacticalStep,coverAt,approachParty} from './${dir}/fieldTactics';
import {residentsAt} from './${dir}/world';
import {partyRepositionChoices} from './${dir}/partyTactics';
import {dailySurface,surfaceKey} from './${dir}/outdoor';
import {heightAt} from './${dir}/battleElevation';
import {preparationReady} from './${dir}/combatDiscipline';
import {itineraryGoals,itineraryPath} from './${dir}/dungeonItinerary';
import {DUNGEON_SUPPLIES,SUPPLY_LIMIT,supplyStatus,supplyCount} from './${dir}/dungeonSupply';
import {carriedWeight} from './${dir}/frontierState';
import {dungeonSurveyStatus,surveyReward} from './${dir}/dungeonSurvey';
import {ORIGINS} from './${dir}/content';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
const act=(s,a)=>play(s,{...a,revision:s.revision});



window.seed=lang=>{
 localStorage.clear();let first,second,models=0,rejections=0,restores=0,malformed=0,walked=0;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const key='learning_rogue_school_trpg_adventure_v1';
 const saved=s=>{localStorage.removeItem(key);check(saveAdventure(s,null)==='saved','valid save');check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact restore');restores++};
 const modeFor=i=>i%2?'salvage':'survey';
 for(let i=0;i<100&&(models<12||!first||!second);i++){
  const mode=modeFor(i);let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',origin:Object.keys(ORIGINS)[i%Object.keys(ORIGINS).length],runKind:'wander',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'survey-'+i);
  s=act(s,{type:'enter',layoutVersion:2});const f=fieldFloor(s),k=floorKey(s.location,1);
  Object.assign(s.goods,{timber:5,ore:3,tonic:6,strongTonic:2,lantern:8,ration:6,fieldKit:3});
  const pathsFromSafe=from=>pathsFrom(from,n=>f.open.has(n)&&!['guardian','pack','runes','trap','stairs'].includes(f.features[n]));
  const site=[...pathsFromSafe(ENTRY_CELL).keys()].find(c=>{if(c===ENTRY_CELL||f.features[c]||pathsFromSafe(ENTRY_CELL).get(c).steps>2)return false;const clone=structuredClone(s);clone.delve.cell=c;clone.floors[k].seen.push(c);return supplyStatus(clone)?.site});
  if(site===undefined)continue;
  const initialPath=pathTo(pathsFromSafe(ENTRY_CELL),ENTRY_CELL,site);
  for(const c of initialPath)s=act(s,{type:'move',direction:'forward',target:c});
  // Explore and collect one prior feature when reachable; it must never count after accepting.
  const prior=Object.keys(f.features).map(Number).find(c=>['cache','vein'].includes(f.features[c])&&pathsFromSafe(site).get(c)?.steps<=5);
  if(prior===undefined)continue;
  for(const c of pathTo(pathsFromSafe(site),site,prior))s=act(s,{type:'move',direction:'forward',target:c});
  s=act(s,{type:'feature',verb:'inspect'});s=act(s,{type:'feature',verb:f.features[prior]==='cache'?'open':'harvest'});
  while(s.delve.cell!==ENTRY_CELL){const next=act(s,{type:'dungeon-itinerary',goal:ENTRY_CELL});if(next===s)break;s=next;}
  if(s.delve.cell!==ENTRY_CELL)continue;
  const options=Object.keys(f.features).map(Number).filter(c=>['cache','vein','sanctum'].includes(f.features[c])&&c!==prior&&pathsFromSafe(site).has(c));
  const target=mode==='survey'?options.find(c=>pathTo(pathsFromSafe(site),site,c).filter(n=>!s.floors[k].seen.includes(n)).length>=6):options.find(c=>['cache','vein'].includes(f.features[c]));
  const secondTarget=mode==='salvage'?options.find(c=>c!==target&&['cache','vein'].includes(f.features[c])&&pathsFromSafe(target??site).has(c)):undefined;
  if(target===undefined||mode==='salvage'&&secondTarget===undefined)continue;
  const before=JSON.stringify(s),start={type:'dungeon-survey',operation:'start',mode,depth:1};
  const begun=act(s,start);if(begun===s)continue;
  check(JSON.stringify(s)===before,'start mutated');const at=dungeonSurveyStatus(begun);check(at.progress.walked===0&&at.progress.inspected===0&&at.progress.salvaged===0,'prior actions not excluded');
  const reject=(state,a)=>{check(act(state,a)===state,'accepted rejected action '+JSON.stringify(a));rejections++};
  const report={type:'dungeon-survey',operation:'report',depth:1};
  reject(begun,start);reject(begun,report);reject(begun,{...report,depth:2});check(play(s,{...start,revision:s.revision-1})===s,'stale');rejections++;
  let legacy=structuredClone(s);delete legacy.floors[k].layoutVersion;reject(legacy,start);
  let cancelled=act(begun,{type:'dungeon-survey',operation:'abandon',depth:1});check(cancelled!==begun&&!cancelled.floors[k].survey&&cancelled.gold===begun.gold,'abandon no reward');
  const steps=[];let current=begun;const push=(a,tag)=>{const next=act(current,a);check(next!==current,'real action rejected '+JSON.stringify(a));steps.push({tag,a,s:next});current=next;return next;};
  for(const c of initialPath)push({type:'move',direction:'forward',target:c},'move');
  check(dungeonSurveyStatus(current).progress.walked===0,'previsited supply site counted');
  reject(current,report);reject(current,{type:'dungeon-survey',operation:'abandon',depth:1});
  push({type:'dungeon-supply',operation:'build',cell:site,depth:1},'build');
  push({type:'dungeon-supply',operation:'store',cell:site,depth:1,good:'lantern',amount:2},'store');
  const stashed=current;push({type:'leave-delve'},'leave');const left=current;
  check(left.floors[k].survey.mode===mode&&left.floors[k].supplyCache.goods.lantern===2,'persist town');
  reject(left,report);
  push({type:'enter',layoutVersion:2},'enter');
  push({type:'dungeon-itinerary',goal:site},'route');
  push({type:'dungeon-supply',operation:'take',cell:site,depth:1,good:'lantern',amount:2},'take');
  check(current.goods.lantern===stashed.goods.lantern+2,'true supply recovery');
  const resume=current;
  for(const c of pathTo(pathsFromSafe(site),site,target))push({type:'move',direction:'forward',target:c},'move');
  if(mode==='survey'){
   push({type:'feature',verb:'inspect'},'inspect');
   check(dungeonSurveyStatus(current).progress.walked===6&&dungeonSurveyStatus(current).progress.inspected===1,'survey progress');
  }else{
   push({type:'feature',verb:f.features[target]==='cache'?'open':'harvest'},'feature');
   for(const c of pathTo(pathsFromSafe(target),target,secondTarget))push({type:'move',direction:'forward',target:c},'move');
   push({type:'feature',verb:f.features[secondTarget]==='cache'?'open':'harvest'},'feature');
   check(dungeonSurveyStatus(current).progress.salvaged===2,'salvage progress');
  }
  check(dungeonSurveyStatus(current).progress.done,'objective incomplete');const complete=current;reject(complete,report);
  while(current.delve.cell!==ENTRY_CELL)push({type:'dungeon-itinerary',goal:ENTRY_CELL},'route');
  const ready=current,rwd=surveyReward(mode,1);
  push(report,'report');const finished=current;
  check(finished.gold===ready.gold+rwd.gold&&finished.goods[rwd.good]===ready.goods[rwd.good]+1,'actual reward');
  check(finished.floors[k].survey.reportedAt===finished.time,'reported marker');
  reject(finished,report);reject(finished,start);reject(finished,{type:'dungeon-survey',operation:'abandon',depth:1});const finishedTown=act(finished,{type:'leave-delve'}),finishedReentry=act(finishedTown,{type:'enter',layoutVersion:2});reject(finishedReentry,report);reject(finishedReentry,start);
  for(const state of [s,begun,stashed,left,resume,complete,finished])saved(state);
  for(const corrupt of [x=>x.mode='bogus',x=>x.startedAt=-1,x=>x.seenBefore=[],x=>x.seenBefore.push(-1),x=>x.inspectedBefore.push(-1),x=>x.clearedBefore.push(-1),x=>x.walked.push(ENTRY_CELL),x=>x.reportedAt=0,x=>x.extra=true]){
   const bad=structuredClone(begun);corrupt(bad.floors[k].survey);localStorage.removeItem(key);check(saveAdventure(bad,null)!=='saved','malformed accepted');malformed++;
  }
  models++;walked+=steps.filter(q=>q.tag==='move').length;
  const fixture={s,begun,steps,mode,site,finished};
  if(mode==='survey')first??=fixture;else second??=fixture;
 }
 check(first&&second&&models>=12,'fixtures missing');window.fixtures={first,second};
 window.direction=cell=>[0,1,2,3].find(dir=>neighbor(window.read().delve.cell,dir)===cell);
 window.openFixture=kind=>{localStorage.removeItem(key);check(saveAdventure(window.fixtures[kind].s,null)==='saved','fixture');root.render(<SchoolTrpgEntry key={lang+kind} languageMode={lang} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.openFixture('first');return {models,rejections,restores,malformed,walked};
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



   const accept=async(old,selector,expected)=>{await click(selector);await p.waitForFunction(n=>window.read().revision>n,old.revision);assert.deepEqual(await read(),expected);};
   const idx=modes.findIndex(x=>x[0]===lang);
   const labelMap=['見取り図','Automap','みとりず'][idx],labelExplore=['探索メニュー','Explore options','たんさく メニュー'][idx];
   const boxCheck=async selector=>{const target=p.locator(selector);await target.scrollIntoViewIfNeeded();const box=await target.boundingBox();assert(box&&box.width>40&&box.x>=(safe?.left??0)-1&&box.x+box.width<=width-(safe?.right??0)+1,JSON.stringify(box));};
   const btn=name=>p.getByRole('button',{name,exact:true});
   const close=async()=>{const x=btn(l.close);if(await x.count())await click(x);};
   const ensureMenu=async()=>{if(!await p.locator('.sa-screen-dialog').count())await click(btn(labelExplore));};
   for(const kind of ['first','second']){
    if(kind!=='first')await p.evaluate(kind=>window.openFixture(kind),kind);const f=await p.evaluate(kind=>window.fixtures[kind],kind);
    if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.expected.json',JSON.stringify(f));}
    await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.s);
    await ensureMenu();await boxCheck('[data-survey-start="'+f.mode+'"]');await snapshot(kind+'-offer');await accept(f.s,'[data-survey-start="'+f.mode+'"]',f.begun);await close();
    let current=f.begun;
    for(const step of f.steps){
      const {tag,a,s:expected}=step;
      if(tag==='move'){await close();const dir=await p.evaluate(c=>window.direction(c),a.target);await accept(current,['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][dir],expected);}
      if(tag==='build'){await ensureMenu();await accept(current,'[data-supply-build]',expected);}
      if(tag==='store'||tag==='take'){
        if(tag==='take')await click('[data-supply-open]');else await ensureMenu();
        await click('[data-supply-good="lantern"]');await click('[data-supply-more]');await accept(current,'[data-supply-'+tag+']',expected);await snapshot(kind+'-'+tag);await close();
      }
      if(tag==='leave'){await close();await accept(current,btn(l.return),expected);}
      if(tag==='enter'){await click(btn(['町の案内','Town activities','まちの あんない'][idx]));await accept(current,btn(['遺跡へ入る','Enter the ruins','いせきへ はいる'][idx]),expected);}
      if(tag==='route'){await close();await click(btn(labelMap));await click('[data-itinerary-goal="'+a.goal+'"]');await boxCheck('[data-itinerary-travel]');await accept(current,'[data-itinerary-travel]',expected);}
      if(tag==='inspect'){await ensureMenu();await accept(current,btn(['調べる','Inspect','しらべる'][idx]),expected);await close();}
      if(tag==='feature'){await close();await accept(current,btn(a.verb==='open'?['宝箱を開ける','Open chest','たからばこを あける'][idx]:['素材を採る','Take materials','そざいを とる'][idx]),expected);}
      if(tag==='report'){
        await ensureMenu();await boxCheck('[data-survey-report]');await snapshot(kind+'-ready');
        assert.equal(await p.locator('[data-survey-hud]').getAttribute('data-survey-hud'),'return');await accept(current,'[data-survey-report]',expected);await snapshot(kind+'-reported');await close();
        assert.equal(await p.locator('[data-survey-hud]').getAttribute('data-survey-hud'),'reported');
      }
      current=expected;
    }
    assert.deepEqual(await read(),f.finished);await click(btn(l.title));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.finished);
    await click(btn(l.title));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'survey and salvage complete through actual town and cache return');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
