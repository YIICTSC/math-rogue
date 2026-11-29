import assert from 'node:assert/strict';import {createRegion} from '../src/rpg/earthWorld/core.mjs';import {parseFeatures} from '../src/rpg/earthWorld/vectors.mjs';import {overpassQuery,overpassFeatures,createOSMLoader,OSM_ENDPOINTS,OSM_TIMEOUT_MS} from '../src/rpg/earthWorld/providers/osm.mjs';
const r=createRegion(35.7,140.3,1024);const q=overpassQuery(r);assert(q.includes('way["building"]'));assert(q.includes('out geom'));const p={lat:35.7,lon:140.3};const fc=overpassFeatures({elements:[{type:'way',tags:{highway:'residential'},geometry:[p,{lat:35.7001,lon:140.3}]}]});assert.equal(parseFeatures(r,fc)[0].kind,'road');assert.throws(()=>overpassFeatures({elements:Array(2001).fill(null)}));assert.throws(()=>overpassQuery(createRegion(0,179.9999,1024)));console.log('PASS: bounded map feature conversion');

assert.notEqual(overpassQuery(r,{x:64,z:0}),q);
assert(q.includes('[timeout:25]'));assert.equal(OSM_TIMEOUT_MS,45000);
let clock=100000,requests=[],reply=()=>new Response(JSON.stringify({elements:[{type:'way',tags:{highway:'residential'},geometry:[p,{lat:35.7001,lon:140.3}]}]}));
const load=createOSMLoader({now:()=>clock,fetcher:async url=>{requests.push(url);return reply();}});
assert.equal((await load(r)).length,1);assert.equal((await load(r)).length,1);assert.equal(requests.length,1);assert(requests[0].startsWith(OSM_ENDPOINTS.primary));
await assert.rejects(()=>load(r,{center:{x:64,z:0},provider:'alternate'}),{code:'cooldown'});assert.equal(requests.length,1);
clock+=60000;reply=()=>new Response('',{status:429,headers:{'retry-after':'120'}});await assert.rejects(()=>load(r,{center:{x:64,z:0},provider:'alternate'}),{code:'http',status:429});assert(requests[1].startsWith(OSM_ENDPOINTS.alternate));
clock+=60000;await assert.rejects(()=>load(r,{center:{x:64,z:0}}),{code:'cooldown'});assert.equal(requests.length,2);
clock+=60000;reply=()=>new Response(JSON.stringify({elements:[],remark:'runtime error'}));await assert.rejects(()=>load(r,{center:{x:64,z:0}}),{code:'incomplete'});
clock+=60000;reply=()=>new Response(JSON.stringify({elements:[]}));assert.deepEqual(await load(r,{center:{x:64,z:0}}),[]);
clock+=60000;reply=()=>new Response('bad json');await assert.rejects(()=>load(r,{center:{x:128,z:0}}),{code:'response'});
clock+=60000;reply=()=>new Response('',{headers:{'content-length':String(3*1024*1024)}});await assert.rejects(()=>load(r,{center:{x:128,z:0}}),{code:'limit'});
clock+=60000;reply=()=>{throw new TypeError('fetch failed');};await assert.rejects(()=>load(r,{center:{x:128,z:0}}),{code:'network'});
const abort=new AbortController();abort.abort();await assert.rejects(()=>load(r,{signal:abort.signal}),{code:'timeout'});
console.log('PASS: OSM center, provider selection, cache, shared cooldown, retry-after and failure classification');
