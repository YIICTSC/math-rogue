export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface GuideCore{guide_begin(stage:number,trial:number,host:number):void;guide_tick(edge:number):number;guide_get(field:number):number;}
export interface GuideFrame{phase:number;pick:number;passed:number;count:number;attention:number;sign:number;hold:number;serial:number;event:number;score:number;left:number;ticks:number;traffic:number[];speeds:number[];targets:number[];marks:number[];walk:number[];done:number[];grace:number[];held:number;miss:number;rejected:number;}
export function readGuide(c:GuideCore):GuideFrame{const v=(n:number)=>c.guide_get(n);
 const trip=(n:number)=>[v(n),v(n+1),v(n+2)];
 return {phase:v(0),pick:v(2),passed:v(3),count:v(4),attention:v(5),sign:v(6),hold:v(7),serial:v(8),event:v(9),score:v(10),left:v(11),ticks:v(12),traffic:[v(13),v(14)],speeds:[v(15),v(16)],targets:trip(17),marks:trip(20),walk:trip(23),done:trip(26),grace:trip(29),held:v(32),miss:v(33),rejected:v(34)};}
export async function openGuide(url:string,signal:AbortSignal):Promise<GuideCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Guide core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as GuideCore;
 if(!c.guide_begin||!c.guide_tick||!c.guide_get)throw Error('Invalid guide core');return c;
}
