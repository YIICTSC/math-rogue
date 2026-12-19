type Floor={kind:number;position:number;x:number;y:number;z:number;size:number};
export type HopperScreen={phase:number;score:number;level:number;x:number;y:number;spring:number;angle:number;floor:Floor[]};
export type HopperCore={hopper_reset:(seed:number)=>void;hopper_tick:(held:number)=>void;hopper_read:(index:number)=>number};
export async function loadHopperCore(url:string,signal?:AbortSignal):Promise<HopperCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw new Error('Hopper core is not available');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{env:{host_sin:Math.sin,host_cos:Math.cos,host_atan2:Math.atan2}});
 const core=instance.exports as unknown as HopperCore;
 if(typeof core.hopper_reset!=='function'||typeof core.hopper_tick!=='function'||typeof core.hopper_read!=='function')throw new Error('Unexpected Hopper core exports');
 return core;
}
export function snapshot(core:HopperCore):HopperScreen{
 const q=core.hopper_read;
 const floor:Floor[]=[];
 for(let i=0;i<10;i++){
  const n=10+6*((q(8)+i)%10);
  if(!q(n))break;
  const kind=q(n),position=q(n+1),x=q(n+2),y=q(n+3),z=q(n+4),size=q(n+5);
  if(z>=0&&size>0)floor.push({kind,position,x,y,z,size});
 }
 return {phase:q(0),score:q(1),level:q(2)+1,x:q(3),y:q(4),spring:q(5),angle:q(6),floor};
}
