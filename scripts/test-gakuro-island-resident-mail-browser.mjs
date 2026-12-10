import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:420,height:860},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.addInitScript(()=>{const now=Date.now;Date.now=()=>now()+Number(sessionStorage.getItem('test-island-mail-day')||0)*86400000;});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await page.screenshot({path:join(output,'island-problem-choice.png')});
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 await button('はじめから').click();
 await page.getByLabel('島の名前').fill('ゆうびん島');await button('島へ出発').click();
 const field=page.locator('[data-island-phase=field]'),entry=page.locator('[data-island-mailbox-entry]');
 await field.waitFor();
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const path=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),m=await import('/src/mini-games/gakuro-island/residentMail.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=e.getIsland(state.seed);
  const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
  const todo=[[{x,z},[]]],seen=new Set([x+','+z]);
  for(const [p,keys] of todo){
   if(m.mailboxAvailable({...state,position:p}))return keys;
   for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
    const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;if(!seen.has(id)&&e.canWalk(world,q)){seen.add(id);todo.push([q,[...keys,k]]);}
   }
  }
 });assert(path);for(const key of path)await page.keyboard.press(key);
 await entry.tap();
 const mailbox=page.getByRole('dialog',{name:'郵便ポスト'});
 const previousResidentIds=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki'];
 const expectedRecipients=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  if(!state)throw new Error('Mailbox test has no valid Island save');
  return e.getResidents(state).map(resident=>resident.id).sort();
 });
 assert(previousResidentIds.every(id=>expectedRecipients.includes(id)),'All original residents stay in the island roster');
 const recipients=await mailbox.locator('[data-mail-resident]').evaluateAll(elements=>elements.map(el=>el.dataset.mailResident).sort());
 assert.deepEqual(recipients,expectedRecipients,'Every island resident appears exactly once in the mailbox');
 assert.equal(await mailbox.locator('[data-mail-template]').count(),3);
 await mailbox.locator('[data-mail-resident=komugi]').tap();await mailbox.locator('[data-mail-template=islandNews]').tap();
 const sent=await energy();
 await mailbox.locator('[data-mail-send]').tap();
 await mailbox.locator('[data-mail-status=pending]').waitFor();
 assert.equal(await energy(),sent-1);
 assert.equal(await mailbox.locator('[data-mail-send]').isDisabled(),true);
 assert.equal(await mailbox.locator('[data-mail-open]').count(),0);
 await button('閉じる').tap();
 await button('島のタイトルへ').click();
 await page.evaluate(()=>sessionStorage.setItem('test-island-mail-day','1'));
 await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await entry.tap();await mailbox.locator('[data-mail-resident=komugi]').tap();
 await mailbox.locator('[data-mail-status=unread]').waitFor();
 assert.equal(await mailbox.locator('[data-mail-send]').isEnabled(),true);
 await mailbox.locator('[data-mail-open]').tap();
 await mailbox.locator('[data-mail-status=read] [data-mail-reply]').waitFor();
 assert.equal(await energy(),sent-1);
 await page.screenshot({path:join(output,'postal-reply-phone.png')});
 await button('閉じる').tap();await button('島のタイトルへ').click();
 await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await entry.tap();await mailbox.locator('[data-mail-resident=komugi]').tap();await mailbox.locator('[data-mail-status=read]').waitFor();
 assert.equal(await mailbox.locator('[data-mail-status=unread]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS actual island mailbox: templates, same-day cap, day-two reply, free reading, and persistence through reload');
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
