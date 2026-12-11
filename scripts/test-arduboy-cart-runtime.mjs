import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {buildArduboyCartBin} from '../src/mini-games/arduboy/arduboyCartBin.ts';
const root=process.env.ARDUBOY_RUNTIME_FIXTURE;
assert(root);
const [player,js,wasm,hex,fx,save]=await Promise.all(['player.html','ArdensPlayer.js','ArdensPlayer.wasm','game.hex','data.bin','save.bin'].map(p=>readFile(join(root,p))));
const cart=await buildArduboyCartBin({title:'Prince of Arabia',hexText:hex.toString(),fxData:fx,fxSave:save,
 titleBitmap:Uint8Array.from({length:1024},(_,i)=>(i % 128)<16?255:0)});
const routes={'/':['text/html',player],'/ArdensPlayer.js':['application/javascript',js],'/ArdensPlayer.wasm':['application/wasm',wasm]};
const server=createServer((request,response)=>{
 const resource=routes[request.url];
 if(!resource){response.writeHead(404).end();return;}
 response.writeHead(200,{'Content-Type':resource[0]}).end(resource[1]);
});
await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).on('error',reject));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const errors=[];
 async function page(){
  const context=await browser.newContext({viewport:{width:640,height:360}});
  await context.route('**/*', route => route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(origin,{waitUntil:'load'});
  await p.waitForFunction(()=>typeof Module?.ccall==='function'&&typeof Module?._malloc==='function'&&!!Module.HEAPU8&&Module.calledRun!==false);
  await p.locator('#canvas').click();
  return p;
 }
 async function add(p,name,bytes){
  const file=bytes.toString('base64');
  await p.evaluate(({file,name})=>{
    const b=Uint8Array.from(atob(file), x=>x.charCodeAt(0));
    const t=new DataTransfer();
    t.items.add(new File([b],name));
    Module.canvas.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:t}));
  },{file,name});
  await p.waitForTimeout(900);
 }
 async function digest(p){
  return createHash('sha256').update(await p.locator('#canvas').screenshot({timeout:4000})).digest('hex');
 }
 async function sample(p,n=5){
  const out=[];
  for(let i=0;i<n;i++){out.push(await digest(p));await p.waitForTimeout(180);}
  return out;
 }
 async function press(p,key){
  await p.keyboard.press(key,{delay:160});
  await p.waitForTimeout(360);
 }
 const direct=await page();
 const empty=await digest(direct);
 await add(direct,'game.hex',hex);
 await add(direct,'data.bin',fx);
 const oracle=await sample(direct,12);
 assert(oracle.some(x=>x!==empty),'The original FX program visibly renders in real runtime');
 await press(direct,'z');
 await press(direct,'ArrowDown');
 const originalInteraction=await sample(direct,12);
 const cartPage=await page();
 await add(cartPage,'single-game.bin',Buffer.from(cart));
 const boot=await digest(cartPage);
 assert.notEqual(boot,empty,'Full cart causes a visible boot result');
 const traces=[];
 let match;
 for(const sequence of [['ArrowRight','ArrowDown','z'],['ArrowLeft','ArrowUp','z'],['ArrowDown','z'],['ArrowUp','z']]){
   if(traces.length){await cartPage.reload();await cartPage.waitForFunction(()=>typeof Module?.ccall==='function'&&typeof Module?._malloc==='function'&&!!Module.HEAPU8);await cartPage.locator('#canvas').click();await add(cartPage,'single-game.bin',Buffer.from(cart));}
   for(const key of sequence) await press(cartPage,key);
   const output=await sample(cartPage,10);
   match=output.find(h=>h!==empty&&h!==boot&&oracle.includes(h));
   traces.push({sequence, frames:new Set(output).size, sample:output[0].slice(0,12), match:!!match});
   if(match)break;
 }
 console.log(JSON.stringify({boot:boot.slice(0,12),empty:empty.slice(0,12),oracle:[...new Set(oracle)].map(h=>h.slice(0,12)),traces,errors}));
 assert(match,'No matching screen between local cart launch and direct FX program');
 await press(cartPage,'z');
 await press(cartPage,'ArrowDown');
 const cartInteraction=await sample(cartPage,12);
 const changed=cartInteraction.find(h=>h!==match&&!oracle.includes(h)&&originalInteraction.includes(h));
 assert(changed,'No common changed screen after matching keyboard input');
 assert.deepEqual(errors,[]);
 console.log('PASS official pinned player: local .bin → boot-menu key input → same game and post-input screen as direct FX program.');
} finally {
 await browser?.close();
 await new Promise(resolve=>server.close(resolve));
}
