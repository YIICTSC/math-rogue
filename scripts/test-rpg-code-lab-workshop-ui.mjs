import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0},plugins:[{
  name:'code-lab-workshop-qa',configureServer(v){v.middlewares.use('/code-lab-workshop',async(req,res)=>{
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(await v.transformIndexHtml(req.originalUrl,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><style>.fixture-map{height:100%;width:100%}.fixture-map canvas{display:block;width:100%;height:100%}</style><script type="module" src="/scripts/fixtures/code-lab-workshop-ui.tsx"></script>'));
  });},
}]});
const output=process.env.RPG_CODE_LAB_QA??'tmp/code-lab-workshop';
await mkdir(output,{recursive:true});
await server.listen();
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/code-lab-workshop';
  const desktop=await browser.newPage({viewport:{width:1200,height:800}});
  await desktop.goto(url);
  const btn=(p,name)=>p.getByRole('button',{name,exact:true});
  const errors=[];
  desktop.on('pageerror',error=>errors.push(error.message));
  const brightness=async()=>{
    const canvas=desktop.locator('.fixture-map canvas');
    await canvas.waitFor();
    return canvas.evaluate(async node=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const {width,height}=node;
      const sample=node.getContext('2d').getImageData(0,0,width,height).data;
      let total=0,n=0;
      for(let i=0;i<sample.length;i+=100){total+=sample[i]+sample[i+1]+sample[i+2];n++;}
      return total/n;
    });
  };
  const previewBrightness=await brightness();
  await btn(desktop,'ワールド').click();
  assert(previewBrightness>await brightness()+5,'preview ignores night tint without changing the real world');
  await btn(desktop,'試運転').click();
  await btn(desktop,'JavaScript').click();
  const source=desktop.getByLabel('JavaScript',{exact:true});
  const code='lab.on("chat", "1", (v_event_args, v_event_position) => {\n  lab.message("Live chat worked");\n});';
  await source.fill(code);
  await btn(desktop,'ブロックに変換').click();
  await btn(desktop,'ゲームへ').click();
  const guide=desktop.getByRole('dialog',{name:'ワールドでチャットコマンドを使う',exact:true});
  await guide.getByText('1',{exact:true}).waitFor();
  await desktop.screenshot({path:join(output,'chat-ready-guide.png')});
  await btn(guide,'編集に戻る').click();
  assert.equal(await btn(desktop,'試運転').getAttribute('aria-pressed'),'true');
  await btn(desktop,'ゲームへ').click();
  await btn(guide,'イベント待ちにしてゲームへ').click();
  await desktop.getByText('実ワールド',{exact:true}).waitFor();
  const chat=desktop.getByLabel('実ワールドのチャット');
  await chat.fill('1');await chat.press('Enter');
  await desktop.getByText('Live chat worked',{exact:true}).waitFor();

  const phone=await browser.newPage({viewport:{width:478,height:930},hasTouch:true,isMobile:true});
  phone.on('pageerror',error=>errors.push(error.message));
  await phone.goto(url);
  await btn(phone,'教材').tap();
  await phone.getByRole('button',{name:/はじめの一歩/}).tap();
  const editor=phone.getByTestId('code-lab-workspace');
  const scale=()=>editor.locator('svg.blocklySvg .blocklyBlockCanvas').evaluate(node=>node.getCTM().a);
  await editor.locator('svg.blocklySvg .blocklyBlockCanvas').waitFor();
  const original=await scale();
  assert(original<=.85&&original>=.32);
  const cdp=await phone.context().newCDPSession(phone);
  const box=await editor.boundingBox(),x=box.x+box.width*.64,y=box.y+box.height*.66;
  const pinch=async (from,to)=>{
    const event=(type,r)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:r===undefined?[]:[{x:x-r,y,id:1},{x:x+r,y,id:2}]});
    await event('touchStart',from);
    for(let i=1;i<=6;i++)await event('touchMove',from+(to-from)*i/6);
    await event('touchEnd');
  };
  await pinch(20,57);
  const enlarged=await scale();
  assert(enlarged>original+.05,'pinch out enlarges the blocks');
  await pinch(57,19);
  assert(await scale()<enlarged-.05,'pinch in shrinks the blocks');
  const tray=editor.locator('.blocklyFlyout:not(.blocklyTrashcanFlyout)');
  const library=phone.getByRole('complementary',{name:'ブロック置き場'});
  const tapBlock=async name=>{
    await library.getByPlaceholder('ブロック検索').fill(name);
    if(!await tray.isVisible())await btn(phone,'ブロック一覧').tap();
    await tray.locator('g.blocklyDraggable').filter({hasText:name}).first().tap({position:{x:24,y:11}});
    await editor.locator('svg.blocklySvg .blocklyBlockCanvas').getByText(name,{exact:true}).waitFor();
  };
  await tapBlock('ガクロイドを呼ぶ');
  console.log("PASS tray tap inserts a single block");
  assert.equal(await editor.locator('svg.blocklySvg .blocklyBlockCanvas').getByText('ガクロイドを呼ぶ',{exact:true}).count(),1);
  await btn(phone,'JavaScript').tap();
  await phone.getByLabel('JavaScript',{exact:true}).fill('lab.summon();\nlab.moveDirection("forward", 1);');
  await btn(phone,'ブロックに変換').tap();
  await btn(phone,'実行').tap();
  const complete=phone.getByRole('dialog',{name:'教材クリア！',exact:true});
  await complete.waitFor();
  await complete.locator('img').evaluate(img=>img.decode());
  await phone.screenshot({path:join(output,'lesson-clear-touch.png')});
  await btn(complete,'もう一回').tap();
  await complete.waitFor({state:'detached'});
  await btn(phone,'実行').tap();
  await complete.waitFor();
  await btn(complete,'次の教材へ').tap();
  await complete.waitFor({state:'detached'});
  assert(!(await phone.locator('.code-lab-lesson').innerText()).includes('はじめの一歩'));
  await btn(phone,'ワールドを見る').tap();
  assert.equal(await phone.locator('[data-daylight=true]').count(),1);
  await btn(phone,'ワールド').tap();
  assert.equal(await phone.locator('[data-daylight=false]').count(),1);
  await btn(phone,'編集').tap();
  await btn(phone,'JavaScript').tap();
  await phone.getByLabel('JavaScript',{exact:true}).fill('lab.select("redwool");');
  await btn(phone,'ブロックに変換').tap();
  await editor.locator('svg.blocklySvg .blocklyBlockCanvas').getByText('赤い羊毛',{exact:true}).tap();
  const menu=phone.getByRole('dialog',{name:'素材を選ぶ',exact:true});
  await menu.getByRole('button',{name:'黄色い羊毛',exact:true}).locator('[data-block-thumbnail="yellowwool"]').waitFor();
  await menu.getByRole('searchbox',{name:'素材を検索'}).fill('羊毛');
  await phone.screenshot({path:join(output,'lesson-material-selector.png')});
  await menu.getByRole('button',{name:'黄色い羊毛',exact:true}).tap();
  await btn(phone,'JavaScript').tap();
  assert.match(await phone.getByLabel('JavaScript',{exact:true}).inputValue(),/lab\.select\("yellowwool"\)/);
  for(const [device,viewport,touch] of [
    ['pc',{width:1200,height:800},false],
    ['phone',{width:390,height:844},true],
    ['landscape',{width:844,height:390},true],
  ]){
    const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch});
    page.on('pageerror',error=>errors.push(error.message));
    const hit=control=>touch?control.tap():control.click();
    await page.goto(url);
    const intro=page.getByRole('dialog',{name:'XYZは、場所を表す3つの数字',exact:true});
    await hit(btn(page,'教材'));
    await hit(page.getByRole('button',{name:/はじめの一歩/}));
    assert.equal(await intro.count(),0,'direction-only lesson has no XYZ pop-up');
    await hit(btn(page,'教材'));
    await hit(page.getByRole('button',{name:/北の観測所/}));
    await intro.waitFor();
    const starts=btn(intro,'教材を始める');
    await intro.getByText(/東へ2、北へ1、上へ1/).waitFor();
    assert(await intro.evaluate(node=>{
      const r=node.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;
    }));
    await page.screenshot({path:join(output,'xyz-intro-'+device+'.png')});
    await hit(starts);
    await intro.waitFor({state:'detached'});
    await hit(btn(page,'XYZの図解を見る'));
    await hit(btn(intro,'教材に戻る'));
    await intro.waitFor({state:'detached'});
    await hit(btn(page,'教材'));
    await hit(btn(page,'2'));
    await hit(page.getByRole('button',{name:/作業小屋の床：世界のXYZ/}));
    assert.equal(await intro.count(),0,'later XYZ lesson keeps the help without repeating the introduction');
    await hit(btn(page,'XYZの図解を見る'));
    await hit(btn(intro,'教材に戻る'));
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS one-click live readiness with numeric chat, touch palette add, pinch both directions, repeat/next, simulation daylight toggle and material round-trip');
}finally{await browser?.close();await server.close();}
