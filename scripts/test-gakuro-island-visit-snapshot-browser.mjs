import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:https';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const tmp=await mkdtemp(join(tmpdir(),'island-visit-snapshot-'));
const cleanup=[];
try{
 const key=join(tmp,'temp.key'),crt=join(tmp,'temp.crt');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',crt],{stdio:'ignore'});
 const files={};
 const config={outdir:tmp,jsx:'automatic',bundle:true,write:false,platform:'browser',format:'esm',define:{'process.env.NODE_ENV':'"production"'}};
 const guest=await build({...config,entryPoints:['island-visit.tsx']});
 const host=await build({...config,stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';
  import Host from './src/mini-games/gakuro-island/IslandVisitSnapshotHost';
  const tiles=Array.from({length:400},(_,i)=>({x:i%20,z:Math.floor(i/20),terrain:i%20===10&&Math.floor(i/20)===10?'plaza':i%20===4?'river':'grass'}));
  const geometry={width:20,height:20,center:{x:10,z:10},tiles,ignored:'PRIVATE-HOST-SENTINEL'};
  createRoot(document.getElementById('root')).render(<Host lang={0} project={()=>geometry}/>);`,
  resolveDir:process.cwd(),sourcefile:'snapshot-host.tsx',loader:'tsx'}});
 for(const bundle of [guest,host])for(const file of bundle.outputFiles)files[file.path.split('/').at(-1)]=file.text;
 const guestEntry=guest.outputFiles.find(file=>file.path.endsWith('.js')).path.split('/').at(-1).slice(0,-3);
 const hostEntry=host.outputFiles.find(file=>file.path.endsWith('.js')).path.split('/').at(-1).slice(0,-3);
 const seen=[];
 const server=createServer({key:await readFile(key),cert:await readFile(crt)},(req,res)=>{
  seen.push(req.url);
  const isGuest=req.url==='/math-rogue/island-visit.html';
  if(isGuest||req.url==='/math-rogue/'){
   const entry=isGuest?guestEntry:hostEntry;
   res.setHeader('Content-Type','text/html');
   res.end('<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="'+entry+'.css"><div id="root"></div><script type="module" src="'+entry+'.js"></script>');return;
  }
  const f=req.url.split('/').at(-1);
  if(Object.hasOwn(files,f)){res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':'text/css');res.end(files[f]);return;}
  res.writeHead(404);res.end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 cleanup.unshift(()=>new Promise(resolve=>server.close(resolve)));
 const site='https://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']});
 cleanup.unshift(()=>browser.close());
 const hostPage=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:844,height:390}});
 const guestPage=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[],sockets=[];
 for(const p of [hostPage,guestPage]){p.on('pageerror',e=>errors.push(e.message));p.on('websocket',s=>sockets.push(s.url()));}
 await hostPage.goto(site+'/math-rogue/');
 await hostPage.getByText('見学リンクをつくる',{exact:true}).click();
 const make=hostPage.getByRole('button',{name:'この地形でリンクを作成'});
 const scope=hostPage.getByLabel('見せる範囲');
 assert.equal(await make.isEnabled(),false);
 await scope.selectOption('near');
 await hostPage.getByRole('img',{name:'共有する地形のプレビュー'}).waitFor();
 assert.equal(await make.isEnabled(),false);
 await hostPage.getByRole('checkbox').check();
 await make.click();
 const url=await hostPage.getByLabel('共有用リンク').inputValue();
 assert.match(url,/\/math-rogue\/island-visit\.html#v1\./);
 assert(!url.includes('PRIVATE-HOST-SENTINEL'));
 await scope.selectOption('around');
 assert.equal(await hostPage.getByLabel('共有用リンク').count(),0);
 assert.equal(await make.isEnabled(),false);
 await hostPage.getByRole('checkbox').check();
 await make.click();
 const wide=await hostPage.getByLabel('共有用リンク').inputValue();
 assert(wide.length>url.length);
 await hostPage.close();

 // A fresh visiting browser has no host save, and the host need not stay online.
 await guestPage.goto(url);
 assert(await guestPage.getByText(/リンクを作った時点の地形/).isVisible());
 const place=guestPage.locator('[data-island-visit-guest-position]');
 await place.waitFor({state:'attached'});
 const initial=await place.getAttribute('data-island-visit-guest-position');
 assert(initial);
 await guestPage.getByRole('button',{name:'右',exact:true}).tap();
 assert.notEqual(await place.getAttribute('data-island-visit-guest-position'),initial);
 assert.deepEqual(await guestPage.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
 await guestPage.reload();
 assert.equal(await place.getAttribute('data-island-visit-guest-position'),initial);
 await guestPage.goto(wide);
 await place.waitFor({state:'attached'});
 await guestPage.getByRole('button',{name:'見学をやめる'}).click();
 assert.equal(new URL(guestPage.url()).hash,'');
 assert(await guestPage.getByText('見学を終了しました。').isVisible());
 await guestPage.goto(site+'/math-rogue/island-visit.html#v1.AQEBBw');
 assert(await guestPage.getByText(/この見学リンクは開けません/).isVisible());
 assert.deepEqual(sockets,[]);
 assert(seen.length>0&&seen.every(path=>!path.includes('#')&&!path.includes('PRIVATE-HOST-SENTINEL')));
 assert.deepEqual(errors,[]);
 console.log('PASS snapshot preview/consent, both sizes, host closes safely, mobile walk, refresh, invalid link, zero storage and sockets, no fragment in requests');
}finally{for(const fn of cleanup)await fn();await rm(tmp,{force:true,recursive:true});}
