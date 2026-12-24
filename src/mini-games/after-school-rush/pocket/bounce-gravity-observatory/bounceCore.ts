export type BounceCore={bounce_begin:(short:number,stage:number)=>void;bounce_tick:(mask:number,expired:number)=>number;bounce_get:(index:number)=>number};
export type BounceView={status:number;stage:number;trial:number;phase:number;targetCount:number;gravity:number;x:number;y:number;vx:number;vy:number;lives:number;score:number;age:number;jumpReady:number;serial:number;event:number;bounces:number;walls:number;jumps:number;brakes:number;reason:number;t0:number;t1:number;t2:number;t3:number;h0:number;h1:number;hazards:number;blocks:number;b0x:number;b0y:number;b0r:number;b0b:number;b1x:number;b1y:number;b1r:number;b1b:number};
export async function loadBounceCore(url:string,signal:AbortSignal):Promise<BounceCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Bounce core missing');
 const r=await WebAssembly.instantiate(await res.arrayBuffer(),{}),c=r.instance.exports as unknown as BounceCore;
 if(typeof c.bounce_begin!=='function'||typeof c.bounce_tick!=='function'||typeof c.bounce_get!=='function')throw Error('Invalid Bounce core');return c;
}
export function readBounce(c:BounceCore):BounceView{
 const n=(i:number)=>c.bounce_get(i);
 return {status:n(0),stage:n(1),trial:n(2),phase:n(3),targetCount:n(4),gravity:n(5),x:n(6),y:n(7),vx:n(8),vy:n(9),lives:n(10),score:n(11),age:n(12),jumpReady:n(13),serial:n(14),event:n(15),bounces:n(16),walls:n(17),jumps:n(18),brakes:n(19),reason:n(20),t0:n(21),t1:n(22),t2:n(23),t3:n(24),h0:n(25),h1:n(26),hazards:n(27),blocks:n(28),b0x:n(29),b0y:n(30),b0r:n(31),b0b:n(32),b1x:n(33),b1y:n(34),b1r:n(35),b1b:n(36)};
}
