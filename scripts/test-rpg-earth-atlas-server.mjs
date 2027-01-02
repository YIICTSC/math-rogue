import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
import {createServer} from 'vite';

const fixture= `import {deflateSync} from 'node:zlib';import {readFile} from 'node:fs/promises';
const atom=(type,data)=>{const head=Buffer.alloc(8);head.writeUInt32BE(data.length);head.write(type,4);return Buffer.concat([head,data,Buffer.alloc(4)]);};
const header=Buffer.alloc(13);header.writeUInt32BE(256,0);header.writeUInt32BE(256,4);header[8]=8;header[9]=2;
const pixels=Buffer.alloc((256*3+1)*256);for(let row=0;row<256;row++)for(let col=0;col<256;col++){pixels[row*769+col*3+2]=15;pixels[row*769+col*3+3]=60;}
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),atom('IHDR',header),atom('IDAT',deflateSync(pixels)),atom('IEND',Buffer.alloc(0))]);
const network=globalThis.fetch;
const ranges=JSON.parse(await readFile('scripts/fixtures/earth-stream-ranges/receipt.json','utf8'));
globalThis.fetch=async(target,options)=>{
 if(typeof target==='string'&&target.startsWith('https://cyberjapandata.gsi.go.jp/xyz/'))return new Response(png);
 if(target===ranges.url&&process.env.EARTH_ATLAS_SERVER_OUTSIDE_PACK!=='1'){
  const range=options.headers.Range?.match(/^bytes=(\\d+)-(\\d+)$/),row=range&&ranges.list.find(x=>x.name===range[1]+'-'+range[2]);
  if(!row)return new Response('',{status:404});
  return new Response(await readFile('scripts/fixtures/earth-stream-ranges/'+row.name+'.bin'),{status:206,headers:{'Content-Range':row.content}});
 }
 return network(target,options);
};`;
const live=process.env.EARTH_ATLAS_SERVER_LIVE==='1';
const outsidePack=process.env.EARTH_ATLAS_SERVER_OUTSIDE_PACK==='1';
const port=process.env.EARTH_ATLAS_SERVER_TEST_PORT??'10141';
const args=live?[]:['--import','data:text/javascript,'+encodeURIComponent(fixture)];
const node=spawn(process.execPath,[...args,'server/dist/index.mjs'],{env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});
const clients=[];
const count=Math.min(40,Math.max(2,Number(process.env.EARTH_ATLAS_SERVER_CLIENTS)||2));
let failures='';
node.stderr.on('data',d=>{failures+=d;});
const loader=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const eventually=async(check,max=18000)=>{
  const start=Date.now();
  while(Date.now()-start<max){const result=await check();if(result)return result;await pause(30);}
  throw new Error(failures||'Timed out waiting for Earth server state');
};
const action=(client,action)=>client.socket.send(JSON.stringify({type:'action',action}));
try{
  const delta=await loader.ssrLoadModule('/src/rpg/worldDelta.ts');
  const {makeEarthProject}=await loader.ssrLoadModule('/src/rpg/earthWorld/atlas.ts');
  const {EarthChunks}=await loader.ssrLoadModule('/src/rpg/earthWorld/atlasRuntime.ts');
  const {applyEarthChunks}=await loader.ssrLoadModule('/src/rpg/earthWorld/atlasWire.ts');
  const project=makeEarthProject('Authority test',outsidePack?{lat:34.9853068888889,lon:135.758484111111}:{lat:35.72680876,lon:140.34310815});
  project.appearance='photoreal';
  await eventually(async()=>{try{return (await fetch(`http://127.0.0.1:${port}/health`)).ok;}catch{return false;}});
  const connect=async(params)=>{
    const socket=new WebSocket(`ws://127.0.0.1:${port}/online`);
    const client={socket,id:'',code:'',token:'',world:undefined,errors:[],chunks:new EarthChunks(project)};
    clients.push(client);
    socket.on('message',raw=>{
      const m=JSON.parse(raw.toString());
      if(m.type==='connected'){client.id=m.id;client.code=m.code;}
      if(m.type==='init'){client.world={...m.world,tiles:m.world.tiles.split(',')};client.token=m.resumeToken;}
      if(m.type==='state-delta'&&client.world){
        const next=delta.applyWorldDelta(client.world,m);
        if(next)client.world={...next,tiles:client.world.tiles};
        else socket.send(JSON.stringify({type:'state-resync'}));
      }
      if(m.type==='state'&&client.world)client.world={...client.world,...m.state};
      if(m.type==='earth-atlas-chunks')applyEarthChunks(client.chunks,client.world.players[client.id].position3D,m);
      if(m.type==='error'){client.errors.push(m.message);failures+=m.message+'\n';}
      if(m.type==='code-lab-report')client.report=m.report;
    });
    await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});
    socket.send(JSON.stringify({type:'connect',protocol:1,machineryProtocol:1,sandboxDeltas:1,earthAtlas:2,...params}));
    await eventually(()=>client.world,live?35000:10000);
    return client;
  };
  const startedAt=Date.now();
  const host=await connect({create:true,name:'Atlas host',earthProject:project,setup:{visualTheme:'elementary',mode:'MULTIPLICATION',answerMode:'CHOICE',difficultyLevel:1}});
  const guests=await Promise.all(Array.from({length:count-1},(_,i)=>connect({code:host.code,name:'Atlas guest '+(i+1)})));
  const guest=guests[0];
  action(host,{type:'rpg-start'});
  await eventually(()=>clients.every(client=>client.world.started&&client.chunks.size>8&&Object.keys(client.world.players).length===count));
  assert.ok(clients.every(client=>client.world.earthProject.appearance==='photoreal'));
  if(outsidePack)await eventually(()=>clients.every(client=>[...client.chunks.values()].some(chunk=>chunk.status==='ready'&&chunk.track.some(Boolean))));
  const joinMs=Date.now()-startedAt;
  const position=host.world.players[host.id].position3D;
  const safe=[1,-1,2,-2].map(step=>Math.floor(position.x)+step).find(x=>{
    const column=host.chunks.column(x,Math.floor(position.z));
    return column&&!column.chunk.building[column.index]&&!column.chunk.track[column.index];
  });
  const x=safe??Math.floor(position.x)+1,z=Math.floor(position.z),y=Math.floor(position.y);
  action(host,{type:'voxel-place',x,y,z,block:'wood'});
  const k=[x,y,z].join(',');
  await eventually(()=>host.world.voxels.edits[k]==='wood'&&guest.world.voxels.edits[k]==='wood');
  action(host,{type:'code-lab',command:'run',program:{version:1,functions:[],handlers:[{event:'run',body:[
    {id:'earth-position',kind:'set',name:'z',expr:{kind:'op',name:'geoLatitude',args:[{kind:'op',name:'playerCell',args:[]}]}},
  ]}]}});
  await eventually(()=>host.report?.variables.some(([name,value])=>name==='z'&&Math.abs(value-project.lat)<.001));
  assert.notEqual(guest.report?.variables?.some(([name])=>name==='z'),true);
  const destination={x:1000,z:0};
  action(guest,{type:'voxel-earth-warp',...destination});
  await eventually(()=>guest.world.players[guest.id].position3D.x>970);
  await eventually(()=>guest.chunks.column(Math.floor(guest.world.players[guest.id].position3D.x),Math.floor(guest.world.players[guest.id].position3D.z)));
  host.socket.close();
  await eventually(()=>guest.world.hostId===guest.id);
  assert.equal(guest.world.voxels.edits[k],'wood');
  assert.deepEqual(clients.flatMap(client=>client.errors),[]);
  console.log(JSON.stringify({clients:count,joinMs,terrain:live?'live raster':'synthetic raster',features:outsidePack?'live VersaTiles archive, including tracks':'area-selected actual Tomisato range replay',chunks:guest.chunks.size,transferredAuthority:true,remoteBuild:k}));
}finally{
  for(const client of clients)client.socket.close();
  node.kill();
  await loader.close();
}
