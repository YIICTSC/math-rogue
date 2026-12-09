import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'survivor-ranking-'));
await mkdir(output,{recursive:true});
const path='/survivor-ranking-proof',entry='/__survivor_ranking_fixture.tsx';
const fixture=`import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolyardSurvivorScreen from '/src/components/SchoolyardSurvivorScreen';
import {onlineRankingService} from '/src/services/onlineRankingService';
import {MINI_GAME_RANKING_CHANGED} from '/src/services/miniGameRankingRecords';
import '/src/mini-games/schoolyard-survivor/survivor.css';
localStorage.setItem('learning_rogue_online_ranking_api_v1',location.origin);
const query=new URLSearchParams(location.search);
if(!query.has('guest'))localStorage.setItem('learning_rogue_online_ranking_profile_v1',JSON.stringify({id:'local-fixture',token:'not-a-production-token',publicCode:'LOCAL',displayName:'Ranking fixture',registeredAt:'2025-01-01T00:00:00Z'}));
else localStorage.removeItem('learning_rogue_online_ranking_profile_v1');
window.addEventListener(MINI_GAME_RANKING_CHANGED,()=>onlineRankingService.markSnapshotsDirty());
window.addEventListener('online',()=>{void onlineRankingService.syncDirtySnapshots();});
window.__ranking=onlineRankingService;
createRoot(document.getElementById('root')).render(<SchoolyardSurvivorScreen onBack={()=>{}} debugPreview={query.has('preview')?'GAME_OVER':undefined}/>);`;
const server=await createServer({configFile:false,cacheDir:join(output,'vite'),appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'survivor-real-endings',enforce:'pre',configureServer(s){s.middlewares.use(path,(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}#root{position:fixed;inset:0}</style><div id="root"></div><script type="module" src="'+entry+'"></script>');});},
 resolveId(id){if(id===entry)return id;},load(id){if(id===entry)return fixture;},
 transform(source,id){if(!id.endsWith('/SchoolyardSurvivorScreen.tsx'))return;return source.replace(/\r\n/g,"\n").replace(
   '    return (\n        <div data-gamepad-survivor-live=',
   '    (window as any).__run={handleRestart,damagePlayer,spawnEnemy,applyDamage,player,score,time,enemies,level};\n    return (\n        <div data-gamepad-survivor-live=');}
 }]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.httpServer.address().port;
 const failEarly=process.env.QA_BASELINE==='1';
 for(const kind of (failEarly?['defeat']:['defeat','victory','guest','preview'])){
  const touch=kind==='victory',page=await browser.newPage({viewport:{width:touch?420:1120,height:touch?780:680},hasTouch:touch});
  const errors=[],activity=[];let best=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const request=route.request(),u=new URL(request.url());
   if(u.origin!==base)return route.abort();
   if(!u.pathname.startsWith('/api/v1/'))return route.continue();
   if(u.pathname==='/api/v1/activity/snapshot'){
    assert.equal(request.headers().authorization,'Bearer not-a-production-token');
    const body=request.postDataJSON(),actual=body.periods.map(period=>period.survivor);activity.push(actual);
    assert.deepEqual(Object.keys(body).sort(),['growth','periods','platform','snapshotId','snapshotVersion','source']);
    best=Math.max(best,...actual);
   }
   if(u.pathname==='/api/v1/leaderboards')return route.fulfill({json:{rankings:[],entries:best?[{score:best,rank:1}]:[]}});
   return route.fulfill({json:{ok:true}});
  });
  try{
    await page.goto(base+path+(kind==='guest'?'?guest=1':kind==='preview'?'?preview=1':''));
    await page.waitForFunction(()=>window.__run);
    await page.clock.install({time:new Date('2026-12-09T12:00:00+09:00')});
    const target=kind==='victory'?4321:1234;
    await page.evaluate(({target,kind})=>{
     const r=window.__run;r.handleRestart();
     r.score.current=target;r.time.current=77;r.level.current=3;
     if(kind==='victory'){
      r.spawnEnemy('ENEMY_1',true,true);
      const e=r.enemies.current.at(-1);
      r.applyDamage(e,{damage:100000,type:'EVOLVED',scale:2,hitIds:[],knockback:0,x:e.x,y:e.y});
     }else r.damagePlayer(100000,0,0,0);
    },{target,kind});
    await page.locator(kind==='victory'?'.sy-results.is-victory':'.sy-results.is-defeat').waitFor({timeout:15000});
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('pixel_spire_survivor_ranking_v1')||'[]'));
    const expected=kind==='preview'?undefined:stored[0]?.score;
    if(kind!=='preview'){assert.equal(stored.length,1);assert(expected>=target);assert.equal(stored[0].timeSurvived,77);}
    else assert.equal(stored.length,0,'a real debug-preview defeat must not contaminate ranking');
    const dirty=await page.evaluate(()=>window.__ranking.hasDirtySnapshots());
    assert.equal(dirty,kind!=='preview','A completed run must notify the real auto-upload subscriber');
    await page.clock.fastForward(45001);
    if(kind==='guest'||kind==='preview'){
      assert.deepEqual(activity,[],'unregistered / preview must never POST ranking');
    }else{
      await page.waitForFunction(()=>!window.__ranking.hasDirtySnapshots());
      assert.equal(activity.length,1);assert.deepEqual(activity[0],Array(5).fill(expected));
      const result=await page.evaluate(()=>window.__ranking.getLeaderboard('survivor_score','all'));
      assert.equal(result.entries[0].score,expected);
      await page.reload();await page.waitForFunction(()=>window.__run);
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('pixel_spire_survivor_ranking_v1')).length),1);
      assert.equal(activity.length,1,'reopening does not post an extra completion');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',kind,'real game ending, local save, authenticated isolated ranking boundary');
  }finally{await page.close();}
 }
}finally{await browser?.close();await server.close();}
