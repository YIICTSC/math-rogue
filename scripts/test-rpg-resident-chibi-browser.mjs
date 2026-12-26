import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const file=`.rpg-chibi-resident-${process.env.RPG_CHIBI_ENGINE||'chromium'}-${process.pid}-${Date.now()}.tsx`;
const errors=[];
let server,browser;
try{
 const source=await fs.readFile('scripts/test-rpg-mobile-browser.mjs','utf8');
 const fixture=source.match(/const fixture=`([\s\S]*?)`;\r?\nlet server/)[1]
   .replace('render(<App/>)','render(<React.StrictMode><App/></React.StrictMode>)');
 await fs.writeFile(file,fixture);
 server=await createServer({appType:'custom',cacheDir:'.vite-rpg-chibi-entry-'+(process.env.RPG_CHIBI_ENGINE||'chromium'),optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom/client','react/jsx-runtime','peerjs','three']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'rpg-chibi-entry-test',configureServer(s){s.middlewares.use('/resident-chibi',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.url,`<html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="root"></div><script type="module" src="/${file}"></script></body></html>`));});}}],logLevel:'error'});
 await server.listen();
 const engine=process.env.RPG_CHIBI_ENGINE==='webkit'?'webkit':'chromium';
 browser=await (engine==='webkit'?webkit:chromium).launch({...((engine==='chromium'&&process.env.CHROMIUM_PATH)?{executablePath:process.env.CHROMIUM_PATH}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}: {})});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(90000);page.on('pageerror',e=>{errors.push(e.message);console.error('Browser error',e.message);});
 await page.addInitScript(()=>{
   window.chibiJobs=[];window.voicesStarted=[];window.voicesStopped=[];window.deviceCalls=[];
   const NativeWorker=window.Worker;
   window.Worker=class extends NativeWorker{
     constructor(url,...args){super(url,...args);this.chibi=String(url).includes('kotoba-chibi/worker.js');}
     postMessage(value,...args){if(this.chibi)window.chibiJobs.push({...value,at:Date.now()});return super.postMessage(value,...args);}
   };
   const originalStart=AudioBufferSourceNode.prototype.start,originalStop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer?.sampleRate===24000&&this.buffer.numberOfChannels===1){
       let peak=0;for(const v of this.buffer.getChannelData(0))peak=Math.max(peak,Math.abs(v));
       const speaker=document.querySelector('.resident-speech')?.dataset.speaker;
       const caption=document.querySelector('.resident-speech p')?.textContent;
       window.voicesStarted.push({source:this,rate:this.playbackRate.value,frames:this.buffer.length,peak,speaker,caption,at:Date.now()});
     }
     return originalStart.apply(this,args);
   };
   AudioBufferSourceNode.prototype.stop=function(...args){if(window.voicesStarted.some(v=>v.source===this))window.voicesStopped.push({source:this,at:Date.now()});return originalStop.apply(this,args);};
   if('speechSynthesis' in window){
     const old=window.speechSynthesis.speak.bind(window.speechSynthesis);
     window.speechSynthesis.speak=u=>{if(u.text.trim())window.deviceCalls.push(u.text);return old(u);};
   }
 });
 console.log('Opening real RPG fixture');
 await page.goto(server.resolvedUrls.local[0]+'resident-chibi');
 // The actual current solo entry starts practice automatically.
 await page.waitForFunction(()=>window.room?.world?.town?.walkers?.['resident-mina']);console.log('Actual world ready');
 await page.evaluate(async()=>{window.prepare();const {audioService}=await import('/src/services/audioService.ts');window.testAudio=audioService;audioService.setVoiceVolume(.65);});
 const open=async(id,name)=>{
   await page.evaluate(({id})=>{
     const w=window.room.world,me=w.players.local;
     me.x=20;me.y=20;me.life.energy=6;me.life.lastAction=0;
     me.profile={...me.profile,visualTheme:'elementary',character:'WARRIOR',image:''};
     for(const [key,walker] of Object.entries(w.town.walkers)){
       const x=key===id?21:29; Object.assign(walker,{x,y:20,homeX:x,homeY:20,goalX:x,goalY:20,next:w.life.time+300,activity:'look'});
     }
     if(!w.town.bonds.some(b=>b.people.includes('local')&&b.people.includes(id)))w.town.bonds.push({people:['local',id],friendship:60,lastTalk:0});
     else w.town.bonds.find(b=>b.people.includes('local')&&b.people.includes(id)).lastTalk=0;
     window.room.emit();
   },{id});
   await page.locator('.rpg-resident-quick button').filter({hasText:name}).click();
   const scene=page.locator('[data-testid=resident-screen]');
   await scene.waitFor();
   await page.waitForFunction(id=>window.room.world.town.encounters?.local?.target===id,id);
   assert.equal(await scene.locator('header h1').textContent(),name);
 };
 const close=async()=>{
   await page.locator('.resident-screen header button').click();
   await page.locator('.resident-screen').waitFor({state:'detached'});
   await page.waitForFunction(()=>!window.room.world.town.encounters?.local);
 };
 await open('resident-mina','ミナ');console.log('Mina encounter opened');
 // Real resident scene stays within safe vertical/horizontal/desktop bounds.
 for(const [width,height]of [[320,568],[390,844],[568,320],[844,390],[1440,900]]){
   await page.setViewportSize({width,height});console.log('Viewport',width,height);
   for(const label of (width===390 ? ['おしゃべり','贈り物','お出かけ','言葉を教える','住人と暮らす'] : ['おしゃべり'])){
     await page.locator('.resident-controls nav').getByRole('button',{name:label,exact:true}).click();
     const fit=await page.locator('.resident-screen').evaluate(el=>({w:el.clientWidth,h:el.clientHeight,scroll:el.scrollWidth}));
     assert.equal(fit.w,width);assert.equal(fit.h,height);assert.ok(fit.scroll<=width+1);
     for(const button of await page.locator('.resident-controls nav button').all())assert.ok((await button.boundingBox()).height>=43.9);
   }
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('.resident-controls nav').getByRole('button',{name:'おしゃべり',exact:true}).click();
 const report=[];
 async function speak(id,expected,kind='talk'){
   console.log('Start encounter voice',id,kind);
   const before=await page.evaluate(()=>({jobs:window.chibiJobs.length,starts:window.voicesStarted.length,device:window.deviceCalls.length}));
   if(kind==='story')await page.getByRole('button',{name:'小さな出来事',exact:true}).click();
   else await page.locator('.resident-main-action').click();
   await page.waitForFunction(({jobs,id})=>window.chibiJobs.length>jobs&&window.room.world.social.talks.at(-1)?.people.includes(id),{jobs:before.jobs,id});
   await page.waitForFunction(n=>window.voicesStarted.length>n,before.starts);
   const hit=await page.evaluate(({jobs,starts,device,id})=>{
     const job=window.chibiJobs[jobs],v=window.voicesStarted[starts],talk=window.room.world.social.talks.at(-1);
     return {voice:job.voice,speed:job.speed,context:job.context,reading:job.text,accentScope:job.accentScope,rate:v.rate,peak:v.peak,frames:v.frames,speaker:v.speaker,caption:v.caption,
       actual:talk.lines.find(l=>l.speaker===id)?.text,device:window.deviceCalls.length-device,count:window.chibiJobs.length-jobs};
   },{...before,id});
   assert.equal(hit.voice,expected.voice);assert.ok(Math.abs(hit.rate-expected.rate)<1e-6);assert.ok(Math.abs(hit.speed-expected.tempo/expected.rate)<1e-6);
   assert.equal(hit.context,hit.actual);assert.equal(hit.accentScope,'rpg-resident','actual canon resident requests the scoped accent table');assert.equal(hit.caption,hit.actual);assert.equal(hit.speaker,'resident');assert.equal(hit.device,0);
   assert.ok(hit.peak>.01&&hit.peak<=1&&hit.frames>1000);assert.equal(hit.count,1,'the first resident line only, not an entire conversation');
   report.push({id,...hit});console.log('Real current-line PCM',id,hit.rate,hit.frames);
   return before;
 }
 const first=await speak('resident-mina',{voice:'mio',tempo:.94,rate:.93});
 await close();console.log('Mina encounter closed');
 await page.waitForFunction(starts=>window.voicesStopped.some(v=>v.source===window.voicesStarted[starts]?.source),first.starts);
 const stopped=await page.evaluate(()=>({jobs:window.chibiJobs.length,starts:window.voicesStarted.length}));
 await page.waitForTimeout(900);
 assert.deepEqual(await page.evaluate(()=>({jobs:window.chibiJobs.length,starts:window.voicesStarted.length})),stopped,'closed encounter cannot emit later lines');
 await open('resident-ao','アオ');
 const second=await speak('resident-ao',{voice:'yamato',tempo:1.18,rate:1.21},'story');
 // New room snapshots, including a saved/reloaded equivalent state, never
 // replay already heard dialogue IDs or reset the current line.
 const beforeDuplicate=await page.evaluate(()=>window.chibiJobs.length);
 await page.evaluate(()=>{window.room.world.social=JSON.parse(JSON.stringify(window.room.world.social));window.room.emit();});
 await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.chibiJobs.length),beforeDuplicate);
 await page.evaluate(()=>window.testAudio.setVoiceVolume(0));
 await page.waitForFunction(starts=>window.voicesStopped.some(v=>v.source===window.voicesStarted[starts]?.source),second.starts);
 // Finish the actual narrative choice while muted, rather than editing the
 // saved story state or leaving an unfinished story to block another resident.
 await page.locator('.resident-story button').first().click();
 await page.waitForFunction(()=>!window.room.world.town.stories?.local);
 await close();
 await page.evaluate(()=>window.testAudio.setVoiceVolume(.65));
 await open('resident-ren','レン');
 // Close immediately after queuing a real host-authored new talk. A slow
 // model response, on WebKit or Chromium, cannot start after leaving.
 const queued=await page.evaluate(()=>({jobs:window.chibiJobs.length,starts:window.voicesStarted.length}));
 await page.locator('.resident-main-action').click();
 await page.waitForFunction(n=>window.chibiJobs.length>n,queued.jobs);
 await close();
 const countAfterClose=await page.evaluate(()=>window.voicesStarted.length);
 await page.waitForTimeout(900);assert.equal(await page.evaluate(()=>window.voicesStarted.length),countAfterClose);
 if(countAfterClose>queued.starts)await page.waitForFunction(n=>window.voicesStopped.some(v=>v.source===window.voicesStarted[n]?.source),queued.starts);
 await open('resident-nemu','ネム');
 await speak('resident-nemu',{voice:'mio',tempo:.83,rate:.87},'story');
 await close();
 assert.deepEqual(errors,[]);
 console.log('Real RPG resident encounter Chibi',engine,JSON.stringify(report));
 console.log('RPG resident real encounter passed: 5 viewports, current Japanese line, distinct cast, old player silence, replacement/exit/mute, saved snapshot dedupe.');
}finally{await browser?.close();await server?.close();await fs.rm(file,{force:true});}
