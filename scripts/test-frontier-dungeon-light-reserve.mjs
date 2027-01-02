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
import {neighbor,floorKey,cellPoint,ENTRY_CELL,addressKey} from './${dir}/world';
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



import {litStep,stepLightCost,litLeg} from './${dir}/dungeonItinerary';
window.seed=lang=>{
 let fixtures={},models=0,rejections=0,restores=0,interruptions=0,oilCap=0,scouts=0;
 const key='learning_rogue_school_trpg_adventure_v1';
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const saved=s=>{localStorage.removeItem(key);check(saveAdventure(s,null)==='saved','valid save');check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact restore');restores++};
 for(let i=0;i<260&&models<12;i++){
  let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',origin:Object.keys(ORIGINS)[i%Object.keys(ORIGINS).length],calling:i%2?'scout':'vanguard',runKind:'wander',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:false}},'light-reserve-'+i);
  const depth=i<2?1:2+i%17;if(depth>1)s.deepest[addressKey(s.location)]=depth-1;
  s=act(s,{type:'enter',floor:depth,layoutVersion:2});const f=fieldFloor(s),r=recordFor(s,depth),k=floorKey(s.location,depth);
  r.seen=[...f.open];r.cleared=Object.keys(f.features).map(Number).filter(n=>!['guardian','stairs','cache','vein','sanctum'].includes(f.features[n]));
  s.goods.lantern=3;
  const plans=itineraryGoals(s).filter(q=>q.goal!==ENTRY_CELL&&q.reachable&&q.path.length>=5);
  const plan=plans.sort((a,b)=>b.path.length-a.path.length)[0];if(!plan)continue;
  s.delve.light=stepLightCost(s,plan.path[0],s.delve.threat+1)+1;
  const q=itineraryGoals(s).find(p=>p.goal===plan.goal);
  if(q.light!==0||q.lit.steps<1||q.oil.steps<=q.lit.steps||q.oil.used!==1)continue;
  if(models>=10&&!oilCap&&q.oil.steps===Math.min(12,q.path.length))continue;
  const request={type:'dungeon-itinerary',goal:q.goal};
  const old=JSON.stringify(s),lit=act(s,{...request,lightPolicy:'lit'}),oil=act(s,{...request,lightPolicy:'oil'}),ordinary=act(s,request);
  check(JSON.stringify(s)===old,'input mutation');
  check(lit.delve.cell===q.path[q.lit.steps-1]&&lit.delve.light===q.lit.light&&lit.goods.lantern===3,'reserve stop');
  check(oil.delve.cell===q.path[q.oil.steps-1]&&oil.delve.light===q.oil.light&&oil.goods.lantern===2,'one real oil');
  check(lit.delve.threat===s.delve.threat+q.lit.steps&&oil.delve.threat===s.delve.threat+q.oil.steps,'actual steps');
  check(ordinary.delve.light===0&&ordinary.goods.lantern===3,'ordinary path unchanged');
  let manual=s,used=0;
  for(const cell of q.path.slice(0,q.oil.steps)){
    const next=litStep(manual,cell,manual.delve.threat+1,manual.delve.light,1-used);
    check(next.allowed,'manual forecast');
    if(next.refill){manual=act(manual,{type:'use',good:'lantern'});used++;}
    manual=act(manual,{type:'move',direction:'forward',target:cell});
  }
  check(manual.hp===oil.hp&&manual.time===oil.time&&manual.delve.cell===oil.delve.cell&&manual.delve.light===oil.delve.light&&manual.fatigue===oil.fatigue&&manual.goods.lantern===oil.goods.lantern,'manual refill/steps differs');
  const reject=(state,a)=>{check(act(state,a)===state,'accepted reject '+JSON.stringify(a));rejections++};
  reject(s,{...request,lightPolicy:'unknown'});reject(s,{...request,goal:-1,lightPolicy:'oil'});
  check(play(s,{...request,lightPolicy:'oil',revision:s.revision-1})===s,'stale');rejections++;
  const noOil=structuredClone(s);noOil.goods.lantern=0;reject(noOil,{...request,lightPolicy:'oil'});
  const dark=structuredClone(s);dark.delve.light=0;reject(dark,{...request,lightPolicy:'lit'});
  const legacy=structuredClone(s);delete legacy.floors[k].layoutVersion;reject(legacy,{...request,lightPolicy:'oil'});
  const combat=structuredClone(s);combat.delve.encounter={};reject(combat,{...request,lightPolicy:'oil'});
  const outdoor=structuredClone(s);outdoor.delve.surface=true;reject(outdoor,{...request,lightPolicy:'oil'});
  const ambush=structuredClone(s);ambush.delve.threat=5;ambush.frontier.alert={value:10,time:ambush.time};
  ambush.delve.light=stepLightCost(ambush,q.path[0],6)+1;
  const adjustment=itineraryGoals(ambush).find(p=>p.goal===q.goal);
  if(adjustment?.oil.used){const interrupted=act(ambush,{...request,lightPolicy:'oil'});if(interrupted.delve.encounter){check(interrupted.delve.threat===6&&interrupted.goods.lantern===3,'oil spent before patrol interruption');interruptions++;}}
  // No reserve may be spent twice, even on a long leg. Already lit legs don't need a flask.
  if(q.oil.steps<Math.min(12,q.path.length))oilCap++;
  if(s.character.calling==='scout')scouts++;
  const enough=structuredClone(s);enough.delve.light=24;const bright=itineraryGoals(enough).find(p=>p.goal===q.goal);if(bright&&!bright.oil.used)reject(enough,{...request,lightPolicy:'oil'});
  for(const state of [s,lit,oil,ordinary])saved(state);
  models++;fixtures.first??={s,lit,oil,request,q};
 }
 check(models===12&&scouts>0&&interruptions>0&&oilCap>0,'insufficient fixtures '+JSON.stringify({models,scouts,interruptions}));window.fixtures=fixtures;
 window.openFixture=()=>{localStorage.removeItem(key);check(saveAdventure(fixtures.first.s,null)==='saved','fixture');root.render(<SchoolTrpgEntry key={Math.random()} languageMode={lang} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.openFixture();return {models,rejections,restores,interruptions,oilCap,scouts};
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
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,ignoreDefaultArgs:process.env.LOCAL_SHM?['--disable-dev-shm-usage']:undefined,args:['--no-sandbox',...(process.env.LOCAL_SHM?[]:['--disable-dev-shm-usage']),'--disable-gpu','--mute-audio']});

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
   const l=labels[lang],p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.text().startsWith('TRAP MODEL'))console.log(m.text())});p.setDefaultTimeout(35000);
   const safe=width===390?{top:44,bottom:34,left:0,right:0}:width===568?{top:0,bottom:21,left:34,right:34}:null;
   if(safe){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
   await p.goto(origin);console.log('Page ready',width);
   for(const f of ['adventure','frontierLayout','cityField','cityInterior','regionExpedition','communityCoop','publicWorks','workshopCatalog','townPlaza','frontierCombat','frontierParameters','homesteadField'])await p.addStyleTag({path:dir+'/'+f+'.css'});
   await p.addScriptTag({url:origin+'/w141-proof.js'});const details=await p.evaluate(mode=>window.seed(mode),lang);console.log('Model proof',width,details);
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;width===1200?await a.first().click():await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};



   const idx=modes.findIndex(x=>x[0]===lang),f=await p.evaluate(()=>window.fixtures.first);
   if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.expected.json',JSON.stringify(f));}
   for(const policy of ['lit','oil']){
    if(policy==='oil')await p.evaluate(async()=>{window.openFixture();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
    await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.s);
    await click(p.getByRole('button',{name:['見取り図','Automap','みとりず'][idx],exact:true}));await p.locator('[data-dungeon-itinerary]').waitFor();
    await click('[data-itinerary-goal="'+f.q.goal+'"]');
    const target=p.locator('[data-itinerary-light="'+policy+'"]');await target.scrollIntoViewIfNeeded();const box=await target.boundingBox();
    assert(box&&box.width>40&&box.x>=(safe?.left??0)-1&&box.x+box.width<=width-(safe?.right??0)+1,JSON.stringify(box));
    assert.deepEqual(await read(),f.s);await snapshot(policy+'-preview');
    await click(target);await p.waitForFunction(n=>window.read().revision>n,f.s.revision);assert.deepEqual(await read(),f[policy]);await snapshot(policy+'-result');
    await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f[policy]);
    await click(p.getByRole('button',{name:l.title,exact:true}));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'two actual itinerary light policies / exact resume');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
