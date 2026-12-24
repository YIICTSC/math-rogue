export const heartSave='learning-rogue:love-rush-heart-courier:v1';
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'KeyZ',32:'KeyX',64:'Escape'};
export const fields=['phase','age','lane','row','points','hearts','clouds','shields','fuel','breeze','speed','event','serial','left','quota','needCloud','paused','spawned','hits','bad','collisions','fuels','boosts','cooldown','scroll','room'];
export function snapshot(c){
 const o=Object.fromEntries(fields.map((k,i)=>[k,c.heart_get(i)]));
 return {...o,drops:Array.from({length:12},(_,i)=>({type:c.heart_get(26+i*3),lane:c.heart_get(27+i*3),y:c.heart_get(28+i*3)})),
 rays:Array.from({length:3},(_,i)=>({active:c.heart_get(62+i*3),lane:c.heart_get(63+i*3),y:c.heart_get(64+i*3)}))};
}
export const pilot=(s,{delayCloudUntil=0,stay=false}={})=>{
 if(s.phase||s.paused)return 0;
 const py=(28+s.row*8)*4;
 const available=s.drops.filter(d=>d.type&&d.y<=py+13);
 const urgent=available.find(d=>d.type===2&&d.lane===s.lane&&d.y>=py-25&&d.y<=py+13);
 const allowedCloud=s.age>=delayCloudUntil;
 function clearShot(d){return d.y<=py-15&&d.y>=py-90&&!available.some(o=>o.type===1&&o.lane===d.lane&&o.y>=d.y-3&&o.y<py-8);}
 function dangerous(l){return available.some(d=>d.type===2&&d.lane===l&&d.y>=py-26&&d.y<=py+13);}
 function side(l){return l<s.lane?1:l>s.lane?2:0;}
 if(urgent){
  if(allowedCloud&&s.cooldown===0&&clearShot(urgent))return 16;
  if(s.lane>0&&!dangerous(s.lane-1))return 1;
  if(s.lane<4&&!dangerous(s.lane+1))return 2;
  return s.row>0?4:8;
 }
 const ranked=[];
 for(const d of available){
  const ahead=py-d.y,move=Math.abs(s.lane-d.lane);
  if(d.type===2&&allowedCloud&&s.clouds<s.needCloud&&clearShot(d))ranked.push({d,priority:ahead-35+move*3,shot:true});
  if(d.type===1||d.type===3||d.type===4){
   if(dangerous(d.lane))continue;
   let bonus=d.type===1?0:d.type===3?(s.fuel<65?-18:10):20;
   if(d.type===1&&s.hearts<s.quota)bonus-=12;
   ranked.push({d,priority:ahead+move*3+bonus,shot:false});
  }
 }
 ranked.sort((a,b)=>a.priority-b.priority);
 const target=ranked[0];
 if(target&&target.d.y>=py-112){
  if(side(target.d.lane))return side(target.d.lane);
  if(target.shot&&s.cooldown===0)return 16;
  return 0;
 }
 if(!stay&&s.row<3)return 8;
 return 0;
};
