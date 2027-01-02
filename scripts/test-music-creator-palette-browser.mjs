import {goMusicFixture,waitForMusicStudio,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-palette'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:5320,hmr:false,watch:null},plugins:[{name:'music-creator-test',configureServer(s){
      s.middlewares.use('/music-creator-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml('/music-creator-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    '--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
  ]});
  const context=await browser.newContext({viewport:{width:1280,height:800},permissions:['microphone'],acceptDownloads:true,hasTouch:true});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(35000);
  const base='http://127.0.0.1:'+server.httpServer.address().port+'/music-creator-test';
  const button=name=>page.getByRole('button',{name,exact:true});
  const entry=button('学習ローグ ミュージッククリエイター');
  const panel=name=>page.locator('.ms-nav').getByRole('button',{name,exact:true});
  const openStudio=async()=>{await entry.click(); await waitForMusicStudio(page);};
  const oscillatorCount=()=>page.evaluate(()=>window.__musicOscillators.length);
  await page.addInitScript(() => {
    window.__musicOscillators=[];
    window.__recordedSources=[];
    const sourceStart=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(window.__musicListening&&this.context instanceof AudioContext&&this.buffer)window.__recordedSources.push({seconds:this.buffer.duration,rate:this.playbackRate.value});
      return sourceStart.apply(this,args);
    };
    window.__musicAnalysers=new Map();
    window.__musicListening=false;
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(at=0) {
      if(window.__musicListening&&this.context instanceof AudioContext) {
        window.__musicOscillators.push({delay:at-this.context.currentTime,hz:this.frequency.value});
      }
      return start.call(this,at);
    };
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(...args) {
      const target=args[0],ctx=this.context;
      const result=connect.apply(this,args);
      if(window.__musicListening&&ctx instanceof AudioContext&&target===ctx.destination) {
        let analyser=window.__musicAnalysers.get(ctx);
        if(!analyser){analyser=ctx.createAnalyser();analyser.fftSize=1024;window.__musicAnalysers.set(ctx,analyser);}
        connect.call(this,analyser);
      }
      return result;
    };
    window.__musicHasSound=()=>{
      for(const analyser of window.__musicAnalysers.values()){
        const samples=new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(samples);
        if(samples.some(x=>Math.abs(x)>.003))return true;
      }
      return false;
    };
  });
  await goMusicFixture(page,base);
  await openStudio();
  const counts=await page.evaluate(async()=>{
    const {renderProject,toWav}=await import('/src/music-creator/audio.ts');
    const {makeTrack,makeProject,INSTRUMENTS}=await import('/src/music-creator/project.ts');
    const {instrumentFamily,isDrumInstrument,isInstrument}=await import('/src/music-creator/instrumentVoices.ts');
    const {ACOUSTIC_INSTRUMENT_SAMPLES}=await import('/src/music-creator/acousticInstrumentSamples.ts');
    if(Object.keys(ACOUSTIC_INSTRUMENT_SAMPLES).length!==20||!Object.keys(ACOUSTIC_INSTRUMENT_SAMPLES).every(isInstrument))throw Error('Twenty acoustic voices must be selectable');
    const hashes=new Set(),families=new Set();
    for(const voice of INSTRUMENTS.filter(i=>i!=='recording')){
      const project={...makeProject('Sound','Voice'),bars:1};
      const track=makeTrack(voice,voice);
      track.notes=isDrumInstrument(voice)?[0,1,2,3].map(pitch=>({pitch,step:pitch*4})): [{pitch:0,step:0,length:4},{pitch:4,step:8,length:2}];
      project.tracks=[track];
      const render=await renderProject(project);
      const samples=render.getChannelData(0);
      if(!samples.some(v=>Math.abs(v)>.015)||samples.some(v=>!Number.isFinite(v)||Math.abs(v)>1))throw new Error('Invalid signal for '+voice);
      const wav=await toWav(render).arrayBuffer();
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',wav)).join(',');
      if(hashes.has(hash))throw new Error('Duplicate output for '+voice);
      hashes.add(hash);families.add(instrumentFamily(voice));
    }
    return {n:hashes.size,families:families.size,legacy:['keys','bell','bass','drums','recording'].every(isInstrument)};
  });
  assert(counts.n>=61&&counts.families>=7&&counts.legacy);
  const instrument=page.getByLabel('追加する楽器',{exact:true});
  await instrument.selectOption('electric-piano');
  assert.equal(await instrument.locator('optgroup').count(),8);
  await button('＋ トラックを追加').click();
  assert.match(await page.locator('.ms-focus-track').innerText(),/エレクトリックピアノ/);
  await page.evaluate(()=>window.__musicListening=true);
  await button('ド 1:1').click();
  await page.waitForFunction(()=>window.__musicOscillators.length>0&&window.__musicHasSound());
  const placed=await oscillatorCount();
  await button('ド 1:1').click();
  await page.waitForTimeout(70);
  assert.equal(await oscillatorCount(),placed,'Erasing a cell starts no new oscillator');
  await button('レ 1:2').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(n=>window.__musicOscillators.length>n,placed);
  assert.equal(await button('レ 1:2').getAttribute('aria-pressed'),'true');
  await button('レ 1:2').click();
  await page.setViewportSize({width:320,height:568});
  const beforeTap=await oscillatorCount();
  await button('ミ 1:3').tap();
  await page.waitForFunction(n=>window.__musicOscillators.length>n,beforeTap);
  assert.equal(await button('ミ 1:3').getAttribute('aria-pressed'),'true');
  await button('ミ 1:3').tap();
  await page.setViewportSize({width:1280,height:800});
  await panel('曲の管理').click();
  await page.getByLabel('曲の長さ（小節）',{exact:true}).selectOption('1');
  await panel('エディター').click();
  await button('くり返し').click();
  await button('▶ 曲を再生').click();
  await button('■ 停止').waitFor();
  await page.waitForFunction(()=>!document.querySelector('button[aria-label="■ 停止"]').disabled);
  assert(await button('ソ 1:16').isEnabled(),'Sequencer stays editable during a blank loop');
  await page.evaluate(()=>window.__musicOscillators.length=0);
  await button('ソ 1:16').click();
  await page.waitForFunction(()=>window.__musicOscillators.some(x=>x.delay>=.023&&Math.abs(x.hz-391.995)<1));
  await page.waitForFunction(()=>window.__musicOscillators.filter(x=>x.delay>=.023&&Math.abs(x.hz-391.995)<1).length>=2);
  await button('ソ 1:16').click();
  assert.equal(await button('ソ 1:16').getAttribute('aria-pressed'),'false');
  const rolled=await page.evaluate(()=>window.__musicOscillators.filter(x=>x.delay>=.023&&Math.abs(x.hz-391.995)<1).length);
  await page.waitForTimeout(2450);
  assert.equal(await page.evaluate(()=>window.__musicOscillators.filter(x=>x.delay>=.023&&Math.abs(x.hz-391.995)<1).length),rolled,
    'Erased note no longer schedules on the next loop');
  await button('■ 停止').click();
  await panel('ミックス').click();
  await page.getByLabel('音色',{exact:true}).selectOption('flute');
  await panel('エディター').click();
  assert.match(await page.locator('.ms-focus-track').innerText(),/フルート/);
  const notes=await page.evaluate(async()=>{
    const {RECORDED_DRUMS,drumMidiNote,drumSamplePath}=await import('/src/music-creator/recordedDrums.ts');
    const {midiNote,keyPitch}=await import('/src/music-creator/performanceInput.ts');
    const {renderProject,toWav}=await import('/src/music-creator/audio.ts');
    const {makeProject,makeTrack}=await import('/src/music-creator/project.ts');
    const {exportMidiData}=await import('/src/music-creator/dawFiles.ts');
    const {copyBarBlock,planBarPaste}=await import('/src/music-creator/barClipboard.ts');
    const recorded=new Set(),soloHashes=new Set();
    for(const kit of Object.keys(RECORDED_DRUMS))for(let pitch=0;pitch<8;pitch++){
      const path=drumSamplePath(kit,pitch);if(!path||recorded.has(path))throw Error('Repeated/missing actual sample');recorded.add(path);
      const project={...makeProject('Sound','Voice'),bars:1}, track=makeTrack(kit,kit);
      track.notes=[{pitch,step:0,velocity:.8}];project.tracks=[track];
      const output=await renderProject(project);
      if(!output.getChannelData(0).some(v=>Math.abs(v)>.016))throw Error('Silent recorded note');
      const bytes=new Uint8Array(await toWav(output).arrayBuffer());
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)).join(',');
      if(soloHashes.has(hash))throw Error('Duplicate sample audio');
      soloHashes.add(hash);
      const note=drumMidiNote(kit,pitch);
      if(midiNote(note,100,kit)?.pitch!==pitch)throw Error('Incorrect incoming GM drum mapping');
      const midi=exportMidiData(project);
      if(!midi.some((b,i)=>b===0x99&&midi[i+1]===note))throw Error('Incorrect exported GM drum mapping');
      if(pitch>=4&&planBarPaste(makeTrack('drums','Legacy'),0,copyBarBlock(track,0)).status!=='out-of-range')throw Error('Old kit cannot accept new out-of-range lane');
    }
    if(keyPitch('KeyK','drums')!==null||keyPitch('KeyK','recorded-jazz-kit')!==7)throw Error('Legacy/new pad count');
    return soloHashes.size;
  });
  assert.equal(notes,24);
  await instrument.selectOption('recorded-brush-kit');await button('＋ トラックを追加').click();
  await page.setViewportSize({width:320,height:568});
  await button('チャイナクラッシュ 1:1').tap();
  assert.equal(await button('チャイナクラッシュ 1:1').getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>window.__recordedSources.some(x=>x.rate===1&&x.seconds>1.3));
  await page.setViewportSize({width:1280,height:800});
  await instrument.selectOption('acousticPiano');await button('＋ トラックを追加').click();
  assert.match(await page.locator('.ms-focus-track').innerText(),/生ピアノ/);
  await page.evaluate(()=>window.__recordedSources.length=0);
  await button('レ 1:2').click();
  await page.waitForFunction(()=>window.__recordedSources.some(x=>Math.abs(x.rate-2**(2/12))<.001));
  assert.equal(await button('レ 1:2').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS '+counts.n+' distinct rendered instrument WAVs, 24 different recorded drum hits, family groups and legacy IDs, audible click/keyboard/touch entry, silent erase and live loop edits');
} finally {
  await browser?.close();
  await server?.close();
}
