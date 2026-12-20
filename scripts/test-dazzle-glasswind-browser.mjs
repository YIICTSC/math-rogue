import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/dazzle-glasswind/core.wasm');
const source=await readFile('public/arcade/dazzle-glasswind/SOURCE.txt');
const buildNotice=await readFile('public/arcade/dazzle-glasswind/BUILD.txt');
const license=await readFile('public/arcade/dazzle-glasswind/COPYING.txt');
const root='/math-rogue/',out=process.env.DAZZLE_PROOF;
if(out)await mkdir(out,{recursive:true});
const p=resolve('src/mini-games/after-school-rush/pocket/dazzle-glasswind/DazzleGlasswind.tsx');
const visual=resolve('src/mini-games/after-school-rush/pocket/dazzle-glasswind/dazzleVisual.ts');
const contents=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {DazzleGlasswind} from "+JSON.stringify(p)+";",
 "import {dazzleKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!dazzleKanaComplete())throw Error('Incomplete Dazzle Dash LCD kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={ready:0,wins:[],scores:[],back:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[tint,setTint]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<div className='fixture'><button id='lang' onClick={()=>setLang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Lang</button><button id='tint' onClick={()=>setTint(v=>v==='original'?'pocket':'original')}>Color</button><button id='pause' onClick={()=>setPause(v=>!v)}>Pause</button></div>",
 "<DazzleGlasswind languageMode={lang} palette={tint} paused={paused} embedded={demo} onBack={()=>window.check.back++} onPlayable={()=>window.check.ready++} onScore={v=>window.check.scores.push(v)} onTrialEnd={demo?(v=>window.check.wins.push(v)):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const built=await build({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/go-home-fixture-bundle',
 write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=built.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/dazzle-glasswind/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/dazzle-glasswind/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
 if(p===root+'arcade/dazzle-glasswind/SOURCE.txt'){res.setHeader('content-type','text/plain');return res.end(source);}
 if(p===root+'arcade/dazzle-glasswind/BUILD.txt'){res.setHeader('content-type','text/plain');return res.end(buildNotice);}
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;left:2px;top:2px;opacity:.01;z-index:9}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root;
const key='learning-rogue:dazzle-glasswind:v1';
try{
 for(const [width,height,trial,touch] of [[1280,800,false,false],[390,844,true,true],[568,320,true,true],[320,568,true,true],[844,390,true,true]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.clock.install({time:new Date('2026-12-11T00:00:00Z')});
  const resp=page.waitForResponse(x=>x.url().endsWith('/arcade/dazzle-glasswind/core.wasm')&&x.ok());
  await page.goto(address+(trial?'?trial=1':''));
  await resp;
  const unit=page.locator('.dazzle-glasswind'),control=m=>unit.locator('[data-daz-control="'+m+'"]');
  const attr=key=>unit.getAttribute('data-daz-'+key);
  const wait=async (name,value)=>page.waitForFunction(([n,v])=>document.querySelector('.dazzle-glasswind')?.getAttribute('data-daz-'+n)===String(v),[name,value]);
  const lcd=unit.locator('canvas'),snap=()=>lcd.evaluate(c=>c.toDataURL());
  await wait('phase',trial?2:0);
  const stopAt=await page.evaluate(()=>Date.now()+40);await page.clock.pauseAt(stopAt);
  const locs=await unit.locator('[data-daz-control]').evaluateAll(elements=>elements.map(el=>{
   const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   return [b.width,b.height,x,y,document.elementFromPoint(x,y)===el];
  }));
  assert(locs.every(([w,h,x,y,hit])=>w>=44&&h>=44&&x>0&&x<width&&y>0&&y<height&&hit),'visible and hittable controls '+JSON.stringify(locs));
  const lcdBox=await lcd.boundingBox();
  assert(Math.abs(lcdBox.width/lcdBox.height-2)<.035&&lcdBox.width>150&&lcdBox.y>=0&&lcdBox.y+lcdBox.height<height);
  if(touch&&width>height)assert(Math.abs(lcdBox.x+lcdBox.width/2-width/2)<4,'landscape LCD remains centred');

  await page.locator('#pause').click({force:true});await page.clock.runFor(30);
  const pcm=await snap(),px=await attr('x');
  if(out)await page.screenshot({path:join(out,width+'-'+height+'-kana.png')});
  await page.locator('#tint').click({force:true});
  await page.clock.runFor(36);await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,pcm);
  const tinted=await snap();
  await page.locator('#lang').click({force:true});
  await page.clock.runFor(36);await page.waitForFunction(v=>document.querySelector('canvas').toDataURL()!==v,tinted);
  assert.equal(await attr('x'),px,'appearance changes do not advance or reset paused play');
  await page.locator('#pause').click({force:true});await unit.focus();
  assert.equal(await page.evaluate(()=>window.check.ready),0);
  if(!trial){
   for(const [name,data] of [['COPYING.txt',license],['SOURCE.txt',source],['BUILD.txt',buildNotice]]){
    const anchor=unit.locator('footer a[href$="/math-rogue/arcade/dazzle-glasswind/'+name+'"]');
    assert.equal(await anchor.count(),1);
    assert.deepEqual(await (await ctx.request.get(await anchor.getAttribute('href'))).body(),data);
   }
   await unit.locator('footer').getByText('Peter Brown',{exact:true}).waitFor();
   await page.keyboard.down('z');await page.clock.runFor(50);await page.keyboard.up('z');await page.clock.runFor(30);await wait('phase',2);
  }
  const cdp=touch?await ctx.newCDPSession(page):null;
  const buttons={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function hold(mask){
   const active=Object.keys(buttons).map(Number).filter(k=>mask&k);
   if(!cdp){
    for(const n of active)await page.keyboard.down(buttons[n]);
    return async()=>{for(const n of active.toReversed())await page.keyboard.up(buttons[n]);};
   }
   const coords=[];
   for(const n of active){
    const d=await control(n).boundingBox();assert(d,'a touch control is required');
    coords.push({id:n,x:d.x+d.width/2,y:d.y+d.height/2});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:coords});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const n=async a=>Number(await attr(a));
  const reach=async(fn,label,limit=400)=>{
   for(let i=0;i<limit;++i){if(await fn())return;await page.clock.runFor(8);}
   assert.fail(label+' never reached, x '+await n('x')+', y '+await n('y')+', phase '+await n('phase'));
  };
  const playAt=await n('ticks');
  const b=await hold(32);await reach(async()=>await n('phase')===3,'real B pause');await b();
  const frozen=await n('ticks');await page.clock.runFor(150);
  assert.equal(await n('ticks'),frozen);
  assert.equal(await page.evaluate(()=>window.check.ready),0,'pause does not count as play');
  const unpause=await hold(32);await reach(async()=>await n('phase')===2,'B resumes');await unpause();
  await page.clock.runFor(24);await unit.focus();

  const releaseRun=await hold(2);
  await reach(async()=>await n('x')>=(trial?85:89),'run towards the gap');
  assert.equal(await page.evaluate(()=>window.check.ready),1);
  const beforeJump=await n('ticks');
  await releaseRun();
  const releaseJump=await hold(18);
  await reach(async()=>await n('ticks')>=beforeJump+17,'held jump spans asymmetric pit');
  assert(await n('y')<73,'held jump raises the actor beyond a tap');
  if(out)await unit.screenshot({path:join(out,width+'-'+height+'-jump.png')});
  await releaseJump();
  const finish=await hold(2);await reach(async()=>await n('phase')===4,'open exit');
  await finish();assert.equal(await n('keys'),await n('required'));
  assert.deepEqual(await page.evaluate(()=>window.check.wins),trial?[true]:[]);
  assert.equal(await page.evaluate(()=>window.check.scores.length),1);
  if(out)await unit.screenshot({path:join(out,width+'-'+height+'-clear.png')});
  if(!trial){
   const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:dazzle-glasswind-records:v1')||'{}'));
   assert.equal(record[0],await n('finish'));
   await reach(async()=>await n('stage')===1&&await n('phase')===2,'next original course');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'1');
   await unit.getByRole('button',{name:'Back',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.check.back),1);
   await page.reload({waitUntil:'domcontentloaded'});
   await reach(async()=>await attr('phase')==='0','saved title');
   await unit.focus(); const confirm=await hold(16);
   await reach(async()=>await n('phase')===2&&await n('stage')===1,'true resume');
   await confirm();
  }else{
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
   assert.equal(await page.evaluate(()=>localStorage.getItem('learning-rogue:dazzle-glasswind-records:v1')),null);
  }
  await cdp?.detach();
  assert(frozen>=playAt);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS Dazzle Dash actual five-viewport browser: centred LCD, touch/keyboard, real B pause and held-A gap jump, exit, separate full and trial records, full resume, kana and all local notices.');
}finally{
 await browser.close();await new Promise(r=>server.close(r));
}
