import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/star-peg-solitaire/core.wasm');
const source=await readFile('public/arcade/star-peg-solitaire/SOURCE.txt');
const buildNotice=await readFile('public/arcade/star-peg-solitaire/BUILD.txt');
const license=await readFile('public/arcade/star-peg-solitaire/COPYING.txt');
const root='/math-rogue/',out=process.env.STAR_PEG_PROOF;
if(out)await mkdir(out,{recursive:true});
const p=resolve('src/mini-games/after-school-rush/pocket/star-peg-solitaire/StarPegSolitaire.tsx');
const visual=resolve('src/mini-games/after-school-rush/pocket/star-peg-solitaire/pegVisual.ts');
const contents=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {StarPegSolitaire} from "+JSON.stringify(p)+";",
 "import {pegKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!pegKanaComplete())throw Error('Incomplete Star Peg Solitaire LCD kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={ready:0,wins:[],scores:[],back:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[tint,setTint]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<div className='fixture'><button id='lang' onClick={()=>setLang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Lang</button><button id='tint' onClick={()=>setTint(v=>v==='original'?'pocket':'original')}>Color</button><button id='pause' onClick={()=>setPause(v=>!v)}>Pause</button></div>",
 "<StarPegSolitaire languageMode={lang} palette={tint} paused={paused} embedded={demo} onBack={()=>window.check.back++} onPlayable={()=>window.check.ready++} onScore={v=>window.check.scores.push(v)} onTrialEnd={demo?(v=>window.check.wins.push(v)):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const built=await build({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/go-home-fixture-bundle',
 write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=built.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/star-peg-solitaire/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/star-peg-solitaire/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
 if(p===root+'arcade/star-peg-solitaire/SOURCE.txt'){res.setHeader('content-type','text/plain');return res.end(source);}
 if(p===root+'arcade/star-peg-solitaire/BUILD.txt'){res.setHeader('content-type','text/plain');return res.end(buildNotice);}
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;left:2px;top:2px;opacity:.01;z-index:9}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root;
const key='learning-rogue:star-peg-solitaire:v1';
try{
 for(const [width,height,trial,touch] of [[1280,800,false,false],[390,844,true,true],[568,320,true,true],[320,568,true,true],[844,390,true,true]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const resp=page.waitForResponse(x=>x.url().endsWith('/arcade/star-peg-solitaire/core.wasm')&&x.ok());
  await page.goto(address+(trial?'?trial=1':''));
  await resp;
  const unit=page.locator('.star-peg-solitaire'),control=m=>unit.locator('[data-peg-control="'+m+'"]');
  const attr=key=>unit.getAttribute('data-peg-'+key);
  const wait=async (name,value)=>page.waitForFunction(([n,v])=>document.querySelector('.star-peg-solitaire')?.getAttribute('data-peg-'+n)===String(v),[name,value]);
  const lcd=unit.locator('canvas'),snap=()=>lcd.evaluate(c=>c.toDataURL());
  await wait('phase',trial?2:0);
  const start=await attr('board');
  const locs=await unit.locator('[data-peg-control]').evaluateAll(elements=>elements.map(el=>{
   const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   return [b.width,b.height,x,y,document.elementFromPoint(x,y)===el];
  }));
  assert(locs.every(([w,h,x,y,hit])=>w>=44&&h>=44&&x>0&&x<width&&y>0&&y<height&&hit),'visible and hittable controls '+JSON.stringify(locs));
  const lcdBox=await lcd.boundingBox();
  assert(Math.abs(lcdBox.width/lcdBox.height-2)<.035&&lcdBox.width>150&&lcdBox.y>=0&&lcdBox.y+lcdBox.height<height);
  if(touch&&width>height)assert(Math.abs(lcdBox.x+lcdBox.width/2-width/2)<4,'landscape LCD remains centred');
  const pcm=await snap();
  if(out)await page.screenshot({path:join(out,width+'-'+height+'-kana.png')});
  await page.locator('#tint').click({force:true});
  await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,pcm);
  const tinted=await snap();
  await page.locator('#lang').click({force:true});
  await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,tinted);
  assert.equal(await attr('board'),start,'language and color do not mutate a puzzle');
  const steps=[[-1,0,1],[1,0,2],[0,-1,4],[0,1,8]];
  const inputs={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  if(!trial){
   for(const [name,data] of [['COPYING.txt',license],['SOURCE.txt',source],['BUILD.txt',buildNotice]]){
    const anchor=unit.locator('footer a[href$="/math-rogue/arcade/star-peg-solitaire/'+name+'"]');
    assert.equal(await anchor.count(),1);
    assert.deepEqual(await (await ctx.request.get(await anchor.getAttribute('href'))).body(),data);
   }
   await unit.locator('footer').getByText('Frank van de Ven',{exact:true}).waitFor();
   await control(16).click();await wait('phase',1);
   if(out)await page.screenshot({path:join(out,'desktop-rules.png')});
   await control(32).click();await wait('phase',2);
  }
  const initial=await attr('board');
  const press=async (n)=>touch?control(n).tap():page.keyboard.press(inputs[n]);
  await unit.focus();
  const to=async goal=>{
   const idx=Number(await attr('cursor')),board=(await attr('board')).split(',').map(Number);
   const q=[[idx,[]]],seen=new Set([idx]);
   while(q.length){
    const [i,p]=q.shift();
    if(i===goal){for(const [key,next] of p){await press(key);await wait('cursor',next);}return;}
    for(const [dx,dy,key] of steps){
     const x=i%7+dx,y=(i/7|0)+dy,n=x+y*7;
     if(x>=0&&x<7&&y>=0&&y<7&&!seen.has(n)&&board[n]!==2){seen.add(n);q.push([n,[...p,[key,n]]]);}
    }
   }
   assert.fail('target reachable');
  };
  const moves=trial?[[17,24,31],[38,31,24]]:[[26,25,24],[17,24,31],[38,31,24]];
  const jump=async (m,expected)=>{
   await to(m[0]);await press(16);await wait('selected',m[0]);
   await to(m[2]);await press(16);await wait('moves',expected);
  };
  await page.locator('#pause').click({force:true});await unit.focus();await page.keyboard.press('ArrowUp');
  assert.equal(await attr('cursor'),'24');
  await page.locator('#pause').click({force:true});await unit.focus();
  let cdp;
  if(touch){
   cdp=await ctx.newCDPSession(page);
   const box=await control(4).boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:7,x:box.x+box.width/2,y:box.y+box.height/2}]});
   await wait('cursor',17);await page.waitForTimeout(170);assert.equal(await attr('cursor'),'17');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await page.evaluate(()=>window.check.ready),0,'D-pad alone does not qualify trial');
  }else{
   await page.keyboard.down('ArrowUp');await wait('cursor',17);
   await page.waitForTimeout(150);assert.equal(await attr('cursor'),'17');
   await page.keyboard.up('ArrowUp');
   assert.equal(await page.evaluate(()=>window.check.ready),1);
  }
  await jump(moves[0],1);
  if(!trial){
   await jump(moves[1],2);
   await press(32);await wait('moves',1);await wait('cursor',moves[1][0]);
  }
  await press(32);await wait('moves',0);await wait('cursor',moves[0][0]);
  assert.equal(await attr('board'),initial,'undo restores the board and the original source-cell cursor');
  // Invalid orthogonal jump to an empty hole does not move, eat, or select a new peg.
  if(trial){
   await press(16);await wait('selected',17);await to(16);await press(16);
   assert.equal(await attr('board'),initial);assert.equal(await attr('selected'),'17');
  }
  for(const [n,move] of moves.entries())await jump(move,n+1);
  await wait('phase',3);await wait('pegs',1);
  assert.equal(await page.evaluate(()=>window.check.ready),1);
  assert.deepEqual(await page.evaluate(()=>window.check.wins),trial?[true]:[]);
  assert.equal(await page.evaluate(()=>window.check.scores.length),1);
  if(out)await page.screenshot({path:join(out,width+'-'+height+'-clear.png')});
  if(trial){
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
   await cdp.detach();
  }else{
   await wait('phase',2);await wait('stage',1);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'1');
   await unit.getByRole('button',{name:'Back',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.check.back),1);
   await page.reload();await wait('phase',0);
   await unit.focus();await page.keyboard.press('x');await wait('phase',2);await wait('stage',1);
  }
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS Star Peg Solitaire: five real Chromium viewports, centre target, held touch and keyboard no repeat, pick/jump and multi-undo, drawerless chassis, unique trial and full clear, save, language and clickable notices.');
}finally{
 await browser.close();await new Promise(r=>server.close(r));
}
