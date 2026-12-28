import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
const dir='src/mini-games/school-trpg/adventure'
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {PeoplePanel,LifePanel} from './Town'
import {startAdventure,defaultCharacter} from './state'
import {adventureTransition as play} from './engine'
import {saveAdventure,loadAdventures} from './save'
import {residentsAt,addressKey,dayAt,hourAt} from './world'
import {coopOpen,validCommunityCoops} from './communityCoop'
import {marketPrice,marketPublicSaving} from './life'
import {PUBLIC_PROJECTS,PUBLIC_ORDERS,publicOrderView} from './publicWorks'
import {GOOD_IDS} from './content'
const root=createRoot(document.querySelector('main'))
let s,lang=1,market=false
const t=v=>v[lang]??v[0]
const render=()=>root.render(market?<LifePanel state={s} send={send} t={t} destination="market" lesson={()=>{}}/>:<PeoplePanel state={s} send={send} t={t}/>)
const people=()=>residentsAt(s.location)
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=()=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'public-works-proof')
 s.gold=500;for(const id of GOOD_IDS)s.goods[id]=20
 for(const person of people())s.friends[person.id]={resident:person,trust:2,visitedDay:0,offeredDay:0}
 if(saveAdventure(s,null)!=='saved')throw Error('legacy save');s=loadAdventures()[0];render()
}
window.lang=n=>{lang=n;render()}
window.role=role=>people().find(p=>p.role===role).id
window.read=()=>({day:dayAt(s.time),hour:hourAt(s.time),time:s.time,gold:s.gold,goods:s.goods,revision:s.revision,level:s.level,xp:s.xp,coop:s.communityCoops?.[addressKey(s.location)],journal:s.journal})
window.act=(kind,id,operation,revision=s.revision)=>send({type:'public-project',kind,id,operation,revision})
window.wait=(day,hour)=>{let target=(day-1)*24+hour;while(s.time<target){let d=target-s.time;let a=s.time-s.lastMealAt>=15?{type:'inn-meal'}:d>=8?{type:'rest',rest:'inn'}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait')}if(s.time!==target)throw Error('wrong time '+s.time+' vs '+target)}
window.reload=()=>{s=loadAdventures()[0];render()}
window.market=()=>{market=true;render()}
window.orderData=(kind,id)=>{const {current,next,availableDay,pay,premium,buy,sell,xp,canDeliver}=publicOrderView(s,people().find(p=>p.id===id),kind,marketPrice);return {current,next,availableDay,pay,premium,buy,sell,xp,canDeliver}}
window.orderValidation=()=>{const key=addressKey(s.location),base=structuredClone(s.communityCoops),checks=[validCommunityCoops(base,s.knownTowns,s.time)];for(const mutate of [p=>p.order.lastAt=s.time+1,p=>p.order.fulfilled=99,p=>p.order.lastAt=p.openedAt,p=>p.order.fulfilled=0,p=>delete p.openedAt]){const copy=structuredClone(base);mutate(copy[key].publicProject);checks.push(validCommunityCoops(copy,s.knownTowns,s.time))}return checks}
window.orderElsewhere=(kind)=>{const moved=play(s,{type:'travel',direction:0});if(moved===s)return false;const member=residentsAt(moved.location).find(p=>p.role===PUBLIC_PROJECTS[kind].steward);return !publicOrderView(moved,member,kind,marketPrice).canDeliver&&play(moved,{type:'public-project',kind,id:member.id,operation:'deliver',revision:moved.revision})===moved}
window.orderMissing=(kind,id)=>{const copy=structuredClone(s),order=publicOrderView(copy,people().find(p=>p.id===id),kind,marketPrice);copy.goods[Object.keys(order.current.goods)[0]]=0;return play(copy,{type:'public-project',kind,id,operation:'deliver',revision:copy.revision})===copy}
window.orderFollower=(kind,id)=>{const copy=structuredClone(s);copy.followers.push(id);return play(copy,{type:'public-project',kind,id,operation:'deliver',revision:copy.revision})===copy}

window.quotes=()=>{const copy=structuredClone(s);if(copy.communityCoops?.[addressKey(s.location)])delete copy.communityCoops[addressKey(s.location)].publicProject;return GOOD_IDS.map(g=>({good:g,buy:marketPrice(s,g,false),sell:marketPrice(s,g,true),baseBuy:marketPrice(copy,g,false),baseSell:marketPrice(copy,g,true),saving:marketPublicSaving(s,g)}))}
window.valid=()=>{const row=s.communityCoops[addressKey(s.location)],corrupt=structuredClone(s.communityCoops);corrupt[addressKey(s.location)].publicProject.stages[1].resident=people().find(p=>p.role==='reader').id;return [validCommunityCoops(undefined,s.knownTowns,s.time),validCommunityCoops(s.communityCoops,s.knownTowns,s.time),validCommunityCoops(corrupt,s.knownTowns,s.time),coopOpen(row)]}
window.fundData=(kind,index)=>PUBLIC_PROJECTS[kind].stages[index]
window.otherTown=()=>{const moved=play(s,{type:'travel',direction:0});return moved!==s&&moved.communityCoops[addressKey(s.location)].publicProject.openedAt!==undefined&&GOOD_IDS.every(g=>marketPublicSaving(moved,g)===0)}
window.init()
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,language,kind] of [[568,320,1,'pantry'],[390,844,0,'workshop'],[844,390,2,'pantry'],[1200,850,1,'workshop']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','communityCoop','publicWorks'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 const panel=page.locator('[data-public-works]'),coop=page.locator('[data-community-coop]');await panel.waitFor()
 const host=await page.evaluate(()=>window.role('host')),smith=await page.evaluate(()=>window.role('smith')),broker=await page.evaluate(()=>window.role('broker'))
 const pick=async id=>page.locator('.sa-resident-picker select').selectOption(id)
 const begin=page.locator('[data-public-act='+kind+']')
 assert.equal(await page.evaluate(([k,id])=>window.act(k,id,'fund'),[kind,broker]),false)
 const legacy=await page.evaluate(()=>window.read());assert.equal(legacy.coop,undefined)
 await pick(host);await coop.locator('[data-coop-action=work]').tap()
 await page.evaluate(()=>window.wait(2,10));await pick(smith);await coop.locator('[data-coop-action=donate]').tap()
 await page.evaluate(()=>window.wait(3,11));await pick(host);await coop.locator('[data-coop-action=donate]').tap()
 await page.evaluate(()=>window.wait(3,14));await pick(broker);await begin.waitFor()
 const before=await page.evaluate(()=>window.read());await begin.tap()
 const after=await page.evaluate(()=>window.read());assert.equal(after.coop.publicProject.kind,kind);assert.equal(after.coop.publicProject.stages.length,1);assert.equal(after.gold,before.gold-12);assert.equal(after.goods.timber,before.goods.timber-2);assert.equal(after.time,before.time+2)
 assert.equal(await page.evaluate(([k,id])=>window.act(k==='pantry'?'workshop':'pantry',id,'fund'),[kind,broker]),false)
 assert.equal(await page.evaluate(([k,id,rev])=>window.act(k,id,'fund',rev),[kind,broker,before.revision]),false)
 const role2=kind==='pantry'?'grower':'keeper',role3=kind==='pantry'?'host':'smith'
 for(const [index,role,day] of [[1,role2,4],[2,role3,5]]){
  await page.evaluate(([d,h])=>window.wait(d,h),[day,10])
  const id=await page.evaluate(role=>window.role(role),role)
  // Use actual stage navigation from another selected resident.
  await pick(broker);await page.locator('[data-public-visit='+kind+']').tap();await page.waitForFunction(id=>document.querySelector('.sa-resident-picker select').value===id,id)
  const data=await page.evaluate(([k,i])=>window.fundData(k,i),[kind,index]),prior=await page.evaluate(()=>window.read())
  await begin.tap();const next=await page.evaluate(()=>window.read());assert.equal(next.coop.publicProject.stages.length,index+1)
  Object.entries(data.goods).forEach(([g,n])=>assert.equal(next.goods[g],prior.goods[g]-n))
  assert.equal(next.time,prior.time+2)
 }
 const preOpen=await page.evaluate(()=>window.read());assert.equal(preOpen.coop.publicProject.openedAt,undefined)
 assert((await page.evaluate(()=>window.quotes())).every(q=>q.saving===0))
 await page.evaluate(()=>window.wait(6,12))
 await begin.tap();const opened=await page.evaluate(()=>window.read());assert.equal(opened.coop.publicProject.openedAt,5*24+12)
 assert.deepEqual(await page.evaluate(()=>window.valid()),[true,true,false,true])
 await page.evaluate(n=>window.lang(n),language);await panel.scrollIntoViewIfNeeded();
 const quotes=await page.evaluate(()=>window.quotes());assert(quotes.some(q=>q.saving>0));assert(quotes.every(q=>q.buy-q.sell>=1&&q.sell===q.baseSell&&q.baseBuy-q.buy===q.saving))
 assert(await page.evaluate(()=>window.otherTown()))
 await page.evaluate(()=>window.reload());assert.deepEqual(await page.evaluate(()=>window.read()),opened)

 const steward=kind==='pantry'?host:smith
 assert.equal(await page.evaluate(([kind,id])=>window.act(kind,id,'deliver'),[kind,steward]),false)
 await page.evaluate(()=>window.wait(7,10));await pick(broker);await page.locator('[data-order-visit]').tap();await page.waitForFunction(id=>document.querySelector('.sa-resident-picker select').value===id,steward)
 const order=page.locator('[data-public-order]'),deliver=order.locator('[data-order-deliver]')
 const spec=await page.evaluate(([k,id])=>window.orderData(k,id),[kind,steward])
 assert(spec.canDeliver);assert(spec.pay>=spec.sell&&spec.pay<spec.buy&&spec.premium<=3)
 assert.equal(Number(await order.locator('[data-order-quote]').getAttribute('data-order-quote')),spec.pay)
 for(const [g,n] of Object.entries(spec.current.goods))assert.match(await order.locator('[data-order-material='+g+']').innerText(),new RegExp('/'+n+'$'))
 await order.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/civic-order-ready-'+width+'.jpg',type:'jpeg',quality:85})
 assert(await page.evaluate(([k,id])=>window.orderMissing(k,id),[kind,steward]));assert(await page.evaluate(([k,id])=>window.orderFollower(k,id),[kind,steward]))
 assert.equal(await page.evaluate(([k,id])=>window.act(k,id,'deliver'),[kind,broker]),false)
 const assertXp=(old,next,amount)=>{let level=old.level,xp=old.xp+amount;while(xp>=18+level*8){xp-=18+level*8;level++}assert.equal(next.xp,xp);assert.equal(next.level,level)}
 const prior=await page.evaluate(()=>window.read());await deliver.tap();const paid=await page.evaluate(()=>window.read());assert.equal(paid.gold,prior.gold+spec.pay);assert.equal(paid.time,prior.time+2);assertXp(prior,paid,spec.xp)
 for(const [g,n] of Object.entries(spec.current.goods))assert.equal(paid.goods[g],prior.goods[g]-n)
 assert.equal(paid.coop.publicProject.order.fulfilled,1);assert.equal(paid.coop.publicProject.order.lastAt,prior.time)
 assert.equal(await page.evaluate(([k,id])=>window.act(k,id,'deliver'),[kind,steward]),false)
 assert.equal(await page.evaluate(([k,id,r])=>window.act(k,id,'deliver',r),[kind,steward,prior.revision]),false)
 assert(await deliver.isDisabled());assert.equal(Number(await order.locator('[data-order-day]').getAttribute('data-order-day')),14)
 assert.equal(await page.evaluate(()=>window.orderValidation()).then(v=>JSON.stringify(v)),JSON.stringify([true,false,false,false,false,false]))
 await page.evaluate(()=>window.reload());assert.deepEqual(await page.evaluate(()=>window.read()),paid)
 assert(await page.evaluate(k=>window.orderElsewhere(k),kind));assert.equal(await page.evaluate(([k,id])=>window.act(k==='pantry'?'workshop':'pantry',id,'deliver'),[kind,steward]),false)
 await page.evaluate(()=>window.wait(13,10));await pick(steward);assert(await deliver.isDisabled())
 await page.evaluate(()=>window.wait(14,12));assert(await deliver.isDisabled(),'must not deliver while steward has lunch')
 await page.evaluate(()=>window.wait(14,14));const second=await page.evaluate(([k,id])=>window.orderData(k,id),[kind,steward])
 assert.deepEqual(second.current,spec.next);assert(second.canDeliver&&second.pay<second.buy)
 const beforeSecond=await page.evaluate(()=>window.read());await deliver.tap();const final=await page.evaluate(()=>window.read());assert.equal(final.gold,beforeSecond.gold+second.pay);assert.equal(final.coop.publicProject.order.fulfilled,2);assert.equal(final.time,beforeSecond.time+2);assertXp(beforeSecond,final,second.xp)
 for(const [g,n] of Object.entries(second.current.goods))assert.equal(final.goods[g],beforeSecond.goods[g]-n)
 assert.equal(Number(await order.locator('[data-order-day]').getAttribute('data-order-day')),21);await order.scrollIntoViewIfNeeded()
 if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/civic-order-completed-'+width+'.jpg',type:'jpeg',quality:85})
 await page.evaluate(()=>window.reload());assert.deepEqual(await page.evaluate(()=>window.read()),final)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[])
 console.log('PASS civic '+kind+' orders exact resource payment and market pricing, 7-day cooldown, steward shift, alternation, local rejection, save, locale',width,height,language);await page.close()
}}finally{await browser.close()}
