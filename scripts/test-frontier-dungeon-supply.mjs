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
import {ORIGINS} from './${dir}/content';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
const act=(s,a)=>play(s,{...a,revision:s.revision});


window.seed=mode=>{
 localStorage.clear();let first,second,models=0,rejections=0,restores=0,malformed=0;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const key='learning_rogue_school_trpg_adventure_v1';
 const saved=s=>{localStorage.removeItem(key);check(saveAdventure(s,null)==='saved','save valid');check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact restore');restores++};
 const op=(s,operation,extra={})=>({type:'dungeon-supply',operation,cell:s.delve.cell,depth:s.delve.floor,...extra});
 for(let i=0;i<100&&models<12;i++){
  let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',origin:Object.keys(ORIGINS)[i%Object.keys(ORIGINS).length],runKind:'wander',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'supply-'+i);
  s=act(s,{type:'enter',layoutVersion:2});
  const f=fieldFloor(s),k=floorKey(s.location,1);
  Object.assign(s.goods,{timber:5,ore:3,tonic:12,strongTonic:4,lantern:8,ration:6,fieldKit:3});
  const paths=pathsFrom(ENTRY_CELL,n=>f.open.has(n)&&!f.features[n]);
  const choices=[...paths.keys()].filter(c=>paths.get(c).steps>=2&&paths.get(c).steps<=6);
  const cell=choices.find(c=>{const clone=structuredClone(s);clone.delve.cell=c;clone.floors[k].seen.push(c);return supplyStatus(clone)?.site});
  if(cell===undefined)continue;
  for(const c of pathTo(paths,ENTRY_CELL,cell))s=act(s,{type:'move',direction:'forward',target:c});
  if(s.delve.cell!==cell||!supplyStatus(s)?.canBuild)continue;
  const before=JSON.stringify(s),buildAction=op(s,'build'),built=act(s,buildAction);
  check(built!==s&&built.goods.timber===s.goods.timber-2&&built.goods.ore===s.goods.ore-1&&built.time===s.time+1,'build cost');
  check(JSON.stringify(s)===before,'build mutated input');check(built.floors[k].supplyCache.cell===cell&&supplyCount(built.floors[k].supplyCache)===0,'cache install');
  const reject=(state,a)=>{check(act(state,a)===state,'accepted forbidden '+JSON.stringify(a));rejections++};
  check(play(s,{...buildAction,revision:s.revision-1})===s,'stale');rejections++;
  reject(s,{...buildAction,cell:ENTRY_CELL});reject(s,{...buildAction,depth:2});reject(built,op(built,'build'));
  let noWood=structuredClone(s);noWood.goods.timber=0;reject(noWood,op(noWood,'build'));
  let noOre=structuredClone(s);noOre.goods.ore=0;reject(noOre,op(noOre,'build'));
  let legacy=structuredClone(s);delete legacy.floors[k].layoutVersion;reject(legacy,op(legacy,'build'));
  let hazardous=structuredClone(built);hazardous.frontier.alterations[k]={dug:[],patches:{[cell]:{terrain:'fire',until:null}}};reject(hazardous,op(hazardous,'store',{good:'tonic',amount:1}));
  const store=op(built,'store',{good:'lantern',amount:3}),stored=act(built,store);
  check(stored!==built&&stored.goods.lantern===built.goods.lantern-3&&stored.floors[k].supplyCache.goods.lantern===3,'stored quantity');
  check(carriedWeight(stored)===carriedWeight(built)-1,'weight');
  check(stored.time===built.time&&stored.delve.light===built.delve.light,'not extra time');
  const saveCheck=stored.floors[k].supplyCache;
  for(const good of DUNGEON_SUPPLIES){const a=act(stored,op(stored,'store',{good,amount:1}));check(a!==stored&&a.goods[good]===stored.goods[good]-1,'all supplies store');const b=act(a,op(a,'take',{good,amount:1}));check(b.goods[good]===stored.goods[good]&&JSON.stringify(b.floors[k].supplyCache)===JSON.stringify(saveCheck),'all supplies conservation');}
  for(const a of [{good:'ore',amount:1},{good:'tonic',amount:0},{good:'tonic',amount:-1},{good:'tonic',amount:1.5},{good:'tonic',amount:19},{good:'fieldKit',amount:4}])reject(stored,op(stored,'store',a));
  reject(stored,op(stored,'take',{good:'lantern',amount:4}));
  let full=act(stored,op(stored,'store',{good:'tonic',amount:12}));full=act(full,op(full,'store',{good:'ration',amount:3}));check(supplyCount(full.floors[k].supplyCache)===SUPPLY_LIMIT,'full capacity');reject(full,op(full,'store',{good:'ration',amount:1}));
  let away=act(stored,{type:'dungeon-itinerary',goal:ENTRY_CELL});check(away.delve.cell===ENTRY_CELL,'walk back');reject(away,op(away,'take',{good:'lantern',amount:1}));
  const route=itineraryGoals(away).find(q=>q.goal===cell);check(route?.supply&&route.reachable&&route.path.length>0,'cache itinerary');
  const returned=act(away,{type:'dungeon-itinerary',goal:cell});check(returned.delve.cell===cell,'returned');
  const taken=act(returned,op(returned,'take',{good:'lantern',amount:3}));check(taken.goods.lantern===built.goods.lantern&&supplyCount(taken.floors[k].supplyCache)===0,'real retrieval');
  const left=act(away,{type:'leave-delve'}),reentered=act(left,{type:'enter',layoutVersion:2});check(reentered.floors[k].supplyCache.goods.lantern===3,'persisted offsite');
  const revisit=act(reentered,{type:'dungeon-itinerary',goal:cell});check(revisit.delve.cell===cell,'revisit cache');const resumed=act(revisit,op(revisit,'take',{good:'lantern',amount:3}));check(resumed.goods.lantern===built.goods.lantern,'later retrieval');
  saved(s);saved(built);saved(stored);saved(left);saved(reentered);saved(resumed);
  // Use a genuine patrol encounter at the cache point; no store/take while in combat.
  let patrol=structuredClone(away);patrol.frontier.alert={value:10,time:patrol.time};patrol.delve.threat=6-route.path.length;
  if(patrol.delve.threat>=0){patrol=act(patrol,{type:'dungeon-itinerary',goal:cell});if(patrol.delve.encounter){reject(patrol,op(patrol,'take',{good:'lantern',amount:1}));reject(patrol,op(patrol,'store',{good:'tonic',amount:1}));}}
  for(const corrupt of [
    x=>x.cell=ENTRY_CELL,x=>x.cell=-1,x=>x.goods.tonic=-1,x=>x.goods.tonic=19,x=>x.goods.ore=1,x=>delete x.goods.ration,x=>x.goods.tonic=1.5,x=>x.bad=true,x=>x.goods={...x.goods,tonic:18}
  ]){let bad=structuredClone(stored);corrupt(bad.floors[k].supplyCache);localStorage.removeItem(key);check(saveAdventure(bad,null)!=='saved','malformed cache accepted');malformed++;}
  models++;const fixture={s,built,stored,away,returned,taken,cell};first??=fixture;second=fixture;
 }
 check(first&&second&&models===12,'model count');
 window.fixtures={first,second};window.openFixture=kind=>{localStorage.removeItem(key);check(saveAdventure(window.fixtures[kind].s,null)==='saved','open fixture');root.render(<SchoolTrpgEntry key={mode+kind} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.openFixture('first');return {models,rejections,restores,malformed};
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
   const labelMap=['見取り図','Automap','みとりず'][modes.findIndex(x=>x[0]===lang)];
   const labelExplore=['探索メニュー','Explore options','たんさく メニュー'][modes.findIndex(x=>x[0]===lang)];
   const boxCheck=async selector=>{const target=p.locator(selector);await target.scrollIntoViewIfNeeded();const box=await target.boundingBox();assert(box&&box.width>40&&box.x>=(safe?.left??0)-1&&box.x+box.width<=width-(safe?.right??0)+1,JSON.stringify(box));};
   for(const kind of ['first','second']){
     if(kind!=='first')await p.evaluate(kind=>window.openFixture(kind),kind);
     const f=await p.evaluate(kind=>window.fixtures[kind],kind);
     if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.expected.json',JSON.stringify(f));}
     await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.s);
     await click(p.getByRole('button',{name:labelExplore,exact:true}).first());
     const panel=p.locator('[data-dungeon-supply]');await panel.waitFor();
     await boxCheck('[data-supply-build]');await accept(f.s,'[data-supply-build]',f.built);
     await click('[data-supply-good="lantern"]');await click('[data-supply-more]');await click('[data-supply-more]');
     await boxCheck('[data-supply-store]');await accept(f.built,'[data-supply-store]',f.stored);await snapshot(kind+'-stored');
     await click(p.getByRole('button',{name:l.close,exact:true}));await click(p.getByRole('button',{name:labelMap,exact:true}));await click('[data-itinerary-goal="'+f.away.delve.cell+'"]');
     await accept(f.stored,'[data-itinerary-travel]',f.away);
     await click(p.getByRole('button',{name:labelMap,exact:true}));await click('[data-itinerary-goal="'+f.cell+'"]');
     assert.equal(await p.locator('[data-supply-map]').count(),1);await boxCheck('[data-itinerary-travel]');await snapshot(kind+'-route');
     await accept(f.away,'[data-itinerary-travel]',f.returned);assert(await p.locator('[data-landmark=supply]').count()>0);
     await click('[data-supply-open]');await click('[data-supply-good="lantern"]');await click('[data-supply-more]');await click('[data-supply-more]');await boxCheck('[data-supply-take]');
     await accept(f.returned,'[data-supply-take]',f.taken);await snapshot(kind+'-taken');
     await click(p.getByRole('button',{name:l.close,exact:true}));await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),f.taken);
     await click(p.getByRole('button',{name:l.title,exact:true}));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'supply cache build, transfer, itinerary return, retrieval, exact resume');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
