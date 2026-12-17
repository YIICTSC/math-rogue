import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const key='gakuro-fantasia:save:v1';
const fixture='/ford-test';
const cacheDir=await mkdtemp(join(tmpdir(),'fantasia-ford-vite-'));
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir,
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'ford-fixture',configureServer(vite){
    vite.middlewares.use(fixture,async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await vite.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}],
});

const START_X=-15, START_Z=-11.12, MID=-28, DEST=-44.91, MOVE_AXIS='z';
const WET_ATTR='data-fantasia-ford', WET_VALUE='wade';
async function exercise(browser,url,touch) {
  const viewport=touch==='portrait'?{width:390,height:844}:touch==='landscape'?{width:844,height:390}:{width:1024,height:640};
  const context=await browser.newContext({viewport,hasTouch:!!touch,isMobile:!!touch});
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  const cdp=touch?await context.newCDPSession(page):null;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const navigation={waitUntil:'domcontentloaded',timeout:90000};
  const shot=async name=>{if(out)await page.screenshot({path:join(out,'gakurodia-ford-'+(touch||'pc')+'-'+name+'.png')});};
  const seed={version:1,region:'salt-marsh',view:'third',worldMinute:610,position:{x:START_X,z:START_Z,yaw:Math.atan2(4,33.79),pitch:-.1}};
  await page.addInitScript(([k,s])=>{
    if(sessionStorage.getItem('ford-initialized'))return;
    sessionStorage.setItem('ford-initialized','yes');
    localStorage.setItem(k,JSON.stringify(s));
  },[key,seed]);

  const resume=async()=>{
    const button=page.locator('[data-fantasia-continue]');
    if(touch)await button.tap();else await button.click();
    await page.locator('[data-fantasia-region="salt-marsh"] canvas[data-region="salt-marsh"]').waitFor();
    await page.locator('[data-fantasia-z]').waitFor();
    const canvas=page.locator('[data-fantasia-region="salt-marsh"] canvas[data-region="salt-marsh"]');
    assert(await canvas.evaluate(c=>c.width>0&&c.height>0&&!!c.getContext('webgl2')&&!c.getContext('webgl2').isContextLost()));
  };

  const snapshot=()=>page.locator('[data-fantasia-z]').evaluate((el,attr)=>({x:+el.dataset.fantasiaX,z:+el.dataset.fantasiaZ,wet:document.querySelector('['+attr+']')?.getAttribute(attr)??null}),WET_ATTR);
  const awaitStatus=(wanted,key,target)=>page.waitForFunction(([attr,wet,wanted,key,target])=>{
    const e=document.querySelector('[data-fantasia-z]');
    return e && (document.querySelector('['+attr+']')?.getAttribute(attr)===wet)===wanted && (!key||Math.abs(Number(e.getAttribute('data-fantasia-'+key))-target)<=1.1);
  },[WET_ATTR,WET_VALUE,wanted,key,target],{timeout:120000});

  async function walk(negative,target,wet){
    const keys=MOVE_AXIS==='z'?['w','s']:['a','d'];
    const keyboardKey=keys[negative?0:1];
    if(cdp){
      const b=await page.locator('.gf-stick').boundingBox();
      assert(b&&b.width>0&&b.height>0&&b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+1&&b.y+b.height<=viewport.height+1,'clipped movement stick');
      const offset=negative?-.38:.38;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:b.x+b.width*(.5+(MOVE_AXIS==='x'?offset:0)),y:b.y+b.height*(.5+(MOVE_AXIS==='z'?offset:0))},
      ]});
    }else{
      await page.locator('[data-fantasia-field] canvas').focus();
      await page.keyboard.down(keyboardKey);
    }
    try{await awaitStatus(wet,MOVE_AXIS,target);}
    finally{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(keyboardKey);
    }
  }
  try{
    await page.goto(url+(touch?'':'?locale=ENGLISH'),navigation);
    await resume();
    await awaitStatus(false);
    await shot('approach');
    const negative=MID<(MOVE_AXIS==='z'?START_Z:START_X);
    await walk(negative,MID,true);
    await shot('shallow');
    await walk(negative,DEST,false);
    const arrived=await snapshot();
    await shot('far-bank');
    const save=page.getByRole('button',{name:touch?'保存':'Save',exact:true});
    if(touch)await save.tap();else await save.click();
    const stored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.equal(stored.region,'salt-marsh');
    assert(Math.hypot(stored.position.x-arrived.x,stored.position.z-arrived.z)<1,'arrival persisted');
    await page.reload(navigation);
    await resume();
    await awaitStatus(false,MOVE_AXIS,stored.position[MOVE_AXIS]);
    await walk(!negative,MID,true);
    const mid=await snapshot();
    if(touch)await save.tap();else await save.click();
    const savedMid=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.equal(savedMid.region,'salt-marsh');
    assert(Math.hypot(savedMid.position.x-mid.x,savedMid.position.z-mid.z)<1,'mid-water position persisted');
    await page.reload(navigation);
    await resume();
    await awaitStatus(true,MOVE_AXIS,savedMid.position[MOVE_AXIS]);
    await walk(!negative,MOVE_AXIS==='z'?START_Z:START_X,false);
    assert.deepEqual(errors,[]);
    console.log('PASS water crossing, saved far bank, reload and return',touch||'keyboard',await snapshot());
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(errors,await snapshot().catch(()=>null));
    throw e;
  }finally{await context.close();}
}

let browser;
try {
  await server.listen();
  if(out)await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
  const checks=process.env.FANTASIA_DEVICE?[process.env.FANTASIA_DEVICE==='pc'?null:process.env.FANTASIA_DEVICE]:[null,'portrait','landscape'];
  for(const t of checks)await exercise(browser,url,t);
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
