// The same ordinary control policy drives the native trace and the browser.
export function steer(get,target,previousWalls=0){
 const x=get(6)/256,y=get(7)/256,vx=get(8)/256,diff=target-x;
 const desired=Math.max(-1.6,Math.min(1.6,diff/8));
 let key=desired>vx+.1?2:desired<vx-.1?1:0;
 if(Math.abs(diff)<2||(Math.abs(vx)>Math.abs(desired)+.45&&vx*diff>0))key|=32;
 if(get(13)&&Math.abs(diff)>9&&y>20&&y<50&&get(17)>previousWalls&&get(12)%2===0)key|=16;
 return key;
}
export const dataFields=['status','stage','trial','phase','targetcount','gravity','x','y','vx','vy','lives','score','age','jumpready','serial','event','bounces','walls','jumps','brakes','reason','t0','t1','t2','t3','h0','h1','hazards','blocks','b0x','b0y','b0r','b0b','b1x','b1y','b1r','b1b'];
