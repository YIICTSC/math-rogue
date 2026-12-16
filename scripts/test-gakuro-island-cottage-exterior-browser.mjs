import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bundle=await build({stdin:{contents:`
 import React from 'react';import {createRoot} from 'react-dom/client';
 import './src/mini-games/gakuro-island/island.css';
 import IslandScene from './src/mini-games/gakuro-island/IslandScene';
 import {createIsland,getIslandForState,getConditions,canWalk,newIslandCottageSaveGeneration,writeIslandSave} from './src/mini-games/gakuro-island/engine';
 import {safeIslandCottageExteriors,exteriorCottageAt} from './src/mini-games/gakuro-island/islandCottageExterior';
 import {commitIslandCottageStore,islandCottageSaveId} from './src/mini-games/gakuro-island/islandVisitCottageStore';
 import {useIslandCottageExteriors} from './src/mini-games/gakuro-island/useIslandCottageExteriors';
 const base={...createIsland({seed:'ribbon-river', mode:'real',name:'Synthetic Island',playerName:'Synthetic Host'},100),cottageSaveGeneration:newIslandCottageSaveGeneration()};
 const world=getIslandForState(base);
 const vector=[{x:0,z:2},{x:1,z:2},{x:-1,z:2},{x:2,z:2},{x:-2,z:2}];
 const sites=world.tiles.filter(t=>t.terrain==='grass').map(({x,z})=>({x,z,style:'mint'})).sort((a,b)=>Math.hypot(a.x-world.spawn.x,a.z-world.spawn.z)-Math.hypot(b.x-world.spawn.x,b.z-world.spawn.z));
 let marker;
 let point;
 for(const p of sites){
  const near=vector.map(v=>({x:p.x+v.x,z:p.z+v.z})).find(v=>canWalk(world,v)&&safeIslandCottageExteriors({...base,position:v},[p]).length===1);
  if(near){marker=p;point=near;break;}
 }
 if(!marker||!point)throw Error('No renderable fixture cottage.');
 const state={...base,position:point};
 const original=writeIslandSave(state);
 const result=await commitIslandCottageStore(indexedDB,islandCottageSaveId(state),()=>({code:'ready',expectedRevision:0,next:{revision:1,markers:[marker]}}));
 if(result.code!=='saved')throw Error('Synthetic fixture could not seed local storage');
 const conditions={...getConditions(state),hour:14,season:'spring',weather:'sunny'};
 function Fixture(){
  const cottages=useIslandCottageExteriors(state,true);
  return <main className="gakuro-island"><IslandScene world={world} state={state} conditions={conditions} residents={[]} cottageExteriors={cottages}/></main>;
 }
 createRoot(document.getElementById('root')).render(<Fixture/>);
 window.__exteriorFixture={marker,unchanged:()=>writeIslandSave(state)===original,known:()=>exteriorCottageAt([marker],marker)};
`,sourcefile:'fixture.tsx',loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'exterior-fixture',
 loader:{'.woff2':'dataurl','.woff':'dataurl','.ttf':'dataurl'},platform:'browser',format:'esm',
 define:{'import.meta.env':JSON.stringify({DEV:false,PROD:true,BASE_URL:'/',MODE:'production'}),'process.env.NODE_ENV':'"production"'}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const app=createServer((req,res)=>{
 if(req.url==='/fixture.js'){res.setHeader('Content-Type','text/javascript');res.end(js);}
 else if(req.url==='/fixture.css'){res.setHeader('Content-Type','text/css');res.end(css);}
 else if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script>');}
 else {res.statusCode=404;res.end();}
});
await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
let browser;
try{
 const site='http://127.0.0.1:'+app.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const page=await browser.newPage({viewport:{width:840,height:610}});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error(e);});
 await page.route(/^https?:\/\//,r=>r.request().url().startsWith(site+'/')?r.continue():r.abort());
 await page.goto(site);
 await page.locator('[data-island-renderer="webgl"] [data-island-private-cottage-meshes="1"]').waitFor({timeout:25000});
 assert.equal(await page.evaluate(()=>window.__exteriorFixture.unchanged()),true);
 assert.equal(await page.evaluate(()=>window.__exteriorFixture.known()),true);
 await page.waitForTimeout(300);
 if(process.env.ISLAND_EXTERIOR_SHOT)await page.screenshot({path:process.env.ISLAND_EXTERIOR_SHOT});
 assert.deepEqual(errors,[]);
 console.log('PASS real WebGL IslandScene using generation-scoped synthetic local cottage marker');
}finally{await browser?.close();await new Promise(resolve=>app.close(resolve));}
