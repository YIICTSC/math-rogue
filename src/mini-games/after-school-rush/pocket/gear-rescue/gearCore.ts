export type Palette='original'|'pocket';
export type Scene='title'|'map'|'field'|'complete';
export interface GearCore{gear_begin(stage:number,short:number,host:number):void;gear_tick(mask:number):number;gear_get(field:number):number;}
export const gearFields=['outcome','stage','x','feet','face','robot','receiver','phase','age','damage','fixed','need','score','serial','event','cycle','mark','latched','ticks','left','iframes'] as const;
export type GearFrame=Record<typeof gearFields[number],number>&{hazards:{x:number;y:number;w:number;h:number;kind:number}[];pulses:{x:number;y:number}[]};
export function readGear(c:GearCore):GearFrame{
 const summary=Object.fromEntries(gearFields.map((name,i)=>[name,c.gear_get(i)])) as Record<typeof gearFields[number],number>;
 const hazards:GearFrame['hazards']=[],pulses:GearFrame['pulses']=[];
 for(let i=32;i<92;i+=6)if(c.gear_get(i)>0)hazards.push({x:c.gear_get(i+1),y:c.gear_get(i+2),w:c.gear_get(i+3),h:c.gear_get(i+4),kind:c.gear_get(i+5)});
 for(let i=92;i<101;i+=3)if(c.gear_get(i)>0)pulses.push({x:c.gear_get(i+1),y:c.gear_get(i+2)});
 return {...summary,hazards,pulses};
}
export async function openGear(url:string,signal:AbortSignal):Promise<GearCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Gear repair core '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const e=instance.exports as unknown as GearCore;
 if(typeof e.gear_begin!=='function'||typeof e.gear_tick!=='function'||typeof e.gear_get!=='function')throw Error('Invalid gear repair core');
 return e;
}
