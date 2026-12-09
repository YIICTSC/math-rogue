import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';

const output=process.env.RPG_PUBLISHED_ROOM_QA||await mkdtemp(join(tmpdir(),'rpg-build-room-'));
await mkdir(output,{recursive:true});
const signals=spawn(process.execPath,['--input-type=module','-e',
 "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:0,path:'/rpg-build-test'},server=>process.send(server.address().port));"
],{stdio:['ignore','ignore','inherit','ipc']});
const port=await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{signals.kill();reject(new Error('Peer signaling did not start'));},10000);
 signals.once('message',port=>{clearTimeout(timer);resolve(port);});
});
const elevation=await sharp({create:{width:256,height:256,channels:3,background:{r:0,g:15,b:160}}}).png().toBuffer();
let browser,vite;
try {
 const turn=process.env.RPG_EARTH_TURN_URL;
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
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection']});

 const make=async touch=>{
  const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch});
  await context.route(/^https:\//,route=>route.abort());
  await context.addInitScript(()=>localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'})));
  const page=await context.newPage();page.setDefaultTimeout(40000);
  page.on('pageerror',error=>console.error('room page error:',error.message));
  return {page,context,hit:el=>touch?el.tap():el.click(),b:(name,scope=page)=>scope.getByRole('button',{name,exact:true})};
 };
 const host=await make(false),guest=await make(true),late=await make(false);
 const {page:h,hit,b}=host,g=guest.page;
 const read=page=>page.evaluate(()=>{const r=window.publishedRoom;const w=r?.world;
  return {started:w?.started, seats:r?.publishedBuildStatus, name:w?.players[r.selfId]?.name,
    stock:w?.players[r.selfId]?.life.bag.plank, roomCode:r?.code};
 });
 const readOriginal=()=>h.evaluate(()=>localStorage.getItem('rpg-create-mode-projects-v2'));
 try {
  await h.goto(url);
  await hit(b('クリエイトモード'));await hit(b('ゲームをつくる（β）'));
  await hit(b('建築サンプルから作る'));
  const settings=h.getByRole('region',{name:'ゲーム設定（β）'});
  await settings.getByLabel('最少開始人数',{exact:true}).fill('2');
  await settings.getByLabel('最大参加人数',{exact:true}).fill('2');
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
  const code=await waiting.locator('.rpg-room-code').innerText();
  assert.match(code,/^[0-4][0-9]{5}$/);
  console.log('PASS: saved project opens a host waiting room');
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.capacity===2);
  assert.equal(await b('ゲーム開始').isDisabled(),true);
  await g.goto(url+'?rpgRoom='+code);
  await guest.page.getByLabel('参加名',{exact:true}).fill('建築ゲスト');
  await guest.hit(guest.b('参加する'));
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.players===2);
  console.log('PASS: independent guest browser reaches the same room');
  assert.equal(await b('ゲーム開始').isDisabled(),true,'guest readiness required');
  await guest.hit(guest.b('準備OK'));
  await b('ゲーム開始').waitFor();
  await h.waitForFunction(()=>window.publishedRoom?.publishedBuildStatus?.canStart===true);
  await h.screenshot({path:join(output,'published-waiting-room.png')});
  await hit(b('ゲーム開始'));
  await Promise.all([h,g].map(p=>p.waitForFunction(()=>window.publishedRoom?.world?.started)));
  assert.equal((await read(g)).stock,8);
  await g.evaluate(()=>window.publishedRoom.send({type:'voxel-break',x:16,y:2,z:12}));
  await h.waitForFunction(()=>window.publishedRoom?.world?.voxels?.edits?.['16,2,12']===null);
  await g.waitForFunction(()=>window.publishedRoom?.world?.players[window.publishedRoom.selfId]?.life?.bag?.stone===1);
  await h.evaluate(()=>window.publishedRoom.send({type:'voxel-place',x:16,y:2,z:12,block:'plank'}));
  await g.waitForFunction(()=>window.publishedRoom?.world?.voxels?.edits?.['16,2,12']==='plank');
  assert.equal((await read(h)).stock,7);
  assert.equal(await readOriginal(),original);
  await late.page.goto(url+'?rpgRoom='+code);
  await late.page.getByLabel('参加名',{exact:true}).fill('あとから参加');
  await late.hit(late.b('参加する'));
  await late.page.getByText('この建築ワールドは新しく参加できません。',{exact:true}).waitFor();
  assert.equal(await late.page.locator('.rpg-room-code').count(),0);
  assert.equal((await read(h)).seats.players,2);
  await h.screenshot({path:join(output,'published-build-playing.png')});
  const guestId=await g.evaluate(()=>window.publishedRoom.selfId);
  await g.evaluate(()=>window.publishedRoom.connections.get('host').peerConnection.close());
  await g.waitForFunction(id=>{
   const room=window.publishedRoom, p=room?.world?.players[id];
   return room?.selfId===id&&room?.connections.get('host')?.open&&p?.life?.bag?.stone===1;
  },guestId);
  assert.equal((await read(h)).seats.players,2);
  assert.equal((await read(g)).stock,8);
  assert.equal(await g.evaluate(()=>window.publishedRoom.world.voxels.edits['16,2,12']),'plank');
  console.log('PASS: automatic guest reconnect preserves identity, inventory and shared blocks');
  console.log('PASS: saved project through title and waiting room, 2-seat readiness, real break/place sync, fixed starter stock, originals unchanged and late join blocked.');
 }catch(error){
  for(const [kind,client] of [['host',host],['guest',guest],['late',late]]){
   console.error(kind,client.page.url(),(await client.page.locator('body').innerText().catch(()=>'' )).slice(0,1400));
  }
  throw error;
 }finally{await Promise.all([host,guest,late].map(x=>x.context.close()));}
}finally{await browser?.close();await vite?.close();signals.kill();}
