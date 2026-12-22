import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {junctionDriver,junctionKeys,junctionThumbRecipe,charts,trialMoves} from './fixtures/constellation-junction-rush-driver.mjs';

const output=process.env.JUNCTION_PROOF_OUTPUT;
if(output)await mkdir(output,{recursive:true});
const cache=await mkdtemp(join(tmpdir(),'junction-browser-'));
const server=await createServer({configFile:false,css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},cacheDir:cache,logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'junction-browser-proof',
 configureServer(v){v.middlewares.use('/junction-proof',async(_,res)=>{
  res.setHeader('content-type','text/html');
  res.end(await v.transformIndexHtml('/junction-proof','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/constellation-junction-browser.tsx"></script></html>'));
 });}}]});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server','--autoplay-policy=no-user-gesture-required']});
const url='http://127.0.0.1:'+server.httpServer.address().port+'/junction-proof';
const save='learning-rogue:constellation-junction:v1',sfx='learning-rogue:constellation-junction:sfx';
const proof=p=>p.evaluate(()=>window.__junctionProof),storage=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const tones=p=>p.evaluate(()=>window.__junctionPulses);
const empty={played:0,won:[],points:0,master:1};
async function boot(context,mode,lang='JAPANESE',touch=false,palette='pocket'){
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const start=OscillatorNode.prototype.start;window.__junctionPulses=0;
  OscillatorNode.prototype.start=function(...args){window.__junctionPulses++;return start.apply(this,args);};
 });
 await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+350));
 await p.goto(url+'?mode='+mode+'&lang='+lang+'&palette='+palette,{waitUntil:'domcontentloaded',timeout:80_000});
 const advance= ms=>p.clock.runFor(ms),g=junctionDriver(p,{advance,touch});
 for(let i=0;i<300;i++){
  if(await g.shell.count()&&await g.shell.getAttribute('data-junction-scene'))break;
  await advance(25);await new Promise(r=>setTimeout(r,9));
 }
 assert(await g.shell.getAttribute('data-junction-scene'),'the actual WASM cabinet is mounted');
 assert.equal(await g.shell.locator('canvas').getAttribute('width'),'128');
 assert.equal(await g.shell.locator('canvas').getAttribute('height'),'64');
 await g.shell.focus();
 return {p,g,errors};
}
async function hitTests(g){
 const hit=await g.shell.locator('.arduboy-control').evaluateAll(b=>b.map(el=>{
  const r=el.getBoundingClientRect(),a=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {w:r.width,h:r.height,hit:a===el||el.contains(a)};
 }));
 assert.equal(hit.length,6);assert(hit.every(a=>a.w>=44&&a.h>=44&&a.hit),JSON.stringify(hit));
}
try{
 const keyboard=await browser.newContext({viewport:{width:1280,height:800}});
 if(process.env.JUNCTION_THUMB_ONLY!=='1'){
  {
   const {p,g,errors}=await boot(keyboard,'normal');await hitTests(g);
   const result=await g.solve();assert.equal(result.lights,3);assert.equal(result.placed,3);
   assert.deepEqual(await proof(p),{played:1,won:[true],points:2,master:1});assert.equal(await storage(p,save),null);assert.deepEqual(errors,[]);await p.close();
   console.log('Keyboard: natural trial connects both physical stars.');
  }
  {
   const touch=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const {p,g,errors}=await boot(touch,'normal','HIRAGANA',true,'original');await hitTests(g);
   const f=await g.attach(trialMoves[0],520);assert.equal(f.placed,1,'true held touch can attach only once');assert.equal(f.links,3);
   const result=await g.solve(trialMoves.slice(1),320);assert.equal(result.lights,3);
   assert.deepEqual(await proof(p),{played:1,won:[true],points:2,master:1});assert.deepEqual(errors,[]);
   if(output)await p.screenshot({path:join(output,'junction-touch-portrait.png')});await touch.close();
   console.log('Held portrait touch and monochrome finish a real short game once.');
  }
  {
   const {p,g}=await boot(keyboard,'normal');await g.press(16);
   assert.equal(await g.n('phase'),2);assert.equal(await g.n('report'),8);assert.equal(await g.n('placed'),1);assert.equal(await g.n('lights'),0);
   assert.deepEqual(await proof(p),{...empty,won:[false]});await p.close();
   console.log('A legal straight tile is not a double and dead-ends without credit.');
  }
  {
   const {p,g}=await boot(keyboard,'normal');
   await g.attach(trialMoves[0]);const branch=await g.attrs();assert.equal(branch.placed,1);assert.equal(branch.links,3);
   const blocked=await g.attach([3,3,0,0]);assert.equal(blocked.report,2);assert.deepEqual(blocked.board,branch.board);
   const wrong=await g.attach([3,3,3,3]);assert.equal(wrong.report,3);assert.deepEqual(wrong.board,branch.board);
   const one=await g.attach(trialMoves[1]);assert.equal(one.lights,1);assert.equal(one.phase,0);
   const backwards=await g.attach([3,3,1,1]);assert.equal(backwards.report,1);assert.equal(backwards.lights,1);
   assert.deepEqual(await proof(p),empty);await g.attach(trialMoves[2]);assert.equal(await g.n('phase'),1);await p.close();
   console.log('Collision, wrong terminal, only one star, and an unflipped matching tile all fail to unlock.');
  }
  {
   const {p,g}=await boot(keyboard,'normal');await g.attach(trialMoves[0]);await g.attach(trialMoves[1]);await g.step(12200);
   assert.equal(await g.n('left'),-1);assert.equal(await g.n('phase'),3);assert.equal(await g.n('cut'),1);assert.equal(await g.n('count'),1);
   assert.deepEqual(await proof(p),empty);await p.close();
   console.log('One real branch is still a loss to the 12-second ordinary host, not a native unlock.');
  }
  {
   const {p,g,errors}=await boot(keyboard,'jikkuri');await g.step(39500);
   assert.equal(await g.n('left'),-1);assert.equal(await g.n('phase'),0);assert.equal(await g.n('cut'),0);
   assert.deepEqual(await proof(p),empty);await g.solve();assert.deepEqual((await proof(p)).won,[true]);
   assert.equal(await storage(p,save),null);assert.deepEqual(errors,[]);await p.close();
   console.log('Jikkuri stays exactly untimed and can genuinely win after 39.5 seconds.');
  }
  {
   const {p,g,errors}=await boot(keyboard,'full','ENGLISH');assert.equal(await g.n('scene'),'title');
   await g.press(16);await g.reach(f=>f.scene==='routes');await g.press(16);await g.reach(f=>f.scene==='field');
   await g.solve(charts[0]);assert.equal(await tones(p)>0,true);assert.equal(JSON.parse(await storage(p,save)).open,2);assert.equal(JSON.parse(await storage(p,save)).records[0],3);
   const mute=g.shell.getByRole('button',{name:'Game sound'}),r=await mute.boundingBox();assert(r);
   await p.mouse.click(r.x+r.width/2,r.y+r.height/2);assert.equal(await mute.getAttribute('aria-pressed'),'false');await g.shell.focus();
   let n=await tones(p);await g.press(16);await g.reach(f=>f.scene==='field'&&f.stage===1);await g.press(8);assert.equal(await tones(p),n);
   await p.mouse.click(r.x+r.width/2,r.y+r.height/2);await g.shell.focus();await p.evaluate(()=>{window.__junctionProof.master=0;});
   n=await tones(p);await g.press(8);assert.equal(await tones(p),n);await p.evaluate(()=>{window.__junctionProof.master=1;});
   await g.press(8);assert(await tones(p)>n);
   await p.mouse.click(r.x+r.width/2,r.y+r.height/2);assert.equal(await storage(p,sfx),'0');
   assert.deepEqual(errors,[]);await p.close();
   const next=await boot(keyboard,'full','ENGLISH');await next.g.press(16);await next.g.reach(f=>f.stage===1&&f.open===2);
   assert.equal(await next.g.shell.getByRole('button',{name:'Game sound'}).getAttribute('aria-pressed'),'false');await next.p.close();
   console.log('Full archive: contextual audio, independent master+mute, stage 2 and saved mute survive reload.');
  }
 }
 if(output){
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const {p,g,errors}=await boot(mobile,'jikkuri','HIRAGANA');
  const canvas=g.shell.locator('canvas'),before=await canvas.evaluate(c=>c.toDataURL());
  const keyBits=Object.fromEntries(Object.entries(junctionKeys).map(([bit,key])=>[key,Number(bit)]));
  for(const s of junctionThumbRecipe.input){const mask=s.keys.reduce((m,k)=>m|keyBits[k],0);await g.change(mask);await g.step(s.ms);await g.change(0);await g.step(s.after);}
  const state=await g.attrs();assert.equal(state.phase,0);assert.equal(state.count,1);assert.equal(state.placed,2);assert.equal(state.flipped,1);assert.equal(state.selected,1);
  assert.equal(state.lights,1);assert.equal(state.port>=0,true);assert.equal(state.links,2);assert.deepEqual(errors,[]);
  const raw=await canvas.evaluate(c=>c.toDataURL());assert.notEqual(raw,before);
  const file='lab--pocket-constellation-junction.webp';
  await sharp(Buffer.from(raw.split(',')[1],'base64')).resize(256,128,{kernel:'nearest'}).webp({quality:83,effort:4}).toFile(join(output,file));
  const bytes=await readFile(join(output,file));assert(bytes.length>1000&&bytes.length<15_000);
  console.log('RUSH_CAPTURED '+junctionThumbRecipe.id+' '+JSON.stringify({file,bytes:bytes.length,digest:createHash('sha256').update(bytes).digest('hex'),evidence:junctionThumbRecipe.evidence}));
  if(process.env.RUSH_CAPTURE_INLINE==='1')console.log('RUSH_WEBP '+junctionThumbRecipe.id+' '+bytes.toString('base64'));
  await p.screenshot({path:join(output,'junction-landscape.png')});await mobile.close();
 }
 await keyboard.close();
}finally{await browser.close();await server.close();await rm(cache,{recursive:true,force:true});}
