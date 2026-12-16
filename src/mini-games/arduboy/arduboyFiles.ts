import type { ArduboyCatalogGame } from './arduboyCatalog';

export const CART_LIMIT=16*1024*1024;
const HEX_LIMIT=256*1024;
const PACKAGE_LIMIT=CART_LIMIT+1024*1024;
const removable=new Set(['hex','bin','arduboy']);
const cartBase='https://www.bloggingadeadhorse.com';
export type PlayerFile={name:string;param:'file'|'save';bytes:ArrayBuffer};
export type CartCodec={
 buildArduboyCartBin: (game:{title:string;hexText:string;fxData?:Uint8Array;fxSave?:Uint8Array;titleBitmap?:Uint8Array;bootBitmap?:Uint8Array;categoryBitmap?:Uint8Array})=>Promise<Uint8Array<ArrayBuffer>>;
 parseArduboyCartBin: (bytes:Uint8Array)=>readonly unknown[];
};
const codecModules=import.meta.glob<CartCodec>('./arduboyCartBin.ts');
export async function getCartCodec(){
 const mod=codecModules['./arduboyCartBin.ts'];
 if(!mod)throw Error('Cart builder component unavailable.');
 return mod();
}

const ext=(name:string)=>name.split('.').at(-1)?.toLowerCase()??'';
const view=(bytes:ArrayBuffer)=>new Uint8Array(bytes);
/** Same bootloader entry check as Ardens' load_bin(). */
export function isFlashCart(bytes:ArrayBuffer){
 const d=view(bytes);
 if(d.length<1024||!d.slice(0,8).every((v,i)=>v===[65,82,68,85,66,79,89,0][i])||d[8]!==255||d[9]!==255)return false;
 return d.slice(0x0f,0x39).every(v=>v===255)&&new TextDecoder().decode(d.slice(0x39,0x43))==='Bootloader';
}
function checkedHex(bytes:ArrayBuffer){
 if(!bytes.byteLength||bytes.byteLength>HEX_LIMIT)throw Error('hex');
 const data=new TextDecoder('ascii',{fatal:true}).decode(bytes).trim();
 if(!/^:[0-9A-Fa-f]{10,}(?:\r?\n:[0-9A-Fa-f]{10,})*$/.test(data)||!/:00000001ff$/i.test(data))throw Error('hex');
 return data;
}
export async function localArduboyFiles(files:readonly File[]):Promise<PlayerFile[]>{
 if(!files.length||files.length>3||files.some(f=>!removable.has(ext(f.name))||!f.size||
  f.size>(ext(f.name)==='hex'?HEX_LIMIT:ext(f.name)==='bin'?CART_LIMIT:PACKAGE_LIMIT)))throw Error('file');
 const values=await Promise.all(files.map(async f=>({name:f.name,type:ext(f.name),bytes:await f.arrayBuffer()})));
 const packages=values.filter(f=>f.type==='arduboy'), programs=values.filter(f=>f.type==='hex'), bins=values.filter(f=>f.type==='bin');
 if(packages.length===1&&values.length===1){
  const header=view(packages[0].bytes);
  if(header[0]!==80||header[1]!==75||header[2]!==3||header[3]!==4)throw Error('package');
  return [{name:'game.arduboy',param:'file',bytes:packages[0].bytes}];
 }
 if(!programs.length&&!packages.length&&bins.length===1){
  if(!isFlashCart(bins[0].bytes))throw Error('fx-data-only');
  const mod=codecModules['./arduboyCartBin.ts'];
  if(mod)(await mod()).parseArduboyCartBin(view(bins[0].bytes));
  return [{name:'cart.bin',param:'file',bytes:bins[0].bytes}];
 }
 if(packages.length||programs.length!==1)throw Error('file');
 checkedHex(programs[0].bytes);
 if(bins.some(f=>isFlashCart(f.bytes))||bins.reduce((sum,b)=>sum+b.bytes.byteLength,0)>CART_LIMIT)throw Error('file');
 const saves=bins.filter(f=>/(?:^|[-_. ])save\.bin$/i.test(f.name));
 const data=bins.filter(f=>!saves.includes(f));
 if(saves.length>1||data.length>1||saves.length&&!data.length)throw Error('fx-pair');
 const game:PlayerFile[]=[{name:'game.hex',param:'file',bytes:programs[0].bytes}];
 if(data[0])game.push({name:'fx.bin',param:'file',bytes:data[0].bytes});
 if(saves[0])game.push({name:'save.bin',param:'save',bytes:saves[0].bytes});
 return game;
}
async function fetchBytes(input:string, expected:'.bin'|'.hex',limit:number,signal:AbortSignal){
 const own=new AbortController(), abort=()=>own.abort();
 if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
 const timeout=window.setTimeout(abort,18000);
 try{return await fetchBoundedBytes(input,expected,limit,own.signal);}
 finally{window.clearTimeout(timeout);signal.removeEventListener('abort',abort);}
}
async function fetchBoundedBytes(input:string, expected:'.bin'|'.hex',limit:number,signal:AbortSignal){
 const url=new URL(input);
 if(url.origin!==cartBase||url.username||url.password||!url.pathname.startsWith('/cart/')||!url.pathname.toLowerCase().endsWith(expected)||url.search||url.hash)throw Error('source');
 const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!response.ok||!response.body||Number(response.headers.get('content-length'))>limit)throw Error('source');
 const reader=response.body.getReader(), chunks:Uint8Array[]=[];
 let count=0;
 try{
  for(;;){
   const next=await reader.read();
   if(next.done)break;
   count+=next.value.byteLength;
   if(count>limit)throw Error('size');
   chunks.push(next.value);
  }
 }finally{void reader.cancel().catch(()=>{});}
 if(!count)throw Error('source');
 const result=new Uint8Array(count);
 let pos=0;for(const next of chunks){result.set(next,pos);pos+=next.byteLength;}
 return result.buffer;
}
export async function getCatalogFiles(game:ArduboyCatalogGame,signal:AbortSignal):Promise<PlayerFile[]>{
 const [hex,data,save]=await Promise.all([
  fetchBytes(game.hexUrl,'.hex',HEX_LIMIT,signal),
  game.dataUrl?fetchBytes(game.dataUrl,'.bin',CART_LIMIT,signal):undefined,
  game.saveUrl?fetchBytes(game.saveUrl,'.bin',CART_LIMIT,signal):undefined,
 ]);
 checkedHex(hex);
 if((data?.byteLength??0)+(save?.byteLength??0)>CART_LIMIT)throw Error('size');
 const files:PlayerFile[]=[{name:'game.hex',param:'file',bytes:hex}];
 if(data)files.push({name:'fx.bin',param:'file',bytes:data});
 if(save)files.push({name:'save.bin',param:'save',bytes:save});
 return files;
}
function cartTitleBitmap(title:string,prompt:string){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return undefined;
 ctx.fillStyle='#000';ctx.fillRect(0,0,128,64);ctx.fillStyle='#fff';
 ctx.strokeStyle='#fff';ctx.strokeRect(1.5,1.5,125,61);
 ctx.textAlign='center';ctx.font='bold 9px system-ui';
 ctx.fillText('ARDUBOY FX',64,15,112);
 ctx.font='bold 11px system-ui';
 const short=[...title].slice(0,38).join('');
 const lineBreak=short.length>20?short.lastIndexOf(' ',20):-1;
 if(lineBreak>5){ctx.fillText(short.slice(0,lineBreak),64,31,112);ctx.fillText(short.slice(lineBreak+1),64,44,112);}
 else ctx.fillText(short,64,38,112);
 ctx.font='8px system-ui';ctx.fillText(prompt,64,56,112);
 const pixels=ctx.getImageData(0,0,128,64).data,result=new Uint8Array(1024);
 for(let y=0;y<64;y++)for(let x=0;x<128;x++)if(pixels[4*(y*128+x)]>126)result[(y>>3)*128+x]|=1<<(y&7);
 return result;
}
export async function buildCatalogCart(game:ArduboyCatalogGame,signal:AbortSignal){
 const [files,codec]=await Promise.all([getCatalogFiles(game,signal),getCartCodec()]);
 const data=files.find(x=>x.name==='fx.bin'), save=files.find(x=>x.name==='save.bin');
 const bytes=await codec.buildArduboyCartBin({title:game.title,hexText:checkedHex(files[0].bytes),fxData:data?view(data.bytes):undefined,fxSave:save?view(save.bytes):undefined,titleBitmap:cartTitleBitmap(game.title,'PRESS A'),bootBitmap:cartTitleBitmap('Flashcart menu','PRESS RIGHT'),categoryBitmap:cartTitleBitmap('Games','PRESS DOWN')});
 if(bytes.byteLength>CART_LIMIT)throw Error('size');
 return bytes;
}
