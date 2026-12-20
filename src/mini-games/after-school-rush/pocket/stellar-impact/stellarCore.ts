export type StellarCore={
 st_start(stage:number,trial:number):number; st_tick(mask:number):number; st_release():number;
 st_get(i:number):number; st_mob(i:number,field:number):number; st_pulse(side:number,i:number,field:number):number;
};
export const StellarPhase={Flight:0,Paused:1,Clear:2,Lost:3} as const;
export const STELLAR_SECTORS=4;
export type StellarInk='original'|'pocket';
export type StellarMob={kind:number;x:number;y:number;hp:number};
export type StellarFrame={sector:number;trial:boolean;phase:number;ticks:number;world:number;x:number;y:number;hp:number;charges:number;
 cd:number;stopped:boolean;left:number;relays:number;shots:number;uses:number;frozenHits:number;event:number;signal:number;
 score:number;invulnerable:number;ringX:number;ringY:number;ringR:number;objects:StellarMob[];
 friendly:[number,number][];hazards:[number,number][];};
export function readStellar(c:StellarCore):StellarFrame{
 const r=c.st_get;
 const objects:StellarMob[]=[];
 for(let i=0;i<12;i++){const kind=c.st_mob(i,0);if(kind>=0)objects.push({kind,x:c.st_mob(i,1),y:c.st_mob(i,2),hp:c.st_mob(i,3)});}
 function pulses(side:number,size:number){const pts:[number,number][]=[];for(let i=0;i<size;i++){const x=c.st_pulse(side,i,0);if(x>=0)pts.push([x,c.st_pulse(side,i,1)]);}return pts;}
 return {sector:r(0),trial:!!r(1),phase:r(2),ticks:r(3),world:r(4),x:r(5),y:r(6),hp:r(7),charges:r(8),cd:r(9),
  stopped:!!r(10),left:r(11),relays:r(12),shots:r(13),uses:r(14),frozenHits:r(15),event:r(16),signal:r(17),score:r(19),
  invulnerable:r(20),ringX:r(21),ringY:r(22),ringR:r(23),objects,friendly:pulses(0,17),hazards:pulses(1,18)};
}
export async function loadStellar(url:string,signal?:AbortSignal):Promise<StellarCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Flight rules failed to load.');
 const x=(await WebAssembly.instantiate(await res.arrayBuffer())).instance.exports as unknown as StellarCore;
 if(![x.st_start,x.st_tick,x.st_release,x.st_get,x.st_mob,x.st_pulse].every(a=>typeof a==='function'))throw Error('Flight rules are invalid.');
 return x;
}
