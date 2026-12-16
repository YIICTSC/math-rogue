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
  const btn=(p,name)=>p.getByRole('button',{name,exact:true});
  const errors=[];
  for(const [device,touch] of [['desktop',false],['touch',true]]){
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1200,height:800},hasTouch:touch,isMobile:touch});
    page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});
    page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text());});
    const hit=control=>touch?control.tap():control.click();
    await page.goto(url+'?nature=1',{waitUntil:'domcontentloaded'});
    console.log('PAGE',device);
    const editor=page.getByTestId('code-lab-workspace').locator('svg.blocklySvg .blocklyBlockCanvas');
    await hit(btn(page,'JavaScript'));
    const js=page.getByLabel('JavaScript',{exact:true});
    await js.fill('lab.plant(lab.worldXYZ(31, -29, 0), "wheat");\nlab.message(lab.namedAnimal("pet-lab"));');
    await hit(btn(page,'ブロックに変換'));
    await hit(editor.getByText('小麦',{exact:true}));
    const seeds=page.getByRole('dialog',{name:'種を選ぶ',exact:true});
    await seeds.getByRole('searchbox',{name:'名前で検索'}).fill('ニンジン');
    await seeds.getByRole('button',{name:'ニンジン',exact:true}).waitFor();
    if(touch)await page.screenshot({path:join(output,'nature-seed-picker.png')});
    await hit(seeds.getByRole('button',{name:'ニンジン',exact:true}));
    await hit(editor.getByText('むぎ',{exact:true}));
    const animals=page.getByRole('dialog',{name:'生き物を選ぶ',exact:true});
    await animals.getByRole('button',{name:/ひなた/}).waitFor();
    assert.equal(await animals.getByText('別の人のペット',{exact:true}).count(),0);
    if(touch)await page.screenshot({path:join(output,'nature-animal-picker.png')});
    await hit(animals.getByRole('button',{name:/ひなた/}));
    await hit(btn(page,'JavaScript'));
    assert.match(await js.inputValue(),/lab\.plant\(.+?"carrot"\)/);
    assert.match(await js.inputValue(),/lab\.namedAnimal\("qa-hen"\)/);
    await page.close();
    console.log('PASS crop and owned companion pickers from '+device+' Blockly fields');
  }
  assert.deepEqual(errors,[]);
  console.log("PASS nature pickers preserve Code Lab source IDs without exposing other players' animals");
}finally{await browser?.close();await server.close();}
