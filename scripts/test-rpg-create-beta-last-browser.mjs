import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.RPG_BETA_ORDER_QA||await mkdtemp(join(tmpdir(),'rpg-beta-order-'));
await mkdir(output,{recursive:true});
const baseline=process.env.RPG_BETA_ORDER_BEFORE==='1';
const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-beta-order-fixture',configureServer(server){
  server.middlewares.use('/__rpg_entry_fixture',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await server.transformIndexHtml('/__rpg_entry_fixture','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-creative-studio-title.tsx"></script>'));
  });
 }}]});
let browser;
try {
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__rpg_entry_fixture?public=1';
 for(const [device,width,height] of [['desktop',1440,880],['phone-portrait',390,844],['phone-landscape',844,390]]){
  const touch=device!=='desktop',page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'ja-JP'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const hit=locator=>touch?locator.tap():locator.click();
  const button=name=>page.getByRole('button',{name,exact:true});
  const beta='ゲームをつくる（β）';
  try{
   await page.route(/^https:\/\//,r=>r.fulfill({status:404,body:''}));
   await page.goto(url);
   for(const saved of [false,true]){
    if(saved){
      await page.evaluate(async()=>{
       const e=await import('/src/rpg/engine.ts'),c=await import('/src/rpg/creative.ts');
       const s=await import('/src/rpg/worldSave.ts');
       const world=e.createWorld(42,undefined,0);e.addPlayer(world,'local','緑の工房');c.openCreativeWorld(world,world.players.local);
       await s.writeWorldSave({version:1,savedAt:42,selfId:'local',world,player:{id:'WARRIOR',deck:[],relics:[],currentHp:75,maxHp:75}});
      });
      await page.reload();
    }
    await hit(button('クリエイトモード'));
    const ordered=page.locator('.game-launch-menu > button');
    const actions=[...(saved?['再開',baseline?'保存データを削除':'はじめから']:['はじめから']),'オンラインの部屋を作る','招待に参加する'];
    const expected=(baseline?[beta,...actions]:[...actions,beta]);
    await ordered.last().waitFor();
    assert.deepEqual(await ordered.evaluateAll(elements=>elements.map(el=>el.firstChild.textContent.trim())),expected);
    const box=await button(beta).boundingBox();
    assert.ok(box&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height);
    if(!baseline){
      const previous=await ordered.evaluateAll(elements=>elements.slice(0,-1).map(el=>el.getBoundingClientRect().bottom));
      assert.ok(previous.every(bottom=>box.y>=bottom),'beta owns the final row');
    }
    await page.screenshot({path:join(output,(baseline?'before':'after')+'-'+device+(saved?'-saved':'')+'.png')});
    await hit(button(beta));
    const library=page.getByRole('region',{name:'制作プロジェクト'});
    await library.waitFor();
    for(const label of ['建築サンプルから作る','天空アスレチックを試す','天空サンプルを編集する'])assert.ok(await button(label).isEnabled());
    assert.equal(await button('保存済みワールドをコピー').isEnabled(),saved);
    if(saved){
     await hit(button('建築サンプルから作る'));
     const panel=page.getByRole('region',{name:'ゲーム設定（β）'});
     await panel.waitFor();
     await hit(button('変更を保存'));
     await panel.getByRole('status').getByText('設定を保存しました。').waitFor();
    }else await hit(button('クリエイトモードへ'));
   }
   if(!baseline){
    const projects=await page.evaluate(()=>localStorage.getItem('rpg-create-mode-projects-v2'));
    assert.ok(projects,'authoring preserved a project');
    for(const query of ['?public=1&paused=1','?paused=1']){
      await page.goto(url.split('?')[0]+query);
      await hit(button('クリエイトモード'));
      await button('再開').waitFor();
      const ordered=page.locator('.game-launch-menu > button');
      assert.deepEqual(await ordered.evaluateAll(els=>els.map(el=>el.firstChild.textContent.trim())),
        ['再開','はじめから','オンラインの部屋を作る','招待に参加する']);
      assert.equal(await button(beta).count(),0);
      assert.equal(await button('ルール付きワールドを作る').count(),0);
      assert.equal(await button('マイゲーム').count(),0);
      assert.equal(await page.evaluate(()=>localStorage.getItem('rpg-create-mode-projects-v2')),projects);
      if(query.includes('public'))await page.screenshot({path:join(output,'paused-'+device+'.png')});
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',device,baseline?'before':'after','paused in normal/debug, regular actions and saves preserved, authoring QA opt-in');
  }finally{await page.close();}
 }
}finally{await browser?.close();await vite.close();}
