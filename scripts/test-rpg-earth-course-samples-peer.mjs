// Real PeerJS/WebRTC data channels in Chromium. The wide test isolates map sources from networking.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {deflateSync} from 'node:zlib';
import {createServer} from 'vite';
import {chromium} from 'playwright';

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
    logLevel:'error',cacheDir:'.vite-earth-courses-peer',optimizeDeps:{noDiscovery:true,include:['peerjs']},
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
    args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection']});
  const page=await browser.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.text().startsWith('WebRTC admitted'))console.log(message.text());});
  const dem=elevationPng();
  await page.route(/^https:\/\/cyberjapandata\.gsi\.go\.jp\/xyz\/.+_png\//,
    route=>route.fulfill({status:200,contentType:'image/png',body:dem}));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__earth-peer');
  await page.waitForFunction(()=>window.Room&&window.peerConfig);
  assert.equal(await page.evaluate(()=>window.peerConfig),'127.0.0.1');


  const result=await page.evaluate(async()=>{
    const host=new window.Room(()=>{},()=>{}),guest=new window.Room(()=>{},()=>{});
    const pause=(ms=50)=>new Promise(r=>setTimeout(r,ms));
    const until=async(fn,label)=>{
      for(let i=0;i<350;i++){if(fn())return;await pause();}
      throw Error(label);
    };
    const send=(room,action)=>room.send({type:'code-lab',...action});
    const state=room=>room.world?.codeLabCourse;
    try{
      const project=window.makeEarthProject('Earth sample peer test',{lat:35.72680876,lon:140.34310815});
      await host.createAtlas('Host',project,undefined,{type:'FeatureCollection',features:[]});
      await guest.join('H-'+host.code,'Guest');
      host.send({type:'rpg-start'});
      await until(()=>guest.world?.started,'world did not start');
      send(host,{command:'course-sample',sample:'coop',solo:false,language:0});
      await until(()=>state(guest)?.phase==='lobby','guest did not receive the sample');
      const id=state(guest).id;
      send(guest,{command:'course-join',course:id});
      await until(()=>state(host)?.players[guest.selfId],'host did not receive guest ready');
      send(host,{command:'course-start',course:id});
      await until(()=>state(guest)?.phase==='running'&&Date.now()>=(state(guest).startsAt??0),'sample start failed');
      const move=async(room,cell)=>{
       const id=room.selfId;
       for(let i=0;i<40;i++){
        const p=host.world.players[id],at=p.position3D??{x:p.x,z:p.y};
        const x=Math.floor(at.x),z=Math.floor(at.z);
        if(x===cell.x&&z===cell.z)return;
        const dx=Math.sign(cell.x-x),dy=dx?0:Math.sign(cell.z-z);
        room.send({type:'move',dx,dy});
        await pause(240);
       }
       throw Error('authoritative walk did not reach '+JSON.stringify(cell));
      };
      const course=state(host);
      for(let i=0;i<course.targets.length;i++)await move(i%2?guest:host,course.targets[i].cell);
      await move(guest,course.goal);
      await until(()=>state(host)?.won&&state(guest)?.won,'co-op result did not replicate');
      return {joined:Object.keys(state(guest).players).length,won:state(guest).won};
    }finally{guest.close(false);host.close(false);}
  });
  assert.deepEqual(result,{joined:2,won:true});
  assert.deepEqual(errors,[]);
  console.log('PASS real PeerJS/WebRTC Earth room: publish, join, start, walk, shared win.');
}finally{await browser?.close();await server?.close();signaling?.kill();}
