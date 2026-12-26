// Independent JS physical model: new geometry; no reference-game code.
export const fields=["phase","stage","age","ready","preview","host","px","py","pv","wind","attempts","marks","tags","flaps","misses","releases","revives","lowHits","equalHits","contacts","score","reason","lastGap","lastDx","lastDy","lastTarget","cool","peakY","hint","markerBits","settles","drift","maxWind","maxAttempts","r0State","r0X","r0Y","r0Vx","r0Vy","r0Life","r0Dir","r0Kind","r0Tags","r0Collected","r0Revived","r0Cool","r1State","r1X","r1Y","r1Vx","r1Vy","r1Life","r1Dir","r1Kind","r1Tags","r1Collected","r1Revived","r1Cool"];
const configs=[[224,360,3,3,0,4,104,92,24,3],[244,376,4,3,2,8,108,84,25,3],[208,340,3,4,4,0,108,78,24,3],[248,388,4,4,2,6,112,82,25,3],[200,364,4,3,6,2,112,75,24,3],[236,348,3,5,8,4,116,76,25,3],[220,380,4,4,4,8,116,70,24,3],[252,392,5,4,8,6,120,68,24,3],[224,360,3,3,0,4,104,92,24,3]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export class AirTagReference{
 constructor(){this.begin(0,0,1);}
 altitude(i,x){return clamp(Math.trunc((x-64)/3)+this.c.b[i],0,this.c.top);}
 begin(level,short,host){
  this.short=!!short;const stage=short?8:clamp(level,0,7),[x0,x1,s0,s1,b0,b1,top,life,wind,attempts]=configs[stage];this.c={speed:[s0,s1],b:[b0,b1],top,life};
  this.s=Object.fromEntries(fields.slice(0,34).map(k=>[k,0]));
  Object.assign(this.s,{stage,ready:40,host:+!!host,px:96,wind,attempts,maxWind:wind,maxAttempts:attempts,lastTarget:-1});
  this.rivals=[x0,x1].map((x,i)=>({State:0,X:x,Y:this.altitude(i,x),Vx:-this.c.speed[i],Vy:0,Life:0,Dir:-1,Kind:i,Tags:0,Collected:0,Revived:0,Cool:0}));
 }
 hint(){
  const s=this.s;let h=0;if(!s.phase&&!s.ready)for(const r of this.rivals){
   if(r.State===0&&Math.abs(s.px-r.X)<=36&&s.py-r.Y>=6&&s.py-r.Y<=26)h=1;
   if(r.State===2&&Math.abs(s.px-r.X)<=36&&s.py<=20)h=2;
  }s.hint=h;
 }
 tick(held=0,edge=0){
  const s=this.s;if(s.phase||edge===64)return;
  ++s.age;s.preview=+Boolean(s.ready&&(held&32));
  if(s.ready){if(!s.preview)s.ready--;if(this.short&&!s.host&&s.age>=1200){s.phase=2;s.reason=4;}this.hint();return;}
  s.drift=8*(Number(Boolean(held&2))-Number(Boolean(held&1)));s.px=clamp(s.px+s.drift,40,472);s.cool=Math.max(0,s.cool-1);
  if((edge&16)&&s.wind){--s.wind;++s.flaps;s.pv=14;}
  if(held&32)s.pv=Math.min(s.pv,-5);
  const next=s.py+s.pv;s.pv=Math.max(-12,s.pv-1-Number(Boolean(held&32)));s.py=clamp(next,0,148);
  if(next<=0)s.pv=0;else if(next>=148)s.pv=Math.min(s.pv,0);
  s.peakY=Math.max(s.peakY,s.py);
  this.rivals.forEach((r,i)=>{
   r.Cool=Math.max(0,r.Cool-1);
   if(r.State===0){
    const unbounded=r.X+r.Dir*this.c.speed[i],nx=clamp(unbounded,40,472);
    if(unbounded<=40||unbounded>=472)r.Dir=-r.Dir;
    const ny=this.altitude(i,nx);Object.assign(r,{X:nx,Vx:r.Dir*this.c.speed[i],Y:ny,Vy:ny-r.Y});
   }else if(r.State===1){
    r.X=clamp(r.X+r.Vx,40,472);r.Y+=r.Vy;r.Vy=Math.max(-12,r.Vy-2);
    if(r.X===40||r.X===472)r.Vx=0;
    if(r.Y<=0){Object.assign(r,{Y:0,Vy:0,Vx:0,State:2,Life:this.c.life});s.settles++;}
   }else if(r.State===2){
    if(Math.abs(s.px-r.X)<=20&&s.py<=16){Object.assign(r,{State:3,Collected:1});s.marks++;s.markerBits|=1<<i;}
    else if(--r.Life<=0){Object.assign(r,{State:0,Y:this.altitude(i,r.X),Vx:r.Dir*this.c.speed[i],Vy:0,Life:0,Cool:12});r.Revived++;s.revives++;}
   }
  });
  this.rivals.forEach((r,i)=>{
   if(r.State||r.Cool||s.cool||Math.abs(s.px-r.X)>20||Math.abs(s.py-r.Y)>26)return;
   Object.assign(s,{lastTarget:i,lastDx:Math.abs(s.px-r.X),lastDy:Math.abs(s.py-r.Y),lastGap:s.py-r.Y});s.contacts++;
   if(s.lastGap>=6){s.tags++;r.Tags++;s.releases++;Object.assign(r,{State:1,Vx:Math.trunc(r.Vx/2),Vy:Math.min(-2,r.Vy),Life:0});}
   else{s.misses++;if(s.lastGap<=-6)s.lowHits++;else s.equalHits++;s.attempts--;s.cool=r.Cool=14;}
  });
  if(s.marks===2){s.phase=1;s.score=200+5*s.wind+20*s.attempts;s.reason=0;}
  else if(s.attempts===0){s.phase=2;s.reason=1;}
  else if(!s.wind&&!s.py&&this.rivals.every(r=>r.State!==1&&r.State!==2)){s.phase=2;s.reason=2;}
  else if(this.short&&!s.host&&s.age>=1200){s.phase=2;s.reason=4;}
  this.hint();
 }
 values(){return [...fields.slice(0,34).map(k=>this.s[k]),...this.rivals.flatMap(r=>['State','X','Y','Vx','Vy','Life','Dir','Kind','Tags','Collected','Revived','Cool'].map(k=>r[k]))];}
}
