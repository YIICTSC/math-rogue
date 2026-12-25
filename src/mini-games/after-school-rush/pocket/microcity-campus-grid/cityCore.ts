export type CityCore={city_begin:(trial:number,stage:number,variant:number)=>void;city_key:(bit:number)=>number;city_tick:(expired:number)=>number;city_get:(i:number)=>number};
export type CityView={status:number;cursor:number;tool:number;year:number;funds:number;population:number;poweredHomes:number;schoolHealth:number;schoolPowered:number;schoolCovered:number;income:number;upkeep:number;balance:number;target:number;stage:number;score:number;minYear:number;maxYears:number;reason:number;variant:number;actions:number;buildings:number;liveWires:number;rescues:number;message:number;age:number;schoolIndex:number;sources:number;freeMode:number;trial:number;schoolSafe:number;wireCount:number;sourceIndex:number;kind:number[];powered:number[];coverage:number[];burn:number[];health:number[];residents:number[]};
export async function loadCity(url:string,signal:AbortSignal):Promise<CityCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Campus grid unavailable');const c=(await WebAssembly.instantiate(await r.arrayBuffer(),{})).instance.exports as unknown as CityCore;
 for(const name of ['city_begin','city_key','city_tick','city_get'] as const)if(typeof c[name]!=='function')throw Error('Invalid campus core');return c;
}
export function readCity(c:CityCore):CityView{
 const g=(i:number)=>c.city_get(i),read=(offset:number)=>Array.from({length:48},(_,i)=>g(offset+i));
 return {status:g(0),cursor:g(1),tool:g(2),year:g(3),funds:g(4),population:g(5),poweredHomes:g(6),schoolHealth:g(7),schoolPowered:g(8),schoolCovered:g(9),income:g(10),upkeep:g(11),balance:g(12),target:g(13),stage:g(14),score:g(15),minYear:g(16),maxYears:g(17),reason:g(18),variant:g(19),actions:g(20),buildings:g(21),liveWires:g(22),rescues:g(23),message:g(24),age:g(25),schoolIndex:g(26),sources:g(27),freeMode:g(28),trial:g(29),schoolSafe:g(30),wireCount:g(31),sourceIndex:g(32),kind:read(40),powered:read(88),coverage:read(136),burn:read(184),health:read(232),residents:read(280)};
}
