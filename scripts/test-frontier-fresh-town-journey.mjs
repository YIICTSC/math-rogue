import {chooseLegacyAutoCombat} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1',dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {CALLINGS,ORIGINS} from '${dir}/content';
import {startAdventure,defaultCharacter,finishDefeat} from '${dir}/state';
import {adventureTransition as transition} from '${dir}/engine';
import {validTutorial} from '${dir}/clearingTutorialModel';
import {cityLayout,cityRoute} from '${dir}/cityLayout';
import {quarterHeroFacing} from '${dir}/quarterHeroFacing';
import {fieldFloor} from '${dir}/frontierWorld';
import {neighbor,floorKey} from '${dir}/world';
window.combatPath=s=>{
 const floor=fieldFloor(s),d=s.delve,cleared=s.floors[floorKey(s.location,d.floor)].cleared;
 const queue=[[d.cell]],seen=new Set([d.cell]);
 for(let i=0;i<queue.length;i++){const path=queue[i],cell=path.at(-1);
  if(floor.features[cell]==='pack'&&!cleared.includes(cell))return path.map((c,j)=>j?{cell:c,d:[0,1,2,3].find(n=>neighbor(path[j-1],n)===c),feature:floor.features[c]}:{cell:c});
  for(let n=0;n<4;n++){const c=neighbor(cell,n);if(floor.open.has(c)&&!seen.has(c)&&(!['runes','trap'].includes(floor.features[c])||cleared.includes(c))){seen.add(c);queue.push([...path,c]);}}
 }
 return [];
};
import {audioService} from './src/services/audioService';
window.sounds=[];
for(const name of ['playAttackEffectSound','playStatusEffectSound']){
 const play=audioService[name].bind(audioService);
 audioService[name]=(sound,...args)=>{window.sounds.push({name,sound,time:performance.now()});return play(sound,...args);};
}
window.route=(loc,from,id)=>{const map=cityLayout(loc);const site=map.sites.find(s=>s.id===id);return cityRoute(map,from,site.door);};
window.face=quarterHeroFacing;
window.mount=(language='JAPANESE')=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={language} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
window.checkModel=()=>{
 let checked=0;
 for(const calling of Object.keys(CALLINGS))for(const origin of Object.keys(ORIGINS))for(let seed=0;seed<3;seed++){
   let s=startAdventure({...defaultCharacter(),name:'Model',calling,origin,fieldRules:{weather:false,tactical:false,safeWalk:true}},'tutorial-'+seed,true);
   const go=a=>{const n=transition(s,a);if(n===s||!validTutorial(n))throw Error('Rejected '+JSON.stringify(a)+' '+JSON.stringify(s.tutorial));s=n;};
   const reject=a=>{if(transition(s,a)!==s)throw Error('Accepted '+JSON.stringify(a));};
   reject({type:'travel',direction:0});reject({type:'tutorial-act'});reject({type:'life',activity:'gather'});
   go({type:'tutorial-step',direction:0});go({type:'tutorial-act'});
   const ration=s.goods.ration;
   go({type:'tutorial-step',direction:2});go({type:'tutorial-act'});
   if(s.goods.ration!==ration-1)throw Error('Meal not consumed');
   go({type:'tutorial-act'});
   if(!s.delve?.encounter||!s.delve.surface)throw Error('Not actual field combat');
   if(seed===2){s.hp=0;if(!finishDefeat(s)||s.fallenAt!==null||s.hp<=0||s.tutorial.stage!=='combat')throw Error('Training defeat not recoverable');go({type:'tutorial-act'});}
   for(let i=0;i<80&&s.delve;i++)go({type:'auto-combat',target:0});
   if(s.tutorial.stage!=='build'||s.counters.combats+s.counters.pacified<1)throw Error('Battle did not finish '+calling+' '+origin);
   const wood=s.goods.timber;go({type:'tutorial-act'});
   if(s.goods.timber!==wood-1)throw Error('Build cost missing');
   reject({type:'tutorial-act'});go({type:'tutorial-step',direction:2});go({type:'tutorial-step',direction:2});go({type:'tutorial-act'});
   if(s.tutorial.stage!=='complete'||s.surfaceTrip)throw Error('Graduation not clean');
   if(transition(s,{type:'tutorial-act'})!==s)throw Error('Repeat completion');
   checked++;
 }
 const old=startAdventure({...defaultCharacter(),name:'Old'},'old');
 if(old.tutorial!==undefined||!validTutorial(old))throw Error('Old save reentered tutorial');
 const invalid=structuredClone(old);invalid.tutorial={stage:'hack',cell:-1,direction:5};if(validTutorial(invalid))throw Error('Malformed data allowed');
 return checked;
};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const screenshots=process.env.SHOTS;if(screenshots)await mkdir(screenshots,{recursive:true});
const slot=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).slots[0],KEY);
const stage=(p,id)=>p.locator('[data-tutorial-stage='+id+']').waitFor();
const move=(p,d)=>p.locator('[data-tutorial-move="'+d+'"]').click();
const act=async(p,id)=>{
 const action=p.locator('[data-tutorial-act='+id+']');
 const button=await action.boundingBox(),hud=await p.locator('.sa-tutorial-hud').boundingBox(),pad=await p.locator('[data-field-pad=tutorial-move]').boundingBox();
 assert(button.height>=30&&button.y>=hud.y&&button.y+button.height<=hud.y+hud.height+1&&button.x>=pad.x+pad.width-1,'fixed visible action, no crowded/overlapping control');
 await action.click();
};
async function shot(p,name){if(screenshots)await p.screenshot({path:screenshots+'/tutorial-'+name+'.jpg',type:'jpeg',quality:85});}
try{
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1200,850]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200}),errors=[];
  await p.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942'});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
    if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main style="height:100dvh;position:relative;overflow:hidden"></main>'});
    if(existsSync(path))return r.fulfill({path});return r.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');await p.addStyleTag({content:globalCSS+css});await p.addScriptTag({content:javascript});
  if(width===568)console.log('Tutorial model: real origin/calling/defeat routes',await p.evaluate(()=>window.checkModel()));
  const language='ENGLISH';
  await p.evaluate(lang=>window.mount(lang),language);
  await p.getByRole('button',{name:language==='ENGLISH'?'New character':'新しい主人公',exact:true}).click();
  await p.locator('form.sa-create input').first().fill('Journey proof');
  await chooseLegacyAutoCombat(p);
  await p.locator('form.sa-create button[type=submit]').click();
  await stage(p,'walk');
  const map=await p.locator('.sa-tutorial-board').boundingBox(),pad=await p.locator('[data-field-pad=tutorial-move]').boundingBox();
  assert(map.width>=width*.94&&map.y+map.height<=pad.y&&pad.x<width*.08&&pad.y+pad.height<=height+1,'full width board and lower left pad '+JSON.stringify({width,height,map,pad}));
  assert.equal(await p.locator('.sa-nav').count(),0,'Town inaccessible before graduation');
  assert.equal((await slot(p)).tutorial.cell,12);
  await shot(p,'wake-'+width);
  if(width===1200)await p.keyboard.press('ArrowUp');else await move(p,0);
  await stage(p,'gather');await act(p,'gather');await stage(p,'meal');
  const beforeMeal=await slot(p);
  // Actual title and resume restores the lesson instead of starting over.
  await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();
  await stage(p,'meal');assert.deepEqual((await slot(p)).tutorial,beforeMeal.tutorial);
  await move(p,2);await act(p,'meal');await stage(p,'combat');
  assert.equal((await slot(p)).goods.ration,beforeMeal.goods.ration-1);
  await shot(p,'combat-guide-'+width);await act(p,'combat');
  await p.locator('[data-quarter-combat]').waitFor();
  const continueButton=p.getByRole('button',{name:language==='ENGLISH'?'Continue to battle':'戦闘を始める',exact:true});
  if(await continueButton.isVisible())await continueButton.click();
  await shot(p,'real-battle-'+width);
  await stage(p,'build');
  const beforeBuild=await slot(p);await act(p,'build');await stage(p,'exit');
  assert.equal((await slot(p)).goods.timber,beforeBuild.goods.timber-1);
  await shot(p,'built-'+width);
  assert.equal(await p.locator('[data-tutorial-act=exit]').isEnabled(),false);
  await move(p,2);await move(p,2);await act(p,'exit');
  await p.locator('[data-tutorial-stage]').waitFor({state:'detached'});
  await p.locator('[data-town-view]').waitFor();
  await p.locator('[data-city-at-gate="0"]').waitFor();
  await shot(p,'first-town-gate-'+width);
  const cityBoard=await p.locator('[data-city-position]').boundingBox();assert(cityBoard&&cityBoard.width>=120&&cityBoard.height>=120,'city field collapsed '+JSON.stringify(cityBoard));
  const complete=await slot(p);assert.equal(complete.tutorial.stage,'complete');assert.equal(complete.surfaceTrip,undefined);
  await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();
  await p.locator('[data-town-view]').waitFor();
  await p.locator('[data-city-at-gate="0"]').waitFor();
  assert.equal(await p.locator('[data-tutorial-stage]').count(),0,'completed save must not reenter tutorial');
  // Observe the actual saved address and follow the city's public route. All
  // progression, position and saves come from real UI interactions.
  const hit=async(locator,label)=>{await locator.waitFor();const info=await locator.evaluate(el=>{const b=el.getBoundingClientRect();return {b:{x:b.x,y:b.y,w:b.width,h:b.height},hit:el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),vw:innerWidth,vh:innerHeight}});assert(info.b.w>=24&&info.b.h>=24&&info.b.x>=-1&&info.b.y>=-1&&info.b.x+info.b.w<=info.vw+1&&info.b.y+info.b.h<=info.vh+1&&info.hit,label+' '+JSON.stringify(info));return locator;};
  const shown=async name=>{await shot(p,name+'-'+width);assert.equal(await p.evaluate(()=>document.querySelector('.sa-app').scrollWidth>innerWidth+1),false)};
  const approach=async id=>{
    const [x,y]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);
    const route=await p.evaluate(([loc,x,y,id])=>window.route(loc,{x,y},id),[(await slot(p)).location,x,y,id]);
    assert(route.length>0,id+' route');
    await (await hit(p.locator('[data-city-guide]'),'district guide')).selectOption(id);
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;
      const key=p.locator('[data-city-step="'+d+'"]');
      if(width===1200)await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);else await (await hit(key,'city arrows')).tap();
      await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();
      assert.equal(await p.locator('[data-city-hero-face]').getAttribute('data-city-hero-face'),String(await p.evaluate(d=>window.face(d),d)));
    }
    assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),'0');
    return route.at(-1);
  };
  const marketDoor=await approach('market');
  await shown('first-market');
  const marketEnter=p.locator('[data-city-enter]');
  console.log('market hours',width,await p.locator('[data-city-hours]').innerText());
  if(await marketEnter.isEnabled()){
    await (await hit(marketEnter,'market enter')).click();
    await p.locator('[data-city-interior="market"]').waitFor();
    await shown('market-inside');
    await (await hit(p.locator('[data-interior-guide]'),'market staff')).click();
    await p.locator('[data-interior-nearby]').waitFor();
    await shown('market-counter');
    await (await hit(p.locator('[data-interior-service]'),'market service')).click();
    const goods=p.locator('[data-good="grain"] button');await goods.first().waitFor();
    const before=await slot(p);
    if(await goods.first().isEnabled()){await goods.first().click();assert.equal((await slot(p)).goods.grain,before.goods.grain+1);await goods.last().click();assert.equal((await slot(p)).goods.grain,before.goods.grain);}
    await (await hit(p.locator('[data-interior-exit]'),'market exit')).click();
    await p.locator('[data-city-position="'+marketDoor.x+','+marketDoor.y+'"]').waitFor();
  }else throw Error('First fresh market unexpectedly closed');
  await approach('player-home');
  await (await hit(p.locator('[data-city-land-enter]'),'land rights')).click();
  await p.locator('[data-city-property]').waitFor();
  await shown('first-land');
  const purchase=p.locator('[data-city-land-buy]');
  console.log('land',width,'gold',(await slot(p)).gold,'can buy',await purchase.isEnabled());
  // A new player may inspect the plot before earning its purchase price.
  if(await purchase.isEnabled()){
    const before=await slot(p);await purchase.click();await p.locator('[data-city-property="owned"]').waitFor();assert((await slot(p)).gold<before.gold);await shown('land-owned');
  }
  await (await hit(p.locator('[data-city-property-back]'),'leave land')).click();await p.locator('[data-city-field]').waitFor();
  await p.getByRole('button',{name:'Explore',exact:true}).click();
  await p.getByRole('button',{name:'Town activities',exact:true}).click();
  await p.getByRole('button',{name:/^Enter the ruins/}).click();
  const ruin=await slot(p);assert(ruin.delve);
  await shown('ruins');
  const ready=p.getByRole('button',{name:/^Move (north|east|west|south)$|^Step (forward|backward)$/});
  let stepped=false;for(const b of await ready.all())if(await b.isEnabled()){await (await hit(b,'ruin step')).click();stepped=true;break;}assert(stepped);
  const saved=await slot(p);assert.notEqual(saved.delve.cell,ruin.delve.cell);
  await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();
  await p.locator('.sa-delve-movement').waitFor();assert.deepEqual(await slot(p),saved);
  const route=await p.evaluate(s=>window.combatPath(s),saved);assert(route.length>0,'ordinary pack route');
  const soundCount=await p.evaluate(()=>window.sounds.length),startCombat=(await slot(p)).counters.combats;
  for(const step of route.slice(1)){
    if((await slot(p)).delve.encounter)break;
    const control=p.getByRole('button',{name:['Move north','Move east','Move south','Move west'][step.d],exact:true});
    await (await hit(control,'ruin walking directions')).click();
    assert.equal((await slot(p)).delve.cell,step.cell);
  }
  if(!(await slot(p)).delve.encounter)await (await hit(p.getByRole('button',{name:'Confront',exact:true}),'confront')).click();
  await p.locator('[data-quarter-combat]').waitFor();await shown('ordinary-combat');
  // Auto-combat is an ordinary battle mode; do not inject actions or enemy HP.
  const begin=p.getByRole('button',{name:'Continue to battle',exact:true});if(await begin.isVisible())await begin.click();
  await p.waitForFunction(({key,startCombat})=>{const s=JSON.parse(localStorage.getItem(key)).slots[0];return s.counters.combats>startCombat||!s.delve||!s.delve.encounter},{key:KEY,startCombat},{timeout:60000});
  const end=await slot(p);assert(end.delve&&!end.delve.encounter&&end.counters.combats>startCombat,'ordinary battle Victory');
  const audio=await p.evaluate(n=>window.sounds.slice(n),soundCount);assert(audio.length>0,'ordinary battle sound');
  for(let i=1;i<audio.length;i++)assert(!(audio[i].sound===audio[i-1].sound&&audio[i].time-audio[i-1].time<16),'immediate duplicate effect');
  await shown('ordinary-won');
  await (await hit(p.getByRole('button',{name:'Return to town',exact:true}),'return')).click();assert.equal((await slot(p)).delve,null);
  await shown('returned-town');
  assert.deepEqual(errors,[]);
  console.log('PASS actual fresh journey wake, gather, resume, meal, combat, build, city, shop, land and ruin resume',width,height,'sound events',await p.evaluate(()=>window.sounds));await p.close();
 }
}finally{await browser.close()}
