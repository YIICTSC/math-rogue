// Independent specification of the fixed-point observatory model.
const FULL=[
[6,50,108,84,100],[7,44,95,90,120],[7,55,82,106,110],[8,40,110,110,140],
[8,58,90,120,140],[8,45,78,95,165],[9,38,120,112,160],[9,52,85,125,180]
],TRIAL=[
[4,50,108,84,38],[4,44,95,88,26],[4,54,88,99,32],[5,40,110,104,37],
[5,58,90,110,65],[5,45,78,94,63],[5,39,120,103,43],[5,52,85,115,60]
];
export const fields=['phase','level','trial','variant','limit','spring','pressrate','leak','goal','plate','jumpY','jumpV','air','strokes','quality','streak','bottomAge','fraction','strokeAir','flightY','flightV','peak','fuel','score','stars','perfect','frame','launchFrame','lastKey','event','landings','fullStrokes','remaining','capacity','top','landPlate'];
export const vector=s=>fields.map(k=>s[k]);
export function createBalloon(lv,trial,seed){
 const level=Math.min(7,Math.max(0,lv)),variant=seed&7,[limit,spring,pressrate,leak,goal]=(trial?TRIAL[variant]:FULL[level]);
 const s=Object.fromEntries(fields.map(k=>[k,0]));
 return {...s,level,trial:+!!trial,variant,limit,spring,pressrate,leak,goal,plate:1000,top:1000,capacity:20000,remaining:limit};
}
export function advanceBalloon(previous,input){
 const s={...previous};
 if(s.phase>=4)return s;
 s.frame=Math.min(1e7,s.frame+1);s.event=0;
 if([0,2].includes(s.phase)&&[16,32].includes(input)&&s.remaining>0){
  // Compare jump instant with the estimated or elapsed bottom contact.
  const distance=s.strokes===0?0:s.phase===2?Math.ceil((s.top-s.plate)/s.pressrate):s.bottomAge;
  s.quality=Math.max(0,100-Math.max(0,distance-5)*7);
  s.streak=s.quality>=72?Math.min(4,s.streak+1):0;
  if(input===32&&s.quality>=88)s.perfect++;
  s.strokes++;s.remaining=s.limit-s.strokes;s.lastKey=input;s.event=1;s.fraction=0;s.strokeAir=0;
  s.jumpY=s.top-s.plate;s.jumpV=input===32?240:152;s.phase=1;
 }
 switch(s.phase){
 case 0:s.bottomAge=Math.min(1000,s.bottomAge+1);break;
 case 1:{
  const restored=Math.min(s.plate,s.spring),nextSurface=s.top-s.plate+restored;
  s.plate-=restored;s.jumpY+=s.jumpV;s.jumpV-=20;
  if(s.jumpV<=0&&s.jumpY<=nextSurface){s.jumpY=nextSurface;s.phase=2;s.landings++;s.event=2;s.landPlate=s.plate;}break;
 }
 case 2:{
  const displaced=Math.min(s.pressrate,s.top-s.plate);
  const scaledVolume=displaced*(112+s.quality+s.streak*11)+s.fraction;
  const available=s.capacity-s.air,pumped=Math.min(available,Math.floor(scaledVolume/100));
  s.fraction=scaledVolume%100;s.air+=pumped;s.strokeAir+=pumped;s.plate+=displaced;s.jumpY=s.top-s.plate;
  if(s.plate===s.top){
   s.fullStrokes+=+(s.landPlate<=s.spring);s.bottomAge=0;s.phase=0;s.event=3;
   if(s.remaining===0){s.phase=3;s.fuel=s.air;s.flightY=0;s.flightV=0;s.peak=0;s.launchFrame=s.frame;s.event=4;}
  }
  break;
 }
 case 3:{
  s.fuel=Math.max(0,s.fuel-s.leak);
  const acceleration=Math.floor(s.fuel/300)-14-Math.trunc(s.flightV/8);
  s.flightV=Math.max(-125,Math.min(200,s.flightV+acceleration));
  s.flightY=Math.max(0,s.flightY+s.flightV);
  s.peak=Math.max(s.peak,Math.floor(s.flightY/75));
  if(s.flightV<=0||s.fuel===0){
   s.phase=s.peak>=s.goal?4:5;s.event=s.phase===4?5:6;
   s.stars=s.phase===5?0:s.peak>=s.goal+Math.floor(s.goal/3)?3:s.peak>=s.goal+Math.floor(s.goal/8)?2:1;
   s.score=s.peak*4+Math.floor(s.air/25)+15*s.perfect+5*s.fullStrokes;
  }
  break;
 }
 }
 return s;
}
