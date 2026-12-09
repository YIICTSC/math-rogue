import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.RPG_PUBLISHED_ROOM_QA||await mkdtemp(join(tmpdir(),'rpg-build-room-'));
await mkdir(output,{recursive:true});
const signals=spawn(process.execPath,['--input-type=module','-e',
 "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:0,path:'/rpg-build-test'},server=>process.send(server.address().port));"
],{stdio:['ignore','ignore','inherit','ipc']});
const port=await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{signals.kill();reject(new Error('Peer signaling did not start'));},10000);
 signals.once('message',port=>{clearTimeout(timer);resolve(port);});
});
let browser,vite;
try {
 const turn=process.env.RPG_EARTH_TURN_URL;
 const test3D=process.env.RPG_PUBLISHED_ROOM_3D==='1';
 const ice=JSON.stringify(turn?[{urls:turn,username:'earth-test',credential:'earth-test-password'}]:[]);
 const peerEnv={VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:String(port),VITE_RPG_PEER_PATH:'/rpg-build-test',VITE_RPG_PEER_SECURE:'false',VITE_RPG_ICE_SERVERS:ice,VITE_ONLINE_SERVER_URL:''};
 vite=await createServer({appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
   optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs','lucide-react']},
   define:Object.fromEntries(Object.entries(peerEnv).map(([key,value])=>['import.meta.env.'+key,JSON.stringify(value)])),
   server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
   plugins:[{name:'test-rpg-build-room',configureServer(v){v.middlewares.use('/build-room-test',async(req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await v.transformIndexHtml(req.originalUrl,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-published-build-room.tsx"></script>'));
   });}}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/build-room-test';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection',...(test3D?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[])]});

 const pageErrors=[];
 const make=async (touch,view='2D')=>{
  const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch});
  await context.route(/^https:\//,route=>route.abort());
  await context.addInitScript(mapView=>localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView,mapQuality:'low'})),view);
  const page=await context.newPage();page.setDefaultTimeout(40000);
  page.on('pageerror',error=>{pageErrors.push(error.message);console.error('room page error:',error.message);});
  return {page,context,hit:el=>touch?el.tap():el.click(),b:(name,scope=page)=>scope.getByRole('button',{name,exact:true})};
 };
 const host=await make(false,test3D?'3D':'2D'),guest=await make(true),third=await make(false),late=await make(false);
 const {page:h,hit,b}=host,g=guest.page,t=third.page;
 const read=page=>page.evaluate(()=>{const r=window.publishedRoom;const w=r?.world;
  return {started:w?.started, seats:r?.publishedBuildStatus, name:w?.players[r.selfId]?.name,
    stock:w?.players[r.selfId]?.life.bag.plank, roomCode:r?.code};
 });
 const readOriginal=()=>h.evaluate(()=>localStorage.getItem('rpg-create-mode-projects-v2'));
 try {
  await h.goto(url);
  await hit(b('クリエイトモード'));
  assert.equal(await b('ゲームをつくる（β）').count(),1);
  assert.equal(await b('作品をオンラインで開催').count(),0,'work hosting must not appear outside the beta editor');
  await hit(b('ゲームをつくる（β）'));
  await hit(b('建築サンプルから作る'));
  const settings=h.getByRole('region',{name:'ゲーム設定（β）'});
  await settings.getByLabel('最少開始人数',{exact:true}).fill('3');
  await settings.getByLabel('最大参加人数',{exact:true}).fill('3');
  await hit(b('変更を保存',settings));
  await settings.getByRole('status').getByText('設定を保存しました。').waitFor();
  await hit(b('戻る',settings));
  const original=await readOriginal();
  assert(original&&JSON.parse(original).projects.length===1);
  await hit(b('作品をオンラインで開催'));
  const confirm=h.getByRole('dialog',{name:'作品をオンラインで開催'});
  await confirm.getByRole('checkbox').check();
  await hit(b('部屋を作る',confirm));
  await h.getByLabel('冒険者の名前',{exact:true}).fill('建築ホスト');
  await hit(b('オンラインの部屋を作る',h.locator('.rpg-entry-form')));
  const waiting=h.locator('.rpg-waiting-lobby');
  const title='はじめての建築';
  await waiting.getByRole('heading',{name:title,exact:true}).waitFor();
  assert.equal(await h.getByRole('button',{name:'観戦モードにする',exact:true}).count(),0);
  const code=await waiting.locator('.rpg-room-code').innerText();
  assert.match(code,/^[0-4][0-9]{5}$/);
  console.log('PASS: saved project opens a host waiting room');
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.capacity===3);
  assert.equal(await b('ゲーム開始').isDisabled(),true);
  await g.goto(url+'?rpgRoom='+code+'&hero=caretaker');
  await guest.page.getByLabel('参加名',{exact:true}).fill('建築ゲスト');
  await guest.hit(guest.b('参加する'));
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.players===2);
  await h.waitForFunction(()=>Object.values(window.publishedRoom?.world?.players||{}).some(p=>p.publishedBuildProtagonist==='high-school-caretaker'));
  await guest.hit(guest.b('準備OK'));
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.readyPlayers===2);
  assert.equal(await b('ゲーム開始').isDisabled(),true,'2 ready still below configured minimum of 3');
  await t.goto(url+'?rpgRoom='+code);
  await t.getByLabel('参加名',{exact:true}).fill('建築ゲスト2');
  await third.hit(third.b('参加する'));
  await Promise.all([h,g,t].map(p=>p.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.connectedPlayers===3)));
  assert.deepEqual((await Promise.all([h,g,t].map(read))).map(x=>x.roomCode),[code,code,code]);
  await Promise.all([g,t].map(page=>page.locator('.rpg-waiting-lobby').getByRole('heading',{name:title,exact:true}).waitFor()));
  assert.equal(await b('ゲーム開始').isDisabled(),true,'every guest must be ready');
  await third.hit(third.b('準備OK'));
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.canStart===true);
  await guest.hit(guest.b('準備を取り消す'));
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.canStart===false);
  assert.equal(await b('ゲーム開始').isDisabled(),true,'withdrawing readiness disables start again');
  await guest.hit(guest.b('準備OK'));
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.canStart===true);
  console.log('PASS: three independent browser sessions, host plus both guests required, ready toggle gates start');
  await h.screenshot({path:join(output,'published-waiting-room.png')});
  await hit(b('ゲーム開始'));
  await Promise.all([h,g,t].map(p=>p.waitForFunction(()=>window.publishedRoom?.world?.started)));
  const hostScene=h.getByTestId('rpg-world-3d');
  if(test3D){
   await hostScene.waitFor();
   await h.waitForFunction(()=>Number(JSON.parse(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.renderStats||'{}').triangles)>0);

   assert.equal(await g.getByTestId('rpg-world-3d').count(),0,'touch guest deliberately stays in 2D');
  }
  assert.equal((await read(g)).stock,8);
  await g.evaluate(()=>window.publishedRoom.send({type:'voxel-break',x:16,y:2,z:12}));
  await Promise.all([h,t].map(p=>p.waitForFunction(()=>window.publishedRoom?.world?.voxels?.edits?.['16,2,12']===null)));
  await g.waitForFunction(()=>window.publishedRoom?.world?.players[window.publishedRoom.selfId]?.life?.bag?.stone===1);
  await h.evaluate(()=>window.publishedRoom.send({type:'voxel-place',x:16,y:2,z:12,block:'plank'}));
  await Promise.all([g,t].map(p=>p.waitForFunction(()=>window.publishedRoom?.world?.voxels?.edits?.['16,2,12']==='plank')));
  assert.equal((await read(h)).stock,7);
  assert.equal(await readOriginal(),original);
  await late.page.goto(url+'?rpgRoom='+code);
  await late.page.getByLabel('参加名',{exact:true}).fill('あとから参加');
  await late.hit(late.b('参加する'));
  await late.page.getByText('この建築ワールドは新しく参加できません。',{exact:true}).waitFor();
  assert.equal(await late.page.locator('.rpg-room-code').count(),0);
  assert.equal((await read(h)).seats.players,3);
  if(test3D)await hostScene.waitFor();
  await h.screenshot({path:join(output,test3D?'published-build-playing-3d.png':'published-build-playing.png')});
  const guestId=await g.evaluate(()=>window.publishedRoom.selfId);
  const oldGuestConnection=await g.evaluateHandle(()=>window.publishedRoom.connections.get('host'));
  await g.evaluate(conn=>conn.peerConnection.close(),oldGuestConnection);
  await g.waitForFunction(({id,old})=>{
   const room=window.publishedRoom, p=room?.world?.players[id];
   return room?.selfId===id&&room?.connections.get('host')!==old&&room?.connections.get('host')?.open&&p?.life?.bag?.stone===1;
  },{id:guestId,old:oldGuestConnection});
  await oldGuestConnection.dispose();
  assert.equal((await read(h)).seats.players,3);
  assert.equal((await read(g)).stock,8);
  assert.equal(await g.evaluate(()=>window.publishedRoom.world.voxels.edits['16,2,12']),'plank');
  assert.equal((await read(t)).started,true,'existing peers stay in the match');
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.connectedPlayers===3);
  await g.evaluate(()=>window.publishedRoom.send({type:'voxel-break',x:16,y:2,z:12}));
  await Promise.all([h,t].map(p=>p.waitForFunction(()=>window.publishedRoom?.world?.voxels?.edits?.['16,2,12']===null)));
  assert.equal(await readOriginal(),original);
  if(test3D){
   // Everyone starts on the same tile; move the guest into view using a regular game action.
   const startMoves=await g.evaluate(()=>window.publishedRoom.world.players[window.publishedRoom.selfId].moveCount);
   for(const [dx,dy] of [[0,-1],[-1,0],[0,1],[1,0]]){
    await g.evaluate(({dx,dy})=>window.publishedRoom.send({type:'move',dx,dy}),{dx,dy});
    try{await g.waitForFunction(n=>window.publishedRoom.world.players[window.publishedRoom.selfId].moveCount>n,startMoves,{timeout:1000});break;}catch{}
   }
   await h.waitForFunction(()=>{const d=document.querySelector('[data-testid="rpg-world-3d"]')?.dataset;
    return d?.protagonist==='high-school-warrior'&&d.protagonistReady==='true'&&d.remoteProtagonists?.includes('high-school-caretaker');});
   await h.screenshot({path:join(output,'published-build-protagonists-3d.png')});
   console.log('PASS: host and mobile guest render their distinct selected GLB protagonists in the same 3D world');
  }
  assert.deepEqual(pageErrors,[]);
  console.log('PASS: automatic guest reconnect preserves identity, inventory and shared blocks');
  console.log('PASS: saved project through title and waiting room, 3-seat readiness, real break/place sync, fixed starter stock, originals unchanged and late join blocked.');
 }catch(error){
  for(const [kind,client] of [['host',host],['guest',guest],['third',third],['late',late]]){
   console.error(kind,await client.page.getByTestId('rpg-world-3d').evaluate(el=>({...el.dataset}),{timeout:500}).catch(()=>null),client.page.url(),(await client.page.locator('body').innerText().catch(()=>'' )).slice(0,1400));
  }
  throw error;
 }finally{await Promise.all([host,guest,third,late].map(x=>x.context.close()));}
}finally{await browser?.close();await vite?.close();signals.kill();}
