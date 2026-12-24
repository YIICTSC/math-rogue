export type RelayCore={relay_begin:(trial:number,stage:number)=>void;relay_tick:(mask:number,expired:number)=>number;relay_get:(index:number)=>number};
export type RelayView={status:number;stage:number;trial:number;started:number;goal:number;side:number;x:number;y:number;vx:number;vy:number;contacts:number;score:number;age:number;clock:number;centered:number;jumps:number;event:number;reason:number;left:number;right:number;leftGoal:number;rightGoal:number;half:number;rate:number;travel:number;serial:number;pressed:number;xlo:number;xhi:number;ylo:number;yhi:number};
export async function loadRelayCore(url:string,signal:AbortSignal):Promise<RelayCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Lift relay unavailable');
 const result=await WebAssembly.instantiate(await res.arrayBuffer(),{}),c=result.instance.exports as unknown as RelayCore;
 if(typeof c.relay_begin!=='function'||typeof c.relay_tick!=='function'||typeof c.relay_get!=='function')throw Error('Invalid relay core');return c;
}
export function readRelay(c:RelayCore):RelayView{
 const n=(i:number)=>c.relay_get(i);return {status:n(0),stage:n(1),trial:n(2),started:n(3),goal:n(4),side:n(5),x:n(6),y:n(7),vx:n(8),vy:n(9),contacts:n(10),score:n(11),age:n(12),clock:n(13),centered:n(14),jumps:n(15),event:n(16),reason:n(17),left:n(18),right:n(19),leftGoal:n(20),rightGoal:n(21),half:n(22),rate:n(23),travel:n(24),serial:n(25),pressed:n(26),xlo:n(27),xhi:n(28),ylo:n(29),yhi:n(30)};
}
