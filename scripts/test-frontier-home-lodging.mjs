import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {LifePanel,WorldMap} from './Town';
import {cityLayout,cityRoute} from './cityLayout';
import {cityVenueState} from './cityVenueModel';
import {cityLandPrice} from './cityProperty';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {ACADEMY_WORLD,addressKey,residentsAt,townAt,atOffset,dayAt} from './world';
import {roomKey,yardRooms} from './plot';
import {HOUSEHOLD_BED,householdSpots} from './household';
import {YARD_LANTERN} from './yardLighting';
import {homeVisit} from './homeVisits';
import {marketGuest} from './marketGuests';
import {standing} from './factions';
import {lodgingAction,lodgingView,lodgingOccupied,lodgingDue,validLodging} from './homeLodging';
const check=(x,m)=>{if(!x)throw Error(m)};const home=s=>s.workshop[addressKey(s.location)];
function go(s,a){const next=play(s,a);check(next!==s,'rejected '+JSON.stringify(a));return next;}
function waitUntil(s,target){for(let i=0;i<100&&s.time<target;i++){
 const d=target-s.time;if(s.time-s.lastMealAt>=12){const eat=play(s,{type:'use',good:'ration'});if(eat!==s){s=eat;continue;}}
 s=go(s,d>=8?{type:'rest',rest:'home'}:d>=2?{type:'rest',rest:'bench',hours:d>=4?4:2}:{type:'craft',recipe:'ration'});
 }check(s.time===target,'exact actual time '+s.time+' '+target);return s;}
function make(x,y,lit,id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1',calling:'scout',deathRule:'return-town'},id);
 const loc={world:ACADEMY_WORLD,x,y};s.location=loc;s.knownTowns[addressKey(loc)]=loc;s.time=12;s.lastMealAt=12;s.frontier.hydration=12;s.gold=250;
 // Fixture is a player who has saved up basic supplies. Actual land purchase,
 // construction, daily host talks, attraction stamp and clock use ordinary actions.
 for(const g of Object.keys(s.goods))s.goods[g]=60;const nearby=atOffset(loc,0);s.knownTowns[addressKey(nearby)]=nearby;
 s=go(s,{type:'city-land-buy',town:addressKey(loc),quote:cityLandPrice(s),revision:s.revision});
 for(const cell of [6,7,8,11,12,13,16,17,18])s=go(s,{type:'plot',cell,piece:0});
 s=go(s,{type:'plot',cell:6,piece:HOUSEHOLD_BED});if(lit)s=go(s,{type:'plot',cell:12,piece:YARD_LANTERN});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=go(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 s=go(s,{type:'yard-room',room:roomKey(yardRooms(home(s))[0]),purpose:'guest',name:'旅人宿',roof:2});
 s=go(s,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});s=go(s,{type:'edge-wall',cell:6,direction:-5,operation:'window',material:2});
 const host=residentsAt(loc).find(r=>r.role==='host');
 s=go(s,{type:'social',id:host.id,verb:'talk'});s=waitUntil(s,36);s=go(s,{type:'social',id:host.id,verb:'talk'});s=waitUntil(s,60);
 const v=homeVisit(s,home(s),'guest');check(v.ready,'real home visit');s=go(s,{type:'home-visit',kind:'guest',town:addressKey(loc),room:v.attraction.room,resident:host.id,good:v.attraction.good,revision:s.revision});
 return waitUntil(s,81);
}
const meet=s=>go(s,{type:'market-guest',id:marketGuest(s).id,operation:'talk',revision:s.revision});
const reserve=s=>lodgingAction(s,home(s),'reserve');const act=(s,operation)=>go(s,lodgingAction(s,home(s),operation));
window.model=()=>{let tests=0,rates=new Set();for(const [x,y,lit] of [[0,0,false],[-1,0,true],[1,0,false],[0,-1,true],[0,1,false],[1,-1,true]]){
 let s=make(x,y,lit,'lodging-model-'+x+','+y),key=addressKey(s.location);check(!reserve(s),'unmet guest');check(saveAdventure(s,null)==='saved','old home accepted');check(home(loadAdventures().find(a=>a.id===s.id)).lodging===undefined,'optional old record absent');deleteAdventure(s.id);
 s=meet(s);const v=lodgingView(s,home(s)),a=reserve(s);check(a&&v.lit===lit,'normal or illuminated offer '+JSON.stringify({lit,want:v.lit}));rates.add(v.price);
 for(const bogus of [{town:'fake'},{guest:'fake'},{room:'0'},{bed:99},{arrival:a.arrival+1},{revision:a.revision-1}])check(play(s,{...a,...bogus})===s,'forged reserve');
 const poor=structuredClone(s);poor.goods.ration=0;check(play(poor,a)===poor,'ration required');
 const open=go(s,{type:'edge-wall',cell:11,direction:-1,operation:'toggle'});check(!reserve(open),'quiet room required');
 const b=go(s,a),r=home(b).lodging[0];check(b.goods.ration===s.goods.ration-1&&b.gold===s.gold&&b.time===s.time+1&&r.guest===a.guest&&r.arrival===s.time,'actual reserve cost');
 check(!marketGuest(b)&&!reserve(b)&&play(b,a)===b,'no double actor or repeat');
 check(play(b,lodgingAction(b,home(b),'collect'))===b,'early checkout');
 const stale=structuredClone(b.guestContacts);stale[r.guest].first=r.arrival-24;stale[r.guest].lastTalk=r.arrival-24;delete stale[r.guest].lastTrade;check(!validLodging(home(b).lodging,b.location,b.time,home(b),stale),'stale guest contact rejected');
 const spot=householdSpots(home(b)).find(p=>p.service==='sleep'&&p.furniture===r.bed);check(lodgingOccupied(home(b),b.time,r.bed)&&play(b,{type:'household',service:'sleep',cell:spot.cell,furniture:spot.furniture,room:spot.room,town:key,revision:b.revision})===b,'reserved bed unavailable');
 check(play(b,{type:'plot',cell:r.bed,piece:null})===b,'bed structural protection');
 check(play(b,{type:'yard-room',room:r.room,purpose:'living',name:'other',roof:2})===b,'room purpose protected');
 const walked=go(b,{type:'edge-wall',cell:11,direction:-1,operation:'toggle'});check(validLodging(home(walked).lodging,walked.location,walked.time,home(walked),walked.guestContacts),'entry door still usable');
 check(saveAdventure(b,null)==='saved','pending save');let reload=loadAdventures().find(a=>a.id===b.id);deleteAdventure(b.id);check(JSON.stringify(home(reload).lodging)===JSON.stringify(home(b).lodging),'pending restore');
 const cancelled=act(reload,'cancel');check(cancelled.gold===reload.gold&&cancelled.goods.ration===reload.goods.ration&&home(cancelled).lodging[0].close.kind==='cancel'&&!reserve(cancelled),'cancel without reward/refund');
 check(play(cancelled,{type:'plot',cell:r.bed,piece:null})!==cancelled,'cancel releases building');
 reload=waitUntil(reload,lodgingDue(r.arrival));const before=reload,st=standing(before,townAt(before.location).biome),paid=act(before,'collect');check(paid.gold===before.gold+v.price&&standing(paid,townAt(paid.location).biome)===st+1,'exact lodging rate and standing');
 check(home(paid).lodging[0].close.kind==='paid'&&!lodgingView(paid,home(paid)).record&&lodgingView(paid,home(paid)).served===1,'checkout ledger');
 check(play(paid,lodgingAction(before,home(before),'collect'))===paid,'duplicate receipt');
 check(saveAdventure(paid,null)==='saved','completed save');const saved=loadAdventures().find(a=>a.id===paid.id);deleteAdventure(paid.id);check(JSON.stringify(home(saved).lodging)===JSON.stringify(home(paid).lodging),'paid restored');
 for(const mutate of [r=>r.guest='fake',r=>r.arrival=99999,r=>r.close.at=r.arrival,r=>r.spot=90,r=>r.room='0',r=>r.lit=3]){const bad=structuredClone(saved);mutate(home(bad).lodging[0]);check(saveAdventure(bad,null)==='unavailable','forged record rejected')}
 let again=meet(saved);const next=act(again,'reserve');check(home(next).lodging.length===2&&home(next).lodging[0].close.kind==='paid','new day repeat');check(saveAdventure(next,null)==='saved','two day record save');deleteAdventure(next.id);tests++;
 }return {tests,rates:[...rates]}};
const root=createRoot(document.querySelector('main'));let s,locale=0,screen='map';const t=v=>v[locale]??v[0];
function render(){root.render(screen==='map'?<WorldMap state={s} send={send} t={t}/>:<LifePanel state={s} send={send} t={t} destination='home' lesson={()=>{}}/>)}
function send(a){const prior=s;s=play(s,a);if(s===prior)return false;if(saveAdventure(s,prior.revision)!=='saved')throw Error('runtime save');render();return true;}
window.init=(x,y,lit,l)=>{localStorage.clear();locale=l;screen='map';s=make(x,y,lit,'lodging-ui');check(saveAdventure(s,null)==='saved','start');render()};
window.toHome=()=>{screen='home';render()};window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);render()};
window.wait=()=>{const old=s;s=waitUntil(s,lodgingDue(home(s).lodging.at(-1).arrival));check(saveAdventure(s,old.revision)==='saved','time save');render()};
window.read=()=>({revision:s.revision,time:s.time,gold:s.gold,ration:s.goods.ration,stay:home(s).lodging,contact:s.guestContacts,market:marketGuest(s)?.id,price:lodgingView(s,home(s)).price});
window.market=()=>({door:cityLayout(s.location).sites.find(v=>v.id==='market').door,open:cityVenueState(s,'market').open});window.route=(from,to)=>cityRoute(cityLayout(s.location),from,to);
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{for(const [width,height,x,y,lit,lang] of [[320,568,0,0,false,0],[568,320,0,0,false,1],[390,844,-1,0,true,0],[844,390,1,0,false,2],[1200,850,0,-1,true,0]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.setDefaultTimeout(30000);
 await p.route('**/*',r=>{const file='public'+new URL(r.request().url()).pathname;return file==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh;overflow:auto;padding:8px;box-sizing:border-box}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(file)?r.fulfill({path:file}):r.abort()});
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','frontierCombat','frontierParameters','cityField','cityInterior'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 if(width===568||process.env.WIDTH){const model=await p.evaluate(()=>window.model());assert.equal(model.tests,6);assert.deepEqual(model.rates.sort(),[12,14]);console.log('PASS six lodging model towns',model)}
 await p.evaluate(args=>window.init(...args),[x,y,lit,lang]);const click=async locator=>{await locator.scrollIntoViewIfNeeded();if(width===1200)await locator.click();else await locator.tap()};const read=()=>p.evaluate(()=>window.read());
 const shot=async(name)=>{if(shots)await p.screenshot({path:shots+'/home-lodging-'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:86})};
 await click(p.locator('[data-map-city]'));await p.locator('[data-city-position="0,0"]').waitFor();const market=await p.evaluate(()=>window.market());assert(market.open);
 const route=await p.evaluate(d=>window.route({x:0,y:0},d),market.door);
 for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dir=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][dir]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
 await click(p.locator('[data-city-enter]'));await p.locator('[data-city-interior="market"]').waitFor();const actor=p.locator('[data-market-guest-actor="true"]');await selectInteriorActor(p,actor,click);await click(p.locator('[data-guest-talk]'));await p.waitForFunction(()=>Object.keys(window.read().contact??{}).length===1);await shot('market');
 await p.evaluate(()=>window.toHome());const register=p.locator('[data-home-lodging-panel]');await click(register.locator('summary'));const btn=p.locator('[data-lodging-reserve]');assert(await btn.isEnabled());await btn.scrollIntoViewIfNeeded();await shot('ready');const before=await read();await click(btn);await p.waitForFunction(()=>window.read().stay?.length===1);const pending=await read();assert.equal(pending.ration,before.ration-1);assert.equal(pending.gold,before.gold);assert.equal(pending.market,undefined);
 await p.locator('[data-lodging-visitor]').waitFor();await p.locator('[data-lodging-visitor] image').evaluateAll(els=>Promise.all(els.map(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode()})));assert.equal(await p.locator('[data-lodging-visitor]').getAttribute('data-lodging-visitor'),pending.stay[0].guest);
 const yard=p.locator('[data-yard-view]');await yard.scrollIntoViewIfNeeded();await shot('occupied-yard');const collect=p.locator('[data-lodging-collect]');assert(await collect.isDisabled());await register.scrollIntoViewIfNeeded();await shot('occupied');
 await p.evaluate(()=>window.restore());assert.deepEqual(await read(),pending);assert(await collect.isDisabled());
 await p.evaluate(()=>window.wait());await p.locator('[data-lodging-status="ready"]').waitFor();assert(await collect.isEnabled());assert.equal(await p.locator('[data-lodging-visitor]').count(),0);const due=await read();await collect.scrollIntoViewIfNeeded();await shot('checkout');await click(collect);await p.waitForFunction(()=>window.read().stay[0].close?.kind==='paid');const paid=await read();assert.equal(paid.gold,due.gold+pending.price);await p.evaluate(()=>window.restore());assert.deepEqual(await read(),paid);assert.equal(await collect.count(),0);await register.scrollIntoViewIfNeeded();await shot('complete');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await p.close();console.log('PASS actual market and lodging reserve/yard/checkout/save',width,height,lang,lit);
}}finally{await browser.close();}
