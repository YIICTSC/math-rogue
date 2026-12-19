// Use a local Vite server at RC_APP_URL. Mounts the real game behind an intercepted
// localhost-only test page, with a completed v16 school save; it is not a public debug URL.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,ROOM_IDS,ROUTE_IDS} from '../src/mini-games/re-chronicle/save.ts';
let server;
if(!process.env.RC_APP_URL){
  const {createServer}=await import('vite');
  server=await createServer({configFile:false,css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},
    cacheDir:process.env.RC_VITE_CACHE??'node_modules/.vite-rechronicle-qa',
    optimizeDeps:{noDiscovery:true,include:['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom','react-dom/client','lucide-react']},
    server:{host:'127.0.0.1',port:5197,hmr:false}});
  await server.listen();
}
const origin=new URL(process.env.RC_APP_URL??server.resolvedUrls.local[0]);
assert(['localhost','127.0.0.1'].includes(origin.hostname));
const output=process.env.QA_OUTPUT??'/tmp/rechronicle-belfry-browser';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:'reduce'});
  const page=await ctx.newPage(); page.setDefaultTimeout(45000);const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER',e.message)});
  page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
  page.on('requestfailed',r=>console.error('REQ',r.url(),r.failure().errorText));
  const save={...newChronicleProgress(),version:16,room:'hall',hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,
    visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('rememberedClassroom')+1),discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('schoolReturn')+1)};
  Object.keys(save).filter(k=>typeof save[k]==='boolean').forEach(k=>save[k]=true);delete save.belfryMemory;delete save.renJoined;
  if(process.env.RC_ANNEX==='1'){
    // Valid checkpoint immediately after visiting the first annex room; recruitment is not seeded.
    Object.assign(save,{version:18,room:'resonanceWalk',techniqueJournal:{scores:[],casts:[{hero:'ronin',technique:'dawnCleave'},{hero:'ren',technique:'echoLance'}]},renJoined:false,belfryMemory:true,visited:[...save.visited,'echoBelfry','resonanceWalk'],discovered:[...save.discovered,'belfryDoor','resonanceGate']});
  }
  if(process.env.RC_TOUCH_ONLY==='1')Object.assign(save,{hero:'ren',renJoined:true});
  await page.addInitScript(([key,v])=>{if(!sessionStorage.fixtureSeeded){localStorage.setItem(key,JSON.stringify(v));sessionStorage.fixtureSeeded='yes'}},[CHRONICLE_SAVE_KEY,save]);
  await page.route('**/rc-belfry-check',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body,#root{margin:0;height:100%}h1,h2,p{margin:0}body{background:#141320}</style><div id="root"></div><script type="module">${server?"":"try{let r=(await import('/@react-refresh')).default;r.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true}catch{};"}await import('/scripts/fixtures/re-chronicle-belfry.tsx');</script>`}));
  await page.goto(new URL('rc-belfry-check',origin).href);
  await page.locator('.rc-title-actions .rc-primary').click();console.log('CONTINUE');
  const room=id=>page.locator('.rc-field[data-re-chronicle-room="'+id+'"]');
  const cv=page.locator('canvas[data-re-chronicle-player-x]');
  await cv.waitFor();assert.equal(await room(process.env.RC_ANNEX==='1'?'resonanceWalk':'hall').count(),1);
  const walk=async(x,delta=6)=>{
    const dir=Number(await cv.getAttribute('data-re-chronicle-player-x'))<x?1:-1,key=dir>0?'ArrowRight':'ArrowLeft';
    await page.keyboard.down(key);try{await page.waitForFunction(([x,d,t])=>d*(Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)-x)>=-t,[x,dir,delta],{polling:'raf'})}finally{await page.keyboard.up(key)}
    console.log('walk',x,await cv.getAttribute('data-re-chronicle-player-x'));
  };
  const interact=async()=>{await page.locator('.rc-interact').tap()};
  if(process.env.RC_ANNEX==='1'){
    const technique=async(id)=>{await page.waitForSelector('.rc-field[data-re-chronicle-technique="'+id+'"] [data-technique-feedback=ready]');console.log('actual cast accepted:',id)};
    if(process.env.RC_TOUCH_ONLY!=='1'){
    await walk(248);await interact();
    const story=page.locator('.rc-meeting');await story.waitFor();
    const pages=[];
    for(let t=0;t<12&&await story.isVisible();t++){
      pages.push(await story.innerText());await story.locator('.rc-primary').tap({force:true});
      await page.waitForFunction(previous=>document.querySelector('.rc-meeting')?.innerText!==previous,pages.at(-1));
    }
    assert(!(await story.isVisible()));console.log('Ren dialogue pages:',pages.length);
    console.log('Recruited Ren through real player interaction');
    await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowRight');await page.keyboard.press('v');await technique('dawnCleave');
    await page.keyboard.press('q');await page.waitForSelector('.rc-field[data-re-chronicle-hero=akari]');
    await page.keyboard.press('q');await page.waitForSelector('.rc-field[data-re-chronicle-hero=ren]');
    } 
    await page.locator('.rc-technique-meter').tap({force:true});await page.locator('.rc-technique-guide').waitFor();
    console.log('Ren guide displayed');await page.keyboard.press('Escape');
    // Wait out the preceding hero's cooldown; then dispatch genuine touch taps on
    // the displayed controls, not keyboard events or direct simulation calls.
    await page.waitForFunction(()=>!document.querySelector('.rc-field')?.dataset.reChronicleTechnique);
    await page.locator('.rc-technique-guide').waitFor({state:'hidden'});
    const picks=['.rc-movement button[aria-label="←"]','.rc-movement button[aria-label="→"]','.rc-technique-cast'];
    const points=await page.evaluate(xs=>{
      window.qalog=[];
      const record=event=>{const field=document.querySelector('.rc-field');const f=document.querySelector('.rc-technique-feedback');const e=event?.target;window.qalog.push([Math.round(performance.now()),event?.type,e?.closest?.('button')?.className,field.dataset.reChronicleHero,field.dataset.reChronicleTechnique,f?.dataset.techniqueFeedback]);};
      for(const name of ['pointerdown','pointerup','keydown'])document.addEventListener(name,record,true);
      new MutationObserver(()=>{if(document.querySelector('.rc-technique-feedback'))record()}).observe(document.querySelector('.rc-view'),{subtree:true,childList:true,attributes:true,attributeFilter:['data-technique-feedback']});
      return xs.map(x=>{const el=document.querySelector(x),r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
    },picks);
    console.log('touch coordinates',JSON.stringify(points));
    const session=await ctx.newCDPSession(page);
    // Queue one finite six-event gesture in the same protocol turn. Separate cross-process
    // layout queries between fingers would inadvertently exceed the game's 36-tick combo window.
    await Promise.all(points.flatMap(point=>[
      session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]}),
      session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    ]));
    console.log('dispatched');
    await page.waitForFunction(()=>window.qalog.some(x=>x[3]==='ren'&&x[4]==='echoLance'&&x[5]==='ready'),null,{timeout:20000}).catch(async e=>{console.log('DOM TRACE',JSON.stringify((await page.evaluate(()=>window.qalog)).slice(-25)));throw e});
    console.log('PASS touch accepted echoLance for Ren');
    const live=page.locator('.rc-view .rc-technique-feedback');console.log('touch status',await live.textContent({timeout:500}).catch(()=>'(feedback expired)'));
    if(process.env.RC_SCREENSHOT!=='0')await page.screenshot({path:join(output,'ren-echo-lance.png'),timeout:120000});
    assert.equal(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),CHRONICLE_SAVE_KEY)).renJoined,true);assert.deepEqual(errors,[]);
    console.log(process.env.RC_TOUCH_ONLY==='1'?'PASS v18 recruited-Ren fixture → guide → real touch lance command → persistent party':'PASS actual Ren recruitment → keyboard slash command → Ren guide → real touch lance command → persistent party');
  }else{
  await walk(443);await interact();await room('rememberedClassroom').waitFor();
  await walk(1154);await interact();await room('echoBelfry').waitFor();await page.locator('.rc-meeting .rc-primary').tap();
  await walk(565);await interact();
  const boss=page.locator('.rc-boss[data-boss=cantor]');await boss.waitFor();
  console.log('BOSS');
  assert.equal(await boss.locator('progress').getAttribute('max'),'3');
  await walk(804);
  for(const [label,w,h] of [['desktop',1280,720],['portrait',390,844],['landscape',844,390]]){
    await page.setViewportSize({width:w,height:h});await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);
    await page.waitForFunction(()=>document.querySelector('canvas').width===(matchMedia('(orientation:portrait)').matches?336:640),null,{timeout:1500}).catch(()=>{});
    assert.equal(await page.locator('.rc-render-error').count(),0);
    const layout=await page.evaluate(()=>{const named=Object.fromEntries(['.rc-hud','.rc-view','.rc-controls'].map(s=>{const b=document.querySelector(s).getBoundingClientRect();return[s,[b.left,b.top,b.right,b.bottom]]}));return{named,buttons:Array.from(document.querySelectorAll('.rc-controls button,.rc-hud button')).filter(el=>el.getBoundingClientRect().width).map(b=>{const x=b.getBoundingClientRect();return [x.left,x.top,x.right,x.bottom]})}});
    const rects=layout.named;assert(rects['.rc-hud'][3]<=rects['.rc-view'][1]+1);assert(rects['.rc-view'][3]<=rects['.rc-controls'][1]+1);
    assert(layout.buttons.every(([l,t,r,b])=>l>=-1&&t>=-1&&r<=w+1&&b<=h+1),JSON.stringify(layout));
    await page.screenshot({path:join(output,'belfry-'+label+'.png')});
  }
  await page.keyboard.press('m');await page.locator('.rc-map-route-guide').waitFor();
  await page.locator('.rc-map-field-notes summary').tap();await page.screenshot({path:join(output,'belfry-map.png')});
  await page.keyboard.press('Escape');assert.deepEqual(errors,[]);console.log('PASS v16 hall → school portal → Echo Belfry → real encounter; gameplay HUD in 3 aspect ratios; field notes.');
  }
}finally{await browser.close();await server?.close()}
