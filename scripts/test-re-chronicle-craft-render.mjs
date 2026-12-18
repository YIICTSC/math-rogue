import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
registerHooks({resolve(s,c,n){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s)&&c.parentURL){const p=fileURLToPath(new URL(s,c.parentURL));for(const ext of ['.js','.ts'])if(existsSync(p+ext))return n(s+ext,c);}return n(s,c);}});
const {buildReverseCraft,drawReverseCraft,reverseCraftRamps}=await import('../src/mini-games/re-chronicle/renderReverseCraft.js');
const {buildPalette}=await import('../.agents/skills/pixelcore/assets/engine/pixelcore.js');
const {CRAFT_ROOMS:ids}=await import('../src/mini-games/re-chronicle/reverseCraftRooms.ts');
const {ROOMS,movingPlatformAt}=await import('../src/mini-games/re-chronicle/world.ts');
const {ROOM_IDS,ROUTE_IDS}=await import('../src/mini-games/re-chronicle/save.ts');
buildPalette({ramps:reverseCraftRamps});
for(const id of ids){
 const room=ROOMS[id],s=buildReverseCraft(id,390,360);assert.equal(s.layers.length,5);
 const trace=(x,y,t,motion)=>{const calls=[],rec=(kind)=>new Proxy({},{get:(_,k)=>k==='style'?()=>rec(kind):(...a)=>calls.push([kind,k,a])});
  drawReverseCraft({batch:rec('b'),fx:rec('f'),addLight(){}},{progress:{room:id,visited:ROOM_IDS,discovered:ROUTE_IDS,belfryMemory:true},player:{x,y},camera:x-140,cameraY:y-190,tick:t},390,motion);return calls;};
 for(const p of room.passages)for(const motion of [true,false])assert(trace(p.at.x,p.at.y,105,motion).some(([k,f])=>k==='b'&&f==='poly'));
 for(const plat of room.movingPlatforms??[])for(const i of [0,70,181,294,410]){
  const [x,y,w]=movingPlatformAt(plat,i);const calls=trace(x,y,i,false);
  assert(calls.some(([k,f,a])=>k==='b'&&f==='rect'&&a[0]===x&&a[1]===y&&a[2]===w),'moving platform matches physics in '+id);
 }
}
console.log('PASS: Six original workshop rooms, 30 baked layers, actual doors and moving surfaces.');
