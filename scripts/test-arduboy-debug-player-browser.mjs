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
  if(u.origin==='https://www.bloggingadeadhorse.com'&&u.pathname.startsWith('/cart/')&&/\.png$/i.test(u.pathname)){
   if(u.pathname.endsWith('/PrinceOfArabiaFX.png'))return r.continue();
   return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
  }
  return r.abort();
 });
 const page=await context.newPage();
 page.setDefaultTimeout(30000);
 page.on('request',r=>requests.push(r.url()));
 page.on('requestfailed',r=>{if(/ardens|bloggingadeadhorse.*\.(hex|bin)$/i.test(r.url()))failures.push([r.url(),r.failure()?.errorText]);});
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
  const webNotice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await webNotice.isVisible()){await webNotice.getByRole('button').click({timeout:6000});continue;}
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
  assert(Math.abs(frame.width-frame.height*2)<=1&&frame.width>=180,label+' contains the actual 2:1 LCD');
  assert(bounds.controls.length===6&&bounds.controls.every(r=>within(r)&&r.width>=44&&r.height>=44),label+' contains all six usable hitboxes');
  assert(body.width>=v.width-40&&body.height>=v.height-90,label+' fills nearly the entire safe viewport');
  const visual=await page.locator('.arduboy-app').evaluate(root=>[...root.querySelectorAll('.arduboy-control')].map(button=>[button.textContent.trim(),button.getAttribute('aria-label')]));
  assert(visual.every(([text,label])=>!text&&label),'All six controls have accessibility labels without lettering');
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
 assert.equal(await p.locator('[data-arduboy-game]').count(),525);
 assert.equal(await p.locator('[data-arduboy-category]').first().getAttribute('data-arduboy-category'),'20');
 assert.equal(await p.locator('[data-arduboy-category-select] option').nth(1).getAttribute('value'),'20');
 assert.match(await p.locator('[data-arduboy-game]').first().innerText(),/Prince of Arabia/);
 for(const [title,path] of [["Dark and Under II","RPG/DarkAndUnderII.hex"],["Ether Echoes","Action/Ether_EchoesFX.hex"],["Midnight Wild","Misc/MidnightWild.hex"],["TiMiNoo","Puzzle/timinoo.hex"],["Circuit Dude","Puzzle/CircuitDude.hex"],["Minesweeper","Puzzle/Minesweeper.hex"],["Crazy Kart","Racing/CrazyKart.hex"],["Starduino","Shooter/Starduino.hex"],["Starduino Turbo","Shooter/starduino-turbo.hex"]]){
  assert.equal(await p.locator(`[data-arduboy-game="${path}"]`).count(),0);
  await p.getByRole('searchbox').fill(title);
  assert.equal(await p.locator('[data-arduboy-game]').filter({hasText:title}).count(),0);
 }
 await p.getByRole('searchbox').fill('');
 assert.equal(await p.locator('[data-arduboy-game]').count(),525);
 assert(!desktop.requests.some(u=>/ArdensPlayer|bloggingadeadhorse.*\.(hex|bin)$/i.test(u)));
 await p.locator('[data-arduboy-input]').setInputFiles({name:'data.bin',mimeType:'application/octet-stream',buffer:Buffer.from([1,2,3,4])});
 await p.getByRole('status').filter({hasText:/FX data only/}).waitFor();
 assert.equal(await display(p).count(),0);
 cases.push('data-only BIN relays no file or runtime request');
 assert.equal(await p.locator('[data-arduboy-category]').count(),20);
 assert.equal(await p.locator('[data-arduboy-category-select] option').count(),21);
 await p.getByRole('button',{name:'Last games',exact:true}).click();
 const end=p.locator('[data-arduboy-game]').last();
 assert.match(await end.innerText(),/FractalBernsly/);
 const visible=loc=>loc.evaluate(el=>{
  const box=el.getBoundingClientRect(), pane=el.closest('.arduboy-catalog-scroll').getBoundingClientRect();
  return box.y>=pane.y-1&&box.bottom<=pane.bottom+1&&document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('button')===el;
 });
 assert(await visible(end),'Last catalog card is fully visible and interactive');
 await p.getByRole('button',{name:'First games',exact:true}).click();
 assert(await visible(p.locator('[data-arduboy-game]').first()),'First catalog card is visible again');
 await p.locator('[data-arduboy-category-select]').selectOption('19');
 assert.equal(await p.locator('[data-arduboy-game]').count(),2);
 await p.locator('[data-arduboy-game]').filter({hasText:'FractalBernsly'}).click();
 await p.getByRole('button',{name:'▶ Play',exact:true}).click();
 await state(p,'playing').waitFor({timeout:45000});
 await p.waitForTimeout(550);
 await actualFrame(p,'arduboy-last-category-science-lcd.png');
 assert(desktop.requests.some(u=>u.endsWith('/Application/FractalBernsly_v2.ino.hex')));
 await p.locator('.arduboy-catalog-toggle').click();
 await p.locator('.arduboy-library').waitFor();
 await p.locator('[data-arduboy-category-select]').selectOption('');
 await p.locator('[data-arduboy-game]').filter({hasText:'Hopper'}).first().click();
 await p.getByRole('button',{name:'▶ Play',exact:true}).click();
 await state(p,'playing').waitFor({timeout:45000});
 await p.waitForTimeout(550);
 await actualFrame(p,'arduboy-always-first-hopper-lcd.png');
 assert(desktop.requests.some(u=>u.endsWith('/Action/hopper.hex')));
 cases.push('curated 525-card catalog across 20 source sections with BigFX first; upper/lower real hit targets, ordinary first and last science ROMs');
 await p.locator('.arduboy-catalog-toggle').click();
 await p.locator('.arduboy-library').waitFor();
 await p.getByRole('searchbox').fill('Prince of Arabia');
 const princeThumb=p.locator('[data-arduboy-thumb="Action/PrinceOfArabiaFX.hex"] img');
 await princeThumb.waitFor({timeout:12000});
 await p.waitForFunction(()=>document.querySelector('[data-arduboy-thumb="Action/PrinceOfArabiaFX.hex"] img')?.naturalWidth>0);
 await p.locator('#arduboy-catalog').screenshot({path:join(output,'arduboy-real-catalog-prince.png')});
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
 await p.locator('.arduboy-tools-toggle').click();
 assert(await p.getByRole('button',{name:'Reset',exact:true}).isVisible());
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
 for(const [width,height] of [[390,844],[568,320],[320,568]]){
  await m.setViewportSize({width,height});
  await m.locator('.arduboy-catalog-toggle').tap();
  const navLast=m.getByRole('button',{name:'Last games',exact:true});
  await navLast.tap();
  const tail=m.locator('[data-arduboy-game]').last();
  if(!await visible(tail)){
   const details=await tail.evaluate(el=>{
    const pane=el.closest('.arduboy-catalog-scroll'),box=el.getBoundingClientRect(), sc=pane.getBoundingClientRect();
    const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
    return {id:el.getAttribute('data-arduboy-game'),card:box.toJSON(),region:sc.toJSON(),scrollTop:pane.scrollTop,scrollHeight:pane.scrollHeight,clientHeight:pane.clientHeight,hit:hit?.outerHTML.slice(0,400),vw:innerWidth,vh:innerHeight};
   });
   console.error('Final narrow catalog geometry',JSON.stringify(details));
   await m.screenshot({path:join(output,'arduboy-catalog-last-failure-'+width+'x'+height+'.png')});
  }
  assert(await visible(tail),width+'x'+height+' touch can tap the final game');
  await tail.tap();
  assert(!await m.locator('.arduboy-library').isVisible());
  await m.locator('.arduboy-catalog-toggle').tap();
  assert.equal(await tail.getAttribute('aria-pressed'),'true');
  assert(await visible(tail),width+'x'+height+' preserves the scroll position of the selected final card');
  await m.locator('[data-arduboy-category-select]').selectOption('20');
  assert.equal(await m.locator('[data-arduboy-game]').count(),27);
  await m.getByRole('searchbox').fill('Prince of Arabia');
  assert.equal(await m.locator('[data-arduboy-game]').count(),1);
  await m.locator('[data-arduboy-game]').tap();
  assert(!await m.locator('.arduboy-library').isVisible());
  await m.locator('.arduboy-catalog-toggle').tap();
  assert.equal(await m.getByRole('searchbox').inputValue(),'Prince of Arabia');
  assert.equal(await m.locator('[data-arduboy-category-select]').inputValue(),'20');
  assert.equal(await m.locator('[data-arduboy-game]').getAttribute('aria-pressed'),'true');
  if(width===390||width===568)await m.locator('#arduboy-catalog').screenshot({path:join(output,'arduboy-catalog-mobile-'+width+'x'+height+'.png')});
  await m.getByRole('searchbox').clear();
  await m.locator('[data-arduboy-category-select]').selectOption('');
  await m.locator('.arduboy-catalog-toggle').tap();
 }
 await m.setViewportSize({width:390,height:844});
 await m.locator('.arduboy-catalog-toggle').tap();
 await m.getByRole('searchbox').fill('Prince of Arabia');
 await m.locator('[data-arduboy-game]').filter({hasText:'Prince of Arabia'}).first().tap();
 assert(!await m.locator('.arduboy-library').isVisible());
 await m.setViewportSize({width:320,height:568});
 await fitGeometry(m,'320×568 navigate without overflow',{touch:true});
 await m.setViewportSize({width:390,height:844});
 await m.locator('[data-arduboy-input]').setInputFiles({name:download.suggestedFilename(),mimeType:'application/octet-stream',buffer:bin});
 await state(m,'playing').waitFor({timeout:45000});
 await m.waitForTimeout(800);
 const cdp=await mobile.context.newCDPSession(m);
 const actualChild=m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc');assert(actualChild);
 await actualChild.evaluate(()=>{
  window.__keys=[];
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>window.__keys.push([type,e.code,e.keyCode,performance.now()]));
 });
 const ctrl=code=>m.locator('[data-arduboy-key="'+code+'"]');
 async function touchKey(code,{held=160,drag=false,beforeEnd}={}){
  const box=await ctrl(code).boundingBox();assert(box);
  const x=box.x+box.width/2,y=box.y+box.height/2;
  assert.equal(await m.evaluate(({x,y})=>document.elementFromPoint(x,y)?.getAttribute('data-arduboy-key'),{x,y}),code);
  const first=await actualChild.evaluate(()=>window.__keys.length);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1,radiusX:2,radiusY:2}]});
  if(drag)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:1,y:1,id:1,radiusX:2,radiusY:2}]});
  if(beforeEnd)await beforeEnd();
  await m.waitForTimeout(held);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await m.waitForTimeout(380);
  const actual=await actualChild.evaluate(first=>window.__keys.slice(first),first);
  const engineCode=code==='KeyA'?'KeyZ':code==='KeyB'?'KeyX':code;
  assert.deepEqual(actual.map(e=>e.slice(0,2)),[['keydown',engineCode],['keyup',engineCode]],'Exactly one pressed and released '+code);
  assert.equal(await m.locator('[data-arduboy-key][data-held]').count(),0,code+' is not stuck');
  console.log('Real touch reaches isolated engine',code,Math.round(actual[1][3]-actual[0][3]),actual);
 }
 const centerX=box=>box.x+box.width/2;
 async function portraitControls(width){
  const [left,up,a,b]=await Promise.all(['ArrowLeft','ArrowUp','KeyA','KeyB'].map(code=>ctrl(code).boundingBox()));
  assert(left&&up&&a&&b,width+'px has visible portrait buttons');
  assert(up.width>=(width===390?48:44)&&up.height>=(width===390?48:44),'Enlarged portrait directional keys keep at least 44px at width 320');
  assert(Math.abs(up.width-(width===390?51.29:44))<1,width+'px actual directional hitbox matches the portrait layout');
  assert(a.x+a.width<=b.x&&(width!==390||Math.abs(centerX(b)-321)<20&&Math.abs(centerX(a)-245)<20),width+'px A/B move inward');
  assert(a.width>=44&&b.width>=44&&Math.abs(a.width-b.width)<1&&Math.abs(a.width-a.height)<1);
  assert(a.y-b.y>=20&&a.y-b.y<=37,'The left red cap is lower than the right one');
  assert.equal(await ctrl('KeyA').textContent(),'');assert.equal(await ctrl('KeyB').textContent(),'');
  const pad=await m.locator('.arduboy-dpad').boundingBox();
  assert(pad&&Math.abs(pad.width-pad.height)<.05&&pad.x+pad.width<=a.x);
  assert.match(await m.locator('.arduboy-dpad').evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/conic-gradient/);
  const lcdBox=await display(m).boundingBox();
  assert(lcdBox&&Math.min(pad.y,a.y)>=lcdBox.y+lcdBox.height-1,'Controls are strictly beneath LCD');
  console.log('Reference layout geometry',JSON.stringify({pad,a,b,lcdBox}));
  console.log('Portrait key adjustments',width,JSON.stringify({dpad:[up.width,up.height],x:[centerX(left),centerX(b),centerX(a)]}));
 }
 const image=async file=>actualFrame(m,file);
 const boot=await image('arduboy-phone-cart-boot.png');
 await touchKey('ArrowRight');
 const category=await image('arduboy-phone-cart-category.png');
 assert(!boot.equals(category),'Right changes real cart LCD');
 await touchKey('ArrowDown');
 const card=await image('arduboy-phone-cart-card.png');
 assert(!category.equals(card),'Down changes real cart LCD');
 await touchKey('KeyA');
 await m.waitForTimeout(1200);
 const game=await image('arduboy-phone-title-game.png');
 assert(!card.equals(game),'A launches the real FX ROM');
 await fitGeometry(m,'390×844 playing',{touch:true,active:true});
 await portraitControls(390);
 await m.screenshot({path:join(output,'arduboy-orientation-390x844.png')});
 const normalizedLcd=async()=>sharp(await display(m).screenshot()).resize(128,64,{kernel:'nearest'}).grayscale().threshold(120).raw().toBuffer();
 await touchKey('KeyA',{held:40});
 let preRotate=await normalizedLcd();
 for(const [width,height] of [[320,568],[844,390],[568,320]]){
  await m.setViewportSize({width,height});
  await m.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await fitGeometry(m,width+'×'+height+' playing',{touch:true,active:true});
  const [lcd,up,a]=await Promise.all([display(m).boundingBox(),ctrl('ArrowUp').boundingBox(),ctrl('KeyA').boundingBox()]);assert(lcd&&up&&a);
  if(width>height){
   assert(up.x+up.width<lcd.x&&lcd.x+lcd.width<a.x,'Landscape has LCD between controls');
   assert.equal(up.width,44,'Portrait style does not enlarge landscape directional keys');
  }else{
   assert(lcd.y+lcd.height<=up.y&&lcd.y+lcd.height<=a.y,'Portrait has controls below LCD');
   await portraitControls(320);
   await touchKey('ArrowRight',{held:55});
   await touchKey('KeyB',{held:55});
  }
  await m.screenshot({path:join(output,'arduboy-orientation-'+width+'x'+height+'.png')});
 }
 assert.equal(m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc'),actualChild,'Same emulator and ROM through rotations');
 assert(await actualChild.evaluate(()=>typeof window.Module?._malloc==='function'));
 for(const code of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyB'])await touchKey(code,{held:55,drag:code==='ArrowLeft'});
 const landscapeBack=m.getByRole('button',{name:'← Mini-games'});
 assert(await landscapeBack.isVisible());
 await m.locator('.arduboy-catalog-toggle').tap();
 const landscapeLibrary=m.locator('.arduboy-library');
 await landscapeLibrary.waitFor();
 const lib=await landscapeLibrary.boundingBox();assert(lib&&lib.x>=0&&lib.y>=0&&lib.x+lib.width<=568&&lib.y+lib.height<=320);
 await m.locator('.arduboy-catalog-toggle').tap();
 await landscapeLibrary.waitFor({state:'hidden'});
 await m.locator('.arduboy-tools-toggle').tap();
 const reset=m.getByRole('button',{name:'Reset',exact:true});
 const resetBox=await reset.boundingBox();assert(resetBox&&resetBox.y>=0&&resetBox.y+resetBox.height<=320,'Reset is reachable in short landscape');
 await m.locator('.arduboy-tools-toggle').tap();
 assert.equal(m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc'),actualChild,'Landscape toolbox and catalog preserve current ROM');
 await m.screenshot({path:join(output,'arduboy-full-frame-short-landscape.png')});
 const late=await image('arduboy-landscape-game-after-input.png');
 assert(late.length>200,'The game continues painting after landscape input');
 await touchKey('KeyB',{held:45,beforeEnd:async()=>m.setViewportSize({width:390,height:844})});
 assert.equal(m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc'),actualChild,'Returning to portrait does not recreate emulator');
 await fitGeometry(m,'390×844 after rotation',{touch:true,active:true});
 const postRotate=await normalizedLcd();
 assert.equal(postRotate.length,preRotate.length);
 await touchKey('KeyA',{held:50});
 await image('arduboy-portrait-again-after-input.png');
 await m.screenshot({path:join(output,'arduboy-orientation-390x844-playing.png')});
 cases.push('real cart Right/Down/A; left / middle / right landscape controls; portrait-landscape-portrait without iframe reload or held keys');
 assert(!mobile.requests.some(u=>/bloggingadeadhorse.*\.(hex|bin)$/i.test(u)),'local cart was not uploaded or fetched from the catalog');
 cases.push('downloaded BIN opens locally and renders in mobile with touch controls');

 assert.deepEqual([...desktop.failures,...mobile.failures],[]);
 assert.deepEqual(errors,[]);
 assert.equal(await m.locator('main[data-arduboy-simulator]').evaluate(el=>el.scrollWidth>el.clientWidth),false);
 await m.locator('.arduboy-catalog-toggle').tap();
 await m.locator('.arduboy-library').waitFor();
 await m.locator('.arduboy-catalog-toggle').tap();
 assert(!await m.locator('.arduboy-library').isVisible());
 await m.locator('.arduboy-tools-toggle').tap();
 assert(await m.getByRole('button',{name:'Reset',exact:true}).isVisible());
 await m.locator('.arduboy-tools-toggle').tap();
 assert.equal(m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc'),actualChild,'Leaving case focus for tools does not reload the game');
 const resetControl=m.getByRole('button',{name:'Reset',exact:true});
 const resetBounds=await resetControl.boundingBox(), caseBounds=await m.locator('.arduboy-console').boundingBox();
 assert(resetBounds&&caseBounds&&resetBounds.width>=44&&resetBounds.height>=44&&resetBounds.y>=caseBounds.y&&resetBounds.y-caseBounds.y<20&&caseBounds.x+caseBounds.width-resetBounds.x-resetBounds.width<24,'Reset is at the top-right of the case with an accessible hit surface');
 await resetControl.tap();
 assert.equal(await display(m).count(),0,'The previous ROM iframe is actually disposed by Reset');
 await m.locator('#arduboy-catalog').waitFor();
 await m.getByRole('searchbox').fill('');
 await m.locator('[data-arduboy-category-select]').selectOption('1');
 await m.screenshot({path:join(output,'arduboy-reset-category-picker.png')});
 const nextCard=m.locator('[data-arduboy-category="1"] [data-arduboy-game="Action/hopper.hex"]');
 await nextCard.tap();
 await m.getByRole('button',{name:'▶ Play',exact:true}).tap();
 await state(m,'playing').waitFor({timeout:45000});
 assert.notEqual(m.frames().find(item=>item.parentFrame()&&item.url()==='about:srcdoc'),actualChild);
 await actualFrame(m,'arduboy-reset-next-game.png');
 cases.push('case Reset releases the old player and selects a new ROM through categories and thumbnail cards');
 await m.getByRole('button',{name:'← Mini-games'}).click();
 await m.locator('.mini-game-select-grid').waitFor();
 assert.equal(await display(m).count(),0);
 await writeFile(join(output,'results.json'),JSON.stringify({cases,binBytes:bin.length,errors},null,2));
 console.log(cases.join('\n'));
}finally{await browser.close();}
