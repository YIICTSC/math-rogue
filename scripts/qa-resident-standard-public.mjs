import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {accentRows} from '../public/kotoba-chibi/accent-data.mjs';
import {curriculumAccentRows} from '../public/kotoba-chibi/curriculum-accent-data.mjs';
import {islandResidentAccentRows,islandResidentAccentUtterances} from '../public/kotoba-chibi/island-resident-accent-data.mjs';
import {rpgResidentAccentRows,rpgResidentAccentUtterances} from '../public/kotoba-chibi/rpg-resident-accent-data.mjs';
const origins=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const report={http:[],worker:[],ui:[],failures:[]};
const out=process.env.QA_OUTPUT||'public-resident-proof';await fs.mkdir(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const walk=async root=>(await Promise.all((await fs.readdir(root,{withFileTypes:true})).map(x=>x.isDirectory()?walk(join(root,x.name)):join(root,x.name)))).flat();
const runtime=(await walk('public/kotoba-chibi')).filter(x=>/\.(?:mjs|js|wasm|gguf|tsv)$/.test(x));
const rush=[
 'public/arcade/dividing-pond-lab/core.wasm','public/arcade/five-path-blockade/core.wasm','public/arcade/stair-carry-workshop/core.wasm','public/arcade/wind-sway-tower-lab/core.wasm',
 'public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-dividing-pond-lab.webp','public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-stair-carry-workshop.webp','public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-five-path-blockade.webp','public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-wind-sway-tower-lab.webp'
];
const paths=[...runtime,...rush,'public/android-asset-pack-manifest.json','public/manifest.webmanifest','public/manifest-arduboy.webmanifest','public/manifest-star-rescue.webmanifest'];
assert.equal(accentRows.length,559);assert.equal(curriculumAccentRows.length,75);assert.equal(islandResidentAccentRows.length,329);assert.equal(islandResidentAccentUtterances.length,275);assert.equal(rpgResidentAccentRows.length,446);assert.equal(rpgResidentAccentUtterances.length,385);
const removed=['cymbal','kick','scratch','snare'].flatMap(x=>['sfx/rpg-games/maou-rhythm-'+x+'.mp3','web-audio/sfx/rpg-games/maou-rhythm-'+x+'.ogg']);
let baselineWeb;
if(process.env.PUBLIC_UI_ONLY!=='1')for(const origin of origins){
 try{
  const rows=[];
  for(const path of paths){
   const expected=await fs.readFile(path),url=new URL(path.slice(7),origin);
   const res=await fetch(url,{signal:AbortSignal.timeout(90000),cache:'no-store'});assert.equal(res.status,200,path);
   const bytes=Buffer.from(await res.arrayBuffer());assert.equal(hash(bytes),hash(expected),origin+path+' exact bytes');
   rows.push({path:path.slice(7),bytes:bytes.length,sha:hash(bytes),mime:res.headers.get('content-type')});
  }
  const webResponse=await fetch(new URL('web-asset-manifest.json',origin),{signal:AbortSignal.timeout(90000),cache:'no-store'});
  assert.equal(webResponse.status,200);const webBytes=Buffer.from(await webResponse.arrayBuffer());const webSha=hash(webBytes);
  if(process.env.PRIOR_WEB_SHA)assert.equal(webSha,process.env.PRIOR_WEB_SHA,'exact previously published 193 media manifest retained');
  if(baselineWeb)assert.equal(webSha,baselineWeb,'both origins share Web manifest');else baselineWeb=webSha;
  const manifestText=webBytes.toString('utf8');
  const gone=[];
  for(const p of removed){
   assert(!manifestText.includes(p),'removed source media absent from manifest: '+p);
   const response=await fetch(new URL(p,origin),{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(30000)});
   assert(!response.ok||!(/audio\//i.test(response.headers.get('content-type')||'')),'removed music/sfx must not return as audio: '+p);
   gone.push([p,response.status,response.headers.get('content-type')]);
  }
  report.http.push({origin,rows,webManifest:{sha:webSha,bytes:webBytes.length},removed:gone});
 }catch(e){report.failures.push({origin,stage:'HTTP',error:e.message});}
}
const compiled=await build({stdin:{contents:"export * from './src/mini-games/gakuro-island/engine.ts';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',logLevel:'error'});
const islandEngine=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const browserOptions={viewport:{width:1280,height:800},locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'};
const rb=(page,name)=>page.getByRole('button',{name,exact:true}).first();
async function dismissWelcome(page){
 const welcome=rb(page,'わかった！');
 if(await welcome.isVisible())await welcome.click();
}
async function boot(page,origin){
 // Voice-only QA: do not fetch/reproduce any music files at the public origin.
 await page.route(/\.(?:mp3|ogg|wav)(?:\?|$)/i,r=>r.abort());
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForTimeout(2000);await dismissWelcome(page);
}
async function normalTitle(page){
 const menu=page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/i}).first();
 const first=page.locator('[data-first-adventure-action]');
 const notice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
 const dismiss=async()=>{
  if(await notice.isVisible()){
   const text=await notice.innerText();
   if(/(使い切|上限に達|今日はここまで|再開.*明日|limit reached|time is up)/i.test(text))throw Error('actual daily limit reached; no override');
   const buttons=notice.getByRole('button');if(await buttons.count()===1)await buttons.click();
  }
  for(const label of [/^(あとで|後で|Later)$/, /^(あとで決める|Decide Later)$/, /^(ランキングに参加しない|Do Not Join the Ranking)$/]){
   const b=page.getByText(label,{exact:true}).filter({visible:true}).first();if(await b.isVisible())await b.click({timeout:8000}).catch(()=>{});
  }
 };
 await page.waitForFunction(()=>document.querySelector('[role=dialog][aria-labelledby=web-play-limit-title],[data-first-adventure-action]')||Array.from(document.querySelectorAll('button')).some(x=>/^(ミニゲーム|Mini-games)$/i.test(x.textContent?.trim()||'')),{}, {timeout:75000});
 await dismiss();
 if(!await menu.isVisible()&&await first.isVisible()){
  await first.click();
  const grade=page.locator('[data-gamepad-initial-scope="student-grade"]');await grade.waitFor({timeout:20000});
  await grade.getByRole('button',{name:/^(小学5年生|小学校5年生|小学５年生)$/}).first().click();
  const mode=page.locator('.main-mode-selection-screen');await mode.waitFor({timeout:20000});
  await mode.getByRole('button',{name:/^戻る$/}).first().click();
  console.log('normal first-adventure UI, grade5, mode Back; fresh context only');
 }
 for(let i=0;i<6;i++){
  await dismiss();if(await menu.isVisible())return;
  await page.waitForTimeout(400);
 }
 await menu.waitFor({timeout:25000});
}
async function diagnostic(page,origin,game,error){
 const state=await page.evaluate(()=>({url:location.href,title:document.title,buttons:[...document.querySelectorAll('button,[role=button]')].filter(e=>e.getClientRects().length).slice(0,45).map(e=>({label:e.getAttribute('aria-label'),text:(e.textContent||'').trim().slice(0,80)})),dialogs:[...document.querySelectorAll('[role=dialog],dialog[open]')].filter(e=>e.getClientRects().length).map(e=>(e.textContent||'').trim().slice(0,180))})).catch(()=>({}));
 await page.screenshot({path:out+'/'+(origin.includes('github.io')?'github':'custom')+'-'+game+'-diagnostic.png'}).catch(()=>{});
 throw Error(error.message+'\nObserved normal anonymous UI: '+JSON.stringify(state));
}
async function instrument(page){
 await page.addInitScript(()=>{
  const p=window.__residentPublic={jobs:[],pcm:[],starts:[],stops:[],device:0};
  const sig=a=>Array.from(a.slice(800,5000).filter((_,i)=>i%31===0),v=>Math.round(v*10000)).join(',');
  let seq=0;const NativeWorker=Worker;
  window.Worker=class extends NativeWorker{
   constructor(url,...args){super(url,...args);this.chibi=String(url).includes('/kotoba-chibi/worker.js');this.serial=++seq;
    if(this.chibi)this.addEventListener('message',({data})=>{if(data?.audio instanceof Float32Array){let peak=0;for(const v of data.audio)peak=Math.max(peak,Math.abs(v));p.pcm.push({serial:this.serial,jobId:data.id,frames:data.audio.length,signature:sig(data.audio),peak,sampleRate:data.sampleRate});}});
   }
   postMessage(value,...args){if(this.chibi)p.jobs.push({serial:this.serial,...value});return super.postMessage(value,...args);}
  };
  const oldStart=AudioBufferSourceNode.prototype.start,oldStop=AudioBufferSourceNode.prototype.stop,active=new WeakMap;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.sampleRate===24000&&this.buffer.numberOfChannels===1){
    const a=this.buffer.getChannelData(0),signature=sig(a),pcm=[...p.pcm].reverse().find(x=>x.frames===a.length&&x.signature===signature);
    if(pcm){
     const req=p.jobs.find(x=>x.serial===pcm.serial&&x.id===pcm.jobId),label=document.querySelector('.island-friendship blockquote')??document.querySelector('.resident-speech p');
     const index=p.starts.length;active.set(this,index);p.starts.push({...req,peak:pcm.peak,frames:pcm.frames,caption:label?.textContent,rate:this.playbackRate.value});
     this.addEventListener('ended',()=>p.stops.push(index),{once:true});
    }
   }
   return oldStart.apply(this,args);
  };
  AudioBufferSourceNode.prototype.stop=function(...args){if(active.has(this))p.stops.push(active.get(this));return oldStop.apply(this,args);};
  if(window.speechSynthesis){const old=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=x=>{p.device++;return old(x);};}
 });
}
async function actualWorker(origin){
 const context=await browser.newContext(browserOptions);const page=await context.newPage();
 try{
  await boot(page,origin);
  const probes=[
   ['island-resident',islandResidentAccentUtterances.find(x=>x[0]==='小さい石があると、工作台のぐらつきが止まるんだ。'),'yamato',.87/.84],
   ['rpg-resident',rpgResidentAccentUtterances.find(x=>rpgResidentAccentRows.some(r=>r[0]===x[0]&&r[1]===x[1]&&x[0].length>=12&&x[0].length<=38)),'mio',.94/.93]
  ];assert(probes.every(x=>x[1]));
  return await page.evaluate(async ({origin,probes})=>{
   const worker=new Worker(new URL('kotoba-chibi/worker.js',origin),{type:'module'});
   let serial=0;const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),x=>x.toString(16).padStart(2,'0')).join('');
   const render=(ja,kana,voice,speed,accentScope)=>new Promise((resolve,reject)=>{
    const id=++serial,timeout=setTimeout(()=>reject(Error('public Worker timeout')),30000);
    worker.onmessage=async ({data})=>{if(data.id!==id)return;clearTimeout(timeout);if(!data.audio||data.failed)return reject(Error('public Worker failed'));let peak=0;for(const v of data.audio)peak=Math.max(peak,Math.abs(v));resolve({frames:data.audio.length,peak,rate:data.sampleRate,sha:await digest(data.audio)});};
    worker.onerror=e=>{clearTimeout(timeout);reject(Error(e.message));};
    worker.postMessage({id,text:kana,context:ja,voice,speed,accentScope});
   });
   try{
    const result=[];
    for(const [scope,[ja,kana],voice,speed] of probes){
     const before=await render(ja,kana,voice,speed),after=await render(ja,kana,voice,speed,scope),cross=await render(ja,kana,voice,speed,scope==='island-resident'?'rpg-resident':'island-resident');
     const unknownJa='見知らぬ名前の文です。'+ja,unknownKana='みしらぬ なまえの ぶんです。'+kana;
     const unknownBefore=await render(unknownJa,unknownKana,voice,speed),unknownAfter=await render(unknownJa,unknownKana,voice,speed,scope);
     result.push({scope,ja,kana,before,after,cross,unknownBefore,unknownAfter});
    }
    return result;
   }finally{worker.terminate();}
  },{origin,probes});
 }finally{await context.close();}
}
async function normalIsland(origin){
 const context=await browser.newContext(browserOptions);const page=await context.newPage();page.setDefaultTimeout(90000);await instrument(page);
 try{
   await boot(page,origin);await normalTitle(page);
   await rb(page,'ミニゲーム').click();console.log(origin,'Island normal title clicked');
   await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   // Use real fresh in-game practice save, no existing user records or state injection.
   await rb(page,'練習の島').click();await rb(page,'島へ出発').click();
   await page.locator('[data-island-phase=field]').waitFor();
   const raw=await page.evaluate(()=>Object.keys(localStorage).filter(k=>/gakuro-island.*save|gakuro-island.*practice|gakuro-island.*sandbox/.test(k)).map(k=>localStorage.getItem(k)));
   let state=raw.map(x=>islandEngine.readIslandSave(x)).find(x=>x&&x.mode==='play');
   if(!state)state=raw.map(x=>islandEngine.readIslandSave(x)).find(Boolean);
   assert(state,'actual fresh island save readable');
   const world=islandEngine.getIslandForState(state),pos=(await page.locator('[data-island-position]').getAttribute('data-island-position')).split(',').map(Number),queue=[[{x:pos[0],z:pos[1]},[]]],seen=new Set([pos[0]+','+pos[1]]);
   let route;
   for(const [p,keys] of queue){
    const near=islandEngine.getResidents({...state,position:p}).find(r=>Math.abs(r.x-p.x)+Math.abs(r.z-p.z)<=1);
    if(near){route=keys;break;}
    for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
     const n={x:p.x+dx,z:p.z+dz},key=n.x+','+n.z;
     if(!seen.has(key)&&islandEngine.canWalk(world,n)){seen.add(key);queue.push([n,[...keys,k]]);}
    }
   }
   assert(route,'resident reachable from actual save');
   for(const key of route){await page.keyboard.press(key);await page.waitForTimeout(45);}
   let talk=page.locator('button[data-island-talk]').first();
   if(!await talk.isVisible()&&await page.locator('.island-hud-more > summary').isVisible())await page.locator('.island-hud-more > summary').click();
   await talk.waitFor();const resident=await talk.getAttribute('data-island-talk');await talk.click();
   const dialog=page.getByRole('dialog',{name:'住民と話す'});await dialog.waitFor();
   await page.waitForFunction(()=>window.__residentPublic.starts.length>0,undefined,{timeout:50000});
   const before=await page.evaluate(()=>window.__residentPublic.starts.at(-1));
   assert.equal(before.accentScope,'island-resident');assert.equal(before.caption,before.context);assert(before.peak>.01);
   let exact=before;const allowed=new Set(islandResidentAccentUtterances.map(r=>JSON.stringify(r)));
   for(let i=0;i<4&&!allowed.has(JSON.stringify([exact.context.normalize('NFKC').trim(),exact.text.normalize('NFKC').trim()]));i++){
    const n=await page.evaluate(()=>window.__residentPublic.starts.length);
    await dialog.locator('[data-island-resident-next]').click();await page.waitForFunction(n=>window.__residentPublic.starts.length>n,n,{timeout:40000});
    exact=await page.evaluate(()=>window.__residentPublic.starts.at(-1));
    assert.equal(exact.caption,exact.context);assert.equal(exact.accentScope,'island-resident');
   }
   assert(allowed.has(JSON.stringify([exact.context.normalize('NFKC').trim(),exact.text.normalize('NFKC').trim()])),'actual page speech qualifies for exact standard correction');
   const n=await page.evaluate(()=>window.__residentPublic.starts.length);await dialog.locator('[data-island-resident-mute]').click();await page.waitForFunction(n=>window.__residentPublic.stops.includes(n-1),n);await page.waitForTimeout(400);
   assert.equal(await page.evaluate(()=>window.__residentPublic.starts.length),n);await rb(page,'閉じる').click();
   return {resident,first:before,correctedPage:exact,muted:true};
 }catch(e){await diagnostic(page,origin,'island',e);}finally{await context.close();}
}
async function normalRpg(origin){
 const context=await browser.newContext(browserOptions);const page=await context.newPage();page.setDefaultTimeout(90000);await instrument(page);
 try{
   await boot(page,origin);await normalTitle(page);
   await rb(page,'RPG').click();console.log(origin,'RPG normal title clicked');await rb(page,'ひとりで遊ぶ').click();
   const mode=page.locator('[data-gamepad-initial-scope^=mode-selection-]');
   await mode.waitFor();
   const calc=mode.getByRole('button',{name:'計算',exact:true});if(await calc.isVisible())await calc.click();
   const unit=mode.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first();await unit.click();
   await mode.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await page.locator('[data-gamepad-initial-scope=difficulty-selection] [data-gamepad-initial-choice]').first().click();
   await page.locator('[data-gamepad-initial-scope=character-selection] [data-gamepad-initial-choice]').first().click();
   await page.locator('[data-gamepad-initial-scope=relic-selection] [data-gamepad-initial-choice]').first().click();
   await rb(page,'今回は使わない').click();
   await page.locator('[data-testid=rpg-native-map]').waitFor();
   await page.locator('.rpg-movement-controls').waitFor();
   const talk=page.locator('.rpg-resident-quick button').first();
   for(const key of [...Array(5).fill('ArrowRight'),...Array(5).fill('ArrowDown'),...Array(10).fill('ArrowLeft'),...Array(10).fill('ArrowUp'),...Array(15).fill('ArrowRight')]){
    if(await talk.isVisible())break;
    await page.keyboard.press(key,{delay:160});await page.waitForTimeout(90);
   }
   await talk.waitFor();await talk.click();
   const scene=page.locator('[data-testid=resident-screen]');await scene.waitFor();
   const resident=await scene.locator('header h1').textContent();
   await scene.locator('.resident-controls nav').getByRole('button',{name:'おしゃべり',exact:true}).click();
   const starts=await page.evaluate(()=>window.__residentPublic.starts.length);
   await scene.locator('.resident-main-action').click();
   await page.waitForFunction(n=>window.__residentPublic.starts.length>n,starts,{timeout:50000});
   const heard=await page.evaluate(()=>window.__residentPublic.starts.at(-1));
   assert.equal(heard.accentScope,'rpg-resident');assert.equal(heard.caption,heard.context);assert(heard.peak>.01);
   const n=await page.evaluate(()=>window.__residentPublic.starts.length);await scene.locator('header button').click();await scene.waitFor({state:'detached'});
   await page.waitForFunction(n=>window.__residentPublic.stops.includes(n-1),n);
   await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>window.__residentPublic.starts.length),n);
   return {resident,first:heard,exitStopped:true};
 }catch(e){await diagnostic(page,origin,'rpg',e);}finally{await context.close();}
}
try{
 for(const origin of origins){
  if(process.env.PUBLIC_UI_ONLY!=='1')try{
   const values=await actualWorker(origin);
   for(const v of values){
    assert.equal(v.before.rate,24000);assert.equal(v.after.rate,24000);assert(v.after.peak>.01);assert.notEqual(v.before.sha,v.after.sha);
    assert.equal(v.before.sha,v.cross.sha,'scope never leaks to other game');assert.equal(v.unknownBefore.sha,v.unknownAfter.sha,'unknown full phrase fallback exact PCM');
   }
   report.worker.push({origin,values});
  }catch(e){report.failures.push({origin,stage:'public Worker',error:e.message});}
  for(const [stage,run] of [['Island normal entry',normalIsland],['RPG normal entry',normalRpg]]){
   try{report.ui.push({origin,stage,proof:await run(origin)});}catch(e){report.failures.push({origin,stage,error:e.message});}
  }
 }
}finally{await browser.close();await fs.writeFile(join(out,'receipt.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({http:report.http.map(x=>({origin:x.origin,count:x.rows.length,web:x.webManifest})),worker:report.worker.map(x=>({origin:x.origin,scopes:x.values.map(v=>v.scope)})),ui:report.ui,failures:report.failures},null,2));}
if(report.failures.length)process.exitCode=1;
