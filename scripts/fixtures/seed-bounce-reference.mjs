// Independent executable reference of the original Seed Bounce mechanics.
export const fields=['phase','mode','net','age','misses','delivered','quota','hits','deliveredHits','spawned','active','peak','score','left','untimed','level','cartX','cartV','basket','cargo','cartDelivered','roughMask','passed','loaded','reason','nextSpawn','lastCatch','lastDrop','shipAge','rough0','rough1','rough2'];
export const quotas=[3,3,4,4,5,5,6,6,2],periods=[30,29,28,28,27,27,26,26,30],gaps=[42,41,39,39,37,37,36,36,42];
const rough=[[84,54,0],[82,52,0],[86,50,0],[82,46,0],[86,58,32],[84,56,30],[88,60,34],[86,56,28],[0,0,0]];
export const L=1,R=2,A=16,B=32;
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
export function reference(level,trial,untimed){
 const stage=trial?8:level,quota=quotas[stage],s={phase:0,mode:0,net:32,age:0,misses:0,delivered:0,quota,hits:0,deliveredHits:0,spawned:0,active:0,peak:0,score:0,left:-1,untimed,level:stage,cartX:110,cartV:0,basket:0,cargo:0,cartDelivered:0,roughMask:0,passed:0,loaded:0,reason:0,nextSpawn:1,lastCatch:0,lastDrop:0,shipAge:0,rough0:rough[stage][0],rough1:rough[stage][1],rough2:rough[stage][2],seeds:Array.from({length:4},()=>[0,0,0,0,0])};
 function damage(id){s.misses++;s.lastDrop=id;if(s.misses===3){s.phase=2;s.reason=1;}}
 function snapshot(){return [...fields.map(k=>s[k]),...s.seeds.flat()];}
 function tick(held,edge){
  if(s.phase)return s.phase;s.age++;
  if(s.mode===0){
   s.net=clamp(s.net+4*(Number(!!(held&(R|A)))-Number(!!(held&(L|B)))),18,110);
   if(s.age>=s.nextSpawn){
    if(s.delivered+s.active>=quota)s.nextSpawn=s.age+1;
    else{let index=s.seeds.findIndex(a=>!a[0]);if(index>=0){s.spawned++;s.seeds[index]=[1,s.spawned,0,0,periods[stage]];s.active++;s.peak=Math.max(s.active,s.peak);s.nextSpawn=s.age+gaps[stage];}}
   }
   for(let i=0;i<4&&!s.phase;i++){
    const q=s.seeds[i];if(!q[0])continue;q[3]++;
    if(q[3]<q[4])continue;
    const bounce=q[2];
    if(bounce===3){q[0]=0;s.active--;s.delivered++;s.deliveredHits+=3;}
    else if(Math.abs(s.net-[32,64,96][bounce])<=10){s.hits++;s.lastCatch=q[1];q[2]++;q[3]=0;q[4]=q[2]===3?18:periods[stage];}
    else {q[0]=0;s.active--;damage(q[1]);}
   }
   if(!s.phase&&s.delivered===quota&&s.active===0){
    if(stage===8){s.phase=1;s.score=250-20*s.misses;}
    else {s.mode=1;s.cartX=110;s.cartV=0;s.basket=s.delivered;s.cargo=0;s.loaded=0;s.roughMask=0;s.passed=0;s.shipAge=0;}
   }
  }else{
   s.shipAge++;
   if(!s.loaded){if(edge&A){s.cargo=s.basket;s.basket=0;s.loaded=1;}return s.phase;}
   if(edge&A&&s.cartX<=16&&s.cargo>0){s.cartDelivered=s.cargo;s.cargo=0;s.phase=1;s.score=Math.max(10,100*s.cartDelivered+25*s.delivered+20*stage-30*s.misses);return 1;}
   const d=Number(!!(held&R))-Number(!!(held&L)),brake=!!(held&B);
   s.cartV=brake?d:d?clamp(s.cartV+d,-4,4):s.cartV-Math.sign(s.cartV);
   const old=s.cartX,speed=Math.abs(s.cartV);s.cartX=clamp(s.cartX+s.cartV,12,110);
   rough[stage].forEach((z,j)=>{
    if(s.phase||z===0)return;
    if((old>z&&s.cartX<=z)||(old<z&&s.cartX>=z)){
     s.passed|=1<<j;
     if(!brake&&speed>1&&!(s.roughMask&(1<<j))){s.roughMask|=1<<j;s.cargo--;damage(-1-j);}
    }
   });
   if(s.cartX===12||s.cartX===110)s.cartV=0;
  }
  return s.phase;
 }
 return {s,snapshot,tick};
}
export function nextTarget(seeds){
 const imminent=seeds.filter(q=>q[0]&&q[2]<3).sort((a,b)=>(a[4]-a[3])-(b[4]-b[3])||a[1]-b[1])[0];
 return imminent?32+32*imminent[2]:32;
}
