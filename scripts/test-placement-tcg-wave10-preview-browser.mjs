import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=resolve(process.env.QA_OUTPUT||'/tmp/tcg-wave10-browser');
await mkdir(output,{recursive:true});
const route='/tcg-wave10-qa',errors=[];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'cache'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three','peerjs']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'tcg-movement-preview-fixture',configureServer(s){s.middlewares.use(route,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/tcg-wave10-preview.tsx"></script>'));
  });}}]});
 await vite.listen();
 const local='http://127.0.0.1:'+vite.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=1','--mute-audio']});
 const c=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});
 await c.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===local?r.continue():r.abort());
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
 await p.goto(local+route,{waitUntil:'domcontentloaded'});
 const icon=p.locator('[data-mini-game-id=LEARNING_TCG]');
 await icon.click();
 const cover=p.locator('.illustrated-mini-entry');await cover.waitFor();
 await cover.locator('button').filter({hasText:/はじめる|開始|START/i}).first().click();
 await p.getByRole('button',{name:/^CONTINUE.*第1戦/}).click();
 await p.getByRole('button',{name:'漢字小テストの詳細',exact:true}).click();
 const panel=p.locator('.placement-tcg-inspect-modal');await panel.waitFor();
 await panel.getByRole('heading',{name:'漢字小テスト',exact:true}).waitFor();
 const detail=await panel.locator('.placement-tcg-inspect-copy > p').allTextContents();
 assert(detail.some(x=>/1回だけ移動する（左優先）/.test(x)&&/気絶は解除しない/.test(x)&&/奇数ターンならSPを1回復/.test(x)));
 const art=panel.locator('img').filter({visible:true}).first();
 await art.evaluate(img=>img.decode());
 const path=await art.evaluate(x=>decodeURIComponent(new URL(x.currentSrc).pathname));
 assert.equal(path,'/card-illustrations/漢字小テスト.webp');
 assert.deepEqual(errors,[]);
 await panel.screenshot({path:join(output,'wave10-kanji-card-preview-ja.png')});
 await writeFile(join(output,'wave10-preview-report.json'),JSON.stringify({route:'Normal seven-clear game launcher → LEARNING_TCG illustrated start → continue locally staged authored deck → hand-card detail',title:'漢字小テスト',detail,art:path,chromium:browser.version(),notes:'Synthetic local 7-clear launcher fixture and valid deck save, no debug; upstream App onboarding/problem selector not part of fixture.'},null,2)+'\n');
 console.log('PASS real LEARNING_TCG preview, normal seven-clear launcher and original art');
}finally{await browser?.close();await vite?.close();}
