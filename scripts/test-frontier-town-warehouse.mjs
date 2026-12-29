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
import {residentsAt,addressKey,dayAt,hourAt,atOffset,townAt} from './world'
import {warehouseView,WAREHOUSE_CAPACITY} from './townWarehouse'
import {marketPrice} from './life'
import {validCommunityCoops} from './communityCoop'
import {GOOD_IDS} from './content'
const root=createRoot(document.querySelector('main'));let s,lang=1,screen='people'
const t=v=>v[lang]??v[0],people=()=>residentsAt(s.location)
const render=()=>root.render(screen==='people'?<PeoplePanel state={s} send={send} t={t}/>:screen==='plaza'?<WorldMap state={s} send={send} t={t}/>:<LifePanel state={s} send={send} t={t} destination={screen} lesson={()=>{}}/>)
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=(locale,kind,biome)=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'town-warehouse-proof');s.time=152;s.lastMealAt=152;s.gold=500
 const places=Array.from({length:121},(_,i)=>({...s.location,x:i%11-5,y:Math.floor(i/11)-5})).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));s.location=places.find(a=>townAt(a).biome===biome);if(!s.location)throw Error('missing biome');s.knownTowns[addressKey(s.location)]=s.location
 const key=addressKey(s.location),person=role=>people().find(p=>p.role===role),host=person('host'),steward=kind==='pantry'?host:person('smith'),role2=kind==='pantry'?'grower':'keeper'
 for(const resident of people())s.friends[resident.id]={resident,trust:2,visitedDay:0,offeredDay:0}
 for(const good of GOOD_IDS)s.goods[good]=20
 s.communityCoops={[key]:{days:3,lastSupport:3,members:[host.id,person('broker').id],issued:3,redeemed:0,publicProject:{kind,stages:[{at:58,resident:person('broker').id},{at:82,resident:person(role2).id},{at:106,resident:steward.id}],openedAt:132}}}
 if(saveAdventure(s,null)!=='saved')throw Error('fixture save');s=loadAdventures()[0];lang=locale;screen='people';render()
}
window.read=()=>({time:s.time,day:dayAt(s.time),gold:s.gold,goods:s.goods,warehouse:s.communityCoops[addressKey(s.location)].publicProject.warehouse,revision:s.revision,location:s.location})
window.view=()=>warehouseView(s,marketPrice)
window.role=role=>people().find(p=>p.role===role).id
window.screen=x=>{screen=x;render()}
window.reload=()=>{s=loadAdventures()[0];render()}
window.wait=(day,hour)=>{const target=(day-1)*24+hour;while(s.time<target){const d=target-s.time;const a=s.time-s.lastMealAt>=18&&s.goods.ration?{type:'use',good:'ration'}:d>=8?{type:'rest',rest:'bench',hours:8}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait '+s.time)}if(s.time!==target)throw Error('wrong time')}
window.attempt=(operation,role,extra={})=>send({type:'town-warehouse',operation,town:addressKey(s.location),resident:people().find(p=>p.role===role).id,revision:s.revision,...extra})
window.model=()=>{const key=addressKey(s.location),v=warehouseView(s,marketPrice),copy=()=>structuredClone(s),store=st=>st.communityCoops[key].publicProject.warehouse,act=(st,operation,extra={})=>play(st,{type:'town-warehouse',town:key,operation,resident:v.broker.id,revision:st.revision,good:Object.keys(v.recipe.inputs)[0],amount:1,...extra}),valid=st=>validCommunityCoops(st.communityCoops,st.knownTowns,st.time,st.defeats);
 const tests={valid:valid(s),noReinstall:act(s,'install')===s,noOversize:act(s,'deposit',{amount:13})===s,noZero:act(s,'withdraw',{amount:0})===s,noStale:act(s,'deposit',{revision:s.revision-1})===s};
 const other=copy();other.location=atOffset(s.location,0);tests.foreign=act(other,'withdraw')===other;
 const away=copy();away.followers.push(v.broker.id);tests.noFollower=act(away,'deposit')===away;
 const short=copy();short.gold=0;tests.noDebt=act(short,'process',{resident:v.steward.id,owner:'personal'})===short;
 for(const [name,change] of [['personal',r=>r.personal.ore=(r.personal.ore??0)+1],['town',r=>r.town.ore=(r.town.ore??0)+1],['donation',r=>r.donated.berry=1],['starts',r=>r.starts+=1],['sale',r=>r.sold+=1]]){const st=copy();change(store(st));tests['invalid_'+name]=!valid(st)}
 const noShelf=copy();delete noShelf.communityCoops[key].publicProject.warehouse;tests.marketIndependent=GOOD_IDS.every(g=>marketPrice(s,g,false)===marketPrice(noShelf,g,false)&&marketPrice(s,g,true)===marketPrice(noShelf,g,true));
 if(v.count===12)tests.full=act(s,'deposit')===s
 if(v.pending){tests.staleBatch=act(s,'cancel',{resident:v.steward.id,batch:v.pending.at-1})===s;if(s.time<v.ready)tests.early=act(s,'finish',{resident:v.steward.id,batch:v.pending.at})===s;const f=copy();store(f).pending.owner='forged';tests.badOwner=!valid(f)}
 if(v.record.sold)tests.noSecondSale=act(s,'purchase',{good:v.recipe.output,quote:v.price})===s;
 if(v.record.town[v.recipe.output])tests.noStalePrice=act(s,'purchase',{good:v.recipe.output,quote:v.price-1})===s;
 return tests}
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,locale,project,biome] of [[568,320,1,'workshop','grove'],[390,844,0,'pantry','academy'],[844,390,2,'workshop','coast'],[1200,850,1,'pantry','alpine']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','communityCoop','publicWorks'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 await page.evaluate(args=>window.init(...args),[locale,project,biome])
 const panel=page.locator('[data-town-warehouse]'),install=panel.locator('[data-warehouse-install]'),read=()=>page.evaluate(()=>window.read()),view=()=>page.evaluate(()=>window.view()),select=panel.locator('[data-warehouse-select]'),deposit=panel.locator('[data-warehouse-deposit="3"]'),withdraw=panel.locator('[data-warehouse-withdraw="3"]'),donate=panel.locator('[data-warehouse-donate]'),processOrder=owner=>panel.locator('[data-warehouse-process="'+owner+'"]'),finish=panel.locator('[data-warehouse-finish]'),cancel=panel.locator('[data-warehouse-cancel]'),purchase=page.locator('[data-warehouse-buy]');
 const broker=await page.evaluate(()=>window.role('broker')),v=await view(),steward=v.steward.id,inputs=Object.keys(v.recipe.inputs),pick=id=>page.locator('.sa-resident-picker select').selectOption(id)
 const audit=async()=>{const result=await page.evaluate(()=>window.model());assert(Object.values(result).every(Boolean),JSON.stringify(result))};
 await pick(broker);const initial=await read();assert.equal(await page.evaluate(()=>window.attempt('install','keeper')),false);await install.tap();const installed=await read();assert.equal(installed.gold,initial.gold-6);assert.equal(installed.goods.timber,initial.goods.timber-1);assert.equal(installed.time,initial.time+2);
 for(const g of [...inputs,'ore','berry']){await select.selectOption(g);const before=await read();await deposit.tap();const after=await read();assert.equal(after.goods[g],before.goods[g]-3);assert.equal(after.warehouse.personal[g],3)}
 assert.equal((await view()).count,12);assert(await deposit.isDisabled());await panel.locator('[data-warehouse-ledger]').scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/warehouse-full-'+width+'.jpg',type:'jpeg',quality:85});await audit();
 await select.selectOption('ore');const held=await read();await withdraw.tap();const returned=await read();assert.equal(returned.goods.ore,held.goods.ore+3);assert.equal(returned.warehouse.personal.ore??0,0);assert.equal((await view()).count,9);
 for(const g of inputs){await select.selectOption(g);await donate.tap();const post=await read();assert.equal(post.warehouse.town[g],1);assert.equal(post.warehouse.personal[g],2)}
 await pick(steward);assert(await processOrder('town').isEnabled());const before=await read();await processOrder('town').tap();const pending=await read();assert.equal(pending.gold,before.gold-2);assert.equal((await view()).count,9);assert.equal(pending.warehouse.pending.owner,'town');assert(await finish.isDisabled());await audit();
 await cancel.tap();const cancelled=await read();assert.equal(cancelled.gold,pending.gold);assert.equal(cancelled.warehouse.cancelled,1);assert.equal((await view()).count,9);assert(await processOrder('town').isDisabled());for(const g of inputs)assert.equal(cancelled.warehouse.town[g],1)
 await page.evaluate(d=>window.wait(d,9),cancelled.day+1);await processOrder('town').tap();const second=await read();assert.equal(second.warehouse.pending.owner,'town');await page.evaluate(()=>window.reload());assert.deepEqual(await read(),second);
 await page.evaluate(([day,h])=>window.wait(day,h),[second.day,second.time%24+3]);assert((await read()).time>=(await view()).ready,'actual clock must reach the completed batch');await panel.locator('[data-warehouse-finish]:enabled').waitFor();assert(await finish.isEnabled());await finish.tap();const completed=await read();assert.equal(completed.warehouse.town[v.recipe.output],1);assert.equal((await view()).count,8);assert.equal(completed.warehouse.townBatches,1);await audit();
 await page.evaluate(()=>window.screen('market'));await purchase.waitFor();const market=await view();assert(market.price<=market.normal);await purchase.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/warehouse-market-'+width+'.jpg',type:'jpeg',quality:85});const pre=await read();await purchase.tap();const paid=await read();assert.equal(paid.gold,pre.gold-market.price);assert.equal(paid.goods[v.recipe.output],pre.goods[v.recipe.output]+1);assert.equal(paid.warehouse.town[v.recipe.output]??0,0);assert.equal(paid.warehouse.receipts,market.price);assert.equal(await purchase.count(),0);await audit();
 await page.evaluate(()=>window.screen('people'));await pick(broker);await panel.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/warehouse-ledger-'+width+'.jpg',type:'jpeg',quality:85});await page.evaluate(()=>window.reload());assert.deepEqual(await read(),paid);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 console.log('PASS warehouse',project,biome,12,'capacity',v.recipe.output,'market',market.price, width,height);await page.close()
}}finally{await browser.close()}
