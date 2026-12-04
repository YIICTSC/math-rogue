import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;

try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'コインは移していません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'No coins were moved'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'コインは そのまま'},
 ];
 for(const spec of langs){
  if(process.env.BANK_CASE&&spec.lang!==process.env.BANK_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf();
  const payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const position=await page.evaluate(({key,time,low})=>import('/src/mini-games/gakuro-island/engine.ts').then(e=>{
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real'},time),world=e.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
    const p=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.position={x:p.x,z:p.z};s.energy=12;s.coins=90;s.inventory.wood=7;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality',low?'low':'normal');
    return s.position;
   }),{key,time,low:true});
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));
    await act(page.getByRole('button',{name:spec.work,exact:true}));
    await act(page.locator('[data-island-open-bank]'));
   };
   const loc=(name)=>page.locator('[data-bank-'+name+']');
   const wallet=loc('wallet'),bank=loc('balance'),amount=loc('amount'),review=loc('review'),confirm=loc('confirm');
   await open();
   await page.locator('[data-island-bank=open]').waitFor();
   assert.equal(await wallet.innerText(),'90');assert.equal(await bank.innerText(),'0');
   assert(await review.isDisabled());
   await amount.fill('９１');assert.equal(await amount.inputValue(),'91');assert(await review.isDisabled());
   await amount.fill('60');await act(review);await act(loc('cancel'));
   assert.equal((await payload()).bank,undefined);
   await act(review);
   await page.evaluate(key=>{
    const set=Storage.prototype.setItem;window.restoreBankQA=()=>{Storage.prototype.setItem=set;};
    Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.bank)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
   },key);
   await act(confirm);await loc('status').filter({hasText:spec.fail}).waitFor();
   assert.equal((await payload()).coins,90);assert.equal((await payload()).bank,undefined);
   await page.evaluate(()=>window.restoreBankQA());await act(confirm);
   await loc('receipt').waitFor();
   assert.equal((await payload()).coins,30);assert.equal((await payload()).bank.balance,60);
   await act(page.locator('[data-bank-action=withdraw]'));await amount.fill('20');await act(review);await act(confirm);
   assert.equal((await payload()).coins,50);assert.equal((await payload()).bank.balance,40);
   assert.equal(await loc('receipt').count(),2);
   await page.screenshot({path:join(output,'bank-open-'+spec.lang+'.png')});
   const o=await wallet.boundingBox();assert(o&&o.width>0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
   await act(loc('return'));await page.locator('[data-island-open-bank]').waitFor();
   const state=await payload();assert.deepEqual(state.position,position);assert.equal(state.energy,12);assert.equal(state.inventory.wood,7);
   await page.clock.setFixedTime(time+9*60*60*1000);
   await open();await page.locator('[data-island-bank=closed]').waitFor();
   assert.equal(await loc('receipt').count(),2);assert.equal(await amount.count(),0);
   assert.equal(await bank.innerText(),'40');assert.equal(await wallet.innerText(),'50');
   await page.screenshot({path:join(output,'bank-closed-'+spec.lang+'.png')});
   await act(loc('return'));await act(page.locator('[data-island-open-post]'));
   await page.locator('[data-island-post=closed]').waitFor();
   assert.equal(await page.locator('[data-mail-send]').count(),0);
   await act(page.locator('[data-post-return]'));
   await page.clock.setFixedTime(time+24*60*60*1000);
   await open();await act(loc('return'));await act(page.locator('[data-island-open-post]'));
   const post=page.locator('[data-island-post=open]');await post.waitFor();
   const send=post.locator('[data-mail-send]'),mailRead=post.locator('[data-mail-open]');
   await post.locator('[data-mail-template=thanks]').click();
   if(spec.lang==='ja'){
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.restorePost=()=>{Storage.prototype.setItem=set};
     Storage.prototype.setItem=function(key,v){if(key===k&&JSON.parse(v).state.residentMailDay)throw new DOMException('QA','QuotaExceededError');return set.call(this,key,v)};
    },key);
    await act(send);await post.getByRole('status').filter({hasText:'エネルギーは変えていません'}).waitFor();
    assert.equal((await payload()).energy,12);assert.equal((await payload()).residentMailDay,0);
    await page.evaluate(()=>window.restorePost());
   }
   await act(send);await post.locator('[data-mail-status=pending]').waitFor();
   assert.equal((await payload()).energy,11);assert(await send.isDisabled());
   await page.screenshot({path:join(output,'post-pending-'+spec.lang+'.png')});
   await page.clock.setFixedTime(time+2*24*60*60*1000);
   await open();await act(loc('return'));await act(page.locator('[data-island-open-post]'));
   await post.locator('[data-mail-status=unread]').waitFor();
   await act(mailRead);await post.locator('[data-mail-reply]').waitFor();
   assert.equal(await post.locator('[data-post-unread]').innerText(),'0');
   assert.equal(Object.values((await payload()).residentMail)[0][0].read,true);
   assert.equal((await payload()).energy,11);
   await page.screenshot({path:join(output,'post-read-'+spec.lang+'.png')});
   if(spec.lang==='ja'){
    await page.clock.setFixedTime(time+3*24*60*60*1000);
    await open();await amount.fill('12');await act(review);
    await page.evaluate(k=>{const save=JSON.parse(localStorage.getItem(k));save.state.coins+=5;save.state.inventory.wood+=1;localStorage.setItem(k,JSON.stringify(save));},key);
    await act(confirm);await loc('status').filter({hasText:'別の操作で記録が変わりました'}).waitFor();
    assert.equal((await payload()).bank.balance,40);assert.equal((await payload()).coins,55);assert.equal((await payload()).inventory.wood,8);
    await page.waitForTimeout(3700);assert.equal((await payload()).coins,55);assert.equal((await payload()).inventory.wood,8);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS island bank '+spec.lang+' '+spec.width+'×'+spec.height+': real launcher and hall, cancel, quota rollback and retry, withdrawal, reload, closed hours and passbook; post office next-day letters and saved read flag.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
