import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';

const {outputFiles:[file]}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/islandVisitBrowserAdapter';
 export * from './src/mini-games/gakuro-island/islandVisitPreview';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {createIslandVisitBrowserAdapter,createIslandVisitPreview,islandVisitLoopbackUrl}=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
const local={dev:true,enabled:'1',port:'18900',hostname:'127.0.0.1',protocol:'http:'};
assert.equal(islandVisitLoopbackUrl(local),'ws://127.0.0.1:18900/island-visit-loopback');
for(const invalid of [{dev:false},{enabled:undefined},{enabled:'true'},{port:'0'},{port:'01'},{port:'65536'},{port:'9/anything'},{hostname:'localhost'},{hostname:'192.168.0.2'},{protocol:'https:'}]){
 assert.equal(islandVisitLoopbackUrl({...local,...invalid}),null);
}
const map=createIslandVisitPreview({width:2,height:2,tiles:[
 {x:0,z:0,terrain:'grass'},{x:1,z:0,terrain:'sand'},{x:0,z:1,terrain:'sea'},{x:1,z:1,terrain:'path'},
]});
assert(map);
const code='90AB12345678CDEF', token='A'.repeat(43), rotated='B'.repeat(43), sockets=[];
let now=1000;
class TestSocket extends EventTarget{
 readyState=0;
 sent=[];
 send(raw){assert.equal(this.readyState,1);this.sent.push(JSON.parse(raw));}
 close(){if(this.readyState!==3){this.readyState=3;this.dispatchEvent(new Event('close'));}}
 connect(){this.readyState=1;this.dispatchEvent(new Event('open'));}
 receive(obj){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(obj)}));}
}
const adapter=createIslandVisitBrowserAdapter({now:()=>now,project:()=>map,createSocket:()=>{const s=new TestSocket();sockets.push(s);return s;}});
const state=adapter.getSnapshot;
const session=(role,newToken=token,expiresAt=2000)=>({type:'session',role,code,token:newToken,expiresAt,maxPlayers:4});
let notices=0;const off=adapter.subscribe(()=>notices++);
assert.equal(sockets.length,0);
adapter.open({confirmed:false});assert.equal(sockets.length,0);
adapter.open({confirmed:true});const host=sockets[0];assert.equal(state().phase,'opening');
host.connect();assert.deepEqual(host.sent,[{type:'open',confirmed:true,map}]);
host.receive(session('host'));host.receive({type:'roster',guests:[{seat:1,approved:false,connected:true}]});
assert.deepEqual(state(),{phase:'hosting',code,guests:[{seat:1,approved:false,connected:true}],expiresAt:2000});
assert(!JSON.stringify(state()).includes(token));
adapter.decide('approve',2);adapter.decide('approve',1);
assert.deepEqual(host.sent.slice(1),[{type:'approve',seat:1}]);
adapter.clear();assert.equal(state().phase,'idle');assert.deepEqual(host.sent.at(-1),{type:'close'});
adapter.request(code.toLowerCase());const guest=sockets[1];guest.connect();
assert.deepEqual(guest.sent,[{type:'request',code}]);
guest.receive(session('guest'));guest.receive({type:'waiting'});
assert.deepEqual(state(),{phase:'waiting',expiresAt:2000});
guest.receive({type:'roster',guests:[{seat:2,approved:true,connected:true}]});
assert.deepEqual(state(),{phase:'waiting',expiresAt:2000},'guest never sees seats');
guest.receive({type:'view',map});assert.deepEqual(state(),{phase:'viewing',map,expiresAt:2000});
guest.receive({type:'paused'});
assert.deepEqual(state(),{phase:'paused',role:'guest',canResume:false,expiresAt:2000});
guest.close();
assert.deepEqual(state(),{phase:'paused',role:'guest',canResume:true,expiresAt:2000});
adapter.resume();const rejoin=sockets[2];rejoin.connect();assert.deepEqual(rejoin.sent,[{type:'resume',code,token}]);
rejoin.receive(session('guest',rotated));rejoin.receive({type:'view',map});rejoin.close();
adapter.resume();const last=sockets[3];last.connect();assert.deepEqual(last.sent,[{type:'resume',code,token:rotated}]);
last.receive(session('guest'));last.receive({type:'closed'});
assert.deepEqual(state(),{phase:'ended'});adapter.resume();assert.equal(sockets.length,4);
adapter.request(code);const bad=sockets[4];bad.connect();
bad.receive({type:'view',map:{...map,playerName:'hidden'}});assert.equal(state().phase,'denied');
adapter.request(code);const expired=sockets[5];expired.connect();now=2100;expired.receive(session('guest'));assert.equal(state().phase,'expired');
const delivered=notices;off();adapter.clear();assert.equal(notices,delivered);
const wiring=await readFile('src/mini-games/gakuro-island/GakuroIsland.tsx','utf8');
assert(wiring.includes("import.meta.env.DEV&&import.meta.env.VITE_ISLAND_VISIT_LOOPBACK==='1'"));
assert(wiring.includes("state.mode==='real'&&!assignment&&<React.Suspense"));
assert(wiring.includes('terrain.tiles.map(({x,z,terrain})=>({x,z,terrain}))'));
console.log('PASS loopback-only opt-in; host and guest snapshots, explicit sharing, no secrets/roster to guest, pause/rejoin/token replacement, revocation and expiry.');
