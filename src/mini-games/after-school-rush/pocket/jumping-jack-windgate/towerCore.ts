export type TowerCore={tower_begin:(trial:number,stage:number,variant:number)=>void;tower_tick:(bits:number,expired:number)=>number;tower_get:(i:number)=>number};
export const towerFields=['status','stage','trial','variant','age','x','layer','target','mode','timer','grace','lives','score','jumps','falls','bumps','hits','migrations','actions','count','nwind','prev','climbFrom','wraps'] as const;
export type TowerView=Record<typeof towerFields[number],number>&{holes:number[][];wind:number[][]};
export function readTower(c:TowerCore):TowerView{
 const q=Object.fromEntries(towerFields.map((k,i)=>[k,c.tower_get(i)]))as Record<typeof towerFields[number],number>;
 return {...q,holes:Array.from({length:q.count},(_,i)=>Array.from({length:6},(_,j)=>c.tower_get(24+i*6+j))),wind:Array.from({length:q.nwind},(_,i)=>Array.from({length:3},(_,j)=>c.tower_get(72+i*3+j)))};
}
export async function loadTower(url:string,signal:AbortSignal):Promise<TowerCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('tower '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});const core=instance.exports as unknown as TowerCore;
 if(typeof core.tower_begin!=='function'||typeof core.tower_tick!=='function'||typeof core.tower_get!=='function')throw Error('tower exports');return core;
}