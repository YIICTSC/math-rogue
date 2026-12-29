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
import {tourismView,tourismParty,TOURISM_SETUP} from './townTourism'
import {marketPrice} from './life'
import {validCommunityCoops} from './communityCoop'
import {GOOD_IDS} from './content'
const root=createRoot(document.querySelector('main'));let s,lang=1,screen='people'
const t=v=>v[lang]??v[0],people=()=>residentsAt(s.location)
const render=()=>root.render(screen==='people'?<PeoplePanel state={s} send={send} t={t}/>:screen==='plaza'?<WorldMap state={s} send={send} t={t}/>:<LifePanel state={s} send={send} t={t} destination={screen} lesson={()=>{}}/>)
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=(locale,kind,biome)=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'town-tourism-proof');s.time=152;s.lastMealAt=152;s.gold=500
 const places=Array.from({length:121},(_,i)=>({...s.location,x:i%11-5,y:Math.floor(i/11)-5})).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));s.location=places.find(a=>townAt(a).biome===biome);if(!s.location)throw Error('missing biome');s.knownTowns[addressKey(s.location)]=s.location
 const key=addressKey(s.location),person=role=>people().find(p=>p.role===role),host=person('host'),steward=kind==='pantry'?host:person('smith'),role2=kind==='pantry'?'grower':'keeper'
 for(const resident of people())s.friends[resident.id]={resident,trust:2,visitedDay:0,offeredDay:0}
 for(const good of GOOD_IDS)s.goods[good]=20
 s.communityCoops={[key]:{days:3,lastSupport:3,members:[host.id,person('broker').id],issued:3,redeemed:0,publicProject:{kind,stages:[{at:58,resident:person('broker').id},{at:82,resident:person(role2).id},{at:106,resident:steward.id}],openedAt:132}}}
 if(saveAdventure(s,null)!=='saved')throw Error('fixture save');s=loadAdventures()[0];lang=locale;screen='people';render()
}
window.read=()=>({time:s.time,day:dayAt(s.time),gold:s.gold,goods:s.goods,tourism:s.communityCoops[addressKey(s.location)].publicProject.tourism,revision:s.revision,location:s.location})
window.view=()=>tourismView(s,marketPrice)
window.regions=()=>{const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:'bellreach',x,y}));return places.map(a=>({biome:townAt(a).biome,specialty:tourismParty(a,8).specialty,valid:Array.from({length:90},(_,i)=>tourismParty(a,i+1)).every(p=>Math.abs(a.x-p.origin.x)+Math.abs(a.y-p.origin.y)===1&&p.origin.world===a.world&&p.count>=2&&p.count<=3&&p.net===5*p.count-2)}))}
window.role=role=>people().find(p=>p.role===role).id
window.screen=x=>{screen=x;render()}
window.reload=()=>{s=loadAdventures()[0];render()}
window.wait=(day,hour)=>{const target=(day-1)*24+hour;while(s.time<target){const d=target-s.time;const a=s.time-s.lastMealAt>=18&&s.goods.ration?{type:'use',good:'ration'}:d>=8?{type:'rest',rest:'bench',hours:8}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait '+s.time)}if(s.time!==target)throw Error('wrong time')}
window.attempt=(operation,role,extra={})=>send({type:'town-tourism',operation,resident:people().find(p=>p.role===role).id,day:dayAt(s.time),revision:s.revision,...extra})
window.model=()=>{const key=addressKey(s.location),v=tourismView(s,marketPrice),copy=()=>structuredClone(s),tour=st=>st.communityCoops[key].publicProject.tourism,act=(st,operation,extra={})=>play(st,{type:'town-tourism',operation,resident:v.guide.id,day:v.day,revision:st.revision,quote:v.salePrice,...extra}),valid=st=>validCommunityCoops(st.communityCoops,st.knownTowns,st.time,st.defeats);
 const tests={valid:valid(s),routine:!tourismView({...s,time:(v.day-1)*24+12},marketPrice).canWelcome,notAfterClosing:!tourismView({...s,time:(v.day-1)*24+17},marketPrice).here};
 const missing=copy();missing.goods.grain=0;tests.noSupplies=act(missing,'welcome')===missing;
 const follower=copy();follower.followers=[v.guide.id];tests.noFollower=act(follower,'welcome')===follower;
 const noTrust=copy();noTrust.friends[v.guide.id].trust=1;tests.noTrust=act(noTrust,'welcome')===noTrust;
 const out=copy();out.location=atOffset(s.location,0);tests.noForeign=act(out,'welcome')===out;tests.foreignMarket=GOOD_IDS.every(g=>marketPrice(s,g,false)===marketPrice({...s,communityCoops:structuredClone(s.communityCoops)},g,false));
 const noDesk=copy();delete noDesk.communityCoops[key].publicProject.tourism;tests.noDesk=act(noDesk,'welcome')===noDesk;tests.independentMarket=GOOD_IDS.every(g=>marketPrice(s,g,false)===marketPrice(noDesk,g,false)&&marketPrice(s,g,true)===marketPrice(noDesk,g,true));
 tests.stale=act(s,'welcome',{revision:s.revision-1})===s;tests.date=act(s,'welcome',{day:v.day+1})===s;
 if(v.served){tests.noDouble=act(s,'welcome')===s;tests.badQuote=act(s,'souvenir',{quote:999})===s;
  const duplicate=copy();tour(duplicate).visits.push({...tour(duplicate).visits[0]});tests.badDuplicate=!valid(duplicate);
  const impossible=copy();tour(impossible).visits[0].at+=24;tests.badDay=!valid(impossible);
  const invalid=copy();tour(invalid).visits[0].sale={at:s.time+24,price:999};tests.badSale=!valid(invalid);
 }
 const origin=copy();delete origin.communityCoops[key].publicProject.openedAt;tests.earlyRecord=!valid(origin)
 return tests}
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,locale,project,biome] of [[568,320,1,'workshop','grove'],[390,844,0,'pantry','academy'],[844,390,2,'workshop','coast'],[1200,850,1,'pantry','alpine']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','communityCoop','publicWorks'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 await page.evaluate(args=>window.init(...args),[locale,project,biome])
 const regions=await page.evaluate(()=>window.regions());assert.equal(new Set(regions.map(r=>r.specialty)).size,6);assert(regions.every(r=>r.valid));
 const desk=page.locator('[data-town-tourism]'),install=desk.locator('[data-tourism-install]'),read=()=>page.evaluate(()=>window.read()),view=()=>page.evaluate(()=>window.view())
 const broker=await page.evaluate(()=>window.role('broker')),pick=id=>page.locator('.sa-resident-picker select').selectOption(id)
 await pick(broker);const initial=await read();assert.equal(await page.evaluate(()=>window.attempt('install','keeper')),false);await install.tap();const installed=await read();assert.equal(installed.gold,initial.gold-8);assert.equal(installed.time,initial.time+2);assert.equal(installed.goods.thread,initial.goods.thread-1);assert.equal(installed.goods.timber,initial.goods.timber-1);assert.equal(await page.evaluate(()=>window.attempt('install','broker')),false)
 const arriving=installed.day+1,group=page.locator('[data-tourism-plaza-group]'),welcome=page.locator('[data-tourism-receive]'),sale=page.locator('[data-tourism-sale]'),plaza=page.locator('[data-plaza="square"]')
 const open=async()=>{await page.evaluate(()=>window.screen('plaza'));await page.locator('[data-enter-trail]').press('Enter');await page.locator('[data-visit-plaza]').press('Enter');await plaza.waitFor()}
 const switchPanel=async(screen)=>page.evaluate(screen=>window.screen(screen),screen)
 const audit=async()=>{const all=await page.evaluate(()=>window.model());assert(Object.values(all).every(Boolean),JSON.stringify(all))}
 await page.evaluate(d=>window.wait(d,8),arriving);await open();assert.equal(await group.count(),0);assert.equal(await page.locator('[data-tourism-plaza-desk]').count(),1);await audit();await switchPanel('people')
 await page.evaluate(d=>window.wait(d,10),arriving);await open();assert.equal(await group.count(),1);const deskArt=page.locator('[data-tourism-plaza-desk] image');await deskArt.evaluate(el=>{const i=new Image();i.src=el.href.baseVal;return i.decode()});await audit();const before=await read(),party=(await view()).party;assert.notDeepEqual(party.origin,before.location)
 await group.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/tourism-group-'+width+'.jpg',type:'jpeg',quality:85})
 await page.locator('[data-tourism-plaza-open]').tap();await welcome.waitFor();assert.equal(await page.locator('[data-tourism-portrait]').count(),1);assert(await welcome.isEnabled());if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/tourism-welcome-'+width+'.jpg',type:'jpeg',quality:85});await welcome.tap();const received=await read();assert.equal(received.gold,before.gold+party.net);assert.equal(received.goods.grain,before.goods.grain-1);assert.equal(received.time,before.time+1);assert.equal(received.tourism.visits.length,1);assert(await welcome.isDisabled());await audit();
 await page.locator('[data-tourism-back]').tap();await plaza.waitFor();await page.locator('[data-market-stall]').tap();await sale.waitFor();const rate=await view();
 {assert(rate.salePrice>=rate.normal&&rate.salePrice<rate.buy);const pre=await read();await sale.tap();const sold=await read();assert.equal(sold.gold,pre.gold+rate.salePrice);assert.equal(sold.goods[party.specialty],pre.goods[party.specialty]-1);assert.equal(sold.tourism.visits[0].sale.price,rate.salePrice);assert(await sale.isDisabled())}
 await audit();const final=await read();await switchPanel('people');await pick(broker);await desk.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/tourism-region-'+width+'.jpg',type:'jpeg',quality:85})
 assert.equal(Number(await desk.locator('[data-tourism-attendance]').getAttribute('data-tourism-attendance')),party.count);assert.equal(Number(await desk.locator('[data-tourism-earned]').getAttribute('data-tourism-earned')),party.fee)
 await page.evaluate(()=>window.reload());assert.deepEqual(await read(),final);await page.evaluate(d=>window.wait(d,18),arriving+3);assert.equal((await read()).gold,final.gold);assert.deepEqual((await read()).tourism,final.tourism);await open();assert.equal(await group.count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[])
 console.log('PASS tourism region',biome,project,party.specialty,party.count,'market',rate.normal,rate.salePrice,rate.buy,width,height);await page.close()
}}finally{await browser.close()}
