import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({entryPoints:['src/mini-games/gakuro-island/islandVisitSignalConfig.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {islandVisitSignalOptions: options}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const valid={VITE_ISLAND_VISIT_PEER:'1',VITE_ISLAND_VISIT_PEER_HOST:'0.peerjs.com',VITE_APP_PLATFORM:'web'};
assert.deepEqual(options(valid),{host:'0.peerjs.com',path:'/',port:443,secure:true});
for(const override of [
 {VITE_ISLAND_VISIT_PEER:'0'}, {VITE_APP_PLATFORM:'ios'}, {VITE_ISLAND_VISIT_PEER_HOST:''},
 {VITE_ISLAND_VISIT_PEER_HOST:'https://example.com'}, {VITE_ISLAND_VISIT_PEER_HOST:'example.com:123'},
 {VITE_ISLAND_VISIT_PEER_HOST:'-example.com'}, {VITE_ISLAND_VISIT_PEER_PORT:'443.0'},
 {VITE_ISLAND_VISIT_PEER_PORT:'65536'}, {VITE_ISLAND_VISIT_PEER_PATH:'/../peer'}, {VITE_ISLAND_VISIT_PEER_PATH:'/foo?bar=1'},
])assert.equal(options({...valid,...override}),null);
assert.equal(options({VITE_ISLAND_VISIT_PEER:'1',VITE_RPG_PEER_HOST:'other-game.example'}),null);
assert.deepEqual(options({...valid,VITE_RPG_PEER_PORT:'8000',VITE_TENNIS_ICE_SERVERS:'ignored'}),options(valid));
assert.deepEqual(options({...valid,VITE_ISLAND_VISIT_PEER_PORT:'8443',VITE_ISLAND_VISIT_PEER_PATH:'/peerjs/rooms'}),{host:'0.peerjs.com',path:'/peerjs/rooms',port:8443,secure:true});
console.log('PASS: dedicated opt-in; no sports or RPG fallback; validated HTTPS signaling config');
