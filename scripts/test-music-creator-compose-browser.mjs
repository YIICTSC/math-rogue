import {goMusicFixture,waitForMusicStudio,reloadMusicFixture,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-compose'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'compose-fixture',configureServer(s){
    s.middlewares.use('/compose',async(_r,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/compose','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));});
 }}]});
await server.listen();
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const page=await browser.newPage({viewport:{width:360,height:700},hasTouch:true});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
 page.setDefaultTimeout(65000);
 const base='http://127.0.0.1:'+server.httpServer.address().port+'/compose';
 const tab=name=>page.locator('.ms-nav').getByRole('button',{name,exact:true});
 const button=name=>page.getByRole('button',{name,exact:true});
 const panel=page.locator('[data-music-composer]');
 const pictures=process.env.MUSIC_COMPOSE_SHOTS;if(pictures)await mkdir(pictures,{recursive:true});
 const library=()=>page.evaluate(async()=>{
    const db=await import('/src/music-creator/library.ts');
    return {draft:await db.loadDraft(),saved:await db.loadProjects()};
 });
 await goMusicFixture(page,base);await page.locator('[data-mini-game-id="MUSIC_CREATOR"]').tap();await waitForMusicStudio(page);
 await tab('エディター').tap();await button('ド 1:1').tap();
 await tab('曲の管理').tap();await page.getByLabel('曲名',{exact:true}).fill('残す旋律');
 await page.waitForFunction(async()=>{const db=await import('/src/music-creator/library.ts');return (await db.loadDraft())?.name==='残す旋律';});
 await tab('編曲').tap();
 await button('ジャンルから作曲').tap();
 assert.equal(await panel.locator('[data-compose-genre] option').count(),18);
 assert.equal(await panel.locator('[data-compose-theme] option').count(),8);
 assert.equal(await panel.locator('[data-compose-bars] option').count(),21);
 await panel.locator('[data-compose-genre]').selectOption('prog');
 await panel.locator('[data-compose-theme]').selectOption('mystery');
 await panel.locator('[data-compose-bars]').selectOption('13');
 await panel.locator('summary').tap();
 await panel.locator('[data-compose-voice=melody]').selectOption('ocarina');
 await panel.locator('[data-compose-voice=harmony]').selectOption('electric-piano');
 await panel.locator('[data-compose-voice=rhythm]').selectOption('acoustic-kit');
 if(pictures){await panel.locator('header').scrollIntoViewIfNeeded();await page.screenshot({path:join(pictures,'compose-setup.png'),animations:'disabled'});}
 await panel.locator('[data-compose-create]').tap();
 await page.getByText('新しい曲を作りました。再生・編集してから保存できます。',{exact:true}).waitFor();
 const created=await library();
 assert.equal(created.draft.name,'不思議な世界 · プログレ（7/8）');assert.equal(created.draft.bars,13);
 assert.deepEqual(created.draft.meter,{numerator:7,denominator:8});
 assert.deepEqual(created.draft.tracks.map(t=>t.instrument),['ocarina','electric-piano','electric-bass','acoustic-kit']);
 assert.deepEqual(created.saved.find(s=>s.name==='残す旋律').tracks[0].notes.map(n=>[n.step,n.pitch]),[[0,0]]);
 const stems=await page.evaluate(async p=>{
  const {renderProject}=await import('/src/music-creator/audio.ts');
  return await Promise.all(p.tracks.map(async t=>{
   const wav=await renderProject({...p,tracks:[t]},2,3);
   return wav.getChannelData(0).some(v=>Math.abs(v)>.0005);
  }));
 },created.draft);
 assert.deepEqual(stems,[true,true,true,true],'all four chosen parts produce audible PCM');
 await button('▶ 曲を再生').tap();await button('■ 停止').tap();
 if(pictures)await page.screenshot({path:join(pictures,'compose-tracks.png'),animations:'disabled'});
 await button('曲を保存').tap();await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
 await reloadMusicFixture(page);await page.locator('[data-mini-game-id="MUSIC_CREATOR"]').tap();await waitForMusicStudio(page);
 await tab('曲の管理').tap();const list=page.getByLabel('保存した曲',{exact:true});
 await list.getByRole('option',{name:created.draft.name}).waitFor({state:'attached'});
 await list.selectOption({label:created.draft.name});
 await page.getByLabel('曲名',{exact:true}).waitFor();
 assert.equal(await page.getByLabel('曲名',{exact:true}).inputValue(),created.draft.name);
 assert.equal(await page.getByLabel('曲の長さ（小節）',{exact:true}).inputValue(),'13');
 await tab('編曲').tap();await button('ジャンルから作曲').tap();await page.setViewportSize({width:568,height:320});
 assert(await panel.evaluate(e=>e.scrollHeight>0 && e.getBoundingClientRect().height>60));
 await panel.locator('[data-compose-create]').scrollIntoViewIfNeeded();assert(await panel.locator('[data-compose-create]').isVisible());
 assert.deepEqual(errors,[]);
 console.log('PASS: mobile genre composer, 18 genres and 8 themes, custom instruments, 7/8×13 bars, 4 audible parts, original retained, live play, save/reopen, compact landscape');
} finally {await browser?.close();await server.close();}
