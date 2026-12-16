// Local-only load regression for legacy Create's real PeerJS/RpgRoom path.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const count=Number(process.env.RPG_CREATE_CLASSROOM_PEERS??40);
assert(Number.isInteger(count)&&count>=3&&count<=40,'RPG_CREATE_CLASSROOM_PEERS must be 3–40');
const temp=await mkdtemp(join(tmpdir(),'rpg-create-classroom-'));
const peer=spawn(process.execPath,['--input-type=module','-e',`
 import {PeerServer} from 'peer';
 PeerServer({host:'127.0.0.1',port:0,path:'/classroom'},server=>process.send(server.address().port));
`],{stdio:['ignore','ignore','inherit','ipc']});
let server,browser;
try {
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Loopback signaling did not start')),10_000);
    peer.once('message',p=>{clearTimeout(timer);resolve(p);});
    peer.once('exit',code=>{clearTimeout(timer);reject(new Error('Loopback signaling exited: '+code));});
    peer.once('error',e=>{clearTimeout(timer);reject(e);});
  });
  const turn=process.env.RPG_CREATE_LOCAL_TURN_PORT;
  assert(!turn||/^\d{1,5}$/.test(turn)&&Number(turn)>0&&Number(turn)<=65535,
    'RPG_CREATE_LOCAL_TURN_PORT is a loopback port number only');
  const env={
    VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:String(port),VITE_RPG_PEER_PATH:'/classroom',
    VITE_RPG_PEER_SECURE:'false',VITE_ONLINE_SERVER_URL:'',
    VITE_RPG_ICE_SERVERS:JSON.stringify(turn?[{urls:'turn:127.0.0.1:'+turn,username:'classroom-test',credential:'classroom-test-password'}]:[]),
  };
  Object.assign(process.env,env);
  server=await createServer({
    configFile:false,appType:'custom',logLevel:'error',cacheDir:join(temp,'vite'),
    define:Object.fromEntries(Object.entries(env).map(([key,value])=>['import.meta.env.'+key,JSON.stringify(value)])),
    optimizeDeps:{noDiscovery:true,include:['peerjs']},
    server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
    plugins:[{name:'classroom-fixture',configureServer(s){
      s.middlewares.use('/__classroom',async(req,res)=>{
        res.setHeader('content-type','text/html; charset=utf-8');
        res.end(await s.transformIndexHtml(req.originalUrl,'<!doctype html><script type="module">import {RpgRoom} from "/src/rpg/network.ts"; import {blockAt, floorAt, protectedVoxel} from "/src/rpg/voxel.ts"; Object.assign(window,{RpgRoom,blockAt,floorAt,protectedVoxel,peerHost:import.meta.env.VITE_RPG_PEER_HOST});</script>'));
      });
    }}],
  });
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection']});
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.addInitScript(()=>{
    window.__classroomIce=[];
    const Native=window.RTCPeerConnection;
    window.RTCPeerConnection=class extends Native {
      constructor(config){
        super(config);
        const state={gathering:this.iceGatheringState,connection:this.iceConnectionState,candidates:[]};
        window.__classroomIce.push(state);
        this.addEventListener('icegatheringstatechange',()=>state.gathering=this.iceGatheringState);
        this.addEventListener('iceconnectionstatechange',()=>state.connection=this.iceConnectionState);
        this.addEventListener('icecandidate',e=>{if(e.candidate)state.candidates.push(e.candidate.type);});
      }
    };
  });
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__classroom');
  await page.waitForFunction(()=>window.RpgRoom);
  assert.equal(await page.evaluate(()=>window.peerHost),'127.0.0.1');
  let timer;
  const run=page.evaluate(async ({count})=>{
    const tracked=[], room=(label)=>{
      const status=[], client=new window.RpgRoom(()=>{},s=>{if(s)status.push(s);});
      tracked.push({client,label,status});return client;
    };
    const wait=async(label,predicate,ms=30_000)=>{
      const end=performance.now()+ms;
      while(!predicate()){
        if(performance.now()>end)throw new Error(label+' timed out: '+JSON.stringify(tracked.map(({label,client,status})=>
          [label,Object.keys(client.world?.players??{}).length,status.slice(-2)])));
        await new Promise(resolve=>setTimeout(resolve,40));
      }
    };
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const check=(ok,message)=>{if(!ok)throw new Error(message);};
    const setup={visualTheme:'high-school',mode:'MULTIPLICATION',answerMode:'CHOICE',difficultyLevel:1};
    const profile=(gold=0)=>({hp:72,maxHp:72,gold,deck:[],deckSize:0,character:'WARRIOR',image:''});
    const peers=[room('Host')], host=peers[0];
    const rejected=async(label,action,match)=>{
      const probe=room(label);
      try {await action(probe);throw new Error('Unexpectedly admitted: '+label);}
      catch(e){check(match.test(e.message),label+' returned '+e.message);}
      finally{probe.close(false);}
    };
    const timings={};
    try {
      await host.create('Host',setup,0,'COOP',true);
      check(host.transport==='host'&&host.world.creative&&!host.world.creativeScenario,'Expected legacy Creative over PeerJS');
      const code=host.code;
      // Choose an unused address in the local six-digit host namespace.
      const missing=code==='000000'?'000001':'000000';
      await rejected('wrong code',p=>p.join('H-'+missing,'Missing'),/見つからない|peer-unavailable/);
      const start=performance.now();
      const join=async i=>{
        const label='Student '+i, p=room(label);
        let incoming;
        await p.prepareInviteJoin('H-'+code,label,v=>incoming=v).catch(e=>{throw new Error(label+' failed to prepare local room: '+e.message+'; recent ICE '+JSON.stringify(window.__classroomIce.slice(-4)),{cause:e});});
        check(p.world===null||!p.world, 'Preparing invite must not share the world yet');
        check(incoming?.mode===setup.mode,'Invite did not receive host learning settings');
        p.enterWorld(profile());
        await wait(label+' joins',()=>p.world?.players[p.selfId]&&host.world.players[p.selfId]);
        return p;
      };
      // Bounded concurrent join batches model several pupils submitting together.
      for(let i=1;i<count;i+=5)peers.push(...await Promise.all(
        Array.from({length:Math.min(5,count-i)},(_,n)=>join(i+n))));
      await wait('Roster converges',()=>peers.every(p=>Object.keys(p.world?.players??{}).length===count));
      timings.joinMs=Math.round(performance.now()-start);
      check(new Set(peers.map(p=>p.selfId)).size===count,'Independent peers must have distinct identities');
      check(peers.every(p=>same(p.world.setup,host.world.setup)), 'Host/guest settings mismatch');
      if(count===40){
        await rejected('41st client',p=>p.join('H-'+code,'Capacity probe'),/満員/);
        check(Object.keys(host.world.players).length===40,'41st connection changed admitted players');
      }
      const first=peers[1];
      first.send({type:'rpg-start'});
      first.send({type:'native-profile',profile:profile(7)});
      await wait('Guest command barrier',()=>host.world.players[first.selfId].gold===7);
      check(!host.world.started,'Guest could start the host room');
      host.send({type:'rpg-start'});
      await wait('Shared start',()=>peers.every(p=>p.world.started&&p.world.deadlineAt===host.world.deadlineAt));

      // Flight toggle is permitted in old Create and supplies a genuine state
      // transition for every participant amid a bounded burst.
      const flightStart=performance.now();
      for(const p of peers)p.send({type:'voxel-creative-flight'});
      await wait('Flight converges',()=>peers.every(p=>peers.every(q=>p.world.players[q.selfId]?.creativeFlight)));
      timings.flightFanoutMs=Math.round(performance.now()-flightStart);
      const bursts=[];
      for(let n=2;n<=9;n++){
        const before=performance.now();
        for(const p of peers)p.send({type:'native-learning',correctAnswers:n});
        await wait('Update burst '+n,()=>peers.every(p=>peers.every(q=>p.world.players[q.selfId]?.correctAnswers===n)));
        bursts.push(Math.round(performance.now()-before));
      }
      timings.updateFanoutMs=bursts;

      // Find a real empty voxel in range and exercise the normal mutation path.
      const pos=host.world.players[host.selfId];
      const near=pos.position3D??{x:pos.x+0.5,z:pos.y+0.5};
      const occupied=new Set(Object.values(host.world.players).map(p=>p.x+','+p.y));
      let voxel;
      for(let dz=-3;dz<=3&&!voxel;dz++)for(let dx=-3;dx<=3&&!voxel;dx++){
        const x=Math.floor(near.x)+dx,z=Math.floor(near.z)+dz;
        if(Math.hypot(x+.5-near.x,z+.5-near.z)>2.5||occupied.has(x+','+z)||window.protectedVoxel(host.world,x,z))continue;
        const y=window.floorAt(host.world,x,z,20);
        if(Number.isInteger(y)&&!window.blockAt(host.world,x,y,z)&&window.blockAt(host.world,x,y-1,z))voxel={x,y,z};
      }
      check(voxel,'No nearby buildable baseline cell at '+JSON.stringify(near));
      const key=[voxel.x,voxel.y,voxel.z].join(',');
      const editStart=performance.now();
      host.send({type:'voxel-place',...voxel,block:'wood'});
      await wait('Placed block in all views',()=>peers.every(p=>p.world.voxels?.edits[key]==='wood'));
      timings.placementFanoutMs=Math.round(performance.now()-editStart);

      const leaver=peers.pop(), id=leaver.selfId;
      leaver.close(false);
      await wait('Leave converges',()=>peers.every(p=>!p.world.players[id]&&Object.keys(p.world.players).length===count-1));
      const late=await join('late');peers.push(late);
      await wait('Late join convergence',()=>peers.every(p=>Object.keys(p.world.players).length===count));
      check(late.world.started&&late.world.voxels.edits[key]==='wood','Late join did not receive live edit and start');

      // Close the channel without a graceful leave, retaining the live client object.
      const resumed=peers[1], resumeId=resumed.selfId;
      resumed.connections.get('host').close();
      await wait('Unplanned loss detected',()=>tracked.find(t=>t.client===resumed).status.some(s=>s.includes('復旧')));
      await wait('Unplanned loss reconnects',()=>resumed.connections.get('host')?.open&&!resumed.reconnecting&&
        peers.every(p=>Object.keys(p.world.players).length===count),42_000);
      check(resumed.selfId===resumeId&&resumed.world.players[resumeId]?.correctAnswers===9&&
        resumed.world.voxels.edits[key]==='wood','Reconnect lost identity/state');
      resumed.send({type:'native-learning',correctAnswers:10});
      await wait('Resumed peer can act',()=>peers.every(p=>p.world.players[resumeId]?.correctAnswers===10));
      return {suite:'legacy-create-peer-baseline',count,overCapacityRejected:count===40,transport:'real PeerJS/WebRTC loopback',
        ...timings,correctAnswerBursts:bursts.length,lateJoin:true,guestReconnect:true};
    }finally{for(const {client} of tracked.slice().reverse())client.close(false);}
  },{count});
  const result=await Promise.race([run,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Classroom run exceeded 180 s')),180_000);})])
    .finally(()=>clearTimeout(timer));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result));
}finally{
  await browser?.close();
  await server?.close();
  peer.kill('SIGTERM');
  await rm(temp,{force:true,recursive:true});
}
