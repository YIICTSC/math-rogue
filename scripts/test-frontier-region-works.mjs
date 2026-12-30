import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
import {assertFrontierRegionLayout} from './assert-frontier-region-layout.mjs';

const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {audioService} from './src/services/audioService';
import {marketPrice,marketRegionSaving} from './src/mini-games/school-trpg/adventure/life';
import {GOOD_IDS} from './src/mini-games/school-trpg/adventure/content';
import {adventureTransition as play} from './src/mini-games/school-trpg/adventure/engine';
import {startAdventure,defaultCharacter} from './src/mini-games/school-trpg/adventure/state';
import {saveAdventure,loadAdventures} from './src/mini-games/school-trpg/adventure/save';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,residentsAt,residentPresent} from './src/mini-games/school-trpg/adventure/world';
import {regionEntry,regionSide,regionCell,regionAdjacency,activeRegionWork,regionWorkCanBuild,regionWorkCanUse,regionWorkCost,validRegionState,regionWorkReportTargets,regionWorkReportCanSend,regionWorkReportLines,regionFollowupTarget,regionFollowupCanSurvey,regionFollowupCanPublish,regionFollowupGuide,regionFollowupLines} from './src/mini-games/school-trpg/adventure/expeditionRegions';
const check=(value,why)=>{if(!value)throw Error(why)};
const apply=(s,a)=>{const next=play(s,a);check(next!==s,'rejected '+JSON.stringify(a));return next};
function location(biome,exclude){
 for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){const a={world:ACADEMY_WORLD,x,y};if(townAt(a).biome===biome&&addressKey(a)!==exclude)return a}
 throw Error('no matching location');
}
function make(biome,calling,ally){
 const loc=location(biome),s=startAdventure({...defaultCharacter(),name:'Aoi',calling,deathRule:'return-town'},'region-work-'+biome+'-'+calling,false);
 s.location={...loc};s.homeGate={...loc};s.frontier.anchor={...loc};s.knownTowns[addressKey(loc)]={...loc};
 s.time=8;s.lastMealAt=8;s.frontier.hydration=8;s.gold=100;s.goods.thread=8;s.goods.timber=8;s.goods.herb=8;s.goods.fieldKit=3;
 // A prepared companion fixture with a real resident role / stable ID, not
 // proof of recruiting from a new character. All subsequent turns use UI.
 if(ally){const resident=residentsAt(loc).find(r=>r.role===ally);check(resident,'fixture ally');s.friends[resident.id]={resident,trust:4,visitedDay:1,offeredDay:1};s.followers.push(resident.id)}
 return s;
}
function trail(kind,from,to){
 const parent=new Map([[from,-1]]);
 for(const a of parent.keys())for(let b=0;b<regionSide(kind)**2;b++)if(regionAdjacency(kind,a,b)&&regionCell(kind,b)!=='#'&&!parent.has(b))parent.set(b,a);
 check(parent.has(to),'no route');const result=[];for(let i=to;i!==from;i=parent.get(i))result.unshift(i);return result;
}
function walk(s,to){for(const cell of trail(s.regionExpedition.kind,s.regionExpedition.cell,to))s=apply(s,{type:'region-step',from:s.regionExpedition.cell,cell});return s;}
const target=(kind,choice)=>choice==='station'?46:kind==='glacier'?49:58;
const buildAction=(s,choice,method,cell=s.regionExpedition.cell)=>({type:'region-improve',cell,choice,method,revision:s.revision});
function returnTown(s){s=walk(s,regionEntry(s.regionExpedition.kind));return apply(s,{type:'region-return'});}
function tomorrow(s,day){
 // Paid meal and bed are ordinary economy actions, not clock injection.
 for(let i=0;i<8&&dayAt(s.time)<=day;i++){
  const food=play(s,{type:'inn-meal'});if(food!==s)s=food;
  s=apply(s,{type:'rest',rest:'inn'});
 }
 check(dayAt(s.time)>day,'later day');const food=play(s,{type:'inn-meal'});return food===s?s:food;
}
window.model=()=>{
 let accepted=0,rejected=0,rounds=0,reports=0,followups=0;
 const refuse=(s,a)=>{check(play(s,a)===s,'must reject '+JSON.stringify(a));rejected++};
 for(const [kind,biomes] of [['glacier',['alpine','sky']],['sporegrove',['grove','academy']]])for(const biome of biomes)for(const choice of ['route','station'])for(const [calling,ally,method] of [
  [choice==='route'?'scout':'artisan',undefined,'expert'],
  ['envoy',choice==='route'?'keeper':'smith','expert'],
  ['vanguard',undefined,choice==='route'?'kit':'materials'],
 ]){
  const cell=target(kind,choice),fresh=make(biome,calling,ally);
  check(validRegionState(fresh),'old optional works accepted');
  refuse(fresh,{type:'region-improve',cell,choice,method,revision:fresh.revision});
  let s=apply(fresh,{type:'region-enter',kind});refuse(s,buildAction(s,choice,method,cell));
  s=walk(s,cell);check(regionWorkCanBuild(s,choice,method),'legal choice');
  const a=buildAction(s,choice,method),cost=regionWorkCost(kind,choice,method);
  refuse(s,{...a,revision:a.revision-1});refuse(s,{...a,choice:choice==='route'?'station':'route'});
  const poor=structuredClone(s);for(const key of Object.keys(cost))poor.goods[key]=0;refuse(poor,a);
  if(method!=='expert')refuse(s,{...a,method:'expert'});
  const before=s,next=apply(s,a);accepted++;check(next.time===before.time+2&&next.gold===before.gold,'time and money');
  for(const key of Object.keys(before.goods))check(next.goods[key]===before.goods[key]-(cost[key]??0),'specific material debit '+key);
  s=next;refuse(s,{...a,revision:s.revision});check(!activeRegionWork(s),'not on first trip');
  const r=s.regionWorks[kind];
  for(const resident of regionWorkReportTargets(kind,r))refuse(s,{type:'region-report',kind,residentId:resident.id,revision:s.revision});
  check(r.cell===cell&&r.installedAt===before.time&&validRegionState(s),'valid work record');
  for(const mutation of [r=>r.cell=0,r=>r.choice='unknown',r=>r.usedAt=r.installedAt,r=>r.installedAt=s.time,r=>r.method='wrong',r=>r.place={...r.place,x:999}]){
   const bad=structuredClone(s);mutation(bad.regionWorks[kind]);check(!validRegionState(bad),'reject invalid work');rejected++;
  }
  s=returnTown(s);check(s.regionWorks[kind].certifiedAt===undefined,"installation alone is not a verified return");
  const other=structuredClone(s),origin=location(biome,addressKey(s.location));
  other.location=origin;other.knownTowns[addressKey(origin)]={...origin};let away=apply(other,{type:'region-enter',kind});
  away=walk(away,cell);check(!activeRegionWork(away),'other town carries no effect');refuse(away,buildAction(away,choice,method));refuse(away,{type:'region-use-work',cell,revision:away.revision});
  s=tomorrow(s,dayAt(r.installedAt));const empty=returnTown(apply(s,{type:"region-enter",kind}));check(empty.regionWorks[kind].certifiedAt===undefined,"empty revisit is not a verified route or station");s=apply(s,{type:'region-enter',kind});check(activeRegionWork(s)?.cell===cell,'subsequent day, same origin');
  if(choice==='route'){
   const steps=trail(kind,s.regionExpedition.cell,cell);for(const step of steps.slice(0,-1))s=walk(s,step);
   const before=s,unmarked=structuredClone(before);delete unmarked.regionWorks;
   const a={type:'region-step',from:before.regionExpedition.cell,cell};const plain=apply(unmarked,a);s=apply(before,a);
   check(s.time===plain.time&&JSON.stringify(s.goods)===JSON.stringify(plain.goods),'no bonus goods or time on crossing');
   if(kind==='glacier')check(s.regionExpedition.warmth===before.regionExpedition.warmth-1&&s.regionExpedition.warmth===plain.regionExpedition.warmth+2,'marked ice real warmth saved');
   else check(s.focus===before.focus&&s.fatigue===before.fatigue&&plain.focus===Math.max(0,before.focus-2)&&plain.fatigue>=before.fatigue,'marked spores prevent penalty');
   refuse(s,{type:'region-use-work',cell,revision:s.revision});
  }else{
   s=walk(s,cell);check(regionWorkCanUse(s),'station ready');
   refuse(s,{type:'region-use-work',cell,revision:s.revision-1});
   const b=s;s=apply(s,{type:'region-use-work',cell,revision:s.revision});accepted++;
   check(s.time===b.time+1&&JSON.stringify(s.goods)===JSON.stringify(b.goods)&&s.gold===b.gold,'free daily supply not inventory grant');
   check(kind==='glacier'?s.regionExpedition.warmth===8:s.regionExpedition.filter===3,'specific station resource');
   check(s.regionWorks[kind].usedAt===b.time,'daily claim');
   refuse(s,{type:'region-use-work',cell,revision:s.revision});
   // Even if depleted again the same day, the ledger blocks a second use.
   const again=structuredClone(s);if(kind==='glacier')again.regionExpedition.warmth=1;else again.regionExpedition.filter=0;
   refuse(again,{type:'region-use-work',cell,revision:again.revision});
  }
  check(validRegionState(s),'valid active revisit');
  check(s.regionWorks[kind].certifiedAt===undefined,'not certified before town return');
  const returned=returnTown(s),record=returned.regionWorks[kind],good=choice==='route'?'fieldKit':'ration';
  check(record.certifiedAt===returned.time-1,'certified only on physical return');
  const base=structuredClone(returned);delete base.regionWorks[kind].certifiedAt;
  check(marketRegionSaving(base,good)===0&&marketRegionSaving(returned,good)===1,'actual local supply');
  for(const g of GOOD_IDS){
   check(marketPrice(returned,g,true)===marketPrice(base,g,true),'sell unchanged');
   check(marketPrice(returned,g,false)===marketPrice(base,g,false)-Number(g===good),'only named item');
   check(marketPrice(returned,g,false)>marketPrice(returned,g,true),'no arbitrage');
  }
  // Both real recipients are independently selectable; check all precondition
  // guards, and that no extra trust, experience, goods or pricing is granted.
  const targets=regionWorkReportTargets(kind,record);check(targets.length===2,'two real report recipients');
  for(const resident of targets){
   let pending=returned;
   const act=(q,id=resident.id)=>({type:'region-report',kind,residentId:id,revision:q.revision});
   if(!residentPresent(resident,pending.time)){
    refuse(pending,act(pending));pending=apply(pending,{type:'rest',rest:'bench',hours:8});
   }
   if(!residentPresent(resident,pending.time))pending=tomorrow(pending,dayAt(pending.time));
   if(!residentPresent(resident,pending.time))pending=apply(pending,{type:'rest',rest:'bench',hours:8});
   check(regionWorkReportCanSend(pending,kind,resident.id),'available actual recipient');
   const unconfirmed=structuredClone(pending);delete unconfirmed.regionWorks[kind].certifiedAt;refuse(unconfirmed,act(unconfirmed));
   const wrongTown=structuredClone(pending);wrongTown.location=origin;wrongTown.knownTowns[addressKey(origin)]={...origin};refuse(wrongTown,act(wrongTown));
   refuse(pending,act(pending,residentsAt(pending.location).find(r=>r.role==='host').id));
   refuse(pending,{...act(pending),revision:pending.revision-1});
   const absent=structuredClone(pending);absent.time=Math.floor(absent.time/24)*24+4;if(absent.time<=pending.regionWorks[kind].certifiedAt)absent.time+=24;refuse(absent,act(absent));
   const trip=apply(pending,{type:'region-enter',kind});refuse(trip,act(trip));
   const reported=apply(pending,act(pending));reports++;
   check(reported.regionWorks[kind].report.at===pending.time&&reported.regionWorks[kind].report.residentId===resident.id&&reported.time===pending.time+1&&validRegionState(reported),'valid one-hour report');
   for(const k of ['gold','goods','xp','inspiration','friends','counters','defeats','followers'])check(JSON.stringify(reported[k])===JSON.stringify(pending[k]),'no extra reward '+k);
   check(marketRegionSaving(reported,good)===marketRegionSaving(pending,good),'market unchanged');
   for(const g of GOOD_IDS)for(const sell of [false,true])check(marketPrice(reported,g,sell)===marketPrice(pending,g,sell),'all market quotes unchanged '+g);
   check(JSON.stringify(regionWorkReportLines(kind,record,resident))!==JSON.stringify(regionWorkReportLines(kind,record,targets.find(r=>r.id!==resident.id))),'recipient-specific next advice');
   for(const other of targets)refuse(reported,act(reported,other.id));
   for(const change of [r=>r.at=record.certifiedAt,r=>r.at=reported.time,r=>r.residentId='bogus',r=>r.extra=1]){
    const malformed=structuredClone(reported);change(malformed.regionWorks[kind].report);check(!validRegionState(malformed),'invalid report receipt');rejected++;
   }
   const survey=(q,cell=q.regionExpedition?.cell)=>({type:'region-followup-survey',cell,revision:q.revision});
   const publish=(q,id=resident.id)=>({type:'region-followup-publish',kind,residentId:id,revision:q.revision});
   refuse(reported,publish(reported));refuse(reported,survey(reported));
   const same=apply(reported,{type:'region-enter',kind});refuse(same,survey(same));if(dayAt(same.regionExpedition.startedAt)===dayAt(reported.regionWorks[kind].report.at)){const sameSite=walk(same,regionFollowupTarget(kind,same.regionWorks[kind]));refuse(sameSite,survey(sameSite));}
   let follow=tomorrow(reported,dayAt(reported.time));follow=apply(follow,{type:'region-enter',kind});
   const destination=regionFollowupTarget(kind,follow.regionWorks[kind]);
   check(destination===(resident.role==='reader'?4:cell),'role-specific site');
   refuse(follow,survey(follow));follow=walk(follow,destination);check(regionFollowupCanSurvey(follow),'physical research site');
   refuse(follow,{...survey(follow),revision:follow.revision-1});refuse(follow,{...survey(follow),cell:0});
   const inspected=apply(follow,survey(follow));check(inspected.time===follow.time+1&&inspected.regionExpedition.followupAt===follow.time,'recorded on trip');
   for(const k of ['gold','goods','xp','inspiration','friends','counters','defeats','followers'])check(JSON.stringify(inspected[k])===JSON.stringify(follow[k]),'survey no rewards '+k);
   refuse(inspected,survey(inspected));refuse(inspected,publish(inspected));check(validRegionState(inspected),'mid-survey valid save');
   let ready=returnTown(inspected);check(ready.regionWorks[kind].followup.returnedAt===ready.time-1,'physically returned');if(!residentPresent(resident,ready.time))ready=tomorrow(ready,dayAt(ready.time));if(!residentPresent(resident,ready.time))ready=apply(ready,{type:'rest',rest:'bench',hours:8});if(!residentPresent(resident,ready.time))ready=tomorrow(ready,dayAt(ready.time));
   check(regionFollowupCanPublish(ready,kind,resident.id),'original recipient available');
   refuse(ready,publish(ready,targets.find(r=>r.id!==resident.id).id));refuse(ready,{...publish(ready),revision:ready.revision-1});
   const distant=structuredClone(ready);distant.location=origin;refuse(distant,publish(distant));
   const finished=apply(ready,publish(ready));check(finished.time===ready.time+1&&validRegionState(finished),'guide published');refuse(finished,publish(finished));
   for(const k of ['gold','goods','xp','inspiration','friends','counters','defeats','followers'])check(JSON.stringify(finished[k])===JSON.stringify(ready[k]),'publication no rewards '+k);
   for(const g of GOOD_IDS)for(const sell of [false,true])check(marketPrice(finished,g,sell)===marketPrice(ready,g,sell),'follow-up market unchanged');
   const later=apply(finished,{type:'region-enter',kind}),steps=regionFollowupGuide(later);check(steps.at(-1)===destination,'published guide reaches objective');
   check(steps.every((c,j)=>regionAdjacency(kind,j===0?later.regionExpedition.cell:steps[j-1],c)&&regionCell(kind,c)!=='#'),'guide traversable');
   const field=resident.role!=='reader',tileCost=c=>1+(field&&['i','f'].includes(regionCell(kind,c))&&!(choice==='route'&&c===cell)?4:0);
   // Independent repeated relaxation, not the game's priority search.
   const distances=Array(regionSide(kind)**2).fill(Infinity);distances[later.regionExpedition.cell]=0;
   for(let pass=0;pass<distances.length;pass++)for(let b=0;b<distances.length;b++)if(regionCell(kind,b)!=='#')for(let a=0;a<distances.length;a++)if(regionAdjacency(kind,a,b))distances[b]=Math.min(distances[b],distances[a]+tileCost(b));
   check(steps.reduce((n,c)=>n+tileCost(c),0)===distances[destination],'role-specific optimal guide');
   let onsite=later;for(const c of steps)onsite=apply(onsite,{type:'region-step',from:onsite.regionExpedition.cell,cell:c});
   check(onsite.regionExpedition.cell===destination&&regionFollowupGuide(onsite,true).at(-1)===regionEntry(kind),'physically followed published guide');
   for(const edit of [f=>f.tripAt=reported.regionWorks[kind].report.at,f=>f.surveyAt=f.returnedAt,f=>f.publishedAt=f.returnedAt,f=>f.extra=1]){
    const malformed=structuredClone(finished);edit(malformed.regionWorks[kind].followup);check(!validRegionState(malformed),'invalid followup receipt');rejected++;
   }
   followups++;

  }
  const bought=apply(returned,{type:'trade',good,sell:false});
  check(bought.goods[good]===returned.goods[good]+1&&bought.gold===returned.gold-marketPrice(returned,good,false),'actual purchase');
  const foreign=structuredClone(returned);foreign.location=origin;check(marketRegionSaving(foreign,good)===0,'foreign town excluded');
  const malformed=structuredClone(returned);malformed.regionWorks[kind].certifiedAt=record.installedAt;check(!validRegionState(malformed),'invalid old certificate');
  const again=apply(returned,{type:'region-enter',kind});const back=returnTown(again);check(back.regionWorks[kind].certifiedAt===record.certifiedAt,'no recertification');
  rounds++;
 }
 return {rounds,accepted,rejected,reports,followups};
};
window.seed=(kind,calling,ally)=>{const s=make(kind==='glacier'?'alpine':'grove',calling,ally);check(saveAdventure(s,null)==='saved','prepared save');return s};
window.read=()=>loadAdventures()[0];
window.followup=kind=>{const s=loadAdventures()[0];return {target:regionFollowupTarget(kind,s.regionWorks[kind]),guide:regionFollowupGuide(s),home:regionFollowupGuide(s,true),lines:regionFollowupLines(kind,s.regionWorks[kind])}};
window.targets=kind=>{const s=loadAdventures()[0];return regionWorkReportTargets(kind,s.regionWorks[kind]).map(r=>({id:r.id,role:r.role,name:r.name,present:residentPresent(r,s.time),lines:regionWorkReportLines(kind,s.regionWorks[kind],r)}))};
window.market=(good)=>{const s=loadAdventures()[0];return {buy:marketPrice(s,good,false),sell:marketPrice(s,good,true),saving:marketRegionSaving(s,good)}};
window.path=to=>{const s=loadAdventures()[0];return trail(s.regionExpedition.kind,s.regionExpedition.cell,to)};
const locale=new URLSearchParams(window.location.search).get('lang');
window.mount=()=>{audioService.setVoiceVolume(0);createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={locale||"ENGLISH"} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
const origin='http://127.0.0.1';
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/region.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/region.js"></script><script>window.mount()</script>');
 if(path==='/region.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/region.css')return send('text/css; charset=utf-8',globalCSS+css);
 const type={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public, max-age=3600'});createReadStream(file).pipe(res);return}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
const cases=[
 [1200,850,'JAPANESE','glacier','route','scout',null,'expert'],
 [390,844,'ENGLISH','glacier','station','vanguard',null,'materials'],
 [844,390,'HIRAGANA','sporegrove','route','vanguard',null,'kit'],
 [568,320,'ENGLISH','sporegrove','station','artisan',null,'expert'],
 [320,568,'JAPANESE','sporegrove','route','envoy','keeper','expert'],
];
try{
 for(const [width,height,locale,kind,choice,calling,ally,method] of cases.filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  const errors=[];let p;
  const open=async()=>{p=await context.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'?lang='+locale,{waitUntil:'domcontentloaded'});};
  await open();await p.locator('.sa-frontier-title').waitFor();
  if(width===1200||process.env.WIDTH){const result=await p.evaluate(()=>window.model());assert.equal(result.rounds,24);assert.equal(result.reports,48);assert.equal(result.followups,48);console.log('PASS region work model',JSON.stringify(result));}
  const seed=await p.evaluate(([k,c,a])=>window.seed(k,c,a),[kind,calling,ally]);const read=()=>p.evaluate(()=>window.read());
  const tap=async target=>{const b=typeof target==='string'?p.locator(target):target;await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'enabled '+String(target));if(width<1200)await b.tap();else await b.click()};
  const title=()=>p.locator('.sa-status > button').first();
  const resume=()=>tap(p.locator('.sa-frontier-journeys > button.sa-primary').first());
  const restore=async expected=>{await tap(title());await p.close();await open();await resume();assert.deepEqual(await read(),expected,'exact title restore')};
  await p.close();await open();await resume();assert.deepEqual(await read(),seed);
  const enter=async()=>{await tap(p.locator('.sa-nav button').nth(1));if(await p.locator('[data-atlas-tools]').count())await tap('[data-atlas-tools]');else await tap('[data-region-open]');await tap('dialog[open] .sa-region-departure [data-region="'+kind+'"] button');await p.locator('.sa-region-view[data-region="'+kind+'"]').waitFor();await assertFrontierRegionLayout(p)};
  const at=async cell=>{for(const next of await p.evaluate(c=>window.path(c),cell)){const before=await read(),n=next-before.regionExpedition.cell,dir=[-9,1,9,-1].indexOf(n);assert(dir>=0);await tap('[data-region-step="'+dir+'"]');assert.equal((await read()).regionExpedition.cell,next);}};
  const modal=()=>p.locator('dialog[open] [data-region-work-panel]');
  const workOpen=()=>tap('[data-region-work-open]');
  const close=()=>tap(p.locator('dialog[open] [data-gamepad-back]'));
  const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+kind+'-'+choice+'-'+width+'-'+name+'.jpg',type:'jpeg',quality:84})};
  const returnTown=async()=>{await at(76);await tap('[data-region-return]');assert.equal((await read()).regionExpedition,undefined)};
  await enter();await workOpen();assert.equal(await p.locator('dialog[open] h2').innerText(),{JAPANESE:'探検地を整備',ENGLISH:'Expedition works',HIRAGANA:'たんけんちを せいび'}[locale]);assert.equal(await modal().locator('[data-region-work-build]:enabled').count(),0,'must physically visit correct site');await close();
  const cell=choice==='station'?46:kind==='glacier'?49:58;await at(cell);await workOpen();await shot('choose');
  const before=await read(),button=modal().locator('[data-region-work-build="'+choice+'-'+method+'"]');assert(await button.isEnabled());
  assert.equal(await modal().locator('[data-region-work-build^="'+(choice==='route'?'station':'route')+'"]:enabled').count(),0);
  await tap(button);const built=await read();assert.equal(await modal().getAttribute('data-region-work-panel'),'pending');
  assert.equal(built.regionWorks[kind].cell,cell);assert.equal(built.regionWorks[kind].method,method);assert.equal(built.regionWorks[kind].choice,choice);assert.equal(built.time,before.time+2);assert.equal(built.gold,before.gold);
  const cost=choice==='route'?{thread:1,...(method==='kit'?{fieldKit:1}:{})}:{timber:2,[kind==='glacier'?'thread':'herb']:method==='expert'?1:2};
  for(const good of Object.keys(before.goods))assert.equal(built.goods[good],before.goods[good]-(cost[good]??0));
  await close();assert.equal(await p.locator('[data-region-work-marker]').getAttribute('data-region-work-active'),'false');await restore(built);
  await returnTown();await tap(p.locator('.sa-nav button').nth(5));await p.locator('[data-region-report-record="'+kind+'"][data-region-report-status="pending"]').waitFor();
  const installedDay=Math.floor(built.regionWorks[kind].installedAt/24)+1;
  // Genuine town bed/food/wait operations; the test never rewrites the clock,
  // the built project, the resources or the active expedition.
  await tap(p.locator('.sa-nav button').nth(2));const labels={JAPANESE:['食事','住まい'],ENGLISH:['Meals','Home'],HIRAGANA:['しょくじ','すまい']}[locale];
  const menu=name=>tap(p.getByRole('button',{name,exact:true}));
  for(let i=0;i<5&&Math.floor((await read()).time/24)+1<=installedDay;i++){
   await menu(labels[0]);const meal=p.locator('[data-inn-meal-price]');if(await meal.isEnabled())await tap(meal);
   await menu(labels[1]);await tap('[data-inn-rest-price]');
  }
  assert(Math.floor((await read()).time/24)+1>installedDay);
  await menu(labels[0]);const meal=p.locator('[data-inn-meal-price]');if(await meal.isEnabled())await tap(meal);
  await enter();
  const path=await p.evaluate(c=>window.path(c),cell);assert(path.length);
  if(choice==='route'){
   await at(path.at(-2));const old=await read();
   assert.equal(await p.locator('[data-region-work-marker]').getAttribute('data-region-work-active'),'true');
   await at(cell);const next=await read();
   if(kind==='glacier'){assert.equal(next.regionExpedition.warmth,old.regionExpedition.warmth-1)}else{assert.equal(next.focus,old.focus);assert.equal(next.fatigue,old.fatigue);assert.equal(next.regionExpedition.filter,old.regionExpedition.filter)}
   assert.equal(next.time,old.time+1);assert.deepEqual(next.goods,old.goods);
   await shot('revisit');await workOpen();assert.equal(await modal().getAttribute('data-region-work-panel'),'active');await close();await restore(next);
  }else{
   await at(cell);await workOpen();assert.equal(await modal().getAttribute('data-region-work-panel'),'active');
   const old=await read();await tap(modal().locator('[data-region-work-use]'));const next=await read();
   assert.equal(next.time,old.time+1);assert.deepEqual(next.goods,old.goods);assert.equal(next.gold,old.gold);assert.equal(next.regionWorks[kind].usedAt,old.time);
   if(kind==='glacier')assert.equal(next.regionExpedition.warmth,8);else assert.equal(next.regionExpedition.filter,3);
   assert(await modal().locator('[data-region-work-use]').isDisabled());await shot('station');await close();await restore(next);await workOpen();assert(await modal().locator('[data-region-work-use]').isDisabled());await close();
  }
  await returnTown();const final=await read();assert.equal(final.regionExpedition,undefined);assert.equal(final.regionWorks[kind].installedAt,built.regionWorks[kind].installedAt);assert.equal(final.defeats,seed.defeats);assert.deepEqual(errors,[]);
  assert.equal(final.regionWorks[kind].certifiedAt,final.time-1);
  await restore(final);await tap(p.locator('.sa-nav button').nth(2));
  await menu({JAPANESE:'市場',ENGLISH:'Market',HIRAGANA:'いちば'}[locale]);
  const good=choice==='route'?'fieldKit':'ration',quote=await p.evaluate(g=>window.market(g),good);
  assert.equal(quote.saving,1);assert(quote.buy>quote.sell);
  const marketRow=p.locator('[data-good="'+good+'"]').first();await marketRow.waitFor();
  assert.equal(await marketRow.locator('[data-region-saving]').getAttribute('data-region-saving'),'1');
  await marketRow.scrollIntoViewIfNeeded();await shot('market');
  const preBuy=await read();await tap(marketRow.locator('button').first());const bought=await read();
  assert.equal(bought.gold,preBuy.gold-quote.buy);assert.equal(bought.goods[good],preBuy.goods[good]+1);
  await restore(bought);await tap(p.locator('.sa-nav button').nth(5));
  let journal=p.locator('[data-region-report-record="'+kind+'"]');
  assert.equal(await journal.getAttribute('data-region-report-status'),'ready');await journal.scrollIntoViewIfNeeded();await shot('report-ready');
  const targets=await p.evaluate(k=>window.targets(k),kind),target=targets.find(r=>r.role===(width===390||width===568?'reader':choice==='route'?'keeper':'smith'));
  assert(target?.present,'prepared report resident awake '+JSON.stringify(target));
  await tap(journal.locator('[data-region-report-guide='+await p.evaluate(id=>CSS.escape(id),target.id)+']'));
  const picker=p.locator('.sa-resident-picker select');await picker.waitFor();assert.equal(await picker.inputValue(),target.id);
  const report=p.locator('[data-region-report="'+kind+'"]');await report.waitFor();assert(await report.isEnabled());
  const prior=await read();await tap(report);const post=await read();
  assert.equal(post.time,prior.time+1);assert.deepEqual(post.regionWorks[kind].report,{at:prior.time,residentId:target.id});
  for(const k of ['gold','goods','xp','inspiration','friends','counters','defeats','followers'])assert.deepEqual(post[k],prior[k],'no extra reward '+k);
  const scene=p.locator('[data-frontier-npc-event="expedition-report"]');await scene.waitFor();assert.equal(await scene.getAttribute('data-frontier-npc-conversation'),target.id);
  const langIndex={JAPANESE:0,ENGLISH:1,HIRAGANA:2}[locale];
  for(let i=0;i<3;i++){assert.equal(await scene.locator('p').innerText(),target.lines[i][langIndex]);if(i===2){await scene.scrollIntoViewIfNeeded();await shot('report-conversation');}await tap(scene.locator('[data-frontier-npc-next]'));}
  assert.equal(await report.count(),0);await picker.selectOption(targets.find(r=>r.id!==target.id).id);assert.equal(await report.count(),0);
  await restore(post);await tap(p.locator('.sa-nav button').nth(5));journal=p.locator('[data-region-report-record="'+kind+'"]');
  assert.equal(await journal.getAttribute('data-region-report-status'),'reported');assert((await journal.innerText()).includes(target.name[langIndex]??target.name[0]));await journal.scrollIntoViewIfNeeded();await shot('report-journal');
  assert.deepEqual(await read(),post);assert.deepEqual(errors,[]);
  // Follow-through on the next day, with original player movement and exact saves.
  await tap(p.locator('.sa-nav button').nth(2));
  for(let i=0;i<5&&Math.floor((await read()).time/24)<=Math.floor(post.regionWorks[kind].report.at/24);i++){
   await menu(labels[0]);if(await p.locator('[data-inn-meal-price]').isEnabled())await tap('[data-inn-meal-price]');await menu(labels[1]);await tap('[data-inn-rest-price]');
  }
  await menu(labels[0]);if(await p.locator('[data-inn-meal-price]').isEnabled())await tap('[data-inn-meal-price]');await enter();
  const objective=(await p.evaluate(k=>window.followup(k),kind)).target;assert.equal(await p.locator('[data-region-followup-marker=survey]').count(),1);
  await workOpen();assert(await modal().locator('[data-region-followup-survey]').isDisabled());await close();
  await at(objective);await shot('followup-site');await workOpen();const preSurvey=await read();await tap(modal().locator('[data-region-followup-survey]'));
  const surveyed=await read();assert.equal(surveyed.regionExpedition.followupAt,preSurvey.time);assert.equal(surveyed.time,preSurvey.time+1);
  assert(await modal().locator('[data-region-followup-survey]').isDisabled());await close();await restore(surveyed);
  await returnTown();const delivered=await read();assert.equal(delivered.regionWorks[kind].followup.returnedAt,delivered.time-1);
  // Residents can be away when the expedition ends; genuine rest/meal UI.
  await tap(p.locator('.sa-nav button').nth(2));
  for(let i=0;i<5&&!(await p.evaluate(k=>window.targets(k),kind)).find(r=>r.id===target.id).present;i++){
   await menu(labels[0]);if(await p.locator('[data-inn-meal-price]').isEnabled())await tap('[data-inn-meal-price]');await menu(labels[1]);await tap('[data-inn-rest-price]');
  }
  await tap(p.locator('.sa-nav button').nth(5));journal=p.locator('[data-region-report-record="'+kind+'"]');await tap(journal.locator('[data-region-followup-guide-resident]'));
  const prePublish=await read();await tap('[data-region-followup-publish="'+kind+'"]');const published=await read();
  assert.equal(published.regionWorks[kind].followup.publishedAt,prePublish.time);assert.equal(published.time,prePublish.time+1);
  for(const k of ['gold','goods','xp','inspiration','friends','counters','defeats','followers'])assert.deepEqual(published[k],prePublish[k]);
  const conversation=p.locator('[data-frontier-npc-event="expedition-followup"]');await conversation.waitFor();
  const lines=(await p.evaluate(k=>window.followup(k),kind)).lines;for(let i=0;i<3;i++){assert.equal(await conversation.locator('p').innerText(),lines[i][langIndex]);if(i===2)await shot('followup-conversation');await tap(conversation.locator('[data-frontier-npc-next]'));}
  await restore(published);await enter();const route=(await p.evaluate(k=>window.followup(k),kind)).guide;
  assert(route.length>0);assert.equal(await p.locator('[data-region-followup-marker=guide]').count(),route.length);await shot('followup-guide');
  for(const next of route){const before=await read(),dir=[-9,1,9,-1].indexOf(next-before.regionExpedition.cell);assert(dir>=0);await tap('[data-region-step="'+dir+'"]');assert.equal((await read()).regionExpedition.cell,next);}
  assert.equal((await read()).regionExpedition.cell,objective);await workOpen();await tap(modal().locator('[data-region-followup-toggle]'));await close();const home=(await p.evaluate(k=>window.followup(k),kind)).home;
  assert(home.length>0);assert.equal(await p.locator('[data-region-followup-marker=guide]').count(),home.length);
  for(const next of home){const before=await read(),dir=[-9,1,9,-1].indexOf(next-before.regionExpedition.cell);assert(dir>=0);await tap('[data-region-step="'+dir+'"]');assert.equal((await read()).regionExpedition.cell,next);}
  await returnTown();await restore(await read());assert.deepEqual(errors,[]);

  console.log('PASS real Frontier region work, local market and resident report',width,height,locale,kind,choice,method,'cell',cell,'time',seed.time,post.time,'revision',seed.revision,post.revision,'recipient',target.role,'at',post.regionWorks[kind].report.at);
  await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
