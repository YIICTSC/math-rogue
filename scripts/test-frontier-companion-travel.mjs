import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {PeoplePanel,WorldMap} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {ACADEMY_WORLD,addressKey,dayAt,residentsAt,atOffset,sameAddress,townAt} from './world';
import {companionStartReady,companionTravelAction,companionDestinations,companionTravelStage,companionTarget,validCompanionTravel} from './companionTravel';
import {landmarkCell} from './landmarks';
import {standing} from './factions';
import {companionParameters,formParty} from './party';
import {BOND_STORIES} from './bondStories';
const check=(x,m)=>{if(!x)throw Error(m)};
const go=(s,a)=>{const next=play(s,a);check(next!==s,'rejected '+JSON.stringify(a));return next};
function waitUntil(s,target){for(let i=0;i<120&&s.time<target;i++){
 const d=target-s.time;if(s.time-s.lastMealAt>=12){const eat=play(s,{type:'use',good:'ration'});if(eat!==s){s=eat;continue;}}
 s=go(s,d>=2?{type:'rest',rest:'bench',hours:d>=4?4:2}:{type:'craft',recipe:'ration'});
 }check(s.time===target,'actual time '+s.time+' '+target);return s;}
function make(x,y,role,id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1',calling:'envoy',deathRule:'return-town'},id);
 const loc={world:ACADEMY_WORLD,x,y};s.location=loc;s.homeGate=loc;s.knownTowns[addressKey(loc)]=loc;s.time=12;s.lastMealAt=12;s.frontier.hydration=12;s.gold=250;
 for(const g of Object.keys(s.goods))s.goods[g]=50;
 const person=residentsAt(loc).find(r=>r.role===role),actor=person.id;
 s=go(s,{type:'social',id:actor,verb:'talk'});
 check(!companionStartReady(s,actor),'recruitment and prior memory required');
 s=go(s,{type:'bond',id:actor,approach:'give'});
 s=waitUntil(s,36);s=go(s,{type:'social',id:actor,verb:'talk'});
 s=go(s,{type:'social',id:actor,verb:'recruit'});
 check(companionStartReady(s,actor),'actual bond and recruited companion');
 return {s,actor,person};
}
const begin=(s,id,d)=>companionTravelAction(s,'begin',id,d);
const act=(s,kind,cell,event)=>go(s,companionTravelAction(s,kind,undefined,undefined,cell,event));
window.model=()=>{let tests=0,regions=new Set(),roles=new Set(),destinations=new Set(),visuals=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]])for(const role of ['host','broker','smith','keeper','reader','grower']){
 const {s,actor,person}=make(x,y,role,'companion-travel-model-'+x+','+y+'/'+role);const hometown=s.location;regions.add(townAt(hometown).biome);roles.add(role);
 const routes=companionDestinations(hometown),direction=routes[tests%routes.length].direction,target=atOffset(hometown,direction);destinations.add(townAt(target).biome);check(routes.length>0,'routes');
 const a=begin(s,actor,direction);check(a,'start');
 check(saveAdventure(s,null)==='saved','old record accepted');check(!loadAdventures().find(a=>a.id===s.id).companionTrip,'old missing optional');deleteAdventure(s.id);
 for(const z of [{id:'fake'},{direction:9},{beganAt:s.time+1},{origin:'fake'},{revision:s.revision-1},{operation:'invalid'}])check(play(s,{...a,...z})===s,'forged begin '+JSON.stringify(z));
 const poor=structuredClone(s);poor.goods.ration=0;check(play(poor,a)===poor,'meal needed');
 const b=go(s,a);check(b.goods.ration===s.goods.ration-1&&b.time===s.time+1&&companionTravelStage(b)==='outbound','true travel promise');
 check(play(b,a)===b&&play(b,companionTravelAction(b,'finish'))===b,'duplicate/early conclusion');
 const removed=go(b,{type:'social',id:actor,verb:'dismiss'});check(!removed.companionTrip,'dismiss releases active');
 const cancelled=act(b,'cancel');check(!cancelled.companionTrip&&cancelled.goods.ration===b.goods.ration,'cancel no refund');
 let out=go(b,{type:'travel',direction});
 check(sameAddress(out.location,target)&&companionTravelStage(out)==='landmark'&&out.companionTrip.arrivedAt===out.time,'real road arrival');
 const wrong=companionTravelAction(out,'visit',undefined,undefined,landmarkCell(out)+1,false);check(play(out,wrong)===out,'wrong physical marker');
 check(play(out,companionTravelAction(out,'finish'))===out,'premature completion');
 check(saveAdventure(out,null)==='saved','outbound save');out=loadAdventures().find(a=>a.id===out.id);deleteAdventure(out.id);
 const observed=act(out,'visit',landmarkCell(out),false);
 check(companionTravelStage(observed)==='return'&&observed.landmarkTrail?.cell===landmarkCell(out)&&observed.fieldwork.landmarks?.[townAt(target).biome]===undefined,'memory distinct from normal landmark');
 check(saveAdventure(observed,null)==='saved','landmark memory save');deleteAdventure(observed.id);
 check(play(observed,companionTravelAction(observed,'visit',undefined,undefined,landmarkCell(out),false))===observed,'repeat view refused');
 let back=go(observed,{type:'leave-landmark'});
 const fakeHome=go(back,{type:'return-home'});check(fakeHome.companionTrip?.returnedAt===undefined,'return-home teleport no credit');
 back=go(back,{type:'travel',direction:(direction+2)%4});
 check(sameAddress(back.location,hometown)&&companionTravelStage(back)==='report','actual return');
 const hp=companionParameters(back,actor,person.role).max,trust=back.friends[actor].trust,level=back.level,oldStanding=standing(back,townAt(hometown).biome);
 const paid=act(back,'finish');check(!paid.companionTrip&&paid.friends[actor].travelMemory.completedAt===back.time&&paid.friends[actor].trust===Math.min(8,trust+1),'completed memory and trust');
 check(standing(paid,townAt(hometown).biome)===oldStanding+1,'standing');
 const expected=hp+Math.min(8,trust+1)-trust+2+2*(paid.level-level);
 check(companionParameters(paid,actor,person.role).max===expected&&formParty(paid).find(a=>a.id===actor).max===expected,'actual battle party HP reward');
 check(!companionStartReady(paid,actor)&&play(paid,companionTravelAction(back,'finish'))===paid,'one memory only');
 check(saveAdventure(paid,null)==='saved','completed save');const saved=loadAdventures().find(a=>a.id===paid.id);deleteAdventure(paid.id);
 check(JSON.stringify(saved.friends[actor].travelMemory)===JSON.stringify(paid.friends[actor].travelMemory),'memory reload');
 for(const mutate of [m=>m.id='fake',m=>m.direction=9,m=>m.beganAt=99999,m=>m.arrivedAt=m.beganAt,m=>m.viewedAt=m.arrivedAt-1,m=>m.returnedAt=m.viewedAt,m=>m.completedAt=99999,m=>m.origin={...m.origin,x:99999}]){
  const bad=structuredClone(saved);mutate(bad.friends[actor].travelMemory);check(saveAdventure(bad,null)==='unavailable','invalid completed memory');}
 check(saveAdventure(b,null)==='saved','start save');deleteAdventure(b.id);
 for(const mutate of [r=>r.returnedAt=r.beganAt,r=>r.id='fake',r=>r.arrivedAt=r.beganAt,r=>r.viewedAt=r.beganAt,r=>r.completedAt=r.beganAt]){const bad=structuredClone(b);mutate(bad.companionTrip);check(!validCompanionTravel(bad)&&saveAdventure(bad,null)==='unavailable','invalid active memory');}
 tests++;visuals++;
 }return {tests,regions:[...regions],roles:[...roles],destinations:[...destinations],visuals};};
const root=createRoot(document.querySelector('main'));let s,actor,locale=0,screen='party',target;const t=v=>v[locale]??v[0];
function render(){root.render(screen==='party'?<PeoplePanel state={s} send={send} t={t} startParty showMap={dest=>{target=dest;screen='map';render()}}/>:<WorldMap state={s} send={send} t={t} destination={target}/>)}
function send(a){const prior=s;s=play(s,a);if(s===prior)return false;if(saveAdventure(s,prior.revision)!=='saved')throw Error('runtime save');render();return true;}
window.init=(x,y,role,l)=>{localStorage.clear();locale=l;screen='party';target=undefined;const m=make(x,y,role,'travel-ui');s=m.s;actor=m.actor;check(saveAdventure(s,null)==='saved','start');render()};
window.party=()=>{screen='party';render()};
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);render()};
window.read=()=>({revision:s.revision,time:s.time,location:s.location,actor,trip:s.companionTrip,stage:companionTravelStage(s),memory:s.friends[actor].travelMemory,ration:s.goods.ration,marker:landmarkCell(s),hp:companionParameters(s,actor,s.friends[actor].resident.role).max,level:s.level,trust:s.friends[actor].trust});
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{for(const [width,height,x,y,lang,role] of [[320,568,0,0,0,'host'],[568,320,0,0,1,'host'],[390,844,-1,0,0,'keeper'],[844,390,1,0,2,'reader'],[1200,850,0,-1,0,'grower']].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'no-preference'});const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.setDefaultTimeout(30000);
 await p.route('**/*',r=>{const file='public'+new URL(r.request().url()).pathname;return file==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh;overflow:auto;padding:8px;box-sizing:border-box}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(file)?r.fulfill({path:file}):r.abort()});
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','frontierCombat','frontierParameters','cityField','cityInterior'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 if(width===568||process.env.WIDTH){const m=await p.evaluate(()=>window.model());assert.equal(m.tests,36);assert.equal(m.regions.length,6);assert.equal(m.roles.length,6);console.log('PASS six regions × six roles and valid battle reward',m)}
 await p.evaluate(args=>window.init(...args),[x,y,role,lang]);const click=async locator=>{await locator.scrollIntoViewIfNeeded();if(width===1200)await locator.click();else await locator.tap()};const read=()=>p.evaluate(()=>window.read());
 const shot=async(name)=>{if(shots)await p.screenshot({path:shots+'/companion-travel-'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:86})};
 const initial=await read();const start=p.locator('[data-companion-trip-begin]');assert(await start.isEnabled());await start.scrollIntoViewIfNeeded();await shot('promise');await click(start);await p.waitForFunction(()=>window.read().stage==='outbound');const pending=await read();assert.equal(pending.ration,initial.ration-1);await p.evaluate(()=>window.restore());assert.deepEqual(await read(),pending);
 await click(p.locator('[data-companion-trip-map]'));await p.locator('[data-world-map]').waitFor();await p.locator('[data-companion-destination]').waitFor();const d=pending.trip.direction;await shot('road');await click(p.locator('[data-road-step="'+d+'"]'));await p.waitForFunction(()=>window.read().stage==='landmark');const arrived=await read();assert.notDeepEqual(arrived.location,initial.location);
 if(!await p.locator('[data-trail]').count())await click(p.locator('[data-enter-trail]'));const trail=p.locator('[data-trail]');await trail.waitFor();await p.evaluate(()=>{const node=document.querySelector('[data-trail]');window.walked=[Number(node.dataset.trail)];new MutationObserver(()=>{const n=Number(node.dataset.trail);if(window.walked.at(-1)!==n)window.walked.push(n)}).observe(node,{attributes:true,attributeFilter:['data-trail']})});
 const marker=String(arrived.marker);
 const shortcut=p.locator('[data-companion-landmark-shortcut]');if(width===320){const q=await shortcut.evaluate(n=>{const b=n.getBoundingClientRect();return {w:b.width,h:b.height,hit:n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}});assert(q.w>=100&&q.h>=29&&q.hit,'narrow companion shortcut center');await click(shortcut)}else{await p.locator('[data-trail-destination]').selectOption(marker);await click(p.locator('[data-trail-follow]'))}await p.locator('[data-trail="'+marker+'"]').waitFor();assert((await p.evaluate(()=>window.walked)).length>=2,'real walk');
 const partyActor=p.locator('[data-companion-trail-actor]');await partyActor.waitFor();await partyActor.locator('image').evaluateAll(els=>Promise.all(els.map(e=>{const i=new Image();i.src=e.href.baseVal;return i.decode()})));assert.equal(await partyActor.getAttribute('data-companion-trail-actor'),arrived.actor);
 await trail.scrollIntoViewIfNeeded();await shot('landmark-walk');await click(p.locator('[data-landmark-route="'+marker+'"]'));const scene=p.locator('[data-companion-travel-scene]');await scene.waitFor();await p.locator('[data-companion-trip-visit]').scrollIntoViewIfNeeded();await shot('shared-scene');
 await click(p.locator('[data-companion-trip-visit]'));await p.waitForFunction(()=>window.read().stage==='return');const memoryVisit=await read();await p.evaluate(()=>window.restore());assert.deepEqual(await read(),memoryVisit);await shot('visited');
 await click(p.locator('[data-leave-trail]'));await p.locator('[data-world-map]').waitFor();await click(p.locator('[data-road-step="'+((d+2)%4)+'"]'));await p.waitForFunction(()=>window.read().stage==='report');const home=await read();assert.deepEqual(home.location,initial.location);
 if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));
 await p.evaluate(()=>window.party());const finish=p.locator('[data-companion-trip-finish]');await finish.waitFor();assert(await finish.isEnabled());await finish.scrollIntoViewIfNeeded();await shot('home-report');await click(finish);await p.waitForFunction(()=>!!window.read().memory);
 const completed=await read();assert.equal(completed.hp,home.hp+completed.trust-home.trust+2+2*(completed.level-home.level));await p.evaluate(()=>window.restore());assert.deepEqual(await read(),completed);await click(p.locator('[data-companion-memories] summary'));await p.locator('[data-companion-memory]').scrollIntoViewIfNeeded();await shot('journal');assert.equal(await p.locator('[data-companion-travel-hp="2"]').count(),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await p.close();console.log('PASS actual party promise, road walk, landmark, return, saved memory',width,height,role);
}}finally{await browser.close();}
