import {goMusicFixture,waitForMusicStudio,reloadMusicFixture,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-bar-copy'),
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
  await goMusicFixture(page,base);
  await openStudio();

  const seed=await page.evaluate(async()=>{
    const [{loadDraft,saveDraft},{toWav}]=await Promise.all([import('/src/music-creator/library.ts'),import('/src/music-creator/audio.ts')]);
    const sr=16000,pcm=new AudioBuffer({numberOfChannels:1,length:sr,sampleRate:sr});
    pcm.getChannelData(0).forEach((_,i,a)=>{a[i]=.4*Math.sin(i*2*Math.PI*330/sr);});
    const audio=toWav(pcm), d=await loadDraft();
    const t={id:'keys-test',name:'鍵盤',instrument:'keys',gain:.75,pan:0,muted:false,solo:false,notes:[],clips:[]};
    await saveDraft({...d,id:'region-test',name:'Region Test',bpm:120,bars:4,updatedAt:Date.now(),meter:{numerator:7,denominator:8},barMeters:{1:{numerator:3,denominator:4}},
      tracks:[{...t,notes:[{step:2,pitch:0,octave:0,length:4},{step:2,pitch:0,octave:1,length:4},{step:14,pitch:2,length:2}]},
        {...t,id:'rec-test',name:'録音',instrument:'recording',clips:[{id:'original-audio',audio,start:0,duration:1,trimStart:0,trimEnd:1}]}]});
    return audio.size;
  });
  await reloadMusicFixture(page);await openStudio();
  await panel('トラック').click();
  const key1=button('鍵盤 · 小節 1'), key2=button('鍵盤 · 小節 2'), aud=button('録音 · テイク 1');
  const dialog=page.getByRole('dialog',{name:'ブロック編集'});
  const draft=()=>page.evaluate(async()=>{const {loadDraft}=await import('/src/music-creator/library.ts');const p=await loadDraft();return {
    notes:p.tracks[0].notes,clips:p.tracks[1].clips.map(c=>({id:c.id,start:c.start,trimStart:c.trimStart,trimEnd:c.trimEnd,size:c.audio.size})),
  };});
  const wait=(fn,name)=>page.waitForFunction(async({fn,name})=>{
    const {loadDraft}=await import('/src/music-creator/library.ts');
    const p=await loadDraft();return Function('p','return '+fn)(p);
  },{fn,name},{timeout:12000});
  await mkdir('test-artifacts/region-actions',{recursive:true});
  await page.evaluate(()=>{
    window.regionTrace=[];
    for(const type of ['pointerdown','pointerup','pointercancel','contextmenu','click','scroll'])window.addEventListener(type,e=>{
      const a=e.target;
      window.regionTrace.push([type,e.pointerType,e.pointerId,e.isPrimary,a.tagName,a.closest?.('[data-region-track]')?.dataset?.regionBar,document.querySelector('.ms-region-dialog')?.open]);
    },true);
  });
  await key1.click({button:'right'});await dialog.waitFor({timeout:5000});await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert(await page.locator('.music-studio').isVisible(),'Escape closes only the edit dialog');
  const cdp=await context.newCDPSession(page);
  const touch=async(loc,mode='hold')=>{
    await loc.scrollIntoViewIfNeeded();
    const bounds=await loc.boundingBox();
    assert(bounds,'target exists');
    const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2;
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[{x,y,id:1}]);
    if(mode==='move')await send('touchMove',[{x,y:y+45,id:1}]);
    if(mode==='pinch'){
      await send('touchStart',[{x,y,id:1},{x:x+25,y,id:2}]);
      await send('touchMove',[{x:x-5,y,id:1},{x:x+45,y,id:2}]);
    }
    await page.waitForTimeout(650);
    if(mode==='hold') console.log('dialog during held touch',await dialog.count());
    await send('touchEnd',[]);
  };
  await touch(key1,'move');assert.equal(await dialog.count(),0,'Touch movement cancels hold');
  await touch(key1,'pinch');assert.equal(await dialog.count(),0,'Two touches cancel hold');
  await touch(key1);
  try { await dialog.waitFor({timeout:5000}); }catch(e){
    console.log('touch diagnostic',JSON.stringify(await page.evaluate(()=>window.regionTrace)));
    await page.screenshot({path:'test-artifacts/region-actions/touch-diagnostic.png'});throw e;
  }
  await page.screenshot({path:'test-artifacts/region-actions/note-block-menu.png'});
  await dialog.getByRole('button',{name:'コピー',exact:true}).click();
  await key2.focus();await page.keyboard.press('Shift+F10');await dialog.waitFor();
  await dialog.getByRole('button',{name:'貼り付け',exact:true}).click();
  await dialog.getByRole('button',{name:'キャンセル'}).click();await page.keyboard.press('Escape');
  assert.equal((await draft()).notes.find(n=>n.step===14).pitch,2);
  await key2.click({button:'right'});
  await dialog.getByRole('button',{name:'貼り付け',exact:true}).click();
  await dialog.getByRole('button',{name:'置き換えて貼り付け'}).click();
  await wait('p.tracks[0].notes.filter(n=>n.step===16&&n.pitch===0).length===2','different octaves');
  assert.deepEqual((await draft()).notes.filter(n=>n.step===16).map(n=>n.octave),[0,1]);
  await key2.click({button:'right'});
  await dialog.getByRole('button',{name:'トリミング',exact:true}).click();
  await dialog.getByLabel('残す範囲の開始').fill('3');
  await dialog.getByLabel('残す範囲の終わり').fill('5.25');
  await dialog.getByRole('button',{name:'トリミングを適用'}).click();
  await wait('p.tracks[0].notes.filter(n=>n.step===17&&n.length===2.25).length===2','trim');
  await page.keyboard.press('Control+z');
  await wait('p.tracks[0].notes.filter(n=>n.step===16).length===2','undo notes');
  await aud.click({button:'right'});
  await dialog.getByRole('button',{name:'トリミング',exact:true}).click();
  await dialog.getByLabel('残す範囲の開始').fill('0.2');
  await dialog.getByLabel('残す範囲の終わり').fill('0.65');
  await page.screenshot({path:'test-artifacts/region-actions/recording-trim.png'});
  await dialog.getByRole('button',{name:'トリミングを適用'}).click();
  await wait('p.tracks[1].clips[0].trimStart===0.2','trim audio');
  await aud.click({button:'right'});
  await dialog.getByRole('button',{name:'コピー',exact:true}).click();
  await button('録音 · 小節 2').click({button:'right'});
  await dialog.getByRole('button',{name:'貼り付け',exact:true}).click();
  await wait('p.tracks[1].clips.length===2','paste audio');
  const clips=(await draft()).clips;
  assert.equal(clips[1].start,3.5);assert.equal(clips[1].trimEnd,.65);
  assert.equal(clips[1].size,seed);assert.notEqual(clips[1].id,clips[0].id);
  const audible=await page.evaluate(async()=>{
    const [{loadDraft},{renderProject}]=await Promise.all([import('/src/music-creator/library.ts'),import('/src/music-creator/audio.ts')]);
    const p=await loadDraft();
    const out=await renderProject({...p,tracks:[p.tracks[1]]},1,2,{sampleRate:16000,masterCompression:false});
    return out.getChannelData(0).reduce((a,x)=>Math.max(a,Math.abs(x)),0);
  });
  assert(audible>.08,'The pasted trim range renders real audio');
  await reloadMusicFixture(page);await openStudio();await panel('トラック').click();
  await button('録音 · テイク 2').waitFor();assert.deepEqual((await draft()).clips,clips);
  assert.deepEqual(errors,[]);
  console.log('PASS touch hold/scroll/pinch, keyboard/context menu, mixed meter, octaves, confirmation/cancel, trim/undo, Blob/draft/audio');
} finally {
  await browser?.close();
  await server?.close();
}
