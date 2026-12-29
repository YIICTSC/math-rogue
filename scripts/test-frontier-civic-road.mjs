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
import {civicRoadActive,civicRoadMaterial} from './civicRoad'
import {travelHours} from './life'
import {innMealPrice,innRestPrice,marketPrice} from './life'
import {validCommunityCoops} from './communityCoop'
import {GOOD_IDS} from './content'
import {cityLayout,cityRoute} from './cityLayout'
import {cityVenueState} from './cityVenueModel'
import {canEat} from './life'
const root=createRoot(document.querySelector('main'));let s,lang=1,screen='people',originKey=''
const t=v=>v[lang]??v[0]
const people=()=>residentsAt(s.location)
const render=()=>root.render(screen==='people'?<PeoplePanel state={s} send={send} t={t}/>:screen==='plaza'?<WorldMap state={s} send={send} t={t}/>:<LifePanel state={s} send={send} t={t} lesson={()=>{}}/>)
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=(locale,kind)=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'civic-service-proof');s.time=158;s.lastMealAt=148;s.gold=500
 const key=originKey=addressKey(s.location),person=role=>people().find(p=>p.role===role),host=person('host'),steward=kind==='pantry'?host:person('smith'),role2=kind==='pantry'?'grower':'keeper'
 for(const resident of people())s.friends[resident.id]={resident,trust:2,visitedDay:0,offeredDay:0}
 for(const good of GOOD_IDS)s.goods[good]=20
 s.communityCoops={[key]:{days:3,lastSupport:3,members:[host.id,person('broker').id],issued:3,redeemed:0,publicProject:{kind,stages:[{at:58,resident:person('broker').id},{at:82,resident:person(role2).id},{at:106,resident:steward.id}],openedAt:132}}}
 if(saveAdventure(s,null)!=='saved')throw Error('fixture save');s=loadAdventures()[0];lang=locale;screen='people';render()
}
window.read=()=>({time:s.time,day:dayAt(s.time),gold:s.gold,goods:s.goods,location:s.location,road:s.communityCoops[originKey].publicProject.road,revision:s.revision})
window.role=role=>people().find(p=>p.role===role).id
window.material=()=>civicRoadMaterial(s.location)
window.reload=()=>{s=loadAdventures()[0];render()}
window.wait=(day,hour)=>{const target=(day-1)*24+hour;while(s.time<target){const d=target-s.time;const a=s.time-s.lastMealAt>=18&&s.goods.ration?{type:'use',good:'ration'}:d>=8?{type:'rest',rest:'bench',hours:8}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait '+s.time)}if(s.time!==target)throw Error('wrong time')}
window.quote=direction=>{const to=atOffset(s.location,direction),copy=structuredClone(s);delete copy.communityCoops[originKey].publicProject.road;return [travelHours(s,to),travelHours(copy,to),civicRoadActive(s,to)]}
window.travel=direction=>send({type:'travel',direction})
window.bad=(direction,revision)=>send({type:'public-project',kind:s.communityCoops[originKey].publicProject.kind,id:people().find(p=>p.role==='keeper').id,operation:'road-maintain',direction,revision})
window.valid=()=>{const base=structuredClone(s.communityCoops),checks=[validCommunityCoops(base,s.knownTowns,s.time,s.defeats)];for(const wrong of [p=>p.road.direction=9,p=>p.road.terms=99,p=>p.road.at=s.time+1,p=>delete p.openedAt]){const copy=structuredClone(base);wrong(copy[originKey].publicProject);checks.push(validCommunityCoops(copy,s.knownTowns,s.time,s.defeats))}return checks}
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,locale,project] of [[568,320,1,'workshop'],[390,844,0,'pantry'],[844,390,2,'pantry'],[1200,850,1,'workshop']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','cityField','cityInterior','townPlaza','communityCoop','publicWorks'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 await page.evaluate(([l,k])=>window.init(l,k),[locale,project])

 const read=()=>page.evaluate(()=>window.read()),panel=page.locator('[data-civic-road]'),fund=panel.locator('[data-road-fund]');
 const worker=await page.evaluate(()=>window.role('keeper'));await page.locator('.sa-resident-picker select').selectOption(worker);await panel.waitFor();
 const before=await read(),material=await page.evaluate(()=>window.material());assert.equal(await page.evaluate(()=>window.bad(5,window.read().revision)),false);
 await panel.locator('[data-road-direction]').selectOption('1');
 assert(await fund.isEnabled());await fund.tap();
 const paid=await read();assert.equal(paid.gold,before.gold-4);assert.equal(paid.goods.timber,before.goods.timber-(material==='timber'?2:1));if(material!=='timber')assert.equal(paid.goods[material],before.goods[material]-1);
 assert.equal(paid.time,before.time+1);assert.equal(paid.road.direction,1);assert.equal(paid.road.terms,1);
 assert.equal(await page.evaluate(()=>window.bad(0,window.read().revision)),false);
 assert.equal(await page.evaluate(()=>window.bad(1,window.read().revision-1)),false);
 assert.deepEqual(await page.evaluate(()=>window.valid()),[true,false,false,false,false]);
 assert.equal((await page.evaluate(()=>window.quote(1)))[2],false);
 await page.evaluate(()=>window.reload());assert.deepEqual(await read(),paid);
 await page.evaluate(()=>window.wait(8,10));await panel.locator('[data-road-term=active]').waitFor();
 const quote=await page.evaluate(()=>window.quote(1));assert.equal(quote[2],true);assert.equal(quote[0],Math.max(1,quote[1]-1));
 assert.equal((await page.evaluate(()=>window.quote(0)))[2],false);
 if(process.env.SHOTS){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SHOTS+'/road-'+width+'.jpg',type:'jpeg',quality:85})}
 const old=await read();assert(await page.evaluate(()=>window.travel(1)));const arrived=await read();assert.notDeepEqual(arrived.location,old.location);assert.equal(arrived.time-old.time,quote[0]);
 const reverse=await page.evaluate(()=>window.quote(3));assert.equal(reverse[2],true);assert.equal(reverse[0],Math.max(1,reverse[1]-1));assert(await page.evaluate(()=>window.travel(3)));assert.deepEqual((await read()).location,old.location);
 await page.evaluate(()=>window.wait(11,14));await page.locator('.sa-resident-picker select').selectOption(worker);await panel.locator('[data-road-term=expired]').waitFor();
 assert.equal((await page.evaluate(()=>window.quote(1)))[2],false);await panel.locator('[data-road-direction]').selectOption('2');assert(await fund.isEnabled());await fund.tap();const renewed=await read();assert.equal(renewed.road.terms,2);assert.equal(renewed.road.direction,2);await page.evaluate(()=>window.reload());assert.deepEqual(await read(),renewed);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 console.log('PASS road investment, actual two-way journey, expiry, renewal, save',width,height,locale);await page.close()
}}finally{await browser.close()}
