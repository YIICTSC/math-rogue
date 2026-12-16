import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer as netServer} from 'node:net';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

let browser,vite,signal,turn;
const listen=()=>new Promise(resolve=>{const server=netServer();server.listen(0,'127.0.0.1',()=>{const {port}=server.address();server.close(()=>resolve(port));});});
try {
 const port=await listen(),address='127.0.0.1';let ice=[];
 if(process.env.ACADEMY_TEST_TURN_MODULE){
  const {createServer:makeTurn}=await import(process.env.ACADEMY_TEST_TURN_MODULE),turnPort=await listen();
  turn=makeTurn({auth:{mechanism:'long-term',realm:'academy.local',credentials:{academy:'local-test-only'}},
   allowPrivatePeers:true,allowLoopback:true,relay:{ip:address,externalIp:address}});
  await new Promise((resolve,reject)=>{turn.on('listening',resolve);turn.on('error',reject);turn.listen({port:turnPort,address,transport:'tcp'});});
  ice=[{urls:`turn:${address}:${turnPort}?transport=tcp`,username:'academy',credential:'local-test-only'}];
 }
 signal=spawn(process.execPath,['--input-type=module','-e',`import {PeerServer} from 'peer';PeerServer({host:'127.0.0.1',port:${port},path:'/academy'},()=>process.send('ready'));`],{stdio:['ignore','ignore','inherit','ipc']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Loopback PeerJS startup')),15000);signal.once('message',()=>{clearTimeout(timer);resolve();});});
 vite=await createServer({configFile:false,cacheDir:'tmp/vite-academy-soccer-autostart',logLevel:'error',
  define:{'import.meta.env.VITE_RPG_PEER_HOST':JSON.stringify(address),'import.meta.env.VITE_RPG_PEER_PORT':JSON.stringify(String(port)),
   'import.meta.env.VITE_RPG_PEER_PATH':'"/academy"','import.meta.env.VITE_RPG_PEER_SECURE':'"false"','import.meta.env.VITE_TENNIS_ICE_SERVERS':JSON.stringify(JSON.stringify(ice))},
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
  server:{host:address,port:0,hmr:false,watch:null},
  plugins:[{name:'soccer-authority-browser',enforce:'pre',
   transform(code,id){
    if(id.endsWith('/AcademySportsEntry.tsx'))return code.replace(' const online=room.current',
      ` Object.assign(window,{__room:room.current,__view:view,__selectLesson:()=>{setPicker(false);void create({mode:'ADDITION'});}});\n const online=room.current`);
   },configureServer(s){
    s.middlewares.use('/__soccer',async(_req,res)=>{
     res.setHeader('content-type','text/html');
     res.end(await s.transformIndexHtml('/__soccer','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/academy-soccer-autostart.tsx"></script>'));
    });
   }}]});
 await vite.listen();
 const root=`http://${address}:${vite.httpServer.address().port}`;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[],created=[];
 const output=process.env.QA_OUTPUT;if(output)await mkdir(output,{recursive:true});
 const open=async()=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP'});
  await context.route('**/*',route=>new URL(route.request().url()).hostname===address?route.continue():route.abort());
  const p=await context.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));created.push(context);
  await p.goto(root+'/__soccer');return p;
 };
 const host=await open();
 await host.evaluate(()=>{window.testHidden=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.testHidden});});
 const visibility=hide=>host.evaluate(hidden=>{window.testHidden=hidden;document.dispatchEvent(new Event('visibilitychange'));},hide);
 await host.getByRole('button',{name:'オンラインの部屋を作る',exact:true}).tap();
 await host.getByLabel('参加名',{exact:true}).fill('Synthetic host');
 await host.getByRole('button',{name:'問題を選んで部屋を作る',exact:true}).tap();
 await host.locator('[data-online-lesson]').waitFor();
 await host.evaluate(()=>__selectLesson());
 await host.getByRole('status').filter({hasText:'2人以上そろうと'}).waitFor();
 await host.waitForFunction(()=>__view.players.length===1&&__view.soccerStartSeconds===null&&!__view.match);
 assert.equal(await host.getByRole('button',{name:'試合を開始',exact:true}).count(),0);
 const code=await host.evaluate(()=>__room.code);
 const clients=await Promise.all([open(),open(),open()]);
 const join=async(p,name)=>p.evaluate(async({code,name})=>{
  const {AcademyRoom}=await import('/src/mini-games/academy-sports/onlineRoom.ts');
  window.__guest=new AcademyRoom('soccer',v=>window.__guestView=v,reason=>window.__guestError=reason);
  await __guest.join(code,name);
 },{code,name});
 const roster=n=>host.waitForFunction(n=>__view.players.filter(p=>p.connected).length===n,n);
 const countdown=()=>host.getByRole('status').filter({hasText:/あと [12] 秒で開始/}).waitFor();
 await join(clients[0],'Synthetic guest');await roster(2);await countdown();
 await clients[0].evaluate(()=>__guest.close());await roster(1);
 await host.getByRole('status').filter({hasText:'2人以上そろうと'}).waitFor();
 await visibility(true);
 await Promise.all(clients.map((p,i)=>join(p,'Synthetic '+(i+1))));await roster(4);
 assert(await host.evaluate(()=>__view.phase==='lobby'&&__view.soccerStartSeconds===null&&!__view.match));
 await visibility(false);await countdown();
 if(output)await host.screenshot({path:output+'/soccer-auto-lobby.png'});
 await host.locator('[data-test-match]').waitFor();
 const match=await host.evaluate(()=>({id:__view.match.id,teams:__view.players.map(p=>p.team),clock:__view.match.clock}));
 assert.deepEqual(match.teams,[0,1,0,1]);assert.equal(match.clock,0);
 for(const p of clients){
  await p.waitForFunction(id=>__guestView?.phase==='playing'&&__guestView.match?.id===id,match.id);
  assert.deepEqual(await p.evaluate(()=>__guestView.players.map(p=>p.team)),match.teams);
 }
 const switchAttempt=await host.evaluate(()=>__room.world.command(__room.selfId,{type:'start'},__room.seq,performance.now()));
 assert.equal(switchAttempt,false);
 await visibility(true);
 await host.evaluate(()=>__room.send({type:'rematch'}));
 await Promise.all(clients.slice(1).map(p=>p.evaluate(()=>__guest.close())));
 await roster(2);
 assert(await host.evaluate(()=>__view.phase==='lobby'&&!__view.match));
 await visibility(false);await countdown();await host.locator('[data-test-match]').waitFor();
 const rematch=await host.evaluate(()=>({id:__view.match.id,teams:__view.players.filter(p=>p.connected).map(p=>p.team)}));
 assert.notEqual(rematch.id,match.id);assert.deepEqual(rematch.teams,[0,1]);
 await clients[0].waitForFunction(id=>__guestView?.phase==='playing'&&__guestView.match?.id===id,rematch.id);
 assert.deepEqual(errors,[]);
 await Promise.all(created.map(c=>c.close()));
 console.log('PASS soccer real lobby and loopback WebRTC: two-person countdown canceled on departure, hidden host re-arms, four peers receive one balanced match, then two receive a 1v1 rematch');
}finally{await browser?.close();await vite?.close();signal?.kill();turn?.stop();}
