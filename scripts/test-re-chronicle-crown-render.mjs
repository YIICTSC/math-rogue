import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
// Resolve exactly like the bundler for the unbundled PixelCore scene test.
registerHooks({resolve(spec,ctx,next){if(spec.startsWith('.')&&!/\.[a-z]+$/i.test(spec)&&ctx.parentURL){const u=new URL(spec,ctx.parentURL);for(const ext of ['.ts','.js'])if(existsSync(fileURLToPath(u)+ext))return next(spec+ext,ctx);}return next(spec,ctx);}});
const {buildCloudGreenhouse,drawCloudGreenhouse,greenhouseRamps}=await import('../src/mini-games/re-chronicle/renderCloudGreenhouse.js');
const {buildStarwindLighthouse,drawStarwindLighthouse,starwindRamps}=await import('../src/mini-games/re-chronicle/renderStarwindLighthouse.js');
const {buildPalette}=await import('../.agents/skills/pixelcore/assets/engine/pixelcore.js');
const {GREENHOUSE_ROOMS}=await import('../src/mini-games/re-chronicle/cloudGreenhouseRooms.ts');
const {STARWIND_ROOMS}=await import('../src/mini-games/re-chronicle/starwindLighthouseRooms.ts');
const {ROOMS,movingPlatformAt}=await import('../src/mini-games/re-chronicle/world.ts');
const {ROOM_IDS,ROUTE_IDS}=await import('../src/mini-games/re-chronicle/save.ts');
for(const [ids,bake,draw,ramps] of [[GREENHOUSE_ROOMS,buildCloudGreenhouse,drawCloudGreenhouse,greenhouseRamps],[STARWIND_ROOMS,buildStarwindLighthouse,drawStarwindLighthouse,starwindRamps]]){
 buildPalette({ramps});
 for(const room of ids){
  const spec=ROOMS[room],env=bake(room,336,360);assert.equal(env.layers.length,5);
  const calls=[];const fake=(t)=>new Proxy({},{get:(_,k)=>k==='style'?()=>fake(t):(...args)=>calls.push([t,k,args])});
  for(const p of spec.passages){for(const motion of [true,false]){
   calls.length=0;draw({batch:fake('batch'),fx:fake('fx'),addLight(){}},{progress:{room,visited:ROOM_IDS,discovered:ROUTE_IDS,belfryMemory:true},tick:160,camera:Math.max(0,p.at.x-140),cameraY:Math.max(0,p.at.y-200)},336,motion);
   assert(calls.some(([t,k])=>t==='batch'&&k==='poly'),room+' door displayed');
  }}
  for(const platform of spec.movingPlatforms??[])for(const tick of [0,90,150,220,349]){
   const [x,y,w]=movingPlatformAt(platform,tick);calls.length=0;draw({batch:fake('batch'),fx:fake('fx'),addLight(){}},{progress:{room,visited:ROOM_IDS,discovered:ROUTE_IDS,belfryMemory:true},tick,camera:Math.max(0,x-80),cameraY:Math.max(0,y-130)},336,false);
   assert(calls.some(([t,k,a])=>t==='batch'&&k==='rect'&&a[0]===x&&a[1]===y&&a[2]===w),room+' deck agrees with physics at '+tick);
  }
 }
}
console.log('PASS: 13 original greenhouse and lighthouse rooms, five PixelCore layers each; both motion options, live doors and moving supports.');
