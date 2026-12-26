export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export const fields=["phase","stage","age","camX","camY","still","lastMove","film","maxFilm","count","marks","goal","threshold","score","shots","review","reviewIndex","host","reason","flags","flash","markBits","s0HomeX","s0HomeY","s0Dir","s0Shape","s0State","s0Progress","s0Curiosity","s0Gaze","s0Agitation","s0Cool","s0X","s0Y","s0Total","s0Visible","s0Qual","s0Best","s1HomeX","s1HomeY","s1Dir","s1Shape","s1State","s1Progress","s1Curiosity","s1Gaze","s1Agitation","s1Cool","s1X","s1Y","s1Total","s1Visible","s1Qual","s1Best","s2HomeX","s2HomeY","s2Dir","s2Shape","s2State","s2Progress","s2Curiosity","s2Gaze","s2Agitation","s2Cool","s2X","s2Y","s2Total","s2Visible","s2Qual","s2Best","a0CamX","a0CamY","a0Flags","a0NewBits","a0Score","a0Q0","a0Q1","a0Q2","a0V0","a0V1","a0V2","a0S0X","a0S0Y","a0S1X","a0S1Y","a0S2X","a0S2Y","a1CamX","a1CamY","a1Flags","a1NewBits","a1Score","a1Q0","a1Q1","a1Q2","a1V0","a1V1","a1V2","a1S0X","a1S0Y","a1S1X","a1S1Y","a1S2X","a1S2Y","a2CamX","a2CamY","a2Flags","a2NewBits","a2Score","a2Q0","a2Q1","a2Q2","a2V0","a2V1","a2V2","a2S0X","a2S0Y","a2S1X","a2S1Y","a2S2X","a2S2Y","a3CamX","a3CamY","a3Flags","a3NewBits","a3Score","a3Q0","a3Q1","a3Q2","a3V0","a3V1","a3V2","a3S0X","a3S0Y","a3S1X","a3S1Y","a3S2X","a3S2Y","a4CamX","a4CamY","a4Flags","a4NewBits","a4Score","a4Q0","a4Q1","a4Q2","a4V0","a4V1","a4V2","a4S0X","a4S0Y","a4S1X","a4S1Y","a4S2X","a4S2Y","a5CamX","a5CamY","a5Flags","a5NewBits","a5Score","a5Q0","a5Q1","a5Q2","a5V0","a5V1","a5V2","a5S0X","a5S0Y","a5S1X","a5S1Y","a5S2X","a5S2Y"] as const;
export type AlbumField=typeof fields[number];
export type AlbumState=Record<AlbumField,number>;
export type AlbumCore={
 photo_begin(stage:number,short:number,host:number):void;photo_tick(held:number,edge:number):number;photo_get(field:number):number;photo_fields():number;
 photo_mask(shape:number,x:number,y:number):number;photo_foliage(stage:number,x:number,y:number):number;photo_measure(stage:number,shape:number,sx:number,sy:number,cx:number,cy:number):number;
};
export async function openAlbum(url:string,signal:AbortSignal):Promise<AlbumCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Album core HTTP '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const e=instance.exports as unknown as AlbumCore;
 if(typeof e.photo_begin!=='function'||typeof e.photo_get!=='function'||typeof e.photo_mask!=='function'||e.photo_fields()!==fields.length)throw Error('Invalid album core');
 return e;
}
export function readAlbum(e:AlbumCore):AlbumState{return Object.fromEntries(fields.map((name,i)=>[name,e.photo_get(i)])) as AlbumState;}
export const sub=(s:AlbumState,i:number,key:string)=>s[('s'+i+key) as AlbumField]??0;
export const shot=(s:AlbumState,i:number,key:string)=>s[('a'+i+key) as AlbumField]??0;
