import {goMusicFixture,waitForMusicStudio,reloadMusicFixture,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-creator'),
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
  await page.addInitScript(() => {
    const media=navigator.mediaDevices;
    if(!media) return;
    const capture=media.getUserMedia.bind(media);
    media.getUserMedia=async options => window.__musicTestStream=await capture(options);
  });
  for (const [locale,title,description] of [
    ['ENGLISH','Learning Rogue Music Creator','Compose, record and make your own BGM.'],
    ['HIRAGANA','がくしゅうローグ ミュージッククリエイター','さっきょく・ろくおん・BGMづくり。'],
    ['JAPANESE','学習ローグ ミュージッククリエイター','作曲・録音・BGMづくり。'],
  ]) {
    await goMusicFixture(page,base+'?locale='+locale);
    const card=button(title);
    await card.waitFor();
    await card.getByText(description,{exact:true}).waitFor();
    assert(await card.isEnabled(), `Studio can open without points in ${locale}`);
  }
  await entry.waitFor();
  assert(await entry.isEnabled(), 'Studio can open with zero points and zero game clears');
  for (const [width,height] of [[1280,800],[390,844],[844,390],[320,568]]) {
    await page.setViewportSize({width,height});
    const cards = await entry.evaluate(node => {
      const next=node.nextElementSibling;
      const size=el=>{const {width,height}=el.getBoundingClientRect();return [width,height];};
      return {
        first:node.parentElement.matches('.mini-game-select-grid') && node.parentElement.firstElementChild===node,
        sharedClass:node.matches('.mini-game-select-card'),
        deletable:node.hasAttribute('data-gamepad-delete-target'),
        studio:size(node),
        next:size(next),
      };
    });
    assert(cards.first && cards.sharedClass && !cards.deletable, 'The free studio is the first card, not a full-width banner or deletable game');
    assert(cards.studio.every((n,i)=>n>0 && Math.abs(n-cards.next[i])<1), `Studio and the next game use equal-sized cards at ${width}x${height}`);
  }
  await page.setViewportSize({width:1280,height:800});
  await openStudio();
  const wallet=await page.evaluate(async()=> (await import('/src/point-exchange/store.ts')).readPoints(false));
  assert.equal(wallet.earned,0);
  assert.equal(wallet.spent,0);
  assert(!wallet.owned.includes('music-creator'));
  // Recording can begin directly from the default instrument, even without MediaRecorder.
  await page.evaluate(() => { window.MediaRecorder = undefined; });
  await button('● マイクで録音').click();
  await button('■ 録音を終了').waitFor();
  await page.waitForTimeout(500);
  await button('■ 録音を終了').click();
  await page.locator('.ms-clip').waitFor();
  await page.waitForFunction(async () => {
    const {loadDraft} = await import('/src/music-creator/library.ts');
    return (await loadDraft())?.tracks.some(track => track.instrument === 'recording' && track.clips.length);
  });
  const take = await page.evaluate(async () => {
    const {loadDraft} = await import('/src/music-creator/library.ts');
    const draft = await loadDraft();
    const clip = draft.tracks.find(t => t.instrument === 'recording').clips[0];
    const wav = await clip.audio.arrayBuffer();
    const ctx = new AudioContext();
    const decoded = await ctx.decodeAudioData(wav);
    await ctx.close();
    return { type: clip.audio.type, channels: decoded.numberOfChannels,
      audible: decoded.getChannelData(0).some(sample => Math.abs(sample) > .001) };
  });
  assert.deepEqual(take, { type: 'audio/wav', channels: 1, audible: true });
  await button('閉じる').click();
  await page.evaluate(async () => (await import('/src/music-creator/library.ts')).clearMusicLibrary());
  await openStudio();
  await panel('曲の管理').click();
  await page.getByLabel('曲名',{exact:true}).fill('ステージのテーマ');
  await page.getByLabel('曲の長さ（小節）',{exact:true}).selectOption('1');
  await panel('エディター').click();
  await button('ド 1:1').click();
  await button('ソ 1:8').click();
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'true');
  await panel('トラック').click();
  await button('＋ トラックを追加').click();
  await button('キック 1:1').click();
  await button('スネア 1:9').click();
  await panel('トラック').click();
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
  await panel('出力・BGM').click();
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
  await reloadMusicFixture(page);
  await openStudio();
  await panel('曲の管理').click();
  await page.getByLabel('保存した曲',{exact:true}).selectOption({label:'ステージのテーマ'});
  assert.equal(await page.getByLabel('曲名',{exact:true}).inputValue(),'ステージのテーマ');
  await panel('トラック').click();
  await page.locator('.ms-track-label').getByText('録音 3',{exact:true}).click();
  await page.locator('.ms-clip').waitFor();
  await panel('曲の管理').click();
  await page.getByLabel('曲名',{exact:true}).fill('下書きに変更');
  await page.waitForFunction(async()=> (await (await import('/src/music-creator/library.ts')).loadDraft())?.name==='下書きに変更');
  await button('閉じる').click();
  await openStudio();
  await panel('曲の管理').click();
  await page.waitForFunction(()=>document.querySelector('input[aria-label="曲名"]')?.value==='下書きに変更');
  await panel('出力・BGM').click();
  await page.getByLabel('本編の場面',{exact:true}).selectOption('battle');
  await button('標準BGMに戻す').click();
  await page.waitForFunction(async()=>!(await (await import('/src/music-creator/library.ts')).getSceneBgm('battle')));
  await panel('曲の管理').click();
  await page.getByLabel('曲の長さ（小節）',{exact:true}).selectOption('4');
  await panel('トラック').click();
  await button('小節 2').click();
  await page.locator('.ms-track-label').getByText('鍵盤',{exact:true}).click();
  await button('レ 2:4').click();
  assert.equal(await button('レ 2:4').getAttribute('aria-pressed'),'true','Ruler moves the editor to the selected measure');
  await button('▶ 曲を再生').click();
  await page.locator('.ms-ruler .ms-playhead[data-live="true"]').waitFor();
  await panel('ミックス').click();
  await button('■ 停止').click();
  await page.locator('.ms-ruler .ms-playhead[data-live="false"]').waitFor();
  const screenshotDir=process.env.MUSIC_CREATOR_SCREENSHOT_DIR;
  if(screenshotDir) await fs.mkdir(screenshotDir,{recursive:true});
  for(const [name,width,height] of [['small',320,568],['phone',390,844],['landscape',844,390],['tablet',768,1024],['desktop',1280,800],['wide',1440,900]]){
    await page.setViewportSize({width,height});
    await panel('トラック').click();
    const dialog=page.locator('.music-creator-dialog');
    const box=await dialog.boundingBox();
    assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,name+' fit');
    await page.waitForFunction(() => document.querySelector('.music-creator-dialog').clientHeight === document.querySelector('.music-studio').clientHeight);
    await button('小節 1').click();
    await page.locator('.ms-track-label').getByText('鍵盤',{exact:true}).click();
    assert.equal(await page.locator('.ms-grid [data-note-label]').count(),13,'12 pitches plus upper C');
    if(width<=740){
      assert.equal(await page.locator('.ms-grid button:visible').count(),104,'8 steps per pitch on compact screens');
      await button('後半の8ステップ').click();
      assert(await button('ド 1:9').isVisible());
      assert(!(await button('ド 1:1').isVisible()));
      await button('ド 1:9').click();
      await button('ド 1:9').click();
      await button('前半の8ステップ').click();
    }else assert.equal(await page.locator('.ms-grid button:visible').count(),208);
    if(name==='small'){
      const grid=page.locator('.ms-grid-scroll');
      const lowest=grid.getByRole('button',{name:'ド 1:1',exact:true});
      const highest=grid.getByRole('button',{name:'ド↑ 1:1',exact:true});
      for(const pitch of [highest,lowest]){
        await pitch.scrollIntoViewIfNeeded();
        const area=await grid.boundingBox(), cell=await pitch.boundingBox();
        assert(area&&cell&&cell.y>=area.y&&cell.y+cell.height<=area.y+area.height+1,
          'Every end of the full range is scroll-reachable on 320×568');
      }
      const key=page.getByRole('combobox',{name:'調・スケール',exact:true});
      await key.selectOption('0-major');
      await grid.evaluate(el=>{el.scrollTop=0;});
      const pitchesFit=()=>grid.evaluate(grid=>{
        const area=grid.getBoundingClientRect();
        return [...grid.querySelectorAll('button')].filter(key=>key.getClientRects().length)
          .every(key=>{const r=key.getBoundingClientRect();return r.top>=area.top&&r.bottom<=area.bottom+1&&r.left>=area.left&&r.right<=area.right+1;});
      });
      assert(await pitchesFit(),'All eight pitches fit in the first half at 320×568');
      await button('後半の8ステップ').click();
      assert(await pitchesFit(),'All eight C major rows fit in the second half at 320×568');
      await button('前半の8ステップ').click();
      await key.selectOption('all');
    }
    const key=await button('ド 1:1').boundingBox();
    assert(key&&key.width>=24&&key.height>=24,name+' edit target');
    if(screenshotDir) await dialog.screenshot({path:`${screenshotDir}/${name}-editor.png`});
    for(const tab of ['トラック','ミックス','曲の管理','出力・BGM']){
      await panel(tab).click();
      const layout=await page.evaluate(()=>{
        const dialog=document.querySelector('.music-creator-dialog');
        const studio=document.querySelector('.music-studio');
        const transport=document.querySelector('.ms-transport').getBoundingClientRect();
        const work=document.querySelector('.ms-work').getBoundingClientRect();
        return {
          dialog:[dialog.scrollWidth,dialog.clientWidth,dialog.scrollHeight,dialog.clientHeight],
          studio:[studio.scrollWidth,studio.clientWidth,studio.scrollHeight,studio.clientHeight],
          transport:transport.top>=dialog.getBoundingClientRect().top && transport.bottom<=work.top,
          workHeight:work.height, viewport:[document.documentElement.scrollWidth,innerWidth],
        };
      });
      const overflow=([scrollW,w,scrollH,h])=>scrollW>w+1||scrollH>h+1;
      assert(!overflow(layout.dialog)&&!overflow(layout.studio)&&layout.transport&&layout.workHeight>100&&layout.viewport[0]<=layout.viewport[1],
        `${name} panel ${tab} does not scroll its dialog and keeps transport visible: ${JSON.stringify(layout)}`);
      if(screenshotDir && tab==='トラック') await dialog.screenshot({path:`${screenshotDir}/${name}-tracks.png`});
    }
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
