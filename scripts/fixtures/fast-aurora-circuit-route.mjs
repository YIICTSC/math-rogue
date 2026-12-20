export const auroraRings=raw=>raw.split(';').filter(Boolean).map(r=>r.split(',').map(Number));
const nearest=(to,from)=>((to-from+128)&255)-128;
export function auroraSteer(distance,heading,rings){
 const g=rings.find(([at,kind,,status])=>at>distance&&kind!==0&&status===0);
 if(!g)return {mask:0,frames:6};
 const [at,kind,center]=g;
 let targets=kind===1?[176]:kind===2?[64,192]:[0];
 const diff=targets.map(a=>nearest((center+a)&255,heading)).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
 const mask=(Math.abs(diff)<=3?0:diff<0?1:2)|(at-distance<74&&Math.abs(diff)>20?16:0);
 return {mask,frames:Math.abs(diff)<=3?6:Math.min(5,Math.max(1,Math.floor(Math.abs(diff)/4)))};
}

// Follow only the real displayed track and issue physical inputs; never write game state.
export async function driveAurora({observe,hold,tick,until=s=>s.phase!==2,spend=true,picture=()=>{}}){
 for(let i=0;i<350;i++){
  const state=await observe();
  if(until(state)||state.phase!==2)return state;
  const {distance,heading,rings,charge,charged,powers}=state;
  let {mask,frames}=auroraSteer(distance,heading,auroraRings(rings));
  if(spend&&charge>=20&&charged&&powers===0){mask|=32;frames=Math.max(2,frames);}
  await picture(state);
  const ms=Math.ceil(frames*1000/60);
  if(mask){const release=await hold(mask);await tick(ms);await release();await tick(15);}
  else await tick(ms+15);
 }
 throw Error('The displayed Aurora route did not reach its goal');
}
export const observeAurora=host=>host.evaluate(e=>{
 const d=e.dataset;
 return {phase:+d.fcPhase,distance:+d.fcDistance,heading:+d.fcHeading,rings:d.fcRings,
  charge:+d.fcCharge,charged:+d.fcCharged,powers:+d.fcPowers,passed:+d.fcPassed,boost:+d.fcBoost};
});
