import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const key='gakuro-fantasia:save:v1';
const fixture='/housing-test';
const cacheDir=await mkdtemp(join(tmpdir(),'fantasia-housing-vite-'));
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'housing-fixture',configureServer(vite){
    vite.middlewares.use(fixture,async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await vite.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}],
});

async function exercise(browser,url,touch) {
  const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch});
  const page=await context.newPage();
  page.setDefaultTimeout(30000);
  const navigation={waitUntil:'domcontentloaded',timeout:90000};
  const cdp=touch?await context.newCDPSession(page):null;
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>requests.push([r.url(),r.failure()?.errorText]));
  const shot=async name=>{
    if(out)await page.screenshot({path:out+'/gakurodia-home-'+(touch?'touch-':'pc-')+name+'.png'});
  };
  const legacy={version:1,position:{x:12,z:20.85,yaw:0,pitch:-.1},view:'third',worldMinute:610,
    region:'heartland',villageRequest:'accepted',discoveries:['inscription'],
    campaign:{version:1,inventory:{version:1,coins:50,bag:{stick:1,tea:1,twig:4},
      equipped:{hand:'stick'},stock:{twig:6,herb:8,ore:4,thread:8,tea:3,coat:1,bow:1},claimed:[]}}};
  await page.addInitScript(([saveKey,seed])=>{
    if(sessionStorage.getItem('housing-started'))return;
    sessionStorage.setItem('housing-started','yes');
    localStorage.setItem(saveKey,JSON.stringify(seed));
  },[key,legacy]);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const canvas=page.locator('[data-fantasia-field] canvas').first();
  const coords=()=>page.locator('[data-fantasia-z]').evaluate(el=>({x:Number(el.dataset.fantasiaX),z:Number(el.dataset.fantasiaZ)}));
  const action=name=>page.locator('[data-housing-action="'+name+'"]');
  const deposit=page.locator('[data-housing-deposit=twig]');
  const withdraw=page.locator('[data-housing-withdraw=twig]');
  const check=async loc=>{
    await loc.waitFor();
    const b=await loc.boundingBox(),v=page.viewportSize();
    assert(b&&b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,'clipped '+loc);
    assert(await loc.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),'blocked '+loc);
    return b;
  };
  const press=async loc=>{await check(loc);if(touch)await loc.tap();else await loc.click();};
  const field=async region=>{
    await page.locator('[data-fantasia-region="'+region+'"]').waitFor();
    await canvas.waitFor();
    await page.locator('[data-fantasia-z]').waitFor();
    await page.waitForFunction(expected=>document.querySelector('[data-fantasia-field] canvas')?.getAttribute('data-region')===expected,region);
    assert(await canvas.evaluate(c=>c.width>0&&c.height>0&&!!c.getContext('webgl2')&&!c.getContext('webgl2').isContextLost()));
  };
  const resume=async region=>{await press(page.locator('[data-fantasia-continue]'));await field(region);};
  const walk=async(axis,target,reverseControls=false)=>{
    const negative=target<(await coords())[axis];
    const leftOrForward=negative!==reverseControls;
    const button=axis==='x'?(leftOrForward?'a':'d'):(leftOrForward?'w':'s');
    if(cdp){
      const b=await check(page.locator('.gf-stick')), d=leftOrForward?-.38:.38;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
        x:b.x+b.width*(.5+(axis==='x'?d:0)),y:b.y+b.height*(.5+(axis==='z'?d:0)),
      }]});
    }else{
      await canvas.focus();
      await page.keyboard.down(button);
    }
    try{
      await page.waitForFunction(([axis,target,negative])=>{
        const value=Number(document.querySelector('[data-fantasia-z]')?.getAttribute('data-fantasia-'+axis));
        return negative?value<=target:value>=target;
      },[axis,target,negative],{timeout:30000});
    }finally{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(button);
    }
  };
  const inventory=async(coins,twig)=>{
    const inv=(await saved()).campaign?.inventory;
    assert.equal(inv?.coins,coins);
    assert.equal(inv?.bag?.twig,twig);
    assert.equal(inv?.equipped?.hand,'stick');
  };
  try{
    await page.goto(url+(touch?'':'?locale=ENGLISH'),navigation);
    assert.deepEqual(await saved(),legacy,'opening the title must not rewrite legacy save');
    await resume('heartland');
    await check(action('purchase'));
    await shot('outside');
    await press(action('purchase'));
    await inventory(50,4); // Merely opening the purchase confirmation is not a sale.
    if(!touch && process.env.FANTASIA_STALE_CHECK==='1'){
      const other=await context.newPage();
      try{
        await other.goto(url,navigation);
        await other.evaluate(saveKey=>{
          const slot=JSON.parse(localStorage.getItem(saveKey));
          localStorage.setItem(saveKey,JSON.stringify({...slot,worldMinute:(slot.worldMinute??0)+1}));
        },key);
      }finally{await other.close();}
      await page.bringToFront();
      await press(action('confirm'));
      await page.locator('dialog').getByText('Another tab updated this save. Resume from the title.',{exact:true}).waitFor();
      await inventory(50,4);
      assert.equal((await saved()).housing,undefined,'stale tab may not create a home');
      await page.reload(navigation);
      await resume('heartland');
      await press(action('purchase'));
      console.log('PASS stale housing purchase from a second tab');
    }
    await press(action('confirm'));
    await inventory(20,4);
    assert.deepEqual((await saved()).housing,{version:1,storage:{}});
    await action('purchase').waitFor({state:'hidden'});
    await press(action('enter'));
    await field('windward-home');
    assert.equal((await saved()).region,'windward-home');
    await shot('entry');
    // Storage is a physical interaction: walk toward the chest before opening it.
    await walk('z',-1.4);
    await walk('x',1.45);
    await shot('room');
    await press(action('storage'));
    await check(deposit);
    await press(deposit);
    await inventory(20,3);
    assert.equal((await saved()).housing.storage.twig,1);
    await check(withdraw);
    await shot('storage');
    await page.reload(navigation);
    await resume('windward-home');
    await inventory(20,3);
    if(touch)await page.setViewportSize({width:844,height:390});
    if(!await withdraw.isVisible())await press(action('storage'));
    await press(withdraw);
    await inventory(20,4);
    assert.deepEqual((await saved()).housing.storage,{});
    await shot('withdraw');
    await press(action('close'));
    await walk('x',.2);
    await walk('z',3.45);
    await press(action('leave'));
    await field('heartland');
    const back=await saved();
    assert.equal(back.region??'heartland','heartland');
    assert.equal(back.villageRequest,legacy.villageRequest);
    assert.deepEqual(back.discoveries,legacy.discoveries);
    await inventory(20,4);
    const start=await coords();
    await walk('z',start.z+.7,true);
    assert(!await action('purchase').isVisible(),'already purchased plot must not offer the purchase again');
    await shot('return');
    assert.deepEqual(errors,[]);
    console.log('PASS',touch?'touch portrait + landscape':'keyboard / English',back.position);
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(errors,requests,await coords().catch(()=>null),await page.locator('body').innerText());
    throw e;
  }finally{await context.close();}
}

let browser;
try{
  await server.listen();
  if(out)await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
  for(const touch of (process.env.FANTASIA_DEVICE==='pc'?[false]:process.env.FANTASIA_DEVICE==='touch'?[true]:[false,true]))await exercise(browser,url,touch);
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
