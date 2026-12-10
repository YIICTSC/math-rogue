import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-touch-orientation-'));
await mkdir(output,{recursive:true});
const mount='/island-touch-orientation';
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'.vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'touch-orientation',configureServer(server){
   server.middlewares.use(mount,async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml(mount,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});
 const context=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await context.newPage(),session=await context.newCDPSession(page);
 const err=[];page.on('pageerror',e=>err.push(e.message));page.setDefaultTimeout(45000);
 const view=async(width,height,orientation,insets)=>{
  await session.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1,screenWidth:width,screenHeight:height,screenOrientation:{angle:orientation==='landscapePrimary'?90:0,type:orientation}});
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets});
  if(page.url()!=='about:blank'){
   console.log('VIEW',await page.evaluate(()=>[innerWidth,innerHeight,document.documentElement.clientWidth,document.documentElement.clientHeight,screen.width,screen.height,screen.orientation.type]));
   await page.waitForFunction(({w,h,orientation})=>document.documentElement.clientWidth===w&&document.documentElement.clientHeight===h&&matchMedia('(orientation:'+(orientation==='landscapePrimary'?'landscape':'portrait')+')').matches,{w:width,h:height,orientation},{timeout:8000});
  }
 };
 const portrait={top:47,left:0,right:0,bottom:34},landscape={top:0,left:44,right:44,bottom:21};
 await view(390,844,'portraitPrimary',portrait);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+mount;
 async function boot(p,touch=true){
 const act=locator=>touch?locator.tap():locator.click();
 await p.goto(url,{waitUntil:'commit',timeout:120000});
 await p.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor({timeout:120000});
 await p.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
  const s=e.createIsland({seed:'ribbon-river',name:'たてよこ島',playerName:'旅人',mode:'play'});
  s.position=h.homeEntrance(s);
  localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  window.__p8Visibility=[];document.addEventListener('visibilitychange',()=>window.__p8Visibility.push(document.visibilityState));
 });
 await act(p.locator('[data-mini-game-id=GAKURO_ISLAND]'));
 const btn=(name,l=p)=>l.getByRole('button',{name,exact:typeof name==='string'}).first();
 const pick=p.locator('[data-island-problem-entry]');
 await act(btn('計算',pick));await act(btn(/1(?:けた|ケタ)のたし算/,pick));await act(btn(/この条件で開始/,pick));
 await act(btn(/つづきから/));await p.locator('[data-island-phase=field]').waitFor();
 await act(p.locator('[data-island-enter-home]'));
 }
 await boot(page);
 const sheet=page.locator('[data-island-interior=home]'), home=sheet.locator('[data-island-home-pose]'),pad=home.locator('[data-island-stick-floating=true]');
 await home.waitFor();assert.match((await sheet.locator('header h2').first().textContent()).trim(),/^マイテント/);
 // Playwright's usual screenshot resets metrics to the context's original portrait
 // configuration; capture the CDP-emulated surface without changing orientation.
 async function screen(file){
  const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  await writeFile(join(output,file),Buffer.from(data,'base64'));
 }
 const point=type=>({x:type.x,y:type.y,id:1});
 const send=(type,...points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(point)});
 const measure=()=>pad.evaluate((el)=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,state:el.dataset.active};});
 const pose=()=>home.getAttribute('data-island-home-pose');
 const moved=prev=>page.waitForFunction(p=>document.querySelector('[data-island-home-pose]')?.dataset.islandHomePose!==p,prev);
 const hover=async(dy)=>{
  const r=await measure(),p={x:r.x+r.w*.55,y:r.y+r.h*.5},prev=await pose();
  await send('touchStart',p);
  await home.locator('[data-island-stick][data-active=true]').waitFor();
  const center=await measure();
  assert(Math.abs(center.x+center.w/2-p.x)<1&&Math.abs(center.y+center.h/2-p.y)<1,'An ordinary centered touch has the original visual origin');
  await send('touchMove',{x:p.x,y:p.y+dy});await moved(prev);
  return p;
 };
 const mustNotMove=async()=>{const p=await pose();await page.waitForTimeout(330);assert.equal(await pose(),p);};
 const checkInsets=async({left,bottom,right,top},vw,vh)=>{
  const fit=await sheet.evaluate(el=>{const s=getComputedStyle(el),h=el.querySelector(':scope > header'),hs=getComputedStyle(h);return {bottom:parseFloat(s.paddingBottom),left:parseFloat(s.paddingLeft),right:parseFloat(s.paddingRight),top:parseFloat(hs.paddingTop)};});
  assert(fit.bottom>=bottom&&fit.left>=left&&fit.right>=right&&fit.top>=top,'The room respects safe-area CSS: '+JSON.stringify(fit));
  const r=await measure();assert(r.x>=left-.5&&r.y+r.h<=vh-bottom+.5&&r.x+r.w<=vw-right+.5,'Idle stick is inside the safe area: '+JSON.stringify(r));
 };
 await checkInsets(portrait,390,844);
 const finger=await hover(-27);
 await view(844,390,'landscapePrimary',landscape);
 await home.locator('[data-island-stick][data-active=false]').waitFor();
 await send('touchMove',{x:finger.x,y:Math.min(finger.y,365)});
 await mustNotMove();
 await send('touchEnd');
 await checkInsets(landscape,844,390);
 assert.match((await sheet.locator('header h2').first().textContent()).trim(),/^マイテント/);
 await hover(-27);await send('touchEnd');
 await home.locator('[data-island-stick][data-active=false]').waitFor();
 await mustNotMove();
 await screen('tent-landscape-resume.png');

 // Repeat while held, switching browser tabs rather than dispatching a fake DOM visibility event.
 const relative=await hover(-26),other=await context.newPage();await other.goto('about:blank');await other.bringToFront();
 const visibility=await page.waitForFunction(()=>window.__p8Visibility.includes('hidden'),null,{timeout:3500,polling:100}).then(()=>true,()=>false);
 await page.bringToFront();
 console.log('TAB',visibility,await page.evaluate(()=>window.__p8Visibility));
 if(visibility){
   await home.locator('[data-island-stick][data-active=false]').waitFor();
   await send('touchMove',{x:relative.x,y:relative.y-21});
   await mustNotMove();
 }else console.log('LIMITATION: headless browser tab activation did not emit real visibilitychange');
 await send('touchEnd');await other.close();
 await hover(26);await send('touchEnd');await mustNotMove();

 // On a notched landscape viewport the painted circle stays safe even
 // at the two-pixel border of the hit area. The raw finger still sets the origin.
 const vec=await measure(),corner={x:Math.ceil(vec.x)+2,y:Math.floor(vec.y+vec.h)-2};
 await send('touchStart',corner);await home.locator('[data-island-stick][data-active=true]').waitFor();
 const edge=await measure();
 assert(edge.x>=landscape.left-.5&&edge.y+edge.h<=390-landscape.bottom+.5&&edge.x+edge.w<=844-landscape.right+.5,'Held pad stays within the real safe area: '+JSON.stringify({edge,corner}));
 await mustNotMove();
 const start=await pose(),[sx,sz]=start.split(',').map(Number);
 await send('touchMove',{x:corner.x,y:corner.y-28});await moved(start);
 const [ex,ez]=(await pose()).split(',').map(Number);
 assert(Math.abs(ex-sx)<.01&&ez<sz,'The unclamped physical touch origin must yield pure forward movement');
 await screen('tent-landscape-pad-edge.png');
 await send('touchEnd');
 await mustNotMove();

 // A separate desktop player uses the same facility entry. Normal mouse
 // clicks center the ring as before, and clicking/releasing does not move.
 const desktop=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1200,height:760}});
 const pc=await desktop.newPage();pc.on('pageerror',e=>err.push(e.message));pc.setDefaultTimeout(45000);
 await boot(pc,false);
 const deskHome=pc.locator('[data-island-interior=home] [data-island-home-pose]');
 const padDesk=deskHome.locator('[data-island-stick-floating=true]');await padDesk.waitFor();
 const dr=await padDesk.boundingBox(),x=dr.x+dr.width/2+3,y=dr.y+dr.height/2,dp=await deskHome.getAttribute('data-island-home-pose');
 await pc.mouse.move(x,y);await pc.mouse.down();await deskHome.locator('[data-island-stick][data-active=true]').waitFor();
 const act=await padDesk.boundingBox();assert(Math.abs(act.x+act.width/2-x)<1&&Math.abs(act.y+act.height/2-y)<1);
 await pc.waitForTimeout(330);assert.equal(await deskHome.getAttribute('data-island-home-pose'),dp);
 await pc.mouse.move(x,y-26);await pc.waitForFunction(p=>document.querySelector('[data-island-home-pose]')?.dataset.islandHomePose!==p,dp);
 await pc.mouse.up();await deskHome.locator('[data-island-stick][data-active=false]').waitFor();
 // The input ref is neutral as soon as the DOM reports inactive, but
 // one update queued before pointerup may still commit to the rendered pose.
 const dp2=await deskHome.evaluate(el=>new Promise(resolve=>{
  requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(el.getAttribute('data-island-home-pose'))));
 }));
 await pc.waitForTimeout(330);
 assert.equal(await deskHome.getAttribute('data-island-home-pose'),dp2,'Mouse release must leave the player stationary');
 await desktop.close();
 assert.deepEqual(err,[]);
 console.log('PASS: same Japanese save rotates while held, old input neutralized, new input works, portrait/landscape safe-area CSS, tabVisibility='+visibility);
}finally{await browser?.close();await vite.close();}
