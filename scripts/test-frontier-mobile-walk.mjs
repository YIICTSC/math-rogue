import {chooseLegacyAutoCombat} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {cityLayout,cityRoute} from './src/mini-games/school-trpg/adventure/cityLayout';
import {cityFacilityService} from './src/mini-games/school-trpg/adventure/cityVenueModel';
import {residentsAt,addressKey,dayAt,townAt} from './src/mini-games/school-trpg/adventure/world';
import {shopOffer,shopPrice} from './src/mini-games/school-trpg/adventure/homeShop';
import {landmarkCell} from './src/mini-games/school-trpg/adventure/landmarks';
import {companionParameters} from './src/mini-games/school-trpg/adventure/party';
import {adventureTransition} from './src/mini-games/school-trpg/adventure/engine';
window.cityPath=(loc,from,id)=>{const map=cityLayout(loc);return cityRoute(map,from,map.sites.find(s=>s.id===id).door)};
window.cityReader=s=>['site-0','site-1','site-2','site-3'].find(id=>cityFacilityService(s,id)==='reader');
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="ENGLISH" onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}','process.env.NODE_ENV':'"production"',global:'globalThis'}});
// Production React, as used by the shipped Vite build, rather than esbuild's development default.
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the full real entry bundle without repeatedly transferring the large JS
// source as a Playwright protocol payload. Each browser context has independent
// localStorage; only static project assets and the two compiled files are served.
const origin='http://127.0.0.1';
// Keep this offline harness self-contained without Playwright's routing API:
// interception disables the browser HTTP cache for every asset in this context.
// The server serves immutable test artifacts for its lifetime only.
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const assetHits=new Map();
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test-journey.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test-journey.js"></script><script>window.mount()</script>');
 if(path==='/test-journey.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test-journey.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
 const type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){
  assetHits.set(path,(assetHits.get(path)??0)+1);
  res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public, max-age=3600'});
  createReadStream(file).pipe(res);return;
 }
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
try{
 const width=320,height=568,context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),errors=[];
 await context.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942'});
 const p=await context.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>console.error('city lesson renderer crash'));
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 const click=async x=>{const l=typeof x==='string'||x instanceof RegExp?button(x):x;await l.scrollIntoViewIfNeeded();await l.tap()};
 const nav=async name=>click(p.locator('.sa-nav').getByRole('button',{name,exact:true}));
 const tab=async name=>click(p.locator('.sa-panel-navigation').getByRole('button',{name,exact:true}));
 const stage=async id=>p.locator('[data-tutorial-stage="'+id+'"]').waitFor();
 const act=async id=>click(p.locator('[data-tutorial-act="'+id+'"]'));
 const move=async d=>click(p.locator('[data-tutorial-move="'+d+'"]'));
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/mobile-walk-'+name+'.jpg',type:'jpeg',quality:85})};
 const geometry=async(stage,kind)=>{
  await p.evaluate(()=>new Promise(resolve=>{let n=0;const frame=()=>++n>=4?resolve():requestAnimationFrame(frame);requestAnimationFrame(frame)}));
  const q=await p.evaluate(kind=>{
   const c={city:['.sa-city-field','.sa-city-map','.sa-city-controls .sa-field-pad','.sa-city-guide','[data-city-hero-face]'],room:['.sa-interior-layout','.sa-interior-map','.sa-interior-pad .sa-field-pad','.sa-interior-actions','[data-interior-hero-face]'],road:['.sa-travel-screen','.sa-map-board','.sa-world-move .sa-field-pad','.sa-travel-actions',null],trail:['.sa-trail-workspace','.sa-trail-map','.sa-trail-movement .sa-field-pad','.sa-trail-action-pane','[data-trail-actor="hero"]']}[kind];
   const el=s=>s&&document.querySelector(s),rect=n=>{if(!n)return null;const b=n.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height}};
   const [layout,map,pad,hud,hero]=c.map(el),a=rect(layout),m=rect(map),d=rect(pad),u=rect(hud);
   // SVG getBoundingClientRect on the hero group includes the invisible
   // off-cell atlas frames. Use the actual clipped viewport in world space.
   let h=rect(hero);if(kind==='trail'&&hero){const clip=hero.querySelector(':scope > svg'),ctm=hero.getScreenCTM();const x=+clip.getAttribute('x'),y=+clip.getAttribute('y'),w=+clip.getAttribute('width'),height=+clip.getAttribute('height'),first=new DOMPoint(x,y).matrixTransform(ctm),last=new DOMPoint(x+w,y+height).matrixTransform(ctm);h={x:first.x,y:first.y,right:last.x,bottom:last.y,w:last.x-first.x,h:last.y-first.y}}
   const active=kind==='room'?rect(document.querySelector('[data-interior-staff=true]')):null;
   const intersects=(x,y)=>x&&y&&x.x<y.right-1&&x.right>y.x+1&&x.y<y.bottom-1&&x.bottom>y.y+1;
   const hit=n=>{const r=rect(n),at=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);return {w:r.w,h:r.h,x:r.x,y:r.y,right:r.right,bottom:r.bottom,hit:!!at&&n.contains(at),disabled:n.disabled}};
   const controls=[...pad.querySelectorAll('button')].map(hit),close=el('[data-interior-detail-close]');
   return {kind,screen:[innerWidth,innerHeight],layout:a,map:m,pad:d,hud:u,hero:h,actor:active,controls,padOverlap:!!intersects(d,u),heroOverlap:!!(intersects(h,d)||intersects(h,u)),actorOverlap:!!(intersects(active,d)||intersects(active,u)),pageOverflow:document.documentElement.scrollWidth>innerWidth+1,detail:!!el('[data-interior-service-panel]'),close:close&&close.getClientRects().length?hit(close):null,scroll:[hud.clientWidth,hud.scrollWidth,hud.clientHeight,hud.scrollHeight]};
  },kind);
  console.log('mobile walk geometry',stage,JSON.stringify(q));
  assert(!q.pageOverflow,stage+' page overflow');assert(!q.padOverlap,stage+' pad HUD overlap');
  assert(q.pad.x<=q.layout.x+17&&q.pad.bottom>=q.layout.bottom-20,stage+' bottom-left pad');
  assert(q.controls.every(b=>b.w>=29&&b.h>=29&&b.hit&&b.x>=0&&b.y>=0&&b.right<=q.screen[0]+1&&b.bottom<=q.screen[1]+1),stage+' control centers');
  if(kind==='city'||kind==='room'||kind==='trail'){assert(!q.heroOverlap,stage+' hero covered');if(kind==='room')assert(!q.actorOverlap,stage+' staff covered')}
  if(kind==='room')assert(q.map.w>=q.screen[0]-2&&q.map.h>=q.screen[1]-2,stage+' interior occupies full screen in either orientation');
  if(kind==='room'&&q.detail&&q.screen[0]===320){assert(q.hud.w>=q.layout.w*.88&&q.hud.bottom<=q.pad.y-4,stage+' wide dock separation');assert(q.close?.hit&&q.close.h>=29,stage+' always reachable details close');assert.equal(q.scroll[0],q.scroll[1],stage+' HUD horizontal scroll')}
  await shot(stage);
  return q;
 };

 await p.goto(url,{waitUntil:'domcontentloaded'});await click('New character');await p.locator('form.sa-create input').first().fill('Mina the student');
 await click('Background');await click('Lantern Envoy');await chooseLegacyAutoCombat(p);await click(p.locator('form.sa-create button[type=submit]'));await stage('walk');
 await move(0);await stage('gather');await act('gather');await stage('meal');await move(2);await act('meal');await stage('combat');await act('combat');await p.locator('[data-quarter-combat]').waitFor();if(await button('Continue to battle').isVisible())await click('Continue to battle');await stage('build');await act('build');await stage('exit');await move(2);await move(2);await act('exit');
 await p.locator('[data-city-at-gate="0"]').waitFor();const start=await save();assert.equal(start.tutorial.stage,'complete');await geometry('arrival-portrait','city');await p.setViewportSize({width:568,height:320});await geometry('arrival-landscape','city');assert.deepEqual(await save(),start);await p.setViewportSize({width,height});console.log('city lesson tutorial complete',start.time,start.gold);
 await nav('Town life');await tab('Home');for(let i=0;i<9&&(await save()).time%24<16;i++)await click(p.locator('[data-town-wait-hour]'));
 const planned=await save();assert.equal(planned.time%24,16);assert.equal(planned.gold,start.gold);await nav('Explore');
 const city=p.locator('[data-city-position]');await city.waitFor();const [x,y]=(await city.getAttribute('data-city-position')).split(',').map(Number),id=await p.evaluate(s=>window.cityReader(s),planned);
 assert(id);const path=await p.evaluate(([loc,x,y,id])=>window.cityPath(loc,{x,y},id),[planned.location,x,y,id]);assert(path.length>1);
 await p.locator('[data-city-guide]').selectOption(id);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await click(p.locator('[data-city-step="'+d+'"]'));await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
 const door=await city.getAttribute('data-city-position');await geometry('reader-door-portrait','city');await click(p.locator('[data-city-enter]'));const room=p.locator('[data-city-interior="'+id+'"]');
 await room.waitFor();assert.equal(await room.getAttribute('data-interior-position'),'58');await click(p.locator('[data-interior-guide]'));await p.locator('[data-interior-service]').waitFor();await click(p.locator('[data-interior-talk]'));await click(p.locator('[data-interior-service]'));
 await p.locator('[data-city-service="reader"]').waitFor();const position=await room.getAttribute('data-interior-position');
 await geometry('reader-counter-portrait','room');const rotateSave=await save();
 await p.setViewportSize({width:568,height:320});await geometry('reader-counter-landscape','room');assert.deepEqual(await save(),rotateSave);assert.equal(await room.getAttribute('data-interior-position'),position);
 await p.setViewportSize({width,height});await geometry('reader-counter-return-portrait','room');assert.deepEqual(await save(),rotateSave);
 await click(p.locator('[data-interior-detail-close]'));assert.equal(await p.locator('[data-interior-service-panel]').count(),0);await geometry('reader-counter-folded','room');await click(p.locator('[data-interior-service]'));await geometry('reader-counter-reopen','room');assert.deepEqual(await save(),rotateSave);
 console.log('city lesson actual counter',door,position);await shot('counter');const before=await save();
 await click(p.locator('[data-city-lesson]'));const challenge=p.locator('[data-adventure-problem] .main-challenge-screen');await challenge.locator('.basic-challenge-question h3').waitFor();
 assert.equal(await room.isVisible(),false);assert.equal(await p.locator('.sa-main').getAttribute('inert'),'');
 await p.keyboard.press('ArrowDown');assert.equal(await room.getAttribute('data-interior-position'),position);await p.keyboard.press('ArrowUp');assert.equal(await room.getAttribute('data-interior-position'),position);assert.deepEqual(await save(),before);
 const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await board.isVisible())await click(board.locator('button[data-gamepad-back]').first());
 const prompt=await challenge.locator('.basic-challenge-question h3').innerText(),sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);await shot('question');await click(challenge.locator('.basic-challenge-options').getByRole('button',{name:String(+sum[1]+ +sum[2]),exact:true}));
 await challenge.waitFor({state:'hidden'});await room.waitFor();assert.equal(await room.getAttribute('data-interior-position'),position);assert.equal(await p.locator('[data-city-lesson]').isDisabled(),true);const result=await save();assert.equal(result.counters.lessons,before.counters.lessons+1);assert.equal(result.time,before.time+1);assert.equal(result.inspirationLessonDay,Math.floor(before.time/24)+1);assert.equal(result.gold,before.gold);await shot('returned');
 await click(p.locator('[data-interior-exit]'));await p.locator('[data-city-position="'+door+'"]').waitFor();
 assert.deepEqual(await save(),result);
 await nav('Map');await p.locator('[data-road-step]').first().waitFor();await geometry('road-portrait','road');
 await p.setViewportSize({width:568,height:320});await geometry('road-landscape','road');assert.deepEqual(await save(),result);
 const road=p.locator('[data-road-step]:not(:disabled)').first();const roadDir=await road.getAttribute('data-road-step');await click(road);await p.waitForFunction(({key,loc})=>JSON.stringify(JSON.parse(localStorage.getItem(key)).slots[0].location)!==JSON.stringify(loc),{key:KEY,loc:result.location});
 const travelled=await save();assert.notDeepEqual(travelled.location,result.location);
 const trail=p.locator('[data-trail]');if(!await trail.isVisible()){await nav('Map');await click(p.locator('[data-enter-trail]'))}
 await trail.waitFor();await geometry('trail-landscape','trail');await p.setViewportSize({width,height});await geometry('trail-portrait','trail');
 const cell=await trail.getAttribute('data-trail'),step=p.locator('[data-trail-move]:not(:disabled)').first();const stepDir=await step.getAttribute('data-trail-move');await click(step);await p.waitForFunction(cell=>document.querySelector('[data-trail]')?.getAttribute('data-trail')!==cell,cell);await geometry('trail-moved','trail');assert.deepEqual(await save(),travelled);
 const details=p.locator('[data-trail-details-toggle]');const target=await details.evaluate(n=>{const b=n.getBoundingClientRect();return {w:b.width,h:b.height,hit:n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}});assert(target.w>=100&&target.h>=29&&target.hit,'narrow full-width activities');
 const movedCell=await trail.getAttribute('data-trail');await click(details);assert.equal(await details.getAttribute('aria-expanded'),'true');await shot('trail-activities');await click(details);assert.equal(await details.getAttribute('aria-expanded'),'false');assert.equal(await trail.getAttribute('data-trail'),movedCell);assert.deepEqual(await save(),travelled);await geometry('trail-restored','trail');
 assert.deepEqual(errors,[]);await context.close();console.log('PASS actual narrow touch city/room/lesson/rotation/road/trail',JSON.stringify({door,position,timeBefore:before.time,timeAfter:result.time,lessons:result.counters.lessons,inspiration:result.inspiration}));
}finally{await browser.close();await new Promise(r=>server.close(r));}
