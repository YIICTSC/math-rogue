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



import {waymarkStatus,waymarkAt,WAYMARK_KINDS} from './${dir}/dungeonWaymark';
window.seed=lang=>{
 localStorage.clear();let first,models=0,rejections=0,restores=0,malformed=0,walked=0;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const key='learning_rogue_school_trpg_adventure_v1';
 const saved=s=>{localStorage.removeItem(key);check(saveAdventure(s,null)==='saved','valid save');check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact restore');restores++};
 for(let i=0;i<200&&models<12;i++){if(i%10===0)console.log('MARK MODEL seed',i);
  let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',origin:Object.keys(ORIGINS)[i%Object.keys(ORIGINS).length],runKind:'wander',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'waymark-'+i);
  s=act(s,{type:'enter',layoutVersion:2});const f=fieldFloor(s),k=floorKey(s.location,1);
  Object.assign(s.goods,{timber:5,ore:3,tonic:6,strongTonic:2,lantern:8,ration:6,fieldKit:3});
  const paths=pathsFrom(ENTRY_CELL,n=>f.open.has(n)&&!f.features[n]&&terrainAt(s,n,1,f)==='floor');
  const eligibleCache=new Map();const eligible=c=>{if(eligibleCache.has(c))return eligibleCache.get(c);const clone=structuredClone(s);clone.delve.cell=c;clone.floors[k].seen.push(c);const ok=waymarkStatus(clone)?.site;eligibleCache.set(c,ok);return ok};
  const goal=[...paths.keys()].find(c=>{const path=pathTo(paths,ENTRY_CELL,c);return path.length>=4&&path.length<=7&&path.filter(eligible).length>=3});
  if(goal===undefined)continue;
  const path=pathTo(paths,ENTRY_CELL,goal),sites=path.filter(eligible).slice(0,3);
  const start={type:'dungeon-survey',operation:'start',mode:'survey',depth:1};
  s=act(s,start);const steps=[];let current=s;
  const push=(a,tag)=>{const next=act(current,a);check(next!==current,'action rejected '+JSON.stringify(a));steps.push({tag,a,s:next});current=next;return next;};
  const reject=(state,a)=>{check(act(state,a)===state,'accepted rejected action '+JSON.stringify(a));rejections++};
  const place=(cell,kind)=>({type:'dungeon-waymark',operation:'set',cell,depth:1,kind});
  const remove=cell=>({type:'dungeon-waymark',operation:'remove',cell,depth:1});
  reject(current,place(ENTRY_CELL,'junction'));reject(current,remove(ENTRY_CELL));reject(current,place(sites[0],'junction'));
  const mark=(cell,kind)=>{const old=current,progress=dungeonSurveyStatus(old)?.progress;push(place(cell,kind),'mark');
    for(const x of ['time','hp','gold','goods','focus'])check(JSON.stringify(old[x])===JSON.stringify(current[x]),'mark changed '+x);
    check(JSON.stringify(old.delve)===JSON.stringify(current.delve),'mark changed delve');
    check(JSON.stringify(progress)===JSON.stringify(dungeonSurveyStatus(current)?.progress),'survey altered');
  };
  for(const c of path.slice(0,path.indexOf(sites[2])+1)){
   push({type:'move',direction:'forward',target:c},'move');
   check(current.delve.cell===c&&!current.delve.encounter,'unexpected movement');
   const n=sites.indexOf(c);if(n<0)continue;
   if(n===0){
    mark(c,'junction');mark(c,'relay');mark(c,'junction');
    reject(current,place(c,'junction'));reject(current,place(c,'bogus'));reject(current,{...place(c,'relay'),depth:2});
    // Verify malformed commands cannot mutate a real saved exploration state.
    reject(current,place(c+.5,'relay'));reject(current,place(NaN,'relay'));
    reject(current,{...place(c,'relay'),operation:'rename'});reject(current,{...remove(c),depth:NaN});
    check(play(current,{...place(c,'relay'),revision:current.revision-1})===current,'stale');rejections++;
    reject(current,{type:'dungeon-supply',operation:'build',cell:c,depth:1});
    reject(current,{type:'place-dungeon-beacon',cell:c,depth:1});
    reject(current,{type:'plan-dungeon-revisit',source:c,target:sites[1],depth:1,mode:'rest'});
    let wet=structuredClone(current);check(pourAt(wet,c,'water')&&terrainAt(wet,c,1)==='puddle','wet mark fixture');reject(wet,place(c,'relay'));check(act(wet,remove(c))!==wet,'wet mark removable');
    let legacy=structuredClone(current);delete legacy.floors[k].layoutVersion;reject(legacy,place(c,'relay'));
   }
   if(n===1){reject(current,place(c,'junction'));reject(current,remove(sites[0]));mark(c,'relay');}
   if(n===2)mark(c,'return');
  }
  const marked=current;check(marked.floors[k].waymarks.length===3,'three markers');
  check(itineraryGoals(marked).filter(x=>x.waymark).length===3,'three goals');
  push({type:'leave-delve'},'leave');const town=current;reject(town,remove(sites[2]));
  push({type:'enter',layoutVersion:2},'enter');
  const wetTarget=structuredClone(current);wetTarget.delve.cell=sites[0];check(pourAt(wetTarget,sites[0],'water'),'wet route patch');wetTarget.delve.cell=ENTRY_CELL;check(!itineraryPath(wetTarget,sites[0]).length,'wet path must be excluded');reject(wetTarget,{type:'dungeon-itinerary',goal:sites[0]});
  const route=(goal,kind)=>{const old=current,q=itineraryPath(old,goal);check(q.length>0,'safe itinerary missing');push({type:'dungeon-itinerary',goal},'route:'+kind);if(current.delve.cell!==goal||current.time<=old.time||current.delve.encounter)return false;walked+=q.length;return true;};
  if(!route(sites[2],'return')||!route(sites[0],'junction'))continue;
  push(remove(sites[0]),'remove');check(!waymarkAt(current,sites[0]),'removed marker');check(itineraryGoals(current).filter(x=>x.waymark).length===2,'remaining goals');
  const finished=current;
  for(const state of [s,marked,town,finished])saved(state);
  for(const corrupt of [
   r=>r.waymarks=[],r=>r.waymarks={},r=>r.waymarks[0].kind='bogus',r=>r.waymarks[0].cell=ENTRY_CELL,r=>r.waymarks[0].cell=-1,
   r=>r.waymarks[0].extra=true,r=>delete r.waymarks[0].kind,r=>r.waymarks[1].cell=r.waymarks[0].cell,
   r=>r.waymarks[1].kind=r.waymarks[0].kind,r=>r.seen=r.seen.filter(c=>c!==sites[0]),r=>delete r.layoutVersion,
   r=>r.beacon=sites[0]
  ]){const bad=structuredClone(marked);corrupt(bad.floors[k]);localStorage.removeItem(key);check(saveAdventure(bad,null)!=='saved','malformed accepted');malformed++;}
  models++;console.log('MARK MODEL pass',models);first??={s,steps,sites,finished};
 }
 check(first&&models>=12,'fixtures missing');window.fixture=first;
 window.direction=cell=>[0,1,2,3].find(dir=>neighbor(window.read().delve.cell,dir)===cell);
 localStorage.removeItem(key);check(saveAdventure(first.s,null)==='saved','fixture');root.render(<SchoolTrpgEntry languageMode={lang} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
 return {models,rejections,restores,malformed,walked};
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
   const l=labels[lang],p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.text().startsWith('MARK MODEL'))console.log(m.text())});p.setDefaultTimeout(25000);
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
    if(tag==='move'){await close();const dir=await p.evaluate(c=>window.direction(c),a.target);await accept(current,['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][dir],expected);}
    if(tag==='mark'){await ensureMenu();await boxCheck('[data-waymark-place="'+a.kind+'"]');await accept(current,'[data-waymark-place="'+a.kind+'"]',expected);if(expected.floors[Object.keys(expected.floors)[0]].waymarks?.length===3){await snapshot('marks-menu');await close();await p.locator('[data-quarter-waymark="'+a.kind+'"]').waitFor();await snapshot('marks-field');}}
    if(tag==='leave'){await close();await accept(current,btn(l.return),expected);}
    if(tag==='enter'){await click(btn(['町の案内','Town activities','まちの あんない'][idx]));await accept(current,btn(['遺跡へ入る','Enter the ruins','いせきへ はいる'][idx]),expected);}
    if(tag.startsWith('route:')){
      await ensureMenu();const kind=tag.split(':')[1];await click('[data-waymark-open="'+kind+'"]');await p.locator('[data-waymark-map="'+kind+'"]').waitFor();
      assert.equal(await p.locator('[data-itinerary-waymark="'+kind+'"]').getAttribute('aria-pressed'),'true');await boxCheck('[data-itinerary-travel]');await snapshot('route-'+kind);await accept(current,'[data-itinerary-travel]',expected);
    }
    if(tag==='remove'){await close();await ensureMenu();await accept(current,'[data-waymark-remove]',expected);await close();}
    current=expected;
   }
   assert.deepEqual(await read(),f.finished);await click(btn(l.title));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.finished);
   assert.deepEqual(errors,[]);console.log('PASS',width,f.steps.length,'actual waymarks/rename/removal/travel/town/reload');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
