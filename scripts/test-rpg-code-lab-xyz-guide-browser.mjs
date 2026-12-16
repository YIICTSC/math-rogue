import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.RPG_CODE_LAB_QA||await mkdtemp(join(tmpdir(),'code-lab-xyz-hint-'));
await mkdir(output,{recursive:true});
const server=await createServer({logLevel:'error',cacheDir:join(output,'vite'),optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','blockly/core','blockly/msg/ja','blockly/msg/en']},
  server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'code-lab-xyz-hint-qa',configureServer(v){
    v.middlewares.use('/code-lab-xyz-hint',async(req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await v.transformIndexHtml(req.originalUrl,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><style>.fixture-map{height:100%;width:100%}.fixture-map canvas{display:block;width:100%;height:100%}</style><script type="module" src="/scripts/fixtures/code-lab-workshop-ui.tsx"></script>'));
    });
  }}]});
let browser;
try{
  await server.listen();
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/code-lab-xyz-hint';
  browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER||undefined,args:['--no-sandbox']});
  const errors=[];
  for(const [device,viewport,touch] of [
    ['pc',{width:1200,height:800},false],
    ['phone',{width:390,height:844},true],
    ['phone-landscape',{width:844,height:390},true],
  ]){
    const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch});
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(12000);
    const hit=element=>touch?element.tap():element.click();
    const button=(name,p=page)=>p.getByRole('button',{name,exact:true});
    const guide=page.getByTestId('code-lab-xyz-hint');
    const dialog=page.getByRole('dialog',{name:'XYZは、場所を表す3つの数字',exact:true});
    const open=async(name,level)=>{
      await hit(button('教材'));
      if(level)await hit(button(String(level)));
      await hit(page.getByRole('button',{name}));
    };
    await page.goto(url);
    await open(/はじめの一歩/);
    assert.equal(await guide.count(),0);
    assert.equal(await dialog.count(),0);
    await open(/北の観測所/);
    await dialog.waitFor();
    await hit(button('教材を始める',dialog));
    await dialog.waitFor({state:'detached'});
    await guide.waitFor();
    await open(/角の落とし物/);
    assert.equal(await dialog.count(),0);
    await guide.getByText('ヒント：XYZ座標図',{exact:true}).waitFor();
    const review=button('XYZの図解を見る',guide);
    assert(await guide.evaluate(node=>{
      const parent=node.parentElement.getBoundingClientRect(),r=node.getBoundingClientRect();
      const btn=node.querySelector('button').getBoundingClientRect();
      return r.top>=parent.top&&r.bottom<=parent.bottom&&btn.bottom<=innerHeight&&btn.right<=innerWidth;
    }),'diagram and button are visible without scrolling at '+device);
    await page.screenshot({path:join(output,'code-lab-xyz-hint-'+device+'.png')});
    await hit(review);
    await dialog.waitFor();
    await hit(button('教材に戻る',dialog));
    await dialog.waitFor({state:'detached'});
    await open(/石の有無/,3);
    await guide.waitFor();
    assert.equal(await dialog.count(),0);
    await open(/階段の段数/,4);
    assert.equal(await guide.count(),0);
    await page.close();
  }
  const classroom=await browser.newPage({viewport:{width:900,height:680}});
  classroom.on('pageerror',error=>errors.push(error.message));
  await classroom.goto(url+'?coordinate-assignment=1');
  await classroom.getByRole('button',{name:'課題を開く',exact:true}).click();
  await classroom.getByTestId('code-lab-xyz-hint').waitFor();
  await classroom.getByText(/X 31 · Y -24 · Z 2/).waitFor();
  assert.equal(await classroom.getByRole('dialog',{name:'XYZは、場所を表す3つの数字',exact:true}).count(),0);
  await classroom.close();
  assert.deepEqual(errors,[]);
  console.log('PASS: Code Lab shared XYZ diagram, review button and first-only intro in desktop, portrait, landscape and classroom!');
}finally{await browser?.close();await server.close();}
