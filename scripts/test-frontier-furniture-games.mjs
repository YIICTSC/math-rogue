import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

process.env.VITE_WEB_PERFORMANCE_MODE='true';
const fixture='.frontier-furniture-fixture-'+process.pid+'.tsx',dir='./src/mini-games/school-trpg/adventure';
let server,browser,cache;
try {
 cache=await fs.mkdtemp(path.join(os.tmpdir(),'frontier-furniture-vite-'));
 await fs.writeFile(fixture,`
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
 import {startAdventure,defaultCharacter} from '${dir}/state';
 import {saveAdventure,loadAdventures} from '${dir}/save';
 import {cityLayout,cityRoute,cityEntryGate} from '${dir}/cityLayout';
 import {ACADEMY_WORLD,addressKey,townAt} from '${dir}/world';
 import {GAME_LABELS} from './src/mini-games/gakuro-craft/partyGames';
 import {gameKind} from './src/mini-games/gakuro-craft/homeGames';
 import {trans} from './src/utils/textUtils';
 import {FRONTIER_FURNITURE_GAMES} from '${dir}/frontierRecreationCatalog';
 import {audioService} from './src/services/audioService';
 import './src/mini-games/gakuro-craft/craft.css';
 const q=new URLSearchParams(location.search),x=Number(q.get('x')),y=Number(q.get('y'));
 const s=startAdventure({...defaultCharacter(),name:'Playtester',portrait:'f1',deathRule:'return-town'},'furniture-field');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=8;
 if(saveAdventure(s,null)!=='saved')throw Error('Fixture save rejected');
 const map=cityLayout(s.location);
 window.route=cityRoute(map,cityEntryGate(0),map.sites.find(site=>site.id==='square').door);
 window.biome=townAt(s.location).biome;window.regionGames=FRONTIER_FURNITURE_GAMES;const language=q.get('lang')||'JAPANESE';window.expectedNames=FRONTIER_FURNITURE_GAMES[window.biome].games.map(kind=>trans(GAME_LABELS[kind],language));
 window.activeKinds=Object.keys(GAME_LABELS).filter(gameKind);
 window.audio=audioService;for(const event of ['pointerdown','touchend','keydown'])window.addEventListener(event,()=>void audioService.unlockAudio(),{capture:true});window.readSave=()=>JSON.stringify(loadAdventures()[0]);
 createRoot(document.getElementById('root')).render(<SchoolTrpgEntry languageMode={language} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
 `);
 server=await createServer({configFile:false,cacheDir:cache,esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'frontier-furniture-test',configureServer(s){
  s.middlewares.use('/__frontier-furniture',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.url,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root" style="width:100%;height:100dvh"></div><script type="module" src="/'+fixture+'"></script>'))});
  // Use another authorized local checkout's actual original assets only when
  // testing with a sparse checkout. Formal CI runs with normal public files.
  if(process.env.FRONTIER_PUBLIC_FALLBACK)s.middlewares.use(async(req,res,next)=>{
   const name=new URL(req.url,'http://localhost').pathname.slice(1),file=path.resolve(process.env.FRONTIER_PUBLIC_FALLBACK,name);
   if(!(name.startsWith('sprites/frontier-')||name.startsWith('sprites/school-adventure/'))||!file.startsWith(path.resolve(process.env.FRONTIER_PUBLIC_FALLBACK)+'/')||existsSync(path.join('public',name))||!existsSync(file))return next();
   res.setHeader('Content-Type',file.endsWith('.webp')?'image/webp':'image/png');res.end(await fs.readFile(file));
  });
 }}],logLevel:'error'});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const guideOnly=process.env.GUIDE_ONLY==='1';
 const locations=[['academy',0,0],['grove',-1,0],['coast',1,0],['alpine',0,-1],['ember',0,1],['sky',1,-1]];
 const cases=guideOnly?locations.flatMap(([biome,x,y],i)=>['JAPANESE','ENGLISH','HIRAGANA'].map((language,j)=>[biome,x,y,...[[320,568,true],[568,320,true],[1200,850,false]][(i+j)%3],language])):[['academy',0,0,960,640,false],['grove',-1,0,960,640,false],['coast',1,0,844,390,true],['alpine',0,-1,960,640,false],['ember',0,1,844,390,true],['sky',1,-1,390,844,true],['alpine',0,-1,390,844,true]];
 const all=new Set;let guideCases=0;
 for(const [biome,x,y,width,height,touch,language='JAPANESE'] of cases.filter(c=>(!process.env.REGION||c[0]===process.env.REGION)&&(!process.env.LANGUAGE||c[6]===process.env.LANGUAGE))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__frontier-furniture?x='+x+'&y='+y+'&lang='+language,{waitUntil:'commit'});
  await page.locator('[data-frontier-screen="title"]').waitFor();
  await page.evaluate(()=>window.audio.setBgmMode('OLD'));
  await page.getByRole('button',{name:/続きから|つづきから|Continue/}).first().click();
  await page.locator('[data-city-position="0,12"]').waitFor();
  assert.equal(await page.evaluate(()=>window.biome),biome);
  assert.equal(await page.locator('[data-city-furniture-enter]').count(),0);
  const guide=page.locator('[data-city-guide]'),square=guide.locator('option[value=square]');
  const expectedNames=await page.evaluate(()=>window.expectedNames),option=await square.innerText(),proper=await square.getAttribute('data-city-guide-place');
  const expectedSummary=expectedNames.map((name,index)=>biome==='alpine'&&index===0?'FROSTLINE ('+name+')':name).join(' / ');
  assert.equal(expectedNames.length,2);assert(expectedNames.every(name=>option.includes(name)),option);
  if(biome==='alpine')assert.match(option,/FROSTLINE/);
  assert.equal(await page.locator('[data-city-map-label=square]').textContent(),proper,'map label remains proper place name only');
  assert.equal(await page.locator('[data-city-guide-games]').count(),0);
  const route=await page.evaluate(()=>window.route);
  await guide.selectOption('square');
  const summary=page.locator('[data-city-guide-games]');
  assert.equal(await summary.innerText(),expectedSummary);
  assert.equal(Number(await page.locator('[data-city-route]').getAttribute('data-city-route')),route.length-1);
  const fit=()=>page.evaluate(()=>{const g=document.querySelector('.sa-city-guide'),s=document.querySelector('[data-city-guide-games]'),r=g.getBoundingClientRect(),f=document.querySelector('.sa-city-field').getBoundingClientRect();return {horizontal:g.scrollWidth<=g.clientWidth+2,summary:s.scrollWidth<=s.clientWidth+2,field:r.left>=f.left-1&&r.right<=f.right+1&&r.top>=f.top-1&&r.bottom<=f.bottom+1,body:document.documentElement.scrollWidth<=innerWidth+1};});
  const bounds=await fit();assert.deepEqual(bounds,{horizontal:true,summary:true,field:true,body:true});
  if(guideOnly&&process.env.QA_OUTPUT){await fs.mkdir(process.env.QA_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.QA_OUTPUT,'guide-'+biome+'-'+language+'-'+width+'.jpg'),type:'jpeg',quality:88});}
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],dx=b.x-a.x,dy=b.y-a.y,d=dy<0?0:dx>0?1:dy>0?2:3;
   if(touch)await page.locator('[data-city-step="'+d+'"]').tap();else await page.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);
   await page.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();
  }
  const save=await page.evaluate(()=>window.readSave()),position=await page.locator('[data-city-position]').getAttribute('data-city-position');
  await page.locator('[data-city-furniture-enter]').waitFor();
  assert.equal(await page.locator('[data-city-furniture-marker]').count(),1);
  const root=page.locator('[data-frontier-furniture-room]');
  if(process.env.QA_OUTPUT&&biome==='alpine'){await fs.mkdir(process.env.QA_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.QA_OUTPUT,'alpine-entry-'+width+'.jpg'),type:'jpeg',quality:90});}
  const games=await page.evaluate(b=>window.regionGames[b].games,biome);
  assert.equal(await summary.innerText(),expectedSummary);
  assert.equal(Number(await page.locator('[data-city-route]').getAttribute('data-city-route')),0);
  if(guideOnly){
   await page.locator('[data-city-furniture-enter]').click();await root.waitFor();
   const labels=await root.locator('.gc-party-lobby button b').allTextContents();
   assert.equal(labels.length,2);assert(expectedNames.every((name,index)=>labels[index].includes(name)),JSON.stringify(labels));
   await root.locator('[data-frontier-furniture-close]').click();await root.waitFor({state:'detached'});
   assert.equal(await page.locator('[data-city-position]').getAttribute('data-city-position'),position);
   assert.equal(await page.evaluate(()=>window.readSave()),save);
   assert.equal(await summary.innerText(),expectedSummary);assert.deepEqual(errors,[]);
   console.log('PASS guide',biome,language,width,height,expectedSummary);guideCases++;await page.close();continue;
  }
  for(const kind of games){
   await page.locator('[data-city-furniture-enter]').click();
   await root.waitFor();
   assert.equal(await page.locator('.sa-app').getAttribute('inert'),'');
   assert.equal(await root.locator('.gc-party-lobby button').count(),2);
   await root.locator('.gc-party-lobby button').filter({has:page.locator('img[src*="/'+kind+'.webp"]')}).click();
   await page.locator('[data-frontier-furniture-kind="'+kind+'"][data-frontier-furniture-phase="lobby"]').waitFor();
   const game=page.locator('.gc-furniture-viewport');
   await game.waitFor();
   if(kind==='snowboard'){await game.locator('.snow-actions button').first().click();await game.locator('.snow-dash').waitFor();}
   else if(kind==='skyadventure')await game.getByRole('button',{name:'ゲーム開始',exact:true}).click();
   else if(kind==='coindozer')await game.locator('.gc-coin-primary').click();
   else if(kind==='rhythm'){await game.getByRole('button',{name:'準備する',exact:true}).click();await game.getByRole('button',{name:'演奏を開始',exact:true}).click();}
   else await game.locator('.gc-game-start').click();
   await page.locator('[data-frontier-furniture-phase="playing"]').waitFor();
   all.add(kind);console.log('START',biome,kind,width,height);
   if(kind==='snowboard'){
    await page.waitForTimeout(500);console.log('BGM',await page.evaluate(()=>({kind:window.audio.getCurrentBgmType(),mode:window.audio.getBgmMode(),audio:window.audio.currentHtmlAudio?.src,time:window.audio.currentHtmlAudio?.currentTime,paused:window.audio.currentHtmlAudio?.paused})));await page.waitForFunction(()=>window.audio.getCurrentBgmType()==='paper_plane_vacation'&&window.audio.currentHtmlAudio?.currentTime>0,{},{timeout:15000});
    if(touch){await game.locator('.snow-left').tap();await game.locator('.snow-jump').tap();}else{await page.keyboard.press('ArrowLeft');await page.keyboard.press('Space');}
    await page.waitForTimeout(1300);
    assert.match(await game.locator('.snow-distance b').innerText(),/^[1-9][0-9]* \/ 1920 m/);
    if(process.env.QA_OUTPUT)await page.screenshot({path:path.join(process.env.QA_OUTPUT,'frostline-'+width+'.jpg'),type:'jpeg',quality:90});
    await game.locator('.snow-dash button').click();await game.getByText('PAUSE',{exact:true}).waitFor();await game.locator('.snow-actions button').last().click();
   }else{
    // Existing controls receive real user input; no simulation or state writes.
    if(kind==='reversi')await game.locator('.reversi button:not(:disabled)').first().click();
    if(kind==='connectfour')await game.locator('.gc-party-columns button').first().click();
    if(kind==='memory')await game.locator('.gc-memory-board button').first().click();
    if(kind==='race')await game.locator('.gc-party-action button,button.gc-party-action').first().click();
    if(kind==='arcade')await page.keyboard.press('ArrowRight');
    if(kind==='reaction')await game.locator('.gc-reaction-buttons button').first().click();
    if(kind==='darts')await game.locator('.gc-darts-board').click();
    if(kind==='billiards'){await game.locator('.gc-sports-view.pool').waitFor();const toggle=game.getByRole('button',{name:'2D表示',exact:true});if(await toggle.count())await toggle.click();await game.locator('.gc-pool-table').waitFor();}
    if(kind==='coindozer')await game.locator('.gc-coin-primary').click();
    if(kind==='skyadventure'){await game.locator('.sky-hud').waitFor();await page.keyboard.press('Space');}
    if(kind==='rhythm'){await game.locator('.rpg-rhythm-stage').waitFor();}
    await page.keyboard.press('Escape');
   }
   await root.waitFor({state:'detached'});await game.waitFor({state:'detached'});
   assert.equal(await page.locator('.sa-app').getAttribute('inert'),null);
   assert.equal(await page.locator('[data-city-position]').getAttribute('data-city-position'),position);
   assert.equal(await page.evaluate(()=>window.readSave()),save,'Frontier save including position-independent time and inventory unchanged');
   await page.waitForFunction(()=>window.audio.getCurrentBgmType()==='map'&&window.audio.currentHtmlAudio?.src.includes('/map.ogg'));
   assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
   console.log('PASS',biome,kind,width,height);
  }
  assert.equal(errors.length,0,errors.join('\n'));
  if(!process.env.REGION){const kinds=await page.evaluate(()=>window.activeKinds);assert.equal(kinds.length,12);}
  await page.close();
 }
 if(!process.env.REGION&&!process.env.LANGUAGE){if(guideOnly)assert.equal(guideCases,18);else assert.equal(all.size,12);}
}finally{await browser?.close();await server?.close();await fs.rm(fixture,{force:true});if(cache)await fs.rm(cache,{force:true,recursive:true});}
