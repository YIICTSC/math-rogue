import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {chromium} from 'playwright';

// Real PeerJS + local signaling, with a fresh certificate and no STUN/TURN.
// This covers actual RTCDataChannels on one host, not Internet/NAT or deployment.
const require=createRequire(process.env.ISLAND_PEER_TOOLS?join(process.env.ISLAND_PEER_TOOLS,'package.json'):import.meta.url);
const {PeerServer}=require('peer');
const bundle=await build({stdin:{contents:`
 import {createNativeIslandHousingAdapter} from './src/mini-games/gakuro-island/IslandHostHousingEntry';
 import {islandVisitPeerCode} from './src/mini-games/gakuro-island/islandVisitPeerTransport';
 import {islandVisitNativeHousingSite} from './src/mini-games/gakuro-island/islandVisitNativeHousingSite';
 import {canWalk,createIslandWithFacilityPlan,getIslandForState,readIslandSave,writeIslandSave} from './src/mini-games/gakuro-island/engine';
 import {islandFieldStationWorld} from './src/mini-games/gakuro-island/islandFieldStations';
 import {createIslandLodgeTraversal} from './src/mini-games/gakuro-island/islandLodgeRuntimeSafety';
 import {canStepOnIslandSurface} from './src/mini-games/gakuro-island/islandHighlandRamp';
 const params=new URLSearchParams(location.search);
 const slotKey='testing:native-island-slot';
 const isHost=params.has('host');
 if(isHost&&!localStorage.getItem(slotKey)){
  const slot=createIslandWithFacilityPlan({seed:'ribbon-river',name:'test-island',playerName:'test-player',mode:'real'},0);
  localStorage.setItem(slotKey,writeIslandSave({...slot,cottageSaveGeneration:'a'.repeat(32)}));
 }
 const readHost=()=>readIslandSave(localStorage.getItem(slotKey));
 const adapter=createNativeIslandHousingAdapter({readHost,prepareHost:readHost,db:indexedDB,options:{
   host:'127.0.0.1',port:Number(params.get('broker')),path:'/fixture',secure:true,config:{iceServers:[]},
 }});
 globalThis.fixture={adapter,short:islandVisitPeerCode,edges(dirs){
  const slot=readHost();if(!slot)return [];
  const world=islandFieldStationWorld(slot);
  const lodge=slot.lodgeConstruction?createIslandLodgeTraversal(slot):undefined;
  const placed=new Set((slot.outdoorFixtures??[]).map(p=>p.x+','+p.z));
  const walk=p=>canWalk(world,p)&&!lodge?.blocks(p)&&!placed.has(p.x+','+p.z);
  return world.tiles.flatMap(({x,z})=>dirs.flatMap(([d,[dx,dz]])=>
   canStepOnIslandSurface(slot,{x,z},{x:x+dx,z:z+dz},walk)?[x+','+z+','+d]:[]));
 },sites(){
  const slot=readHost();if(!slot)return [];
  const valid=islandVisitNativeHousingSite(slot);
  return getIslandForState(slot).tiles.filter(({x,z})=>valid(x,z)).map(({x,z})=>({x,z}));
 }};
`,loader:'ts',resolveDir:process.cwd()},bundle:true,outfile:'fixture.js',format:'esm',platform:'browser',nodePaths:process.env.ISLAND_PEER_TOOLS?[join(process.env.ISLAND_PEER_TOOLS,'node_modules')]:[],jsx:'automatic',write:false});
const temporary=await mkdtemp(join(tmpdir(),'island-peer-test-'));
const key=join(temporary,'key.pem'),cert=join(temporary,'cert.pem');
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',key,'-out',cert],{stdio:'ignore'});
const tls={key:await readFile(key),cert:await readFile(cert)};
const broker=await new Promise(resolve=>PeerServer({host:'127.0.0.1',port:0,path:'/fixture',ssl:tls,allow_discovery:false},resolve));
const web=createServer(tls,(req,res)=>{
 if(req.url==='/fixture.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles.find(f=>f.path.endsWith('.js')).text);return;}
 res.setHeader('Content-Type','text/html');res.end('<!doctype html><script type="module" src="/fixture.js"></script>');
});
await new Promise(resolve=>web.listen(0,'127.0.0.1',resolve));
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const same=(a,b)=>a?.x===b?.x&&a?.z===b?.z;
const step=(p,[dx,dz])=>({x:p.x+dx,z:p.z+dz});
const walkable=(map,p)=>p.x>=0&&p.z>=0&&p.x<map.width&&p.z<map.height&&!['sea','river'].includes(map.terrain[p.z*map.width+p.x]);
const wait=(p,callback,arg)=>p.waitForFunction(callback,arg,{timeout:14_000});
const state=p=>p.evaluate(()=>fixture.adapter.getSnapshot());
const live=p=>p.evaluate(()=>fixture.adapter.live.getSnapshot());
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns']});
 const contexts=await Promise.all([browser.newContext({ignoreHTTPSErrors:true}),browser.newContext({ignoreHTTPSErrors:true,hasTouch:true,isMobile:true,viewport:{width:390,height:844}})]);
 // Observe only channel status; there is no fake Peer, socket, or packet relay.
 for(const c of contexts)await c.addInitScript(()=>{
  const connections=[];
  const Native=globalThis.RTCPeerConnection;
  globalThis.RTCPeerConnection=class extends Native{constructor(...args){super(...args);connections.push(this);}};
  globalThis.testRTCStates=async()=>await Promise.all(connections.map(async c=>({connection:c.connectionState,ice:c.iceConnectionState,gathering:c.iceGatheringState,candidates:[...await c.getStats()].filter(([,s])=>s.type==='local-candidate').length})));
  globalThis.testRTC=()=>connections.some(c=>c.connectionState==='connected'&&c.sctp?.state==='connected');
 });
 const [host,guest]=await Promise.all(contexts.map(c=>c.newPage()));
 const errors=[];for(const p of [host,guest])p.on('pageerror',error=>errors.push(error.message));
 const base='https://127.0.0.1:'+web.address().port+'/?broker='+broker.address().port;
 const open=async()=>{
  await Promise.all([host.goto(base+'&host=1'),guest.goto(base)]);
  for(const p of [host,guest])await wait(p,()=>globalThis.fixture?.adapter.getSnapshot().phase==='idle');
  await host.evaluate(()=>fixture.adapter.open({confirmed:true}));
  await wait(host,()=>fixture.adapter.getSnapshot().phase==='hosting');
  const code=await host.evaluate(()=>fixture.short(fixture.adapter.getSnapshot().code));
  assert.match(code,/^[A-F0-9]{10}$/);
  await guest.evaluate(code=>fixture.adapter.request('H-'+code),code);
  try{
   await wait(guest,()=>fixture.adapter.getSnapshot().phase==='waiting');
   await wait(host,()=>fixture.adapter.getSnapshot().guests.some(g=>!g.approved));
  }catch(error){
   const rtc=await Promise.all([host,guest].map(p=>p.evaluate(()=>testRTCStates())));
   console.error('No local peer request received.',JSON.stringify({host:(await state(host)).phase,guest:(await state(guest)).phase,rtc}));
   throw error;
  }
  assert.equal((await state(guest)).map,undefined,'no terrain before approval');
  assert.equal(await live(guest),null,'no live positions before approval');
  const seat=(await state(host)).guests.find(g=>!g.approved).seat;
  await host.evaluate(seat=>fixture.adapter.decide('approve',seat),seat);
  await wait(guest,()=>fixture.adapter.getSnapshot().phase==='viewing'&&fixture.adapter.housing.own()!==null&&fixture.adapter.live.getSnapshot()?.players.length===2);
  await wait(host,()=>fixture.adapter.live.getSnapshot()?.players.length===2);
  for(const p of [host,guest])await wait(p,()=>testRTC());
  return {code,seat};
 };
 const first=await open();
 console.log('PASS: independent Chromium contexts connected via genuine RTCDataChannel');
 const project=(s)=>s.players.find(p=>p.slot===s.self);
 const map=(await state(guest)).map;
 assert.deepEqual(Object.keys(map).sort(),['access','height','terrain','version','width']);
 const edges=new Set(await host.evaluate(dirs=>fixture.edges(dirs),Object.entries(dirs)));
 const edge=(p,d)=>edges.has(p.x+','+p.z+','+d);
 const move=async(page,peer,direction,expected)=>{
  await sleep(275);
  const slot=(await live(page)).self;
  assert.equal(await page.evaluate(dir=>fixture.adapter.live.move(dir),direction),true);
  for(const p of [page,peer])await wait(p,([slot,x,z])=>fixture.adapter.live.getSnapshot()?.players.some(p=>p.slot===slot&&p.x===x&&p.z===z),[slot,expected.x,expected.z]);
 };
 const hs=await live(host);
 const initialHost=project(hs);
 const hostStep=Object.entries(dirs).find(([name,d])=>{const p=step(initialHost,d);return edge(initialHost,name)&&walkable(map,p)&&!hs.players.some(q=>same(q,p));});
 assert(hostStep,'fixture has walkable neighbor for host');
 await move(host,guest,hostStep[0],step(initialHost,hostStep[1]));
 const sites=await host.evaluate(()=>fixture.sites());
 const gs=await live(guest);
 const start=project(gs);
 const parkedHost=gs.players.find(p=>p.slot!==gs.self);
 const reachable=(p)=>walkable(map,p)&&!same(p,parkedHost);
 // Find a real native plot within a few cardinal steps of the guest.
 const keyOf=p=>p.x+','+p.z;
 const seen=new Set([keyOf(start)]),queue=[{p:start,path:[]}];
 let target;
 for(let i=0;i<queue.length&&!target;i++){
  const {p,path}=queue[i];
  for(const [d,delta] of Object.entries(dirs)){
   const q=step(p,delta);
   if(!edge(p,d)||!reachable(q)||seen.has(keyOf(q)))continue;
   if(sites.some(s=>same(s,q))&&path.length){target={lot:q,edge:d,approach:p,path};break;}
   seen.add(keyOf(q));queue.push({p:q,path:[...path,{d,p:q}]});
  }
 }
 assert(target,'fixture has reachable native cottage site');
 assert.equal(await guest.evaluate(p=>fixture.adapter.housing.edit({kind:'place',...p,style:'mint'}),target.lot),true);
 await wait(guest,()=>fixture.adapter.housing.own()?.revision===1);
 const lot={...target.lot,style:'mint'};
 assert.deepEqual(await guest.evaluate(()=>fixture.adapter.housing.own().own),lot);
 for(const p of [host,guest])await wait(p,({x,z})=>fixture.adapter.live.getSnapshot()?.plots.some(p=>p.x===x&&p.z===z),lot);
 for(const {d,p} of target.path)await move(guest,host,d,p);
 await sleep(300);
 await guest.evaluate(dir=>fixture.adapter.live.move(dir),target.edge);
 await sleep(450);
 assert(same(project(await live(guest)),target.approach),'cottage blocks guest step');
 assert(same((await live(host)).players.find(p=>p.slot===gs.self),target.approach),'host agrees guest did not cross plot');
 await host.evaluate(seat=>fixture.adapter.decide('revoke',seat),first.seat);
 await wait(guest,()=>fixture.adapter.live.getSnapshot()===null);
 await wait(host,()=>fixture.adapter.live.getSnapshot()?.players.length===1);
 await host.evaluate(()=>fixture.adapter.clear());
 const second=await open();
 assert.notEqual(first.code,second.code);
 assert.deepEqual(await guest.evaluate(()=>fixture.adapter.housing.own().own),lot);
 for(const p of [host,guest])await wait(p,({x,z})=>fixture.adapter.live.getSnapshot()?.plots.some(p=>p.x===x&&p.z===z),lot);
 assert.deepEqual(errors,[]);
 console.log('PASS: bidirectional co-walk, native cottage collision, revocation and same-origin reload/new-invite restoration');
}finally{
 await browser?.close();
 web.closeAllConnections();broker.closeAllConnections();
 await Promise.all([new Promise(resolve=>web.close(resolve)),new Promise(resolve=>broker.close(resolve))]);
 await rm(temporary,{recursive:true,force:true});
}
// PeerServer v1 retains internal housekeeping timers after HTTP close.
process.exit(0);
