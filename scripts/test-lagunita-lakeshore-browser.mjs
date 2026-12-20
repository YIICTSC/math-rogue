import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const path='arcade/lagunita-lakeshore/', root='/math-rogue/';
const names=['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'];
const blobs=Object.fromEntries(await Promise.all(names.map(async f=>[f,await readFile('public/'+path+f)])));
const proof=process.env.LAGUNITA_PROOF;
if(proof)await mkdir(proof,{recursive:true});
const component=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/lagunita-lakeshore/LagunitaLakeshore.tsx'));
const visual=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/lagunita-lakeshore/lakeVisual.ts'));
const content=[
 "import React from 'react'; import {createRoot} from 'react-dom/client';",
 "import {LagunitaLakeshore} from "+component+";",
 "import {lakeKanaComplete} from "+visual+";",
 "if(!lakeKanaComplete()) throw Error('Unregistered Lakeshore kana label');",
 "const p=new URLSearchParams(location.search),trial=p.has('trial'),host=p.has('host');window.proof={ready:0,verdict:[],score:[],heard:0,back:0};",
 "const original=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.heard++;return original.apply(this,a);};",
 "function Entry(){const [lang,setLang]=React.useState('HIRAGANA'),[tint,setTint]=React.useState('original'),[pause,setPause]=React.useState(false); return <>",
 "<div className='fixture'><button id='language' onClick={()=>setLang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Lang</button><button id='tint' onClick={()=>setTint(v=>v==='original'?'pocket':'original')}>Color</button><button id='pause' onClick={()=>setPause(v=>!v)}>Pause</button></div>",
 "<LagunitaLakeshore languageMode={lang} palette={tint} paused={pause} embedded={trial} hostOwnsDeadline={host} onPlayable={()=>window.proof.ready++} onTrialEnd={trial?v=>window.proof.verdict.push(v):undefined} onScore={x=>window.proof.score.push(x)} onBack={()=>window.proof.back++}/></>}",
 "createRoot(document.getElementById('root')).render(<Entry/>);"
].join('\n');
const files=await build({stdin:{contents:content,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/lagunita-fixture',
 write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=files.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=files.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 for(const name of names)if(p===root+path+name){
  res.setHeader('content-type',name.endsWith('.wasm')?'application/wasm':'text/plain');return res.end(blobs[name]);
 }
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#192134;font-family:sans-serif}.fixture{position:absolute;top:2px;left:2px;opacity:.03;z-index:9}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root;
const save='learning-rogue:lagunita-lakeshore:v1',record='learning-rogue:lagunita-lakeshore-records:v1';
const scenarios=[
 [1280,800,'campaign',false],[390,844,'win',true],[568,320,'win',true],[320,568,'idle',true],[844,390,'host',true],
];
try{
 for(const [width,height,scenario,touch] of scenarios){
  const trial=scenario!=='campaign';
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(18000);
  await page.clock.install({time:new Date('2026-12-11T00:00:00Z')});
  const url=address+(trial?'?trial=1':'')+(scenario==='host'?'&host=1':'');
  const wasm=page.waitForResponse(r=>r.url().endsWith(path+'core.wasm')&&r.ok());
  await page.goto(url);await wasm;
  const unit=page.locator('.lagunita-lakeshore'), attr=n=>unit.getAttribute('data-lake-'+n),ctrl=n=>unit.locator('[data-lake-control="'+n+'"]');
  const num=async n=>{const s=await attr(n);return s===null?NaN:Number(s);};
  const set=async(n,v)=>page.waitForFunction(([n,v])=>document.querySelector('.lagunita-lakeshore')?.getAttribute('data-lake-'+n)===String(v),[n,v]);
  await set('phase',trial?2:0);
  const stop=await page.evaluate(()=>Date.now()+50);
  await page.clock.pauseAt(stop);
  const cover=unit.locator('canvas'),bmp=()=>cover.evaluate(c=>c.toDataURL());
  const lcd=await cover.boundingBox();
  assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.05&&lcd.width>=150&&lcd.y>=0&&lcd.y+lcd.height<height);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<2);
  const buttons=await unit.locator('[data-lake-control]').evaluateAll(es=>es.map(el=>{
   const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   return [b.width,b.height,x,y,el.contains(document.elementFromPoint(x,y))];
  }));
  assert.equal(buttons.length,6);
  assert(buttons.every(([w,h,x,y,hit])=>w>=44&&h>=44&&x>0&&x<width&&y>0&&y<height&&hit),JSON.stringify(buttons));
  const shot=async name=>{if(proof)await unit.screenshot({path:join(proof,scenario+'-'+width+'x'+height+'-'+name+'.png')});};
  const reach=async(test,reason,max=220,ms=12)=>{
   for(let i=0;i<max;i++){if(await test())return;await page.clock.runFor(ms);}
   assert.fail(reason+' / phase '+await attr('phase')+' notice '+await attr('notice')+' chosen '+await attr('chosen')+' pos '+await attr('x'));
  };
  const cdp=touch?await ctx.newCDPSession(page):null;
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function play(n,time=58){
   if(cdp){
    const r=await ctrl(n).boundingBox();assert(r);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:n,x:r.x+r.width/2,y:r.y+r.height/2}]});
    await page.clock.runFor(time);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down(keys[n]);await page.clock.runFor(time);await page.keyboard.up(keys[n]);
   }
   await page.clock.runFor(46);
  }
  async function closeB(){
   for(let j=0;j<8&&await num('panel')>0;j++)await play(32);assert.equal(await num('panel'),0);
  }
  await page.locator('#pause').click({force:true});await page.clock.runFor(40);
  const before=await bmp(),was=await attr('ticks');
  await shot('kana');
  await page.locator('#tint').click({force:true});
  await reach(async()=>await bmp()!==before,'palette uses new LCD paint');
  const tinted=await bmp();
  await page.locator('#language').click({force:true});
  await reach(async()=>await bmp()!==tinted,'English labels appear inside the LCD');
  await shot('english');
  await page.locator('#language').click({force:true});
  await reach(async()=>await bmp()===tinted,'kana restores without changing simulation');
  assert.equal(await attr('ticks'),was);
  await page.locator('#pause').click({force:true});await unit.focus();
  if(!trial){
   for(const name of names.slice(1)){
    const link=unit.locator('footer a[href$="/math-rogue/'+path+name+'"]');
    assert.equal(await link.count(),1);assert.deepEqual(await (await ctx.request.get(await link.getAttribute('href'))).body(),blobs[name]);
   }
   await unit.locator('footer').getByText('Renato Grottesi / Guus Sliepen',{exact:true}).waitFor();
   await play(16);await reach(async()=>await attr('phase')==='2','first real campaign');
  }
  assert.equal(await page.evaluate(()=>window.proof.ready),0);
  const xp=await num('x');
  await play(2);await reach(async()=>await num('x')!==xp,'left/right pans over parcels');
  await play(32);await reach(async()=>await num('panel')===2,'B opens the real municipal report');
  await play(32);await reach(async()=>await num('panel')===3,'B cycles municipal report');
  await play(32);await reach(async()=>await num('panel')===0,'B closes the real report');
  assert.equal(await page.evaluate(()=>window.proof.ready),0,'navigation and B do not qualify');
  async function select(tile){
   for(let i=0;i<200;i++){
    if((await num('unlocked'))&(1<<tile))break;
    if(await num('panel'))await closeB();else await page.clock.runFor(70);
   }
   assert((await num('unlocked'))&(1<<tile),tile+' unlocked by growth');
   for(let i=0;await num('chosen')!==tile&&i<9;i++){
    await closeB();
    await page.clock.runFor(400); // avoid the original quick double-press category jump
    await play(8);
   }
   assert.equal(await num('chosen'),tile);
  }
  async function place(tile){
   await select(tile);
   for(let i=0;await num('allowed')!==0&&i<58;i++){
    await closeB();
    if(await num('allowed')===2)await page.clock.runFor(250);
    else await play(2);
   }
   await closeB();
   assert.equal(await num('allowed'),0);
   const coins=await num('coins');
   await play(16);
   assert((await num('coins'))<coins,'a real placement pays from the treasury');
   assert.equal(await page.evaluate(()=>window.proof.ready),1,'real building qualifies exactly once');
  }
  if(scenario==='idle'||scenario==='host'){
   if(scenario==='host')await place(1);
   await page.clock.runFor(26_160);
   await reach(async()=>await attr('phase')==='4','native 26-second deadline');
   assert.equal(await num('ticks'),832);
   assert.deepEqual(await page.evaluate(()=>window.proof.verdict),scenario==='host'?[]:[false]);
   assert.equal(await page.evaluate(()=>window.proof.ready),scenario==='host'?1:0);
   await shot('timeout');
  }else{
   await place(1);
   assert.equal((await num('unlocked'))&4,0,'queued home is not a complete prerequisite');
   await reach(async()=>await num('panel')===1&&await num('notice')===2,'automatic earned construction unlock',270,16);
   assert.equal(await num('pop'),3);
   await shot('unlock');await closeB();
   await place(2);await place(1);
   await page.clock.runFor(700);await closeB();await shot('town');
   await place(4);
   await reach(async()=>await attr('phase')==='3','actual population and reading hall success',400,16);
   assert((await num('pop'))>=await num('goal'));
   assert.deepEqual(await page.evaluate(()=>window.proof.verdict),trial?[true]:[]);
   assert.equal(await page.evaluate(()=>window.proof.score.length),1);
   assert((await page.evaluate(()=>window.proof.heard))>0,'original synth plays only after user interaction');
   await shot('clear');
   if(!trial){
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),save),'1');
    const history=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),record);
    assert(history[0]>0);
    await reach(async()=>await attr('phase')==='2'&&await num('stage')===1,'next new town opens',250,20);
    await page.reload();
    await reach(async()=>await attr('phase')==='0','actual reloaded cover');await unit.focus();await play(16);
    await reach(async()=>await attr('phase')==='2'&&await num('stage')===1,'resume via actual title',250,15);
    await unit.getByRole('button',{name:'もどる',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.proof.back),1);
   }
  }
  if(trial)assert.deepEqual(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[save,record]),[null,null],'no trial changes to campaign storage');
  assert.deepEqual(errors,[]);
  await cdp?.detach();await ctx.close();
  console.log('PASS',scenario,width,height,'live LCD/controls, boundary, B panes, real state and credits');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
