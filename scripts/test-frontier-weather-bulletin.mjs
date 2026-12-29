import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap,PeoplePanel} from './Town';
import {adventureTransition as play} from './engine';
import {weatherStudySites,weatherRecord} from './weatherStudy';
import {bulletinOffers,bulletinQuote,bulletinUsedToday} from './weatherBulletin';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt,atOffset,residentsAt,dayAt} from './world';
import {saveAdventure,loadAdventures} from './save';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
const fresh=(x=0,y=0)=>{const s=startAdventure({...defaultCharacter(),name:'Field reader',portrait:'f1',deathRule:'return-town'},'bulletin-proof');s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s};
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
const study=s=>{const site=weatherStudySites(s).find(v=>v.method==='shelter');check(site,'shelter site');return play(s,{type:'weather-study',...site,time:s.time,secured:false})};
const reader=s=>residentsAt(s.location).find(r=>r.role==='reader');
window.verify=()=>{
 const states=coords.map(([x,y])=>study(fresh(x,y))),data=states.map(s=>weatherRecord(s));let pairs=0,contrasts=0;
 for(let i=0;i<states.length;i++)for(let j=0;j<states.length;j++){if(i===j)continue;
 const s=structuredClone(states[i]),source=data[j],local=data[i],biome=townAt(source.place).biome,home=townAt(local.place).biome;
 s.knownTowns[addressKey(source.place)]={...source.place};s.fieldwork.weatherStudies[biome]=source;
 s.time=16;s.lastMealAt=16;s.frontier.hydration=16;
 const person=reader(s),q=bulletinQuote(source,local),offer=bulletinOffers(s,person)[0],a={type:'weather-bulletin',source:biome,sourceTime:source.time,localTime:local.time,time:s.time,reader:person.id};
 check(offer&&offer.ready&&offer.biome===biome,'two actual readings');
 check(play(s,{...a,sourceTime:source.time-1})===s&&play(s,{...a,reader:person.id+'x'})===s,'stale and foreign reader');
 const out=play(s,a);check(out!==s&&out.gold===s.gold+q.gold&&out.fieldwork.standing[home]===q.standing,'actual reward and standing');check(bulletinUsedToday(out)&&!bulletinOffers(out,person).length&&play(out,{...a,time:out.time})===out,'no repeated use');
 clear();check(saveAdventure(out,null)==='saved'&&JSON.stringify(loadAdventures()[0].fieldwork.weatherBulletins)===JSON.stringify(out.fieldwork.weatherBulletins),'save restored');
 const forged=structuredClone(out);forged.fieldwork.weatherBulletins[biome].gold+=10;check(saveAdventure(forged,out.revision)==='unavailable','forged reward denied');
 const next=structuredClone(out);next.time+=24;check(!bulletinOffers(next,person).length,'spent record cannot repeat next day');pairs++;if(q.contrast)contrasts++;
 }return {pairs,contrasts};
};
let s,key=0,which='map';const t=v=>v[1];
function render(){root.render(which==='map'?<WorldMap key={key} state={s} t={t} send={send}/>:<PeoplePanel key={key} state={s} t={t} send={send}/>)}
document.querySelector('[data-test-map]').onclick=()=>{which='map';key++;render()};
document.querySelector('[data-test-people]').onclick=()=>{which='people';key++;render()};
function send(a){const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save failed');render();return true;}
window.reset=()=>{clear();s=fresh();which='map';key++;saveAdventure(s,null);render()};
window.reopen=()=>{s=loadAdventures()[0];which='people';key++;render()};
window.biome=()=>townAt(s.location).biome;window.data=()=>({location:s.location,biome:townAt(s.location).biome,reader:reader(s).id,study:weatherRecord(s),sites:weatherStudySites(s),bulletins:s.fieldwork.weatherBulletins,gold:s.gold,time:s.time,standing:s.fieldwork.standing,offers:bulletinOffers(s,reader(s))});
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,direction] of [[390,844,1],[844,390,3],[568,320,0],[1200,850,2]].filter(([w])=>!process.env.SIZES||process.env.SIZES.split(',').includes(String(w)))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><div style="display:flex;gap:6px;flex:none"><button data-test-map>Map</button><button data-test-people>People</button></div><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390){const result=await p.evaluate(()=>window.verify());assert.equal(result.pairs,30);assert(result.contrasts>0&&result.contrasts<30);console.log('PASS model',result)}
  await p.evaluate(()=>window.reset());
  const data=()=>p.evaluate(()=>window.data());
  async function observe(){
   console.log('open trail');if(!await p.locator('[data-trail]').isVisible())await p.locator('[data-enter-trail]').tap();console.log('opened');
   const before=await data(),site=before.sites.find(x=>x.method==='shelter');console.log('study start',before.biome,site);
   await p.locator('[data-trail-details-toggle]').tap();await p.locator('[data-weather-study-route="shelter"]').tap();await p.locator('[data-trail="'+site.cell+'"]').waitFor();
   if(!await p.locator('[data-trail-actions]').getAttribute('data-trail-details-expanded'))await p.locator('[data-trail-details-toggle]').tap();
   const choice=p.locator('[data-weather-study-choice="plain"]');await choice.scrollIntoViewIfNeeded();console.log('Observe',width,before.biome,site.cell);await choice.tap();assert((await data()).study);
   if(shots)await p.screenshot({path:shots+'/bulletin-'+width+'-'+before.biome+'-field.jpg',type:'jpeg',quality:85});
   console.log('leave',width,before.biome);await p.locator('[data-leave-trail]').tap();console.log('left');
  }
  await observe();const foreign=await data();
  console.log('travel',direction);await p.locator('[data-road-step="'+direction+'"]').tap();console.log('travel tap');await p.waitForFunction(old=>window.biome()!==old,foreign.biome);console.log('arrived',await p.evaluate(()=>window.biome()));
  await observe();const local=await data();assert.notEqual(local.biome,foreign.biome);
  await p.locator('[data-test-people]').tap();await p.locator('.sa-resident-picker select').selectOption(local.reader);
  const file=p.locator('[data-weather-bulletin-file="'+foreign.biome+'"]');await file.scrollIntoViewIfNeeded();assert(await file.isEnabled());if(shots)await p.screenshot({path:shots+'/bulletin-'+width+'-offer.jpg',type:'jpeg',quality:85});
  const quote=(await data()).offers[0];await file.tap();await p.locator('[data-weather-bulletin-done]').waitFor();
  const after=await data();assert.equal(after.gold,local.gold+quote.gold);assert.equal(after.standing[local.biome],quote.standing);assert.equal(after.bulletins[foreign.biome].source.time,foreign.study.time);assert.equal(after.bulletins[foreign.biome].local.time,local.study.time);
  await p.evaluate(()=>window.reopen());await p.locator('.sa-resident-picker select').selectOption(local.reader);await p.locator('[data-weather-bulletin-done]').waitFor();assert.deepEqual((await data()).bulletins,after.bulletins);
  if(shots)await p.screenshot({path:shots+'/bulletin-'+width+'-saved.jpg',type:'jpeg',quality:85});
  assert.deepEqual(errors,[]);console.log('PASS two actual surveys, travel, reader report and restore',width,height);await p.close();
 }
}finally{await browser.close()}
