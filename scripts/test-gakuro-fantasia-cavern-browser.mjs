import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const saveKey='gakuro-fantasia:save:v1';
const server=await createServer({
  configFile:false,appType:'custom',logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'regions-fixture',configureServer(vite){
    vite.middlewares.use('/regions-test',async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await vite.transformIndexHtml('/regions-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}],
});

async function exercise(browser,url,touch){
  const viewport=touch?{width:390,height:844}:{width:1280,height:800};
  const context=await browser.newContext({viewport,hasTouch:touch,isMobile:touch});
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  const cdp=touch?await page.context().newCDPSession(page):null;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const shot=async name=>{
    if(out)await page.screenshot({path:out+'/gakurodia-cavern-'+(touch?'touch-':'pc-')+name+'.png'});
  };
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
  const canvas=page.locator('[data-fantasia-field] canvas').first();
  const coords=()=>page.locator('[data-fantasia-z]').evaluate(el=>({
    x:Number(el.dataset.fantasiaX),z:Number(el.dataset.fantasiaZ),
  }));
  const at=async(x,z,tolerance=.1)=>{
    const pos=await coords();
    assert(Math.hypot(pos.x-x,pos.z-z)<tolerance,'unexpected position '+JSON.stringify(pos)+' expected '+x+','+z);
  };
  const check=async loc=>{
    await loc.waitFor();
    const b=await loc.boundingBox(),v=page.viewportSize();
    assert(b&&b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&
      b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,'clipped '+loc);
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
    assert.equal(await canvas.getAttribute('data-region'),region);
    await page.locator('[data-fantasia-z]').waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    assert(await canvas.evaluate(c=>c.width>0&&c.height>0&&!!c.getContext('webgl2')&&!c.getContext('webgl2').isContextLost()));
  };
  const resume=async region=>{
    await press(page.locator('[data-fantasia-continue]'));
    await field(region);
  };
  // Touch movement goes through Chromium's real touch/pointer dispatch to the game's stick.
  const walk=async (axis,target)=>{
    const negative=target<(await coords())[axis];
    const key=axis==='x'?(negative?'a':'d'):(negative?'w':'s');
    if(cdp){
      const b=await check(page.locator('.gf-stick'));
      const offset=negative?-.38:.38;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:b.x+b.width*(.5+(axis==='x'?offset:0)),y:b.y+b.height*(.5+(axis==='z'?offset:0))},
      ]});
    }else{
      await canvas.focus();
      await page.keyboard.down(key);
    }
    try{
      await page.waitForFunction(([axis,target,negative])=>{
        const value=Number(document.querySelector('[data-fantasia-z]')?.getAttribute('data-fantasia-'+axis));
        return negative?value<=target:value>=target;
      },[axis,target,negative],{timeout:90000});
    }finally{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(key);
    }
  };
  const enter=page.locator('[data-cavern-travel="enter"]'), exit=page.locator('[data-cavern-travel="exit"]');
  const action=name=>page.locator('[data-cave-action="'+name+'"]');
  const stage=async value=>{
    await page.locator('[data-cave-stage="'+value+'"]').waitFor();
    assert.equal((await saved()).caveStage??0,value);
  };
  const legacy={version:1,position:{x:12,z:-24,yaw:0,pitch:-.1},view:'third',worldMinute:610,
    region:'salt-marsh',marshDiscoveries:['bell'],villageRequest:'accepted',discoveries:['inscription']};
  await page.addInitScript(([key,old])=>{
    if(sessionStorage.getItem('regions-started'))return;
    sessionStorage.setItem('regions-started','yes');
    localStorage.setItem(key,JSON.stringify(old));
  },[saveKey,legacy]);
  try{
    await page.goto(url);
    assert.deepEqual(await saved(),legacy);
    await resume('salt-marsh');
    await check(enter);
    await shot('gate');
    await press(enter);
    await field('tide-cavern');
    await at(0,15);
    await stage(0);
    await shot('entry');
    await walk('z',4.3);
    await walk('x',-3.7);
    await press(action('west'));
    await stage(1);
    await page.reload();
    await resume('tide-cavern');
    await stage(1);
    assert(!await action('west').isVisible());
    await walk('x',3.7);
    if(touch)await page.setViewportSize({width:844,height:390});
    await check(action('east'));
    await shot('east');
    await press(action('east'));
    await stage(3);
    await walk('x',.2);
    await walk('z',-7.5);
    await check(action('reward'));
    await shot('pearl');
    await press(action('reward'));
    await stage(4);
    assert(!await action('reward').isVisible());
    await page.reload();
    await resume('tide-cavern');
    await stage(4);
    await at(0,-8,1.5);
    assert(!await action('reward').isVisible());
    await shot('claimed');
    await walk('z',16.2);
    await press(exit);
    await field('salt-marsh');
    const back=await saved();
    assert.equal(back.region,'salt-marsh');
    assert.equal(back.caveStage,4);
    assert.equal(back.villageRequest,legacy.villageRequest);
    assert.deepEqual(back.discoveries,legacy.discoveries);
    assert.deepEqual(back.marshDiscoveries,['bell']);
    await shot('return');
    await press(page.locator('[data-fantasia-open-journal]'));
    await page.locator('[data-fantasia-journal-entry=cave-pearl]').waitFor();
    await shot('journal');
    await press(page.locator('[data-fantasia-close-journal]'));
    await press(enter);
    await field('tide-cavern');
    await stage(4);
    assert.deepEqual(errors,[]);
    console.log('PASS',touch?'touch':'keyboard',back.position);
  }catch(e){
    await shot('failure');
    console.error(errors,await coords().catch(()=>null),await page.locator('body').innerText());
    throw e;
  }finally{await context.close();}
}

let browser;
try{
  await server.listen();
  if(out)await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/regions-test';
  for(const touch of [false,true])await exercise(browser,url,touch);
}finally{await browser?.close();await server.close();}
