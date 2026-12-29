import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {TownOverview,LifePanel} from './Town';
import {cityLayout,cityRoute,cityEntryGate} from './cityLayout';
import {cityPeople,cityVenueState,cityFacilityService,cityFacilityKind,cityInteriorLayout,interiorNeighbor,interiorRoute,INTERIOR_ENTRY} from './cityVenueModel';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {ACADEMY_WORLD,townAt,addressKey,residentsAt,dayAt} from './world';
import {workshopYield} from './life';
import {saveAdventure,loadAdventures} from './save';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
const towns=[[0,0],[-1,0],[1,0],[0,1],[0,-1],[1,-1]],ids=['inn','market','dining','site-0','site-1','site-2','site-3'];
function fresh(x,y,h){const s=startAdventure({...defaultCharacter(),name:'City service liaison',portrait:'f1'},'service-fixture');s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};s.time=h;s.lastMealAt=h;s.frontier.hydration=h-1;s.gold=160;s.goods.herb=6;s.goods.grain=3;s.goods.ore=4;s.goods.ration=4;s.goods.timber=4;return s}
let s,lang=1,key=0,old=false,lessonCalls=0;const t=v=>v[lang]??v[0];
const lesson=()=>{lessonCalls++;render()};
function render(){root.render(old?<LifePanel key={key} state={s} t={t} send={send} lesson={lesson}/>:<TownOverview key={key} state={s} t={t} send={send} lesson={lesson} declare={()=>{}} showMap={()=>{}} showRoutes={()=>{}} showField={()=>{}}/>)}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('save failed');render();return true}
window.reset=(x,y,h,l,civic=false)=>{localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY);s=fresh(x,y,h);if(civic){const person=role=>residentsAt(s.location).find(r=>r.role===role);s.communityCoops={[addressKey(s.location)]:{days:3,lastSupport:3,members:[person('host').id,person('broker').id],issued:3,redeemed:0,publicProject:{kind:'pantry',stages:[{at:58,resident:person('broker').id},{at:82,resident:person('grower').id},{at:106,resident:person('host').id}],openedAt:132}}}}lang=l;key++;old=false;lessonCalls=0;saveAdventure(s,null);render()};
window.data=()=>structuredClone(s);window.lessonCalls=()=>lessonCalls;window.reopen=()=>{s=loadAdventures()[0];key++;render()};window.legacy=()=>{old=true;key++;render()};
window.route=(from,id)=>{const map=cityLayout(s.location);return cityRoute(map,from,map.sites.find(v=>v.id===id).door)};
window.venue=role=>ids.find(id=>cityFacilityService(s,id)===role);
window.staff=id=>cityVenueState(s,id).staff[0];
window.yield=()=>workshopYield(s,'tonic');
window.civicGuide=()=>cityPeople(s).find(r=>r.resident.role==='broker')?.place;
window.model=()=>{
 let count=0;const biomes=new Set();
 for(const [x,y] of towns){const seen=new Set(),a=fresh(x,y,0);biomes.add(townAt(a.location).biome);
  for(let h=0;h<24;h++)for(const id of ids){
   a.time=h;const q=cityVenueState(a,id),service=cityFacilityService(a,id),room=cityInteriorLayout(a,id),map=cityLayout(a.location);
   if(!cityFacilityKind(a,id)||service&&service!==cityFacilityKind(a,id)||Boolean(service)!==q.open||!cityRoute(map,cityEntryGate(0),map.sites.find(v=>v.id===id).door).length)throw Error(JSON.stringify([x,y,h,id,service,q.open]));
   if(service){seen.add(service);if(id.startsWith('site-')&&!q.staff.some(r=>r.role===service))throw Error('wrong workplace');if(!room.actors.filter(r=>r.staff).every(r=>[0,1,2,3].some(d=>interiorRoute(room,INTERIOR_ENTRY,interiorNeighbor(r.cell,d)).length)))throw Error('unreachable staff')}
   count++;
  }
  if(seen.size!==7)throw Error('missing service'+JSON.stringify([x,y,[...seen]]));
  const role='smith',id=ids.find(id=>cityFacilityService({...a,time:9},id)===role),smith=residentsAt(a.location).find(r=>r.role===role);
  a.time=9;a.followers=[smith.id];if(cityFacilityService(a,id)!==undefined||cityVenueState(a,id).open)throw Error('absent staff should close');
 }
 return {count,biomes:[...biomes]};
};
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}})
const bundle=outputFiles[0].text;
const css=['adventure.css','frontierLayout.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css','townPlaza.css','frontierCombat.css','frontierParameters.css'].map(f=>readFileSync(dir+'/'+f,'utf8')).join('\n');
const server=createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),path=url.pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public, max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html','<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript',bundle);
 const file='public'+path;if(existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Cache-Control':'public,max-age=3600','Content-Length':statSync(file).size});createReadStream(file).pipe(res);return}res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y,lang,role,h] of [[320,568,0,0,0,'smith',9],[390,844,0,0,0,'smith',9],[844,390,1,0,2,'grower',8],[568,320,-1,0,1,'keeper',152],[1200,850,0,-1,0,'reader',22]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
  await p.goto(url);await p.evaluate(args=>window.reset(...args),[x,y,h,lang,role==='keeper']);
  if(width===320){const m=await p.evaluate(()=>window.model());assert.equal(m.count,1008);assert.equal(m.biomes.length,6);console.log('PASS all city service/schedule/route models',m)}
  const read=()=>p.evaluate(()=>window.data());
  const tap=async selector=>{const b=typeof selector==='string'?p.locator(selector):selector;await b.scrollIntoViewIfNeeded();if(width<1200)await b.tap();else await b.click()};
  const screen=async name=>{
   if(width===320||width===568){
    await p.evaluate(()=>new Promise(r=>{let n=0;const loop=()=>++n>=4?r():requestAnimationFrame(loop);requestAnimationFrame(loop)}));
    const q=await p.evaluate(()=>{
     const m=document.querySelector('.sa-interior-map')??document.querySelector('.sa-city-map'),pad=document.querySelector('.sa-interior-pad .sa-field-pad,.sa-city-controls .sa-field-pad'),hud=document.querySelector('.sa-interior-actions,.sa-city-guide'),hero=document.querySelector('[data-interior-hero-face],[data-city-hero-face]'),actor=document.querySelector('[data-interior-staff=true]');
     const rect=n=>n?.getBoundingClientRect(),[a,b,c,d,e]=[m,pad,hud,hero,actor].map(rect),inter=(x,y)=>x&&y&&x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1;
     const hit=n=>{const r=rect(n),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,hit:!!at&&n.contains(at)}};
     const button=document.querySelector('[data-interior-detail-close]');
     return {screen:[innerWidth,innerHeight],mapWidth:a.width,pad:{x:b.x,y:b.y,bottom:b.bottom,w:b.width},hud:{x:c.x,y:c.y,bottom:c.bottom,w:c.width},overlap:!!(inter(d,b)||inter(d,c)||inter(e,b)||inter(e,c)||inter(b,c)),buttons:[...pad.querySelectorAll('button')].map(hit),details:!!document.querySelector('[data-interior-service-panel],[data-interior-profile-panel]'),close:button?.getClientRects().length?hit(button):null,scroll:[hud.clientWidth,hud.scrollWidth,hud.clientHeight,hud.scrollHeight]};
    });
    console.log('small screen services',name,JSON.stringify(q));assert(!q.overlap,name+' walking actor or pad covered');assert(q.buttons.every(b=>b.hit&&b.w>=29&&b.h>=29),name+' touch centers');
    if(q.details&&q.screen[0]===320){assert(q.hud.w>=q.mapWidth*.88&&q.hud.bottom<=q.pad.y-4,name+' expanded dock position');assert(q.close?.hit&&q.close.h>=29,name+' close details target');assert(q.scroll[0]===q.scroll[1],name+' horizontal HUD overflow')}
   }
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);const panel=p.locator('[data-interior-service-panel]');if(await panel.count())assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1),name+' service panel overflow');if(shots)await p.screenshot({type:'jpeg',quality:86,path:shots+'/'+name+'-'+width+'x'+height+'.jpg'})};
  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  const entry=async(id)=>{
   const [cx,cy]=(await position()).split(',').map(Number),path=await p.evaluate(([x,y,id])=>window.route({x,y},id),[cx,cy,id]);assert(path.length);
   if(id.startsWith('site-'))assert((await p.locator('[data-city-guide] option[value="'+id+'"]').innerText()).includes(' · '));
   await p.locator('[data-city-guide]').selectOption(id);
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
   const door=await position();if(width===320||width===568)await screen('door-'+id);assert(await p.locator('[data-city-enter]').isEnabled());await tap('[data-city-enter]');
   await p.locator('[data-city-interior="'+id+'"]').waitFor();if(id.startsWith('site-'))assert.equal(await p.locator('[data-interior-service-name]').count(),1);assert.equal(await p.locator('[data-city-interior]').getAttribute('data-interior-position'),'58');assert.equal(await p.locator('[data-interior-service]').count(),0);
   await tap('[data-interior-guide]');await p.locator('[data-interior-service]').waitFor();
   return door;
  };
  await p.locator('[data-city-position="0,12"]').waitFor();await screen('gate-'+role);
  const id=await p.evaluate(r=>window.venue(r),role);assert(id);
  const staff=await p.evaluate(id=>window.staff(id),id),door=await entry(id);let finalDoor=door;
  const beforeTalk=await read();await tap('[data-interior-talk]');const talked=await read();
  assert.equal(talked.time,beforeTalk.time+1);assert(talked.friends[staff.id]?.trust>0);assert.equal(await p.locator('[data-interior-service]').count(),1);
  await tap('[data-interior-service]');const panel=p.locator('[data-city-service="'+role+'"]');await panel.waitFor();await screen('staff-'+role);
  if(role==='smith'){
   await tap('[data-exchange-open]');const sample=p.locator('[data-exchange-sample="tonic"]');assert(await sample.isEnabled());
   const b=await read();await tap(sample);const a=await read();assert.equal(a.goods.herb,b.goods.herb-2);assert(a.journey.artisanExchange.tonic);await screen('artisan-sample');
   if(width===320){const same=await read();await p.setViewportSize({width:568,height:320});await screen('workshop-rotated-landscape');assert.deepEqual(await read(),same);await p.setViewportSize({width:320,height:568});await screen('workshop-rotated-portrait');assert.deepEqual(await read(),same);
    await tap('[data-interior-detail-close]');assert.equal(await p.locator('[data-interior-service-panel]').count(),0);await screen('workshop-folded');assert.deepEqual(await read(),same);await tap('[data-interior-service]');await panel.waitFor();await screen('workshop-expanded');}

  }else if(role==='grower'){
   const b=await read();await tap('[data-city-activity="work"]');const a=await read();
   assert.equal(a.counters.jobs,b.counters.jobs+1);assert(a.gold>b.gold);await screen('grower-wage');
  }else if(role==='keeper'){
   const b=await read();const accept=panel.locator('.sa-order button').first();await tap(accept);const a=await read();assert(a.mission);assert.equal(a.gold,b.gold);
   const well=panel.getByRole('button',{name:/Drink from the well/});assert(await well.isEnabled());await tap(well);assert.equal((await read()).frontier.hydration,(await read()).time);await screen('keeper-commission');
   await tap('[data-interior-profile]');const beforeGuide=await read();const ref=p.locator('[data-interior-profile-panel] [data-tourism-broker]');await ref.waitFor();await tap(ref);
   await p.locator('[data-city-position="'+door+'"]').waitFor();assert.equal(await p.locator('[data-city-guide]').inputValue(),'market');assert.deepEqual(await read(),beforeGuide);await screen('keeper-referral');
   finalDoor=await entry('market');await tap('[data-interior-service]');assert.equal(await p.locator('[data-city-service="market"] [data-facility-ledger]').count(),1);
   await tap('[data-interior-profile]');await p.locator('[data-interior-profile-panel] [data-tourism-install]').waitFor();assert.deepEqual(await read(),beforeGuide);await screen('broker-referral');

  }else{
   const b=await read();await tap('[data-city-lesson]');assert.equal(await p.evaluate(()=>window.lessonCalls()),1);assert.deepEqual(await read(),b);
   await tap('[data-city-activity="practice"]');const a=await read();assert(a.time>b.time);await screen('reader-study');
   await p.locator('[data-interior-closed]').waitFor();assert.equal(await p.locator('[data-interior-service-panel]').count(),0);
  }
  await tap('[data-interior-exit]');await p.locator('[data-city-position="'+finalDoor+'"]').waitFor();const saved=await read();await p.evaluate(()=>window.reopen());await p.locator('[data-city-position="0,12"]').waitFor();assert.deepEqual(await read(),saved);
  await p.evaluate(()=>window.legacy());await p.locator('.sa-panel-navigation').waitFor();assert(await p.locator('.sa-panel-navigation button').count()>=4);assert.deepEqual(await read(),saved);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS city physical gate/staff/service/save/legacy',width,height,role);
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
