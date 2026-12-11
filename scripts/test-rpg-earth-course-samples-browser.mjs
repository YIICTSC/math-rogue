import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const dir=process.env.RPG_EARTH_COURSE_QA||await mkdtemp(join(tmpdir(),'earth-course-'));
await mkdir(dir,{recursive:true});
const fixture='/scripts/fixtures/earth-course-samples.tsx';
const server=await createServer({logLevel:'error',cacheDir:join(dir,'vite'),optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','blockly/core','blockly/msg/ja','blockly/msg/en']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'earth-course-fixture',configureServer(v){
 v.middlewares.use('/earth-course-fixture',async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await v.transformIndexHtml(req.originalUrl,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="'+fixture+'"></script>'));});
}}]});
let browser;
try{
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/earth-course-fixture';
 browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER||undefined,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1200,height:800}});
 page.setDefaultTimeout(15000);
 await page.goto(url);
 await page.getByRole('button',{name:'共同ゲーム',exact:true}).click();
 const race=page.getByRole('button',{name:/地球チェックポイントレース.*一人で試す/});
 await race.waitFor();
 const materials=page.getByLabel('建築素材',{exact:true});
 assert.equal(await materials.inputValue(),'gather');
 await materials.selectOption('infinite');
 await page.screenshot({path:join(dir,'earth-course-solo-menu.png')});
 await race.click();
 await page.getByRole('heading',{name:'地球ワールド'}).waitFor();
 assert.equal(await page.getByTestId('sample-materials').textContent(),'infinite');
 await page.locator('output').getByText(/running|countdown/).waitFor();
 await page.goto(url+'?online=1');
 await page.getByRole('button',{name:'共同ゲーム',exact:true}).click();
 await page.getByRole('button',{name:/みんなで地球探検.*仲間を募集/}).click();
 await page.getByRole('heading',{name:'地球ワールド'}).waitFor();
 assert.equal(await page.getByTestId('sample-materials').textContent(),'gather');
 const guest=page.getByRole('region',{name:'guest'}),host=page.getByRole('region',{name:'host'});
 await guest.locator('summary').click();await guest.getByRole('button',{name:'参加',exact:true}).click();
 await host.locator('summary').click();await host.getByText('2 人参加',{exact:true}).waitFor();
 await page.screenshot({path:join(dir,'earth-course-online-lobby.png')});
 await host.getByRole('button',{name:'全員で開始',exact:true}).click();
 await page.locator('output').getByText(/running|countdown/).waitFor();
 console.log('PASS Earth Code Lab sample menu, solo start, co-op two-participant lobby with start.');
}finally{await browser?.close();await server.close();}
