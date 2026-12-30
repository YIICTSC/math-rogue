import {createRequire} from 'node:module';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,dirname,basename,extname} from 'node:path';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
const req=createRequire(resolve('package.json'));
const {build}=req('esbuild'),{chromium}=req('playwright');
const dir=resolve('src/mini-games/school-trpg/adventure');
const overlays=(process.env.FRONTIER_TEST_OVERLAY??'').split(':').filter(Boolean);
const plugin={name:'frontier-isolated-test-overlay',setup(b){
 b.onResolve({filter:/^\.\/?[A-Za-z][A-Za-z0-9]*(?:\.css)?$/},a=>{
  const filename=a.path.slice(2);for(const folder of overlays)for(const ext of (filename.endsWith('.css')?['']:['.ts','.tsx'])){
   const path=resolve(folder,filename+ext);
   if(a.resolveDir===dir&&existsSync(path))return {path:resolve(dir,filename+ext),namespace:'frontier-overlay',pluginData:path};
  }
 });
 b.onLoad({filter:/./,namespace:'frontier-overlay'},a=>({contents:readFileSync(a.pluginData,'utf8'),loader:a.path.endsWith('.css')?'text':a.path.endsWith('.tsx')?'tsx':'ts',resolveDir:dir}));
 b.onLoad({filter:/\.tsx?$/},a=>{
  if(dirname(a.path)!==dir)return;
  for(const folder of overlays){const path=resolve(folder,basename(a.path));if(existsSync(path))return {contents:readFileSync(path,'utf8'),loader:a.path.endsWith('.css')?'text':a.path.endsWith('.tsx')?'tsx':'ts',resolveDir:dir};}
 });
}};
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],loader:{'.css':'text'},plugins:overlays.length?[plugin]:[],stdin:{resolveDir:dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PeoplePanel} from './Town';
import {CityInterior} from './CityInterior';
import {MarketGuestPanel} from './MarketGuestPanel';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {residentsAt,dayAt,addressKey,atOffset} from './world';
import {residentMoment,MOMENTS} from './residentJournal';
import {frontierResidentVoice,frontierResidentLines,frontierResidentReading} from './residentVoice';
import {validFrontierHeroVoice} from './heroVoiceSettings';
import {marketGuestAt,marketGuest} from './marketGuests';
import {audioService} from '../../../services/audioService';
const check=(b,m)=>{if(!b)throw Error(m)};
const make=()=>startAdventure({...defaultCharacter(),name:'QA',portrait:'f1'},'npc');
let current={...make(),time:8,lastMealAt:8},root=createRoot(document.querySelector('main')),view='people';
const residents=new Set(),speeches=new Set(),voices=new Set();let modelCases=0;
for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]]){
 const address={world:current.location.world,x,y};
 for(const r of residentsAt(address)){
  residents.add(r.id);const config=frontierResidentVoice(r);
  check(validFrontierHeroVoice(config),'valid NPC voice');voices.add([config.voice,config.pitch,config.tempo,config.tone].join(':'));
  check(JSON.stringify(config)===JSON.stringify(frontierResidentVoice(r)),'stable profile');
  for(const moment of MOMENTS){
   const h=Array.from({length:24},(_,i)=>i).find(h=>residentMoment(r,h)===moment);
   check(h!==undefined,'resident moment exists');
   for(let day=0;day<2;day++){
    const test={...current,location:address,time:h+day*24};
    const lines=frontierResidentLines(test,r,'talk');
    check(lines.length===3&&lines.every(x=>x[0]&&x[1]&&x[2]&&frontierResidentReading(x)===x[0].normalize('NFKC')),'localized three-turn conversation');
    lines.forEach(x=>speeches.add(x[0]));modelCases++;
   }
  }
  for(const event of ['gift','assist','recruit','visit','travel']){
   const lines=frontierResidentLines(current,r,event);check(lines.length===3&&lines.every(x=>x.length===3),'event conversation');lines.forEach(x=>speeches.add(x[0]));modelCases++;
  }
 }
 for(let i=0;i<3;i++){
  const g=marketGuestAt(address,i);check(validFrontierHeroVoice(frontierResidentVoice(g.resident)),'guest profile');
  check(frontierResidentLines(current,g.resident,'guest-talk',g.origin).length===4,'guest travel story');modelCases++;
 }
}
check(residents.size===36&&voices.size>=6&&speeches.size>=65,'rich cast and varied lines');
window.modelCases={residents:residents.size,voices:voices.size,speeches:speeches.size,cases:modelCases};
const send=a=>{const next=play(current,a);if(next===current)return false;current=next;render();return true;};
function render(){
 const t=v=>v[0];
 root.render(view==='city'?<CityInterior key="city" s={current} t={t} send={send} id="market" direct exit={()=>{view='people';render()}} services={<small>Market</small>}/>:view==='guest'&&marketGuest(current)?<MarketGuestPanel key="guest" s={current} t={t} send={send} id={marketGuest(current).id}/>:<PeoplePanel key="people" state={current} send={send} t={t}/>);
}
window.openInterior=()=>{current={...make(),time:9,lastMealAt:9};view='city';render();};
window.openGuest=()=>{current={...make(),time:33,lastMealAt:33,gold:200};const near=atOffset(current.location,0);current.knownTowns[addressKey(near)]=near;view='guest';render();const g=marketGuest(current);check(!!g,'guest actual availability');return {id:g.id,voice:frontierResidentVoice(g.resident).voice};};
window.model=()=>({time:current.time,friend:current.friends,contacts:current.guestContacts});
window.mute=()=>audioService.setVoiceVolume(0);
window.unmute=()=>audioService.setVoiceVolume(1);
window.setTime=h=>{current={...current,time:h,lastMealAt:h};render()};
window.unmount=()=>root.unmount();
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const realModel=process.env.FRONTIER_REAL_CHIBI,shots=process.env.FRONTIER_NPC_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
let server,url='http://localhost/';
if(realModel){
 const mimes={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.gguf':'application/octet-stream','.json':'application/json','.tsv':'text/plain','.webp':'image/webp','.png':'image/png'};
 server=createServer((req,res)=>{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(path==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>')}
  if(path.includes('..')){res.statusCode=400;return res.end()}
  const file=resolve(path.startsWith('/kotoba-chibi/')?realModel:resolve('public'),'.'+path);
  try{const body=readFileSync(file);res.setHeader('Content-Type',mimes[extname(path)]??'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 for(const [width,height] of (realModel?[[390,844]]:[[390,844],[844,390],[1200,850]])){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // A deterministic silent worker reply, not real synthesized speech. Test only
  // UI -> actual shared speaker -> worker protocol, mixer and cancellation.
  if(realModel) await page.addInitScript(()=>{
   window.chibiRequests=[];window.chibiReplies=[];window.chibiStarted=[];
   const NativeWorker=window.Worker;
   window.Worker=class extends NativeWorker{
    constructor(url,opts){super(url,opts);this.chibi=String(url).includes('kotoba-chibi');if(this.chibi)this.addEventListener('message',e=>{const x=e.data;if(x.audio instanceof Float32Array){let peak=0,sq=0;for(const v of x.audio){peak=Math.max(peak,Math.abs(v));sq+=v*v;}window.chibiReplies.push({id:x.id,size:x.audio.length,sampleRate:x.sampleRate,peak,rms:Math.sqrt(sq/x.audio.length)});}});}
    postMessage(data,...args){if(this.chibi)window.chibiRequests.push({...data});return super.postMessage(data,...args);}
   };
   const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){const b=this.buffer;if(b&&b.numberOfChannels===1){let peak=0;for(const v of b.getChannelData(0))peak=Math.max(peak,Math.abs(v));window.chibiStarted.push({sampleRate:b.sampleRate,size:b.length,rate:this.playbackRate.value,peak})}return start.apply(this,args);};
  }); else await page.addInitScript(()=>{
   window.chibiRequests=[];window.chibiTerminated=0;
   window.Worker=class{
    constructor(url){this.url=String(url);}
    postMessage(data){window.chibiRequests.push({...data,url:this.url});setTimeout(()=>{if(!this.stopped)this.onmessage?.({data:{id:data.id,audio:new Float32Array(2400),sampleRate:24000}})},25);}
    terminate(){this.stopped=true;window.chibiTerminated++;}
   };
  });
  if(!realModel)await page.route('**/*',r=>{const pathname=new URL(r.request().url()).pathname;
   if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   const path=resolve('public','.'+pathname);return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await page.goto(url);await page.addStyleTag({path:resolve(dir,'adventure.css')});await page.addScriptTag({content:outputFiles[0].text});
  await page.locator('[data-resident-talk]').waitFor();
  const before=await page.evaluate(()=>window.model());
  assert.equal(await page.evaluate(()=>window.chibiRequests.length),0);
  await page.locator('[data-resident-talk]').tap();
  const panel=page.locator('[data-frontier-npc-conversation]');await panel.waitFor();
  assert.equal(await panel.getAttribute('data-frontier-npc-line'),'0');assert.equal(await panel.getAttribute('data-frontier-npc-voice'),'mio');
  await page.waitForFunction(()=>window.chibiRequests.length===1);
  if(shots){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(shots,'town-'+width+'x'+height+'.jpg'),type:'jpeg',quality:85});}
  if(realModel){
   await page.locator('[data-frontier-npc-status="completed"]').waitFor({timeout:45000});
   let proof=await page.evaluate(()=>({requests:window.chibiRequests,replies:window.chibiReplies,started:window.chibiStarted}));
   assert.equal(proof.requests[0].voice,'mio');
   assert(proof.replies[0].peak>.01&&proof.replies[0].rms>.001&&proof.started.some(v=>v.size===proof.replies[0].size&&v.sampleRate===proof.replies[0].sampleRate&&v.peak>.005));
   console.log('REAL NPC MIO',JSON.stringify(proof));
   assert.equal(await panel.getAttribute('data-frontier-npc-line'),'0');
   await panel.locator('[data-frontier-npc-close]').tap();
   await page.evaluate(()=>window.setTime(32));await page.locator('.sa-resident-picker select').selectOption({index:2});
   await page.locator('[data-resident-talk]').tap();await panel.waitFor();
   await page.locator('[data-frontier-npc-status="completed"]').waitFor({timeout:45000});
   proof=await page.evaluate(()=>({requests:window.chibiRequests,replies:window.chibiReplies,started:window.chibiStarted}));
   assert.equal(proof.requests.at(-1).voice,'yamato');assert(proof.replies.at(-1).peak>.01&&proof.replies.at(-1).rms>.001&&proof.started.some(v=>v.size===proof.replies.at(-1).size&&v.sampleRate===proof.replies.at(-1).sampleRate&&v.peak>.005));
   assert.notDeepEqual(proof.replies[0],proof.replies.at(-1));
   console.log('REAL NPC YAMATO',JSON.stringify(proof));
   assert.deepEqual(errors,[]);await page.close();continue;
  }
  await page.waitForTimeout(250);assert.equal(await panel.getAttribute('data-frontier-npc-line'),'0','do not auto-speak full conversation');
  const after=await page.evaluate(()=>window.model());assert.equal(after.time,before.time+1);
  await panel.locator('[data-frontier-npc-next]').tap();
  await page.waitForFunction(()=>window.chibiRequests.length>=2);assert.equal(await panel.getAttribute('data-frontier-npc-line'),'1');
  assert.equal((await page.evaluate(()=>window.model())).time,after.time,'dialogue pages do not repeat game action');
  await panel.locator('[data-frontier-npc-stop]').tap();assert.equal(await panel.getAttribute('data-frontier-npc-status'),'cancelled');
  await panel.locator('[data-frontier-npc-close]').tap();assert.equal(await panel.count(),0);
  await page.evaluate(()=>window.setTime(32));await page.locator('.sa-resident-picker select').selectOption({index:2});
  await page.locator('[data-resident-talk]').tap();await panel.waitFor();
  assert.equal(await panel.getAttribute('data-frontier-npc-voice'),'yamato');
  await page.waitForFunction(()=>window.chibiRequests.some(v=>v.voice==='yamato'));
  await page.evaluate(()=>window.mute());await panel.locator('[data-frontier-npc-next]').tap();
  await page.waitForTimeout(100);assert.equal(await panel.getAttribute('data-frontier-npc-status'),'cancelled');
  assert.ok((await page.evaluate(()=>window.modelCases)).speeches>=65);
  await page.evaluate(()=>{window.unmute();window.openInterior()});
  const cityTalk=page.locator('[data-interior-talk]');await cityTalk.waitFor();
  const cityBefore=await page.evaluate(()=>window.model());await cityTalk.tap();await panel.waitFor();
  assert.equal(await panel.getAttribute('data-frontier-npc-event'),'talk');
  if(shots){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(shots,'interior-'+width+'x'+height+'.jpg'),type:'jpeg',quality:85});}
  assert.equal((await page.evaluate(()=>window.model())).time,cityBefore.time+1);
  await page.evaluate(()=>window.openGuest());await page.locator('[data-guest-talk]').waitFor();
  const guestBefore=await page.evaluate(()=>window.model());await page.locator('[data-guest-talk]').tap();await panel.waitFor();
  assert.equal(await panel.getAttribute('data-frontier-npc-event'),'guest-talk');
  if(shots){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(shots,'guest-'+width+'x'+height+'.jpg'),type:'jpeg',quality:85});}
  const guestAfter=await page.evaluate(()=>window.model());assert.equal(guestAfter.time,guestBefore.time+1);
  assert.equal(Object.values(guestAfter.contacts)[0].talks,1);
  assert.equal(await panel.getAttribute('data-frontier-npc-line'),'0');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.deepEqual(errors,[]);
  console.log(width,height,await page.evaluate(()=>window.modelCases),'worker events',await page.evaluate(()=>window.chibiRequests.length));
  await page.close();
 }
}finally{await browser.close();if(server)await new Promise(r=>server.close(r));}
