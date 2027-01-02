import {goMusicFixture,waitForMusicStudio,reloadMusicFixture,musicFixtureCache} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:musicFixtureCache('music-editor-length'),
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
  const picture=async name=>{
    if(!process.env.MUSIC_EDITOR_SHOTS)return;
    const {writeFile,mkdir}=await import('node:fs/promises');
    await mkdir(process.env.MUSIC_EDITOR_SHOTS,{recursive:true});
    const view=await context.newCDPSession(page);
    try{
      const {data}=await view.send('Page.captureScreenshot',{format:'png',fromSurface:true});
      await writeFile(`${process.env.MUSIC_EDITOR_SHOTS}/${name}.png`,Buffer.from(data,'base64'));
    }finally{await view.detach();}
  };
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
  const start=button('ド 1:1');
  const zoomIn=button('エディターを拡大'),zoomOut=button('エディターを縮小');
  const slider=()=>page.getByRole('slider',{name:'音の長さ：ド 1:1',exact:true});
  const width=()=>page.locator('.ms-grid').evaluate(e=>e.getBoundingClientRect().width);
  const waitLength=(n)=>page.waitForFunction(value=>Array.from(document.querySelectorAll('[role=slider][aria-label="音の長さ：ド 1:1"]')).some(el=>el.getClientRects().length&&el.getAttribute('aria-valuenow')===String(value)),n);
  await panel('エディター').click();
  const keySelect=page.getByRole('combobox',{name:'調・スケール',exact:true});
  const labels=()=>page.locator('.ms-grid [data-note-label]');
  assert.equal(await keySelect.inputValue(),'all');
  assert.equal(await labels().count(),13,'12 chromatic pitches plus upper C by default');
  assert.equal(await labels().filter({hasText:'♯'}).count(),5);
  await page.getByLabel('置く音の長さ',{exact:true}).selectOption('0.75');
  await start.click(); await waitLength(.75);
  const onlyRow=await page.locator('.ms-note-block:visible').boundingBox();
  const onset=await start.boundingBox();
  assert(onlyRow.y>=onset.y&&onlyRow.y+onlyRow.height<=onset.y+onset.height,'length block occupies just its own pitch row');
  const before=await width();
  await zoomIn.click(); assert(await width()>before*1.2);
  await zoomOut.click(); assert(Math.abs(await width()-before)<2);
  await slider().focus();await page.keyboard.press('ArrowRight');await waitLength(1);
  await button('元に戻す').click();await waitLength(.75);
  await slider().scrollIntoViewIfNeeded();
  const s=await slider().boundingBox(), cell=await start.boundingBox();
  const gap=await page.locator('.ms-grid').evaluate(el=>parseFloat(getComputedStyle(el).columnGap));
  await page.mouse.move(s.x+s.width/2,s.y+s.height/2);await page.mouse.down();
  await page.mouse.move(s.x+s.width/2+(cell.width+gap)*1.25,s.y+s.height/2,{steps:8});await page.mouse.up();
  await waitLength(2);
  await button('元に戻す').click();await waitLength(.75);
  await button('やり直す').click();await waitLength(2);
  await button('ド♯ 1:1').click();
  assert.equal(await button('ド♯ 1:1').getAttribute('aria-pressed'),'true');
  await picture('editor-all-notes');
  await keySelect.selectOption('2-major');
  assert.equal(await labels().count(),7);
  assert.equal(await button('ド♯ 1:1').getAttribute('aria-pressed'),'true','D major keeps C-sharp');
  assert.equal(await button('ファ♯ 1:1').count(),1,'D major includes F-sharp');
  assert.equal(await start.count(),0,'D major excludes natural C');
  await picture('editor-d-major');
  await keySelect.selectOption('0-major');
  assert.equal(await labels().count(),8,'C major keeps both C rows');
  assert.equal(await button('ド♯ 1:1').count(),0);
  await page.locator('[data-hidden-scale-notes="1"]').waitFor();
  await keySelect.selectOption('all');
  assert.equal(await button('ド♯ 1:1').getAttribute('aria-pressed'),'true');
  await keySelect.selectOption('0-major');
  await button('▶ 曲を再生').click();
  await button('■ 停止').waitFor();
  await slider().focus();await page.keyboard.press('ArrowRight');await waitLength(2.25);
  await button('■ 停止').click();
  const cdp=await context.newCDPSession(page);
  const points=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const pressed=()=>page.locator('.ms-grid [data-note-cell][aria-pressed=true]').count();
  for(const [w,h] of [[320,568],[390,844],[844,390]]){
    await page.setViewportSize({width:w,height:h});
    const area=page.locator('.ms-grid-scroll');
    assert.equal(await keySelect.inputValue(),'0-major');
    assert.equal(await labels().count(),8);
    const baseWidth=await width(), rect=await area.boundingBox();
    assert(rect && rect.height>60,`usable editor at ${w}x${h}`);
    const x=rect.x+rect.width*.44,y=rect.y+Math.min(73,rect.height*.45),spacing=Math.min(33,rect.width*.16);
    const left={x:x-spacing,y,id:1},right={x:x+spacing,y,id:2};
    const count=await pressed();
    await points('touchStart',[left]);await points('touchStart',[left,right]);
    await points('touchMove',[{...left,x:x-spacing*1.65},{...right,x:x+spacing*1.65}]);
    await points('touchEnd',[]);
    assert(await width()>baseWidth*1.35,`genuine pinch expands editor at ${w}x${h}`);
    assert.equal(await pressed(),count,'pinch must not add or delete notes');
    await points('touchStart',[{...left,x:x-spacing*1.65}]);await points('touchStart',[{...left,x:x-spacing*1.65},{...right,x:x+spacing*1.65}]);
    await points('touchMove',[left,right]);await points('touchEnd',[]);
    assert(Math.abs(await width()-baseWidth)<3,'pinch back approaches default width');
    await slider().scrollIntoViewIfNeeded();
    const hdl=await slider().boundingBox();
    const origin={x:hdl.x+hdl.width/2,y:hdl.y+hdl.height/2,id:3};
    const noteCell=await start.boundingBox(), spacingGap=await page.locator('.ms-grid').evaluate(el=>parseFloat(getComputedStyle(el).columnGap));
    await points('touchStart',[origin]);
    await points('touchMove',[{...origin,x:origin.x+(noteCell.width+spacingGap)*.75}]);
    await points('touchEnd',[]);
    await waitLength(3);
    await button('元に戻す').click();await waitLength(2.25);
    assert.equal(await pressed(),count,'resize did not shift start or pitch');
    await picture(`editor-${w}x${h}`);
  }
  const editorWidth=await width();
  await zoomIn.click();
  const zoomedEditor=await width();
  assert(zoomedEditor>editorWidth*1.2);
  await panel('演奏').click();
  const performance=page.locator('.ms-performance-viewport');
  const black=performance.locator('[data-key-color=black]');
  assert(await performance.evaluate(rail=>{
    const box=rail.getBoundingClientRect();
    const pane=rail.closest('.ms-form').getBoundingClientRect();
    return box.top>=pane.top&&box.bottom<=pane.bottom+1;
  }),'Entire keyboard is initially visible in the short landscape pane');
  assert.equal(await black.count(),5);
  assert.equal(await button('演奏を記録').getAttribute('aria-pressed'),'false');
  assert.equal(await performance.getAttribute('data-performance-scale'),'1');
  const firstSharp=black.first();
  await firstSharp.scrollIntoViewIfNeeded();
  const sharp=await firstSharp.boundingBox();
  await points('touchStart',[{id:4,x:sharp.x+sharp.width/2,y:sharp.y+sharp.height/2}]);
  await points('touchEnd',[]);
  await button('鍵盤を拡大').click();
  assert.equal(await performance.getAttribute('data-performance-scale'),'1.25');
  await picture('performance-entry-landscape');
  await panel('エディター').click();
  assert(Math.abs(await width()-zoomedEditor)<2,'editor retains its own zoom after keyboard zoom');
  await button('曲を保存').click();await page.getByText('この端末に保存しました。',{exact:true}).waitFor();
  const notes=await page.evaluate(async()=>{
    const {loadProjects}=await import('/src/music-creator/library.ts');
    return (await loadProjects())[0].tracks[0].notes;
  });
  assert(notes.some(n=>n.pitch===0&&n.step===0&&n.length===2.25));
  assert(notes.some(n=>n.pitch===8&&n.step===0&&n.length===.75));
  await reloadMusicFixture(page);
  await openStudio();
  await panel('曲の管理').click();
  const saved=page.getByLabel('保存した曲',{exact:true});
  await saved.locator('option').nth(1).waitFor({state:'attached'});
  await saved.selectOption({index:1});
  await panel('エディター').click();
  await waitLength(2.25);
  assert.equal(await keySelect.inputValue(),'all','a reopened project defaults to all notes');
  assert.equal(await button('ド♯ 1:1').getAttribute('aria-pressed'),'true','Reloaded projects still display and retain sharp notes');
  await page.setViewportSize({width:1280,height:800});
  await keySelect.selectOption('9-minor');
  assert.equal(await labels().count(),8,'A natural minor keeps both C rows');
  await panel('トラック').click();
  await page.getByLabel('追加する楽器',{exact:true}).selectOption('drums');
  await button('＋ トラックを追加').click();
  assert.equal(await keySelect.count(),0,'drums do not show a melodic scale filter');
  assert.equal(await labels().count(),4,'a scale selection does not filter drum sounds');
  assert.deepEqual(errors,[]);
  console.log('PASS Music Creator editor fractional placement, keyboard/mouse/touch resize, one undo per drag, live editing, saved semitones, and phone/landscape pinch without accidental notes');
} finally {
  await browser?.close();
  await server?.close();
}
