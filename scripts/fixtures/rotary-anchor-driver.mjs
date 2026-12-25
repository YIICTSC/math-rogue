// Independent geometry oracle; tests observe native fields, never force a win.
export const FIELDS=62,BASE=7,MAX=39,DROP_WAIT=5,DEADLINE=400;
export const names=['phase','ticks','anchor','goal','angle','length','mode','lock','x','height','tipX','tipHeight','camera','hold','atMax','vy','vx','score','event','reason','started','catchX','catchY','catchDistance','catches','fallTicks','peak','level','trial','untimed','hint','speed','tolerance','left','maximum','base'];
export function decodeRotary(row){
 const s=Object.fromEntries(names.map((k,i)=>[k,row[i]]));
 return {...s,pins:Array.from({length:s.goal+1},(_,i)=>({x:row[40+i*2],h:row[41+i*2]}))};
}
const wave=Array.from({length:64},(_,i)=>Math.round(Math.sin(i*Math.PI/32)*1024));
const scaled=(v,l)=>Math.sign(v)*Math.floor((Math.abs(v*l)+512)/1024);
export function endpoint(x,y,a,l){return {x:x+scaled(wave[a&63],l),h:y+scaled(wave[(a+16)&63],l)};}
export const dist=(a,b)=>(a.x-b.x)**2+(a.h-b.h)**2;
export function holdToReach(s,angle=s.angle){
 if(s.anchor>=s.goal)return 0;
 let a=angle,l=BASE,max=0;
 for(let t=1;t<=24;t++){
  a=(a+s.speed)&63;l=Math.min(MAX,l+2);
  if(dist(endpoint(s.x,s.height,a,l),s.pins[s.anchor+1])<=s.tolerance**2)return t;
  if(l===MAX&&++max>=DROP_WAIT)return 0;
 }return 0;
}
export function planNextPin(s){
 if(s.phase||s.mode!==0)throw Error('Need a resting attached pod');
 for(let wait=s.lock?1:0;wait<=64;wait++){
  const hold=holdToReach(s,(s.angle+wait*s.speed)&63);
  if(hold)return {wait,hold,commands:[...Array(wait).fill(0),...Array(hold).fill(16)]};
 }
 throw Error('No reachable start phase '+JSON.stringify(s));
}
export function unpackAttrs(v){
 const s=Object.fromEntries(names.map(k=>[k,Number(v[k.toLowerCase()])]));
 return {...s,pins:String(v.pins).split('|').map(p=>{const [x,h]=p.split(',').map(Number);return{x,h}})};
}
