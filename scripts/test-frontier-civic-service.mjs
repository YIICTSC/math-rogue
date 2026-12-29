import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
const dir='src/mini-games/school-trpg/adventure'
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {PeoplePanel,LifePanel,WorldMap} from './Town'
import {startAdventure,defaultCharacter} from './state'
import {adventureTransition as play} from './engine'
import {saveAdventure,loadAdventures} from './save'
import {residentsAt,addressKey,dayAt,hourAt,atOffset} from './world'
import {CIVIC_SERVICES,civicMaintenanceMaterial,civicServiceSaving} from './civicService'
import {innMealPrice,innRestPrice,marketPrice} from './life'
import {validCommunityCoops} from './communityCoop'
import {GOOD_IDS} from './content'
import {cityLayout,cityRoute} from './cityLayout'
import {cityVenueState} from './cityVenueModel'
import {canEat} from './life'
const root=createRoot(document.querySelector('main'));let s,lang=1,screen='people'
const t=v=>v[lang]??v[0]
const people=()=>residentsAt(s.location)
const render=()=>root.render(screen==='people'?<PeoplePanel state={s} send={send} t={t}/>:screen==='plaza'?<WorldMap state={s} send={send} t={t}/>:<LifePanel state={s} send={send} t={t} lesson={()=>{}}/>)
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=(locale,kind)=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'civic-service-proof');s.time=152;s.lastMealAt=142;s.gold=500
 const key=addressKey(s.location),person=role=>people().find(p=>p.role===role),host=person('host'),steward=kind==='pantry'?host:person('smith'),role2=kind==='pantry'?'grower':'keeper'
 for(const resident of people())s.friends[resident.id]={resident,trust:2,visitedDay:0,offeredDay:0}
 for(const good of GOOD_IDS)s.goods[good]=20
 s.communityCoops={[key]:{days:3,lastSupport:3,members:[host.id,person('broker').id],issued:3,redeemed:0,publicProject:{kind,stages:[{at:58,resident:person('broker').id},{at:82,resident:person(role2).id},{at:106,resident:steward.id}],openedAt:132}}}
 if(saveAdventure(s,null)!=='saved')throw Error('fixture save');s=loadAdventures()[0];lang=locale;screen='people';render()
}
window.read=()=>({time:s.time,day:dayAt(s.time),gold:s.gold,goods:s.goods,service:s.communityCoops[addressKey(s.location)].publicProject.service,revision:s.revision,meal:innMealPrice(s),inn:innRestPrice(s)})
window.role=role=>people().find(p=>p.role===role).id
window.spec=kind=>({...CIVIC_SERVICES[kind],material:civicMaintenanceMaterial(s.location,kind)})
window.showCivicScreen=x=>{screen=x;render()}
window.innRoute=()=>{const map=cityLayout(s.location);return cityRoute(map,{x:0,y:0},map.sites.find(a=>a.id==='inn').door)}
window.innOpen=()=>cityVenueState(s,'inn').open
window.canCivicEat=()=>canEat(s)
window.reload=()=>{s=loadAdventures()[0];render()}
window.work=()=>send({type:'life',activity:'work'})
window.staleRate=(kind,quote)=>send(kind==='meal'?{type:'inn-meal',quote}:{type:'rest',rest:'inn',quote})
window.wait=(day,hour)=>{const target=(day-1)*24+hour;while(s.time<target){const d=target-s.time;const a=s.time-s.lastMealAt>=18&&s.goods.ration?{type:'use',good:'ration'}:d>=8?{type:'rest',rest:'bench',hours:8}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait '+s.time)}if(s.time!==target)throw Error('wrong time')}
window.attempt=(kind,op,id,revision=s.revision)=>send({type:'public-project',kind:s.communityCoops[addressKey(s.location)].publicProject.kind,service:kind,id,operation:op,revision})
window.priceCheck=()=>{const clone=structuredClone(s),base=structuredClone(s);delete base.communityCoops[addressKey(s.location)].publicProject.service;clone.location=atOffset(s.location,0);return {foreign:[innMealPrice(clone),innRestPrice(clone)],market:GOOD_IDS.every(g=>marketPrice(s,g,false)===marketPrice(base,g,false)&&marketPrice(s,g,true)===marketPrice(base,g,true))}}
window.valid=()=>{const key=addressKey(s.location),base=structuredClone(s.communityCoops),checks=[validCommunityCoops(base,s.knownTowns,s.time,s.defeats)]
 for(const wrong of [p=>p.service.renewals=99,p=>p.service.termUses=99,p=>p.service.lastUseAt=s.time+1,p=>p.service.paidAt=p.openedAt,p=>delete p.openedAt]){const copy=structuredClone(base);wrong(copy[key].publicProject);checks.push(validCommunityCoops(copy,s.knownTowns,s.time,s.defeats))}
 return checks}
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,locale,project,kind] of [[568,320,1,'workshop','lodging'],[390,844,0,'pantry','meal'],[844,390,2,'pantry','lodging'],[1200,850,1,'workshop','meal']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','cityField','cityInterior','townPlaza','communityCoop','publicWorks'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 await page.evaluate(([l,k])=>window.init(l,k),[locale,project])
 const preview=page.locator('[data-civic-service-art] image');assert((await preview.getAttribute('href')).endsWith('catalog/codex/cx-000073.webp'));await preview.evaluate(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()});
 const spec=await page.evaluate(k=>window.spec(k),kind),worker=await page.evaluate(r=>window.role(r),spec.role),broker=await page.evaluate(()=>window.role('broker')),card=page.locator('[data-service-kind='+kind+']'),act=card.locator('[data-service-act]')
 const read=()=>page.evaluate(()=>window.read()),pick=id=>page.locator('.sa-resident-picker select').selectOption(id)
 const people=async()=>{await page.evaluate(()=>window.showCivicScreen('people'));await card.waitFor();await pick(worker)}
 const service=async()=>{await page.evaluate(()=>window.showCivicScreen('life'));const tabs=page.locator('.sa-panel-navigation');await tabs.waitFor();await tabs.getByRole('button',{name:kind==='meal'?['食事','Meals','しょくじ'][locale]:['住まい','Home','すまい'][locale],exact:true}).tap()}
 const price=page.locator(kind==='meal'?'[data-inn-meal-price]':'[data-inn-rest-price]'),attr=kind==='meal'?'data-inn-meal-price':'data-inn-rest-price'
 const use=async(want)=>{await service();await price.waitFor();if(!await price.isEnabled()&&kind==='meal'){assert(await page.evaluate(()=>window.work()),'real work should create meal eligibility');await page.waitForFunction(a=>{const el=document.querySelector('['+a+']');return !!el&&!el.disabled},attr)}
  const old=await read();assert.equal(kind==='meal'?old.meal:old.inn,want,JSON.stringify(old.service));await page.waitForFunction(([a,n])=>document.querySelector('['+a+']')?.getAttribute(a)===String(n),[attr,want]);assert(await price.isEnabled());await price.tap();const now=await read();assert.equal(now.gold,old.gold-want);assert.equal(now.time,old.time+(kind==='meal'?1:8));assert.equal(now.service.uses,old.service.uses+(want<spec.base?1:0));return now}
 const initial=await read();assert.equal(initial.meal,5);assert.equal(initial.inn,7);await pick(broker);await card.locator('[data-service-visit]').tap();await page.waitForFunction(id=>document.querySelector('.sa-resident-picker select').value===id,worker)
 assert.equal(await page.evaluate(([k,id])=>window.attempt(k,'service-install',id),[kind,broker]),false)
 await act.tap();const installed=await read();assert.equal(installed.gold,initial.gold-spec.gold);assert.equal(installed.time,initial.time+2);for(const [g,n] of Object.entries(spec.goods))assert.equal(installed.goods[g],initial.goods[g]-n)
 assert.equal(installed.service.kind,kind);assert.equal((await page.evaluate(()=>window.priceCheck())).market,true);assert.deepEqual((await page.evaluate(()=>window.priceCheck())).foreign,[5,7])
 assert.equal(await page.evaluate(([k,id])=>window.attempt(k,'service-install',id),[kind,worker]),false);assert.equal(await page.evaluate(([k,id])=>window.attempt(k,'service-renew',id),[kind,worker]),false)
 const first=await use(spec.base-spec.discount);assert.equal(first.service.uses,1);assert.equal(first.service.termUses,1);assert.equal(Number(await price.getAttribute(attr)),spec.base)
 if(first.day===installed.day){if(kind==='meal'){await page.evaluate(()=>window.work());await price.waitFor();}const unchanged=await read();assert.equal(await page.evaluate(([k,q])=>window.staleRate(k,q),[kind,spec.base-spec.discount]),false);assert.deepEqual(await read(),unchanged);const second=await use(spec.base);assert.equal(second.service.uses,1)}
 await page.evaluate(()=>window.reload());let used=await read()
 for(let i=1;i<spec.quota;i++){const day=Math.max(used.day,Math.floor(used.service.lastUseAt/24)+2),now=await read();if(now.time<(day-1)*24+10)await page.evaluate(d=>window.wait(d,10),day);used=await use(spec.base-spec.discount);assert.equal(used.service.termUses,i+1)}
 const exhaustedDay=Math.floor(used.service.lastUseAt/24)+2;if((await read()).time<(exhaustedDay-1)*24+10)await page.evaluate(d=>window.wait(d,10),exhaustedDay)
 await service();await page.waitForFunction(([a,n])=>document.querySelector('['+a+']')?.getAttribute(a)===String(n),[attr,spec.base]);assert.equal(Number(await price.getAttribute(attr)),spec.base);await people();assert.equal(Number(await card.locator('[data-service-remaining]').getAttribute('data-service-remaining')),0)
 await card.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/service-quota-'+width+'.jpg',type:'jpeg',quality:85})
 const paid=await read(),renewDay=installed.day+7;await page.evaluate(d=>window.wait(d,10),renewDay);const expired=await read();assert.equal(expired.gold,paid.gold);assert.equal(expired.service.renewals,0)
 await people();assert(await act.isEnabled());const old=await read();await act.tap();const renewed=await read();assert.equal(renewed.gold,old.gold-spec.renewGold);assert.equal(renewed.goods[spec.material],old.goods[spec.material]-1);assert.equal(renewed.time,old.time+1);assert.equal(renewed.service.renewals,1);assert.equal(renewed.service.termUses,0)
 // The quota and same-day checks above deliberately use the retained Town life
 // actions. The renewal payment must also work through the actual staffed inn.
 if(kind==='meal'&&!await page.evaluate(()=>window.canCivicEat()))assert(await page.evaluate(()=>window.work()));
 assert(await page.evaluate(()=>window.innOpen()),'renewal proof should reach an open inn');
 await page.evaluate(()=>window.showCivicScreen('plaza'));
 await page.locator('[data-map-city]').tap();await page.locator('[data-city-position="0,0"]').waitFor();
 const path=await page.evaluate(()=>window.innRoute());assert(path.length>1);
 const beforeWalk=await read();await page.locator('[data-city-guide]').selectOption('inn');
 for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;
   await page.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);
   await page.locator('[data-city-position='+JSON.stringify(b.x+','+b.y)+']').waitFor();
 }
 assert.deepEqual(await read(),beforeWalk);
 await page.locator('[data-city-enter][data-city-venue="inn"]').tap();
 await page.locator('[data-city-interior="inn"]').waitFor();
 await page.locator('[data-interior-guide]').tap();
 await page.locator('[data-interior-service]').tap();
 const actual=page.locator('[data-interior-service-panel] ['+attr+']');await actual.waitFor();
 const want=spec.base-spec.discount;assert.equal(Number(await actual.getAttribute(attr)),want);assert(await actual.isEnabled());
 if(kind==='lodging'){assert.match(await actual.innerText(),/4 G/);assert.equal(await actual.locator('[data-civic-inn-saving]').count(),1)}
 await actual.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/service-inn-rate-'+width+'.jpg',type:'jpeg',quality:85});
 const oldService=await read();await actual.tap();const freshUse=await read();
 assert.equal(freshUse.gold,oldService.gold-want);assert.equal(freshUse.time,oldService.time+(kind==='meal'?1:8));
 assert.equal(freshUse.service.uses,spec.quota+1)
 await people();assert.equal(Number(await card.locator('[data-service-expense]').getAttribute('data-service-expense')),spec.gold+spec.renewGold);assert.equal(Number(await card.locator('[data-service-saved]').getAttribute('data-service-saved')),(spec.quota+1)*spec.discount);assert.equal(Number(await card.locator('[data-service-fees]').getAttribute('data-service-fees')),(spec.quota+1)*(spec.base-spec.discount));await card.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/service-renewed-'+width+'.jpg',type:'jpeg',quality:85})
 assert.deepEqual(await page.evaluate(()=>window.valid()),[true,false,false,false,false,false]);const last=await read();await page.evaluate(()=>window.reload());assert.deepEqual(await read(),last)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[])
 console.log('PASS '+project+' '+kind+' actual civic price, daily cap, term quota, expiry without debt, renewal, local material, fee ledger, save',width,height,locale);await page.close()
}}finally{await browser.close()}
