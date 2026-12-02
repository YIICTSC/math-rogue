import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:'node_modules/.vite-music-creator',
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:5312,hmr:false,watch:null},plugins:[{name:'music-creator-test',configureServer(s){
      s.middlewares.use('/music-creator-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml('/music-creator-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    '--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
  ]});
  const context=await browser.newContext({permissions:['microphone'],acceptDownloads:true,hasTouch:true});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(35000);
  const base='http://127.0.0.1:'+server.httpServer.address().port+'/music-creator-test';
  const button=name=>page.getByRole('button',{name,exact:true});
  const entry=button('学習ローグ ミュージッククリエイター');
  const openStudio=async()=>{await entry.click(); await page.locator('.music-studio').waitFor();};
  await page.addInitScript(() => {
    const media=navigator.mediaDevices;
    if(!media) return;
    const capture=media.getUserMedia.bind(media);
    media.getUserMedia=async options => window.__musicTestStream=await capture(options);
  });
  await page.goto(base,{waitUntil:'commit'});
  await entry.waitFor();
  assert(await entry.isEnabled(), 'Studio can open with zero points and zero game clears');
  assert(await entry.evaluate(node=>Boolean(node.compareDocumentPosition(document.querySelector('.mini-game-select-card')) & Node.DOCUMENT_POSITION_FOLLOWING)), 'Studio precedes the first game card');
  await openStudio();
  const wallet=await page.evaluate(async()=> (await import('/src/point-exchange/store.ts')).readPoints(false));
  assert.equal(wallet.earned,0);
  assert.equal(wallet.spent,0);
  assert(!wallet.owned.includes('music-creator'));
  await page.getByLabel('曲名',{exact:true}).fill('ステージのテーマ');
  await page.getByLabel('曲の長さ（小節）',{exact:true}).selectOption('1');
  await button('ド 1:1').click();
  await button('ソ 1:8').click();
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'true');
  await button('＋ トラックを追加').click();
  await button('キック 1:1').click();
  await button('スネア 1:9').click();
  await page.getByLabel('追加する楽器',{exact:true}).selectOption('recording');
  await button('＋ トラックを追加').click();
  await page.getByLabel('他の音を聴きながら録音',{exact:true}).check();
  await button('● マイクで録音').click();
  await button('■ 録音を終了').waitFor();
  await page.waitForTimeout(700);
  await button('■ 録音を終了').click();
  await page.locator('.ms-clip').waitFor();
  assert(await page.evaluate(()=>window.__musicTestStream.getTracks().every(t=>t.readyState==='ended')), 'Microphone stops with recording');
  await page.getByRole('button',{name:/曲を保存/}).click();
  await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  await button('▶ 曲を再生').click();
  await button('■ 停止').click();
  const downloading=page.waitForEvent('download');
  await button('WAVを書き出す').click();
  const wav=await fs.readFile(await (await downloading).path());
  assert.equal(wav.subarray(0,4).toString(),'RIFF');
  assert.equal(wav.subarray(8,12).toString(),'WAVE');
  assert.equal(wav.readUInt16LE(22),2);
  assert(wav.length>44000 && wav.subarray(44).some(n=>n!==0),'Export has stereo audio data');
  await page.getByLabel('本編の場面',{exact:true}).selectOption('battle');
  await button('この曲をBGMにする').click();
  await page.getByText('選んだ場面のBGMに設定しました。',{exact:true}).waitFor();
  const assigned=await page.evaluate(async()=> {
    const lib=await import('/src/music-creator/library.ts');
    return {size:(await lib.getSceneBgm('battle')).size, names:await lib.loadAssignmentLabels()};
  });
  assert.equal(assigned.size,wav.length);
  assert.equal(assigned.names.battle,'ステージのテーマ');
  await button('閉じる').click();
  await button('Battle music harness').click();
  await page.waitForFunction(async()=>{
    const {audioService}=await import('/src/services/audioService.ts');
    return audioService.getCurrentBgmType()==='battle' && audioService.currentSource?.loop===true;
  });
  // Simulate a wallet from the previous release while keeping the same local studio database.
  await page.evaluate(async()=> {
    const {readPoints,POINT_KEY}=await import('/src/point-exchange/store.ts');
    localStorage.setItem(POINT_KEY,JSON.stringify({...readPoints(false),earned:20000,spent:20000,owned:['music-creator'],
      history:[{id:'music-creator',price:20000,at:'2026-12-02T00:00:00Z'}]}));
  });
  await page.reload({waitUntil:'commit'});
  await openStudio();
  await page.getByLabel('保存した曲',{exact:true}).selectOption({label:'ステージのテーマ'});
  assert.equal(await page.getByLabel('曲名',{exact:true}).inputValue(),'ステージのテーマ');
  await page.getByRole('button',{name:/録音 3/}).click();
  await page.locator('.ms-clip').waitFor();
  await page.getByLabel('曲名',{exact:true}).fill('下書きに変更');
  await page.waitForFunction(async()=> (await (await import('/src/music-creator/library.ts')).loadDraft())?.name==='下書きに変更');
  await button('閉じる').click();
  await openStudio();
  await page.waitForFunction(()=>document.querySelector('input[aria-label="曲名"]')?.value==='下書きに変更');
  await page.getByLabel('本編の場面',{exact:true}).selectOption('battle');
  await button('標準BGMに戻す').click();
  await page.waitForFunction(async()=>!(await (await import('/src/music-creator/library.ts')).getSceneBgm('battle')));
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){
    await page.setViewportSize(viewport);
    const dialog=await page.locator('.music-creator-dialog').boundingBox();
    assert(dialog&&dialog.x>=0&&dialog.width<=viewport.width+1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await page.keyboard.press('Escape');
  await page.locator('.music-creator-dialog').waitFor({state:'detached'});
  await entry.waitFor();
  await page.getByRole('button',{name:/ポイント交換/}).click();
  assert.equal(await page.locator('.points-tabs button').count(),4);
  assert.equal(await page.locator('.points-tabs').getByRole('button',{name:'ミュージッククリエイター'}).count(),0);
  await button('記録・アルバム').click();
  assert.match(await page.locator('.points-history').textContent(),/ミュージッククリエイター.*20,?000/);
  await button('閉じる').click();
  const fallback=await page.evaluate(async()=>{
    const {audioService}=await import('/src/services/audioService.ts');
    const {changePoints,readPoints}=await import('/src/point-exchange/store.ts');
    if (readPoints(false).spent!==20000) throw Error('The previous wallet history was changed');
    await changePoints(s=>{s.owned.push('bgm:rest');s.bgm='rest';return true;});
    audioService.stopBGM();
    await audioService.playBGM('menu',true,{mode:'OSCILLATOR'});
    return audioService.getCurrentBgmType();
  });
  assert.equal(fallback,'rest','A missing custom title mix still plays the selected jukebox BGM');
  assert.deepEqual(errors,[]);
  console.log('PASS first mini-game entry at zero points, legacy purchase history, no shop entry, two sequencer tracks, overdub with fake mic, local save/reload and draft recovery, stereo WAV, live battle BGM and restore, responsive dialog');
} finally {
  await browser?.close();
  await server?.close();
}
