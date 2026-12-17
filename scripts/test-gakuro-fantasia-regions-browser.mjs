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
    if(out)await page.screenshot({path:out+'/gakurodia-region-'+(touch?'touch-':'pc-')+name+'.png'});
  };
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
  const travel=page.locator('[data-fantasia-travel]');
  const map=page.locator('[data-fantasia-region-map]');
  const bell=page.locator('[data-fantasia-discovered="bell"]');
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
  const walk=async target=>{
    const north=target<(await coords()).z;
    const key=north?'w':'s';
    if(cdp){
      const b=await check(page.locator('.gf-stick'));
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:b.x+b.width/2,y:b.y+b.height*(north ? .12 : .88)},
      ]});
    }else{
      await canvas.focus();
      await page.keyboard.down(key);
    }
    try{
      await page.waitForFunction(([target,north])=>{
        const z=Number(document.querySelector('[data-fantasia-z]')?.dataset.fantasiaZ);
        return north?z<=target:z>=target;
      },[target,north],{timeout:120000});
    }finally{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(key);
    }
  };
  const legacy={version:1,position:{x:-8,z:-25,yaw:0,pitch:-.1},view:'third',worldMinute:610,
    villageRequest:'accepted',discoveries:['inscription']};
  await page.addInitScript(([key,old])=>{
    if(sessionStorage.getItem('regions-started'))return;
    sessionStorage.setItem('regions-started','yes');
    localStorage.setItem(key,JSON.stringify(old));
  },[saveKey,legacy]);
  try{
    await page.goto(url);
    assert.deepEqual(await saved(),legacy);
    await resume('heartland');
    await at(-8,-25);
    assert(!await travel.isVisible());
    await walk(-33);
    await check(travel);
    await shot('gate');
    await press(travel);
    await field('salt-marsh');
    await at(0,24);
    assert.equal((await saved()).region,'salt-marsh');
    await shot('arrival');
    await walk(-9);
    assert(!await travel.isVisible());
    await press(page.locator('.gf-hud-actions button').first());
    const checkpoint=await saved();
    assert.equal(checkpoint.region,'salt-marsh');
    assert.deepEqual(checkpoint.marshDiscoveries,['bell']);
    assert.equal(checkpoint.villageRequest,legacy.villageRequest);
    assert.deepEqual(checkpoint.discoveries,legacy.discoveries);
    await at(checkpoint.position.x,checkpoint.position.z);
    await shot('tower');
    await page.reload();
    await resume('salt-marsh');
    await at(checkpoint.position.x,checkpoint.position.z);
    await press(map);
    await bell.waitFor();
    await shot('map');
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await bell.waitFor();
      await shot('landscape-map');
    }
    await press(map);
    await bell.waitFor({state:'hidden'});
    await walk(23);
    await check(travel);
    await shot('return');
    await press(travel);
    await field('heartland');
    await at(-8,-34,5);
    await check(page.locator('[data-fantasia-open-journal]'));
    const back=await saved();
    assert.equal(back.region??'heartland','heartland');
    assert.equal(back.villageRequest,legacy.villageRequest);
    assert.deepEqual(back.discoveries,legacy.discoveries);
    assert.deepEqual(back.marshDiscoveries,['bell']);
    await page.reload();
    await resume('heartland');
    await at(back.position.x,back.position.z);
    await shot('home');
    if(!touch){
      // A second tab writes another valid v1 save while the first tab stands at the gate.
      await check(travel);
      const other=await page.context().newPage();
      try{
        await other.goto(url);
        await other.evaluate(([key,v])=>localStorage.setItem(key,JSON.stringify(v)),[saveKey,legacy]);
      }finally{await other.close();}
      await page.bringToFront();
      await press(travel);
      await page.getByText('保存できないため').waitFor();
      await field('heartland');
      await at(back.position.x,back.position.z);
      assert.deepEqual(await saved(),legacy,'stale tab replaced a newer save');
      await shot('blocked');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',touch?'touch':'keyboard',checkpoint.position,back.position);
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
