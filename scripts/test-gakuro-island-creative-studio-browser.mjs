import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-workshop-rebuilt-'));await mkdir(out,{recursive:true});
const path='/island-workshop-qa',entry='/__island_workshop_qa.tsx',actual='/__island_workshop_real.tsx';
const fixture=`import React from 'react';import {createRoot} from 'react-dom/client';
import {IslandCreativeStudio} from '/src/mini-games/gakuro-island/IslandCreativeStudio';
const lang=new URLSearchParams(location.search).has('en')?1:new URLSearchParams(location.search).has('hi')?2:0;
createRoot(document.getElementById('root')).render(<div className="island-creative-shell"><IslandCreativeStudio lang={lang} onClose={()=>{}}/></div>);`;
const real=`import React from 'react';import {createRoot} from 'react-dom/client';import GakuroIsland from '/src/mini-games/gakuro-island/GakuroIsland';
import {GameMode} from '/src/types';import '/src/styles.css';
createRoot(document.getElementById('root')).render(<main style={{position:'relative',height:'100dvh'}}><GakuroIsland onBack={()=>{}} problemMode={GameMode.ADDITION}/></main>);`;
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'workshop-qa',configureServer(s){s.middlewares.use(path,(req,res)=>{
  const source=req.url.includes('real')?actual:entry;
  res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#527063}</style><div id="root"></div><script type="module" src="'+source+'"></script>');});},resolveId(id){if(id===entry||id===actual)return id;},load(id){if(id===entry)return fixture;if(id===actual)return real;}}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+path,key='gakuro-island:creative-studio:v1',normal='gakuro-island-save-v1';
 const errors=[];
 const pc=await browser.newPage({viewport:{width:1120,height:730},acceptDownloads:true,locale:'ja-JP'});pc.setDefaultTimeout(90000);pc.on('pageerror',e=>errors.push(e.message));
 const entryUrl=process.env.QA_REAL_TITLE?'?real=1':'';
 async function open(pc){
  await pc.goto(url+entryUrl,{waitUntil:entryUrl?'commit':'domcontentloaded',timeout:90000});
  if(entryUrl){
   const chooser=pc.locator('[data-island-problem-entry]');
   await chooser.getByRole('button',{name:/^(計算|Math)$/}).click();
   await chooser.getByRole('button',{name:/1(?:けた|ケタ)のたし算|Math G1: Addition and Subtraction/}).first().click();
   await chooser.getByRole('button',{name:/この条件で開始/}).click();
   await pc.locator('[data-island-creative-open]').click();
  }
 }
 await open(pc);
 const btn=(pg,id,v)=>pg.locator('[data-workshop-'+id+(v?'="'+v+'"':'')+']');
 const clock=()=>pc.evaluate(({normal,key})=>[localStorage.getItem(normal),localStorage.getItem(normal+':play'),JSON.parse(localStorage.getItem(key)||'null')],{normal,key});
 await pc.evaluate(normal=>{localStorage.setItem(normal,'normal sentinel');localStorage.setItem(normal+':play','practice sentinel');},normal);
 await btn(pc,'name').fill('星浜');await btn(pc,'new').click();
 const board=pc.locator('canvas[data-workshop-map="editor"]');
 const dot=async(x,z)=>{const b=await board.boundingBox();await pc.mouse.click(b.x+(x+.5)*b.width/16,b.y+(z+.5)*b.height/16);};
 await btn(pc,'ground','bridge').click();for(const x of [0,1,2,3,4,5,6,7])await dot(x,9);
 await btn(pc,'ground','path').click();for(const x of [8,9,10,11,12])await dot(x,9);
 await btn(pc,'tool','objects').click();
 for(const [o,x,z] of [['museum',8,7],['house',10,7],['shop',11,8],['lamp',10,8],['tree',12,7],['flowers',10,9],['yuzuha',11,9]]){
  await btn(pc,'object',o).click();await dot(x,z);
 }
 await btn(pc,'tool','area').click();await dot(8,7);await dot(11,9);await btn(pc,'copy').click();await dot(5,10);
 await btn(pc,'tool','area').click();await dot(5,10);await dot(8,12);await btn(pc,'clear').click();await btn(pc,'undo').click();
 await btn(pc,'season').selectOption('autumn');await btn(pc,'weather').selectOption('rain');await btn(pc,'hour').selectOption('17');await btn(pc,'save').click();
 const initial=await clock();const island=initial[2].islands[0];
 assert.equal(island.tiles[8+7*16].prop,'museum');assert.equal(island.tiles[5+10*16].prop,'museum');assert.equal(island.tiles[0+9*16].ground,'bridge');
 await pc.screenshot({path:join(out,'workshop-editor-ja.png')});
 await btn(pc,'preview').click();
 const gl=pc.locator('canvas[data-workshop-webgl=true]');await gl.waitFor();
 assert.equal(await gl.getAttribute('data-workshop-walk'),'8,8');
 await btn(pc,'step','ArrowUp').click();assert.equal(await gl.getAttribute('data-workshop-walk'),'8,8');
 await btn(pc,'step','ArrowDown').click();await pc.locator('[data-workshop-walk="8,9"]').waitFor();
 await btn(pc,'zoom').click();await btn(pc,'zoom').click();
 await pc.screenshot({path:join(out,'workshop-3d-ja.png')});
 await btn(pc,'plan').click();await board.waitFor();assert.deepEqual(await clock(),initial);
 await btn(pc,'exchange').click();
 const promise=pc.waitForEvent('download');await btn(pc,'export').click();
 const download=await promise,file=join(out,download.suggestedFilename());await download.saveAs(file);
 const plan=JSON.parse(await readFile(file,'utf8'));assert.equal(plan.island.id,'handoff');assert.equal(plan.island.name,'星浜');
 await pc.close();
 const touch=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});touch.on('pageerror',e=>errors.push(e.message));
 await touch.goto(url+'?en');await btn(touch,'name').fill('Existing island');await btn(touch,'new').tap();await btn(touch,'save').tap();
 const before=await touch.evaluate(k=>localStorage.getItem(k),key);
 await btn(touch,'exchange').tap();await btn(touch,'file').setInputFiles({name:'regular.json',mimeType:'application/json',buffer:Buffer.from('{"state":{"coins":40}}')});
 await touch.getByText('This is not a workshop plan.',{exact:false}).waitFor();assert.equal(await touch.evaluate(k=>localStorage.getItem(k),key),before);
 await btn(touch,'file').setInputFiles(file);await btn(touch,'import-preview').waitFor();
 await touch.screenshot({path:join(out,'workshop-receive-en.png')});
 await btn(touch,'import-name').fill('Copied island');await btn(touch,'import').tap();
 assert.equal(await touch.evaluate(k=>localStorage.getItem(k),key),before);
 await btn(touch,'save').tap();
 const after=await touch.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual(after.islands[0],JSON.parse(before).islands[0]);assert.deepEqual(after.islands[1].tiles,island.tiles);assert.equal(after.islands[1].id===island.id,false);
 await touch.reload();await touch.locator('canvas[data-workshop-map=editor]').waitFor();
 assert.equal(await btn(touch,'weather').inputValue(),'rain');
 await btn(touch,'preview').tap();await touch.locator('canvas[data-workshop-webgl=true]').waitFor();await btn(touch,'step','ArrowDown').tap();
 await touch.locator('[data-workshop-walk="8,9"]').waitFor();await touch.screenshot({path:join(out,'workshop-3d-en.png')});
 await touch.close();
 const fallback=await browser.newPage({viewport:{width:822,height:410},hasTouch:true});
 await fallback.addInitScript(()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:native.call(this,type,...args);};});
 await fallback.goto(url+'?hi');await btn(fallback,'name').fill('よこ');await btn(fallback,'new').tap();await btn(fallback,'preview').tap();
 await fallback.getByText('3Dは つかえないよ。',{exact:false}).waitFor();await btn(fallback,'plan').tap();await fallback.locator('canvas[data-workshop-map=editor]').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS restored workshop '+(entryUrl?'real title, ':'')+'desktop edit/WebGL, separate touch download/import, restart, 3D walk/collision, and no-WebGL fallback',out);
}finally{await browser?.close();await vite.close();}
