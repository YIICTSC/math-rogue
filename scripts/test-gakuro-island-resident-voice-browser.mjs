import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-voice-'));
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
  // Track only the pre-rendered 22.05 kHz mono resident utterances, not BGM/click cues.
  const rawNow=Date.now,begin=rawNow(),fixed=Date.parse('2026-06-03T13:00:00+09:00');
  Date.now=()=>fixed+rawNow()-begin;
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
   if(b?.sampleRate===22050&&b.numberOfChannels===1&&b.duration>.9){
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
 await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/island-voice'+(process.env.ISLAND_VOICE_FALLBACK?'?fallback':''),{waitUntil:'domcontentloaded'});
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 const select=async()=>{
  await card.click();const entry=page.locator('[data-island-problem-entry]');
  await entry.getByRole('button',{name:'計算',exact:true}).click();
  await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await select();await b('はじめから').click();
 await b('島へ出発').click();await page.locator('[data-island-phase=field]').waitFor();
 const traces=()=>page.evaluate(()=>window.__islandVoiceTraces);
 const recent=(previous)=>page.waitForFunction(n=>window.__islandVoiceTraces.length>n,previous);
 assert.equal((await traces()).length,0,'no narration on board/start');
 const talk=page.locator('[data-island-talk]');
 const resident=page.getByRole('dialog',{name:'住民と話す'});
 const walk=async (skip=null)=>{
  const route=await page.evaluate(async skip=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=e.getIsland(state.seed);
   const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
   const queue=[[{x,z},[]]],seen=new Set([x+','+z]);
   for(const [p,keys] of queue){
    const closest=e.getResidents({...state,position:p}).map(r=>({r,d:Math.abs(r.x-p.x)+Math.abs(r.z-p.z)}))
      .filter(v=>v.d<=1).sort((a,b)=>a.d-b.d)[0];
    if(closest&&closest.r.id!==skip)return keys;
    for(const [dx,dz,key] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
     const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;if(!seen.has(id)&&e.canWalk(world,q)){seen.add(id);queue.push([q,[...keys,key]]);}
    }
   }
  },skip);
  assert(route,'another resident is walkable');
  for(const key of route)await page.keyboard.press(key);
 };
 await walk();await talk.waitFor();const a=await talk.getAttribute('data-island-talk');
 await talk.tap();await resident.waitFor();await recent(0);
 const expectedSpeech=async id=>page.evaluate(async id=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const c=await import('/src/mini-games/gakuro-island/residentLifeContext.ts');
  const v=await import('/src/mini-games/gakuro-island/islandResidentVoice.ts');
  const synth=await import('/src/rpg/residentVoiceSynth.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  const person=e.getResidents(state).find(person=>person.id===id);
  const line=v.islandResidentVoiceLine({...person,life:{seed:state.seed,context:c.residentLifeContext(state.seed,id,e.getConditions(state))}});
  const pcm=synth.renderResidentVoice(synth.residentVoiceMoras(line.reading),line.profile);
  const signature=Array.from(pcm.slice(1000,4500).filter((_,i)=>i%40===0),v=>Math.round(v*1000));
  return {text:line.ja,signature};
 },id);
 const firstExpected=await expectedSpeech(a);
 assert.equal(await resident.locator('blockquote').textContent(),firstExpected.text);
 const first=(await traces()).at(-1);
 assert.deepEqual(first.signature,firstExpected.signature,'caption and PCM share the selected authored variant');
 assert(first.peak>.03&&first.state==='running');
 const replay=resident.locator('[data-island-resident-replay]'),beforeReplay=(await traces()).length;
 await replay.tap();await recent(beforeReplay);
 assert((await traces()).at(-2).stopped,'rapid replay stops only previous clip');
 await b('閉じる').tap();await resident.waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.__islandVoiceTraces.at(-1)?.stopped);
 await walk(a);const secondId=await talk.getAttribute('data-island-talk');
 assert(secondId&&secondId!==a);
 const beforeSecond=(await traces()).length;
 await talk.tap();await resident.waitFor();await recent(beforeSecond);
 const second=(await traces()).at(-1);
 assert(second.peak>.03&&second.state==='running');
 assert.notDeepEqual(second.signature,first.signature);
 const secondExpected=await expectedSpeech(secondId);
 assert.equal(await resident.locator('blockquote').textContent(),secondExpected.text);
 assert.deepEqual(second.signature,secondExpected.signature);
 await page.screenshot({path:join(output,'resident-voice.png')});
 const count=(await traces()).length;
 await b('閉じる').tap();await resident.waitFor({state:'hidden'});
 await b('アイランドノート').click();
 const settings=b('設定').first();await settings.click();
 const audio=page.getByRole('checkbox',{name:'音楽と効果音'});await audio.uncheck();
 await b('閉じる').tap();await talk.tap();await resident.waitFor();
 assert.equal(await replay.count(),0);
 await page.waitForTimeout(600);assert.equal((await traces()).length,count);
 await b('閉じる').tap();await b('島のタイトルへ').click();await b('はじめから').waitFor();
 assert((await traces()).every(t=>t.stopped));
 assert.deepEqual(errors,[]);
 console.log('PASS real Island entry, two residents, nonzero distinct native PCM, rapid replay, close, mute, title exit and no idle narration',a,secondId,output);
}finally{await browser?.close();await vite?.close();}
