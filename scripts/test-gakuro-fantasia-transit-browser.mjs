import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const key='gakuro-fantasia:save:v1';
const fixture='/transit-test';
const cacheDir=await mkdtemp(join(tmpdir(),'fantasia-transit-vite-'));
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'transit-fixture',configureServer(vite){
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
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>requests.push([r.url(),r.failure()?.errorText]));
  const shot=async name=>{
    if(out)await page.screenshot({path:out+'/gakurodia-transit-'+(touch?'touch-':'pc-')+name+'.png'});
  };
  const legacy={version:1,position:{x:-12,z:-30,yaw:0,pitch:-.1},view:'third',worldMinute:610,
    region:'heartland',villageRequest:'accepted',discoveries:['inscription'],
    campaign:{version:1,inventory:{version:1,coins:50,bag:{stick:1,tea:1,twig:4},
      equipped:{hand:'stick'},stock:{twig:6,herb:8,ore:4,thread:8,tea:3,coat:1,bow:1},claimed:[]}}};
  await page.addInitScript(([saveKey,seed])=>{
    if(sessionStorage.getItem('transit-started'))return;
    sessionStorage.setItem('transit-started','yes');
    localStorage.setItem(saveKey,JSON.stringify(seed));
  },[key,legacy]);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const canvas=page.locator('[data-fantasia-field] canvas').first();
  const coords=()=>page.locator('[data-fantasia-z]').evaluate(el=>({x:Number(el.dataset.fantasiaX),z:Number(el.dataset.fantasiaZ)}));
  const action=name=>page.locator('[data-fantasia-transit-'+name+']');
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
  const verify=async(region,coins,x,z)=>{
    const state=await saved();
    assert.equal(state.region??'heartland',region);
    assert.equal(state.campaign.inventory.coins,coins);
    assert.equal(state.position.x,x);
    assert(Math.abs(state.position.z-z)<.0001);
    assert.equal(state.villageRequest,legacy.villageRequest);
    assert.deepEqual(state.discoveries,legacy.discoveries);
    assert.deepEqual(state.campaign.inventory.bag,legacy.campaign.inventory.bag);
  };
  const twice=async()=>action('confirm').evaluate(el=>{el.click();el.click();});
  try{
    await page.goto(url+(touch?'':'?locale=ENGLISH'),navigation);
    assert.deepEqual(await saved(),legacy);
    await resume('heartland');
    await shot('platform');
    await press(action('open'));
    await shot('confirmation');
    await verify('heartland',50,-12,-30);
    await press(action('cancel'));
    await verify('heartland',50,-12,-30);
    await press(action('open'));
    if(touch)await press(action('confirm'));else await twice();
    await field('salt-marsh');
    await verify('salt-marsh',42,5,20.4);
    await shot('arrival');
    await page.reload(navigation);
    await resume('salt-marsh');
    await verify('salt-marsh',42,5,20.4);
    if(touch)await page.setViewportSize({width:844,height:390});
    await press(action('open'));
    if(touch)await press(action('confirm'));else await twice();
    await field('heartland');
    await verify('heartland',34,-12,-28.6);
    await shot('return');
    await page.reload(navigation);
    await page.evaluate(saveKey=>{
      const state=JSON.parse(localStorage.getItem(saveKey));
      state.campaign.inventory.coins=7;
      localStorage.setItem(saveKey,JSON.stringify(state));
    },key);
    await page.reload(navigation);
    await resume('heartland');
    await press(action('open'));
    assert(await action('confirm').isDisabled(),'cannot board without sufficient coins');
    await verify('heartland',7,-12,-28.6);
    if(!touch){
      await press(action('cancel'));
      const other=await context.newPage();
      try{
        await other.goto(url,navigation);
        await other.evaluate(k=>{
          const state=JSON.parse(localStorage.getItem(k));
          state.campaign.inventory.coins=50;
          localStorage.setItem(k,JSON.stringify(state));
        },key);
      }finally{await other.close();}
      await page.bringToFront();
      await page.reload(navigation);
      await resume('heartland');
      await press(action('open'));
      const stale=await context.newPage();
      try{
        await stale.goto(url,navigation);
        await stale.evaluate(k=>{
          const state=JSON.parse(localStorage.getItem(k));
          state.campaign.inventory.coins=49;
          localStorage.setItem(k,JSON.stringify(state));
        },key);
      }finally{await stale.close();}
      await page.bringToFront();
      await press(action('confirm'));
      await action('notice').waitFor();
      await verify('heartland',49,-12,-28.6);
      console.log('PASS stale tab declined without fare or relocation');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',touch?'touch portrait + landscape':'keyboard / English',await coords());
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
