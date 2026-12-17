import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const saveKey='gakuro-fantasia:save:v1';
const server=await createServer({
  configFile:false,appType:'custom',logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'living-fixture',configureServer(vite){
    vite.middlewares.use('/living-test',async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await vite.transformIndexHtml('/living-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}],
});

async function exercise(browser,url,touch){
  const viewport=touch?{width:390,height:844}:{width:1280,height:800};
  const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const shot=async name=>{if(out)await page.screenshot({path:out+'/gakurodia-living-'+(touch?'touch-':'pc-')+name+'.png'});};
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
  const action=id=>page.locator('[data-living-action="'+id+'"]');
  const chestAction=id=>page.locator('[data-living-chest-action="'+id+'"]');
  const sora=page.locator('[data-living-nearby="sora"]');
  const chest=page.locator('[data-living-chest]');
  const check=async loc=>{
    await loc.waitFor();
    const box=await loc.boundingBox(),size=page.viewportSize();
    assert(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&
      box.x+box.width<=size.width+1&&box.y+box.height<=size.height+1,'clipped '+loc);
    assert(await loc.evaluate(el=>{
      const b=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    }),'blocked '+loc);
  };
  const press=async loc=>{await check(loc);if(touch)await loc.tap();else await loc.click();};
  const resume=async()=>{
    await press(page.locator('[data-fantasia-continue]'));
    await page.locator('[data-fantasia-field] canvas').first().waitFor();
    await page.locator('[data-fantasia-open-journal]').waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  };
  const reload=async()=>{await page.reload();await resume();};
  const close=async()=>{if(await action('close').isVisible())await press(action('close'));};
  // Seed only player position/clock. No pre-constructed campaign, companion, or stolen goods.
  await page.addInitScript(k=>{
    if(sessionStorage.getItem('living-test-started'))return;
    sessionStorage.setItem('living-test-started','1');
    localStorage.setItem(k,JSON.stringify({version:1,position:{x:-.7,z:16.2,yaw:0,pitch:-.1},view:'third',worldMinute:610}));
  },saveKey);
  try{
    await page.goto(url);
    assert.equal((await saved()).campaign,undefined);
    await resume();
    await check(sora);
    await shot('village');
    await press(sora);
    await page.locator('[data-living-dialog="sora"]').waitFor();
    await check(action('recruit'));
    await shot('conversation');
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await check(action('recruit'));
      await check(action('close'));
      await shot('landscape');
    }
    await press(action('recruit'));
    assert.equal((await saved()).campaign.living.follower,'sora');
    await close();
    await reload();
    await press(sora);
    await press(action('dismiss'));
    assert.equal((await saved()).campaign.living.follower,null);
    await close();
    // Walk diagonally into the village, then follow the road north to the chest.
    const canvas=page.locator('[data-fantasia-field] canvas').first();
    await canvas.focus();
    await page.keyboard.down('d');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>Number(document.querySelector('[data-fantasia-x]').dataset.fantasiaX)>1.5);
    await page.keyboard.up('d');
    await page.waitForFunction(()=>Number(document.querySelector('[data-fantasia-z]').dataset.fantasiaZ)<8);
    await page.keyboard.up('w');
    await press(chest);
    await press(chestAction('take'));
    const offense=await saved();
    assert.equal(offense.campaign.living.bounty,15,'witnessed theft should incur a fine');
    await shot('witness');
    await reload();
    assert.equal((await saved()).campaign.living.bounty,15);
    await press(chest);
    await press(chestAction('return'));
    const returned=await saved();
    assert.equal(returned.campaign.living.bounty,0,'return should cancel the associated fine');
    assert.equal(returned.campaign.inventory.coins,offense.campaign.inventory.coins);
    await shot('return');
    await reload();
    assert.equal((await saved()).campaign.living.bounty,0);
    await press(chest);
    await check(chestAction('take'));
    // Branch from the witnessed save at Nagi's daytime post. Test both remedies.
    const remedy=touch?'service':'pay';
    offense.position={x:-6.4,z:16.2,yaw:0,pitch:-.1};
    offense.worldMinute=800;
    offense.campaign.inventory.coins=touch?0:20;
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,offense]);
    await reload();
    await press(page.locator('[data-living-nearby="nagi"]'));
    await check(action('pay'));
    assert.equal(await action('pay').isDisabled(),touch);
    await shot('guard');
    await press(action(remedy));
    const settled=await saved();
    assert.equal(settled.campaign.living.bounty,0);
    assert(!settled.campaign.borrowed);
    assert.equal(settled.campaign.inventory.coins,touch?0:5);
    assert.equal(settled.campaign.living.serviceCount,touch?1:0);
    assert(settled.worldMinute>=(touch?920:800)&&settled.worldMinute<(touch?1020:900));
    await shot(remedy);
    await reload();
    assert.deepEqual((await saved()).campaign,settled.campaign);
    assert.deepEqual(errors,[]);
  }catch(err){
    await shot('failure');
    console.error(errors,await page.locator('body').innerText());
    throw err;
  }finally{await page.close();}
}

let browser;
try{
  await server.listen();
  if(out)await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/living-test';
  for(const touch of [false,true])await exercise(browser,url,touch);
  console.log('PASS field residents: recruit, reload, dismiss, walk to chest, witnessed theft, restitution, payment, duty, reload (keyboard and touch).');
}finally{await browser?.close();await server.close();}
