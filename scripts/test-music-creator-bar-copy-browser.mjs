import {goMusicFixture,waitForMusicStudio,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-bar-copy'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:5322,hmr:false,watch:null},plugins:[{name:'music-creator-test',configureServer(s){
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
  await goMusicFixture(page,base);
  await openStudio();
  const blockMenu=button('小節のコピー・貼り付け');
  const copy=async()=>{await blockMenu.click();await button('小節をコピー').click();};
  const paste=async()=>{await blockMenu.click();await button('小節を貼り付け').click();};
  const selectTrack=async(name,bar)=>{
    await panel('トラック').click();
    await button(name+' · 小節 '+bar).click();
  };
  await selectTrack('鍵盤',1);
  const duration=page.getByLabel('置く音の長さ',{exact:true});
  const octave=page.getByLabel('置く音の高さ',{exact:true});
  await duration.selectOption('4');
  await octave.selectOption('1');
  await button('ド 1:2 · オクターブ +1').click();
  await octave.selectOption('0');
  await button('ラ 1:15').click();
  await copy();
  await selectTrack('鍵盤',2);
  await paste();
  await octave.selectOption('1');
  assert.equal(await button('ド 2:2 · オクターブ +1').getAttribute('aria-pressed'),'true');
  await octave.selectOption('0');
  assert.equal(await button('ラ 2:15').getAttribute('aria-pressed'),'true');
  await page.waitForFunction(async()=>{
    const {loadDraft}=await import('/src/music-creator/library.ts');
    return (await loadDraft())?.tracks[0]?.notes.some(n=>n.step===17&&n.pitch===0);
  });
  const savedNote=await page.evaluate(async()=>{
    const {loadDraft}=await import('/src/music-creator/library.ts');
    return (await loadDraft()).tracks[0].notes.find(n=>n.step===17&&n.pitch===0);
  });
  assert.deepEqual(savedNote,{step:17,pitch:0,length:4,velocity:.85,octave:1});

  await panel('トラック').click();
  await page.getByLabel('追加する楽器',{exact:true}).selectOption('flute');
  await button('＋ トラックを追加').click();
  await selectTrack('フルート 2',3);
  await button('ファ 3:4').click();
  await paste();
  await page.getByRole('alertdialog',{name:'小節の貼り付け'}).waitFor();
  await button('やめる').click();
  assert.equal(await button('ファ 3:4').getAttribute('aria-pressed'),'true','Cancel preserves destination');
  assert.equal(await button('ド 3:2').getAttribute('aria-pressed'),'false');
  await paste();
  await button('貼り付ける').click();
  assert.equal(await button('ファ 3:4').getAttribute('aria-pressed'),'false');
  await octave.selectOption('1');
  assert.equal(await button('ド 3:2 · オクターブ +1').getAttribute('aria-pressed'),'true');
  await octave.selectOption('0');

  await panel('トラック').click();
  await page.getByLabel('追加する楽器',{exact:true}).selectOption('acoustic-kit');
  await button('＋ トラックを追加').click();
  await selectTrack('スタジオドラム 3',2);
  await paste();
  await page.getByRole('status').getByText(/ドラムは4行/).waitFor();
  assert.equal(await button('キック 2:2').getAttribute('aria-pressed'),'false','Invalid row blocks all notes');
  await selectTrack('鍵盤',4);
  await button('レ 4:3').click();
  await copy();
  await selectTrack('スタジオドラム 3',4);
  await paste();
  await page.getByRole('alertdialog').getByText(/同じ行でも鳴る音が変わります/).waitFor();
  await button('貼り付ける').click();
  assert.equal(await button('スネア 4:3').getAttribute('aria-pressed'),'true');

  await selectTrack('鍵盤',3);
  await page.setViewportSize({width:320,height:568});
  await blockMenu.tap();
  const popover=await page.locator('.ms-block-popover').boundingBox();
  assert(popover&&popover.x>=0&&popover.x+popover.width<=320&&popover.height>=52,'Narrow popover fits');
  await page.keyboard.press('Escape');
  assert(await page.locator('.music-studio').isVisible(),'Escape dismisses just the clipboard');
  await button('くり返し').tap();
  await button('▶ 曲を再生').tap();
  await page.waitForFunction(()=>!document.querySelector('button[aria-label="■ 停止"]').disabled);
  await blockMenu.tap();
  await button('小節を貼り付け').tap();
  assert.equal(await button('レ 3:3').getAttribute('aria-pressed'),'true','Paste is active and updates the bar during playback');
  await button('■ 停止').tap();
  await panel('トラック').click();
  await page.getByLabel('追加する楽器',{exact:true}).selectOption('recording');
  await button('＋ トラックを追加').click();
  assert.equal(await blockMenu.count(),0,'Recording tracks have no sequencer clipboard option');
  assert.deepEqual(errors,[]);
  console.log('PASS compact touch clipboard, same/cross-track relative note data, overwrite confirmation/cancel, cross-kind confirmation and out-of-range rejection, and live paste');
} finally {
  await browser?.close();
  await server?.close();
}
