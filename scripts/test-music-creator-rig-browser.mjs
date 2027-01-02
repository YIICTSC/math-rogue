import {goMusicFixture,waitForMusicStudio,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-creator'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'music-creator-test',configureServer(s){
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
  await page.addInitScript(()=>{
    const counters={capture:0,source:0,route:0,dry:0};
    window.rigCounters=counters;
    const media=navigator.mediaDevices,capture=media.getUserMedia.bind(media);
    media.getUserMedia=async options=>{counters.capture++;return (window.rigStream=await capture(options));};
    const make=AudioContext.prototype.createMediaStreamSource;
    AudioContext.prototype.createMediaStreamSource=function(...args){
      counters.source++;
      const node=make.apply(this,args),original=node.connect.bind(node);
      node.connect=(...next)=>{
        const destination=next[0];
        if (destination instanceof AudioWorkletNode || destination instanceof ScriptProcessorNode) counters.dry++;
        else counters.route++;
        return original(...next);
      };
      return node;
    };
  });
  await goMusicFixture(page,base);
  await openStudio();
  await panel('トラック').click();
  await page.getByLabel('追加する楽器',{exact:true}).selectOption('recording');
  await button('＋ トラックを追加').click();
  const settings=page.locator('.ms-record-fx');
  const monitor=settings.getByRole('checkbox',{name:'ヘッドホンで録音中に聴く',exact:true});
  await button('ギター・ベース').click();
  const preset=page.getByLabel('ギター・ベース音色',{exact:true});
  await preset.selectOption('stack-lead');
  await settings.locator('[data-rig-amp=stack]').waitFor();
  const pedal=button('オクターブ・ファズ');
  assert.equal(await pedal.getAttribute('aria-pressed'),'false');
  const shots=process.env.MUSIC_CREATOR_SCREENSHOT_DIR;
  if(shots){
    await fs.mkdir(shots,{recursive:true});
    await settings.locator('.ms-rig-amp').scrollIntoViewIfNeeded();
    await page.screenshot({path:shots+'/music-rig-desktop.png'});
    await settings.locator('.ms-stomps').scrollIntoViewIfNeeded();
    await page.screenshot({path:shots+'/music-rig-desktop-pedals.png'});
  }
  await button('● マイクで録音').click();
  await button('■ 録音を終了').waitFor();
  await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(()=>window.rigCounters),{capture:1,source:1,route:0,dry:1});
  await button('■ 録音を終了').click();
  await page.locator('.ms-clip').first().waitFor();
  await monitor.check();
  await button('● マイクで録音').click();
  await button('■ 録音を終了').waitFor();
  assert(await monitor.isEnabled());
  assert(await pedal.isEnabled());
  await pedal.click();
  assert.equal(await pedal.getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>window.rigCounters.route===2);
  assert.deepEqual(await page.evaluate(()=>window.rigCounters),{capture:2,source:2,route:2,dry:2});
  await monitor.uncheck();
  assert(await monitor.isDisabled(),'The live monitor can be cut immediately but not re-enabled mid-take');
  await page.waitForTimeout(550);
  await button('■ 録音を終了').click();
  await page.locator('.ms-clip').nth(1).waitFor();
  assert(await page.evaluate(()=>window.rigStream.getTracks().every(x=>x.readyState==='ended')));
  await page.setViewportSize({width:370,height:720});
  await preset.selectOption('bass-studio');
  await settings.locator('[data-rig-amp=bass]').waitFor();
  assert(await settings.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Mobile rig fits its panel');
  if(shots){
    await settings.locator('.ms-rig-amp').scrollIntoViewIfNeeded();
    await page.screenshot({path:shots+'/music-rig-phone.png'});
    await settings.locator('[data-rig-pedal=chorus]').scrollIntoViewIfNeeded();
    await page.screenshot({path:shots+'/music-rig-phone-pedals.png'});
  }
  await button('ボイス・そのほか').tap();
  await page.getByLabel('プリセット',{exact:true}).selectOption('robot');
  await button('ギター・ベース').tap();
  await preset.selectOption('bass-space');
  await page.getByRole('button',{name:/曲を保存/}).click();
  await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  const pcm=await page.evaluate(async()=>{
    const {connectRecordingEffects}=await import('/src/music-creator/recordingEffects.ts');
    const {loadProjects}=await import('/src/music-creator/library.ts');
    const track=(await loadProjects())[0].tracks.find(t=>t.instrument==='recording');
    const render=async fx=>{
      const ctx=new OfflineAudioContext(1,48000,48000),source=ctx.createBufferSource();
      source.buffer=ctx.createBuffer(1,48000,48000);
      const data=source.buffer.getChannelData(0);
      for(let i=0;i<9600;i++)data[i]=.28*Math.sin(2*Math.PI*110*i/48000)+.11*Math.sin(2*Math.PI*2500*i/48000);
      const rig=connectRecordingEffects(ctx,ctx.destination,fx,120);
      source.connect(rig.input);source.start();
      const buffer=await ctx.startRendering(),raw=buffer.getChannelData(0);
      const rms=(from,to)=>Math.sqrt(raw.slice(from,to).reduce((acc,x)=>acc+x*x,0)/(to-from));
      return {body:rms(1000,9000),tail:rms(12500,30000),peak:raw.reduce((high,x)=>Math.max(high,Math.abs(x)),0),fingerprint:Array.from(raw.slice(500,560))};
    };
    const dry=await render(),bypass=await render({...track.effects,bypass:true}),bass=await render(track.effects);
    const guitar=await render({rig:{model:'stack',cabinet:'stack',gain:.8},drive:.42,delay:.6});
    return {dry,bypass,bass,guitar,clips:track.clips.map(c=>c.audio.size),model:track.effects.rig.model,cab:track.effects.rig.cabinet};
  });
  assert.deepEqual(pcm.bypass,pcm.dry);
  assert.notDeepEqual(pcm.bass.fingerprint,pcm.dry.fingerprint);
  assert.notDeepEqual(pcm.bass.fingerprint,pcm.guitar.fingerprint);
  assert(pcm.guitar.tail>0.001&&pcm.guitar.peak<1);
  assert.equal(pcm.model,'bass');assert.equal(pcm.cab,'bass');
  assert(pcm.clips.length===2&&pcm.clips.every(size=>size>0));
  await panel('出力・BGM').click();
  const downloading=page.waitForEvent('download');
  await button('WAVを書き出す').click();
  const wav=await fs.readFile(await (await downloading).path());
  assert.equal(wav.subarray(0,4).toString(),'RIFF');
  assert(wav.subarray(44).some(n=>n!==0));
  assert.deepEqual(errors,[]);
  console.log('PASS desktop and phone rig, live monitored pedal update with dry stream capture, monitor opt-in and cleanup, saved rig/2 blobs, bypass PCM and guitar vs bass signal, legacy voice preset, WAV.');
} finally {await browser?.close();await server?.close();}
