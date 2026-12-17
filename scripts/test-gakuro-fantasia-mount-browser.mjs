import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_SHOTS;
const saveKey='gakuro-fantasia:save:v1';
const server=await createServer({
  configFile:false,appType:'custom',logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'mount-fixture',configureServer(vite){
    vite.middlewares.use('/mount-test',async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await vite.transformIndexHtml('/mount-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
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
    if(out)await page.screenshot({path:out+'/gakurodia-mount-'+(touch?'touch-':'pc-')+name+'.png'});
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

  const mount=page.locator('[data-fantasia-mount="mount"]');
  const dismount=page.locator('[data-fantasia-mount="dismount"]');
  const state=async mounted=>{
    await page.locator('[data-fantasia-mounted="'+mounted+'"]').waitFor();
    if(mounted)await check(dismount);
  };
  const toggle=async mounted=>{
    const button=mounted?mount:dismount;
    await check(button);
    if(touch)await button.tap();
    else{await canvas.focus();await page.keyboard.press('m');}
    await state(mounted);
  };
  // Use simulated time from the running scene rather than wall time:
  // SwiftShader can be much slower than the game's 50 ms frame cap.
  const travel=async(axis,target,intoWall=false)=>{
    const negative=target<(await coords())[axis];
    const key=axis==='x'?(negative?'a':'d'):(negative?'w':'s');
    const host=page.locator('[data-fantasia-z]');
    await host.evaluate((el,axis)=>{
      const samples=[];
      const observer=new MutationObserver(()=>{
        samples.push([Number(el.getAttribute('data-fantasia-'+axis)),Number(el.dataset.fantasiaTime)]);
      });
      observer.observe(el,{attributes:true,attributeFilter:['data-fantasia-time']});
      window.mountProbe={samples,observer};
    },axis);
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
      await page.waitForFunction(([target,negative,intoWall])=>{
        const s=window.mountProbe.samples;
        if(!s.length)return false;
        const [p,t]=s.at(-1);
        if(negative?p>target:p<target)return false;
        return !intoWall||s.some(([x,time])=>Math.abs(x-p)<1e-5&&t-time>1);
      },[target,negative,intoWall],{timeout:60000});
    }finally{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(key);
    }
    const samples=await page.evaluate(()=>{
      window.mountProbe.observer.disconnect();
      return window.mountProbe.samples;
    });
    const speeds=samples.slice(1).map(([pos,time],i)=>Math.abs(pos-samples[i][0])*8/(time-samples[i][1])).filter(Number.isFinite);
    return Math.max(...speeds);
  };
  const old={version:1,position:{x:0,z:23,yaw:0,pitch:-.1},view:'third',worldMinute:610,discoveries:['inscription']};
  await page.addInitScript(([key,old])=>{
    if(sessionStorage.getItem('mount-started'))return;
    sessionStorage.setItem('mount-started','yes');
    localStorage.setItem(key,JSON.stringify(old));
  },[saveKey,old]);
  try{
    await page.goto(url);
    assert.deepEqual(await saved(),old);
    await resume('heartland');
    await state(false);
    await check(mount);
    await shot('stable');
    await toggle(true);
    await shot('rider');
    await toggle(false);
    await at(0,23);
    const walking=await travel('z',18);
    assert(walking>5&&walking<6,'walking speed '+walking);
    await travel('z',22);
    await toggle(true);
    await canvas.focus();
    await page.keyboard.press('Space');
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      let ticks=0;
      function next(){
        if(document.querySelector('[data-fantasia-grounded=false]'))return reject(Error('jump permitted in saddle'));
        if(++ticks<6)requestAnimationFrame(next);else resolve();
      }
      next();
    }));
    const riding=await travel('z',16.9);
    assert(riding>walking*1.8&&riding<=12.01,'mounted speed '+riding);
    await state(true);
    assert.equal(await page.locator('[data-fantasia-interact],[data-living-nearby]').count(),0);
    await shot('village');
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await check(dismount);
      await shot('landscape');
    }
    // The house at (-7,10) must stop a rider coming from the southern road.
    await travel('x',-6.4);
    await travel('z',13.4,true);
    const pos=await coords();
    assert(pos.z>12.35&&pos.z<13.4&&Math.abs(pos.x+7)<2.5,'rode through house: '+JSON.stringify(pos));
    await press(page.getByRole('button',{name:'保存',exact:true}));
    const slot=await saved();
    assert.equal(slot.version,1);
    assert.deepEqual(slot.discoveries,old.discoveries);
    await at(slot.position.x,slot.position.z);
    await page.reload();
    await resume('heartland');
    await state(false);
    await at(slot.position.x,slot.position.z);
    assert(!await mount.isVisible()&&!await dismount.isVisible());
    await shot('restored');
    // Approach from the side to inspect the horns and tack in both screen shapes.
    await press(page.locator('[data-fantasia-exit]'));
    await page.locator('[data-fantasia-continue]').waitFor();
    await page.setViewportSize(viewport);
    await page.evaluate(([key,slot])=>localStorage.setItem(key,JSON.stringify(slot)),[saveKey,{...old,position:{x:0,z:19.2,yaw:1.69,pitch:-.14}}]);
    await page.reload();
    await resume('heartland');
    await check(mount);
    await shot('side');
    if(!touch){
      // Re-enter the road facing north, then turn west toward the first wild encounter.
      await press(page.locator('[data-fantasia-exit]'));
      await page.locator('[data-fantasia-continue]').waitFor();
      await page.evaluate(([key,slot])=>localStorage.setItem(key,JSON.stringify(slot)),[saveKey,old]);
      await page.reload();
      await resume('heartland');
      await toggle(true);
      await travel('z',2);
      await travel('x',-28);
      await page.getByText('戦うにはまず降りる',{exact:false}).waitFor();
      await canvas.focus();
      await page.keyboard.press('g');
      await state(true);
      assert(!await page.locator('[data-field-combat]').isVisible());
      await shot('encounter');
      await toggle(false);
      await page.locator('[data-encounter-id="briar"]').waitFor();
      await canvas.focus();
      await page.keyboard.press('g');
      await page.locator('[data-field-combat]').waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS mount',touch?'touch':'keyboard',{walking,riding,restored:slot.position});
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
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/mount-test';
  for(const touch of [false,true])await exercise(browser,url,touch);
}finally{await browser?.close();await server.close();}
