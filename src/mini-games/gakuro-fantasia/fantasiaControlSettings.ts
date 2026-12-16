export const FANTASIA_CONTROLS_KEY='gakuro-fantasia:controls:v1';
export const MIN_FANTASIA_SENSITIVITY=25;
export const MAX_FANTASIA_SENSITIVITY=250;
export type FantasiaControls={version:1; mouse:number; touch:number; invertY:boolean};
export const DEFAULT_FANTASIA_CONTROLS:Readonly<FantasiaControls>=Object.freeze({version:1,mouse:100,touch:100,invertY:false});
const percent=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)
 ? Math.round(Math.min(MAX_FANTASIA_SENSITIVITY,Math.max(MIN_FANTASIA_SENSITIVITY,value))) : 100;
export function normalizeFantasiaControls(value:unknown):FantasiaControls{
 if(typeof value!=='object'||value===null||!('version' in value)||value.version!==1)return {...DEFAULT_FANTASIA_CONTROLS};
 const v=value as Partial<FantasiaControls>;
 return {version:1,mouse:percent(v.mouse),touch:percent(v.touch),invertY:v.invertY===true};
}
export function parseFantasiaControls(raw:string|null):FantasiaControls{
 if(!raw||raw.length>1024)return {...DEFAULT_FANTASIA_CONTROLS};
 try{return normalizeFantasiaControls(JSON.parse(raw));}
 catch{return {...DEFAULT_FANTASIA_CONTROLS};}
}
export function readFantasiaControls(){
 try{return parseFantasiaControls(localStorage.getItem(FANTASIA_CONTROLS_KEY));}
 catch{return {...DEFAULT_FANTASIA_CONTROLS};}
}
export function writeFantasiaControls(value:FantasiaControls):boolean{
 try{localStorage.setItem(FANTASIA_CONTROLS_KEY,JSON.stringify(normalizeFantasiaControls(value)));return true;}
 catch{return false;}
}
