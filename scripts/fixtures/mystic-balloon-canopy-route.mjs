export const canopyGrid=raw=>raw.split(';').filter(Boolean).map(g=>g.split(',').map(Number));
// Use only visible geometry and actual player state, never replace the runtime or open progress.
export function canopyInput(s,allowGlide=true){
 if(s.ground){
  const at=s.soil.findIndex(([a,b,h])=>s.x>=a&&s.x<=b&&s.y===h);
  const edge=s.soil[at]?.[1]??s.x;
  if(at===s.soil.length-1)return {mask:2,frames:5};
  if(s.x>=edge-3)return {mask:2|16,frames:1};
  return {mask:2,frames:Math.min(4,Math.max(1,Math.floor((edge-s.x-3)/2)))};
 }
 const [a,b]=s.soil[Math.min(s.jumps,s.soil.length-1)],settle=s.x>=a+2&&s.x<=b-2;
 const side=settle?0:2,balloon=allowGlide&&s.vy<=0?32:0;
 return {mask:side|balloon,frames:balloon&&s.x<a-6?3:1};
}
export const readCanopyBrowser=host=>host.evaluate(e=>{
 const d=e.dataset;
 return {phase:+d.mbPhase,x:+d.mbX,y:+d.mbY,vy:+d.mbVy,ground:+d.mbGround,balloon:+d.mbBalloon,jumps:+d.mbJumps,
  air:+d.mbAir,feathers:+d.mbFeathers,caught:+d.mbCaught,gates:d.mbBeads,
  soil:d.mbSoil.split(';').filter(Boolean).map(g=>g.split(',').map(Number))};
});
export async function driveCanopy({observe,step,until=s=>s.phase!==2,allowGlide=true,picture=()=>{},jumpFirst=false}){
 for(let i=0;i<850;i++){
  const s=await observe();
  if(until(s)||s.phase!==2)return s;
  await picture(s);
  const move=canopyInput(s,allowGlide);
  // Deliberate touch route: plant and tap A first at the lip, then add steering
  // in the air. Still test simultaneous Right+A separately on safe ground.
  await step(jumpFirst&&move.mask===(16|2)?16:move.mask,move.frames);
 }
 throw Error('Canopy traversal failed to terminate');
}
