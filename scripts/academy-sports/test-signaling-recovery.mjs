import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[f]}=await build({entryPoints:['src/mini-games/shared/sportsPeerSignaling.ts'],bundle:true,write:false,format:'esm'});
const {keepSportsPeerSignaling}=await import('data:text/javascript;base64,'+Buffer.from(f.contents).toString('base64'));
globalThis.window=new EventTarget();
class Peer{
  disconnected=false;destroyed=false;attempts=0;listeners=new Map();
  on(type,f){const list=this.listeners.get(type)??new Set();list.add(f);this.listeners.set(type,list);}
  off(type,f){this.listeners.get(type)?.delete(f);}
  emit(type,value){for(const f of this.listeners.get(type)??[])f(value);}
  reconnect(){this.attempts++;if(this.attempts===1)throw Error('temporary');this.disconnected=false;this.emit('open');}
}
const p=new Peer(),messages=[];let data=true;
const stop=keepSportsPeerSignaling(p,()=>data,m=>messages.push(m));
p.disconnected=true;p.emit('error',{type:'network'});p.emit('disconnected');p.emit('disconnected');
assert.deepEqual(messages,[],'signaling-only error is silent while match data still flows');
for(let i=0;i<40&&p.attempts<2;i++)await new Promise(r=>setTimeout(r,50));
assert.equal(p.attempts,2);assert.equal(p.disconnected,false);
data=false;p.emit('error',{type:'network'});
assert.deepEqual(messages,['Network: network'],'real connection warning is not suppressed');
p.disconnected=true;p.emit('disconnected');stop();await new Promise(r=>setTimeout(r,450));assert.equal(p.attempts,2);
assert([...p.listeners.values()].every(set=>set.size===0));
console.log('PASS signaling-only interruption, guarded retry, genuine warning, and cleanup');
