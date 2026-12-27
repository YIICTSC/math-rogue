import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {basename,join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import sharp from 'sharp';
import {legacyThumbRecipes} from './fixtures/rush-thumb-legacy.mjs';
import {recentThumbRecipes} from './fixtures/rush-thumb-recent.mjs';
import {fields as windProofFields,projectedOffset,makeWindDriver} from './fixtures/wind-sway-driver.mjs';
import {batch197Modes} from './fixtures/rush-197-batch.mjs';
import {batch201Modes} from './fixtures/rush-201-batch.mjs';
import {batch205Modes} from './fixtures/rush-205-batch.mjs';
import {batch209Modes} from './fixtures/rush-209-batch.mjs';
import {batch213Modes} from './fixtures/rush-213-batch.mjs';
import {batch217Modes} from './fixtures/rush-217-batch.mjs';
import {choose as surveyChoice,route as surveyRoute,bots as surveyBots} from './fixtures/star-assembly-driver.mjs';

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
const canonical=process.env.RUSH_CAPTURE_CANONICAL==='1';
const exactIds=new Set(["yard/pocket-klein-corridor-trail","lab/pocket-timed-signal-junction","lab/pocket-knight-caravan-crossing","lab/pocket-symmetry-ring-workshop","lab/pocket-dividing-pond-lab","yard/pocket-five-path-blockade","lab/pocket-stair-carry-workshop"]);
if(canonical)assert(f?.length&&selected.every(r=>exactIds.has(r.id)&&['pocket','original'].includes(r.palette)),'canonical replay is opt-in only for the explicitly verified 186–193 recipes');
const work=await mkdtemp(join(tmpdir(),'rush-gameplay-thumb-'));
await mkdir(output,{recursive:true});
const route='/rush-capture', entry='.rush-gameplay-capture-'+basename(work)+'.tsx';
let vite,browser;
const digest=b=>createHash('sha256').update(b).digest('hex');
const fixture=[
 "import React from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import './src/mini-games/after-school-rush/arcade.css';",
 "import './src/mini-games/after-school-rush/pocket/pocketOnly.css';",
 "const status={id:null,ends:[],ready:0,entries:[],failure:null,open:null};",
 "Object.assign(window,{__rushCapture:status});",
 "const onPlayable=()=>status.ready++;const onTrialEnd=result=>status.ends.push(result);",
 "Promise.all([import('./src/mini-games/after-school-rush/pocket/LicensedPocketGame'),import('./src/mini-games/after-school-rush/pocket/spire/SpirePilot'),import('./src/mini-games/after-school-rush/pocket/genreCatalog')]).then(([{LicensedPocketGame},{SpirePilot},{pocketList}])=>{status.entries=pocketList().map(e=>e.key);const mount=createRoot(document.getElementById('root'));let serial=0;status.open=({id,mode,language,seed=1,exactStart=false})=>{const embedded=mode!=='full', languageMode=language??'JAPANESE';localStorage.clear();sessionStorage.clear();status.id=id;status.ends=[];status.ready=0;const serialKey=++serial;const render=paused=>mount.render(<div className='asr-root' data-rush-capture-id={id} key={serialKey}><div className='asr-native-cabinet'><div className='asr-cabinet-content'>{id==='roof/hopper-spire-pilot'?<SpirePilot onBack={()=>{}} embedded={embedded} palette='pocket' seed={seed} languageMode={languageMode} onPlayable={onPlayable} onTrialEnd={onTrialEnd}/>:<LicensedPocketGame id={id} onBack={()=>{}} embedded={embedded} paused={paused} palette='pocket' seed={seed} languageMode={languageMode} onPlayable={onPlayable} onTrialEnd={onTrialEnd}/>}</div></div></div>);status.resume=()=>render(false);render(exactStart);};}).catch(error=>{status.failure=String(error);console.error(error);});"
].join('\n');
try{
 let generatedFixture=fixture;
 if(canonical){
  const before="palette='pocket' seed={seed} languageMode={languageMode}";
  assert.equal(fixture.split(before).length,3,'two exact cabinet palette defaults');
  assert(fixture.includes("status.open=({id,mode,language,seed=1,exactStart=false})"));
  generatedFixture=fixture.replace("status.open=({id,mode,language,seed=1,exactStart=false})","status.open=({id,mode,language,palette='pocket',seed=1,exactStart=false})").replaceAll(before,"palette={palette} seed={seed} languageMode={languageMode}");
 }
 await writeFile(entry,generatedFixture,{flag:'wx'});
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(work,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rush-thumb-entry',
   configureServer(s){s.middlewares.use(route,(_req,res)=>{res.setHeader('content-type','text/html');res.end(
    '<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#0f1e2b}#root{min-height:100vh}</style><div id="root"></div><script type="module" src="/'+entry+'"></script></html>');});}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--no-proxy-server']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+route;
 if(process.env.RUSH_CAPTURE_VERBOSE==='1'){const ping=await fetch(url,{signal:AbortSignal.timeout(8000)}); console.log('RUSH_CAPTURE_BOOT',ping.status,(await ping.text()).length);}
 const page=await browser.newPage({viewport:{width:1120,height:760},deviceScaleFactor:1,reducedMotion:'reduce'});
 let running=null,errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(process.env.RUSH_CAPTURE_VERBOSE==='1'&&msg.type()==='error')console.error('RUSH_CAPTURE_CONSOLE',running,msg.text());});
 if(process.env.RUSH_CAPTURE_VERBOSE==='1')page.on('response',res=>{if(res.request().isNavigationRequest()||res.status()>=400)console.error('RUSH_CAPTURE_RESPONSE',running,res.status(),res.url());});
 if(process.env.RUSH_CAPTURE_VERBOSE==='1')page.on('requestfailed',req=>console.error('RUSH_CAPTURE_REQUEST_FAILED',running,req.url(),req.failure()?.errorText));
 await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
 await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
 await page.goto(url,{waitUntil:'commit',timeout:20_000});
 for(let attempt=0;attempt<350&&!await page.evaluate(()=>typeof window.__rushCapture?.open==='function');attempt++){
  const failure=await page.evaluate(()=>window.__rushCapture?.failure);
  if(failure)throw Error('cabinet module could not boot: '+failure);
  await page.clock.runFor(32);await new Promise(r=>setTimeout(r,60));
 }
 const registered=await page.evaluate(()=>window.__rushCapture?.entries);
 assert(Array.isArray(registered)&&registered.length,'cabinet modules did not bootstrap: '+JSON.stringify(errors));
 if(!f)assert.deepEqual([...seen].sort(),[...new Set(registered)].sort(),'exact live registry coverage');
 page.setDefaultTimeout(3200);
 for(const r of selected){
  const p=page;
  running=r.id;errors=[];
  try{
   assert(registered.includes(r.id),'active title in live registry '+r.id);
   if(canonical)await p.evaluate(({id,mode,language,palette,seed,exactStart})=>window.__rushCapture.open({id,mode,language,palette,seed,exactStart}),r);
   else await p.evaluate(({id,mode,language,seed,exactStart})=>window.__rushCapture.open({id,mode,language,seed,exactStart}),r);
   const mount=p.locator('[data-rush-capture-id="'+r.id+'"]');
   for(let attempt=0;attempt<40&&!await mount.count();attempt++){await p.clock.runFor(25);await new Promise(r=>setTimeout(r,5));}
   assert(await mount.count(),'fresh real cabinet did not mount '+r.id);
   const lcd=mount.locator(r.ready?.selector??'.asr-cabinet-content .arduboy-display').first();
   const host=r.shell?mount.locator(r.shell):lcd.locator('xpath=ancestor::*[@tabindex][1]');
   const advance=ms=>p.clock.runFor(ms);
   const runUntil=async(fn,limit=8500)=>{for(let total=0;total<limit;total+=40){if(await fn())return;await advance(40);await new Promise(r=>setTimeout(r,4));}throw Error('cabinet did not reach measurable state: '+r.id);};
   await runUntil(async()=>await lcd.isVisible()&&(!(r.ready?.attr)||(await host.count()&&await host.getAttribute(r.ready.attr)===r.ready.equals)));
   if(r.exactStart){await runUntil(async()=>{const a=await host.getAttribute(r.tickAttr);return a==='0';});await p.evaluate(()=>window.__rushCapture.resume());await new Promise(r=>setTimeout(r,35));}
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
    try {
      if(s.until){
       const check=()=>s.until.selector?mount.locator(s.until.selector).first().isVisible():host.getAttribute(s.until.attr).then(value=>value===s.until.equals);
       for(let active=0;active<s.ms&&!await check();active+=8)await advance(8);
       assert(await check(),'input tape exact live witness '+(s.until.selector??(s.until.attr+'='+await host.getAttribute(s.until.attr))));
      } else await advance(s.ms);
    }finally{for(const key of [...keys].reverse())await p.keyboard.up(key);}
    if((s.after??36)>0)await advance(s.after??36);
   };
   const at=r.keep??r.input.length;
   let taken,changed;
   if(r.batch217Replay){
    const mode=batch217Modes.find(m=>m.type===r.batch217Replay);assert(mode&&mode.id===r.id);
    const reach=(fn,label)=>runUntil(fn,18000),hold=async mask=>{const ks=Object.keys(mode.keys).map(Number).filter(k=>mask&k).map(k=>mode.keys[k]);for(const k of ks)await p.keyboard.down(k);return async()=>{for(const k of [...ks].reverse())await p.keyboard.up(k);};};
    const g=mode.driver({host,page:p,touch:false,hold,reach,advance});
    await mode.canonical(g);
    taken=await snap();
   }else if(r.batch213Replay){
    const mode=batch213Modes.find(m=>m.type===r.batch213Replay);assert(mode&&mode.id===r.id);
    const reach=(fn,label)=>runUntil(fn,18000),hold=async mask=>{const ks=Object.keys(mode.keys).map(Number).filter(k=>mask&k).map(k=>mode.keys[k]);for(const k of ks)await p.keyboard.down(k);return async()=>{for(const k of [...ks].reverse())await p.keyboard.up(k);};};
    const g=mode.driver({host,page:p,touch:false,hold,reach,advance});
    await mode.canonical(g);
    taken=await snap();
   }else if(r.batch209Replay){
    const mode=batch209Modes.find(m=>m.type===r.batch209Replay);assert(mode&&mode.id===r.id);
    const reach=(fn,label)=>runUntil(fn,18000),hold=async mask=>{const ks=Object.keys(mode.keys).map(Number).filter(k=>mask&k).map(k=>mode.keys[k]);for(const k of ks)await p.keyboard.down(k);return async()=>{for(const k of [...ks].reverse())await p.keyboard.up(k);};};
    const g=mode.driver({host,page:p,touch:false,hold,reach,advance});
    await mode.canonical(g);
    taken=await snap();
   }else if(r.batch205Replay){
    const mode=batch205Modes.find(m=>m.type===r.batch205Replay);assert(mode&&mode.id===r.id);
    const reach=(fn,label)=>runUntil(fn,18000),hold=async mask=>{const ks=Object.keys(mode.keys).map(Number).filter(k=>mask&k).map(k=>mode.keys[k]);for(const k of ks)await p.keyboard.down(k);return async()=>{for(const k of [...ks].reverse())await p.keyboard.up(k);};};
    const g=mode.driver({host,page:p,touch:false,hold,reach,advance});
    await mode.canonical(g);
    taken=await snap();
   }else if(r.batch201Replay){
    const mode=batch201Modes.find(m=>m.type===r.batch201Replay);assert(mode&&mode.id===r.id);
    const reach=(fn,label)=>runUntil(fn,18000),hold=async mask=>{const ks=Object.keys(mode.keys).map(Number).filter(k=>mask&k).map(k=>mode.keys[k]);for(const k of ks)await p.keyboard.down(k);return async()=>{for(const k of [...ks].reverse())await p.keyboard.up(k);};};
    const g=mode.driver({host,page:p,touch:false,hold,reach,advance});
    await mode.canonical(g);
    taken=await snap();
   }else if(r.batch197Replay){
    const mode=batch197Modes.find(m=>m.type===r.batch197Replay);assert(mode&&mode.id===r.id);
    const reach=(fn,label)=>runUntil(fn,18000),hold=async mask=>{const ks=Object.keys(mode.keys).map(Number).filter(k=>mask&k).map(k=>mode.keys[k]);for(const k of ks)await p.keyboard.down(k);return async()=>{for(const k of [...ks].reverse())await p.keyboard.up(k);};};
    const g=mode.driver({host,page:p,touch:false,hold,reach,advance});
    if(r.batch197Replay==='bitsignal'){await g.partial();const cy=await g.n('cycle'),per=await g.n('period'),age=(cy+1)*per+Math.ceil(72*per/112);for(let i=0;i<300&&await g.n('age')<age;i++)await advance(17);await g.want('ready',1);await g.want('reads',1);}
    else if(r.batch197Replay==='dicearchive'){await g.transfer([[2,1,0],[3,0,0]]);await g.pick(1,0);await g.destination(0,false);await g.want('load',3);await g.want('archives',1);}
    else if(r.batch197Replay==='specimenhoist'){const tape=[[0,15],[16,1],[0,24],[0,75],[16,1],[0,19],[0,8]],age=await g.n('age');assert(age<=15,'initial real hoist tick');tape[0][1]-=age;await g.play(tape.filter(x=>x[1]>0));await g.want('credit',3);await g.want('load',1);}
    else {await g.mark();await g.wait(q=>q.own>=1,800,q=>surveyChoice(q,{ignorePause:true}));await g.wait(q=>q.assembly>0&&q.assembly<q.assemblyGoal&&surveyBots(q).some(b=>b.c>=0)&&q.px>2,500,q=>[surveyRoute(q,{x:6,y:2}),0]);}
    taken=await snap();
   }else if(r.windReplay){
    const probe=()=>host.evaluate((el,f)=>Object.fromEntries(f.map(k=>[k,Number(el.getAttribute('data-wind-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),windProofFields);
    async function tick(_held=0,edge=0){if(edge){const k=edge===16?'z':'x';await p.keyboard.down(k);await p.keyboard.up(k);}const before=await probe();for(let j=0;j<5;j++){await advance(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase){assert(s.age<=before.age+1);return s;}}return probe();}
    const d=makeWindDriver(probe,tick);if(r.windWarmup!==undefined)await d.wait(q=>q.age===r.windWarmup);await p.keyboard.down('x');await advance(136);await p.keyboard.up('x');await d.wait(q=>!q.fall&&!q.settle&&Math.abs(projectedOffset(q))<=2);const first=await d.drop();assert.equal(first.after.level,1);const second=await d.drop();assert.equal(second.after.level,2);const sway=second.after.sway;await d.wait(q=>q.sway!==sway,60);await d.wait(q=>!q.fall&&!q.settle&&Math.abs(projectedOffset(q))<=2);const active=await tick(16,16);assert.equal(active.fall,1);taken=await snap();
   }else for(const [idx,s] of r.input.entries()){
    await step(s);
    if(idx+1===at){taken=await snap();break;}
   }
   assert(taken&&taken.length>100,'visible crop is missing '+r.id);
   changed=digest(taken)!==digest(original);
   const ends=await p.evaluate(()=>window.__rushCapture.ends);
   assert.equal(ends.length,0,'recipe ended game before image '+r.id);
   if(r.phase){const actual=await host.getAttribute(r.phase.attr);assert(r.phase.values.includes(actual),'not in a curated playable state '+r.id+': '+r.phase.attr+'='+actual);}
   if(r.witness){
    const value=await host.getAttribute(r.witness.attr);
    assert(value!==null&&(r.witness.values?.includes(value)||Number(value)>=r.witness.min),'play evidence not observed '+r.id+': '+r.witness.attr+'='+value);
   }
   assert(changed,'no visual change from cabinet starting frame '+r.id);
   let result;
   if(canonical){
    const source=await sharp(taken).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4],'canonical source is the real unscaled LCD');
    result=await sharp(taken).resize(256,128,{fit:'fill',kernel:'nearest'}).webp({lossless:true}).toBuffer();
    const replay=await sharp(result).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([replay.info.width,replay.info.height,replay.info.channels],[256,128,4]);
    for(let y=0;y<128;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,j=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(replay.data.subarray(i,i+4).equals(source.data.subarray(j,j+4)),'exact nearest actual LCD RGBA');}
    const published=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+r.id.replace('/','--')+'.webp');
    if(!result.equals(published)){const expected=await sharp(published).ensureAlpha().raw().toBuffer();let diff=0,nonText=0;for(let y=0;y<128;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;if(!replay.data.subarray(i,i+4).equals(expected.subarray(i,i+4))){diff++;if(y>=22&&y<116&&!(x<76&&y>=70&&y<104))nonText++;}}console.error('RUSH_CANONICAL_DIFFERENCE',r.id,diff,nonText,digest(result),digest(published));}assert(result.equals(published),'canonical replay must reproduce exact independently verified official bytes '+r.id);
    console.log('RUSH_CANONICAL_RGBA '+r.id+' '+digest(result)+' '+replay.data.length+' exact bytes');
   }else{
    result=await sharp(taken).resize(256,128,{fit:'fill',kernel:'nearest'}).webp({quality:83,effort:4}).toBuffer();
    if(result.length>11_000)result=await sharp(taken).resize(224,112,{fit:'fill',kernel:'nearest'}).webp({quality:76,effort:4}).toBuffer();
   }
   assert(result.length>240&&result.length<=11_000,'size/blank guard '+r.id+': '+result.length);
   const pixels=await sharp(result).removeAlpha().raw().toBuffer(),colors=new Set();
   for(let i=0;i<pixels.length;i+=3)colors.add((pixels[i]>>3)*1024+(pixels[i+1]>>3)*32+(pixels[i+2]>>3));
   assert(colors.size>=2,'blank LCD palette '+r.id);
   const file=r.id.replace('/','--')+'.webp',record={file,digest:digest(result),bytes:result.length,evidence:r.evidence};
   assert.deepEqual(errors,[],'game error '+r.id);
   await writeFile(join(output,file),result);out.set(r.id,record);
   console.log('RUSH_CAPTURED '+r.id+' '+JSON.stringify(record));
   if(process.env.RUSH_CAPTURE_INLINE==='1')console.log('RUSH_WEBP '+r.id+' '+result.toString('base64'));
  }catch(error){
   console.error('RUSH_CAPTURE_FAILED '+r.id+' '+(error?.stack??error));
   if(errors.length)console.error('RUSH_CAPTURE_PAGE_ERROR '+r.id+' '+JSON.stringify(errors));
   if(process.env.RUSH_CAPTURE_CONTINUE!=='1')throw error;
  }
 }
 await writeFile(join(output,'manifest-'+shard[1]+'.json'),JSON.stringify(Object.fromEntries(out),null,2)+'\n');
 assert.equal(out.size,selected.length,'capture must include every selected active title');
}finally{await browser?.close();await vite?.close();await rm(work,{recursive:true,force:true});await rm(entry,{force:true});}
