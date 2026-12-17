import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const key='gakuro-fantasia:save:v1';
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'expedition-test',configureServer(s){
   s.middlewares.use('/expedition',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml('/expedition','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
   });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/expedition';
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const out=process.env.FANTASIA_SHOTS;
 if(out)await mkdir(out,{recursive:true});
 await page.addInitScript(key=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,position:{x:0,z:12,yaw:0,pitch:-.1},view:'third',worldMinute:600}));
 },key);
 const open=async()=>{
  await page.getByRole('button',{name:/^探索手帳/}).click();
  await page.locator('[data-fantasia-open-expedition]').click();
  await page.locator('.gf-expedition[open]').waitFor();
 };
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const tab=name=>page.getByRole('navigation').getByRole('button',{name,exact:true});
 await page.goto(url);await page.getByRole('button',{name:'続きから'}).click();
 await open();assert.equal((await read()).campaign,undefined);
 if(out)await page.screenshot({path:out+'/gakurodia-map.png'});
 await tab('持ち物').click();await page.locator('[data-fantasia-gather]').click();
 assert.deepEqual((await read()).campaign.inventory.claimed,['village']);
 await tab('商店・工房').click();await page.locator('[data-fantasia-craft=tea]').click();
 const crafted=await read();assert.equal(crafted.campaign.inventory.bag.tea,2);
 assert(crafted.campaign.progression.skills.craft.xp>0);
 if(out)await page.screenshot({path:out+'/gakurodia-market.png'});
 await tab('依頼').click();await page.locator('[data-fantasia-quest]').first().click();
 assert.equal((await read()).campaign.quests.decisions.length,1);
 await tab('住人').click();await page.getByText('ソラ',{exact:true}).waitFor();
 await tab('地図').click();await page.getByRole('button',{name:'旅立ちの道',exact:true}).click();
 await page.locator('.gf-expedition').waitFor({state:'hidden'});
 assert.equal((await read()).position.z,23);
 await page.reload();await page.getByRole('button',{name:'続きから'}).click();await open();
 const restored=await read();assert.equal(restored.campaign.inventory.bag.tea,2);
 assert.equal(restored.campaign.quests.decisions.length,1);
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  await page.setViewportSize(viewport);
  const rect=await page.locator('.gf-expedition').boundingBox();assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=viewport.width+1&&rect.y+rect.height<=viewport.height+1);
 }
 await page.keyboard.press('Escape');await page.locator('.gf-expedition').waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);
 console.log('PASS expedition: legacy save, gathering, crafting, skill XP, quest decisions, schedules, travel, reload and responsive modal');
} finally{await browser?.close();await server.close();}
