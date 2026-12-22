import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {wingDriver,wingThumbRecipe} from './fixtures/paperwing-rush-driver.mjs';

const output=process.env.WING_PROOF_OUTPUT;
if(output)await mkdir(output,{recursive:true});
const dir=await mkdtemp(join(tmpdir(),'paperwing-browser-'));
const dev=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:dir,logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'standalone-paperwing-proof',
 configureServer(vite){vite.middlewares.use('/paperwing-proof',async(_req,res)=>{res.setHeader('content-type','text/html');
 res.end(await vite.transformIndexHtml('/paperwing-proof','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/paperwing-browser.tsx"></script></html>'));});}}]});
await dev.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server','--autoplay-policy=no-user-gesture-required']});
const url='http://127.0.0.1:'+dev.httpServer.address().port+'/paperwing-proof';
const audioSpy=()=>{
 const start=OscillatorNode.prototype.start;
 window.__paperwingPulses=0;
 OscillatorNode.prototype.start=function(...args){window.__paperwingPulses++;return start.apply(this,args);};
};
async function boot(context,mode,lang='JAPANESE',touch=false){
 const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(audioSpy);
 // Keep the core animation on exact 30Hz via browser clock but send actual hardware-style events.
 await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+350));
 await p.goto(url+'?mode='+mode+'&lang='+lang,{waitUntil:'domcontentloaded',timeout:80_000});
 const advance=async ms=>{if(ms>0)await p.clock.runFor(ms);};
 const g=wingDriver(p,{advance,touch});
 for(let i=0;i<300;i++){
  if(await g.shell.count()&&await g.shell.getAttribute('data-wing-scene'))break;
  await p.clock.runFor(25);await new Promise(r=>setTimeout(r,9));
 }
 assert(await g.shell.getAttribute('data-wing-scene'),'mounted actual Paperwing core');
 assert.equal(await g.shell.locator('canvas').getAttribute('width'),'128');
 assert.equal(await g.shell.locator('canvas').getAttribute('height'),'64');
 await g.shell.focus();
 return {p,g,errors};
}
const baseSave='learning-rogue:paperwing-formation:v1',sfx='learning-rogue:paperwing-formation:sfx';
const proof=p=>p.evaluate(()=>window.__paperwingProof);
const bytes=p=>p.evaluate(k=>localStorage.getItem(k),baseSave);
const hitTests=async g=>{
 const boxes=await g.shell.locator('.arduboy-control').evaluateAll(buttons=>buttons.map(el=>{
  const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  return {width:r.width,height:r.height,hit:el===hit||el.contains(hit)};
 }));
 assert.equal(boxes.length,6);assert(boxes.every(b=>b.width>=44&&b.height>=44&&b.hit),JSON.stringify(boxes));
};
try{
 const keyboard=await browser.newContext({viewport:{width:1280,height:800}});
 if(process.env.WING_THUMB_ONLY!=='1'){
 {
  const {p,g,errors}=await boot(keyboard,'normal');await hitTests(g);
  await g.clear(2);
  const r=await proof(p);assert.deepEqual(r,{played:1,won:[true],points:290});
  assert.equal(await bytes(p),null);assert.deepEqual(errors,[]);
  await p.close();console.log('keyboard earns both actual arch photos');
 }
 {
  const touch=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  const {p,g,errors}=await boot(touch,'normal','HIRAGANA',true);await hitTests(g);
  await g.clear(2);assert.deepEqual((await proof(p)).won,[true]);assert.equal(await p.locator('.paperwing-reader').innerText(),'2つの わを くぐった！ 2/2');
  assert.deepEqual(errors,[]);
  if(output)await p.screenshot({path:join(output,'paperwing-touch-portrait.png')});
  await touch.close();console.log('portrait real held touch reaches both actual arches');
 }
 {
  const {p,g,errors}=await boot(keyboard,'normal');await g.guideBoth();
  await g.change(2);await g.step(750);await g.change(0);await g.step(10600);
  assert.equal(await g.n('progress'),0,'lead has not crossed a physical arch');
  await g.step(1300);const now=await g.attrs();assert.equal(now.cut,1);assert.equal(now.phase,3);
  const end=await proof(p);assert.deepEqual(end,{played:0,won:[],points:0});assert.deepEqual(errors,[]);
  await p.close();console.log('host 12 seconds rules out no physical lead transfer; never unlocks');
 }
 {
  const {p,g}=await boot(keyboard,'normal');await g.press(16);await g.aim();
  const lost=await g.cross(1);assert.equal(lost.progress,0);assert.equal(lost.stock,2);assert.equal(lost.lastFlags,1);assert.equal(lost.lastFit,1);
  assert.deepEqual((await proof(p)).won,[]);await p.close();console.log('one actual bird cannot fill both formation slots');
 }
 {
  const {p,g}=await boot(keyboard,'normal');await g.guideBoth();await g.aim();await g.reach(f=>f.steady===16);
  await g.press(32);assert.equal(await g.n('steady'),0);
  const lost=await g.cross(1);assert.equal(lost.progress,0);assert.equal(lost.stock,2);assert.equal(lost.lastLock,0);
  assert.deepEqual((await proof(p)).won,[]);await p.close();console.log('a completed formation breaks before arch and cannot bank credit');
 }
 {
  const {p,g,errors}=await boot(keyboard,'jikkuri');await g.step(43000);
  assert.equal(await g.n('left'),-1);assert.equal(await g.n('phase'),0);assert.equal(await g.n('cut'),0);
  await g.clear(2);assert.deepEqual((await proof(p)).won,[true]);assert.deepEqual(errors,[]);await p.close();
  console.log('Jikkuri has no timer after 43s and still ends natively on actual play');
 }
 {
  const {p,g,errors}=await boot(keyboard,'full','ENGLISH');assert.equal(await g.n('scene'),'title');
  await g.press(16);await g.reach(f=>f.scene==='routes');await g.press(16);await g.reach(f=>f.scene==='field');
  await g.clear(3);const save=JSON.parse(await bytes(p));assert.equal(save.open,2);assert(save.records[0]>0);
  const pulses=()=>p.evaluate(()=>window.__paperwingPulses);
  assert(await pulses()>0,'original contextual SFX is audible');
  const mute=g.shell.getByRole('button',{name:'Game sound'});const button=await mute.boundingBox();assert(button);await p.mouse.click(button.x+button.width/2,button.y+button.height/2);assert.equal(await g.shell.getByRole('button',{name:'Game sound'}).getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),sfx),'0');
  const before=await pulses();await g.press(16);await g.reach(f=>f.scene==='field'&&f.stage===1);await g.press(16);
  assert.equal(await pulses(),before,'local mute stops contextual audio');
  assert.deepEqual(errors,[]);await p.close();
  const reopened=await boot(keyboard,'full','ENGLISH');await reopened.g.press(16);
  assert.equal(await reopened.g.n('stage'),1);assert.equal(await reopened.g.n('open'),2);
  assert.equal(await reopened.g.shell.getByRole('button',{name:'Game sound'}).getAttribute('aria-pressed'),'false');
  await reopened.p.close();console.log('full three-arch course saves next course and mute across re-entry');
 }
 }
 if(output){
  const view=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const {p,g,errors}=await boot(view,'jikkuri','HIRAGANA');
  const original=await g.shell.locator('canvas').evaluate(c=>c.toDataURL());
  for(const s of wingThumbRecipe.input){
   const mask=s.keys.reduce((m,k)=>m|({z:16,x:32,ArrowRight:2,ArrowUp:4}[k]??0),0);await g.change(mask);
   if(s.until){await g.reach(f=>f.steady===16);}
   else await g.step(s.ms);
   await g.change(0);await g.step(s.after??36);
  }
  const frame=await g.attrs();
  assert.equal(frame.phase,0);assert.equal(frame.steady,16);assert.equal(frame.fit,3);assert(frame.vy<0);assert(frame.y>frame.archY*8);assert.equal(frame.progress,0);
  const raw=await g.shell.locator('canvas').evaluate(c=>c.toDataURL());
  assert.notEqual(raw,original);assert.deepEqual(errors,[]);
  const proof=await sharp(Buffer.from(raw.split(',')[1],'base64')).resize(256,128,{kernel:'nearest'}).webp({quality:83,effort:4}).toFile(join(output,'yard--pocket-paperwing-formation.webp'));
  const {readFile}=await import('node:fs/promises');const preview=await readFile(join(output,'yard--pocket-paperwing-formation.webp'));
  const record={file:'yard--pocket-paperwing-formation.webp',digest:createHash('sha256').update(preview).digest('hex'),bytes:proof.size,evidence:wingThumbRecipe.evidence};
  console.log('RUSH_CAPTURED '+wingThumbRecipe.id+' '+JSON.stringify(record));
  if(process.env.RUSH_CAPTURE_INLINE==='1')console.log('RUSH_WEBP '+wingThumbRecipe.id+' '+preview.toString('base64'));
  await p.screenshot({path:join(output,'paperwing-formation-landscape.png')});await view.close();
 }
 await keyboard.close();
}finally{await browser.close();await dev.close();await rm(dir,{recursive:true,force:true});}
