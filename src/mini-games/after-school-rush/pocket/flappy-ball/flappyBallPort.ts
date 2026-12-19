export const flappyBallAssetUrl=(path:string)=>(import.meta.env.BASE_URL||'/').replace(/\/?$/,'/')+path;
export const FB={up:1,down:2,left:4,right:8,a:16,b:32} as const;
export type FlappyFrame={
 status:number; y:number; previousY:number; velocity:number; score:number; best:number;
 gap:number; remainingBeforeNarrower:number; ending:number; x:number; silent:boolean; cue:number;
 frame:number; pipes:readonly {x:number;y:number}[]; wing:number; rise:number; riseX:number; riseY:number;
};
type Native={fb_boot(seed:number,mute:number):void;fb_tick(input:number):void;fb_read(index:number):number};
let modulePromise:Promise<WebAssembly.Module>|undefined;
export async function loadFlappyBall(options:{bytes?:BufferSource;seed:number;silent?:boolean}) {
 const mod=options.bytes?await WebAssembly.compile(options.bytes)
   :await (modulePromise??=fetch(flappyBallAssetUrl('arcade/flappy-ball/core.wasm')).then(r=>{
      if(!r.ok)throw Error('FlappyBall could not be loaded ('+r.status+')');
      return r.arrayBuffer();
    }).then(bytes=>WebAssembly.compile(bytes)).catch(error=>{modulePromise=undefined;throw error;}));
 if(WebAssembly.Module.imports(mod).length)throw Error('Unexpected FlappyBall imports');
 const native=await WebAssembly.instantiate(mod);
 const n=native.exports as unknown as Native;
 if(typeof n?.fb_boot!=='function'||typeof n.fb_tick!=='function'||typeof n.fb_read!=='function')throw Error('Invalid FlappyBall kernel');
 n.fb_boot(options.seed>>>0,options.silent?1:0);
 const snapshot=():FlappyFrame=>{
   const r=n.fb_read;
   return {status:r(0),y:r(1),previousY:r(2),velocity:r(3),score:r(4),best:r(5),gap:r(6),
     remainingBeforeNarrower:r(7),ending:r(8),x:r(9),silent:r(10)!==0,cue:r(11),frame:r(12),
     pipes:Array.from({length:4},(_,i)=>({x:r(13+2*i),y:r(14+2*i)})).filter(p=>p.x!==0),
     wing:r(21),rise:r(22),riseX:r(24),riseY:r(25)};
 };
 return {snapshot,tick(input=0){n.fb_tick(input);return snapshot();}};
}
export type FlappyPort=Awaited<ReturnType<typeof loadFlappyBall>>;
