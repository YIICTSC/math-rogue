import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'vite';
const cacheDir = await mkdtemp(join(tmpdir(), 'point-receipt-quota-'));
const server = await createServer({ configFile:false, cacheDir, server:{ middlewareMode:true, watch:null } });
try {
const next = await server.ssrLoadModule('/src/point-exchange/store.ts');
const key=next.POINT_KEY, data=new Map(), events=new EventTarget();
let quota=Infinity;
globalThis.window=events;
globalThis.localStorage={
 getItem:(k)=>data.get(k)??null,
 setItem(k,v){if(k===key&&Buffer.byteLength(v,'utf16le')>quota)throw new DOMException('saturated','QuotaExceededError');data.set(k,v);}
};
const raw=[...Array.from({length:8189},()=>randomUUID()),'イベント:雪☃＆問題', 'custom:recent:🌸'];
const target=raw[7],candidate=randomUUID();
const oldState={...next.readPoints(false),earned:8192,spent:210,owned:['theater'], receipts:raw,history:[{id:'theater',price:210,at:'2026-10-30T01:30:00Z'}],
 projects:[{id:'one',name:'台本',background:'',left:'hero',right:'friend',vacation:false,lines:[{actor:'hero',side:'left',mood:'joy',text:'保存済み',pause:0}]}],unitCorrectCounts:{ADDITION:500}};
data.set(key,JSON.stringify(oldState));
const before=data.get(key);
quota=Buffer.byteLength(before,'utf16le')+20;
let errors=0,earned=0;
window.addEventListener('learning-points-error',()=>errors++);
window.addEventListener('learning-point-earned',()=>earned++);
// This V1 legacy wallet fits; adding one raw UUID would exceed the remaining quota.
assert(Buffer.byteLength(before,'utf16le')<=quota);
assert.equal(await next.awardAnswer({correct:true,pointReceipt:candidate,mode:'ADDITION'}),true);
assert.equal(next.readPoints(false).earned,8193);
assert.deepEqual(next.readPoints(false).receipts,[...raw,candidate]);
assert.deepEqual(next.readPoints(false).projects,oldState.projects);
assert.deepEqual(next.readPoints(false).history,oldState.history);
assert.equal(next.readPoints(false).spent,oldState.spent);
assert.equal(next.readPoints(false).unitCorrectCounts.ADDITION,501);
assert.equal(await next.awardAnswer({correct:true,pointReceipt:target,mode:'ADDITION'}),false);
assert.equal(await next.awardAnswer({correct:true,pointReceipt:candidate,mode:'ADDITION'}),false);
assert.equal(await next.awardAnswer({correct:false,pointReceipt:randomUUID(),mode:'ADDITION'}),false);
assert.equal(errors,0);assert.equal(earned,1);
const compressed=data.get(key);
assert(compressed.length<before.length);
quota=4;
assert.equal(await next.awardAnswer({correct:true,pointReceipt:randomUUID()}),false);
assert.equal(data.get(key),compressed);assert.equal(errors,1);
const corrupt=JSON.stringify({...JSON.parse(compressed),receiptArchive:{version:1,bytes:12,data:'invalid!'}});
data.set(key,corrupt);
assert.equal(await next.awardAnswer({correct:true,pointReceipt:randomUUID()}),false);
assert.equal(data.get(key),corrupt);assert.equal(errors,2);
console.log('PASS quota-safe migration',before.length, '→', compressed.length, 'characters; exact 8192 receipts and original user state protected');
} finally {
 await server.close();
 await rm(cacheDir,{recursive:true,force:true});
}
