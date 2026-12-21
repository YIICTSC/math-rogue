import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import sharp from 'sharp';
import {legacyThumbRecipes} from './fixtures/rush-thumb-legacy.mjs';
import {recentThumbRecipes} from './fixtures/rush-thumb-recent.mjs';

const output=process.env.RUSH_CAPTURE_OUTPUT??'tmp/rush-gameplay-thumbs',f=process.env.RUSH_CAPTURE_ONLY?.split(',').filter(Boolean);
const shard=/^(\d+)\/(\d+)$/.exec(process.env.RUSH_CAPTURE_SHARD||'1/1');
if(!shard||+shard[1]<1||+shard[1]>+shard[2])throw Error('Expected RUSH_CAPTURE_SHARD 1/4');
const recipes=[...legacyThumbRecipes,...recentThumbRecipes];
const seen=new Set();
for(const {id,evidence,input} of recipes){
 assert(/^([a-z]+)\/[a-z][a-z0-9-]+$/.test(id),'valid original Rush cabinet ID: '+id);
 assert(!seen.has(id),'duplicate recipe: '+id);seen.add(id);
 assert(evidence&&input?.length,'specific interaction and witness required: '+id);
}
const out=new Map();
const selected=recipes.filter(r=>!f||f.includes(r.id)||f.includes(r.id.split('/')[1])).filter((_,i)=>i%(+shard[2])===+shard[1]-1);
assert(selected.length,'no matching recipes');
const work=await mkdtemp(join(tmpdir(),'rush-gameplay-thumb-'));
await mkdir(output,{recursive:true});
const route='/rush-capture', entry='.rush-gameplay-capture-'+process.pid+'.tsx';
let vite,browser;
const digest=b=>createHash('sha256').update(b).digest('hex');
const fixture=[
 "import React from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {LicensedPocketGame} from './src/mini-games/after-school-rush/pocket/LicensedPocketGame';",
 "import {SpirePilot} from './src/mini-games/after-school-rush/pocket/spire/SpirePilot';",
 "import {pocketList} from './src/mini-games/after-school-rush/pocket/genreCatalog';",
 "import './src/styles.css';",
 "import './src/mini-games/after-school-rush/arcade.css';",
 "import './src/mini-games/after-school-rush/pocket/pocketOnly.css';",
 "const params=new URLSearchParams(location.search), id=params.get('id');",
 "const embedded=params.get('full')!=='1';",
 "const languageMode=params.get('language')??'JAPANESE';",
 "const status={id,ends:[],ready:0,entries:pocketList().map(e=>e.key)};",
 "Object.assign(window,{__rushCapture:status});",
 "const onPlayable=()=>status.ready++;const onTrialEnd=result=>status.ends.push(result);",
 "createRoot(document.getElementById('root')).render(<div className='asr-root'><div className='asr-native-cabinet'><div className='asr-cabinet-content'>{id==='roof/hopper-spire-pilot'?<SpirePilot onBack={()=>{}} embedded={embedded} palette='pocket' seed={1} languageMode={languageMode} onPlayable={onPlayable} onTrialEnd={onTrialEnd}/>:<LicensedPocketGame id={id} onBack={()=>{}} embedded={embedded} palette='pocket' seed={1} languageMode={languageMode} onPlayable={onPlayable} onTrialEnd={onTrialEnd}/>}</div></div></div>);"
].join('\n');
try{
 await writeFile(entry,fixture,{flag:'wx'});
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(work,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rush-thumb-entry',
   configureServer(s){s.middlewares.use(route,async(_req,res)=>{res.setHeader('content-type','text/html');res.end(await s.transformIndexHtml(route,
    '<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#0f1e2b}#root{min-height:100vh}</style><div id="root"></div><script type="module" src="/'+entry+'"></script></html>'));});}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+route;
 for(const r of selected){
  const p=await browser.newPage({viewport:{width:1120,height:760},deviceScaleFactor:1,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
   await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
   await p.goto(url+'?id='+encodeURIComponent(r.id)+(r.mode==='full'?'&full=1':'')+(r.language?'&language='+r.language:''),{waitUntil:'domcontentloaded'});
   await p.locator('.asr-cabinet-content').waitFor({timeout:40_000});
   const registered=await p.evaluate(()=>window.__rushCapture.entries);
   if(!f)assert.deepEqual([...seen].sort(),[...new Set(registered)].sort(),'exact live registry coverage');
   else assert(registered.includes(r.id),'active title in live registry '+r.id);
   const lcd=p.locator(r.ready?.selector??'.asr-cabinet-content .arduboy-display').first();
   const host=r.shell?p.locator(r.shell):lcd.locator('xpath=ancestor::*[@tabindex][1]');
   const advance=ms=>p.clock.runFor(ms);
   const runUntil=async(fn,limit=8500)=>{for(let total=0;total<limit;total+=40){if(await fn())return;await advance(40);await new Promise(r=>setTimeout(r,4));}throw Error('cabinet did not reach measurable state: '+r.id);};
   await runUntil(async()=>await lcd.isVisible()&&(!(r.ready?.attr)||await host.getAttribute(r.ready.attr)===r.ready.equals));
   await advance(r.initialMs??120);
   await runUntil(async()=>await p.evaluate(()=>{const root=document.querySelector('.asr-cabinet-content');return !!root?.querySelector('button:not([disabled]),[role=button]:not([aria-disabled=true])');}));
   const hardware=lcd.locator('canvas').first();
   const snap=async()=>{
    if(await hardware.count()){
      const uri=await hardware.evaluate(c=>c.width&&c.height?c.toDataURL('image/png'):null);
      if(uri)return Buffer.from(uri.split(',')[1],'base64');
    }
    return lcd.screenshot({animations:'disabled',caret:'hide',timeout:8000});
   };
   const original=await snap();assert(original.length>100,'LCD did not paint '+r.id);
   if(await host.count())await host.focus();
   const step=async s=>{
    const keys=s.keys??[];
    for(const key of keys)await p.keyboard.down(key);
    await advance(s.ms);
    for(const key of [...keys].reverse())await p.keyboard.up(key);
    if((s.after??36)>0)await advance(s.after??36);
   };
   const at=r.keep??r.input.length;
   let taken,changed;
   for(const [idx,s] of r.input.entries()){
    await step(s);
    if(idx+1===at){taken=await snap();break;}
   }
   assert(taken&&taken.length>100,'visible crop is missing '+r.id);
   changed=digest(taken)!==digest(original);
   const ends=await p.evaluate(()=>window.__rushCapture.ends);
   assert.equal(ends.length,0,'recipe ended game before image '+r.id);
   if(r.phase)assert(r.phase.values.includes(await host.getAttribute(r.phase.attr)),'not in a curated playable state '+r.id);
   assert(changed,'no visual change from cabinet starting frame '+r.id);
   let result=await sharp(taken).resize(256,128,{fit:'fill',kernel:'nearest'}).webp({quality:83,effort:4}).toBuffer();
   if(result.length>11_000)result=await sharp(taken).resize(224,112,{fit:'fill',kernel:'nearest'}).webp({quality:76,effort:4}).toBuffer();
   assert(result.length>240&&result.length<=11_000,'size/blank guard '+r.id+': '+result.length);
   const pixels=await sharp(result).raw().toBuffer(),colors=new Set();
   for(let i=0;i<pixels.length;i+=3)colors.add((pixels[i]>>3)*1024+(pixels[i+1]>>3)*32+(pixels[i+2]>>3));
   assert(colors.size>=2,'blank LCD pallet '+r.id);
   const file=r.id.replace('/','--')+'.webp',record={file,digest:digest(result),bytes:result.length,evidence:r.evidence};
   assert.deepEqual(errors,[],'game error '+r.id);
   await writeFile(join(output,file),result);out.set(r.id,record);
   console.log('RUSH_CAPTURED '+r.id+' '+JSON.stringify(record));
   if(process.env.RUSH_CAPTURE_INLINE==='1')console.log('RUSH_WEBP '+r.id+' '+result.toString('base64'));
  }catch(error){
   console.error('RUSH_CAPTURE_FAILED '+r.id+' '+(error?.stack??error));
   if(process.env.RUSH_CAPTURE_CONTINUE!=='1')throw error;
  }finally{await p.close();}
 }
 await writeFile(join(output,'manifest-'+shard[1]+'.json'),JSON.stringify(Object.fromEntries(out),null,2)+'\n');
 assert.equal(out.size,selected.length,'capture must include every selected active title');
}finally{await browser?.close();await vite?.close();await rm(work,{recursive:true,force:true});await rm(entry,{force:true});}
