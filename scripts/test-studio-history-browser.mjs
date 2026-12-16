import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let vite,browser;
try {
  vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:'node_modules/.vite-music-history',
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'history-test',configureServer(server){
      server.middlewares.use('/history-test',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await server.transformIndexHtml('/history-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-history.tsx"></script>'));
      });
    }}]});
  await vite.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:320,height:630},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/history-test');
  const undo=page.getByRole('button',{name:'元に戻す',exact:true});
  const redo=page.getByRole('button',{name:'やり直す',exact:true});
  const tempo=page.getByRole('slider',{name:'Tempo',exact:true});
  assert(await undo.isDisabled());
  await tempo.fill('120');
  await tempo.fill('125');
  await undo.tap();
  assert.equal(await tempo.inputValue(),'110');
  await redo.tap();
  assert.equal(await tempo.inputValue(),'125');
  await tempo.focus();
  await page.keyboard.press('Control+z');
  assert.equal(await tempo.inputValue(),'110');
  await page.keyboard.press('Control+y');
  assert.equal(await tempo.inputValue(),'125');
  await page.keyboard.press('Meta+z');
  assert.equal(await tempo.inputValue(),'110');
  await page.keyboard.press('Meta+Shift+z');
  assert.equal(await tempo.inputValue(),'125');
  const text=page.getByRole('textbox');
  await text.pressSequentially('abc');
  await page.keyboard.press('Control+z');
  assert.equal(await tempo.inputValue(),'125','Native text field undo does not edit the song');
  await page.getByRole('button',{name:'Change song'}).tap();
  assert.equal(await tempo.inputValue(),'110');
  assert(await undo.isDisabled());
  assert(await redo.isDisabled());
  assert((await page.locator('.ms-history').evaluate(el=>el.scrollWidth<=el.clientWidth)),'Buttons fit narrow touch viewport');
  assert.deepEqual(errors,[]);
  console.log('PASS undo/redo touch toolbar, Windows and macOS shortcuts, native text isolation, and load reset');
} finally {
  await browser?.close();
  await vite?.close();
}
