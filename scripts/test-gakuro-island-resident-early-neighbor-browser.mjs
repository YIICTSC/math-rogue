import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-resident-early-voice-'));
await mkdir(output,{recursive:true});
let vite,browser;
try {
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:Number(process.env.ISLAND_VOICE_PORT)||4194,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-voice',configureServer(s){s.middlewares.use('/island-voice',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-voice','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:420,height:860},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(40000);
 await page.addInitScript(()=>{
  // Track only the pre-rendered 24 kHz Chibi mono resident utterances, not BGM/click cues.
  const rawNow=Date.now,begin=rawNow(),fixed=Date.parse('2026-06-03T13:00:00+09:00');
  Date.now=()=>window.__islandSceneClock??(fixed+rawNow()-begin);
  if(new URLSearchParams(location.search).has('fallback')) {
   const getContext=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return String(type).includes('webgl')?null:getContext.call(this,type,...args);
   };
  }
  const records=[];window.__islandVoiceTraces=records;
  const ids=new WeakMap(),rawStart=AudioBufferSourceNode.prototype.start,rawStop=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(...args){
   const b=this.buffer;
   if(b?.sampleRate===24000&&b.numberOfChannels===1&&b.duration>.9){
    const pcm=b.getChannelData(0),region=pcm.slice(1000,4500);
    const signature=Array.from(region.filter((_,i)=>i%40===0),v=>Math.round(v*1000));
    const trace={duration:b.duration,state:this.context.state,signature,stopped:false,peak:Math.max(...region.map(Math.abs))};
    ids.set(this,trace);records.push(trace);
   }
   return rawStart.apply(this,args);
  };
  AudioBufferSourceNode.prototype.stop=function(...args){
   const trace=ids.get(this);if(trace)trace.stopped=true;
   return rawStop.apply(this,args);
  };
 });

 const b=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/island-voice?fallback',{waitUntil:'domcontentloaded'});
 const district=process.env.ISLAND_RESIDENT_SCENE_LANE;
 const fixture=await page.evaluate(async district=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const c=await import('/src/mini-games/gakuro-island/residentLifeContext.ts');
  const d=await import('/src/mini-games/gakuro-island/residentDailyScenes.ts');
  const p=await import('/src/mini-games/gakuro-island/islandResidentProgression.ts');
  const v=await import('/src/mini-games/gakuro-island/islandResidentVoice.ts');
  const r=await import('/src/mini-games/gakuro-island/residentErrands.ts');

  const id=district==='late'?'nagiha':district==='tide'?'chidori':district==='shore'?'kasane':district==='routine'?'kanata':district==='established'?'akane':'takumi',days=district==='late'?224:district==='tide'?386:district==='shore'?123:district==='routine'?60:district==='established'?22:4,seed='ribbon-river',start=Date.parse('2026-11-01T08:30:00+09:00');
  let progress=e.createIsland({seed,mode:'real',name:'こもれび島',playerName:'テスト',avatar:'magic-minato'},start);
  progress={...progress,residentProgression:p.newIslandResidentProgression()};
  for(let day=1;day<=days;day++)progress=p.playIslandResidentDay(progress,day);
  const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
  for(let offset=days;offset<(district==='late'||district==='tide'?days+215:district==='shore'?days+120:120);offset++){
   const now=start+offset*86400000+((district==='routine'||district==='shore'||district==='late'||district==='tide')?[0,20,85,285,355,410][offset%6]*60000:0);
   const state=e.tickIsland(progress,now,0,true);
   const context=c.residentLifeContext(seed,id,e.getConditions(state)),scene=d.residentDailyScene(seed,id,context);
   if(!scene)continue;
   const neighbors=e.getResidents(state),speaker=neighbors.find(x=>x.id===id);
   if(!speaker)continue;
   const world=e.getIslandForState(state);
   const position=world.tiles.find(pos=>distance(pos,speaker)<=1&&e.canWalk(world,pos)&&
    neighbors.filter(n=>distance(pos,n)<=1).sort((a,b)=>distance(pos,a)-distance(pos,b))[0]?.id===id);
   if(!position)continue;
   const save={...state,position:{x:position.x,z:position.z}};
   const errand=r.residentErrand(save,id);
   const line=v.islandResidentVoiceLine({...speaker,activity:errand?.status==='completed'?undefined:errand?.activity,life:{seed,context}});
   const sceneIndex=line.turns.findIndex(turn=>turn.ja===scene[0]);if(sceneIndex<0)throw Error('authored scene missing from pages');
   const selected=line.turns[sceneIndex],base=new URL('/kotoba-chibi/',location.href);
   const {load}=await import(new URL('js/tts.mjs',base).href);
   const {contextualReader}=await import(new URL('accent-context.mjs',base).href);
   const engine=await load('chibi-tts',{base:base.href});const prior=engine.reader;engine.reader=contextualReader(prior,selected.reading,selected.ja);
   let pcm;try{pcm=engine.speak(selected.reading,{voice:line.profile.model,speed:line.profile.tempo/line.profile.rate}).audio;}finally{engine.reader=prior;}
   const signature=Array.from(pcm.slice(1000,4500).filter((_,i)=>i%40===0),sample=>Math.round(sample*1000));
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(save));
   window.__islandSceneClock=now;
   return {id,context,scene:scene[0],caption:selected.ja,pageIndex:sceneIndex,signature};
  }
 },district);
 assert(fixture,'a new contextual scene must be naturally reachable');
 assert.match(fixture.scene,district==='late'?/曇りの朝、商店でひも|家のそばで結んだひも/:district==='tide'?/桟橋の泡が一つだけ|案内所で雨粒の輪/:district==='shore'?/商店の窓で短いリボン|桟橋で三本のリボン/:district==='routine'?/朝の散歩で二つの雲|空の記録に、小さな矢印/:district==='established'?/晴れた朝、値札|曇り空の下で色見本/:/軒下で板を合わせたら|静かな日は、仕上げた板/);
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
 const entry=page.locator('[data-island-problem-entry]');
 await entry.getByRole('button',{name:'計算',exact:true}).click();
 await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
 await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 await page.getByRole('button',{name:/つづきから.*こもれび島/}).click();
 const talk=page.locator('[data-island-talk='+fixture.id+']');
 const dialog=page.getByRole('dialog',{name:'住民と話す'});
 await talk.tap();await dialog.waitFor();
 for(let index=0;index<fixture.pageIndex;index++)await dialog.locator('[data-island-resident-next]').tap();
 assert.equal(await dialog.locator('blockquote').textContent(),fixture.caption);
 assert((await dialog.locator('blockquote').textContent()).includes(fixture.scene));
 await page.waitForFunction(signature=>JSON.stringify(window.__islandVoiceTraces.at(-1)?.signature)===JSON.stringify(signature),fixture.signature);
 const first=await page.evaluate(()=>window.__islandVoiceTraces.at(-1));
 assert.deepEqual(first.signature,fixture.signature);
 assert(first.peak>.03&&first.state==='running');
 await page.screenshot({path:join(output,fixture.id+'-context-dialogue.png'),timeout:15000,animations:'disabled'});
 await b('閉じる').tap();await dialog.waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.__islandVoiceTraces.at(-1).stopped);
 assert.deepEqual(errors,[]);
 console.log('PASS real Island entry and resume, contextual subtitle and exact Chibi PCM, stop on close',fixture.id,fixture.context,output);
}finally{await browser?.close();await vite?.close();}
