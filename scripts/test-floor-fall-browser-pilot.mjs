import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/floor-fall-pilot/core.wasm');
const source=await readFile('public/arcade/floor-fall-pilot/SOURCE.txt');
const license=await readFile('public/arcade/floor-fall-pilot/LICENSE.txt');
const root='/math-rogue/',out=process.env.FLOOR_PROOF;
if(out)await mkdir(out,{recursive:true});
const p=resolve('src/mini-games/after-school-rush/pocket/floor-fall/FloorFallPilot.tsx');
const visual=resolve('src/mini-games/after-school-rush/pocket/floor-fall/floorFallVisual.ts');
const contents=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {FloorFallPilot} from "+JSON.stringify(p)+";",
 "import {floorKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!floorKanaComplete())throw Error('Incomplete FloorFall LCD kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={ready:0,wins:[],scores:[],back:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[tint,setTint]=React.useState('original'),[paused,setPause]=React.useState(false),[vol,setVolume]=React.useState(1);return <>",
 "<div className='fixture'><button id='lang' onClick={()=>setLang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Lang</button><button id='tint' onClick={()=>setTint(v=>v==='original'?'pocket':'original')}>Color</button><button id='pause' onClick={()=>setPause(v=>!v)}>Pause</button><button id='sfx' onClick={()=>setVolume(v=>v===0?1:0)}>SFX</button></div>",
 "<FloorFallPilot languageMode={lang} palette={tint} paused={paused} getSfxLevel={()=>vol} embedded={demo} onBack={()=>window.check.back++} onPlayable={()=>window.check.ready++} onScore={v=>window.check.scores.push(v)} onTrialEnd={demo?(v=>window.check.wins.push(v)):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const built=await build({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/floor-fixture-bundle',
 write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=built.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/floor-fall-pilot/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/floor-fall-pilot/LICENSE.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
 if(p===root+'arcade/floor-fall-pilot/SOURCE.txt'){res.setHeader('content-type','text/plain');return res.end(source);}
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;left:2px;top:2px;opacity:.01;z-index:9}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root;
const key='learning-rogue:floor-fall:v1';
try{
 for(const [width,height,trial,touch,lose] of [
  [1280,800,false,false,false],[390,844,true,true,false],
  [568,320,true,true,false],[320,568,true,true,true],[844,390,true,true,true]
 ]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];
  await page.addInitScript(()=>{
   window.cues=0;
   const create=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.cues++;return create.call(this,...args);};
  });
  page.on('pageerror',err=>errors.push(err.message));
  const resp=page.waitForResponse(x=>x.url().endsWith('/arcade/floor-fall-pilot/core.wasm')&&x.ok());
  await page.goto(address+(trial?'?trial=1':''));
  await resp;
  const unit=page.locator('.floor-fall-pilot'),control=m=>unit.locator('[data-floor-control="'+m+'"]');
  const attr=key=>unit.getAttribute('data-floor-'+key);
  const wait=async (name,value)=>page.waitForFunction(([n,v])=>document.querySelector('.floor-fall-pilot')?.getAttribute('data-floor-'+n)===String(v),[name,value]);
  const lcd=unit.locator('canvas'), snap=()=>lcd.evaluate(c=>c.toDataURL());
  await wait('phase',trial?2:0);
  const startBoard=await attr('board');
  const locs=await unit.locator('[data-floor-control]').evaluateAll(elements=>elements.map(el=>{
   const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   return [b.width,b.height,x,y,document.elementFromPoint(x,y)===el];
  }));
  assert(locs.every(([w,h,x,y,hit])=>w>=44&&h>=44&&x>0&&x<width&&y>0&&y<height&&hit),'visible and hittable controls '+JSON.stringify(locs));
  const lcdRect=await lcd.boundingBox();
  assert(Math.abs(lcdRect.width/lcdRect.height-2)<.035&&lcdRect.width>150&&lcdRect.y>=0&&lcdRect.y+lcdRect.height<height);
  if(touch&&width>height)assert(Math.abs(lcdRect.x+lcdRect.width/2-width/2)<4,'landscape centred LCD');
  const initial=await snap();
  if(out)await page.screenshot({path:join(out,width+'-'+height+'-kana.png')});
  await page.locator('#tint').click({force:true});await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,initial);
  const color=await snap();
  await page.locator('#lang').click({force:true});await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,color);
  assert.equal(await attr('board'),startBoard);
  if(!trial){
   for(const name of ['LICENSE.txt','SOURCE.txt','BUILD.txt'])assert.equal(await unit.locator('footer a[href$="/math-rogue/arcade/floor-fall-pilot/'+name+'"]').count(),1,'local clickable '+name);
   assert.deepEqual(await (await ctx.request.get(address+'arcade/floor-fall-pilot/LICENSE.txt')).body(),license);
   assert.deepEqual(await (await ctx.request.get(address+'arcade/floor-fall-pilot/SOURCE.txt')).body(),source);
   await control(16).click();await wait('phase',1);
   await unit.focus();await page.keyboard.press('z');await wait('phase',2);
   const board=await attr('board');
   await page.locator('#pause').click({force:true});await unit.focus();await page.keyboard.press('ArrowRight');
   assert.equal(await attr('moves'),'0');assert.equal(await attr('board'),board);
   await page.locator('#pause').click({force:true});await page.locator('#sfx').click({force:true});await unit.focus();
   const cuesBefore=await page.evaluate(()=>window.cues);
   await page.keyboard.down('ArrowRight');await wait('moves',1);
   await page.waitForTimeout(160);assert.equal(await attr('moves'),'1');
   await page.keyboard.up('ArrowRight');assert.equal(await page.evaluate(()=>window.cues),cuesBefore,'live zero SFX level mutes FloorFall tones');
   await page.locator('#sfx').click({force:true});await unit.focus();
   for(const [i,key] of ['ArrowRight','ArrowRight','ArrowDown','ArrowLeft'].entries()){
    await page.keyboard.press(key);await wait('moves',i+2);
   }
   await wait('phase',3);
   assert.equal(await attr('lit'),'2');
   assert.equal(await attr('unlocked'),'2');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),'2');
   await page.waitForFunction(()=>window.cues>=6);
   if(out)await page.screenshot({path:join(out,'desktop-full-clear.png')});
   await page.keyboard.press('z');await wait('phase',2);await wait('stage',1);
   assert.equal(await page.evaluate(()=>window.check.ready),1);
   await unit.getByRole('button',{name:'Back',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.check.back),1);
   await page.reload();await wait('phase',0);
   assert.equal(await attr('unlocked'),'2');
  }else{
   const tap=async (dir,count)=>{await control(dir).tap();await wait('moves',count);};
   if(lose){
    await tap(2,1);await wait('lit',1);
    await tap(1,2);await tap(2,3);await wait('lit',0);
    await tap(2,4);await tap(1,5);
    assert.equal((await attr('board')).split(',')[12],'0','leaving the fragile bridge uses its last pip');
    await tap(2,6);await wait('phase',4);
   }else{
    await tap(2,1);await wait('lit',1);await tap(2,2);await tap(2,3);await wait('phase',3);
    assert.equal(await attr('lit'),'2');
   }
   assert.deepEqual(await page.evaluate(()=>window.check.wins),[!lose]);
   assert.equal(await page.evaluate(()=>window.check.scores.length),lose?0:1);
   assert.equal(await page.evaluate(()=>window.check.ready),1);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
   await page.waitForFunction(()=>window.cues>=3);
   if(out)await page.screenshot({path:join(out,width+'-'+height+(lose?'-fall':'-clear')+'.png')});
  }
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS FloorFall actual WASM: 5 viewports, desktop A/keyboard, held-input, pause, touchscreen win/fall, kana and colors, local full unlock, independent trial and real Web Audio.');
}finally{
 await browser.close();await new Promise(r=>server.close(r));
}
