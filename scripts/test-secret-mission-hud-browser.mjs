import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'secret-hud-browser-'));
let vite,browser;
try{
  vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
    server:{host:'127.0.0.1',port:5328,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    plugins:[{name:'mission-hud-qa',configureServer(s){s.middlewares.use('/mission-hud-test',async(_,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await s.transformIndexHtml('/mission-hud-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#root{height:100dvh}</style><div id="root"></div><script type="module" src="/scripts/fixtures/secret-mission-hud.tsx"></script>'));
    });}}]});
  await vite.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const url='http://127.0.0.1:'+vite.httpServer.address().port+'/mission-hud-test';
  const ctx=await browser.newContext({hasTouch:true});
  const page=await ctx.newPage(), errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const fit=async(selector,width,height)=>{
    const box=await page.locator(selector).boundingBox();
    assert(box&&box.x>=-.5&&box.y>=-.5&&box.x+box.width<=width+.5&&box.y+box.height<=height+.5,selector+' fits '+width+'×'+height);
    return box;
  };
  for(const [locale,width,height,labels] of [
    ['ja',320,568,['地図を開く','通報','緊急会議','参加者','発言','投票','投票する','投票結果']],
    ['en',844,390,['Open map','Report','Emergency meeting','Players','Discussion','Vote','Submit vote','Vote result']],
    ['hi',390,844,['ちずを ひらく','つうほう','きんきゅう かいぎ','さんかしゃ','はつげん','とうひょう','とうひょうする','とうひょう けっか']],
    ['ja',1280,800,['地図を開く','通報','緊急会議','参加者','発言','投票','投票する','投票結果']],
  ]){
    await page.setViewportSize({width,height});
    await page.goto(url+'?locale='+locale,{waitUntil:'commit'});
    const button=(name)=>page.getByRole('button',{name,exact:true});
    await button(labels[0]).waitFor();
    const hud=await fit('.sm-field-hud',width,height), dock=await fit('.sm-context-actions',width,height), stick=await fit('.sm-stick',width,height);
    assert(hud.y+hud.height<height*.38,'HUD stays at screen edge');
    assert(dock.x>=stick.x+stick.width-1,'Action dock does not overlap the movement stick');
    assert(dock.height<=Math.min(155,height*.44));
    for(const control of [button(labels[0]),button(labels[1])]){
      const rect=await control.boundingBox();
      assert(rect.width>=44&&rect.height>=44,'Main actions fit a touch target');
    }
    assert.equal(await page.getByRole('progressbar').getAttribute('value'),'5');
    assert.equal(await page.locator('.sm-context-actions button').count(),3);
    assert.equal(await page.locator('.sm-context-actions button').first().getAttribute('data-action'),'report');
    await page.locator('.sm-hud-action[data-action=power]').tap();
    assert.equal(await page.evaluate(()=>window.secretHudCommands.at(-1).type),'ability');
    await page.locator('.sm-hud-action[data-action=primary]').tap();
    assert.equal(await page.evaluate(()=>window.secretHudCommands.at(-1).type),'task');
    await button(labels[0]).tap();await page.locator('.sm-map-panel').waitFor();await page.keyboard.press('Escape');
    await page.screenshot({path:join(output,'field-'+width+'.png')});
    await button(labels[1]).tap();
    const talk=page.getByRole('dialog',{name:labels[2]});
    await talk.waitFor();
    await fit('.sm-meeting-console',width,height);
    assert.equal(await page.evaluate(()=>window.secretHudCommands.at(-1).type),'report');
    if(height>width&&width<=620){
      assert(await button(labels[4]).isVisible());
      assert(!(await page.locator('.sm-meeting-roster').isVisible()));
      await button(labels[3]).tap();
      assert(await page.locator('.sm-meeting-roster').isVisible());
      await button(labels[4]).tap();
    }else{
      assert(await page.locator('.sm-meeting-chat').isVisible());
      assert(await page.locator('.sm-meeting-roster').isVisible());
    }
    await page.screenshot({path:join(output,'meeting-'+width+'.png')});
    await page.evaluate(()=>window.secretHudSetPhase('vote'));
    const vote=page.getByRole('dialog',{name:labels[5]});
    await vote.waitFor();
    assert(await button(labels[6]).isDisabled());
    await page.locator('.sm-meeting-seat').filter({hasText:'Reporter'}).tap();
    await button(labels[6]).tap();
    assert.equal(await page.evaluate(()=>window.secretHudCommands.at(-1).type),'vote');
    await page.evaluate(()=>window.secretHudSetPhase('eject'));
    await page.getByRole('dialog',{name:labels[7]}).waitFor();
    assert(await page.locator('.sm-meeting-vote-summary').isVisible());
  }
  assert.deepEqual(errors,[]);
  console.log('PASS field actions and 38-player staged meetings, JP/EN/hiragana, 320×568/390×844/844×390/1280×800; screenshots '+output);
}finally{await browser?.close();await vite?.close();}
