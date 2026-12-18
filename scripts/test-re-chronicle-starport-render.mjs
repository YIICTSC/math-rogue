import assert from 'node:assert/strict';
import {buildPalette} from '../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS} from '../src/mini-games/re-chronicle/world.ts';
import {starportRenderIds,buildLostStarport,drawLostStarport,lostStarportRamps} from '../src/mini-games/re-chronicle/renderLostStarport.js';
buildPalette({ramps:lostStarportRamps});
function trace(id,p,visited,motion=false){
 const out=[];function api(k){return new Proxy({}, {get:(_,f)=>f==='style'?()=>api(k):(...a)=>out.push([k,f,a])});}
 drawLostStarport({batch:api('b'),fx:api('f'),addLight:(...a)=>out.push(['l','light',a])},
 {progress:{room:id,belfryMemory:true,visited},player:p,tick:75,camera:Math.max(0,p.x-200),cameraY:Math.max(0,p.y-140)},400,motion);return out;
}
const arch=(calls,p)=>calls.some(([k,f,a])=>k==='b'&&f==='poly'&&a[0][0][0]===p.x-23&&a[0][0][1]===p.y);
for(const id of starportRenderIds){const r=ROOMS[id];assert.equal(buildLostStarport(id,640,360).layers.length,5);
 for(const d of r.passages){assert(arch(trace(id,d.at,starportRenderIds,true),d.at),d.link+' drawn on physical door');if(d.requires==='starportTideSeal')assert(!arch(trace(id,d.at,[]),d.at),'vault shortcut concealed');}
}
console.log('PASS seven starport bakes, 5 native layers, both sides of authored gates and conditional vault concealment.');
