// Fixed test map. Never replace this with a caller's saved island.
export const syntheticIsland=Object.freeze({
 width:15,height:15,center:Object.freeze({x:7,z:7}),
 tiles:Object.freeze(Array.from({length:225},(_,i)=>{
  const x=i%15,z=Math.floor(i/15);
  return Object.freeze({x,z,terrain:x===5&&z!==7?'river':x===5?'bridge':z===7?'path':x===7?'sand':'grass'});
 })),
});
