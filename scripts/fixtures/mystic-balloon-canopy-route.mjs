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
export async function driveCanopy({observe,step,until=s=>s.phase!==2,allowGlide=true,picture=()=>{}}){
 for(let i=0;i<850;i++){
  const s=await observe();
  // The last actual RAF sample can be both the first effective balloon sample
  // and the seed event. Observe that real terminal sample before returning.
  await picture(s);
  if(until(s)||s.phase!==2)return s;
  const move=canopyInput(s,allowGlide);
  await step(move.mask,move.frames);
 }
 throw Error('Canopy traversal failed to terminate');
}

/** Change only the affected Chromium contacts. Never end/restart the balloon
 * finger just because the steering finger lifted. Chromium's direct WebTouch
 * backend (SyntheticPointerActions is disabled by default) accepts the IDs
 * deliberately released in TouchEnd, with an empty list ending every contact. */
export async function setCanopyContacts(cdp,previous,next,point){
 const bits=[1,2,16,32],started=bits.filter(bit=>(next&bit)&&!(previous&bit)),
  ended=bits.filter(bit=>(previous&bit)&&!(next&bit));
 if(ended.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:next?await Promise.all(ended.map(point)):[]});
 if(started.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(started.map(point))});
}
