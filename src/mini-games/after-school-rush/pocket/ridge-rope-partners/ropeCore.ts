export type Palette='original'|'pocket';
export type Scene='title'|'halls'|'field'|'complete';
export interface RidgeRopeCore{rope_begin(stage:number,trial:number,host:number):void;rope_tick(mask:number,edge:number):number;rope_get(field:number):number;}
export interface RidgeRopeFrame{phase:number;tick:number;p0:number;p1:number;fuel0:number;fuel1:number;lead:number;preview:number;cost:number;reason:number;span:number;nextspan:number;max:number;stage:number;goal0:number;goal1:number;score:number;left:number;steps:number;serial:number;evt:number;swaps:number;loss:number;}
export const RIDGES=[{"rows":["0112#2","011223","0#0112"],"kana":"ひなたの かいだん","en":"Sunledge Steps","start":[0,12],"goal":[10,16],"fuel":[9,9],"rope":4},{"rows":["#22110","233210","221#00"],"kana":"かぜの わたり","en":"Windward Pass","start":[11,17],"goal":[7,13],"fuel":[9,9],"rope":4},{"rows":["012210","0##210","011211"],"kana":"ふたつの さか","en":"Twin Slopes","start":[12,6],"goal":[3,9],"fuel":[10,10],"rope":5},{"rows":["023331","0#2220","011110"],"kana":"あさつゆの こみち","en":"Dewbank Path","start":[6,12],"goal":[9,15],"fuel":[8,10],"rope":4},{"rows":["012#32","001232","0#0221"],"kana":"かすみの たに","en":"Misty Divide","start":[0,6],"goal":[9,16],"fuel":[10,11],"rope":4},{"rows":["1110#0","223210","221110"],"kana":"こぐれの いわだな","en":"Amber Rock Shelf","start":[17,11],"goal":[8,2],"fuel":[11,10],"rope":4},{"rows":["0#2210","111#21","123320"],"kana":"ほしの とうげ","en":"Star Ridge","start":[12,6],"goal":[10,4],"fuel":[12,12],"rope":5},{"rows":["012310","122#21","133221"],"kana":"よあけの ふたみ","en":"Dawn Twin View","start":[0,6],"goal":[10,4],"fuel":[12,13],"rope":5},{"rows":["012#21","012212","0#1101"],"kana":"はじめの とうげ","en":"Practice Ridge","start":[6,12],"goal":[9,15],"fuel":[6,7],"rope":4}];
export function readRidgeRope(c:RidgeRopeCore):RidgeRopeFrame{
 const g=(n:number)=>c.rope_get(n);return {phase:g(0),tick:g(1),p0:g(2),p1:g(3),fuel0:g(4),fuel1:g(5),lead:g(6),preview:g(7),cost:g(8),reason:g(9),span:g(10),nextspan:g(11),max:g(12),stage:g(13),goal0:g(14),goal1:g(15),score:g(16),left:g(17),steps:g(18),serial:g(19),evt:g(20),swaps:g(21),loss:g(22)};
}
export async function openRidgeRope(url:string,signal:AbortSignal):Promise<RidgeRopeCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Ridge Rope core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as RidgeRopeCore;
 if(typeof c.rope_begin!=='function'||typeof c.rope_tick!=='function'||typeof c.rope_get!=='function')throw Error('Missing Ridge Rope core');
 return c;
}
