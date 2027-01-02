import {goMusicFixture,waitForMusicStudio,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server,browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-daw'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'music-daw-test',configureServer(s){
      s.middlewares.use('/music-daw-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml('/music-daw-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:320,height:568},acceptDownloads:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start='http://127.0.0.1:'+server.httpServer.address().port+'/music-daw-test';
  const button=name=>page.getByRole('button',{name,exact:true});
  const tab=name=>page.locator('.ms-nav').getByRole('button',{name,exact:true});
  await page.addInitScript(()=>{
    const node=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){
      if(this.context instanceof AudioContext && [850,1260].includes(this.frequency.value))window.studioClicks=(window.studioClicks||0)+1;
      return node.apply(this,args);
    };
  });
  await goMusicFixture(page,start);
  await button('学習ローグ ミュージッククリエイター').click();await waitForMusicStudio(page);
  await tab('エディター').click();
  await button('ド 1:1').tap();
  await button('元に戻す').tap();
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'false');
  await button('やり直す').tap();
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'true');
  await button('ド 1:1').focus();
  await page.keyboard.press('Control+z');
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'false');
  await page.keyboard.press('Control+y');
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'true');
  await tab('出力・BGM').click();
  const downloading=page.waitForEvent('download');
  await button('MIDIを書き出す').tap();
  const download=await downloading;
  assert.match(download.suggestedFilename(),/\.mid$/);
  const midi=await fs.readFile(await download.path());
  assert.equal(midi.subarray(0,4).toString(),'MThd');
  assert.equal(midi.readUInt16BE(8),1);
  assert.equal(midi.readUInt16BE(10),2);
  assert.equal(midi.readUInt16BE(12),480);
  assert(midi.includes(Buffer.from([0x90,60,85])));
  await tab('演奏').tap();
  await button('演奏を記録').tap();
  const key=(pitch)=>page.locator(`.ms-performance-key[data-performance-pitch="${pitch}"]`);
  await key(1).tap();
  await page.waitForTimeout(130);
  await key(2).tap();
  await button('演奏を記録').tap();
  await tab('エディター').tap();
  assert.equal(await button('レ 1:1').getAttribute('aria-pressed'),'true');
  assert.equal(await button('ミ 1:2').getAttribute('aria-pressed'),'true');
  await tab('演奏').tap();
  await button('演奏を記録').tap();
  await button('▶ 曲を再生').tap();
  await page.getByText('再生位置に記録中',{exact:true}).waitFor();
  await key(3).tap();
  await button('■ 停止').tap();
  await button('演奏を記録').tap();
  await tab('エディター').tap();
  assert(await page.getByRole('button',{name:/ファ 1:/}).evaluateAll(els=>els.some(el=>el.getAttribute('aria-pressed')==='true')));

  await tab('曲の管理').click();
  await button('メトロノーム').tap();
  await button('▶ 曲を再生').tap();
  await page.waitForFunction(()=>window.studioClicks>0);
  await button('■ 停止').tap();
  const result=await page.evaluate(async()=>{
    const {tapTempo}=await import('/src/music-creator/studioTempo.ts');
    return {bpm:tapTempo([0,500,1000],1500).bpm,reset:tapTempo([0,500],3500).bpm};
  });
  assert.equal(result.bpm,120);assert.equal(result.reset,undefined);
  await tab('トラック').click();
  await page.getByLabel('追加する楽器').selectOption('recording');
  await button('＋ トラックを追加').click();
  const file=await page.evaluate(async()=>{
    const {toWav}=await import('/src/music-creator/audio.ts');
    const clip=new AudioBuffer({numberOfChannels:1,length:16000,sampleRate:16000});
    const channel=clip.getChannelData(0);
    for(let i=0;i<channel.length;i++)channel[i]=Math.sin(i*.17)*.21;
    return Array.from(new Uint8Array(await toWav(clip).arrayBuffer()));
  });
  const input=page.locator('input[type=file]');
  await input.setInputFiles({name:'backing.wav',mimeType:'audio/wav',buffer:Buffer.from(file)});
  await page.getByText('音声ファイルをこの小節に追加しました。',{exact:true}).waitFor();
  assert.equal(await page.locator('.ms-clip').count(),1);
  await button('曲を保存').click();
  await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  const stored=await page.evaluate(async()=>{
    const {loadProjects}=await import('/src/music-creator/library.ts');
    const [song]=await loadProjects();const clip=song.tracks.find(t=>t.instrument==='recording').clips[0];
    return Array.from(new Uint8Array(await clip.audio.arrayBuffer()));
  });
  assert.deepEqual(stored,file);
  await input.setInputFiles({name:'bad.mp3',mimeType:'audio/mpeg',buffer:Buffer.from('invalid')});
  await page.getByText(/この音声形式はこの端末では読み込めません/).waitFor();
  assert.equal(await page.locator('.ms-clip').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS DAW undo/redo, Standard MIDI with note and tempo, metronome clock, local audio import/reject, and untouched original bytes');
} finally {
  await browser?.close();
  await server?.close();
}
