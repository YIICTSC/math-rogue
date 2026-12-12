import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {chromium} from 'playwright';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
const output=process.env.QA_OUTPUT||'/tmp/arduboy-qa';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
]});
const cases=[], errors=[];
const entry=page=>page.locator('button[data-mini-game-id=ARDUBOY]');
const display=page=>page.locator('.arduboy-display iframe');
const state=(page,status)=>page.locator('[data-arduboy-state="'+status+'"]');
const menu=page=>page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first();
async function open(viewport,hasTouch=false){
 const context=await browser.newContext({viewport,hasTouch,locale:'en-US'});
 await context.addInitScript(()=>{
  if(window!==window.top)return;
  localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 });
 const requests=[], failures=[];
 await context.route('**/*',r=>{
  let u;try{u=new URL(r.request().url());}catch{return r.continue();}
  if(u.origin===new URL(origin).origin||u.protocol==='blob:'||u.protocol==='data:')return r.continue();
  if(u.origin==='https://raw.githubusercontent.com'&&u.pathname.startsWith('/tiberiusbrown/Ardens/8c9613852ce503f6ddcc181a3c9f777faf275268/'))return r.continue();
  if(u.origin==='https://www.bloggingadeadhorse.com'&&u.pathname.startsWith('/cart/')&&/\.(hex|bin)$/i.test(u.pathname))return r.continue();
  return r.abort();
 });
 const page=await context.newPage();
 page.setDefaultTimeout(30000);
 page.on('request',r=>requests.push(r.url()));
 page.on('requestfailed',r=>{if(/ardens|bloggingadeadhorse/i.test(r.url()))failures.push([r.url(),r.failure()?.errorText]);});
 page.on('console',m=>{if(m.type()==='error'&&/content security policy|wasm|webassembly|access-control|ardens/i.test(m.text()))errors.push(m.text());});
 page.on('pageerror',e=>errors.push(e.message));
 return {context,page,requests,failures};
}
async function showMenu(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 const startup=page.locator('#startup-status');
 const student=page.locator('[data-gamepad-initial-scope="student-grade"]');
 const deadline=Date.now()+85000;
 while(Date.now()<deadline){
  if(await startup.isVisible()){await startup.waitFor({state:'hidden',timeout:1800}).catch(()=>{});continue;}
  if(await student.isVisible()){
   await student.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').click({timeout:6000});
   continue;
  }
  let handled=false;
  for(const label of [/^(Do Not Join the Ranking|ランキングに参加しない)$/, /^(Decide Later|あとで決める)$/, /^(Later|あとで|後で)$/]){
   const next=page.getByText(label,{exact:true}).filter({visible:true}).first();
   if(await next.isVisible()&&await next.click({timeout:1200}).then(()=>true,()=>false)){handled=true;break;}
  }
  if(handled)continue;
  try{await menu(page).click({timeout:2200});await page.locator('.mini-game-select-grid').waitFor({timeout:45000});return;}catch{}
 }
 throw Error('mini-game menu unavailable');
}
async function actualFrame(page,filename){
 const f=display(page);
 const png=await f.screenshot({path:join(output,filename)});
 const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const histogram=new Map();
 for(let i=0;i<data.length;i+=info.channels){
  const v=data.readUInt8(i)+data.readUInt8(i+1)+data.readUInt8(i+2);
  histogram.set(v,(histogram.get(v)??0)+1);
 }
 const bright=[...histogram].filter(([v])=>v>=420).reduce((s,[,n])=>s+n,0);
 assert(bright>=32,'Emulator must paint an LCD image with visible bright pixels: '+filename+'; samples='+JSON.stringify([...histogram].slice(0,12)));
 return png;
}
async function fitGeometry(page, label, {touch=false, active=false}={}){
 const bounds=await page.locator('.arduboy-app').evaluate(root=>{
  const v=window.visualViewport;
  const rect=e=>{const r=e?.getBoundingClientRect();return r?{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}:null;};
  return {v:{width:v?.width??innerWidth,height:v?.height??innerHeight,x:v?.offsetLeft??0,y:v?.offsetTop??0},root:rect(root),rootScroll:[root.scrollLeft,root.scrollTop,root.scrollWidth-root.clientWidth,root.scrollHeight-root.clientHeight],
   content:[root.querySelector('.arduboy-header button'),root.querySelector('.arduboy-console'),root.querySelector('.arduboy-display'),root.querySelector('.arduboy-display iframe')].map(rect),
   controls:[...root.querySelectorAll('.arduboy-control')].map(rect)};
 });
 console.log('Viewport actual bounds',label,JSON.stringify(bounds));
 const {v}=bounds;
 const within=r=>r&&r.x>=v.x-.75&&r.y>=v.y-.75&&r.right<=v.x+v.width+.75&&r.bottom<=v.y+v.height+.75;
 assert(within(bounds.root)&&bounds.rootScroll.every(n=>Math.abs(n)<=1),label+' has no page overflow or retained scrolling');
 const [back,body,screen,frame]=bounds.content;
 assert(within(back)&&back.height>=44&&within(body)&&within(screen),label+' has a visible back button, enclosure and LCD');
 if(active){
  assert(within(frame),label+' contains the entire real iframe');
  if(touch)assert(Math.abs(frame.width-frame.height)<=1&&frame.width>=190,label+' square native touch frame is usable');
  else assert(bounds.controls.length===6&&bounds.controls.every(r=>within(r)&&r.width>=44&&r.height>=44),label+' contains all six DOM controls');
 }
}
try{
 const ordinary=await open({width:1280,height:800});
 await showMenu(ordinary.page,origin);
 assert.equal(await entry(ordinary.page).count(),0);
 assert(!ordinary.requests.some(u=>/arduboySimulator|ArdensPlayer|bloggingadeadhorse/.test(u)));
 await ordinary.context.close();
 cases.push('ordinary title/menu has no emulator or remote requests');

 const debug=new URL(origin);debug.searchParams.set('adminDebug','1');
 const desktop=await open({width:1280,height:810});
 const p=desktop.page;
 await showMenu(p,debug.href);await entry(p).click();
 await p.locator('[data-arduboy-simulator]').waitFor();
 assert.equal(await p.locator('[data-arduboy-game]').count(),116);
 assert.match(await p.locator('[data-arduboy-game]').first().innerText(),/Hopper/);
 assert(!desktop.requests.some(u=>/ArdensPlayer|bloggingadeadhorse/.test(u)));
 await p.locator('[data-arduboy-input]').setInputFiles({name:'data.bin',mimeType:'application/octet-stream',buffer:Buffer.from([1,2,3,4])});
 await p.getByRole('status').filter({hasText:/FX data only/}).waitFor();
 assert.equal(await display(p).count(),0);
 cases.push('data-only BIN relays no file or runtime request');
 await p.getByRole('searchbox').fill('Prince of Arabia');
 await p.locator('[data-arduboy-game]').filter({hasText:'Prince of Arabia'}).first().click();
 await p.getByRole('button',{name:'▶ Play',exact:true}).click();
 try{await state(p,'playing').waitFor({timeout:45000});}catch(error){
  console.error('FX load ended with',await p.getByRole('status').allTextContents(),desktop.failures,errors);
  throw error;
 }
 assert.equal(await display(p).getAttribute('sandbox'),'allow-scripts');
 const safe=p.frames().find(f=>f.parentFrame()&&f.url()==='about:srcdoc');assert(safe);
 assert(await safe.evaluate(()=>{try{void localStorage;return false;}catch{return true;}}),'Opaque frame cannot access application storage');
 await fitGeometry(p,'desktop 1280×810',{active:true});
 await p.waitForTimeout(900);
 await actualFrame(p,'arduboy-desktop-fx-lcd.png');
 await p.screenshot({path:join(output,'arduboy-desktop-fx.png')});
 await p.locator('.arduboy-console').screenshot({path:join(output,'arduboy-simulator-desktop-device.png')});
 const keys=p.frameLocator('.arduboy-display iframe').locator('canvas');
 await keys.focus();
 await p.keyboard.down('a');await p.waitForTimeout(350);await p.keyboard.up('a');
 await p.waitForTimeout(350);
 await actualFrame(p,'arduboy-desktop-fx-after-a.png');
 await p.locator('.arduboy-console').screenshot({path:join(output,'arduboy-simulator-desktop-game-device.png')});
 assert(desktop.requests.some(u=>/\.hex$/i.test(u))&&desktop.requests.some(u=>/-data\.bin$/i.test(u))&&desktop.requests.some(u=>/-save\.bin$/i.test(u)));
 const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Save .bin'}).click()]);
 const downloadPath=await download.path();
 assert(download.suggestedFilename().endsWith('.bin')&&downloadPath);
 const bin=await readFile(downloadPath);
 assert(bin.length>512&&bin.subarray(0,8).equals(Buffer.from('ARDUBOY\0')));
 assert(bin.subarray(0x39,0x43).equals(Buffer.from('Bootloader')));
 cases.push('real Prince of Arabia FX loads on desktop, full cart download');
 await desktop.context.close();

 const mobile=await open({width:390,height:844},true), m=mobile.page;
 await showMenu(m,debug.href);await entry(m).tap();
 await m.locator('.arduboy-catalog-toggle').tap();
 await m.getByRole('searchbox').fill('Prince of Arabia');
 await m.locator('[data-arduboy-game]').filter({hasText:'Prince of Arabia'}).first().tap();
 assert(!await m.locator('.arduboy-library').isVisible());
 await m.setViewportSize({width:320,height:568});
 await fitGeometry(m,'320×568 navigate without overflow',{touch:true});
 await m.setViewportSize({width:390,height:844});
 await m.locator('[data-arduboy-input]').setInputFiles({name:download.suggestedFilename(),mimeType:'application/octet-stream',buffer:bin});
 await state(m,'playing').waitFor({timeout:45000});
 assert.equal(await m.frameLocator('.arduboy-display iframe').locator('canvas').getAttribute('data-ardens-native-touch'),'true');
 await m.waitForTimeout(800);
 await display(m).screenshot({path:join(output,'arduboy-phone-before-input.png')});
 const cdp=await mobile.context.newCDPSession(m);
 const actualChild=m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc');assert(actualChild);
 await actualChild.evaluate(()=>{
  window.__ardQaTouch=[];
  for(const type of ['pointerdown','pointerup','touchstart','touchend','touchcancel']){
   document.addEventListener(type,e=>{
    const c=document.querySelector('canvas').getBoundingClientRect();
    const points=Array.from(e.changedTouches??[]).map(p=>[(p.clientX-c.left)/c.width,(p.clientY-c.top)/c.height]);
    window.__ardQaTouch.push({type,trusted:e.isTrusted,target:e.target?.tagName,points,focus:document.hasFocus(),at:performance.now()});
   },{capture:true,passive:true});
  }
 });
 const childCdp=await mobile.context.newCDPSession(actualChild).catch(()=>null);
 async function touchKey(key){
  const own={ArrowRight:[.375,.5],ArrowDown:[.25,.75],ArrowLeft:[.125,.5],ArrowUp:[.25,.25],KeyA:[.640625,.59375],KeyB:[.859375,.40625]};
  const f=display(m);await f.scrollIntoViewIfNeeded();
  const b=await f.boundingBox();assert(b);
  const h=Math.min(b.width,b.height*2)/2, w=h*2;
  const ox=(b.width-w)/2, oy=Math.min((b.height-h)/2+h/2,b.height-h);
  const [xFactor,yFactor]=own[key], x=b.x+ox+xFactor*w, y=b.y+oy+yFactor*h;
  assert(await m.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches('.arduboy-display iframe'),{x,y}),'Touch enters the actual sandboxed canvas');
  const before=await actualChild.evaluate(()=>window.__ardQaTouch.length);
  const crop=async(buffer)=>{
   const {width,height}=await sharp(buffer).metadata();return sharp(buffer).extract({left:0,top:Math.floor(height*.52),width,height:height-Math.floor(height*.52)}).png().toBuffer();
  };
  const unpressed=await crop(await f.screenshot());
  let pressed;
  const pulse=async(session,px,py)=>{
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:py,id:1,radiusX:2,radiusY:2}]});
   await m.waitForTimeout(240);
   pressed=await crop(await f.screenshot({path:join(output,'arduboy-native-held-'+key+'.png')}));
   await m.waitForTimeout(180);
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await m.waitForTimeout(380);
  };
  await pulse(cdp,x,y);
  let actual=await actualChild.evaluate(n=>window.__ardQaTouch.slice(n),before);
  if(!actual.some(e=>e.type==='touchstart')&&childCdp){
   await pulse(childCdp,x-b.x,y-b.y);
   actual=await actualChild.evaluate(n=>window.__ardQaTouch.slice(n),before);
  }
  console.log('Player receives trusted native input:',key,JSON.stringify(actual),'Ardens visual pad highlight:',pressed?!pressed.equals(unpressed):null);
  assert(actual.some(e=>e.type==='touchstart'&&e.trusted&&e.target==='CANVAS'),'Native touchstart reaches engine canvas');
  assert(actual.some(e=>e.type==='touchend'&&e.trusted&&e.target==='CANVAS'),'Native touchend reaches engine canvas');
 }
 async function mobileLcd(name){
  const full=await actualFrame(m,name);
  const {width,height}=await sharp(full).metadata();
  return sharp(full).extract({left:0,top:0,width,height:Math.floor(height*.49)}).png().toBuffer();
 }
 const boot=await mobileLcd('arduboy-phone-cart-boot.png');
 await touchKey('ArrowRight');
 const category=await mobileLcd('arduboy-phone-cart-category.png');
 await touchKey('ArrowDown');
 const titleFrame=await mobileLcd('arduboy-phone-cart-lcd.png');
 const rightWorks=!boot.equals(category), downWorks=!category.equals(titleFrame);
 console.log('Touch visually moves through cart boot/category/title:',rightWorks,downWorks);
 await touchKey('KeyA');
 await m.waitForTimeout(1700);
 await m.screenshot({path:join(output,'arduboy-phone-cart.png')});
 const playFrame=await mobileLcd('arduboy-phone-cart-touch-lcd.png');
 const actionWorks=!titleFrame.equals(playFrame);
 if(!rightWorks||!actionWorks){
  console.error('Touch paths Right/Down/A:',rightWorks,downWorks,actionWorks);
  await m.locator('[data-arduboy-input]').setInputFiles({name:download.suggestedFilename(),mimeType:'application/octet-stream',buffer:bin});
  await m.waitForTimeout(1100);
  await state(m,'playing').waitFor({timeout:45000});
  await m.waitForTimeout(800);
  const focused=m.frameLocator('.arduboy-display iframe').locator('canvas');
  await focused.focus();
  async function native(key){
   await m.keyboard.down(key);await m.waitForTimeout(350);await m.keyboard.up(key);await m.waitForTimeout(350);
  }
  const n0=await mobileLcd('arduboy-physical-boot.png');
  await native('ArrowRight');
  const n1=await mobileLcd('arduboy-physical-right.png');
  await native('ArrowDown');
  const n2=await mobileLcd('arduboy-physical-down.png');
  await native('z');await m.waitForTimeout(1400);
  const n3=await mobileLcd('arduboy-physical-z.png');
  console.error('Same-frame physical Right/Down/Z paths:',!n0.equals(n1),!n1.equals(n2),!n2.equals(n3));
 }
 assert(rightWorks&&actionWorks,'touch controls must enter the one-title cart and launch its game');
 await fitGeometry(m,'390×844 playing',{touch:true,active:true});
 await m.screenshot({path:join(output,'arduboy-fit-390x844.png')});
 await m.locator('.arduboy-console').screenshot({path:join(output,'arduboy-simulator-phone-device.png')});
 // A second, ordinary short touch while the actual game (not the cart menu) is running.
 const shortBeforeLcd=await mobileLcd('arduboy-phone-quick-before.png');
 const target=display(m); await target.scrollIntoViewIfNeeded();
 const shortBox=await target.boundingBox(); assert(shortBox);
 const sw=Math.min(shortBox.width,shortBox.height*2), sh=sw/2;
 const sx=shortBox.x+(shortBox.width-sw)/2+sw*.640625;
 const sy=shortBox.y+Math.min(shortBox.height/2,shortBox.height-sh)+sh*.59375;
 const shortStart=await actualChild.evaluate(()=>window.__ardQaTouch.length);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1,radiusX:2,radiusY:2}]});
 await m.waitForTimeout(175);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const shortEvents=await actualChild.evaluate(n=>window.__ardQaTouch.slice(n),shortStart);
 const shortPress=shortEvents.find(e=>e.type==='touchstart'&&e.trusted&&e.target==='CANVAS');
 const shortRelease=shortEvents.find(e=>e.type==='touchend'&&e.trusted&&e.target==='CANVAS');
 assert(shortPress&&shortRelease,'A normal tap reaches the sandboxed in-game canvas');
 await m.waitForTimeout(550);
 const shortAfterLcd=await mobileLcd('arduboy-phone-quick-after.png');
 console.log('In-game ordinary A touch:',{heldMs:Math.round(shortRelease.at-shortPress.at),lcdChanged:!shortBeforeLcd.equals(shortAfterLcd)});

 for(const [width,height] of [[320,568],[844,390],[568,320]]){
  await m.setViewportSize({width,height});
  await fitGeometry(m,width+'×'+height+' playing',{touch:true,active:true});
  await m.screenshot({path:join(output,'arduboy-fit-'+width+'x'+height+'.png')});
 }
 const portable=m.locator('.arduboy-console');await portable.scrollIntoViewIfNeeded();
 const box=await portable.boundingBox();assert(box&&box.width<=568&&box.height<=320&&box.y>=0&&box.y+box.height<=321,'Entire enclosure fits within a scrolled landscape viewport');
 await portable.screenshot({path:join(output,'arduboy-simulator-landscape-device.png')});
 for(const control of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyB'])await touchKey(control);
 cases.push('568x320 landscape shows the whole enclosure and all controls receive touch');
 assert(!mobile.requests.some(u=>/bloggingadeadhorse/.test(u)),'local cart was not uploaded or fetched from the catalog');
 cases.push('downloaded BIN opens locally and renders in mobile with touch controls');

 assert.deepEqual([...desktop.failures,...mobile.failures],[]);
 assert.deepEqual(errors,[]);
 assert.equal(await m.locator('main[data-arduboy-simulator]').evaluate(el=>el.scrollWidth>el.clientWidth),false);
 await m.getByRole('button',{name:'← Mini-games'}).click();
 await m.locator('.mini-game-select-grid').waitFor();
 assert.equal(await display(m).count(),0);
 await writeFile(join(output,'results.json'),JSON.stringify({cases,binBytes:bin.length,errors},null,2));
 console.log(cases.join('\n'));
}finally{await browser.close();}
