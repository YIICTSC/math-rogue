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



import {reconChoices,reconHere,RECON_LIGHT} from './${dir}/dungeonRecon';
window.seed=lang=>{
 localStorage.clear();let first,models=0,rejections=0,restores=0,malformed=0,features=0;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const key='learning_rogue_school_trpg_adventure_v1';
 const saved=s=>{localStorage.removeItem(key);check(saveAdventure(s,null)==='saved','valid save');check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact restore');restores++};
 for(let i=0;i<180&&models<12;i++){
  let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',origin:Object.keys(ORIGINS)[i%Object.keys(ORIGINS).length],runKind:'wander',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'recon-'+i);
  s=act(s,{type:'enter',layoutVersion:2});const f=fieldFloor(s),k=floorKey(s.location,1);
  Object.assign(s.goods,{timber:5,ore:3,tonic:6,strongTonic:2,lantern:8,ration:6});
  const paths=pathsFrom(ENTRY_CELL,n=>f.open.has(n)&&!f.features[n]);
  const candidates=[...paths.keys()].flatMap(from=>{const lag=pathTo(paths,ENTRY_CELL,from);if(lag.length>5)return [];return [0,1,2,3].flatMap(d=>{const cell=neighbor(from,d);return f.open.has(cell)&&f.features[cell]&&cell!==ENTRY_CELL?[{from,cell,lag}]:[]})});
  const chosen=candidates.find(q=>['trap','pack','cache','vein','runes','guardian','sanctum'].includes(f.features[q.cell]));
  if(!chosen)continue;
  const {from,cell,lag}=chosen;
  s=act(s,{type:'dungeon-survey',operation:'start',mode:'survey',depth:1});
  const steps=[];let current=s;
  const push=(a,tag)=>{const next=act(current,a);check(next!==current,'action rejected '+JSON.stringify(a));steps.push({tag,a,s:next});current=next;return next;};
  for(const c of lag)push({type:'move',direction:'forward',target:c},'move');
  if(current.delve.cell!==from||current.delve.encounter||current.delve.light<RECON_LIGHT||!reconChoices(current).some(q=>q.cell===cell))continue;
  const reject=(state,a)=>{check(act(state,a)===state,'accepted rejected action '+JSON.stringify(a));rejections++};
  const scout={type:'dungeon-recon',cell,from,depth:1};
  reject(current,{...scout,from:cell});reject(current,{...scout,depth:2});reject(current,{...scout,cell:from});reject(current,{...scout,cell:-1});
  check(play(current,{...scout,revision:current.revision-1})===current,'stale');rejections++;
  const dark=structuredClone(current);dark.delve.light=1;reject(dark,scout);
  const legacy=structuredClone(current);delete legacy.floors[k].layoutVersion;reject(legacy,scout);
  const before=current,old=JSON.stringify(before),progress=dungeonSurveyStatus(before).progress;
  push(scout,'scout');
  const observed=current;
  check(JSON.stringify(before)===old,'input mutation');
  check(observed.delve.light===before.delve.light-2,'light charge');
  for(const x of ['hp','time','gold','goods','focus','rng','fatigue','xp'])check(JSON.stringify(before[x])===JSON.stringify(observed[x]),'changed '+x);
  check(observed.delve.cell===from&&observed.delve.threat===before.delve.threat,'moved or threat');
  check(JSON.stringify(observed.floors[k].seen)===JSON.stringify(before.floors[k].seen)&&JSON.stringify(dungeonSurveyStatus(observed).progress)===JSON.stringify(progress),'scouted counted');
  check(!itineraryGoals(observed).some(q=>q.goal===cell),'unvisited destination leaked');
  check(reconHere(observed).length===1&&reconHere(observed)[0].cell===cell&&reconHere(observed)[0].terrain===terrainAt(before,cell,1),'wrong report');reject(observed,scout);
  reject(observed,{type:'dungeon-itinerary',goal:cell});
  push({type:'leave-delve'},'leave');const town=current;reject(town,scout);check(town.floors[k].recon.length===1,'lost on town');
  push({type:'enter',layoutVersion:2},'enter');
  for(const c of lag){push({type:'move',direction:'forward',target:c},'move');if(current.delve.encounter)break;}
  if(current.delve.cell!==from||current.delve.encounter)continue;
  check(reconHere(current).length===1,'lost before actual visit');
  const beforeVisit=current;
  push({type:'move',direction:'forward',target:cell},'visit');
  check(current.delve.cell===cell&&!current.floors[k].recon&&current.floors[k].seen.includes(cell),'visit did not replace');
  check(dungeonSurveyStatus(current).progress.walked===Math.min(6,dungeonSurveyStatus(beforeVisit).progress.walked+1),'walk not counted');
  const finished=current;
  for(const state of [s,before,observed,town,beforeVisit,finished])saved(state);
  for(const corrupt of [
   r=>r.recon=[],r=>r.recon={},r=>r.recon[0].terrain='bogus',r=>r.recon[0].cell=ENTRY_CELL,r=>r.recon[0].cell=-1,
   r=>r.recon[0].extra=true,r=>delete r.recon[0].from,r=>r.recon.push({...r.recon[0]}),r=>r.recon[0].from=cell,
   r=>r.seen.push(cell),r=>delete r.layoutVersion,r=>r.seen=r.seen.filter(c=>c!==from)
  ]){const bad=structuredClone(observed);corrupt(bad.floors[k]);localStorage.removeItem(key);check(saveAdventure(bad,null)!=='saved','malformed accepted');malformed++;}
  // A real nearby changing surface does not alter the historic observation.
  const wet=structuredClone(before);check(pourAt(wet,cell,'water'),'wet setup');const revealed=act(wet,scout);
  check(revealed!==wet&&reconHere(revealed)[0].terrain==='puddle','hazard was not recorded');
  // Existing map skill must supersede the report rather than make the save invalid.
  const echo=structuredClone(observed);echo.frontier.gifts.echo=1;echo.focus=Math.max(echo.focus,2);const mapped=act(echo,{type:'field',operation:{kind:'invoke',id:'echo'}});
  check(mapped!==echo&&mapped.floors[k].seen.includes(cell)&&!mapped.floors[k].recon,'echo must supersede recon');saved(mapped);
  models++;features++;if(!first||f.features[cell]==='trap'&&first.feature!=='trap')first={s,steps,cell,from,finished,feature:f.features[cell]};console.log('RECON MODEL pass',models,f.features[cell]);
 }
 check(first&&models>=12,'fixtures missing');window.fixture=first;
 window.direction=cell=>[0,1,2,3].find(dir=>neighbor(window.read().delve.cell,dir)===cell);
 localStorage.removeItem(key);check(saveAdventure(first.s,null)==='saved','fixture');root.render(<SchoolTrpgEntry languageMode={lang} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
 return {models,rejections,restores,malformed,features};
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
   const l=labels[lang],p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.text().startsWith('RECON MODEL'))console.log(m.text())});p.setDefaultTimeout(25000);
   const safe=width===390?{top:44,bottom:34,left:0,right:0}:width===568?{top:0,bottom:21,left:34,right:34}:null;
   if(safe){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
   await p.goto(origin);console.log('Page ready',width);
   for(const f of ['adventure','frontierLayout','cityField','cityInterior','regionExpedition','communityCoop','publicWorks','workshopCatalog','townPlaza','frontierCombat','frontierParameters','homesteadField'])await p.addStyleTag({path:dir+'/'+f+'.css'});
   await p.addScriptTag({url:origin+'/w141-proof.js'});const details=await p.evaluate(mode=>window.seed(mode),lang);console.log('Model proof',width,details);
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().scrollIntoViewIfNeeded();width===1200?await a.first().click():await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};



   const accept=async(old,selector,expected)=>{await click(selector);await p.waitForFunction(n=>window.read().revision>n,old.revision);assert.deepEqual(await read(),expected);};
   const idx=modes.findIndex(x=>x[0]===lang);
   const labelMap=['見取り図','Automap','みとりず'][idx],labelExplore=['探索メニュー','Explore options','たんさく メニュー'][idx];
   const boxCheck=async selector=>{const target=p.locator(selector);await target.scrollIntoViewIfNeeded();const box=await target.boundingBox();assert(box&&box.width>40&&box.x>=(safe?.left??0)-1&&box.x+box.width<=width-(safe?.right??0)+1,JSON.stringify(box));};
   const btn=name=>p.getByRole('button',{name,exact:true});
   const close=async()=>{const x=btn(l.close);if(await x.count())await click(x);};
   const ensureMenu=async()=>{if(!await p.locator('.sa-screen-dialog').count())await click(btn(labelExplore));};
   const f=await p.evaluate(()=>window.fixture);
   if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.expected.json',JSON.stringify(f));}
   await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.s);
   let current=f.s;
   for(const step of f.steps){
    const {tag,a,s:expected}=step;
    if(tag==='move'||tag==='visit'){await close();const dir=await p.evaluate(c=>window.direction(c),a.target);await accept(current,['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][dir],expected);}
    if(tag==='scout'){
      await ensureMenu();await boxCheck('[data-recon-scout="'+a.cell+'"]');await snapshot('recon-before');await accept(current,'[data-recon-scout="'+a.cell+'"]',expected);
      await p.locator('[data-recon-report="'+a.cell+'"]').waitFor();await snapshot('recon-report');await close();
      await p.locator('[data-quarter-recon="'+a.cell+'"]').waitFor();await snapshot('recon-field');
      await click(btn(labelMap));await p.locator('[data-recon-map="'+a.cell+'"]').waitFor();assert.equal(await p.locator('[data-recon-map="'+a.cell+'"]').innerText(),'◉');assert.equal(await p.locator('[data-itinerary-goal="'+a.cell+'"]').count(),0);await snapshot('recon-map');await close();
    }
    if(tag==='leave'){await close();await accept(current,btn(l.return),expected);}
    if(tag==='enter'){await click(btn(['町の案内','Town activities','まちの あんない'][idx]));await accept(current,btn(['遺跡へ入る','Enter the ruins','いせきへ はいる'][idx]),expected);}
    if(tag==='visit'){assert.equal(await p.locator('[data-quarter-recon="'+a.target+'"]').count(),0);await snapshot('visit');}
    current=expected;
   }
   assert.deepEqual(await read(),f.finished);await click(btn(l.title));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.finished);
   assert.deepEqual(errors,[]);console.log('PASS',width,f.steps.length,'actual scouting, map, town return, walk and reload');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
