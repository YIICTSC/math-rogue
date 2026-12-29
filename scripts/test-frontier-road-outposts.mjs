import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import AdventurePlay from './Play';
import {GameMode} from '../../../types';
import {WorldMap,LifePanel} from './Town';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {OUTPOSTS,outpostTile,outpostStatus,outpostReadyAt,outpostNeighbor,outpostRoomCan,validOutposts} from './roadsideOutposts';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset} from './world';
import {landscape} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
const check=(v,m)=>{if(!v)throw Error(m)},addr=(x,y)=>({world:ACADEMY_WORLD,x,y});
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>addr(x,y));
function base(place,id){const s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},id);s.location=place;s.homeGate=place;s.knownTowns[addressKey(place)]=place;s.time=9;s.lastMealAt=9;s.frontier.hydration=9;s.frontier.rules.weather=false;s.gold=80;for(const g of Object.keys(s.goods))s.goods[g]=8;return s;}
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n;};
const doAct=(s,op,opt={})=>go(s,{type:'road-outpost',operation:op,revision:s.revision,...opt});
function move(s,dir){return doAct(s,'step',{direction:dir});}
function restore(s){check(saveAdventure(s,null)==='saved','save model');const o=loadAdventures().find(a=>a.id===s.id);deleteAdventure(s.id);return o;}
window.model=()=>{let geometry=0,blocked=0,models=0;
 for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
  const p=addr(x,y),b=townAt(p).biome,f=landscape(b,x,y),tile=outpostTile(p,f);
  check(tile!==undefined&&f.available(tile)&&f.path(12,tile).length>0,'fixed reachable site');
  const original=JSON.stringify([f.cells,f.trees,f.pond,f.paths]);check(outpostTile(p)===tile&&JSON.stringify([f.cells,f.trees,f.pond,f.paths])===original,'terrain unmodified');geometry++;
 }
 for(const place of places)for(let d=1;d<=8;d++){
  let s=base(place,'outpost-model-'+addressKey(place)+d);s.time=(d-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;
  const b=townAt(place).biome,q=outpostStatus(s),f=landscape(b,place.x,place.y);const hunt=dailySurface(s),foes=new Set(hunt?surfaceEncounterMembers(hunt).map(a=>a.cell):[]);
  check(q.site===outpostTile(place),'date independent');if(!surfaceTrailPath(f,12,q.site,foes).length){blocked++;s.surfaceClears={[addressKey(place)]:d};}
  check(saveAdventure(s,null)==='saved','legacy slot');check(!loadAdventures().find(a=>a.id===s.id).fieldwork.outposts,'old optional');deleteAdventure(s.id);
  const closed=structuredClone(s);closed.time=(d-1)*24+18;const enter={type:'road-outpost',operation:'enter',cell:q.site,event:false,revision:s.revision};
  check(play(closed,enter)===closed,'shut');
  check(play(s,{...enter,cell:q.site+1})===s&&play(s,{...enter,revision:s.revision-1})===s,'wrong marker stale');
  s=go(s,enter);check(s.outpostVisit.room===22&&s.time===(d-1)*24+9,'entry exact');
  check(play(s,{type:'road-outpost',operation:'deposit',revision:s.revision})===s,'not beside staff');
  check(play(s,{type:'travel',direction:0})===s,'cannot teleport out');s=move(s,0);s=move(s,0);check(s.outpostVisit.room===12,'actual room path');
  check(play(s,{type:'road-outpost',operation:'step',revision:s.revision,direction:0})===s,'worker solid');
  const old=s,poor=structuredClone(s);poor.gold=0;check(play(poor,{type:'road-outpost',operation:'deposit',revision:poor.revision})===poor,'insufficient gold');s=doAct(s,'deposit');
  const rec=s.fieldwork.outposts[b];
  check(s.gold===old.gold-q.spec.fee&&s.time===old.time+1&&s.goods[q.spec.output]===old.goods[q.spec.output]&&rec.readyAt===outpostReadyAt(old.time),'paid and stored, real delay');
  for(const [g,n] of Object.entries(q.spec.cost))check(s.goods[g]===old.goods[g]-n,'exact input '+g);
  check(play(s,{type:'road-outpost',operation:'collect',revision:s.revision})===s&&play(s,{type:'road-outpost',operation:'deposit',revision:s.revision})===s,'early and duplicate denied');
  const saved=restore(s);check(saved.outpostVisit.room===12&&JSON.stringify(saved.fieldwork.outposts)===JSON.stringify(s.fieldwork.outposts),'inside save restore');
  s=move(saved,2);s=move(s,2);s=doAct(s,'exit');check(s.outpostVisit.room===undefined&&s.outpostVisit.cell===q.site,'outside exact doorway');s=doAct(s,'leave');
  const elsewhere=go(s,{type:'travel',direction:1});const other=structuredClone(elsewhere);other.time=rec.readyAt;other.lastMealAt=other.time;other.frontier.hydration=other.time;
  check(!outpostStatus(other).collect,'remote claim unavailable');
  s=go(elsewhere,{type:'travel',direction:3});s.time=rec.readyAt;s.lastMealAt=s.time;s.frontier.hydration=s.time;s.surfaceClears={[addressKey(place)]:dayAt(s.time)};
  const near={...s};s=doAct(s,'enter',{cell:q.site,event:false});s=move(s,0);s=move(s,0);
  const before=s;s=doAct(s,'collect');check(s.goods[q.spec.output]===before.goods[q.spec.output]+q.spec.quantity&&s.gold===before.gold&&s.time===before.time,'exact collected');
  check(play(s,{type:'road-outpost',operation:'collect',revision:s.revision})===s,'duplicate collection');
  s=restore(s);check(s.fieldwork.outposts[b].collectedAt===rec.readyAt,'collection restored');
  for(const mutate of [o=>o.fieldwork.outposts[b].readyAt++,o=>o.fieldwork.outposts[b].cell++,o=>o.fieldwork.outposts[b].collectedAt=rec.submittedAt,o=>o.outpostVisit.room=7,o=>o.outpostVisit.place.x+=99,o=>o.fieldwork.outposts[b].visits=999]){
   const bad=structuredClone(s);mutate(bad);check(saveAdventure(bad,null)==='unavailable','forged state refused');
  }
  models++;
 }
 return {geometry,models,blocked};
};
const root=createRoot(document.querySelector('main'));let s,mode='map',lang=0,epoch=0;
const t=v=>v[lang]??v[0];
function draw(){if(mode==='actual'){root.render(<AdventurePlay key={epoch} state={s} t={t} language={'JAPANESE'} mode={GameMode.ADDITION} send={send} onMusicScene={()=>{}} back={()=>{}} saveResult="saved" retrySave={()=>{}}/>);return;}root.render(<><div className="sa-section-row"><button id="map" onClick={()=>{mode='map';epoch++;draw()}}>Map</button><button id="life" onClick={()=>{mode='life';draw()}}>Life</button><button id="reload" onClick={()=>{s=loadAdventures().find(a=>a.id===s.id);epoch++;draw()}}>Restore</button></div>{mode==='map'?<WorldMap key={epoch} state={s} t={t} send={send}/>:<LifePanel state={s} t={t} send={send} lesson={()=>{}}/>}</>)}
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','real save');s=n;draw();return true;}
window.start=(i)=>{localStorage.clear();s=base(places[i],'outpost-ui');mode='map';epoch++;lang=0;check(saveAdventure(s,null)==='saved','start');draw()};
window.read=()=>({revision:s.revision,time:s.time,goods:s.goods,gold:s.gold,place:s.location,visit:s.outpostVisit,record:s.fieldwork.outposts?.[townAt(s.location).biome],site:outpostTile(s.location),day:dayAt(s.time)});
window.lang=i=>{lang=i;draw()};window.actual=()=>{s=loadAdventures().find(a=>a.id===s.id);mode='actual';epoch++;draw()};window.start(0);
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
for(const [width,height,i] of [[320,568,0],[390,844,1],[568,320,2],[844,390,3],[1200,850,4]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;return path==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white}main{padding:3px;max-width:none;width:100%;margin:auto;height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;min-height:0}main>.sa-section-row{flex:0 0 auto}main>.sa-outpost-room{flex:1 1 0;height:auto}</style><div class="sa-app sa-playing"><main class="sa-main" data-town-view="true"></main></div>'}):existsSync(path)?r.fulfill({path}):r.abort()});
 await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css','cityInterior.css','cityField.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:outputFiles[0].text});await p.locator('#map').waitFor();
 if(width===320){const m=await p.evaluate(()=>window.model());assert.equal(m.geometry,81);assert.equal(m.models,48);console.log('PASS geometry and six regional recipes',m);}
 await p.evaluate(i=>window.start(i),i);const read=()=>p.evaluate(()=>window.read()),tap=async l=>{await l.scrollIntoViewIfNeeded();width<1200?await l.tap():await l.click()};
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:83})};
 const initial=await read(),site=initial.site,room=p.locator('[data-outpost-room]');
 const walkToHut=async()=>{if(!await p.locator('[data-trail]').count())await tap(p.locator('[data-enter-trail]'));
  const trail=p.locator('[data-trail]');await trail.waitFor();await p.evaluate(()=>{const g=document.querySelector('[data-trail]');window.steps=[+g.dataset.trail];new MutationObserver(()=>{const n=+g.dataset.trail;if(window.steps.at(-1)!==n)window.steps.push(n)}).observe(g,{attributes:true,attributeFilter:['data-trail']})});
  await p.locator('[data-trail-destination]').selectOption(String(site));await tap(p.locator('[data-trail-follow]'));await p.locator('[data-trail="'+site+'"]').waitFor();assert((await p.evaluate(()=>window.steps)).length>=2,'actual walking');await shot('outside');await tap(p.locator('[data-outpost-enter]'));await room.waitFor();
 };
 const step=async d=>{const old=(await read()).revision;await tap(p.locator('[data-outpost-step="'+d+'"]'));await p.waitForFunction(n=>window.read().revision>n,old)};
 const exit=async()=>{await step(2);await step(2);await tap(p.locator('[data-outpost-exit]'));await p.locator('[data-trail="'+site+'"]').waitFor();await tap(p.locator('[data-leave-trail]'));await p.locator('[data-world-map]').waitFor()};
 await walkToHut();assert.equal((await read()).visit.room,22);assert(!(await p.locator('[data-outpost-deposit]').isEnabled()));await shot('door');
 await step(0);await step(0);assert.equal((await read()).visit.room,12);assert(await p.locator('[data-outpost-deposit]').isEnabled());await shot('workshop');
 const b=await read();await tap(p.locator('[data-outpost-deposit]'));await p.waitForFunction(()=>!!window.read().record);const paid=await read();assert.equal(paid.time,b.time+1);assert(paid.gold<b.gold);assert(!(await p.locator('[data-outpost-collect]').isEnabled()));await tap(p.locator('#reload'));await room.waitFor();assert.deepEqual(await read(),paid);await shot('stored');
 await exit();await p.locator('[data-outpost-pending]').waitFor();const pin=p.locator('[data-outpost-pending] .sa-outpost-map-pin');await pin.waitFor();const pinBounds=await pin.evaluate(n=>{const r=n.getBoundingClientRect(),button=n.closest('button'),m=(button.querySelector('.sa-town-model')??button).getBoundingClientRect();return {last:n===button.lastElementChild,within:r.left>=m.left-6&&r.top>=m.top-6&&r.right<=m.right+6&&r.bottom<=m.bottom+6}});assert(!pinBounds.last&&pinBounds.within,JSON.stringify(pinBounds));await shot('atlas-pending');
 const road=async d=>{if(await p.locator('[data-leave-trail]').count())await tap(p.locator('[data-leave-trail]'));const n=(await read()).revision;await tap(p.locator('[data-road-step="'+d+'"]'));await p.waitForFunction(v=>window.read().revision>v,n)};
 await road(1);await road(3);assert.deepEqual((await read()).place,initial.place);await tap(p.locator('#life'));await tap(p.getByRole('button',{name:'住まい',exact:true}));while((await read()).time<paid.record.readyAt){const rev=(await read()).revision;await tap(p.getByRole('button',{name:'8時間、時間を進める',exact:false}));await p.waitForFunction(v=>window.read().revision>v,rev)}
 // If arriving after closing, wait through next opening via real bench waits.
 while((await read()).time%24<8||(await read()).time%24>=18){const rev=(await read()).revision;await tap(p.getByRole('button',{name:'8時間、時間を進める',exact:false}));await p.waitForFunction(v=>window.read().revision>v,rev)}
 await tap(p.locator('#map'));await walkToHut();await step(0);await step(0);assert(await p.locator('[data-outpost-collect]').isEnabled());const pre=await read();await tap(p.locator('[data-outpost-collect]'));await p.waitForFunction(()=>!!window.read().record.collectedAt);const collected=await read();assert.equal(collected.gold,pre.gold);assert.equal(collected.time,pre.time);assert(Object.keys(collected.goods).filter(g=>collected.goods[g]>pre.goods[g]).length===1);assert(!(await p.locator('[data-outpost-collect]').isEnabled()));await shot('collected');
 await p.evaluate(()=>window.lang(1));await p.getByRole('button',{name:'Collect finished goods'}).waitFor();await shot('english');await p.evaluate(()=>window.lang(2));await p.getByRole('button',{name:'かこうひんを うけとる'}).waitFor();
 const bounds=await p.evaluate(()=>{const pad=document.querySelector('[data-field-pad="outpost-step"]'),map=document.querySelector('.sa-outpost-map'),actions=document.querySelector('.sa-outpost-actions'),p=pad.getBoundingClientRect(),m=map.getBoundingClientRect(),a=actions.getBoundingClientRect();return {left:p.left<innerWidth/2,bottom:p.top>=m.bottom-1||p.right<=m.left+1,overlap:p.right>a.left+1,map:[m.width,m.height],horizontal:document.documentElement.scrollWidth>innerWidth+1,targets:[...pad.querySelectorAll('button')].map(n=>{const r=n.getBoundingClientRect();return [r.width,r.height,n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]})}});
 assert(bounds.left&&bounds.bottom&&!bounds.overlap&&!bounds.horizontal&&bounds.targets.every(x=>x[0]>=29&&x[1]>=29&&x[2]),JSON.stringify(bounds));
 await p.evaluate(()=>window.lang(0));await tap(p.locator('#reload'));await room.waitFor();assert.deepEqual(await read(),collected);
 await p.evaluate(()=>window.actual());await room.waitFor();assert.equal(await p.locator('[data-outpost-position]').getAttribute('data-outpost-position'),'12');assert.equal(await p.locator('.sa-nav button:disabled').count(),5);await shot('actual-resume');
 const actual=await p.evaluate(()=>{const pad=document.querySelector('[data-field-pad="outpost-step"]'),map=document.querySelector('.sa-outpost-map'),m=map.getBoundingClientRect(),r=pad.getBoundingClientRect(),exit=document.querySelector('[data-outpost-exit]').getBoundingClientRect();return {map:[m.width,m.height],bottom:r.top>=m.bottom-1||r.right<=m.left+1,exit:exit.bottom<=innerHeight+1,hit:[...pad.querySelectorAll('button')].map(n=>{const t=n.getBoundingClientRect();return n.contains(document.elementFromPoint(t.x+t.width/2,t.y+t.height/2))})}});assert(actual.map[0]>=100&&actual.map[1]>=60&&actual.bottom&&actual.exit&&actual.hit.every(Boolean),JSON.stringify(actual));await step(2);await step(2);await tap(p.locator('[data-outpost-exit]'));await p.locator('[data-trail="'+site+'"]').waitFor();assert.equal(await p.locator('.sa-nav button:disabled').count(),0);assert.deepEqual(errors,[]);await p.close();console.log('PASS real hut/paid deposit/room save/road reentry/collection, actual touch '+width+'x'+height);
}
}finally{await browser.close()}
