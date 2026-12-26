export const fields=["phase","stage","age","station","stations","level","attempts","target","need","capacity","spares","carrier","dir","fallX","fallY","fall","wind","sway","top","amplitude","quality","placed","score","perfect","miss","reason","settle","brake","brakeLeft","base","surface","width","guide","host","center0","center1","center2","center3","center4","center5","center6","center7","q0","q1","q2","q3","q4","q5","q6","q7","offset0","offset1","offset2","offset3","offset4","offset5","offset6","offset7"];
const rd=(x,d)=>Math.sign(x)*Math.floor((Math.abs(x)+d/2)/d);
const tri=a=>{const n=a%48;return n<12?n:n<36?24-n:n-48;};
const speed=s=>s.stage===8?27:24+s.stage*3;
const advance=(x,dir,step)=>{let p=x+dir*step,d=dir;if(p>1792){p=3584-p;d=-1;}if(p<256){p=512-p;d=1;}return [p,d];};
// Predict the public carrier and tower trajectory for an A edge on the next tick.
export function projectedOffset(s){
 const [x0]=advance(s.carrier,s.dir,speed(s));let x=x0;
 const flight=Math.ceil((s.surface-20)/4),v=Math.floor(s.level/2)+(s.stage===8?1:Math.floor(s.stage/2));
 for(let t=1;t<=flight;t++)x+=4*v*Math.sign(tri(Math.floor((s.age+t)/2)+s.station*11+7));
 const center=s.level?s['center'+(s.level-1)]+rd(s.amplitude*tri(s.age+flight+s.station*5),12):s.base;
 return rd(x,16)-center;
}
export function readCore(e){return Object.fromEntries(fields.map((x,i)=>[x,e.wind_get(i)]));}
export function makeWindDriver(probe,tick){
 const read=async()=>await probe();
 async function wait(pred,budget=600){for(let i=0;i<budget;i++){const s=await read();if(pred(s))return s;if(s.phase)throw Error('Terminal before wait: '+JSON.stringify(s));await tick(0,0);}throw Error('State wait timed out');}
 async function drop(delta=0,tol=2){const s=await wait(q=>!q.fall&&!q.settle&&Math.abs(projectedOffset(q)-delta)<=tol);await tick(16,16);const landed=await wait(q=>!q.fall||q.phase);return {before:s,after:landed};}
 async function finish(delta=0,tol=2){for(let k=0;k<24;k++){let s=await read();if(s.phase)return s;if(s.settle){s=await wait(q=>!q.settle||q.phase);if(s.phase)return s;}await drop(delta,tol);}throw Error('Too many placements');}
 return {read,wait,drop,finish};
}
