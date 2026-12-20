export const CARD_KEYS={up:1,left:2,down:4,right:8,a:16,b:32} as const;
type Fn=(...a:number[])=>number;
type Kernel={mt_start:Fn;mt_press:Fn;mt_get:Fn;mt_card:Fn;mt_hint:Fn};
export type CardTable={mode:number;lesson:number;phase:number;cursor:number;moves:number;deals:number;hinting:boolean;matched:number;
 from:number;to:number;lessons:number;flags:number;cards:number[];hints:boolean[]};
export type MontanaPort={start:(mode:number,lesson:number,seed:number,flags:number)=>CardTable;press:(n:number)=>CardTable};
export const cardAsset=(path:string)=>new URL(path,new URL(import.meta.env.BASE_URL,window.location.href)).href;
export async function loadMontana(bytes?:BufferSource):Promise<MontanaPort>{
 let input:BufferSource;
 if(bytes!==undefined)input=bytes;
 else{
  const response=await fetch(cardAsset('arcade/montana/core.wasm'));
  if(!response.ok)throw Error('Unable to get Montana rules');
  input=await response.arrayBuffer();
 }
 const {instance}=await WebAssembly.instantiate(input,{});
 const k=instance.exports as unknown as Kernel;
 if((['mt_start','mt_press','mt_get','mt_card','mt_hint'] as const).some(n=>typeof k[n]!=='function'))throw Error('Unknown Montana rules');
 const r=k.mt_get;
 const read=():CardTable=>({mode:r(0),lesson:r(1),phase:r(2),cursor:r(3),moves:r(4),deals:r(5),hinting:!!r(6),matched:r(7),
  from:r(8),to:r(9),lessons:r(10),flags:r(11),cards:Array.from({length:52},(_,i)=>k.mt_card(i)),hints:Array.from({length:52},(_,i)=>!!k.mt_hint(i))});
 return {start(mode,lesson,seed,flags){if(!k.mt_start(mode,lesson,seed,flags))throw Error('Invalid Montana board');return read();},
  press(n){k.mt_press(n);return read();}};
}

export const trialReturned=(table:CardTable|null)=>table?table.cards.slice(0,3).filter((card,i)=>card===i+1).length:0;
