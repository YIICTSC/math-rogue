import {goMusicFixture,waitForMusicStudio,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-mixed-meter'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'music-mixed-meter',configureServer(s){
    s.middlewares.use('/mixed-meter',async(_req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await s.transformIndexHtml('/mixed-meter','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
    });
  }}]});
await server.listen();
let browser;
function midiMeters(bytes){
  const b=new Uint8Array(bytes); let offset=22,tick=0;
  const end=offset+new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(18);
  const signatures=[];
  const varlen=()=>{let n=0,x;do{x=b[offset++];n=(n<<7)+(x&127);}while(x&128);return n;};
  while(offset<end){
    tick+=varlen();assert.equal(b[offset++],255);
    const type=b[offset++], len=varlen();
    if(type===0x58)signatures.push([tick,b[offset],2**b[offset+1]]);
    offset+=len;
  }
  return signatures;
}
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const context=await browser.newContext({viewport:{width:1150,height:760},hasTouch:true,acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  page.setDefaultTimeout(26000);
  const base='http://127.0.0.1:'+server.httpServer.address().port+'/mixed-meter';
  const studio=page.locator('.music-studio');
  const tab=name=>studio.locator('.ms-nav').getByRole('button',{name,exact:true});
  const button=name=>studio.getByRole('button',{name,exact:true});
  const settings=studio.locator('[data-meter-settings]');
  const songLibrary=()=>page.evaluate(async()=>{
    const lib=await import('/src/music-creator/library.ts');return {saved:await lib.loadProjects(),draft:await lib.loadDraft()};
  });
  const setPreset=async value=>{
    await settings.getByLabel('よく使う拍子',{exact:true}).selectOption(value);
    await settings.locator('[data-apply-meter]').click();
  };
  const enter=async()=>{
    await goMusicFixture(page,base);
    await page.locator('[data-mini-game-id="MUSIC_CREATOR"]').click();
    await waitForMusicStudio(page);
  };
  const cell=(name,bar,step)=>button(name+' '+bar+':'+step);
  await enter();
  await tab('エディター').click();
  await cell('ド',1,16).click(); // carries across a moved bar line without changing time.
  await tab('曲の管理').click();
  await page.getByLabel('曲の長さ（小節）',{exact:true}).selectOption('3');
  await setPreset('7/8');
  assert.equal(await settings.getByLabel('よく使う拍子',{exact:true}).inputValue(),'7/8');
  await button('小節ごと').click();
  await settings.locator('[data-meter-bar="1"]').click();
  assert.equal(await settings.locator('[data-meter-bar="1"]').getAttribute('aria-pressed'),'true');
  await setPreset('3/4');
  await tab('エディター').click();
  const chip=studio.locator('.ms-meter-chip');
  await chip.waitFor();
  assert.equal((await chip.textContent()).trim(),'3/4');
  assert.equal(await chip.getAttribute('aria-label'),'小節 2 の拍子：3/4');
  assert.equal(await cell('ド',2,2).getAttribute('aria-pressed'),'true','step 15 now lies in bar 2, step 2');
  assert.equal(await studio.locator('.ms-grid small.ms-beat').count(),3);
  assert.equal(await cell('ド',2,13).count(),0);
  await cell('ソ',2,9).click();
  await button('次の小節').click();
  assert.equal(await studio.locator('.ms-grid small.ms-beat').count(),7);
  await cell('レ',3,14).click();
  await page.setViewportSize({width:320,height:568});
  await button('ステップ 9–14').tap();
  assert(await cell('レ',3,14).isVisible());
  assert.equal(await cell('レ',3,14).getAttribute('aria-pressed'),'true');
  assert(!(await cell('レ',3,8).isVisible()));
  if(process.env.MUSIC_METER_EDITOR_SHOT)await page.screenshot({path:process.env.MUSIC_METER_EDITOR_SHOT,animations:'disabled'});
  assert.equal((await chip.textContent()).trim(),'7/8');
  await chip.tap();
  assert.equal(await settings.locator('[data-meter-bar="2"]').getAttribute('aria-pressed'),'true');
  if(process.env.MUSIC_METER_SETTINGS_SHOT){
    await settings.scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.MUSIC_METER_SETTINGS_SHOT,animations:'disabled'});
  }
  await setPreset('3/8');
  await tab('エディター').tap();
  assert.equal(await cell('レ',3,14).count(),0,'shortened bar hides late step without deleting it');
  await button('曲を保存').tap();
  await studio.getByText('この端末に保存しました。',{exact:true}).waitFor();
  let project=(await songLibrary()).saved[0];
  assert.deepEqual(project.meter,{numerator:7,denominator:8});
  assert.deepEqual(project.barMeters,{1:{numerator:3,denominator:4},2:{numerator:3,denominator:8}});
  assert.deepEqual(project.tracks[0].notes.map(n=>n.step),[15,22,39]);
  await enter();
  await tab('曲の管理').tap();
  const saved=page.getByLabel('保存した曲',{exact:true});
  await saved.locator('option').nth(1).waitFor({state:'attached'});
  await saved.selectOption({index:1});
  await button('小節ごと').tap();
  await settings.locator('[data-meter-bar="2"]').tap();
  await button('この小節を基本の拍子に戻す').tap();
  await tab('エディター').tap();
  await button('ステップ 9–14').tap();
  assert.equal(await cell('レ',3,14).getAttribute('aria-pressed'),'true','note survives save/reload and reextension');
  await tab('編曲').tap();
  const arrange=studio.locator('[data-music-arrangement]');
  assert(await arrange.locator('[data-arrange-create]').isEnabled(),'variable-time source can be arranged');
  assert.equal(await arrange.locator('[data-arrange-start]').count(),1);
  await arrange.locator('[data-arrange-source]').selectOption('arranger-demo');
  assert(await arrange.locator('[data-arrange-create]').isEnabled(),'standalone demo still available');
  if(!process.env.METER_UI_ONLY){
    await tab('出力・BGM').tap();
    const exported=page.waitForEvent('download');
    await button('MIDIを書き出す').tap();
    const result=await exported;
    const fs=await import('node:fs/promises');
    const bytes=await fs.readFile(await result.path());
    assert.deepEqual(midiMeters(bytes),[[0,7,8],[1680,3,4],[3120,7,8]]);
  }
  await tab('編曲').tap();
  const projectSource=arrange.locator('[data-arrange-source]');
  await projectSource.locator('option').first().waitFor({state:'attached'});
  await projectSource.selectOption({index:0});
  const sourceStart=arrange.locator('[data-arrange-start]');
  await sourceStart.selectOption('0');
  await arrange.locator('[data-arrange-length]').selectOption('2');
  await arrange.locator('[data-arrange-create]').tap();
  await studio.getByText('編曲を別の曲として開きました。再生・編集してから保存できます。',{exact:true}).waitFor();
  const generated=(await songLibrary()).draft;
  assert.equal(generated.bars,8);
  assert.deepEqual(generated.meter,{numerator:7,denominator:8});
  assert.deepEqual(generated.barMeters[3],{numerator:3,denominator:4});
  assert.deepEqual(generated.barMeters[5],{numerator:3,denominator:4});
  assert(generated.tracks[0].notes.some(n=>n.step===43&&n.pitch===0),'the original absolute phrase offset is kept in the mixed-meter theme');
  assert.deepEqual(errors,[]);
  console.log('PASS default 7/8, bar 2 3/4, bar 3 3/8 → inherit, editor accents/paging, restore without note loss, local save/reopen, mixed-time arrangement and source rhythm, MIDI timeline');
} finally {await browser?.close();await server.close();}
