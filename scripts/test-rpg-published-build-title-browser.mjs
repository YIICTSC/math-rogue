import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.RPG_BUILD_HOST_QA||await mkdtemp(join(tmpdir(),'rpg-build-host-'));
await mkdir(output,{recursive:true});
const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'published-build-title-fixture',configureServer(server){
    server.middlewares.use('/__rpg_entry_fixture',async(_req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await server.transformIndexHtml('/__rpg_entry_fixture','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-creative-studio-title.tsx"></script>'));
    });
  }}]});
let browser;
try {
  await vite.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  const base='http://127.0.0.1:'+vite.httpServer.address().port+'/__rpg_entry_fixture';
  for(const v of [{name:'desktop',width:1440,height:880},{name:'landscape',width:844,height:390}]){
    const context=await browser.newContext({viewport:{width:v.width,height:v.height},hasTouch:v.name!=='desktop'});
    try{
      await context.route(/^https:\/\//,route=>route.abort());
      const page=await context.newPage();
      const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
      const hit=el=>v.name==='desktop'?el.click():el.tap();
      const enter=async()=>{await hit(button('クリエイトモード'));await hit(button('ゲームをつくる（β）'));};
      const row=title=>page.getByRole('listitem').filter({has:page.getByText(title,{exact:true})});
      await page.goto(base,{waitUntil:'domcontentloaded'});await enter();
      for(const [sample,title] of [['建築サンプルから作る','はじめての建築'],['天空サンプルを編集する','自分の天空アスレチック']]){
        await hit(button(sample));
        const editor=page.getByRole('region',{name:'ゲーム設定（β）'});
        await editor.waitFor();
        await hit(button('変更を保存',editor));
        await editor.getByRole('status').getByText('設定を保存しました。').waitFor();
        await hit(button('戻る',editor));
        await row(title).waitFor();
      }
      const before=await page.evaluate(()=>localStorage.getItem('rpg-create-mode-projects-v2'));
      await hit(button('作品をオンラインで開催',row('自分の天空アスレチック')));
      await page.getByText('オンライン開催は、建築・採取だけの作品が対象です。').waitFor();
      assert.equal(await page.getByRole('dialog',{name:'作品をオンラインで開催'}).count(),0);
      const build=()=>button('作品をオンラインで開催',row('はじめての建築'));
      await hit(build());
      const confirmation=page.getByRole('dialog',{name:'作品をオンラインで開催'});
      await confirmation.waitFor();
      assert(await button('部屋を作る',confirmation).isDisabled());
      await hit(button('キャンセル',confirmation));
      await confirmation.waitFor({state:'hidden'});
      assert.equal(await page.getByTestId('selected-scenario').count(),0);
      await page.goto(base+'?public=1',{waitUntil:'domcontentloaded'});await enter();
      await row('はじめての建築').waitFor();
      assert.equal(await button('作品をオンラインで開催').count(),0,'public routing stays off before multi-client verification');
      await page.goto(base,{waitUntil:'domcontentloaded'});await enter();
      await hit(build());await confirmation.waitFor();
      await page.screenshot({path:join(output,v.name+'-build-host.png')});
      await hit(confirmation.getByRole('checkbox',{name:'共有内容を確認しました'}));
      await hit(button('部屋を作る',confirmation));
      const selected=page.getByTestId('selected-scenario');
      await selected.waitFor();
      const draft=JSON.parse(await selected.innerText());
      assert.equal(draft.version,2);
      assert.deepEqual(Object.keys(draft).sort(),['publication','scenario','version']);
      assert.equal(draft.publication.title,'はじめての建築');
      assert.equal(draft.publication.seating.lateJoin,'closed');
      assert.equal(draft.scenario.rules.materials,'starter');
      assert.equal(await page.evaluate(()=>localStorage.getItem('rpg-create-mode-projects-v2')),before);
      console.log('PASS',v.name,'saved author build selection, unsupported race, consent, draft and original isolation');
    }finally{await context.close();}
  }
}finally{await browser?.close();await vite.close();}
