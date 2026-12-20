import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/go-home-specimen-lab/core.wasm');
const source=await readFile('public/arcade/go-home-specimen-lab/SOURCE.txt');
const buildNotice=await readFile('public/arcade/go-home-specimen-lab/BUILD.txt');
const license=await readFile('public/arcade/go-home-specimen-lab/COPYING.txt');
const root='/math-rogue/',out=process.env.GO_HOME_PROOF;
if(out)await mkdir(out,{recursive:true});
const p=resolve('src/mini-games/after-school-rush/pocket/go-home-specimen-lab/GoHomeSpecimenLab.tsx');
const visual=resolve('src/mini-games/after-school-rush/pocket/go-home-specimen-lab/goHomeVisual.ts');
const contents=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {GoHomeSpecimenLab} from "+JSON.stringify(p)+";",
 "import {goKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!goKanaComplete())throw Error('Incomplete Go Home LCD kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={ready:0,wins:[],scores:[],back:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[tint,setTint]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<div className='fixture'><button id='lang' onClick={()=>setLang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Lang</button><button id='tint' onClick={()=>setTint(v=>v==='original'?'pocket':'original')}>Color</button><button id='pause' onClick={()=>setPause(v=>!v)}>Pause</button></div>",
 "<GoHomeSpecimenLab languageMode={lang} palette={tint} paused={paused} embedded={demo} onBack={()=>window.check.back++} onPlayable={()=>window.check.ready++} onScore={v=>window.check.scores.push(v)} onTrialEnd={demo?(v=>window.check.wins.push(v)):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const built=await build({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/go-home-fixture-bundle',
 write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=built.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/go-home-specimen-lab/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/go-home-specimen-lab/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
 if(p===root+'arcade/go-home-specimen-lab/SOURCE.txt'){res.setHeader('content-type','text/plain');return res.end(source);}
 if(p===root+'arcade/go-home-specimen-lab/BUILD.txt'){res.setHeader('content-type','text/plain');return res.end(buildNotice);}
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;left:2px;top:2px;opacity:.01;z-index:9}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root;
const key='learning-rogue:go-home-specimen-lab:v1';
try{
 for(const [width,height,trial,touch] of [[1280,800,false,false],[390,844,true,true],[568,320,true,true],[320,568,true,true],[844,390,true,true]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const resp=page.waitForResponse(x=>x.url().endsWith('/arcade/go-home-specimen-lab/core.wasm')&&x.ok());
  await page.goto(address+(trial?'?trial=1':''));
  await resp;
  const unit=page.locator('.go-home-specimen-lab'),control=m=>unit.locator('[data-goh-control="'+m+'"]');
  const attr=key=>unit.getAttribute('data-goh-'+key);
  const wait=async (name,value)=>page.waitForFunction(([n,v])=>document.querySelector('.go-home-specimen-lab')?.getAttribute('data-goh-'+n)===String(v),[name,value]);
  const lcd=unit.locator('canvas'),snap=()=>lcd.evaluate(c=>c.toDataURL());
  await wait('phase',trial?1:0);
  const start=await attr('board');
  const locs=await unit.locator('[data-goh-control]').evaluateAll(elements=>elements.map(el=>{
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
  if(!trial){
   for(const [name,data] of [['COPYING.txt',license],['SOURCE.txt',source],['BUILD.txt',buildNotice]]){
    const anchor=unit.locator('footer a[href$="/math-rogue/arcade/go-home-specimen-lab/'+name+'"]');
    assert.equal(await anchor.count(),1);
    assert.deepEqual(await (await ctx.request.get(address+'arcade/go-home-specimen-lab/'+name)).body(),data);
   }
   assert(await unit.locator('footer').getByText('Frank van de Ven',{exact:true}).count());
   await control(16).click();await wait('phase',1);
   await page.locator('#pause').click({force:true});await unit.focus();await page.keyboard.press('ArrowLeft');
   assert.equal(await attr('moves'),'0');
   await page.locator('#pause').click({force:true});await unit.focus();
   await page.keyboard.down('ArrowLeft');await wait('moves',1);
   await page.waitForTimeout(160);assert.equal(await attr('moves'),'1');
   await page.keyboard.up('ArrowLeft');await page.keyboard.press('z');await wait('moves',0);
   assert.equal(await attr('board'),start);
   await page.keyboard.press('z');assert.equal(await attr('board'),start);
   await page.keyboard.press('ArrowLeft');await wait('moves',1);await page.keyboard.press('x');await wait('moves',0);
   assert.equal(await attr('board'),start);
   for(const [i,dir] of ['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].entries()){
    await page.keyboard.press(dir);await wait('moves',i+1);
   }
   await wait('phase',2);await wait('docks',3);
   if(out)await page.screenshot({path:join(out,'full-first-clear.png')});
   await wait('stage',1);await wait('phase',1);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),'1');
   assert.equal(await page.evaluate(()=>window.check.ready),1);
   assert.equal(await page.evaluate(()=>window.check.scores.length),1);
   await unit.getByRole('button',{name:'Back',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.check.back),1);
   await page.reload();await wait('phase',0);
   await unit.focus();await page.keyboard.press('x');await wait('phase',1);await wait('stage',1);
   await page.reload();await wait('phase',0);
   await control(16).click();await wait('phase',1);await wait('stage',0);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),'0','A starts from first board after resuming');
  }else{
   assert.equal(await page.evaluate(()=>window.check.ready),0,'an untouched trial is not qualified');
   const touchStep=async (dir,count)=>{await control(dir).tap();await wait('moves',count);};
   // A real held finger is one direction edge, no repeat.
   const cdp=await ctx.newCDPSession(page);
   const box=await control(1).boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:7,x:box.x+box.width/2,y:box.y+box.height/2}]});
   await wait('moves',1);assert.equal(await page.evaluate(()=>window.check.ready),1,'actual movement qualifies');const left=await attr('board');
   await page.waitForTimeout(180);assert.equal(await attr('board'),left);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await touchStep(4,2);await touchStep(16,1);assert.equal(await attr('board'),left);
   await control(16).tap();assert.equal(await attr('board'),left,'repeated A cannot roll back the previous turn');
   await touchStep(32,0);assert.equal(await attr('board'),start);
   for(const [i,bit] of [1,4,2,8].entries())await touchStep(bit,i+1);
   await wait('phase',2);await wait('docks',3);
   assert.equal(await page.evaluate(()=>window.check.ready),1);
   assert.deepEqual(await page.evaluate(()=>window.check.wins),[true]);
   assert.equal(await page.evaluate(()=>window.check.scores.length),1);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
   if(out)await page.screenshot({path:join(out,width+'-'+height+'-clear.png')});
   await cdp.detach();
  }
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS Go Home actual WASM: five viewports, centred LCD, precise D-pad/A/B, held touchscreen, single undo, actual trial+full clear, auto advance and resume, fresh start, kana and all local notices.');
}finally{
 await browser.close();await new Promise(r=>server.close(r));
}
