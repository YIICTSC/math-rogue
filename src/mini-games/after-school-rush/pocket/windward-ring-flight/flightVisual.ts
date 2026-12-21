import type {FlightPalette,FlightRead} from './flightCore';
export type FlightScene='cover'|'select'|'air'|'finish';
const sky=[['#22342c','#344a3c','#859b77','#eff5ce','#cee39d','#abba78','#f5cb9e'],['#14293d','#274956','#639293','#f6f2d3','#adf6da','#79b9cc','#ffd890'],['#253247','#4d4a6c','#837fab','#ffedd4','#a7ede5','#a4b0ee','#ffbf99'],['#1c3b3d','#3b6764','#99ac82','#fff4ce','#d8ffbb','#8bd9bd','#ffcf99']];
function vector(a:number){const t=a*Math.PI/8;return {x:Math.cos(t),y:Math.sin(t)};}
export function drawFlight(ctx:CanvasRenderingContext2D,scene:FlightScene,frame:FlightRead|undefined,stage:number,unlocked:number,best:number,paused:boolean,palette:FlightPalette,ja:boolean,untimed=false){
 const [ink,air,dim,white,mint,glass,amber]=palette==='original'?sky[0]:sky[1+stage%3];
 const rect=(c:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(c:string,xa:number,ya:number,xb:number,yb:number)=>{
   let x=Math.round(xa),y=Math.round(ya),tx=Math.round(xb),ty=Math.round(yb);const a=Math.abs(tx-x),b=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1;let e=a+b;
   for(;;){rect(c,x,y);if(x===tx&&y===ty)break;const z=e*2;if(z>=b){e+=b;x+=sx;}if(z<=a){e+=a;y+=sy;}}
 };
 const label=(str:string,x:number,y:number,c=white,size=8)=>{
  ctx.fillStyle=c;ctx.font='bold '+size+'px '+(ja?'sans-serif':'monospace');ctx.textBaseline='top';ctx.textAlign='left';ctx.fillText(str,x,y);
 };
 const center=(str:string,y:number,c=white,size=8)=>{
  ctx.font='bold '+size+'px '+(ja?'sans-serif':'monospace');label(str,Math.round((128-ctx.measureText(str).width)/2),y,c,size);
 };
 const arrow=(a:number,x:number,y:number,c:string,m=4)=>{
  const d=vector(a),j={x:d.y,y:-d.x};line(c,x-d.x*m,y-d.y*m,x+d.x*m,y+d.y*m);
  line(c,x+d.x*m,y+d.y*m,x-d.x+j.x*2,y-d.y+j.y*2);line(c,x+d.x*m,y+d.y*m,x-d.x-j.x*2,y-d.y-j.y*2);
 };
 rect(ink,0,0,128,64);for(let i=0;i<31;i++){const x=(i*61+8-(frame?.x??0)/4+256)%128,y=(i*19+16)%45+12;rect(i%4===0?dim:air,x,y,i%7===0?3:1);}
 for(let x=0;x<128;x+=4){const a=(x+(frame?.x??0)*.5)/19;const y=56+Math.round(Math.sin(a)*2+Math.sin(a*.49)*3);rect(air,x,y,4,64-y);}
 if(scene==='cover'){
  arrow(15,64,20,mint,10);center(ja?'かざみの わくぐり':'WINDWARD RINGS',31,mint,11);
  center(ja?'Aで はじめる':'A START',49,white,8);return;
 }
 if(scene==='select'){
  center(ja?'こうろを えらぶ':'PICK A ROUTE',14,white,9);
  for(let i=0;i<8;i++){const x=17+i*12;rect(i===stage?mint:i<unlocked?dim:air,x,33,8,8);if(i===stage)rect(ink,x+2,35,4,4);}
  center((stage+1)+' / 8   '+(ja?'きろく ':'BEST ')+best,50,white,8);return;
 }
 if(scene==='finish'){
  center(ja?'すべての わを とおった！':'ALL ROUTES CLEARED',24,mint,9);center(ja?'Aで えらぶ':'A ROUTES',43,white,8);return;
 }
 if(!frame)return;
 const cam=Math.max(0,frame.x-38),x=frame.x-cam,y=frame.y,gx=frame.gx-cam,gy=frame.gy,r=frame.width;
 if(gx>=0&&gx<127){
  const ok=frame.angle===frame.ga,c=ok?mint:amber;
  line(dim,gx,11,gx,61);rect(c,gx-4,gy-r,9,2);rect(c,gx-4,gy+r,9,2);
  rect(c,gx-4,gy-r,2,5);rect(c,gx-4,gy+r-3,2,5);rect(glass,gx+3,gy-r,2,5);rect(glass,gx+3,gy+r-3,2,5);
  arrow(frame.ga,Math.max(8,gx+12),gy,c,4);
 }
 const v=vector(frame.angle),j={x:v.y,y:-v.x};
 const ship=(a:number,b:number)=>[x+v.x*a+j.x*b,y+v.y*a+j.y*b] as const;
 line(white,...ship(7,0),...ship(-5,4));line(white,...ship(7,0),...ship(-5,-4));line(mint,...ship(-5,-4),...ship(-3,0));line(mint,...ship(-3,0),...ship(-5,4));rect(white,x,y);
 if(frame.vx>80){line(amber,...ship(-5,0),...ship(-9-(frame.tick%3),0));}
 rect(air,0,0,128,10);label((ja?'わ ':'RINGS ')+frame.passed+'/'+frame.goal,3,1,mint,8);
 label(frame.trial&&!untimed?(ja?'じかん ':'TIME ')+Math.max(0,Math.ceil((750-frame.tick)/30)):(ja?'とくてん ':'SCORE ')+frame.score,52,1,white,8);
 for(let i=0;i<(frame.trial?4:6);i++)rect(i<frame.errors?amber:dim,106+i*3,4,2,2);
 if(frame.phase||paused){
  rect(ink,18,22,92,20);line(dim,18,22,109,22);line(dim,18,42,109,42);
  center(paused?(ja?'やすみ':'PAUSED'):frame.phase===1?(ja?'クリア':'CLEAR'):frame.phase===2?(ja?'きかん':'RETURNED'):(ja?'じかんぎれ':'TIME UP'),27,frame.phase===1?mint:white,10);
 }
}
