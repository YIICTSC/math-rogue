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
import {fieldFloor,pathsFrom,pathTo} from './src/mini-games/school-trpg/adventure/frontierWorld';
import {neighbor} from './src/mini-games/school-trpg/adventure/world';
window.cityPath=(loc,from,id)=>{const map=cityLayout(loc);return cityRoute(map,from,map.sites.find(s=>s.id===id).door)};
window.cityReader=s=>['site-0','site-1','site-2','site-3'].find(id=>cityFacilityService(s,id)==='reader');
window.delveRoute=s=>{const f=fieldFloor(s),target=Object.keys(f.features).filter(i=>f.features[i]==='pack').map(Number);for(const allowHazard of [false,true]){const p=pathsFrom(s.delve.cell,i=>f.open.has(i)&&(allowHazard||!['runes','trap'].includes(f.features[i])||i===s.delve.cell));const route=target.map(i=>[i,pathTo(p,s.delve.cell,i)]).filter(([i,path])=>path.at(-1)===i).sort((a,b)=>a[1].length-b[1].length)[0]?.[1];if(route)return route;}return [];};
window.delveHazard=s=>['runes','trap'].includes(fieldFloor(s).features[s.delve.cell]);
window.delveDirection=(a,b)=>[0,1,2,3].find(d=>neighbor(a,d)===b);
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
const assetHits=new Map(),missingFrontier=new Set();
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
 if(path.startsWith('/sprites/frontier-quarter/'))missingFrontier.add(path);res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
try{
 const width=320,height=568,context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'no-preference'}),errors=[];
 await context.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942'});
 const p=await context.newPage();if(process.env.CPU_THROTTLE){const cdp=await context.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_THROTTLE)});}p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>console.error('city lesson renderer crash'));
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 const click=async x=>{const l=typeof x==='string'||x instanceof RegExp?button(x):x;await l.scrollIntoViewIfNeeded();await l.tap()};
 const nav=async name=>click(p.locator('.sa-nav').getByRole('button',{name,exact:true}));
 const tab=async name=>click(p.locator('.sa-panel-navigation').getByRole('button',{name,exact:true}));
 const stage=async id=>p.locator('[data-tutorial-stage="'+id+'"]').waitFor();
 const act=async id=>click(p.locator('[data-tutorial-act="'+id+'"]'));
 const move=async d=>click(p.locator('[data-tutorial-move="'+d+'"]'));
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:85})};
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
  await shot(stage);
  console.log('geometry',stage,JSON.stringify(q));
  assert(!q.pageOverflow,stage+' page overflow');assert(!q.padOverlap,stage+' pad HUD overlap');
  assert(q.pad.x<=q.layout.x+17&&q.pad.bottom>=q.layout.bottom-20,stage+' bottom-left pad');
  assert(q.controls.every(b=>b.w>=29&&b.h>=29&&b.hit&&b.x>=0&&b.y>=0&&b.right<=q.screen[0]+1&&b.bottom<=q.screen[1]+1),stage+' control centers');
  if(kind==='city'||kind==='room'||kind==='trail'){assert(!q.heroOverlap,stage+' hero covered');if(kind==='room')assert(!q.actorOverlap,stage+' staff covered')}
  if(kind==='room'&&q.detail&&q.screen[0]===320){assert(q.hud.w>=q.layout.w*.88&&q.hud.bottom<=q.pad.y-4,stage+' wide dock separation');assert(q.close?.hit&&q.close.h>=29,stage+' always reachable details close');assert.equal(q.scroll[0],q.scroll[1],stage+' HUD horizontal scroll')}
  return q;
 };


 // Input-to-next-painted-commit is a browser-side upper estimate. It is
 // measured from the genuine captured keydown/click to the first RAF after
 // the expected DOM/state mutation, not from the Playwright RPC wall clock.
 const metrics=[];
 async function profile(label,locator,method,expected){
  await p.evaluate(({expected,key})=>{
   window.perfProbe?.stop?.();const records=[],gaps=[];let eventAt=null,commitAt=null,paintAt=null,raf=0,last=null;
   const state=()=>JSON.parse(localStorage.getItem(key))?.slots?.[0];
   const matches=()=>{const n=document.querySelector(expected.selector);if(!n)return false;if(expected.attribute)return n.getAttribute(expected.attribute)===expected.value;if(expected.cell!==undefined)return state()?.delve?.cell===expected.cell;return true};
   const onInput=e=>{if(eventAt===null)eventAt=performance.now()};document.addEventListener('keydown',onInput,true);document.addEventListener('click',onInput,true);
   const observer=new MutationObserver(()=>{if(eventAt!==null&&commitAt===null&&matches())commitAt=performance.now()});observer.observe(document.body,{subtree:true,attributes:true,childList:true});
   const sample=t=>{if(last!==null)gaps.push(t-last);last=t;if(commitAt!==null&&paintAt===null)paintAt=performance.now();if(eventAt!==null&&commitAt===null&&matches())commitAt=performance.now();raf=requestAnimationFrame(sample)};raf=requestAnimationFrame(sample);
   window.perfProbe={read:()=>({eventAt,commitAt,paintAt,gaps}),stop:()=>{observer.disconnect();cancelAnimationFrame(raf);document.removeEventListener('keydown',onInput,true);document.removeEventListener('click',onInput,true)}};
  },{expected,key:KEY});
  if(method==='key'){await p.locator('body').focus();await p.keyboard.press(locator);}else{await locator.scrollIntoViewIfNeeded();if(method==='tap')await locator.tap();else await locator.click();}
  await p.waitForFunction(()=>window.perfProbe.read().paintAt!==null);
  await p.waitForTimeout(400);
  const record=await p.evaluate(()=>{const r=window.perfProbe.read();window.perfProbe.stop();return r;});
  assert(record.eventAt!==null&&record.commitAt!==null&&record.paintAt!==null&&record.paintAt>=record.commitAt&&record.commitAt>=record.eventAt,label+' timed real event');metrics.push({label,method,view:[p.viewportSize().width,p.viewportSize().height],commitMs:Math.max(0,record.commitAt-record.eventAt),paintMs:Math.max(0,record.paintAt-record.eventAt),gaps:record.gaps});console.log('input',label,method,metrics.at(-1).commitMs.toFixed(1),metrics.at(-1).paintMs.toFixed(1),JSON.stringify({frames:record.gaps.length,gapsOver50:record.gaps.filter(t=>t>50).length,frameMedian:record.gaps.slice().sort((a,b)=>a-b)[Math.floor(record.gaps.length/2)]}));
 }
 const report=()=>{const percentile=(v,q)=>v.slice().sort((a,b)=>a-b)[Math.min(v.length-1,Math.floor(v.length*q))];const summarized=metrics.map(({gaps,...m})=>({...m,frames:gaps.length,frameP50:percentile(gaps,.5),frameP95:percentile(gaps,.95),gapsOver50:gaps.filter(t=>t>50).length}));console.log('W71 profile',JSON.stringify({cpu:Number(process.env.CPU_THROTTLE||1),metrics:summarized,assetHits:assetHits.size,missingFrontier:[...missingFrontier]}));assert.deepEqual([...missingFrontier],[],'runtime Frontier image request misses');};
 const arrows=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'],moves=['Move north','Move east','Move south','Move west'];
 const dims=[[320,568],[390,844],[568,320],[844,390]];
 const dimName=([w,h])=>w+'x'+h;
 async function resizeAll(label,kind){const before=await save(),attrs={city:['[data-city-position]','data-city-position'],room:['[data-interior-position]','data-interior-position']}[kind],localPosition=attrs?await p.locator(attrs[0]).getAttribute(attrs[1]):null;
  for(const size of dims){await p.setViewportSize({width:size[0],height:size[1]});if(kind==='city'||kind==='room')await geometry(label+'-'+dimName(size),kind);else await dungeonGeometry(label+'-'+dimName(size),kind);assert.deepEqual(await save(),before,'resize does not alter game state');if(attrs)assert.equal(await p.locator(attrs[0]).getAttribute(attrs[1]),localPosition,'resize preserves scene position');}
 }
 async function dungeonGeometry(label,kind){
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const g=await p.evaluate(kind=>{
   const rect=n=>{if(!n)return null;const b=n.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height}};
   const root=document.querySelector('.sa-delve'),map=root.querySelector('.sa-delve-view'),pad=root.querySelector(kind==='delve'?'.sa-dpad':'[data-field-pad=tactical-move]'),hud=root.querySelector('.sa-delve-actions'),battle=root.querySelector('[data-quarter-combat]');
   const hit=n=>{const r=rect(n),q=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);return {...r,hit:!!q&&n.contains(q),disabled:n.disabled}};
   const controls=[...(kind==='delve'?pad.querySelectorAll('button'):hud.querySelectorAll('.sa-tactical-moves button'))].filter(n=>n.getClientRects().length).map(hit);const moveControls=pad?[...pad.querySelectorAll('button')].map(hit):[];
   const overlap=(a,b)=>a&&b&&a.x<b.right-1&&a.right>b.x+1&&a.y<b.bottom-1&&a.bottom>b.y+1;
   const r=rect(root),p=rect(pad),m=rect(map),h=rect(hud);
   return {kind,screen:[innerWidth,innerHeight],root:r,map:m,pad:p,hud:h,battle:rect(battle),controls,moveControls,overlap:!!overlap(p,h),overflow:document.documentElement.scrollWidth>innerWidth+1||root.scrollWidth>root.clientWidth+1,tiles:root.querySelectorAll('[data-quarter-passage],[data-tile],svg[data-region]').length};
  },kind);await shot(label);console.log('dungeon geometry',label,JSON.stringify(g));assert(!g.overflow,label+' no horizontal overflow');assert(g.tiles>0,label+' actual floor evidence');assert(g.map.w>=g.root.w*(kind==='battle'&&g.screen[0]>g.screen[1]?.45:.88),label+' board width');
  if(kind==='delve'){assert(g.pad&&g.pad.x<=g.root.x+18&&g.pad.bottom>=g.root.bottom-20,label+' bottom-left pad');assert(!g.overlap,label+' pad HUD overlap');assert(g.controls.every(x=>x.w>=29&&x.h>=29&&x.hit),label+' reachable pad');}
  else {assert(g.battle&&g.controls.some(x=>!x.disabled)&&g.controls.filter(x=>!x.disabled).every(x=>x.w>=29&&x.h>=29&&x.hit),label+' reachable battle commands');assert(g.pad&&g.pad.x<=g.root.x+18&&g.pad.bottom>=g.root.bottom-45,label+' tactical bottom-left pad');const minimum=g.screen[0]>g.screen[1]?28:29;assert(g.moveControls.every(x=>x.w>=minimum&&x.h>=minimum&&x.hit),label+' reachable tactical directions');}
 }
 await p.goto(url,{waitUntil:'domcontentloaded'});await click('New character');await p.locator('form.sa-create input').first().fill('Mina the student');
 await click('Background');await click('Lantern Envoy');await chooseLegacyAutoCombat(p);await click(p.locator('form.sa-create button[type=submit]'));await stage('walk');
 await move(0);await stage('gather');await act('gather');await stage('meal');await move(2);await act('meal');await stage('combat');await act('combat');await p.locator('[data-quarter-combat]').waitFor();if(await button('Continue to battle').isVisible())await click('Continue to battle');await stage('build');await act('build');await stage('exit');await move(2);await move(2);await act('exit');
 await p.locator('[data-city-at-gate="0"]').waitFor();const start=await save();assert.equal(start.tutorial.stage,'complete');await resizeAll('arrival','city');
 await nav('Town life');await tab('Home');for(let i=0;i<9&&(await save()).time%24<16;i++)await click(p.locator('[data-town-wait-hour]'));const planned=await save();assert.equal(planned.time%24,16);await nav('Explore');
 const city=p.locator('[data-city-position]');await city.waitFor();const [x,y]=(await city.getAttribute('data-city-position')).split(',').map(Number),id=await p.evaluate(s=>window.cityReader(s),planned);
 const path=await p.evaluate(([loc,x,y,id])=>window.cityPath(loc,{x,y},id),[planned.location,x,y,id]);assert(path.length>1);await p.locator('[data-city-guide]').selectOption(id);await p.locator('body').focus();
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;const size=dims[(i-1)%4];await p.setViewportSize({width:size[0],height:size[1]});const method=i%3===1?'tap':i%3===2?'key':'click';await profile('city-step-'+i,method==='key'?arrows[d]:p.locator('[data-city-step="'+d+'"]'),method,{selector:'[data-city-position]',attribute:'data-city-position',value:b.x+','+b.y});assert.equal(await city.getAttribute('data-city-position'),b.x+','+b.y);assert.equal(await p.locator('[data-city-hero-face]').getAttribute('data-city-hero-face'),String(d));}
 const door=await city.getAttribute('data-city-position');await resizeAll('store-door','city');if(process.env.PROFILE_CITY_ONLY!=='1'){await profile('enter-store',p.locator('[data-city-enter]'),'tap',{selector:'[data-city-interior="'+id+'"]'});const room=p.locator('[data-city-interior="'+id+'"]');await room.waitFor();await resizeAll('store-entry','room');
 await click(p.locator('[data-interior-guide]'));await p.locator('[data-interior-service]').waitFor();await click(p.locator('[data-interior-talk]'));await click(p.locator('[data-interior-service]'));await p.locator('[data-city-service="reader"]').waitFor();await resizeAll('store-counter','room');
 const before=await save();await p.setViewportSize({width:320,height:568});await click(p.locator('[data-interior-detail-close]'));await click(p.locator('[data-interior-exit]'));await p.locator('[data-city-position="'+door+'"]').waitFor();assert.deepEqual(await save(),before);
 await nav('Journal');await click('Field guide');await click('Camp and rules');await p.getByRole('checkbox',{name:'Manual tactical combat'}).check();await nav('Explore');await click('Town activities');await click(/^Enter the ruins/);
 await p.locator('.sa-delve[data-mode="explore"]').waitFor();await resizeAll('dungeon-entry','delve');const entry=await save();let route=await p.evaluate(s=>window.delveRoute(s),entry);console.log('natural pack route',route);assert(route.length>0);
 for(let i=0;i<route.length;i++){
  let old=await save();if(old.delve?.encounter)break;
  if(await p.evaluate(s=>window.delveHazard(s),old)){await click('Explore options');const force=button('Force through');if(await force.isVisible())await click(force);const close=p.locator('dialog[open]').getByRole('button',{name:'Close',exact:true});if(await close.isVisible())await click(close);old=await save();if(old.delve?.encounter)break;}
  const to=route[i],d=await p.evaluate(([a,b])=>window.delveDirection(a,b),[old.delve.cell,to]);if(d===undefined)continue;
  const size=dims[i%4];await p.setViewportSize({width:size[0],height:size[1]});const method=i%2?'key':'tap';await profile('dungeon-step-'+i,method==='key'?arrows[d]:button(moves[d]),method,{selector:'.sa-delve',cell:to});assert.equal((await save()).delve.cell,to);
  if(await button('Confront').isVisible())break;
 }
 if(!(await save()).delve?.encounter){await button('Confront').waitFor();await profile('confront',button('Confront'),'tap',{selector:'[data-quarter-combat="tactical"]'});}else await p.locator('[data-quarter-combat="tactical"]').waitFor();if(await button('Continue to battle').isVisible())await click('Continue to battle');await resizeAll('battle-start','battle');
 const combat=await save();let turn=0;for(;turn<24&&(await save()).delve?.encounter;turn++){await p.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));const b=await save(),enemy=b.delve.encounter.enemies.findIndex(x=>x.hp>0);assert(enemy>=0);
  const strike=button('Strike'),spell=button('Starlight');if(await strike.isEnabled())await strike.tap();else if(await spell.isEnabled())await spell.tap();else{const tiles=await p.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=b.delve.encounter.tactics.cells[enemy],dist=(a,c)=>Math.abs(a%9-c%9)+Math.abs(Math.floor(a/9)-Math.floor(c/9));tiles.sort((a,c)=>Number(a.risk)-Number(c.risk)||dist(a.id,foe)-dist(c.id,foe));if(tiles.length&&dist(tiles[0].id,foe)<dist(b.delve.cell,foe))await p.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').tap();else await button('Guard and counter').tap();}
 }
 await p.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));const done=await save();assert(!done.delve?.encounter,'actual combat completes');assert(done.counters.combats>combat.counters.combats,'actual victory');await p.locator('.sa-delve[data-mode="explore"] .sa-dpad').waitFor();await resizeAll('dungeon-after-battle','delve');await profile('return-town',button('Return to town'),'tap',{selector:'[data-city-field],.sa-main:not(:has(.sa-delve))'});assert.equal((await save()).delve,null);
 await nav('Town life');await tab('Home');for(let i=0;i<24&&(await save()).time%24<19;i++)await click(p.locator('[data-town-wait-hour]'));await nav('Explore');await resizeAll('return-evening','city');
 }
 report();assert.deepEqual(errors,[]);await context.close();
}finally{await browser.close();await new Promise(r=>server.close(r));}
