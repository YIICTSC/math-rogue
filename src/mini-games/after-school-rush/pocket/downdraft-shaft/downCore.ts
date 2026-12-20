export const enum DownPhase{Title,Play,Win,Lose,Time,Finish}
export const enum DownPad{Solid,Soft,Exit,Bar,Charge}
export type DownPalette='original'|'pocket';
export type DownCore={
 dd_reset:(saved:number,pace:number,trial:number)=>void;dd_clock:(ms:number)=>void;
 dd_input:(mask:number)=>void;dd_clear:()=>void;dd_set_pace:(pace:number)=>void;
 dd_read:(field:number)=>number;dd_pad:(pad:number,field:number)=>number;
};
export type DownScreen={
 phase:DownPhase;stage:number;unlocked:number;pace:number;depth:number;x:number;y:number;
 vy:number;energy:number;dive:boolean;elapsed:number;lives:number;breaks:number;goal:number;
 score:number;qualified:boolean;landed:number;events:number;event:number;dir:number;count:number;
 respawn:number;flash:number;trial:boolean;buoy:boolean;speed:number;
};
export function downScreen(c:DownCore):DownScreen{
 const d=c.dd_read;
 return {phase:d(0),stage:d(1),unlocked:d(2),pace:d(3),depth:d(4)/1e3,x:d(5)/1e3,y:d(6)/1e3,
  vy:d(7)/1e3,energy:d(8)/1e3,dive:!!d(9),elapsed:d(10),lives:d(11),breaks:d(12),goal:d(13),
  score:d(14),qualified:!!d(15),landed:d(16),events:d(17),event:d(18),dir:d(19),count:d(20),
  respawn:d(21),flash:d(22),trial:!!d(23),buoy:!!d(24),speed:d(25)/1e3};
}
export async function loadDown(url:string,signal:AbortSignal):Promise<DownCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('DownDraft core unavailable');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=instance.exports as unknown as DownCore;
 if([c.dd_reset,c.dd_clock,c.dd_input,c.dd_clear,c.dd_set_pace,c.dd_read,c.dd_pad]
 .some(v=>typeof v!=='function'))throw Error('Invalid DownDraft core');
 return c;
}
