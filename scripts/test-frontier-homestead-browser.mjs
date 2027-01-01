import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {cellAt,edgeId} from '${dir}/plot';
import {fieldFloor,pathsFrom,pathTo} from '${dir}/frontierWorld';
import {floorKey,cellPoint,neighbor} from '${dir}/world';
import {townAt} from '${dir}/world';
import {mealRecipe} from '${dir}/provisions';
import {homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY} from '${dir}/homestead';
window.mount=(language='JAPANESE')=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={language} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
window.kitchenPlan=s=>{const biome=townAt(s.location).biome,oven={academy:'bell-bento',grove:'herb-pie',coast:'tide-rice',alpine:'ridge-bread',ember:'cinder-skewer',sky:'moon-cakes'}[biome],cost={...mealRecipe(oven).cost};cost.grain=(cost.grain??0)+1;return {oven,cost,ovenCost:mealRecipe(oven).cost,biome};};
window.map={HOMESTEAD_SITES,HOMESTEAD_RESOURCES,newFloor:cellAt(5,4,7),edgeId:(x,y,d,side)=>edgeId(cellAt(x,y,side),d,side)};
window.dungeonPlan=(s,kind)=>{
 const d=s.delve,f=fieldFloor(s),record=s.floors[floorKey(s.location,d.floor)],closed=c=>!record.cleared.includes(c)&&['trap','runes'].includes(f.features[c]);
 const paths=pathsFrom(d.cell,(n,from)=>f.open.has(n)&&(!closed(from)||from===d.cell)&&!closed(n));
 const candidates=[...paths.keys()].filter(c=>c!==d.cell&& (kind==='pack'?f.features[c]==='pack'&&!record.cleared.includes(c):c>=81));
 const goal=kind==='pack'?candidates[0]:candidates.find(c=>!record.seen.includes(c))??candidates[0];
 return {goal,route:goal===undefined?[]:pathTo(paths,d.cell,goal),layout:f.layout,signature:[...f.open].sort((a,b)=>a-b).join(','),feature:f.features[d.cell]};
};
window.dungeonDirection=(from,to)=>[0,1,2,3].find(d=>neighbor(from,d)===to);
window.dungeonDistance=(a,b)=>{const x=cellPoint(a),y=cellPoint(b);return Math.abs(x.x-y.x)+Math.abs(x.y-y.y)};
window.path=(h,target,dist=1)=>{const queue=[[h.cell,[]]],seen=new Set([h.cell]);const distance=(a,b)=>{const p=fieldXY(a),q=fieldXY(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)};
 while(queue.length){const [cell,dirs]=queue.shift();if(distance(cell,target)<=dist)return dirs;
 for(let d=0;d<4;d++){const n=homesteadStep({...h,cell},d);if(n<0||seen.has(n))continue;seen.add(n);queue.push([n,[...dirs,d]]);}}throw Error('No path');};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
if(process.env.BUILD_ONLY){console.log("Actual entry bundle ready: "+javascript.length+" JS bytes, "+css.length+" CSS bytes");process.exit(0);}
// The expanded-dungeon path uses a local static harness rather than
// serializing the entire application through the browser protocol.
const dungeonHarness=process.env.HOMESTEAD_DUNGEON==='1';
const server=dungeonHarness?createServer((req,res)=>{
 const name=new URL(req.url,'http://127.0.0.1').pathname;
 if(name==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/__frontier.css"><main></main><script src="/__frontier.js"></script>');return;}
 if(name==='/__frontier.js'||name==='/__frontier.css'){res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript; charset=utf-8':'text/css');res.end(name.endsWith('.js')?javascript:css);return;}
 const path='public'+name;const types={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',ogg:'audio/ogg',mp3:'audio/mpeg',svg:'image/svg+xml'};
 if(existsSync(path)&&statSync(path).isFile()){res.setHeader('Content-Type',types[path.split('.').at(-1)]??'application/octet-stream');createReadStream(path).pipe(res);return;}
 res.statusCode=404;res.end('');
}):null;
if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const harnessURL=server?'http://127.0.0.1:'+server.address().port+'/':'http://localhost/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
const widths=[[390,844],[844,390],[1200,850],[568,320]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').includes(String(w)));
const slot=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0]);
const shot=(p,id)=>shots?p.screenshot({path:shots+'/'+id+'.jpg',type:'jpeg',quality:88}):undefined;
try{
for(const [width,height] of widths){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200}),errors=[];
 const safe=process.env.HOMESTEAD_SAFE==='1'?(width<height?{top:44,bottom:34,left:0,right:0}:{top:0,bottom:21,left:34,right:34}):null;
 if(safe){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))console.log(m.text().slice(0,200));});
 if(!dungeonHarness)await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});if(existsSync(path))return r.fulfill({path});return r.fulfill({status:404,body:''});});
 // Reproducible ordinary new-game seeds, with different legal worlds per viewport.
 if(dungeonHarness)await p.addInitScript(id=>{crypto.randomUUID=()=>id},'8feb957a-c6f6-4b4b-87f2-1c47b85a794'+({1200:'2',390:'3',568:'4',844:'5'}[width]));
 await p.goto(harnessURL);if(!dungeonHarness){await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});}else await p.waitForFunction(()=>typeof window.mount==='function');
 const english=width===1200;const label=(en,ja)=>english?en:ja;const dungeonTest=process.env.HOMESTEAD_DUNGEON==='1',depthTest=process.env.HOMESTEAD_DEPTH==='1',poultryTest=process.env.HOMESTEAD_POULTRY==='1',gardenTest=process.env.HOMESTEAD_GARDEN==='1'||poultryTest,cookingTest=process.env.HOMESTEAD_COOKING==='1',storageTest=process.env.HOMESTEAD_STORAGE==='1',advanced=process.env.HOMESTEAD_ADVANCED==='1'||storageTest;
 await p.evaluate(lang=>window.mount(lang),english?'ENGLISH':'JAPANESE');
 await p.getByRole('button',{name:label('New character','新しい主人公'),exact:true}).click();
 await p.locator('form.sa-create input').first().fill('Homestead proof');
 if(advanced||cookingTest||gardenTest||depthTest||dungeonTest){await p.getByRole('button',{name:label('Background','来歴'),exact:true}).click();await p.locator('.sa-create-fields select').first().selectOption(cookingTest||gardenTest||depthTest||dungeonTest?'harbor':'hills');await p.getByRole('button',{name:label('Gearwright','歯車の工匠'),exact:true}).click();}
 await p.getByRole('button',{name:label('Journey rules','旅の設定'),exact:true}).click();
 assert(await p.locator('[data-homestead-tutorial-toggle]').isChecked(),'fresh detailed tutorial is default');
 const manual=p.getByRole('checkbox',{name:label('Manual tactical combat','手動の戦術戦闘'),exact:true});assert(await manual.isChecked(),'manual combat still default');if(width!==1200)await manual.uncheck();
 if(dungeonTest){const weather=p.getByRole('checkbox',{name:label('Thirst and terrain effects','渇きと地形効果'),exact:true});if(await weather.count()&&await weather.isChecked())await weather.uncheck();}
 await p.locator('form.sa-create button[type=submit]').click();
 const stage=ph=>p.locator('[data-homestead-stage='+ph+']').waitFor();
 let accepted=0;
 const op=async name=>{const r=(await slot(p)).revision;const b=p.locator('[data-homestead-op='+name+']');await b.scrollIntoViewIfNeeded();await b.click();await p.waitForFunction(old=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>old,r);accepted++};
 const move=async direction=>{const old=(await slot(p)).revision;await p.locator('[data-homestead-move="'+direction+'"]').click();await p.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,old);accepted++};
 const route=async (target,dist=1)=>{const h=(await slot(p)).homestead,dirs=await p.evaluate(([h,t,d])=>window.path(h,t,d),[h,target,dist]);for(const d of dirs)await move(d)};
 await stage('walk');assert.equal(await p.locator('.sa-nav').count(),0);assert((await p.locator('[data-homestead-map]').boundingBox()).width>=width*.85);
 const pad=await p.locator('[data-field-pad=homestead-move]').boundingBox();assert(pad.x<width*.1&&pad.y+pad.height<=height+1,'pad lower left and within screen');if(safe)assert(pad.x>=safe.left-1&&pad.y+pad.height<=height-safe.bottom+1,'pad safe-area clearance');
 await shot(p,'wake-'+width);await move(0);await stage('gather');
 const {HOMESTEAD_SITES:sites,HOMESTEAD_RESOURCES:resources}=await p.evaluate(()=>window.map);
 for(const r of [...resources.filter(x=>x.kind==='wood').slice(0,4),resources.find(x=>x.kind==='fruit'),resources.find(x=>x.kind==='mushroom')]){
  await route(r.cell);const old=(await slot(p)).revision;await p.locator('[data-homestead-harvest="'+r.id+'"]').click();await p.waitForFunction(rev=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>rev,old);accepted++;
 }
 await stage('camp');await route(sites.camp);await op('camp');await stage('cook');
 const paused=(await slot(p)).homestead;
 await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('cook');assert.deepEqual((await slot(p)).homestead,paused);
 await shot(p,'camp-'+width);await op('cook');await stage('bedroll');await route(sites.bedroll);await op('bedroll');await stage('rest');await op('rest');await stage('combat');await route(sites.foe);await op('combat');
 await p.locator('[data-quarter-combat]').waitFor();const start=p.getByRole('button',{name:label('Continue to battle','戦闘を始める'),exact:true});if(await start.isVisible())await start.click();await shot(p,'combat-'+width);
 if(width===1200){
  const initial=await slot(p);assert(initial.delve.encounter.tactics);
  await p.waitForTimeout(1200);assert.deepEqual(await slot(p),initial,'default manual battle awaits input');
  const guard=p.getByRole('button',{name:label('Guard and counter','防御・反撃'),exact:true});
  const strike=p.getByRole('button',{name:label('Strike','通常攻撃'),exact:true});
  const spell=p.getByRole('button',{name:label('Starlight','星灯の術'),exact:true});
  for(let i=0;i<80;i++){
   const battle=await slot(p);if(!battle.delve?.encounter)break;
   const enemy=battle.delve.encounter.enemies.findIndex(x=>x.hp>0),foe=battle.delve.encounter.tactics.cells[enemy];
   if(await strike.isEnabled())await strike.click();else if(await spell.isEnabled())await spell.click();else{
    const tiles=await p.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));
    const dist=(a,c)=>Math.abs(a%9-c%9)+Math.abs(Math.floor(a/9)-Math.floor(c/9));
    tiles.sort((a,c)=>Number(a.risk)-Number(c.risk)||dist(a.id,foe)-dist(c.id,foe));
    if(tiles.length&&dist(tiles[0].id,foe)<dist(battle.delve.cell,foe))await p.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').click();
    else await guard.click();
   }await p.waitForTimeout(1000);
  }
 }
 await stage('floor');await route(sites.build);for(const operation of ['floor','walls','door','furnish'])await op(operation);
 await stage('deed');if(depthTest){
  const ids=await p.evaluate(()=>({rear:window.map.edgeId(2,1,-5,5),near:window.map.edgeId(2,1,1,5)}));
  const result=await p.evaluate(({rear,near})=>{
   const bed=document.querySelector('[data-homestead-furniture="10000184"]'),r=document.querySelector('[data-homestead-wall="'+rear+'"]'),f=document.querySelector('[data-homestead-wall="'+near+'"]');
   return {anchor:bed?.getAttribute('data-homestead-furniture-anchor'),depth:bed?.getAttribute('data-homestead-furniture-depth'),rearFirst:!!(r?.compareDocumentPosition(bed)&Node.DOCUMENT_POSITION_FOLLOWING),frontLast:!!(bed?.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING),rearOpacity:r?.getAttribute('opacity'),frontOpacity:f?.getAttribute('opacity')};
  },ids);assert.deepEqual(result,{anchor:'16',depth:'17',rearFirst:true,frontLast:true,rearOpacity:'1',frontOpacity:'0.36'});
  await shot(p,'bedfix-starter-'+width);
 }
 await shot(p,'house-'+width);await p.locator('[data-homestead-overview]').click();await shot(p,'meadow-'+width);await p.locator('[data-homestead-overview]').click();
 await route(sites.post);await op('deed');await stage('tax');await shot(p,'deed-'+width);await op('tax');await stage('exit');
 await route(sites.road,0);await op('exit');await p.locator('[data-city-at-gate="0"]').waitFor();await shot(p,'town-'+width);
 if(dungeonTest){
  const btn=(en,ja)=>p.getByRole('button',{name:label(en,ja),exact:true});
  const enter=async()=>{await btn('Explore','探索').click();await btn('Town activities','町の案内').click();await btn('Enter the ruins','遺跡へ入る').click();await p.locator('.sa-delve[data-mode=explore]').waitFor();};
  const restore=async()=>{const save=await slot(p);await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await p.locator('.sa-delve[data-mode=explore]').waitFor();assert.deepEqual(await slot(p),save);};
  const refill=async()=>{const before=await slot(p);if(before.delve.light<=5&&before.goods.lantern>0){const b=p.locator('.sa-lamp');if(await b.count()&&await b.first().isEnabled())await b.first().click();}};
  const goRoute=async route=>{for(const cell of route){
   await refill();const before=await slot(p),direction=await p.evaluate(([from,to])=>window.dungeonDirection(from,to),[before.delve.cell,cell]);assert.notEqual(direction,undefined);
   const b=p.locator(['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][direction]);assert(await b.isEnabled());await b.click();await p.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,before.revision);const after=await slot(p);assert.equal(after.delve.cell,cell);accepted++;
   assert(!after.delve.encounter,'unexpected random encounter while following planned corridor');
  }};
  const battle=async()=>{
   const initial=await slot(p);await btn('Confront','対峙する').click();await p.locator('[data-quarter-combat]').waitFor();const help=btn('Continue to battle','戦闘を始める');if(await help.isVisible())await help.click();await shot(p,'variable-battle-'+initial.location.x+'-'+width);
   if(width===1200){
    const guard=btn('Guard and counter','防御・反撃'),strike=btn('Strike','通常攻撃'),spell=btn('Starlight','星灯の術');
    for(let i=0;i<80;i++){
     const state=await slot(p);if(!state.delve?.encounter)break;
     const foe=state.delve.encounter.tactics.cells[state.delve.encounter.enemies.findIndex(x=>x.hp>0)];
     if(await strike.isEnabled())await strike.click();else if(await spell.isEnabled())await spell.click();else{
      const cells=await p.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));
      const best=await p.evaluate(([cells,from,foe])=>cells.sort((a,b)=>Number(a.risk)-Number(b.risk)||window.dungeonDistance(a.id,foe)-window.dungeonDistance(b.id,foe)).find(c=>window.dungeonDistance(c.id,foe)<window.dungeonDistance(from,foe)),[cells,state.delve.cell,foe]);
      if(best)await p.locator('.sa-tactical-grid [data-tile="'+best.id+'"]').click();else await guard.click();
     }await p.waitForTimeout(900);
    }
   }
   await p.locator('.sa-delve[data-mode=explore]').waitFor({timeout:90000});const after=await slot(p);assert(after.counters.combats+after.counters.pacified>initial.counters.combats+initial.counters.pacified);
  };
  const mapShot=async suffix=>{await btn('Automap','見取り図').click();const map=p.locator('.sa-screen-dialog .sa-maze');await map.waitFor();const size=await p.locator('.sa-delve').getAttribute('data-dungeon-size'),[w,h]=size.split('×').map(Number);assert.equal(await map.locator('span').count(),w*h);assert.equal(await map.getAttribute('data-dungeon-width'),String(w));await shot(p,'variable-map-'+suffix+'-'+width);await p.locator('.sa-screen-dialog').getByRole('button',{name:label('Close','閉じる'),exact:true}).click();};
  const layouts=[],places=[];let extended=0;
  for(let trip=0;trip<2;trip++){
   await enter();let state=await slot(p),plan=await p.evaluate(s=>window.dungeonPlan(s,'pack'),state);assert(plan.layout&&plan.layout.width>=11&&plan.layout.height>=11);layouts.push(plan.signature);places.push(state.location);await shot(p,'variable-entry-'+trip+'-'+width);
   if(trip===0){assert(plan.route.length);await goRoute(plan.route);await battle();}
   state=await slot(p);plan=await p.evaluate(s=>window.dungeonPlan(s,'extended'),state);
   if(plan.route.length){await goRoute(plan.route);state=await slot(p);assert(state.delve.cell>=81);extended++;await shot(p,'variable-extended-'+trip+'-'+width);}
   await mapShot(trip);await restore();await btn('Return to town','地上へ戻る').click();assert(!(await slot(p)).delve);
   if(trip===0){
    await btn('Map','地図').click();await btn('Roads and notes','街道と目印').click();await p.locator('.sa-road-list button').nth(3).click();await p.locator('[data-leave-trail],[data-city-field]').first().waitFor();if(await p.locator('[data-leave-trail]').isVisible())await p.locator('[data-leave-trail]').click();await p.locator('[data-city-field]').waitFor();
   }
  }
  assert.notDeepEqual(places[0],places[1]);assert.notEqual(layouts[0],layouts[1]);assert(extended>=1,'walk extended coordinates on at least one real floor');assert.deepEqual(errors,[]);console.log('W140 actual two region dungeons',width,height,'steps',accepted,'extended floors traversed',extended,'combat / variable map / exact restores PASS');await p.close();continue;
 }
 let cookingPlan;
 if(cookingTest||gardenTest){
  cookingPlan=await p.evaluate(s=>window.kitchenPlan(s),await slot(p));
  // Actual town market purchases supply the oven; no fixture or inventory injection.
  await p.getByRole('button',{name:label('Town life','暮らし'),exact:true}).click();
  await p.getByRole('button',{name:label('Market','市場'),exact:true}).click();
  for(const [good,needed] of Object.entries(poultryTest?{seed:2,herb:1}:gardenTest?{seed:2}:cookingPlan.cost))while((await slot(p)).goods[good]<needed){
   const row=p.locator('[data-good="'+good+'"]'),buy=row.getByRole('button',{name:/^(Buy|買う)/});
   const before=await slot(p),price=Number((await buy.innerText()).match(/(\d+) G/)[1]);await buy.click();
   await p.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,before.revision);
   const after=await slot(p);assert.equal(after.goods[good],before.goods[good]+1);assert.equal(after.gold,before.gold-price);
  }
  await p.getByRole('button',{name:label('Explore','探索'),exact:true}).click();
  await p.locator('[data-city-at-gate="0"]').waitFor();
 }
 await p.locator('[data-city-homestead]').click();await stage('complete');assert((await slot(p)).homestead.active);
 await route(sites.post);
 // The first estate enlargement uses genuinely gathered timber; no save mutation.
 for(const r of resources.filter(x=>x.kind==='wood').slice(4,6)){
  await route(r.cell);await p.locator('[data-homestead-harvest="'+r.id+'"]').click();
 }
 await route(sites.post);await p.locator('.sa-homestead-deed summary').click();await op('expand');assert.equal(await p.locator('[data-homestead-yard]').getAttribute('data-homestead-yard'),'7');await shot(p,'expanded-'+width);
 // Approve and edit an actual newly owned tile, not an empty preview or fixture.
 await route(4*15+5,0);
 await p.locator('[data-homestead-build]').click();
 const woodBefore=(await slot(p)).goods.timber;await op('lay-floor');
 const newFloor=await p.evaluate(()=>window.map.newFloor);
 assert.deepEqual((await slot(p)).homestead.yard.plot[newFloor],[0]);
 assert.equal((await slot(p)).goods.timber,woodBefore-1);
 await shot(p,'annex-floor-'+width);
 if(depthTest&&!gardenTest){
  const anchor=5*15+1,xEnd=5*15+2,yEnd=6*15+1,corner=6*15+2,stand=5*15;
  const target=p.locator('[data-homestead-build-panel] label select').first(),choice=p.locator('[data-homestead-furniture-choice]'),facing=p.locator('[data-homestead-facing]'),edgeSelect=p.locator('[data-homestead-build-panel] label select').last();
  const openBuild=async()=>{if(!await p.locator('[data-homestead-build-panel]').count())await p.locator('[data-homestead-build]').click();};
  const shutBuild=async()=>{if(await p.locator('[data-homestead-build-panel]').count())await p.locator('[data-homestead-build]').click();};
  for(const r of resources.filter(r=>r.kind==='wood')){if((await slot(p)).goods.timber>=16)break;await route(r.cell);const b=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await b.count()&&await b.isEnabled())await b.click();}
  for(const cell of [anchor,xEnd,yEnd,corner]){await route(cell,0);await openBuild();await target.selectOption(String(cell));await op('lay-floor');}
  // Rear and front edges of both possible two-cell furniture footprints.
  for(const [cell,d,approach] of [[xEnd,-5,4*15+2],[xEnd,1,5*15+3],[yEnd,-1,6*15],[yEnd,5,7*15+1]]){await route(approach,0);await openBuild();await target.selectOption(String(cell));await edgeSelect.selectOption(String(d));await op('wall-place');}
  await route(stand,0);await openBuild();await target.selectOption(String(anchor));await choice.selectOption('10000184');await facing.selectOption('0');await op('place-furniture');
  const proof=async(id,dir)=>{
   const before=await slot(p),cell=dir%2?yEnd:xEnd,d=await p.evaluate(([x,y,dir])=>({rear:window.map.edgeId(x,y,dir%2?-1:-5,7),front:window.map.edgeId(x,y,dir%2?5:1,7)}),[cell%15,Math.floor(cell/15),dir]);
   const result=await p.evaluate(({id,anchor,rear,front})=>{
    const prop=document.querySelector('[data-homestead-furniture="'+id+'"][data-homestead-furniture-anchor="'+anchor+'"]'),r=document.querySelector('[data-homestead-wall="'+rear+'"]'),f=document.querySelector('[data-homestead-wall="'+front+'"]');
    return {cell:prop?.getAttribute('data-homestead-furniture-depth'),rearFirst:!!(r?.compareDocumentPosition(prop)&Node.DOCUMENT_POSITION_FOLLOWING),frontLast:!!(prop?.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING),worldTransform:prop?.transform.baseVal.getItem(0).matrix.e+prop?.parentElement.transform.baseVal.getItem(0).matrix.e,worldY:prop?.transform.baseVal.getItem(0).matrix.f+prop?.parentElement.transform.baseVal.getItem(0).matrix.f};
   },{id:id+dir,anchor,rear:d.rear,front:d.front});
   assert.deepEqual(result,{cell:String(cell),rearFirst:true,frontLast:true,worldTransform:(1-5)*40,worldY:(1+5)*20});assert.deepEqual(await slot(p),before,'painting never mutates save');
  };
  for(let dir=0;dir<4;dir++){
   if(dir){await openBuild();await target.selectOption(String(anchor));await facing.selectOption(String(dir));const pre=await slot(p);await op('rotate-piece');assert.equal((await slot(p)).goods.timber,pre.goods.timber);}
   await shutBuild();await proof(10000184,dir);await shot(p,'bedfix-direction-'+dir+'-'+width);
  }
  // Replace the bed with two other actual multi-cell furnishings.
  for(const [id,dir] of [[10000188,1],[10000148,0]]){
   await openBuild();await target.selectOption(String(anchor));await op('remove-piece');await choice.selectOption(String(id));await facing.selectOption(String(dir));await op('place-furniture');await shutBuild();await proof(id,dir);await shot(p,'bedfix-prop-'+id+'-'+width);
  }
  await route(4*15+2,0);await openBuild();await target.selectOption(String(xEnd));await edgeSelect.selectOption('-5');await op('wall-door');await op('wall-toggle');await shutBuild();
  // Door retains its actual depth layer, cannot change a furniture's anchor.
  const roofSave=await slot(p);await proof(10000148,0);await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),roofSave);
  await proof(10000148,0);await shot(p,'bedfix-door-restored-'+width);
  assert.deepEqual(errors,[]);console.log('W139 actual depth',width,height,'operations',accepted,'starter rear wall before bed, 4 directions, other two-cell furniture, outer edge/door after and before, exact anchor/save, JS0 PASS');await p.close();continue;
 }
 if(gardenTest){
  // This is the same unmodified fresh journey, including actual town seed purchases.
  if(await p.locator('[data-homestead-build-panel]').count())await p.locator('[data-homestead-build]').click();
  for(const r of resources.filter(r=>r.kind==='wood')){
   if((await slot(p)).goods.timber>=12)break;await route(r.cell);const b=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await b.count()&&await b.isEnabled())await b.click();
  }
  assert((await slot(p)).goods.seed>=2&& (await slot(p)).goods.timber>=8);
  const bed=5*15+6,berryBed=6*15+6,pot=4*15+5,chest=6*15+4;
  const target=p.locator('[data-homestead-build-panel] label select').first(),choice=p.locator('[data-homestead-furniture-choice]'),facing=p.locator('[data-homestead-facing]');
  const build=async()=>{if(!await p.locator('[data-homestead-build-panel]').count())await p.locator('[data-homestead-build]').click();};
  const shutBuild=async()=>{if(await p.locator('[data-homestead-build-panel]').count())await p.locator('[data-homestead-build]').click();};
  await route(6*15+4,0);await build();await target.selectOption(String(chest));await op('lay-floor');
  for(const [cell,id,stand] of [[pot,10000192,5*15+5],[chest,10000128,6*15+3]]){await route(stand,0);await build();await target.selectOption(String(cell));await choice.selectOption(String(id));await facing.selectOption('0');await op('place-furniture');}
  await route(sites.spring);await op('water');await op('garden-fill');assert.equal((await slot(p)).homestead.gardenWater,6);assert(await p.locator('[data-homestead-op=garden-fill]').isDisabled());
  for(const [cell,stand] of [[bed,5*15+5],[berryBed,6*15+7]]){await route(stand,0);await build();await target.selectOption(String(cell));const before=await slot(p);await op('garden-build');assert.equal((await slot(p)).goods.timber,before.goods.timber-1);assert.deepEqual((await slot(p)).homestead.garden[cell],{});assert(await p.locator('[data-homestead-op=lay-floor]').isDisabled());}
  await shutBuild();
  const panel=p.locator('[data-homestead-garden-panel]'),close=()=>p.locator('[data-homestead-garden-close]').click(),cropChoice=p.locator('[data-homestead-crop-choice]');
  const open=async(cell)=>{if(await panel.count())await close();await p.locator('[data-homestead-garden-open="'+cell+'"]').click();};
  const focus=async name=>{const button=p.locator('[data-homestead-op='+name+']');await button.scrollIntoViewIfNeeded();const box=await button.boundingBox(),hud=await p.locator('.sa-homestead-panel').boundingBox(),head=await panel.locator('header').boundingBox();assert(box.x>=hud.x-1&&box.x+box.width<=hud.x+hud.width+1&&box.y>=hud.y-1&&box.y+box.height<=hud.y+hud.height+1,'garden action visible');assert(head.y>=hud.y-1&&head.y+head.height<=hud.y+hud.height+1,'garden header visible');if(safe)assert(hud.x>=safe.left-1&&hud.x+hud.width<=width-safe.right+1&&hud.y+hud.height<=height-safe.bottom+1,'garden controls in safe area');if(width===568){const cell=await panel.getAttribute('data-homestead-garden-panel'),tile=await p.locator('[data-homestead-garden-bed="'+cell+'"]').boundingBox(),map=await p.locator('[data-homestead-map]').boundingBox();assert(tile&&tile.y>=map.y-1&&tile.y+tile.height<=hud.y+2,'selected soil remains above focused landscape panel');}};
  for(const [cell,stand,kind] of [[bed,5*15+5,'grain'],[berryBed,6*15+7,'berry']]){
   await route(stand,0);if(width===1200){await p.locator('[data-homestead-garden-object="'+cell+'"]').click();}else await open(cell);
   await cropChoice.selectOption(kind);await focus('garden-sow');await shot(p,'garden-sow-'+kind+'-'+width);const before=await slot(p);await op('garden-sow');let after=await slot(p);assert.equal(after.goods.seed,before.goods.seed-1);assert.equal(after.time,before.time+1);assert.equal(after.homestead.garden[cell].crop.kind,kind);assert.equal(after.homestead.garden[cell].crop.started,before.time);assert.equal((await p.locator('[data-homestead-crop-cell="'+cell+'"]').getAttribute('data-homestead-crop-stage')),'0');assert.equal(await p.locator('[data-homestead-op=garden-harvest]').count(),0);await focus('garden-water');const watered=await slot(p);await op('garden-water');after=await slot(p);assert.equal(after.homestead.gardenWater,watered.homestead.gardenWater-1);assert(after.homestead.garden[cell].crop.watered);assert(await p.locator('[data-homestead-op=garden-water]').isDisabled());await shot(p,'garden-watered-'+kind+'-'+width);await close();
  }
  await build();await target.selectOption(String(berryBed));assert(await p.locator('[data-homestead-op=garden-remove]').isDisabled());assert(await p.locator('[data-homestead-growing-bed]').count());await shutBuild();
  const planted=await slot(p),ready=Math.max(...Object.values(planted.homestead.garden).map(x=>x.crop.ready));
  const leave=async()=>{await route(sites.road,0);assert.equal(await panel.count(),0);await op('exit');await p.getByRole('button',{name:label('Town life','暮らし'),exact:true}).click();await p.locator('.sa-workspace').getByRole('button',{name:label('Home','住まい'),exact:true}).click();};
  const returnHome=async()=>{await p.getByRole('button',{name:label('Explore','探索'),exact:true}).click();await p.locator('[data-city-at-gate="0"]').waitFor();await p.locator('[data-city-homestead]').click();await stage('complete');};
  const wait=p.getByRole('button',{name:label('Wait eight hours','8時間、時間を進める'),exact:true});
  const waitEight=async()=>{const before=await slot(p);await wait.click();await p.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,before.revision);assert.equal((await slot(p)).time,before.time+8);};
  await leave();await waitEight();await waitEight();await returnHome();
  await route(5*15+5,0);await open(bed);assert.equal(await p.locator('[data-homestead-crop-cell="'+bed+'"]').getAttribute('data-homestead-crop-stage'),'1');await shot(p,'garden-growing-'+width);await close();
  await leave();for(let i=0;i<8&&(await slot(p)).time<ready;i++)await waitEight();
  assert((await slot(p)).time>=ready);assert.deepEqual((await slot(p)).homestead.garden,planted.homestead.garden);assert.deepEqual((await slot(p)).workshop,planted.workshop);
  await returnHome();
  const mature=await slot(p);await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),mature);
  for(const [cell,stand,kind,quantity] of [[bed,5*15+5,'grain',4],[berryBed,6*15+7,'berry',3]]){await route(stand,0);await open(cell);assert.equal(await p.locator('[data-homestead-crop-cell="'+cell+'"]').getAttribute('data-homestead-crop-stage'),'2');await focus('garden-harvest');await shot(p,'garden-ripe-'+kind+'-'+width);const before=await slot(p);await op('garden-harvest');const after=await slot(p);assert.equal(after.goods[kind],before.goods[kind]+quantity);assert.equal(after.counters.harvests,before.counters.harvests+1);assert.deepEqual(after.homestead.garden[cell],{});assert.equal(await p.locator('[data-homestead-op=garden-harvest]').count(),0);await close();}
  await route(5*15+5,0);await p.locator('[data-homestead-kitchen-open="'+pot+'"]').click();await p.locator('[data-homestead-meal-choice]').selectOption('garden-berry-porridge');const food=await slot(p);await op('prepare-meal');let after=await slot(p);assert.equal(after.goods.berry,food.goods.berry-1);assert.equal(after.goods.grain,food.goods.grain-1);assert.equal(after.journey.meals['garden-berry-porridge'],1);await shot(p,'garden-kitchen-'+width);await p.locator('[data-homestead-kitchen-close]').click();
  console.log('W137',width,'prepared harvested produce; heading to storage');
  await route(6*15+3,0);await p.locator('[data-homestead-storage-open="'+chest+'"]').click();await p.locator('[data-homestead-storage-good]').selectOption('grain');const carry=await slot(p);await op('storage-deposit');assert.equal((await slot(p)).goods.grain,carry.goods.grain-1);assert.equal((await slot(p)).homestead.storage[chest].grain,1);await p.locator('[data-homestead-storage-close]').click();
  console.log('W137',width,'stored harvest; returning to clear empty bed');
  await route(6*15+7,0);await build();await target.selectOption(String(berryBed));const wood=await slot(p);await op('garden-remove');assert.equal((await slot(p)).goods.timber,wood.goods.timber+1);assert.equal((await slot(p)).homestead.garden[berryBed],undefined);await shutBuild();
  if(poultryTest){
   // Furnish a real independent poultry yard while retaining the working field.
   const feed=5*15+1,feedEnd=5*15+2,nest=6*15+1,nest2=6*15+2,henPanel=p.locator('[data-homestead-hen-panel]');
   await route(sites.post);
   for(const r of resources.filter(r=>r.kind==='wood')){if((await slot(p)).goods.timber>=18)break;await route(r.cell);const b=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await b.count()&&await b.isEnabled())await b.click();}
   while((await slot(p)).gold<16){await route(sites.post);assert((await slot(p)).goods.timber>=3);await op('sell-timber');}
   for(const r of resources.filter(r=>r.kind==='wood')){if((await slot(p)).goods.timber>=12)break;await route(r.cell);const b=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await b.count()&&await b.isEnabled())await b.click();}
   for(const cell of [feed,feedEnd,nest,nest2]){await route(cell,0);await build();await target.selectOption(String(cell));await op('lay-floor');}
   for(const [cell,id,stand] of [[feed,10000148,4*15+1],[nest,10000152,6*15],[nest2,10000152,6*15+3]]){await route(stand,0);await build();await target.selectOption(String(cell));await choice.selectOption(String(id));await facing.selectOption('0');await op('place-furniture');}
   await shutBuild();
   const openHen=async cell=>{if(await henPanel.count())await p.locator('[data-homestead-hen-close]').click();await p.locator('[data-homestead-hen-open="'+cell+'"]').click();};
   const closeHen=()=>p.locator('[data-homestead-hen-close]').click();
   const henFocus=async name=>{const button=p.locator('[data-homestead-op='+name+']');await button.scrollIntoViewIfNeeded();const box=await button.boundingBox(),hud=await p.locator('.sa-homestead-panel').boundingBox();assert(box.x>=hud.x-1&&box.x+box.width<=hud.x+hud.width+1&&box.y>=hud.y-1&&box.y+box.height<=hud.y+hud.height+1,'poultry action visible');if(safe)assert(hud.x>=safe.left-1&&hud.x+hud.width<=width-safe.right+1&&hud.y+hud.height<=height-safe.bottom+1,'poultry HUD safe area');};
   await route(4*15+1,0);await openHen(feed);
   const purchase=await slot(p);await henFocus('hen-adopt');await op('hen-adopt');assert.equal((await slot(p)).gold,purchase.gold-8);assert.equal((await slot(p)).homestead.hens.count,1);
   await closeHen();await route(4*15+2,0);await openHen(feedEnd);
   await op('hen-adopt');assert.equal((await slot(p)).homestead.hens.count,2);assert(await p.locator('[data-homestead-op=hen-adopt]').isDisabled());assert.equal(await p.locator('[data-yard-hen]').count(),2);
   const grain=await slot(p);assert(grain.goods.grain>=2);await henFocus('hen-feed');await shot(p,'poultry-flock-'+width);await op('hen-feed');const fed=await slot(p);assert.equal(fed.goods.grain,grain.goods.grain-2);assert.equal(fed.homestead.hens.cycle.eggs,3);assert(await p.locator('[data-homestead-op=hen-feed]').isDisabled());await shot(p,'poultry-fed-'+width);await closeHen();
   await route(6*15,0);await build();await target.selectOption(String(nest));assert(await p.locator('[data-homestead-op=remove-piece]').isDisabled());await shutBuild();
   await openHen(nest);assert(await p.locator('[data-homestead-op=hen-collect]').isDisabled());await closeHen();
   // The multi-day garden + poultry journey is played under the default one-life
   // survival rules. Use the protagonist's actual remaining supplies before the
   // next long town wait: an unfed hero can die in this wait even when hens and
   // crops are progressing correctly, depending on the tutorial combat rolls.
   await route(sites.spring,0);const thirsty=await slot(p);await op('water');
   assert.equal((await slot(p)).frontier.hydration,thirsty.time,'spring refills hydration without advancing time');
   await leave();
   const meals=p.locator('.sa-workspace .sa-panel-navigation').getByRole('button',{name:label('Meals','食事'),exact:true});
   const home=p.locator('.sa-workspace .sa-panel-navigation').getByRole('button',{name:label('Home','住まい'),exact:true});
   await meals.click();
   const hungry=await slot(p),ration=p.getByRole('button',{name:label(/^Eat a packed meal/,/^携行する弁当を食べる/)});
   assert(hungry.goods.ration>0&&await ration.isEnabled(),'an ordinary packed meal is available');
   await ration.click();await p.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,hungry.revision);
   const nourished=await slot(p);
   assert.equal(nourished.goods.ration,hungry.goods.ration-1);assert.equal(nourished.lastMealAt,hungry.time);assert.equal(nourished.time,hungry.time);
   assert(nourished.hp>0&&nourished.fallenAt===null);
   await home.click();await wait.waitFor({state:'visible'});
   console.log('W138',width,'ordinary spring drink and packed meal before poultry wait',JSON.stringify({time:nourished.time,hp:nourished.hp,lastMealAt:nourished.lastMealAt,hydration:nourished.frontier.hydration}));
   for(let i=0;i<8&&(await slot(p)).time<fed.homestead.hens.cycle.ready;i++){
    await waitEight();const rested=await slot(p);assert(rested.hp>0&&rested.fallenAt===null,'hero survives the actual poultry waiting period');
   }
   await returnHome();
   assert.deepEqual((await slot(p)).homestead.hens,fed.homestead.hens);assert.deepEqual((await slot(p)).workshop,fed.workshop);
   const beforeReload=await slot(p);await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),beforeReload);
   await route(6*15,0);await openHen(nest);await henFocus('hen-collect');await shot(p,'poultry-eggs-'+width);const egg=await slot(p);await op('hen-collect');assert.equal((await slot(p)).goods.egg,egg.goods.egg+3);assert(!(await slot(p)).homestead.hens.cycle);assert(await p.locator('[data-homestead-op=hen-collect]').isDisabled());await closeHen();
   await route(5*15+5,0);await p.locator('[data-homestead-kitchen-open="'+pot+'"]').click();await p.locator('[data-homestead-meal-choice]').selectOption('egg-soup');const soup=await slot(p);await op('prepare-meal');assert.equal((await slot(p)).goods.egg,soup.goods.egg-1);assert.equal((await slot(p)).goods.herb,soup.goods.herb-1);assert.equal((await slot(p)).journey.meals['egg-soup'],1);await shot(p,'poultry-soup-'+width);await p.locator('[data-homestead-kitchen-close]').click();
   console.log('W138',width,'soup cooked, storing egg');await route(6*15+3,0);await p.locator('[data-homestead-storage-open="'+chest+'"]').click();await p.locator('[data-homestead-storage-good]').selectOption('egg');await op('storage-deposit');assert.equal((await slot(p)).homestead.storage[chest].egg,1);await p.locator('[data-homestead-storage-close]').click();
   console.log('W138',width,'egg stored, real reload');const exact=await slot(p);await p.locator('.sa-status > button').first().click();await p.reload({waitUntil:'domcontentloaded',timeout:30000});await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});await p.evaluate(()=>window.mount('HIRAGANA'));await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),exact);
   console.log('W138',width,'kana exact reload, returning to feed');await route(4*15+1,0);await openHen(feed);assert((await henPanel.innerText()).includes('えさだい'));await henFocus('hen-feed');await shot(p,'poultry-kana-'+width);
   assert.deepEqual(errors,[]);console.log('W138 actual poultry',width,height,'operations',accepted,'actual 2 hens, feed, town maturity, exact restore, eggs, soup, storage, kana and safe area PASS');await p.close();continue;
  }
  console.log('W137',width,'empty bed reclaimed, reloading title and kana');
  const saved=await slot(p);await p.locator('.sa-status > button').first().click();await p.reload({waitUntil:'domcontentloaded',timeout:30000});await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});await p.evaluate(()=>window.mount('HIRAGANA'));await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),saved);
  await route(5*15+5,0);await open(bed);assert((await panel.innerText()).includes('はたけ'));await cropChoice.selectOption('vegetable');await focus('garden-sow');await shot(p,'garden-kana-'+width);
  assert.deepEqual(errors,[]);console.log('W137 actual garden',width,height,'operations',accepted,'real seed purchase, two beds, spring water, 3 visible growth stages in town, exact save, ripe harvests, kitchen and storage, removal, kana, safe area PASS');await p.close();continue;
 }
 if(advanced){
  const target=p.locator('[data-homestead-build-panel] label select').first(),select=async c=>target.selectOption(String(c));
  const material=p.locator('[data-homestead-material]'),choice=p.locator('[data-homestead-furniture-choice]'),facing=p.locator('[data-homestead-facing]');
  const oreBefore=(await slot(p)).goods.ore;assert(oreBefore>=4,'actual origin and calling supplies');
  await select(4*15+6);await material.selectOption('1');await op('place-piece');
  assert.equal((await slot(p)).goods.ore,oreBefore-1);
  await select(5*15+5);await material.selectOption('2');await op('place-piece');
  assert.equal((await slot(p)).goods.ore,oreBefore-3);
  await select(4*15+5);await material.selectOption('1');await p.locator('[data-homestead-build-panel] label select').last().selectOption('1');
  await op('wall-place');assert.equal((await slot(p)).goods.ore,oreBefore-4);await shot(p,'advanced-wall-'+width);
  await op('wall-remove');assert.equal((await slot(p)).goods.ore,oreBefore-3);
  await route(3*15+5,0);await select(4*15+5);await choice.selectOption('10000188');await facing.selectOption('0');
  const wood=(await slot(p)).goods.timber;assert(wood>=3);
  await op('place-furniture');assert.equal((await slot(p)).goods.timber,wood-3);
  assert(await p.locator('[data-homestead-furniture="10000188"]').count());await shot(p,'advanced-table-'+width);
  await facing.selectOption('1');await op('rotate-piece');assert.equal((await slot(p)).goods.timber,wood-3);assert(await p.locator('[data-homestead-furniture="10000189"]').count());await shot(p,'advanced-rotated-'+width);
  await op('remove-piece');assert.equal((await slot(p)).goods.timber,wood);
  await choice.selectOption('32');await facing.selectOption('2');await op('place-furniture');assert.equal((await slot(p)).goods.timber,wood-2);
  assert(await p.locator('[data-homestead-furniture="34"]').count());await shot(p,'advanced-chair-'+width);
  const bounds=await p.locator('[data-homestead-build-panel]').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=width+1);if(safe){const hud=await p.locator('.sa-homestead-panel').boundingBox();assert(hud.x>=safe.left-1&&hud.x+hud.width<=width-safe.right+1&&hud.y+hud.height<=height-safe.bottom+1,'builder safe-area clearance');}
  await route(sites.road,0);await op('exit');await p.locator('[data-city-homestead]').click();await stage('complete');
  assert.equal((await slot(p)).goods.ore,oreBefore-3);assert.deepEqual((await slot(p)).homestead.yard.plot[newFloor],[0,34]);
 }

 if(cookingTest){
  // Fresh play has already bought the food, gathered wood and paid for expansion.
  if(await p.locator('[data-homestead-build-panel]').count())await p.locator('[data-homestead-build]').click();
  for(const r of resources.filter(r=>r.kind==='wood')){
   if((await slot(p)).goods.timber>=16)break;
   await route(r.cell);const harvest=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await harvest.count()&&await harvest.isEnabled())await harvest.click();
  }
  assert((await slot(p)).goods.timber>=12,'enough genuinely gathered timber');
  for(const r of resources.filter(r=>r.kind==='fruit')){if((await slot(p)).goods.berry>=2)break;await route(r.cell);const gather=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await gather.count()&&await gather.isEnabled())await gather.click();}
  assert((await slot(p)).goods.berry>=2,'genuinely gathered berries for two recipes');
  const pot=6*15+4,oven=4*15+6,table=5*15+5,tableEnd=5*15+6;
  const target=p.locator('[data-homestead-build-panel] label select').first(),choice=p.locator('[data-homestead-furniture-choice]'),facing=p.locator('[data-homestead-facing]');
  const openBuild=async()=>{const b=p.locator('[data-homestead-build]');if(!await p.locator('[data-homestead-build-panel]').count())await b.click();};
  for(const tile of [pot,oven,table,tableEnd]){await route(tile,0);await openBuild();await target.selectOption(String(tile));await op('lay-floor');}
  for(const [cell,id,stand] of [[pot,10000192,6*15+3],[oven,10000112,4*15+7],[table,10000188,4*15+5]]){
   await route(stand,0);await openBuild();await target.selectOption(String(cell));await choice.selectOption(String(id));await facing.selectOption('0');await op('place-furniture');
   assert(await p.locator('[data-homestead-furniture="'+id+'"]').count());
  }
  await p.locator('[data-homestead-build]').click();
  const selectMeal=p.locator('[data-homestead-meal-choice]'),closeKitchen=()=>p.locator('[data-homestead-kitchen-close]').click();
  const openKitchen=async(cell,id)=>{await p.locator('[data-homestead-kitchen-open="'+cell+'"]').click();await selectMeal.selectOption(id);};
  const focus=async name=>{
   const panel=p.locator('[data-homestead-kitchen-panel]'),control=p.locator('[data-homestead-op='+name+']');await control.scrollIntoViewIfNeeded();
   const h=await p.locator('.sa-homestead-panel').boundingBox(),b=await control.boundingBox(),close=await p.locator('[data-homestead-kitchen-close]').boundingBox(),selection=await selectMeal.boundingBox();
   assert(b.x>=h.x-1&&b.x+b.width<=h.x+h.width+1&&b.y+b.height<=h.y+h.height+1,'action within focused HUD');
   if(safe)assert(h.x>=safe.left-1&&h.x+h.width<=width-safe.right+1&&h.y+h.height<=height-safe.bottom+1,'kitchen safe area');
   if(width===568){assert(close.y>=h.y-1&&close.y+close.height<=h.y+h.height+1);assert(selection.y>=h.y-1&&selection.y+selection.height<=h.y+h.height+1);}
   assert.equal(await panel.count(),1);
  };
  await route(6*15+3,0);
  if(width===1200)await p.locator('[data-homestead-kitchen-object="'+pot+'"]').click();else await p.locator('[data-homestead-kitchen-open="'+pot+'"]').click();
  await selectMeal.selectOption('meadow-ration');await focus('prepare-meal');await shot(p,'kitchen-pack-'+width);
  let before=await slot(p);await op('prepare-meal');let after=await slot(p);
  assert.equal(after.goods.ration,before.goods.ration+1);assert.equal(after.goods.berry,before.goods.berry-1);assert.equal(after.homestead.mushrooms,before.homestead.mushrooms-1);assert.equal(after.goods.timber,before.goods.timber-1);assert.equal(after.lastMealAt,before.lastMealAt);assert.equal(after.time,before.time+1);
  assert(await p.locator('[data-homestead-op=prepare-meal]').isDisabled());
  await selectMeal.selectOption('garden-berry-porridge');await focus('prepare-meal');await shot(p,'kitchen-pot-'+width);before=await slot(p);await op('prepare-meal');after=await slot(p);
  assert.equal(after.journey.meals['garden-berry-porridge'],1);assert.equal(after.goods.berry,before.goods.berry-1);assert.equal(after.goods.grain,before.goods.grain-1);assert.equal(after.goods.timber,before.goods.timber-1);
  await route(4*15+7,0);assert.equal(await p.locator('[data-homestead-kitchen-panel]').count(),0);
  await openKitchen(oven,cookingPlan.oven);await focus('prepare-meal');await shot(p,'kitchen-oven-'+width);before=await slot(p);await op('prepare-meal');after=await slot(p);
  assert.equal(after.journey.meals[cookingPlan.oven],1);for(const [good,n] of Object.entries(cookingPlan.ovenCost))assert.equal(after.goods[good],before.goods[good]-n);assert.equal(after.goods.timber,before.goods.timber-1);
  assert.equal(after.time,before.time+1);assert.equal(after.lastMealAt,before.lastMealAt);const canBakeAgain=after.goods.timber>=1&&Object.entries(cookingPlan.ovenCost).every(([good,n])=>after.goods[good]>=n);assert.equal(await p.locator('[data-homestead-op=prepare-meal]').isEnabled(),canBakeAgain);
  await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),after);
  await route(6*15+6,0);await openKitchen(tableEnd,'garden-berry-porridge');await focus('table-meal');await shot(p,'kitchen-table-'+width);before=await slot(p);await op('table-meal');after=await slot(p);
  assert.equal(after.journey.meals['garden-berry-porridge'],0);assert.equal(after.journey.meal.id,'garden-berry-porridge');assert.equal(after.journey.meal.until,before.time+16);assert.equal(after.lastMealAt,before.time);assert.equal(after.time,before.time);assert.equal(after.gold,before.gold);
  assert.equal(after.journey.meals[cookingPlan.oven],1);await closeKitchen();await route(sites.road,0);
  assert.equal(await p.locator('[data-homestead-kitchen-open]').count(),0);await op('exit');await p.locator('[data-city-homestead]').click();await stage('complete');
  assert.deepEqual((await slot(p)).journey.meals,after.journey.meals);assert.deepEqual((await slot(p)).journey.meal,after.journey.meal);
  const kitchenSaved=await slot(p);
  await p.locator('.sa-status > button').first().click();await p.reload({waitUntil:'domcontentloaded',timeout:30000});await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});await p.evaluate(()=>window.mount('HIRAGANA'));
  await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),kitchenSaved);
  await route(6*15+6,0);await openKitchen(tableEnd,cookingPlan.oven);assert((await p.locator('[data-homestead-kitchen-panel]').innerText()).includes('たべる'));
  await focus('table-meal');await shot(p,'kitchen-kana-'+width);
  assert.deepEqual(errors,[]);console.log('W136 actual kitchen',width,height,'operations',accepted,'real market, pot packing and regional cook, oven, dining table second footprint, active meal effect, save/town/kana, safe area PASS');await p.close();continue;
 }

 // W135: actual furniture placed on the W134 expanded stone and brick
 // floors. No save injection; the tutorial's gathered food is stored.
 const chestCell=4*15+6,cabinetCell=5*15+5,standing=5*15+6;
 const storageOpen=c=>p.locator('[data-homestead-storage-open="'+c+'"]');
 const storageGood=p.locator('[data-homestead-storage-good]'),storageAmount=p.locator('[data-homestead-storage-amount]');
 const chooseStorage=async (cell,good,amount=1)=>{if(!await storageOpen(cell).isVisible()&&await p.locator('[data-homestead-storage-panel]').count())await p.locator('[data-homestead-storage-close]').click();await storageOpen(cell).click();await storageGood.selectOption(good);await storageAmount.selectOption(String(amount));};
 let carryBefore;
 if(storageTest){
  for(const r of resources.filter(r=>r.kind==='wood')){
   if((await slot(p)).goods.timber>=7)break;
   await route(r.cell);const harvest=p.locator('[data-homestead-harvest="'+r.id+'"]');if(await harvest.count()&&await harvest.isEnabled())await harvest.click();
  }
  assert((await slot(p)).goods.timber>=5,'genuine timber for chest, cabinet, and deposit');
  await route(standing,0);await p.locator('[data-homestead-build]').click();
  const target=p.locator('[data-homestead-build-panel] label select').first(),choice=p.locator('[data-homestead-furniture-choice]'),face=p.locator('[data-homestead-facing]');
  await target.selectOption(String(chestCell));await choice.selectOption('10000128');await face.selectOption('3');await op('place-furniture');
  await target.selectOption(String(cabinetCell));await choice.selectOption('10000032');await face.selectOption('2');await op('place-furniture');
  assert.equal(await storageOpen(chestCell).count(),1);assert.equal(await storageOpen(cabinetCell).count(),1);
  carryBefore=await slot(p);
  assert(carryBefore.goods.timber>=1&&carryBefore.goods.berry>=1&&carryBefore.homestead.mushrooms>=1);
  if(width===1200){await p.locator('[data-homestead-build]').click();await p.locator('[data-homestead-storage-object="'+chestCell+'"]').click();await storageGood.selectOption('timber');await storageAmount.selectOption('1');}
  else await chooseStorage(chestCell,'timber');
  await op('storage-deposit');
  assert.equal((await slot(p)).goods.timber,carryBefore.goods.timber-1);
  assert.deepEqual((await slot(p)).homestead.storage[chestCell],{timber:1});
  assert.equal(await p.locator('[data-homestead-storage-count]').textContent().then(x=>x.includes('1/16')),true);
  await p.locator('[data-homestead-storage-amount]').selectOption('16');assert(await p.locator('[data-homestead-op="storage-deposit"]').isDisabled());await storageAmount.selectOption('1');
  const reveal=p.locator('[data-homestead-op="storage-withdraw"]');await reveal.scrollIntoViewIfNeeded();await shot(p,'storage-chest-'+width);
  if(safe){const box=await reveal.boundingBox(),hud=await p.locator('.sa-homestead-panel').boundingBox();assert(box.x>=safe.left-1&&box.x+box.width<=width-safe.right+1&&box.y>=hud.y-1&&box.y+box.height<=height-safe.bottom+1,'storage buttons inside safe area');const title=await p.locator('[data-homestead-storage-panel] header').boundingBox();assert(title.y>=hud.y-1&&title.y+title.height<=hud.y+hud.height+1,'storage header remains visible with transfer controls');}
  await p.locator('[data-homestead-storage-close]').click();await p.locator('[data-homestead-build]').click();await target.selectOption(String(chestCell));
  assert(await p.locator('[data-homestead-op=remove-piece]').isDisabled());assert(await p.locator('[data-homestead-filled-furniture]').count());
  await face.selectOption('0');await op('rotate-piece');assert.deepEqual((await slot(p)).homestead.storage[chestCell],{timber:1});
  await p.locator('[data-homestead-material]').selectOption('0');await p.locator('[data-homestead-build-panel] label select').last().selectOption('5');
  if((await slot(p)).goods.timber>=1){
   await op('wall-place');assert.equal(await storageOpen(chestCell).count(),0);await op('wall-remove');await storageOpen(chestCell).waitFor();
  }
  await chooseStorage(cabinetCell,'berry');assert.equal(await storageGood.locator('option[value="timber"]').count(),0);await op('storage-deposit');
  await storageGood.selectOption('mushroom');await op('storage-deposit');
  assert.deepEqual((await slot(p)).homestead.storage[cabinetCell],{berry:1,mushroom:1});
  assert.equal((await slot(p)).goods.berry,carryBefore.goods.berry-1);assert.equal((await slot(p)).homestead.mushrooms,carryBefore.homestead.mushrooms-1);
  assert.equal((await slot(p)).time,carryBefore.time);
  await p.locator('[data-homestead-op=storage-withdraw]').scrollIntoViewIfNeeded();await shot(p,'storage-cabinet-'+width);
  await route(sites.road,0);assert.equal(await p.locator('[data-homestead-storage-panel]').count(),0);assert.equal(await storageOpen(chestCell).count(),0);
  const stored=structuredClone((await slot(p)).homestead.storage);
  await op('exit');await p.locator('[data-city-homestead]').click();await stage('complete');
  assert.deepEqual((await slot(p)).homestead.storage,stored);await shot(p,'storage-town-return-'+width);
 }
 if(storageTest&&width===844)console.log('W135 844: restore from title with filled furniture');
 const fullSaved=await slot(p),saved=fullSaved.homestead;await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual((await slot(p)).homestead,saved);if(advanced)assert.deepEqual(await slot(p),fullSaved);
 if(advanced&&width===844){
  if(storageTest)console.log('W135 844: fresh page reload before Japanese kana mount');
  await p.reload({waitUntil:'domcontentloaded',timeout:30000});
  if(storageTest)console.log('W135 844: document loaded');
  await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  if(storageTest)console.log('W135 844: bundle mounted');
  await p.evaluate(()=>window.mount('HIRAGANA'));
  await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual((await slot(p)).homestead,saved);
  if(storageTest)console.log('W135 844: kana save resumed');
  await p.locator('[data-homestead-build]').click();assert(await p.locator('[data-homestead-build-panel]').textContent().then(text=>text.includes('ゆかと かべの そざい')&&text.includes('かぐの むき')));
  await p.locator('[data-homestead-furniture-choice]').scrollIntoViewIfNeeded();await shot(p,'advanced-kana-'+width);
 }
 if(storageTest){
  // The save above contains both occupied cupboards; approach them again
  // after the real title/reload entry, then withdraw and reclaim empty fixtures.
  await route(standing,0);await chooseStorage(chestCell,'timber');assert.equal(await p.locator('[data-homestead-storage-stored]').textContent(),'1');await op('storage-withdraw');
  await chooseStorage(cabinetCell,'mushroom');if(width===844)assert((await p.locator('[data-homestead-storage-panel]').textContent()).includes('てもち')&&(await p.locator('[data-homestead-storage-panel]').textContent()).includes('とりだす'));
  await p.locator('[data-homestead-op=storage-withdraw]').scrollIntoViewIfNeeded();await shot(p,'storage-restored-'+width);await op('storage-withdraw');
  await storageGood.selectOption('berry');await op('storage-withdraw');assert.equal((await slot(p)).homestead.storage,undefined);
  const after=await slot(p);assert.deepEqual(after.goods,carryBefore.goods);assert.equal(after.homestead.mushrooms,carryBefore.homestead.mushrooms);assert.deepEqual(after.workshop,carryBefore.workshop);assert.equal(after.homestead.taxNextDay,carryBefore.homestead.taxNextDay);
  await p.locator('[data-homestead-storage-close]').click();await p.locator('[data-homestead-build]').click();const target=p.locator('[data-homestead-build-panel] label select').first();
  await target.selectOption(String(chestCell));await op('remove-piece');await target.selectOption(String(cabinetCell));await op('remove-piece');
  assert.equal((await slot(p)).goods.timber,carryBefore.goods.timber+4);await shot(p,'storage-reclaimed-'+width);
  const final=await slot(p);await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();await stage('complete');assert.deepEqual(await slot(p),final);
  console.log('W135 storage',width,height,'actual fresh play PASS, quantities, two fixtures, full/disabled, loaded rotation/removal gate, town and title return, reclaim, exact final save');
 }
 assert.deepEqual(errors,[]);console.log('Actual homestead',width,height,'PASS',accepted,'operations, 2 reloads and permanent 7×7 deed');await p.close();
}
}catch(error){console.error(error);throw error;}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
