import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const root='/math-rogue/',assets='arcade/reverse-mermaid-hockey/',key='learning-rogue:reverse-mermaid-hockey:v1';
const out=process.env.HOCKEY_PROOF;if(out)await mkdir(out,{recursive:true});
const resources=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt'].map(async n=>[root+assets+n,await readFile('public/'+assets+n)])));
const pilot=resolve('src/mini-games/after-school-rush/pocket/reverse-mermaid-hockey/ReverseMermaidHockeyPilot.tsx');
const art=resolve('src/mini-games/after-school-rush/pocket/reverse-mermaid-hockey/hockeyVisual.ts');
const code=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {ReverseMermaidHockeyPilot as Pocket} from "+JSON.stringify(pilot)+";",
 "import {hockeyKanaComplete} from "+JSON.stringify(art)+";if(!hockeyKanaComplete())throw Error('Incomplete hockey kana LCD bitmap');",
 "const trial=new URLSearchParams(location.search).has('trial');window.result={ready:0,outcome:[],score:[]};",
 "function Harness(){const [jp,lang]=React.useState(true),[color,ink]=React.useState(false),[wait,pause]=React.useState(false);return <>",
 "<button className='fixture' id='ink' onClick={()=>ink(v=>!v)}>Ink</button><button className='fixture' id='lang' onClick={()=>lang(v=>!v)}>Language</button><button className='fixture' id='wait' onClick={()=>pause(v=>!v)}>Pause</button>",
 "<Pocket languageMode={jp?'HIRAGANA':'ENGLISH'} palette={color?'pocket':'original'} embedded={trial} paused={wait} onPlayable={()=>window.result.ready++} onScore={i=>window.result.score.push(i)} onTrialEnd={trial?v=>window.result.outcome.push(v):undefined}/></>};",
 "createRoot(document.getElementById('root')).render(<Harness/>);"
].join('\n');
const bundle=await build({stdin:{contents:code,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',outdir:'/tmp/rmh-bundle',write:false,define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
for(const ext of ['css','js'])resources.set(root+'fixture.'+ext,bundle.outputFiles.find(o=>o.path.endsWith('.'+ext)).contents);
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname,b=resources.get(p),type={'wasm':'application/wasm','js':'text/javascript','css':'text/css','txt':'text/plain'};
 if(b){res.setHeader('Content-Type',type[p.split('.').pop()]);return res.end(b);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;top:1px;left:0;width:14px;height:14px;opacity:.01;z-index:10}.fixture:nth-child(2){left:16px}.fixture:nth-child(3){left:32px}</style><link rel="stylesheet" href="'+root+'fixture.css"><div id="root"></div><script defer src="'+root+'fixture.js"></script></html>');
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const uri='http://127.0.0.1:'+server.address().port+root,keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const authoredShots=[[[2,3],[2,3],[0,3],[2,3]],[[0,-1],[0,-1],[0,-1],[0,-1]],[[0,3],[2,3],[0,3],[2,3]],[[2,3],[0,-1],[0,-1],[2,3]]];
try {
 for(const [width,height,touch,trial,lose] of [[1280,800,false,false,false],[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   let t=1000,counter=0;const queue=new Map();
   window.requestAnimationFrame=fn=>{queue.set(++counter,fn);return counter;};
   window.cancelAnimationFrame=id=>queue.delete(id);
   window.clockReady=()=>queue.size>0;
   window.pocketTick=(n=1)=>{for(let i=0;i<n;i++){t+=1000/60+.00001;const q=[...queue.values()];queue.clear();q.forEach(fn=>fn(t));}};
  });
  const ui=page.locator('.reverse-mermaid-hockey'),lcd=ui.locator('canvas'),casing=ui.locator('.arduboy-console');
  const tick=n=>page.evaluate(n=>window.pocketTick(n),n);
  const get=k=>ui.getAttribute('data-hockey-'+k);
  const equals=async(k,v)=>assert.equal(await get(k),String(v),k+' in '+width+'x'+height);
  const ready=async()=>{await page.waitForFunction(()=>window.clockReady?.(),null,{polling:10,timeout:15000});await tick(1);await ui.focus();};
  const checkSave=v=>page.evaluate(k=>localStorage.getItem(k),key).then(s=>assert.equal(s,v));
  const shot=async label=>{if(out)await page.screenshot({path:join(out,label+'-'+width+'x'+height+'.png')});};
  const pixels=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  await page.goto(uri+(trial?'?trial=1':''));
  await ready();
  const g=await casing.boundingBox(),s=await lcd.boundingBox(),whole=await ui.boundingBox();
  assert(g&&s&&whole&&whole.height<=height&&g.x>=0&&g.x+g.width<=width+.5,[g,s,whole]);
  assert(Math.abs(s.width/s.height-2)<.02);
  if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
  const cdp=touch?await page.context().newCDPSession(page):null;
  const where=k=>ui.locator('[data-hockey-button="'+k+'"]').boundingBox();
  for(const k of [1,2,4,8,16,32]){
   const b=await where(k);assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({k,b}));
  }
  const input=async(k,n=1)=>{
   if(cdp){const b=await where(k);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:k,x:b.x+b.width/2,y:b.y+b.height/2}]});}
   else await page.keyboard.down(keys[k]);
   await tick(n);
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.keyboard.up(keys[k]);
  };
  const until=async(verify,lim=150)=>{
    for(let i=0;i<lim;i++){if(await verify())return;await tick(1);}
    assert(await verify(),'required gameplay state was not reached');
  };
  if(trial){
   await equals('page','match');await equals('phase',0);
   await shot('faceoff');
   await page.locator('#wait').click();await tick(500);await equals('ticks',0);
   await page.locator('#wait').click();await ui.focus();
   await input(32);
   if(!lose){await input(8,3);await equals('py',29);}
   await until(async()=>Number(await get('phase'))>2);
   await equals('phase',lose?4:3);await equals('goals',lose?0:1);await equals('rival',lose?1:0);
   await tick(150);
   assert.deepEqual(await page.evaluate(()=>window.result),{ready:1,outcome:[!lose],score:lose?[]:[1]});
   await checkSave(null);
   await shot(lose?'trial-loss':'trial-win');
  }else{
   const copying=await ui.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
   assert.equal(copying,new URL(assets+'COPYING.txt',uri).href);assert.match(await page.request.get(copying).then(r=>r.text()),/2016/);
   assert.match(await ui.locator('footer a').nth(1).getAttribute('href'),/300c97fcbd1a7b34eff0977fb3ebb39f4a6bcd44/);
   const source=await ui.locator('footer a').nth(2).getAttribute('href');
   assert.equal(source,new URL(assets+'SOURCE.txt',uri).href);
   assert.match(await page.request.get(source).then(r=>r.text()),/300c97fcbd1a7b34eff0977fb3ebb39f4a6bcd44/);
   await equals('page','cover');await shot('cover');await input(32);await equals('page','courts');
   await input(2);await equals('court',0);await input(16);await equals('page','match');
   const ja=await pixels();
   await page.locator('#lang').click();await tick(1);assert.notDeepEqual(await pixels(),ja,'localized writing inside the LCD');
   await page.locator('#ink').click();await tick(1);assert((await pixels()).some((r,i,a)=>i%4===0&&r!==a[i+1]));await ui.focus();
   await tick(1);await input(16);await equals('phase',2);const time=await get('ticks');await tick(150);await equals('ticks',time);
   await input(16);await equals('phase',0);await tick(1);await input(16);await equals('phase',2);await input(32);await equals('page','courts');await input(16);await equals('ticks',0);await shot('before-serve');
   for(let court=0;court<(touch?1:4);court++){
    for(let point=0;point<4;point++){
     const [dx,dy]=authoredShots[court][point];
     const delay=Number(await get('delay'));if(delay)await tick(delay);
     if(dx)await input(dx<0?1:2,Math.abs(dx));if(dy)await input(dy<0?4:8,Math.abs(dy));
     await input(32);
     if(point===0)await shot('rally-court-'+(court+1));
     await until(async()=>Number(await get('goals'))>point);
     await equals('rival',0);
    }
    await equals('phase',3);await checkSave(String(court+2));await tick(1);await input(16);
   }
   await equals('page',touch?'match':'ending');await shot(touch?'next-court':'all-courts');
   await page.reload({waitUntil:'domcontentloaded'});await ready();await equals('page','cover');
   await input(32);await equals('unlocked',touch?2:5);await input(2);await equals('court',1);
  }
  assert.deepEqual(errors,[]); await page.close();console.log('PASS authentic Reverse Mermaid Hockey puck + shared cabinet',width,height,{touch,trial,lose});
 }
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
