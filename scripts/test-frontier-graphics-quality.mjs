import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const result=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {FrontierGraphicsProvider} from './graphicsQuality';
import FrontierTitleScreen from '../FrontierTitleScreen';
import {WorldMap} from './Town';
import {QuarterBattleGround} from './QuarterBattleGround';
import {quarterCombatFrame} from './quarterCombat';
import {landscape} from './landscape';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as move} from './engine';
import {saveAdventure,loadAdventures} from './save';
import {townAt} from './world';
const root=createRoot(document.querySelector('main'));
const old=startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1'},'quality-regression');
if(!loadAdventures().length)saveAdventure(old,null);
let s=loadAdventures()[0],page='title',locale=1;
const t=v=>v[locale]??v[0],noop=()=>{};
const field=landscape(townAt(s.location).biome,s.location.x,s.location.y);
const frame=quarterCombatFrame([40,41,42]);
function render(){
 root.render(<FrontierGraphicsProvider>{page==='title'?<FrontierTitleScreen t={t} slots={[s]} hasStory={false} back={noop} create={noop} oneBlock={noop} story={noop} remove={()=>false} resume={()=>{page='trail';render()}}/>:
 page==='trail'?<WorldMap state={s} t={t} send={a=>{const prev=s;s=move(s,a);if(s===prev)return false;saveAdventure(s,prev.revision);render();return true}}/>:
 <QuarterBattleGround frame={frame} cells={[40,41,42]} floor={{open:new Set([40,41,42])}} biome="grove" terrain={i=>i===41?'moss':'floor'} actors={new Set([40,42])} surface blocked={{39:'water',43:'tree'}}/>}</FrontierGraphicsProvider>);
}
window.show=(v)=>{page=v;render()};window.locale=v=>{locale=v;render()};
window.save=()=>JSON.stringify(loadAdventures()[0]);window.pond=field.pond;
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===1200?'no-preference':'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:result.outputFiles[0].text});
  const ctrl=p.locator('[data-frontier-quality]');await ctrl.waitFor();assert.equal(await ctrl.inputValue(),'standard');
  const old=await p.evaluate(()=>window.save());
  const budgets=[];
  for(const quality of ['low','standard','high']){
   await p.evaluate(()=>window.show('title'));await ctrl.selectOption(quality);
   await p.waitForFunction(q=>localStorage.getItem('learning-rogue:frontier:graphics-quality:v1')===q,quality);
   const b=await ctrl.boundingBox();assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height);
   if(shots&&quality==='low')await p.screenshot({path:shots+'/quality-title-'+width+'.png'});
   await p.evaluate(()=>window.show('trail'));await p.locator('[data-enter-trail]').tap();
   const group=p.locator('[data-trail-materials]');await group.waitFor();assert.equal(await group.getAttribute('data-render-quality'),quality);
   const bank=await group.locator('[data-trail-bank]').getAttribute('d'),water=await group.locator('[data-trail-water]').getAttribute('d');
   const nodes=await group.locator('*').count(),path=await group.locator('[data-trail-bank-detail]').count()?await group.locator('[data-trail-bank-detail]').getAttribute('d'):'';
   const geometry=(path.match(/M/g)||[]).length;
   if(shots){await p.waitForTimeout(150);await p.locator("svg[data-trail]").screenshot({path:shots+'/quality-trail-'+width+'-'+quality+'.png'});}
   await p.evaluate(()=>window.show('battle'));const battle=p.locator('.sa-quarter-combat-ground');await battle.waitFor();
   const surfaces=await battle.locator('[data-quarter-terrain]').count(),hazards=await battle.locator('[data-ground]').count(),blocked=await battle.locator('[data-quarter-blocked]').count(),total=await battle.locator('*').count();
   budgets.push({quality,nodes,geometry,bank,water,surfaces,hazards,blocked,total});
  }
  const [low,standard,high]=budgets;
  assert(low.nodes<standard.nodes&&low.geometry===0&&standard.geometry>0&&standard.geometry<high.geometry);
  assert(low.total<standard.total&&standard.total===high.total);
  for(const b of budgets){assert.equal(b.bank,high.bank);assert.equal(b.water,high.water);assert.equal(b.surfaces,3);assert.equal(b.hazards,high.hazards);assert.equal(b.blocked,high.blocked);}
  assert.equal(await p.evaluate(()=>window.save()),old);
  await p.reload();for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:result.outputFiles[0].text});await ctrl.waitFor();assert.equal(await ctrl.inputValue(),'high');assert.equal(await p.evaluate(()=>window.save()),old);
  await p.evaluate(()=>window.locale(0));assert.equal(await ctrl.locator('option[value="low"]').textContent(),'低');
  await p.evaluate(()=>window.locale(2));await p.waitForFunction(()=>document.querySelector('[data-frontier-quality] option').textContent==='ひくい');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,budgets.map(({quality,nodes,geometry,total,surfaces,blocked,hazards})=>({quality,nodes,geometry,total,surfaces,blocked,hazards})));
  await p.close();
 }
}finally{await browser.close()}
