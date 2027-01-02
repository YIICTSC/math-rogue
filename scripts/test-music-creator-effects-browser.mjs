import {goMusicFixture,waitForMusicStudio,reloadMusicFixture,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let vite,browser;
try {
  vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-creator-fx'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'recording-effects-test',configureServer(s){
      s.middlewares.use('/music-effects-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml('/music-effects-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
      });
    }}]});
  await vite.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  const page=await browser.newPage({viewport:{width:390,height:844},permissions:['microphone']});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async constraints=>{ window.fxMic=await get(constraints); return window.fxMic; };
    const create=AudioContext.prototype.createMediaStreamSource;
    AudioContext.prototype.createMediaStreamSource=function(...args) {
      window.fxMonitorStarted=(window.fxMonitorStarted||0)+1;
      return create.apply(this,args);
    };
  });
  const button=name=>page.getByRole('button',{name,exact:true});
  const tab=name=>page.locator('.ms-nav').getByRole('button',{name,exact:true});
  const open=async()=>{await button('学習ローグ ミュージッククリエイター').click();await waitForMusicStudio(page);};
  await goMusicFixture(page,'http://127.0.0.1:'+vite.httpServer.address().port+'/music-effects-test');
  await open();
  await page.getByLabel('追加する楽器').selectOption('recording');
  await button('＋ トラックを追加').click();
  await button('ボイス・そのほか').click();
  const preset=page.getByLabel('プリセット');
  const monitor=page.getByLabel('ヘッドホンで録音中に聴く');
  assert.equal(await preset.inputValue(),'clean');
  assert.equal(await monitor.isChecked(),false);
  await preset.selectOption('space');
  await page.getByText('エフェクトを調整',{exact:true}).click();
  const bypass=page.getByLabel('バイパス（原音）');
  const drive=page.getByRole('slider',{name:'オーバードライブ',exact:true});
  const cabinet=page.getByRole('slider',{name:'ギターアンプ風',exact:true});
  await preset.selectOption('amp');
  assert.equal(await drive.inputValue(),'0.72');
  assert.equal(await cabinet.inputValue(),'0.82');
  await bypass.check();
  assert.equal(await drive.inputValue(),'0.72','Bypass preserves knob settings');
  await bypass.uncheck();
  await preset.selectOption('synth');
  assert.equal(await page.getByRole('slider',{name:'シンセ声',exact:true}).inputValue(),'0.88');
  const fit=await page.locator('.ms-record-fx').evaluate(node=>node.scrollWidth<=node.clientWidth+1);
  assert(fit,'Recording controls fit a phone viewport');
  await preset.selectOption('space');
  const delay=page.getByRole('slider',{name:'ディレイ',exact:true});
  assert.equal(await delay.inputValue(),'0.3');
  await delay.fill('0.8');
  assert.equal(await preset.inputValue(),'custom');
  await monitor.check();
  await page.getByText('スピーカーを切り、ヘッドホンを使ってください。録音には原音だけを保存します。',{exact:true}).waitFor();
  await button('● マイクで録音').click();
  await button('■ 録音を終了').waitFor();
  assert.equal(await page.evaluate(()=>window.fxMonitorStarted),1);
  assert(await delay.isEnabled(),'Effects can be adjusted without modifying the dry capture');
  await page.waitForTimeout(650);
  await button('■ 録音を終了').click();
  await page.locator('.ms-clip').waitFor();
  assert(await page.evaluate(()=>window.fxMic.getTracks().every(t=>t.readyState==='ended')));
  await button('曲を保存').click();
  await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  const sound=await page.evaluate(async()=>{
    const lib=await import('/src/music-creator/library.ts');
    const {renderProject,toWav}=await import('/src/music-creator/audio.ts');
    const {connectRecordingEffects,hasRecordingEffects,normalizeRecordingEffects,RECORDING_EFFECTS}=await import('/src/music-creator/recordingEffects.ts');
    const [project]=await lib.loadProjects();
    const clipTrack=project.tracks.find(t=>t.instrument==='recording');
    const clip=clipTrack.clips[0];
    const rawBytes=await clip.audio.arrayBuffer();
    const clean={...project,tracks:project.tracks.map(t=>({...t,effects:undefined}))};
    const byTrack=setting=>({...clean,tracks:clean.tracks.map(t=>({...t,effects: t.id===clipTrack.id?setting:undefined}))});
    const wet=await renderProject(project), dry=await renderProject(clean);
    const fullDiff=(a,b)=>a.getChannelData(0).reduce((s,x,i)=>s+Math.abs(x-b.getChannelData(0)[i]),0);
    const tail=(buf,after)=>buf.getChannelData(0).subarray(Math.round(after*buf.sampleRate)).reduce((s,x)=>s+x*x,0);
    const independent={};
    for (const [key] of RECORDING_EFFECTS) {
      const single=await renderProject(byTrack({...normalizeRecordingEffects(),[key]:.8}));
      independent[key]=fullDiff(dry,single);
    }
    const late={...project,tracks:project.tracks.map(t=>({...t,clips:t.clips.map(c=>({...c,start:3.75}))}))};
    const lateFull=await renderProject(late);
    const latePart=await renderProject(late,1,2);
    const offset=Math.round(16*15/project.bpm*lateFull.sampleRate);
    const partDiff=latePart.getChannelData(0).reduce((sum,v,i)=>sum+Math.abs(v-lateFull.getChannelData(0)[offset+i]),0);
    const draw=async(fx,bpm,source)=>{
      const sampleRate=24000;
      const ctx=new OfflineAudioContext(1,24000,sampleRate);
      const graph=connectRecordingEffects(ctx,ctx.destination,fx,bpm);
      const signal=ctx.createBuffer(1,12000,sampleRate);
      const samples=signal.getChannelData(0);
      if(source==='impulse') samples[1200]=.7;
      if(source==='loud') for(let i=0;i<samples.length;i++) samples[i]=2*Math.sin(i*.075);
      const input=ctx.createBufferSource();
      input.buffer=signal;
      input.connect(graph.input);
      input.start();
      return (await ctx.startRendering()).getChannelData(0);
    };
    const all=Object.fromEntries(RECORDING_EFFECTS.map(([key])=>[key,1]));
    const stacked=await draw({...all,compressor:0},90,'loud');
    const mute=await draw(all,90,'silent');
    const unprocessed=await draw(null,90,'loud');
    const bypassed=await draw({...all,bypass:true},90,'loud');
    const firstEcho=async bpm=>(await draw({delay:1},bpm,'impulse')).findIndex((x,i)=>i>1400&&Math.abs(x)>.001);
    const hash=bytes=>crypto.subtle.digest('SHA-256',bytes).then(a=>Array.from(new Uint8Array(a)).join(','));
    return {wetWav:(await toWav(wet).arrayBuffer()).byteLength,diff:fullDiff(dry,wet),dryTail:tail(dry,clip.trimEnd+.07),
      wetTail:tail(wet,clip.trimEnd+.07),rawHash:await hash(rawBytes),afterHash:await hash(await clip.audio.arrayBuffer()),
      partDiff,independent,stackPeak:stacked.reduce((peak,n)=>Math.max(peak,Math.abs(n)),0),
      silencePeak:mute.reduce((peak,n)=>Math.max(peak,Math.abs(n)),0),
      bypassIdentical:unprocessed.every((x,i)=>x===bypassed[i]) && !hasRecordingEffects({...all,bypass:true}),
      delays:[await firstEcho(50),await firstEcho(150)],levels:clipTrack.effects,bad:normalizeRecordingEffects({delay:3,radio:-1,reverb:NaN})};
  });
  assert(sound.diff>0.1&&sound.wetWav>44);
  assert(sound.wetTail>sound.dryTail+0.0001,'Reverb and echo have an audible tail after the dry take');
  assert.equal(sound.rawHash,sound.afterHash);
  assert(sound.partDiff<1e-4,'Bar preview retains earlier bars’ effect tails');
  for (const [key,value] of Object.entries(sound.independent)) assert(value>0.01,`Effect ${key} modifies actual audio`);
  assert(sound.stackPeak>0.001&&sound.stackPeak<0.98,'All effects can be stacked without runaway peaks');
  assert(sound.silencePeak<1e-7,'Modulation effects add no independently audible oscillator');
  assert(sound.bypassIdentical,'Global bypass is sample-identical to the dry graph');
  for(const [actual,expected] of sound.delays.map((sample,i)=>[sample,[15600,6000][i]]))
    assert(Math.abs(actual-expected)<16,`Tempo delay first echo at sample ${expected}; got ${actual}`);
  assert.equal(sound.levels.delay,.8);
  assert.equal(sound.bad.delay,1);
  assert(Object.entries(sound.bad).every(([key,value])=>key==='delay' || value===0 || value===false));
  await button('閉じる').click();
  await reloadMusicFixture(page);
  await open();
  await tab('曲の管理').click();
  await page.getByLabel('保存した曲').selectOption({label:'新しい曲'});
  await tab('トラック').click();
  await page.locator('.ms-track-label').getByText('録音 2',{exact:true}).click();
  await button('ボイス・そのほか').click();
  assert.equal(await preset.inputValue(),'custom');
  assert.equal(await monitor.isChecked(),false,'Live monitoring requires fresh user opt-in');
  assert.deepEqual(errors,[]);
  console.log('PASS all audible recording effects, presets/bypass, tempo/peak checks, tails across bars, monitor/cleanup, dry take retained, preset roundtrip, phone layout');
} finally {
  await browser?.close();
  await vite?.close();
}
