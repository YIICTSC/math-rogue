import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const key='gakuro-fantasia:save:v1';
const fixture='/marsh-quest-test';
const cacheDir=await mkdtemp(join(tmpdir(),'fantasia-marsh-quest-vite-'));
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'marsh-quest-fixture',configureServer(vite){
    vite.middlewares.use(fixture,async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await vite.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}],
});

const points={tower:{x:0,z:-12},pier:{x:-38,z:-23},ford:{x:-11,z:-44.91}};
const contract={key:'marshQuest',open:'[data-marsh-quest-open]',action:'data-marsh-quest-action',reward:12, paths:{
 bell:[['tower','bell'],['pier','investigate'],['tower','finish']],
 light:[['tower','light'],['ford','investigate'],['pier','finish']],
}};
async function exercise(browser,url,device,branch){
  const touch=device!=='pc';
  const viewport=device==='portrait'?{width:390,height:844}:device==='landscape'?{width:844,height:390}:{width:1024,height:640};
  const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch});
  const page=await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const nav={waitUntil:'domcontentloaded',timeout:90000};
  const seed={version:1,region:'salt-marsh',view:'third',worldMinute:610,position:{...points.tower,yaw:0,pitch:-.1}};
  await page.addInitScript(([k,s])=>{
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(s));
  },[key,seed]);
  const shot=async name=>{
    if(out)await page.screenshot({path:join(out,`marsh-quest-${device}-${branch}-${name}.png`)});
  };
  const press=async el=>touch?el.tap():el.click();
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const coins=s=>s.campaign?.inventory?.coins??22;
  const progress=s=>s[contract.key];
  const go=async location=>{
    // Position the synthetic save near each landmark to test the actual scene
    // interactions without relying on the headless GPU's traversal frame rate.
    if(page.url().startsWith('http')){
      await page.evaluate(([k,position])=>{
        const s=JSON.parse(localStorage.getItem(k));
        s.position={...s.position,...position};
        localStorage.setItem(k,JSON.stringify(s));
      },[key,points[location]]);
      await page.reload(nav);
    }else await page.goto(url+(touch?'':'?locale=ENGLISH'),nav);
    await press(page.locator('[data-fantasia-continue]'));
    const canvas=page.locator('[data-fantasia-region="salt-marsh"] canvas[data-region="salt-marsh"]');
    await canvas.waitFor();
    assert(await canvas.evaluate(c=>!!c.getContext('webgl2')&&!c.getContext('webgl2').isContextLost()));
  };
  const action=name=>page.locator(`[${contract.action}="${name}"]`);
  try{
    let first=true;
    let initialCoins;
    let states=[];
    const expected=['started','proof','done'];
    for(const [where,name] of contract.paths[branch]){
      await go(where);
      if(first){initialCoins=coins(await save());assert.equal(progress(await save()),undefined);}
      await press(page.locator(contract.open));
      if(first)await shot('offer');
      await press(action(name));
      const prev=states.at(-1);
      await page.waitForFunction(([k,field,prev])=>{const s=JSON.parse(localStorage.getItem(k));return s[field]&&JSON.stringify(s[field])!==prev},[key,contract.key,prev]);
      const state=await save();
      const str=JSON.stringify(progress(state));
      assert.equal(progress(state).route,branch);
      assert.equal(progress(state).phase,expected[states.length]);
      assert.equal(coins(state),initialCoins+(name==='finish'?contract.reward:0));
      states.push(str);first=false;
    }
    const final=await save();
    assert.equal(await page.locator("[data-fantasia-region] canvas").getAttribute("data-marsh-quest-outcome"),branch);
    assert.equal(coins(final),initialCoins+contract.reward);
    await shot('result');
    await go(contract.paths[branch].at(-1)[0]);
    const again=await save();
    assert.equal(await page.locator("[data-fantasia-region] canvas").getAttribute("data-marsh-quest-outcome"),branch);
    assert.equal(JSON.stringify(progress(again)),states.at(-1));
    assert.equal(coins(again),coins(final));
    const finish=action(contract.paths[branch].at(-1)[1]);
    if(await page.locator(contract.open).isVisible())await press(page.locator(contract.open));
    assert(!(await finish.isVisible())||!(await finish.isEnabled()),'finished quest still offers rewards');
    assert.deepEqual(errors,[]);
    console.log('PASS',device,branch,states,'coins',coins(final));
  }catch(e){await shot('failure').catch(()=>{});throw e;}
  finally{await ctx.close();}
}
let browser;
try{
  await server.listen();
  if(out)await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
  for(const [device,branch] of [['pc','bell'],['portrait','light'],['landscape','light']]){
    if(!process.env.FANTASIA_DEVICE||device===process.env.FANTASIA_DEVICE)await exercise(browser,url,device,branch);
  }
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
