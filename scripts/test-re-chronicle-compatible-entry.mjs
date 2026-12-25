import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {stat,readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
const out='tmp/re-chronicle-launch-proof';await mkdir(out,{recursive:true});
const dist=resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),path=decodeURIComponent(u.pathname).replace(/^\/math-rogue(?=\/|$)/,'');
  const file=resolve(dist,'.'+(path==='/'||path===''?'/index.html':path));if(file!==dist&&!file.startsWith(dist+sep))throw Error('bad path');
  if(!(await stat(file)).isFile())throw Error('not file');
  res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+server.address().port+'/',origin=new URL(root).origin;
const key='learning-rogue:re-chronicle:v1';
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const engines=process.env.RE_ENGINE==='webkit'?[
 {engine:webkit,name:'webkit',args:[],sizes:[[390,844],[844,390]],noGL:true},
 {engine:webkit,name:'webkit-normal',args:[],sizes:[[844,390]],touch:true,motion:'no-preference'},
]:[
 {engine:chromium,name:'chrome-default',args:[],sizes:[[1280,800]],noGL:false,want:'canvas2d',motion:'no-preference'},
 {engine:chromium,name:'chrome-software-webgl',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],sizes:[[1280,800]],noGL:false,want:'canvas2d',software:true,motion:'no-preference'},
 // No physical GPU is attached to the runner. This one isolated control
 // changes only the adapter identity returned to the preflight, then uses
 // genuine WebGL2 and actual context loss (no fake drawing API).
 {engine:chromium,name:'chrome-webgl-path',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],sizes:[[1280,800]],noGL:false,want:'webgl2',virtualGpuPath:true},
 {engine:chromium,name:'chrome-no-webgl',args:['--disable-webgl','--disable-gpu'],sizes:[[1280,800],[390,844],[844,390]],noGL:true},
 // Installed branded engines (Ubuntu image); Windows Intel driver is tested
 // separately on the affected computer. Zoom profiles use equivalent CSS
 // viewport/DPR without altering a real browser's settings.
 {engine:chromium,channel:'chrome',name:'chrome-brand',args:[],sizes:[[1366,768],[1920,870],[2560,720],[1536,696,1.25],[1280,580,1.5],[950,540]],touch:false,motion:'no-preference'},
 {engine:chromium,channel:'msedge',name:'edge-brand',args:[],sizes:[[1920,870]],touch:false,motion:'no-preference'},
];
async function contextFor(browser,size,config,unlocks=6000){
 const {noGL=false,virtualGpuPath=false,motion='reduce'}=config;
 const [width,height,deviceScaleFactor=1]=size,touch=config.touch??width<1000;const context=await browser.newContext({viewport:{width,height},deviceScaleFactor,locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block',reducedMotion:motion});
 await context.route('**/*',r=>{const req=r.request(),u=new URL(req.url());return ['GET','HEAD'].includes(req.method())&&u.origin===origin&&!/\.(?:mp3|ogg|opus|wav|flac|m4a|mid|midi)$/i.test(u.pathname)&&!/\/(?:bgm|web-audio|kotoba-chibi)\//i.test(u.pathname)?r.continue():r.abort();});
 await context.addInitScript(({unlocks,noGL,virtualGpuPath})=>{
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学6年生',name:'',schoolYear:2026,dailyAssignmentLanguageMode:'JAPANESE'}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  if(localStorage.getItem('pixel_spire_math_correct_count_v1')===null)localStorage.setItem('pixel_spire_math_correct_count_v1',String(unlocks));
  localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'STUDY',bgmVolume:0,seVolume:0,voiceVolume:0}));
  // WebKit's public browser may also expose WebGL through its machine. Force
  // the same unsupported-driver case only in the explicit compatibility suite.
  if(noGL){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:get.call(this,type,...args)};}
  if(virtualGpuPath){const get=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(key){return key===0x9246||key===0x1f01?'QA ANGLE (Intel, Intel UHD Graphics Direct3D11)':get.call(this,key)};}
 },{unlocks,noGL,virtualGpuPath});
 return context;
}
async function choose(p){
 await p.getByRole('heading',{name:'モード選択',exact:true}).waitFor();
 const standard=button(p,'通常問題へ');if(await standard.isVisible())await standard.click();
 await button(p,'計算').click();await p.getByText('計算 / 1ケタのたし算',{exact:true}).waitFor();
 await button(p,'この条件で開始').click();
}
async function openMenu(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
 await button(page,'ミニゲーム').waitFor({timeout:120000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
 const n=button(page,'わかった！');try{await n.waitFor({state:'visible',timeout:5000});await n.click();}catch(e){if(e.name!=='TimeoutError'||await n.isVisible())throw e;}
 await button(page,'ミニゲーム').click();const tile=page.locator('[data-mini-game-id="RE_CHRONICLE"]');await tile.waitFor();
 return tile;
}
async function proveVisibleHall(page,label,mode){
 // Wait for actual compositor output rather than the initial simulation
 // tick, which can be ready before the browser paints the recovered canvas.
 await page.waitForTimeout(450);
 const geometry=await page.evaluate(()=>{
  const canvas=document.querySelector('canvas.rc-compatibility')??document.querySelector('canvas[data-rc-renderer]'),hero=document.querySelector('.rc-illustrations');
  const layout=c=>{
   const {x,y,width,height}=c.getBoundingClientRect(),fit=getComputedStyle(c).objectFit;
   const scale=fit==='contain'?Math.min(width/c.width,height/c.height):Math.max(width/c.width,height/c.height);
   return {fit,x:x+(width-c.width*scale)/2,y:y+(height-c.height*scale)/2,w:c.width*scale,h:c.height*scale,scale,world:[c.width,c.height]};
  };
  const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,cx:r.x+r.width/2,cy:r.y+r.height/2};};
  const base=layout(canvas),over=layout(hero);
  const keys=['up','down','left','right'].map(k=>[k,rect('.rc-direction--'+k)]).concat(['dash','cast','attack','jump'].map(k=>[k,rect('.rc-emblem--'+k)]));
  let cpu=null,pixels=null;
  if(canvas.classList.contains('rc-compatibility')){
   const ctx=canvas.getContext('2d'),attrs=ctx.getContextAttributes?.();
   cpu=attrs?.willReadFrequently??null;
   const pix=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
   const x=Math.min(400,canvas.width-8);
   pixels=[[260,254],[260,257],[x,300],[x,310]].map(([a,b])=>pix(a,b));
  }
  return {base,over,controls:Object.fromEntries(keys),cpu,pixels,actualMode:document.querySelector('canvas[data-rc-renderer]')?.dataset.rcRenderer,viewport:[innerWidth,innerHeight]};
 });
 const b=geometry.base,h=geometry.over,c=geometry.controls;
 assert.equal(b.fit,'contain',label+' no crop');assert.equal(h.fit,'contain');
 for(const key of ['x','y','w','h'])assert(Math.abs(b[key]-h[key])<1.1,label+' aligned terrain/actor image '+key);
 assert(b.x>=-1&&b.y>=-1&&b.x+b.w<=geometry.viewport[0]+1&&b.y+b.h<=geometry.viewport[1]+1,label+' full world within viewport');
 assert(b.y+300*b.scale<geometry.viewport[1],label+' actual hall floor is visible');
 for(const [name,m] of Object.entries(c))assert(m.w>=43.9&&m.h>=43.9,label+' 44px '+name);
 const near=(a,b)=>Math.abs(a-b)<2;
 assert(near(c.up.cx,c.down.cx)&&near(c.left.cy,c.right.cy)&&c.left.cx<c.up.cx&&c.right.cx>c.up.cx&&c.up.cy<c.left.cy&&c.down.cy>c.left.cy,label+' cross directions');
 assert(near(c.dash.cx,c.cast.cx)&&c.dash.cy<c.cast.cy&&c.attack.cx>c.dash.cx&&c.jump.cx>c.attack.cx&&c.jump.w>c.attack.w,label+' mobile action arrangement');
 if(geometry.actualMode==='canvas2d'){
  // WebKit may not report the hint; the dedicated static-layer test also
  // asserts that the actual requested context options are CPU-backed.
  if(geometry.cpu!==null&&process.env.RE_ENGINE!=='webkit')assert.equal(geometry.cpu,true);
  const p=geometry.pixels;assert(p[0][0]>160&&p[2][0]>140&&p[3][0]<150,label+' static floor and ledge pixels '+JSON.stringify(p));
 }
 const screenshot=await page.screenshot({path:out+'/'+label+'-visible-hall.png',timeout:120000});
 // Measure actual compositor pixels at the first ledge, independently of
 // direct canvas readback. Multiple interior columns avoid transient glows.
 const {data,info}=await sharp(screenshot).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const sx=info.width/geometry.viewport[0],sy=info.height/geometry.viewport[1];
 // A one-world-pixel top cap may land between device pixels at phone
 // scales. Inspect the strongest *adjacent* actual screenshot pixel edge
 // within two world pixels of the expected physics surface, not two fixed
 // rounded interior samples (which can both hit the same stone body).
 const diffs=[240,248,260,272,284].map(x=>{
  const ix=Math.max(0,Math.min(info.width-1,Math.floor((b.x+x*b.scale)*sx)));
  const center=(b.y+254*b.scale)*sy,band=Math.max(2,2*b.scale*sy);
  const from=Math.max(0,Math.floor(center-band)),to=Math.min(info.height-2,Math.ceil(center+band));
  let peak=0;
  for(let y=from;y<=to;y++){
   const i=(y*info.width+ix)*info.channels,j=i+info.width*info.channels;
   peak=Math.max(peak,Math.abs(data[i]-data[j])+Math.abs(data[i+1]-data[j+1])+Math.abs(data[i+2]-data[j+2]));
  }
  return peak;
 });
 assert(diffs.filter(n=>n>24).length>=2,label+' no visible platform edge at physical y=254 '+JSON.stringify(diffs));
 console.log('VISIBLE HALL',label,geometry.actualMode,JSON.stringify({viewport:geometry.viewport,cpu:geometry.cpu,world:b.world,image:[b.x,b.y,b.w,b.h],edges:diffs}));
}
async function landOnFirstPlatform(page,ready,label){
 await page.evaluate(()=>document.activeElement?.blur());
 await page.keyboard.down('ArrowRight');
 await page.waitForFunction(()=>+document.querySelector('canvas[data-re-chronicle-player-x]').dataset.reChroniclePlayerX>=201,null,{timeout:30000});
 await page.keyboard.up('ArrowRight');
 await page.keyboard.down('Space');await page.keyboard.down('ArrowRight');
 await page.waitForFunction(()=>+document.querySelector('canvas[data-re-chronicle-player-x]').dataset.reChroniclePlayerX>=260,null,{timeout:30000});
 await page.keyboard.up('ArrowRight');await page.keyboard.up('Space');
 await page.waitForFunction(()=>+document.querySelector('canvas[data-re-chronicle-player-y]').dataset.reChroniclePlayerY===254,null,{timeout:30000});
 await page.waitForTimeout(200);
 const xy=await ready.evaluate(c=>[+c.dataset.reChroniclePlayerX,+c.dataset.reChroniclePlayerY]);
 assert(xy[0]>=232&&xy[0]<=296&&xy[1]===254,label+' actual standing on the platform '+xy);
 await page.screenshot({path:out+'/'+label+'-landed.png',timeout:120000});
 console.log('ACTUAL PLATFORM LANDING',label,xy);
}

try{
 for(const config of engines){
  const browser=await config.engine.launch({headless:true,args:config.args,...(config.channel?{channel:config.channel}:{})});
  for(const size of config.sizes){
   const [w,h,dpr=1]=size,label=config.name+'-'+w+'x'+h+(dpr>1?'-dpr'+dpr:''),url=w===390?root:root+'math-rogue/';
   const context=await contextFor(browser,size,config);
   const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[],bad=[];
   page.on('pageerror',error=>errors.push(error.stack||error.message));
   page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===origin&&/\/assets\/[^/]+\.(?:js|css|webp)$/.test(new URL(r.url()).pathname))bad.push([r.status(),r.url()]);});
   try{
    const tile=await openMenu(page,url);assert.equal(await tile.getAttribute('data-mini-game-locked'),null);
    // A held real Vite lazy chunk shows an accessible loading state and can
    // return to mini-games. The second attempt continues normal navigation.
    if(config.noGL&&w===1280){
      let release;const gate=new Promise(r=>release=r);const re=/\/ReChronicle-[\w-]+\.js(?:\?.*)?$/i;
      const hold=async route=>{await gate;await route.continue().catch(()=>{});};
      await page.route(re,hold);
      try{await tile.click();await choose(page);const pending=page.locator('[data-re-chronicle-loading]');await pending.waitFor();
        await pending.getByRole('button',{name:'ミニゲームに戻る',exact:true}).click();await tile.waitFor();
      }finally{await page.unroute(re,hold);release();}
    }
    await tile.click();await choose(page);await page.locator('.rc-title').waitFor({timeout:90000});
    await page.screenshot({path:out+'/'+label+'-title.png'});
    const startedAt=Date.now();await button(page,'はじめから').click();const field=page.locator('.rc-field');await field.waitFor();
    const original=field.locator('canvas[data-rc-renderer]').first(),ready=field.locator('canvas[data-re-chronicle-player-x]').first();
    await ready.waitFor({state:'attached',timeout:90000});assert.equal(await field.getAttribute('data-re-chronicle-room'),'hall');
    const mode=await original.getAttribute('data-rc-renderer');
    const reason=await original.getAttribute('data-rc-renderer-reason'),launchMs=Date.now()-startedAt;
    if(config.want||config.noGL)assert.equal(mode,config.want??'canvas2d');else assert(['webgl2','canvas2d'].includes(mode));
    if(config.software)assert.equal(reason,'software','CPU WebGL is selected before shader setup');
    if(config.noGL)assert.equal(reason,'initialization');
    if(config.name==='chrome-default'||config.software)assert(launchMs<25000,'Normal PC startup beats the reproduced 45+ second stall');
    assert.equal(await page.locator('.rc-render-error[role=alert]').count(),0);
    if(config.virtualGpuPath){
      // This runner uses very slow software WebGL for the genuine GL-loss
      // exercise. Verify its un-cropped surfaces before the existing loss
      // transition without waiting long enough to trigger the speed guard.
      const fits=await page.locator('.rc-view canvas').evaluateAll(cs=>cs.map(c=>getComputedStyle(c).objectFit));
      assert(fits.length>=2&&fits.every(f=>f==='contain'),'WebGL and hero canvas are contained');
      await page.screenshot({path:out+'/'+label+'-webgl-before-loss.png',timeout:120000});
    }else await proveVisibleHall(page,label,mode);
    const x0=Number(await ready.getAttribute('data-re-chronicle-player-x'));
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(x=>Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)>x+6,x0,{timeout:20000});
    await page.keyboard.up('ArrowRight');
    const x1=Number(await ready.getAttribute('data-re-chronicle-player-x'));
    if(mode==='canvas2d'){
      const canvas=field.locator('canvas.rc-compatibility');assert(await canvas.isVisible());
      const colors=await canvas.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,set=new Set();for(let i=0;i<d.length;i+=4*13)set.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]);return set.size;});
      assert(colors>50,'actual room has chromatic geometry, not a placeholder');
      assert(await field.locator('canvas.rc-illustrations').isVisible());
      assert.equal(await field.locator('canvas.rc-compatibility').count(),1);
    }else if(config.virtualGpuPath){
      // Abrupt driver loss while playing must retain gameplay and the existing
      // saved adventure. No new title or reconstructed state is used.
      await original.evaluate(c=>{const ext=c.getContext('webgl2')?.getExtension('WEBGL_lose_context');if(!ext)throw Error('GPU loss extension absent');ext.loseContext();});
      await page.waitForFunction(()=>document.querySelector('canvas[data-rc-renderer]')?.dataset.rcRenderer==='canvas2d',null,{timeout:30000});
      assert.equal(await original.getAttribute('data-rc-renderer-reason'),'context-lost');
      const before=Number(await ready.getAttribute('data-re-chronicle-player-x'));assert(before>=x1);
      await proveVisibleHall(page,label+'-after-loss','canvas2d');
      await page.keyboard.down('ArrowRight');await page.waitForFunction(x=>Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)>x+4,before,{timeout:20000});await page.keyboard.up('ArrowRight');
    }
    let saveRoom='hall';
    if(config.name==='chrome-default'||(w===1920&&['chrome-brand','edge-brand'].includes(config.name))){
      // Land on the real first ledge, not a background-only image. The
      // physics/terrain is unchanged; its top must be shown at y=254.
      await landOnFirstPlatform(page,ready,label);
      // Walk the real hall, approach the real passage and use E. The next
      // room must be drawn by the very same Canvas renderer, not another game.
      await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)>=1142,null,{timeout:40000});await page.keyboard.up('ArrowRight');
      await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.querySelector('.rc-field')?.dataset.reChronicleRoom==='court'&&Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)<200,null,{timeout:30000});saveRoom='court';
    }
    await page.screenshot({path:out+'/'+label+'-field.png',timeout:120000});
    const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert(save&&save.room===saveRoom);
    await page.locator('.rc-hud .rc-back').click();await page.locator('.rc-title').waitFor();
    assert.equal(await page.locator('.rc-compatibility').count(),0);
    await button(page,'つづきから').click();await ready.waitFor({state:'attached',timeout:90000});
    assert.equal(await field.getAttribute('data-re-chronicle-room'),saveRoom);
    assert.equal(await page.locator('.rc-render-error[role=alert]').count(),0);
    await page.locator('.rc-hud .rc-back').click();await page.locator('.rc-title').waitFor();
    if(config.noGL&&w===1280){
      const beforePractice=await page.evaluate(k=>localStorage.getItem(k),key);
      await button(page,'主人公と練習').click();await page.locator('.rc-gallery-practice button').filter({hasText:'反逆の高校生'}).click();
      await ready.waitFor({state:'attached',timeout:90000});
      await button(page,'もう一度').click();await page.waitForTimeout(200);
      assert.equal(await page.locator('[data-rc-render-loading]').count(),0);
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),beforePractice,'practice/retry never rewrites real adventure');
      await page.locator('.rc-hud .rc-back').click();await page.locator('.rc-title').waitFor();
    }
    await page.locator('.rc-title .rc-back').click();await tile.waitFor();
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
    console.log('PASS',label,mode,reason??'normal GPU','first frame ms',launchMs,'movement',x0,x1,'saved room',saveRoom,'normal entry, save, resume, cleanup, error-free');
   }catch(error){console.error('FAIL',label,errors,bad);await page.screenshot({path:out+'/'+label+'-failure.png'}).catch(()=>{});throw error;}
   finally{await context.close();}
  }
  if(config.name==='chrome-default'){
    const context=await contextFor(browser,[1280,800],config,5999);const p=await context.newPage();
    const tile=await openMenu(p,root+'math-rogue/');assert.notEqual(await tile.getAttribute('data-mini-game-locked'),null,'5999 remains locked');await context.close();
  }
  await browser.close();
 }
}finally{server.close();}
