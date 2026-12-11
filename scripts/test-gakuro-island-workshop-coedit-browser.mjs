import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {WebSocketServer} from 'ws';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-workshop-coedit-'));
await mkdir(out,{recursive:true});
const root='/workshop-peer-qa',entry='/__workshop_peer_fixture.tsx',localKey='gakuro-island:creative-studio:v1',normal='gakuro-island-save-v1';
const fixture=`import React from 'react';import{createRoot}from'react-dom/client';
import{IslandCreativeStudio}from'/src/mini-games/gakuro-island/IslandCreativeStudio';
const guest=new URLSearchParams(location.search).has('guest');
createRoot(document.getElementById('root')).render(<div className="island-creative-shell"><IslandCreativeStudio lang={guest?1:0} onClose={()=>{}}/></div>);`;
const packetFixture=process.env.QA_PACKET_FIXTURE==='1';
const turn=process.env.ISLAND_WORKSHOP_TURN_URL;
if(turn&&!turn.startsWith('turn:127.0.0.1:'))throw Error('This QA only permits a loopback TURN server');
const ice=turn?[{urls:turn,username:'workshop-test',credential:'workshop-test-password'}]:[];
let signaling,vite,browser,relay;
function packetRelay(){
 const wss=new WebSocketServer({host:'127.0.0.1',port:0});relay=wss;
 const clients=new Map();const send=(socket,p)=>{if(socket?.readyState===1)socket.send(JSON.stringify(p));};
 wss.on('connection',socket=>{let owner='';const links=new Set();
  socket.on('message',raw=>{const p=JSON.parse(String(raw));
   if(p.type==='register'&&!owner&&!clients.has(p.id)){owner=p.id;clients.set(owner,{socket,links});send(socket,{type:'registered'});return;}
   if(!owner)return;const peer=clients.get(p.target);if(!peer)return;
   if(p.type==='connect'){links.add(p.target);peer.links.add(owner);send(peer.socket,{type:'incoming',source:owner});send(socket,{type:'connected',source:p.target});return;}
   if(!links.has(p.target))return;
   if(p.type==='data')send(peer.socket,{type:'data',source:owner,value:p.value});
   if(p.type==='end'){links.delete(p.target);peer.links.delete(owner);send(peer.socket,{type:'end',source:owner});}
  });
  socket.on('close',()=>{clients.delete(owner);for(const id of links){const peer=clients.get(id);peer?.links.delete(owner);send(peer?.socket,{type:'end',source:owner});}});
 });return new Promise((r,j)=>{wss.on('error',j);wss.on('listening',()=>r(wss.address().port));});
}
try{
 let port;if(packetFixture)port=await packetRelay();else{signaling=spawn(process.execPath,['--input-type=module','-e',`import{PeerServer}from'peer';PeerServer({host:'127.0.0.1',port:0,path:'/workshop-p2p'},s=>process.send(s.address().port));`],{stdio:['ignore','ignore','inherit','ipc']});
 port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('No signaling server')),35000);signaling.once('message',p=>{clearTimeout(timer);resolve(p);});signaling.once('exit',code=>{clearTimeout(timer);reject(Error('Signaling exited '+code));});});}
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
  resolve:packetFixture?{alias:{peerjs:resolve('scripts/fixtures/workshop-coedit-packet-peer.ts')}}:undefined,
  define:{'import.meta.env.VITE_RPG_PEER_HOST':'"127.0.0.1"','import.meta.env.VITE_RPG_PEER_PORT':JSON.stringify(String(port)),
   'import.meta.env.VITE_RPG_PEER_PATH':'"/workshop-p2p"','import.meta.env.VITE_RPG_PEER_SECURE':'"false"','import.meta.env.VITE_RPG_ICE_SERVERS':JSON.stringify(JSON.stringify(ice))},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime',...(packetFixture?[]:['peerjs']),'three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'workshop-live-browser-fixture',
   configureServer(s){s.middlewares.use(root,(_req,res)=>{res.setHeader('Content-Type','text/html');
    res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style><div id="root"></div><script type="module" src="'+entry+'"></script>');});},
   resolveId(id){if(id===entry)return id;},load(id){if(id===entry)return fixture;}
  }]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+root;
 const errors=[];
 function tab(page,key,value){return page.locator('[data-workshop-'+key+(value?'="'+value+'"':'')+']');}
 async function open(guest=false){
  const page=await browser.newPage({viewport:guest?{width:390,height:844}:{width:1120,height:760},hasTouch:guest});
  page.setDefaultTimeout(55000);page.on('pageerror',e=>errors.push(e.message));await page.goto(url+(guest?'?guest=1':''));
  await page.evaluate(({normal,guest})=>localStorage.setItem(normal,guest?'practice guest sentinel':'practice host sentinel'),{normal,guest});
  return page;
 }
 const host=await open(),guest=await open(true);
 await tab(host,'name').fill('潮風テラス');await tab(host,'new').click();await tab(host,'save').click();
 const hostOriginal=await host.evaluate(key=>localStorage.getItem(key),localKey);
 await tab(host,'coedit').click();await tab(host,'host').click();await tab(host,'confirm-host').click();await tab(host,'coedit-phase','waiting').waitFor();
 const code=await tab(host,'invite-code').inputValue();assert.match(code,/^[a-f0-9]{24}$/);
 async function request(page){await tab(page,'coedit').tap();await tab(page,'join-code').fill(code);await tab(page,'join').tap();}
 await request(guest);await tab(host,'coedit-phase','approval').waitFor();await tab(guest,'coedit-phase','approval').waitFor();
 assert.equal(await guest.locator('canvas').count(),0,'no island data before host approval');
 await tab(host,'admit').click();await tab(guest,'coedit-phase','active').waitFor();
 await tab(guest,'access','viewer').waitFor();assert(await tab(guest,'live-ground').isDisabled());
 const third=await open(true);await request(third);
 await tab(third,'coedit-phase','bumped').waitFor();
 assert.equal(await third.locator('canvas').count(),0);await third.close();
 await tab(host,'permission').selectOption('editor');await tab(guest,'access','editor').waitFor();
 async function dot(page,x,z,touch=false){
  const canvas=page.locator('.workshop-coedit canvas');await canvas.scrollIntoViewIfNeeded();
  const b=await canvas.boundingBox(),xx=b.x+b.width*(x+.5)/16,yy=b.y+b.height*(z+.5)/16;
  if(touch)await page.touchscreen.tap(xx,yy);else await page.mouse.click(xx,yy);
 }
 await tab(host,'live-object').selectOption('house');await dot(host,6,6);
 await tab(guest,'revision','2').waitFor();
 await tab(guest,'live-object').selectOption('museum');await dot(guest,8,7,true);
 await tab(host,'revision','3').waitFor();await tab(guest,'revision','3').waitFor();
 assert.equal(await host.evaluate(key=>localStorage.getItem(key),localKey),hostOriginal);
 assert.equal(await guest.evaluate(key=>localStorage.getItem(key),localKey),null);
 await host.screenshot({path:join(out,'workshop-live-host.png'),mask:[tab(host,'invite-code')],timeout:60000});
 await guest.screenshot({path:join(out,'workshop-live-guest.png'),timeout:60000});
 await tab(host,'permission').selectOption('viewer');await tab(guest,'access','viewer').waitFor();assert(await tab(guest,'live-object').isDisabled());
 await dot(guest,10,10,true);await tab(host,'revision','4').waitFor();
 await tab(guest,'live-copy-name').fill('Guest copy');await tab(guest,'live-copy').tap();await tab(guest,'save').tap();
 const saved=await guest.evaluate(key=>JSON.parse(localStorage.getItem(key)),localKey);
 assert.equal(saved.islands.length,1);assert.equal(saved.islands[0].tiles[6*16+6].prop,'house');assert.equal(saved.islands[0].tiles[7*16+8].prop,'museum');
 assert.equal(saved.islands[0].tiles[10*16+10].prop,'none');assert.notEqual(saved.islands[0].id,'workshop-live');
 assert.equal(await guest.evaluate(key=>localStorage.getItem(key),normal),'practice guest sentinel');
 await tab(host,'leave').click();await tab(host,'coedit-phase','closed').waitFor();
 await tab(guest,'coedit').tap();await tab(guest,'coedit-phase','error').waitFor();
 await tab(host,'live-copy-name').fill('Host copy');await tab(host,'live-copy').click();await tab(host,'save').click();
 const now=await host.evaluate(key=>JSON.parse(localStorage.getItem(key)),localKey);
 assert.deepEqual(now.islands[0],JSON.parse(hostOriginal).islands[0]);
 assert.deepEqual(now.islands[1].tiles,saved.islands[0].tiles);
 assert.equal(await host.evaluate(key=>localStorage.getItem(key),normal),'practice host sentinel');
 assert.deepEqual(errors,[]);
 console.log('PASS '+(packetFixture?'independent browsers, test-only WebSocket packet carrier (not WebRTC)':'independent PeerJS/WebRTC peers')+': explicit approval, third guest rejected, two-way edits, host revoke, disconnect and separate saved copies',out);
}finally{await browser?.close();await vite?.close();signaling?.kill();relay?.close();}
