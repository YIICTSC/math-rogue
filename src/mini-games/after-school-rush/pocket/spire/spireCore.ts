type Floor={kind:number;position:number;x:number;y:number;z:number;size:number};
export type HopperScreen={phase:number;score:number;level:number;x:number;y:number;spring:number;angle:number;floor:Floor[]};
export type HopperCore={hopper_reset:(seed:number)=>void;hopper_tick:(held:number)=>void;hopper_read:(index:number)=>number};
export async function loadHopperCore(url:string,signal?:AbortSignal):Promise<HopperCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw new Error('Hopper core is not available');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{env:{host_sin:Math.sin,host_cos:Math.cos,host_atan2:Math.atan2}});
 const core=instance.exports as unknown as HopperCore;
 if(typeof core.hopper_reset!=='function'||typeof core.hopper_tick!=='function'||typeof core.hopper_read!=='function')throw new Error('Unexpected Hopper core exports');
 return core;
}
export function snapshot(core:HopperCore):HopperScreen{
 const q=core.hopper_read;
 const floor:Floor[]=[];
 for(let i=0;i<10;i++){
  const n=10+6*((q(8)+i)%10);
  if(!q(n))break;
  const kind=q(n),position=q(n+1),x=q(n+2),y=q(n+3),z=q(n+4),size=q(n+5);
  if(z>=0&&size>0)floor.push({kind,position,x,y,z,size});
 }
 return {phase:q(0),score:q(1),level:q(2)+1,x:q(3),y:q(4),spring:q(5),angle:q(6),floor};
}
export function renderSpire(g:CanvasRenderingContext2D,s:HopperScreen){
 g.fillStyle='#08090f';g.fillRect(0,0,128,64);
 // Original learning-campus scenery. Sparse dust uses a stable period and never changes the game's RNG.
 g.fillStyle='#3c435e';
 for(let i=0;i<25;i++){const x=(i*37+(i*13)%7)%128,y=(i*23+i%11)%64;if(y>9)g.fillRect(x,y,1,1);}
 for(const f of s.floor.slice().reverse()){
  const q=256+f.z, size=Math.max(1,Math.trunc(f.size*256/q));
  const x=64+Math.trunc(f.x/q)-Math.trunc(size/2);
  const y=32+Math.trunc(f.y/q)-Math.trunc(size/2);
  g.fillStyle=f.kind===5?'#f4df99':f.kind===2?'#bddaff':f.kind===3?'#c0b1e8':f.kind===4?'#b2dcca':'#f3f0e6';
  g.fillRect(x,y,size,size);
  if(size>3){
   g.fillStyle='#27283b';g.fillRect(x+1,y+1,size-2,size-2);
   g.fillStyle=f.kind===5?'#ffdd72':'#575b80';
   for(let j=2;j<size-2;j+=4)g.fillRect(x+j,y+2,1,size-4);
   if(f.kind===5){g.fillStyle='#f4df99';g.fillRect(x+(size>>1)-1,y+(size>>1)-2,3,5);}
  }
 }
 // Original scholar sprite with a book and blue cape, never uses the embedded upstream bitmaps.
 const x=64+Math.trunc(s.x/256),y=32+Math.trunc(s.y/256),left=s.angle>=64&&s.angle<192;
 g.fillStyle='#e7e5d7';g.fillRect(x-2,y-5,4,3);
 g.fillStyle='#f2d095';g.fillRect(x+(left?-2:0),y-3,2,2);
 g.fillStyle='#9ac5ef';g.fillRect(x-3,y-1,6,3);g.fillRect(x-2,y+2,4,2);
 g.fillStyle='#fdf2b5';g.fillRect(x+(left?-4:2),y,2,2);
 g.fillStyle='#fff';g.font='5px monospace';g.textBaseline='top';
 g.fillText('SCORE '+s.score,2,1);g.textAlign='right';g.fillText('LEVEL '+s.level,126,1);g.textAlign='left';
}
