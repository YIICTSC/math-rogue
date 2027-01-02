import {goMusicFixture,waitForMusicStudio,reloadMusicFixture,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server,browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-arrangement'),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'music-arrangement-test',configureServer(s){
      s.middlewares.use('/music-arrangement-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml('/music-arrangement-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:414,height:800},acceptDownloads:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start='http://127.0.0.1:'+server.httpServer.address().port+'/music-arrangement-test';
  const button=name=>page.getByRole('button',{name,exact:true});
  const tab=name=>page.locator('.ms-nav').getByRole('button',{name,exact:true});
  await page.addInitScript(()=>{
    const native=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){
      if(this.context instanceof AudioContext)window.arrangementLive=(window.arrangementLive||0)+1;
      return native.apply(this,args);
    };
  });
  const pictures=process.env.MUSIC_ARRANGEMENT_SCREENSHOTS;
  if(pictures)await fs.mkdir(pictures,{recursive:true});
  await goMusicFixture(page,start);
  const open=async()=>{await button('学習ローグ ミュージッククリエイター').click();await waitForMusicStudio(page);};
  await open();await tab('エディター').click();
  await button('ド 1:1').tap();await button('ミ 1:4').tap();await button('ソ 1:7').tap();
  await tab('曲の管理').click();await page.getByLabel('曲名',{exact:true}).fill('元の旋律');
  const original=await page.evaluate(async()=>{
   const lib=await import('/src/music-creator/library.ts');
   const value=await lib.loadDraft();return {id:value.id,name:value.name,notes:value.tracks[0].notes};
  });
  assert.equal(original.notes.length,3);
  await tab('編曲').click();
  await page.locator('[data-arrange-length]').selectOption('1');
  await page.locator('[data-arrange-role=harmony]').selectOption('electric-piano');
  await page.locator('[data-arrange-role=bass]').selectOption('upright-bass');
  await page.locator('[data-arrange-role=rhythm]').selectOption('acoustic-kit');
  await page.locator('[data-arrange-role=counter]').selectOption('flute');
  assert.equal(await page.locator('.ms-arrange-form li').count(),4);
  assert(await page.locator('.ms-nav').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'seven tabs fit');
  if(pictures)await page.locator('.music-studio').screenshot({path:pictures+'/arrangement-mobile.png'});
  await page.locator('[data-arrange-create]').click();
  await page.getByText('編曲を別の曲として開きました。再生・編集してから保存できます。',{exact:true}).waitFor();
  const audit=await page.evaluate(async()=>{
   const lib=await import('/src/music-creator/library.ts');
   const {renderProject}=await import('/src/music-creator/audio.ts');
   const [source]=await lib.loadProjects(),draft=await lib.loadDraft();
   const audio=[];
   for(const t of draft.tracks){
    const b=await renderProject({...draft,tracks:[t]},0,3);
    audio.push(b.getChannelData(0).some(v=>Math.abs(v)>.0005));
   }
   return {source:{id:source.id,name:source.name,notes:source.tracks[0].notes},id:draft.id,bars:draft.bars,
    theme:draft.tracks[0].notes.filter(n=>n.step>=32&&n.step<48),
    instruments:draft.tracks.map(t=>t.instrument),audio};
  });
  assert.deepEqual(audit.source,original);assert.notEqual(audit.id,original.id);
  assert.equal(audit.bars,6);
  assert.deepEqual(audit.theme,original.notes.map(n=>({...n,step:n.step+32})));
  assert.deepEqual(audit.instruments,['keys','electric-piano','upright-bass','acoustic-kit','flute']);
  assert.deepEqual(audit.audio,[true,true,true,true,true]);
  const beforeLive=await page.evaluate(()=>window.arrangementLive||0);
  await button('▶ 曲を再生').tap();
  await page.waitForFunction(before=>(window.arrangementLive||0)>before,beforeLive);
  await button('■ 停止').tap();
  if(pictures)await page.locator('.music-studio').screenshot({path:pictures+'/arrangement-tracks.png'});
  await tab('エディター').click();await button('ド 1:1').tap();
  await button('曲を保存').click();await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  await reloadMusicFixture(page);await open();await tab('曲の管理').click();
  await page.getByLabel('保存した曲',{exact:true}).selectOption({label:'元の旋律（編曲）'});
  await page.getByRole('textbox',{name:'曲名',exact:true}).waitFor();
  assert.equal(await page.getByLabel('曲名',{exact:true}).inputValue(),'元の旋律（編曲）');
  await tab('エディター').click();
  assert.equal(await button('ド 1:1').getAttribute('aria-pressed'),'true','arranged song stays editable through save/reopen');
  await tab('編曲').click();await page.locator('[data-arrange-source]').selectOption('arranger-demo');
  await page.locator('[data-arrange-create]').click();
  await page.getByText('編曲を別の曲として開きました。再生・編集してから保存できます。',{exact:true}).waitFor();
  const demo=await page.evaluate(async()=>{
    const lib=await import('/src/music-creator/library.ts'),draft=await lib.loadDraft();return {bars:draft.bars,name:draft.name};
  });
  assert.equal(demo.bars,12);assert.equal(demo.name,'ひかりの小道（編曲）');
  const guard=await page.evaluate(async()=>{
    const lib=await import('/src/music-creator/library.ts'), old=await lib.loadDraft(), songs=await lib.loadProjects();
    for(let i=songs.length;i<12;i++)await lib.saveProject({...songs[0],id:'fixture-'+i});
    const before=(await lib.loadProjects()).map(x=>x.id).sort();
    const result=await lib.startArrangementDraft(undefined,{...old,id:'must-not-replace'});
    return {result,draft:(await lib.loadDraft()).id,old:old.id,library:JSON.stringify(before)===JSON.stringify((await lib.loadProjects()).map(x=>x.id).sort())};
  });
  assert.equal(guard.result,'full');assert.equal(guard.draft,guard.old);assert(guard.library);
  assert.deepEqual(errors,[]);
  console.log('PASS: real launcher, mobile arranger, preserved source, four distinct selected instruments with audible rendered stems, live transport, edit/save/reopen, demo and full-library guard');
}finally{await browser?.close();await server?.close();}
