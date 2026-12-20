import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/ring-puzzle-pilot/core.wasm');
const source=await readFile('public/arcade/ring-puzzle-pilot/SOURCE.txt');
const license=await readFile('public/arcade/ring-puzzle-pilot/COPYING.txt');
const root='/math-rogue/',out=process.env.RING_PROOF;
if(out)await mkdir(out,{recursive:true});
const p=resolve('src/mini-games/after-school-rush/pocket/ring-puzzle/RingPuzzlePilot.tsx');
const visual=resolve('src/mini-games/after-school-rush/pocket/ring-puzzle/ringPuzzleVisual.ts');
const contents=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {RingPuzzlePilot} from "+JSON.stringify(p)+";",
 "import {ringKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!ringKanaComplete())throw Error('Incomplete ring LCD kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={ready:0,wins:[],scores:[],back:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[tint,setTint]=React.useState('original');return <>",
 "<div className='fixture'><button id='lang' onClick={()=>setLang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Lang</button><button id='tint' onClick={()=>setTint(v=>v==='original'?'pocket':'original')}>Color</button></div>",
 "<RingPuzzlePilot seed={799} languageMode={lang} palette={tint} embedded={demo} onBack={()=>window.check.back++} onPlayable={()=>window.check.ready++} onScore={v=>window.check.scores.push(v)} onTrialEnd={demo?(v=>window.check.wins.push(v)):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const built=await build({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/ring-fixture-bundle',
 write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=built.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/ring-puzzle-pilot/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/ring-puzzle-pilot/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
 if(p===root+'arcade/ring-puzzle-pilot/SOURCE.txt'){res.setHeader('content-type','text/plain');return res.end(source);}
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;left:2px;top:2px;opacity:.01;z-index:9}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root;
const key='learning-rogue:ring-puzzle:v1';
try{
 for(const [width,height,trial,touch] of [[1280,800,false,false],[390,844,true,true],[568,320,true,true],[320,568,true,true]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const resp=page.waitForResponse(x=>x.url().endsWith('/arcade/ring-puzzle-pilot/core.wasm')&&x.ok());
  await page.goto(address+(trial?'?trial=1':''));
  await resp;
  const unit=page.locator('.ring-puzzle-pilot'),control=m=>unit.locator('[data-ring-control="'+m+'"]');
  const attr=key=>unit.getAttribute('data-ring-'+key);
  const wait=async (name,value)=>page.waitForFunction(([n,v])=>document.querySelector('.ring-puzzle-pilot')?.getAttribute('data-ring-'+n)===String(v),[name,value]);
  const lcd=unit.locator('canvas');
  const snap=()=>lcd.evaluate(c=>c.toDataURL());
  await wait('phase',trial?2:0);
  const startBoard=await attr('board');
  const locs=await unit.locator('[data-ring-control]').evaluateAll(elements=>elements.map(el=>{
   const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   return [b.width,b.height,x,y,document.elementFromPoint(x,y)===el];
  }));
  assert(locs.every(([w,h,x,y,hit])=>w>=44&&h>=44&&x>0&&x<width&&y>0&&y<height&&hit),'controls must be real visible hits '+JSON.stringify(locs));
  const lcdRect=await lcd.boundingBox();
  assert(Math.abs(lcdRect.width/lcdRect.height-2)<0.035&&lcdRect.width>150,'native LCD fit '+JSON.stringify(lcdRect));
  const initial=await snap();
  if(out)await page.screenshot({path:join(out,width+'-'+height+'-kana.png')});
  await page.locator('#tint').click({force:true});await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,initial);
  const color=await snap();
  await page.locator('#lang').click({force:true});await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,color);
  assert.equal(await attr('board'),startBoard,'appearance cannot change the board');
  if(!trial){
   assert((await unit.locator('footer a').first().getAttribute('href')).endsWith('/math-rogue/arcade/ring-puzzle-pilot/COPYING.txt'));
   assert.deepEqual(await (await ctx.request.get(address+'arcade/ring-puzzle-pilot/COPYING.txt')).body(),license);
   assert.deepEqual(await (await ctx.request.get(address+'arcade/ring-puzzle-pilot/SOURCE.txt')).body(),source);
   await unit.focus();await page.keyboard.press('z');await wait('phase',1);await page.keyboard.press('z');await wait('phase',2);
   const scramble=await attr('board');
   await page.keyboard.down('x');await wait('mode',2);
   await page.keyboard.press('ArrowRight');assert.equal(await attr('board'),scramble);
   await page.keyboard.up('x');await wait('mode',0);
   await page.keyboard.down('z');await wait('mode',1);
   await page.keyboard.press('ArrowLeft');await wait('phase',3);await page.keyboard.up('z');
   assert.equal(await attr('unlocked'),'2');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'2');
   await page.keyboard.press('z');await wait('phase',2);await wait('stage',1);
   await unit.getByRole('button',{name:'Back',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.check.back),1);
  }else{
   const cdp=await ctx.newCDPSession(page);const point=async (m,id)=>{
    const b=await control(m).boundingBox();return{x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2),id};
   };
   const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',[await point(32,7)]);await wait('mode',2);
   assert.equal(await attr('board'),startBoard);await send('touchEnd',[]);await wait('mode',0);
   await control(2).tap();await wait('x',1);
   await send('touchStart',[await point(16,2)]);await wait('mode',1);
   await send('touchStart',[await point(16,2),await point(4,3)]);await wait('moves',1);
   await send('touchEnd',[]);await wait('mode',0);
   await send('touchStart',[await point(16,4)]);await wait('mode',1);
   await send('touchStart',[await point(1,5),await point(16,4)]);await wait('phase',3);
   await send('touchEnd',[]);
   assert.equal(await attr('moves'),'2');assert.equal(await attr('outcome'),'1');
   assert.deepEqual(await page.evaluate(()=>window.check.wins),[true]);
   assert.equal(await page.evaluate(()=>window.check.scores.length),1);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
   if(out)await page.screenshot({path:join(out,width+'-'+height+'-clear.png')});
  }
  assert.equal(await page.evaluate(()=>window.check.ready),1);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('Ring Puzzle: real WASM; four viewports; desktop keyboard; multiple concurrent touch contacts; default kana vs English, palette, full unlock, once-only trial, release previews and source notices');
}finally{
 await browser.close();await new Promise(r=>server.close(r));
}
