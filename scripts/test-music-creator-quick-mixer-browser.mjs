import {goMusicFixture,waitForMusicStudio,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server,browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-mixer'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'recording-mix-test',configureServer(s){
      s.middlewares.use('/music-mixer-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml('/music-mixer-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    '--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
  ]});
  const page=await browser.newPage({viewport:{width:1280,height:800},permissions:['microphone'],hasTouch:true});
  await page.addInitScript(()=>{
    window.trackPanNodes=[];
    window.trackMixGain=[];
    const createPan=AudioContext.prototype.createStereoPanner;
    AudioContext.prototype.createStereoPanner=function(...args) {
      const node=createPan.apply(this,args);
      window.trackPanNodes.push(node);return node;
    };
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(...args){
      const res=connect.apply(this,args);
      if(this instanceof GainNode && window.trackPanNodes.includes(args[0]))window.trackMixGain.push(this);
      return res;
    };
  });
  const button=name=>page.getByRole('button',{name,exact:true});
  const tab=name=>page.locator('.ms-nav').getByRole('button',{name,exact:true});
  await goMusicFixture(page,'http://127.0.0.1:'+server.httpServer.address().port+'/music-mixer-test');
  await button('学習ローグ ミュージッククリエイター').click();await waitForMusicStudio(page);
  await page.getByLabel('追加する楽器').selectOption('recording');
  await button('＋ トラックを追加').click();
  await button('● マイクで録音').click();
  await button('■ 録音を終了').waitFor();
  await page.waitForTimeout(650);
  await button('■ 録音を終了').click();
  await page.locator('.ms-clip').waitFor();
  const pan=button('録音 2 · パン'), volume=button('録音 2 · 音量'),mute=button('録音 2 · ミュート');
  assert(await pan.evaluate(el=>el.closest('.ms-track-card').querySelector('.ms-track-label')));
  await page.setViewportSize({width:320,height:568});
  await tab('トラック').click();
  const [trackWidth, controlsWidth]=await pan.evaluate(el=>[el.closest('.ms-track-card').getBoundingClientRect().width,el.parentElement.getBoundingClientRect().width]);
  assert(controlsWidth<=trackWidth);
  await volume.tap();
  const gainSlider=page.getByRole('slider',{name:'録音 2 · 音量'});
  await gainSlider.fill('0.52');
  await pan.tap();
  assert.equal(await volume.getAttribute('aria-expanded'),'false');
  const panSlider=page.getByRole('slider',{name:'録音 2 · パン'});
  await panSlider.fill('-0.7');
  await button('曲を保存').click();
  await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  const settings=await page.evaluate(async()=>{
    const {loadProjects}=await import('/src/music-creator/library.ts');
    const [{tracks}]=await loadProjects();return tracks.map(({gain,pan,muted})=>({gain,pan,muted}));
  });
  assert.deepEqual(settings,[{gain:.75,pan:0,muted:false},{gain:.52,pan:-.7,muted:false}]);
  await button('くり返し').click();
  await button('▶ 曲を再生').click();
  await mute.waitFor();
  await page.waitForFunction(()=>window.trackMixGain.length===1&&!document.querySelector('button[aria-label="■ 停止"]').disabled);
  await mute.tap();
  await page.waitForFunction(()=>window.trackMixGain[0].gain.value<.02);
  assert.equal(await mute.getAttribute('aria-pressed'),'true');
  await mute.tap();
  await page.waitForFunction(()=>window.trackMixGain[0].gain.value>.48);
  await panSlider.fill('0.83');
  await page.waitForFunction(()=>window.trackPanNodes[0].pan.value>.8);
  await volume.tap();
  await gainSlider.fill('0.24');
  await page.waitForFunction(()=>Math.abs(window.trackMixGain[0].gain.value-.24)<.025);
  assert.equal(await button('■ 停止').isEnabled(),true,'Mix changes do not restart or stop playback');
  await button('■ 停止').click();
  await button('曲を保存').click();
  await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  await tab('ミックス').click();
  assert.equal(await page.getByRole('slider',{name:'音量',exact:true}).inputValue(),'0.24');
  assert.equal(await page.getByRole('slider',{name:'音の左右',exact:true}).inputValue(),'0.83');
  console.log('PASS per-track controls and saved values, compact touch layout, real-time mute, stereo pan and gain on a recording stem');
} finally {
  await browser?.close();
  await server?.close();
}
