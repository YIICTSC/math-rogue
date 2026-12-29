import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
const dir='src/mini-games/school-trpg/adventure'
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {WorldMap} from './Town'
import {startAdventure,defaultCharacter} from './state'
import {adventureTransition as play} from './engine'
import {saveAdventure,loadAdventures} from './save'
import {residentsAt,addressKey} from './world'
import {civicReliefPlan} from './publicWorks'
const root=createRoot(document.querySelector('main'))
let s,lang=1,plan
const t=v=>v[lang]??v[0]
const render=()=>root.render(<WorldMap state={s} send={send} t={t}/>)
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=(locale,kind)=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'relief-road-proof');s.time=152;s.lastMealAt=152;s.gold=500
 const key=addressKey(s.location),people=residentsAt(s.location),person=role=>people.find(p=>p.role===role),host=person('host'),steward=kind==='pantry'?host:person('smith'),role2=kind==='pantry'?'grower':'keeper'
 for(const resident of people)s.friends[resident.id]={resident,trust:2,visitedDay:0,offeredDay:0}
 s.communityCoops={[key]:{days:3,lastSupport:3,members:[host.id,person('broker').id],issued:3,redeemed:0,publicProject:{kind,stages:[{at:58,resident:person('broker').id},{at:82,resident:person(role2).id},{at:106,resident:steward.id}],openedAt:132}}}
 plan=civicReliefPlan(s.location,kind,7);if(!plan)throw Error('plan')
 s.goods[plan.good]=2
 if(saveAdventure(s,null)!=='saved')throw Error('fixture save');s=loadAdventures()[0];lang=locale
 if(!send({type:'public-project',kind,id:steward.id,operation:'relief-load',revision:s.revision}))throw Error('load')
}
window.read=()=>({s,plan})
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,locale,kind] of [[568,320,1,'pantry'],[390,844,0,'workshop'],[844,390,2,'pantry'],[1200,850,1,'workshop']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','communityCoop','publicWorks','regionExpedition'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 await page.evaluate(([l,k])=>window.init(l,k),[locale,kind])
 const name=['街道と目印','Roads and notes','かいどうと めじるし'][locale],road=page.getByRole('button',{name,exact:true})
 await road.waitFor();await road.tap();const marker=page.locator('[data-civic-relief-road]');assert.equal(await marker.count(),1);const before=await page.evaluate(()=>window.read())
 assert.match(await marker.innerText(),new RegExp(['地域互助便の指定街道','Designated civic relief road','ちいき ごじょびんの かいどう'][locale]))
 await marker.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/relief-designated-road-'+width+'.jpg',type:'jpeg',quality:85})
 await marker.tap();const after=await page.evaluate(()=>window.read());assert.deepEqual(after.s.location,before.plan.destination);const key=JSON.stringify([before.s.location.world,before.s.location.x,before.s.location.y]);assert.equal(after.s.communityCoops[key].publicProject.relief.arrivedAt,after.s.time);assert.equal(after.s.gold,before.s.gold)
 if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').tap();await road.tap();assert.equal(await page.locator('[data-civic-relief-road]').count(),0)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[])
 console.log('PASS actual designated civic road, '+kind+' arrival without payment, marker gone at recipient',width,height,locale);await page.close()
}}finally{await browser.close()}
