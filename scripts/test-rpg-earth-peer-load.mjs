// Real PeerJS/WebRTC data channels in Chromium. The wide test isolates map sources from networking.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {deflateSync} from 'node:zlib';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const count=Math.min(40,Math.max(2,Number(process.env.RPG_EARTH_PEERS)||40));
const wide=process.env.RPG_EARTH_PEER_MODE==='wide';
const turn=process.env.RPG_EARTH_TURN_URL;
const ice=JSON.stringify(turn?[{urls:turn,username:'earth-test',credential:'earth-test-password'}]:[]);
const peerEnvironment={
  VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:'9047',VITE_RPG_PEER_PATH:'/earth',
  VITE_RPG_PEER_SECURE:'false',VITE_RPG_ICE_SERVERS:ice,
};
const errors=[];
let server,browser,signaling;

function elevationPng(){
  const atom=(type,data)=>{
    const header=Buffer.alloc(8);header.writeUInt32BE(data.length);header.write(type,4);
    return Buffer.concat([header,data,Buffer.alloc(4)]);
  };
  const description=Buffer.alloc(13);description.writeUInt32BE(256,0);description.writeUInt32BE(256,4);
  description[8]=8;description[9]=2;
  const pixels=Buffer.alloc((256*3+1)*256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){pixels[y*769+x*3+2]=15;pixels[y*769+x*3+3]=60;}
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),atom('IHDR',description),
    atom('IDAT',deflateSync(pixels)),atom('IEND',Buffer.alloc(0))]);
}

try{
  signaling=spawn(process.execPath,['--input-type=module','-e',
    "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:9047,path:'/earth'},()=>process.send('ready'));"],
    {stdio:['ignore','ignore','inherit','ipc']});
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('PeerJS signaling did not start')),10000);
    signaling.once('message',()=>{clearTimeout(timer);resolve();});
  });
  Object.assign(process.env,peerEnvironment);
  server=await createServer({
    logLevel:'error',cacheDir:'node_modules/.vite-earth-peer',optimizeDeps:{noDiscovery:true,include:['peerjs']},
    define:Object.fromEntries(Object.entries(peerEnvironment).map(([key,value])=>['import.meta.env.'+key,JSON.stringify(value)])),
    server:{watch:null,host:'127.0.0.1',port:0,hmr:false},
    plugins:[{name:'earth-peer-fixture',configureServer(vite){
      vite.middlewares.use('/__earth-peer',(_req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end('<script type="module" src="/scripts/fixtures/earth-peer.ts"></script>');
      });
    }}],
  });
  await server.listen();
  browser=await chromium.launch({headless:true,executablePath:process.env.RPG_QA_BROWSER,
    args:['--disable-features=WebRtcHideLocalIpsWithMdns']});
  const page=await browser.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.text().startsWith('WebRTC admitted'))console.log(message.text());});
  if(wide){
    const mock=elevationPng();
    await page.route(/^https:\/\/cyberjapandata\.gsi\.go\.jp\/xyz\/.+_png\//,
      request=>request.fulfill({status:200,contentType:'image/png',body:mock}));
  }
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__earth-peer');
  await page.waitForFunction(()=>window.Room&&window.peerConfig);
  assert.equal(await page.evaluate(()=>window.peerConfig),'127.0.0.1');

  const result=await page.evaluate(async({limit,wide})=>{
    const started=performance.now(),rooms=[];
    const host=new window.Room(()=>{},()=>{});
    rooms.push(host);
    if(wide){
      const project=window.makeEarthProject('Tomisato peer test',{lat:35.72680876,lon:140.34310815});
      await host.createAtlas('Host',project);
    }else{
      const heights=Array(window.size).fill(4),empty=heights.map(()=>0);
      await host.createEarth('Host',{version:1,lat:35.7,lon:140.3,source:'standard',baseElevation:10,
        heights,features:empty,buildingHeights:empty});
    }
    for(let i=1;i<limit;i++){
      if(i%5===1)console.log('WebRTC admitted '+i+' clients');
      const guest=new window.Room(()=>{},()=>{});
      try{await guest.join('H-'+host.code,'Guest '+i);rooms.push(guest);}
      catch(error){guest.close(false);throw error;}
    }
    const eventually=async predicate=>{
      const end=performance.now()+60000;
      while(!predicate()){
        if(performance.now()>end)throw new Error('Room synchronization timed out '+JSON.stringify({
          players:rooms.map(room=>Object.keys(room.world?.players??{}).length),
          chunks:rooms.map(room=>room.world?window.activeEarthChunks(room.world)?.size??0:0),
        }));
        await new Promise(resolve=>setTimeout(resolve,100));
      }
    };
    await eventually(()=>rooms.every(room=>Object.keys(room.world?.players??{}).length===limit));
    const joinMs=Math.round(performance.now()-started);
    let key='10,4,10';
    const syncStart=performance.now();
    if(wide){
      host.send({type:'rpg-start'});
      const here=host.world.players[host.selfId].position3D;
      const x=Math.floor(here.x)+1,y=Math.floor(here.y),z=Math.floor(here.z);
      key=[x,y,z].join(',');
      host.send({type:'voxel-place',x,y,z,block:'brick'});
    }else{
      host.world.voxels.edits[key]='brick';host.world.voxels.revision++;host.world.revision++;
    }
    if(host.world.voxels.edits[key]!=='brick')throw new Error('Authoritative placement did not apply');
    await eventually(()=>rooms.every(room=>{
      if(room.world?.voxels.edits[key]!=='brick')return false;
      if(!wide)return room.world.earthTerrain.heights[0]===4;
      const player=room.world.players[room.selfId];
      return !!window.activeEarthChunks(room.world)?.column(player.position3D.x,player.position3D.z);
    }));
    const syncMs=Math.round(performance.now()-syncStart);
    const connections=host.connections.size;
    for(const room of rooms.slice(1))room.close(false);
    host.close(false);
    return {clients:rooms.length,connections,joinMs,syncMs,terrain:wide?'wide with synthetic elevation and real Tomisato vectors':'legacy fixture'};
  },{limit:count,wide});

  assert.equal(result.clients,count);
  assert.equal(result.connections,count-1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result));
  console.log('PASS: local WebRTC client connections and authoritative terrain/edit synchronization');
}finally{
  await browser?.close();await server?.close();signaling?.kill();
}
