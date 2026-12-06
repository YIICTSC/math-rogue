import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-quality-'));
await mkdir(out,{recursive:true});
const legacy='learning-rogue:gakuro-island:quality',current=legacy+':v2',save='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'qa-island-quality',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const {width,height,lang,old,settings,light,sound,math,unit,start,resume} of [
  {width:1200,height:760,lang:'ja',old:null,settings:'設定',light:'軽い画質にする',sound:'音楽と効果音',math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
  {width:390,height:844,lang:'ja',old:'low',settings:'設定',light:'軽い画質にする',sound:'音楽と効果音',math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
  {width:390,height:844,lang:'en',old:'normal',settings:'Settings',light:'Performance mode',sound:'Music and sounds',math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 ]){
  if(process.env.QUALITY_CASE&&process.env.QUALITY_CASE!==(old??'fresh'))continue;
  const touch=width<1000,ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:lang==='en'?'en-US':'ja-JP'});
  try{
   const page=await ctx.newPage();page.setDefaultTimeout(35000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const act=loc=>touch?loc.tap():loc.click();
   await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
   const raw=old?await page.evaluate(async({legacy,current,save,old})=>{
    const engine=await import('/src/mini-games/gakuro-island/engine.ts');
    const island=engine.createIsland({seed:'quality-migrate-qa',name:'こもれび島',playerName:'旅人',mode:'real'},new Date(2026,11,5,11).valueOf());
    island.coins=321;island.energy=17;island.inventory.apple=4;
    const data=engine.writeIslandSave(island);localStorage.setItem(legacy,old);localStorage.setItem(save,data);
    if(localStorage.getItem(current)!==null)throw Error('fresh fixture has an active preference');
    return data;
   },{legacy,current,save,old}):null;
   async function open(){
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await picker.waitFor({timeout:12000}).catch(async e=>{console.error("picker error",errors, (await page.locator("body").innerText()).slice(0,950));throw e;});
    await act(picker.getByRole('button',{name:math,exact:true}));
    await act(picker.getByRole('button',{name:unit}).first());
    await act(picker.getByRole('button',{name:start}));
    if(old)await page.getByRole('button',{name:resume}).waitFor();
    await act(page.getByRole('button',{name:settings,exact:true}));
   }
   const checked=()=>{
    const box=page.getByRole('checkbox',{name:light,exact:true});
    return [box,page.getByRole('checkbox',{name:sound,exact:true})];
   };
   const read=()=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[legacy,current,save]);
   await open();
   assert.equal(await checked()[0].isChecked(),false);
   assert.equal(await checked()[1].isChecked(),true);
   assert.deepEqual(await read(),[old,null,raw]);
   await act(checked()[0]);
   assert.equal(await checked()[0].isChecked(),true);
   assert.deepEqual(await read(),[old,'low',raw]);
   await page.reload({waitUntil:'domcontentloaded'});
   await open();
   assert.equal(await checked()[0].isChecked(),true);
   await act(checked()[0]);
   assert.equal(await checked()[0].isChecked(),false);
   assert.deepEqual(await read(),[old,'normal',raw]);
   await page.reload({waitUntil:'domcontentloaded'});
   await open();
   assert.equal(await checked()[0].isChecked(),false);
   assert.equal(await checked()[1].isChecked(),true);
   assert.deepEqual(await read(),[old,'normal',raw]);
   if(old==='low')await page.screenshot({path:join(out,'island-quality-default-mobile.png')});
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,old??'fresh','standard graphics and sound, manual lightweight choice persists, old preferences and raw save bytes unchanged');
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await vite?.close();}
