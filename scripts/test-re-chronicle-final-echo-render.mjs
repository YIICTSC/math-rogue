import assert from 'node:assert/strict';
import {drawFinalEcho} from '../src/mini-games/re-chronicle/renderFinalEcho.js';
import {FINAL_ECHO_LEDGES} from '../src/mini-games/re-chronicle/finalEcho.ts';
const player={x:810,y:438},visited=['turntableLoft','lampwaterChannel','crossingArchive','bellHomeLanding'];
const valid={room:'bellHomeLanding',daybreak:true,belfryMemory:true,visited,finalEcho:{guided:true}};
function trace(progress,phase,motion,tick=140){
 const out=[],api=k=>new Proxy({}, {get:(_,f)=>f==='style'?()=>api(k):(...a)=>out.push([k,f,a])});
 drawFinalEcho({batch:api('batch'),fx:api('fx'),addLight:d=>out.push(['light','light',d])},
   {progress,finalEchoScene:phase,tick,player,camera:0,cameraY:0},1320,motion);
 return out;
}
assert.deepEqual(trace({...valid,daybreak:false},{active:true},true),[]);
assert.deepEqual(trace({...valid,room:'hall'},{active:true},true),[]);
const ordinary=trace(valid,undefined,true),shown=trace(valid,{active:true,demonstratingSince:100},true);
const ledge=(arr,[x,y,w,h])=>arr.some(([k,f,a])=>k==='batch'&&f==='rect'&&a[0]===x&&a[1]===y&&a[2]===w&&a[3]===h);
for(const spot of FINAL_ECHO_LEDGES){assert(!ledge(ordinary,spot));assert(ledge(shown,spot));}
const steady=trace(valid,{active:true,demonstratingSince:100},false);
assert.deepEqual(steady,trace(valid,{active:true,demonstratingSince:100},false,165));
assert(shown.some(([k])=>k==='light'));
console.log('PASS: phase-only visible collision ledges, normal scene unchanged, guide and reduced-motion illustration');
