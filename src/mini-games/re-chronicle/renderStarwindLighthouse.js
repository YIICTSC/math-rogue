// Original Starwind region. Painted geometry is derived from the authored rooms, not collision copies.
import {bakeScene,hexToLinear,makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,canUsePassage,movingPlatformAt} from './world';
import {STARWIND_ROOMS} from './starwindLighthouseRooms';

export const starwindRenderIds=STARWIND_ROOMS;
const navy=[0x172235,0x23354a,0x3b4d68,0x596981,0x798ba1,0xa5b3bd,0xd0d5c6];
const lilac=[0x222737,0x353a59,0x51547a,0x6c7196,0x9393b4,0xbeb4ce,0xead9ef];
const gold=[0x303043,0x4a4353,0x736057,0x9d8064,0xcba36e,0xf4d198,0xffedc6];
const teal=[0x1d2e40,0x2c495a,0x386e75,0x519697,0x75bdb2,0xa5decc,0xddf7e0];
const white=[0x213147,0x3c5367,0x5a748d,0x8197a8,0xacbcc8,0xdce4da,0xfcf5df];
export const starwindRamps=[navy,lilac,gold,teal,white];
export const starwindEnvironment={
 ambient:{near:[.48,.52,.55],far:[.37,.43,.54]},
 sun:{dir:[-.72,.69],color:[.93,.88,1],intensity:.67},
 fog:{near:[.045,.07,.11],far:[.115,.168,.223],start:.58,strength:.24},
 bloom:{threshold:.78,intensity:.44,radius:7,halo:.08},
};
const info={
 starwindApron:{seed:211,cap:teal,glow:gold,top:navy[0],middle:navy[2],bottom:teal[2]},
 lensGarden:{seed:218,cap:gold,glow:teal,top:navy[0],middle:lilac[2],bottom:teal[2]},
 gustBellwell:{seed:229,cap:lilac,glow:gold,top:navy[0],middle:navy[1],bottom:lilac[2]},
 signalBattery:{seed:237,cap:gold,glow:gold,top:navy[0],middle:lilac[1],bottom:gold[1]},
 starwindLantern:{seed:245,cap:white,glow:gold,top:navy[0],middle:navy[1],bottom:lilac[2]},
 skywatchLedge:{seed:251,cap:white,glow:teal,top:navy[0],middle:lilac[2],bottom:white[2]},
};
const layers=[
 {name:'starwindSky',z:.969,parallax:.14,occ:0},
 {name:'starwindHorizon',z:.87,parallax:.37,occ:0},
 {name:'starwindStructures',z:.716,parallax:.73,occ:0},
 {name:'starwindMachines',z:.56,parallax:1,occ:0},
 {name:'starwindSolids',z:.459,parallax:1,occ:127},
];
const dynamicDeck=makeStyle({z:.432,occ:86,shade:'bevel'});
const dynamicGate=makeStyle({z:.411,occ:8,shade:'bevel'});
const rnd=(i,j)=>((Math.imul(i+9,1636231)^Math.imul(j+43,743797))>>>0)%1009/1009;
const lamps={
 starwindApron:[[262,342],[545,320],[926,267],[1237,347],[1590,236]],
 lensGarden:[[247,427],[611,352],[991,278],[1289,307],[1654,315],[1858,250]],
 gustBellwell:[[375,652],[375,525],[375,410],[375,292],[756,165]],
 signalBattery:[[245,461],[533,355],[765,467],[1107,409],[1302,307]],
 starwindLantern:[[389,1159],[389,996],[389,830],[389,668],[389,508],[389,347],[819,151]],
 skywatchLedge:[[197,440],[543,386],[932,256],[1230,294],[1570,258],[1737,211]],
};
function arch(b,x,y,w,h,r){
 const bend=Math.min(w*.25,h*.24),p=[[x,y+h],[x,y+bend],[x+bend,y],[x+w-bend,y],[x+w,y+bend],[x+w,y+h]];
 for(let i=1;i<p.length;i++){
  const [[a,c],[u,v]]=p.slice(i-1,i+1);b.line(a,c,u,v,r[1],13);b.line(a-1,c-3,u-1,v-3,r[3],2);
 }
}
function stone(b,x,y,w,h,c){
 b.rect(x,y,w,h,navy[2]);b.rect(x,y,w,Math.min(h,3),c[5]);
 if(h>6)b.rect(x,y+4,w,2,c[3]);
 for(let u=x+9;u<x+w-5;u+=34)b.rect(u,y+7,Math.min(18,x+w-u-3),3,c[2]);
 if(h>30)for(let i=0,z=y+18;z<y+h-5;i++,z+=20)for(let u=x+8+(i%2)*22;u<x+w-6;u+=48)
  b.rect(u,z,Math.min(x+w-u-4,40),3,i%3===0?c[1]:navy[3]);
}
function glass(b,x,y,s,r){
 b.poly([[x,y-44*s],[x+19*s,y-19*s],[x+10*s,y+23*s],[x-10*s,y+23*s],[x-19*s,y-19*s]],r[3]);
 b.poly([[x,y-44*s],[x,y-13*s],[x-10*s,y+23*s],[x-19*s,y-19*s]],r[4]);
 b.line(x,y-44*s,x-18*s,y-19*s,r[6],2);
 b.line(x+19*s,y-19*s,x+10*s,y+23*s,r[5],2);
 b.line(x-18*s,y-19*s,x+19*s,y-19*s,r[5],1);
}
function dial(b,x,y,r,c){
 b.disc(x,y,r+5,navy[1]);b.disc(x,y,r,c[2]);b.disc(x,y,r-4,navy[2]);
 for(let i=0;i<8;i++){
  const a=Math.PI*i/4,u=Math.sin(a),v=Math.cos(a);
  b.line(x+u*r*.28,y+v*r*.28,x+u*(r-3),y+v*(r-3),c[4],3);
 }
 b.disc(x,y,6,c[4]);b.disc(x,y,2,c[6]);
}
function vent(b,x,y,r,c){
 b.disc(x,y,r+4,navy[1]);b.disc(x,y,r,c[3]);b.disc(x,y,r-5,navy[1]);
 for(let i=-2;i<=2;i++)b.line(x+i*r*.29,y-r*.70,x+i*r*.29,y+r*.70,c[3],2);
}
function starbloom(b,x,y,s,c){
 b.poly([[x,y-18*s],[x+5*s,y-5*s],[x+19*s,y],[x+5*s,y+5*s],[x,y+18*s],[x-5*s,y+5*s],[x-19*s,y],[x-5*s,y-5*s]],c[4]);
 b.disc(x,y,5*s,c[6]);
}
const painters={
 starwindApron(b,r){
  for(let i=0,x=198;x<r.width;x+=224,i++){
   const y=r.floor-121-(i%3)*21;b.line(x,y-16,x,r.floor+3,navy[2],7);
   b.line(x+2,y-13,x+2,r.floor+3,teal[4],1);
   b.poly([[x+2,y],[x+77,y+15],[x+60,y+41],[x+2,y+34]],i%2?teal[4]:gold[4]);
   b.line(x+2,y+17,x+67,y+28,navy[2],2);b.disc(x,y-19,6,gold[4]);
  }
  for(let x=60;x<r.width;x+=75)b.line(x,r.floor-15,x+34,r.floor-15,teal[3],3);
 },
 lensGarden(b,r){
  for(const [x,y,s] of [[437,353,.85],[852,274,1.15],[1223,275,.98],[1608,312,.7],[1852,240,.71]]){
   b.line(x,y+18*s,x,r.floor-11,navy[2],10);
   b.line(x+3,y+22*s,x+3,r.floor-9,teal[3],2);glass(b,x,y,s,teal);
   b.line(x-24,y+32,x+24,y+32,gold[3],6);
  }
  for(let i=0,x=131;x<r.width;x+=132,i++){
   const y=r.floor-43;
   b.poly([[x-21,y+34],[x-31,y+7],[x+35,y+7],[x+24,y+34]],gold[2]);
   b.line(x-31,y+7,x+35,y+7,gold[4],3);
   for(let j=0;j<4;j++)glass(b,x-22+j*15,y-rnd(j,i)*13,.27,j%2?teal:lilac);
  }
 },
 gustBellwell(b,r){
  for(const x of [328,431]){
   b.line(x,105,x,r.floor+9,navy[1],13);b.line(x-2,105,x-2,r.floor+9,lilac[4],2);
   for(let y=116;y<r.floor;y+=27)b.rect(x-4,y,9,3,lilac[3]);
  }
  dial(b,375,135,37,gold);
  for(const [x,y,s] of [[184,249,.86],[588,344,1.13],[719,529,.83]]){
   b.line(x,y-113,x,y-27,lilac[4],4);
   b.poly([[x-14*s,y-27*s],[x+14*s,y-27*s],[x+22*s,y+18*s],[x+36*s,y+34*s],[x-36*s,y+34*s],[x-23*s,y+14*s]],gold[2]);
   b.line(x-36*s,y+32*s,x+36*s,y+32*s,gold[4],3);b.disc(x,y+35*s,6,gold[5]);
  }
 },
 signalBattery(b,r){
  for(const [x,y,w] of [[279,283,185],[603,259,217],[927,252,201]]){
   arch(b,x-28,y-54,w+56,r.floor-y+49,gold);
   b.rect(x,y,w,r.floor-y-14,navy[2]);b.rect(x+4,y+4,w-8,r.floor-y-26,navy[1]);
   for(let u=x+27;u<x+w-18;u+=48){b.rect(u-13,y+34,27,110,gold[2]);glass(b,u,y+87,.66,gold);}
   b.line(x,y+156,x+w,y+156,gold[4],2);
  }
  for(const x of [405,704,1042])vent(b,x,478,23,gold);
 },
 starwindLantern(b,r){
  const track=r.movingPlatforms[0],mid=track.from.x+track.width*.5;
  for(const x of [track.from.x+9,track.from.x+track.width-10]){
   b.line(x,188,x,track.from.y+8,navy[1],15);b.line(x-2,190,x-2,track.from.y+8,white[4],2);
   for(let y=191;y<track.from.y;y+=29)b.rect(x-6,y,13,3,white[3]);
  }
  dial(b,mid,204,44,white);
  for(let i=0,y=279;y<r.floor-49;i++,y+=139){
   b.line(63,y,1010,y,navy[2],5);
   b.rect(114,y-22,48,18,navy[1]);
   for(let j=0;j<=i;j++)b.rect(119+j*4,y-17,2,8,white[4]);
  }
  b.disc(819,139,69,navy[1]);b.disc(819,139,63,white[2]);b.disc(819,139,59,lilac[2]);
  glass(b,819,139,1.25,gold);starbloom(b,819,139,1.15,gold);
 },
 skywatchLedge(b,r){
  for(const [x,y,z] of [[461,397,.70],[863,287,1.16],[1437,304,.82],[1683,249,.94]]){
   b.line(x,y,x-18*z,y+49*z,white[3],4);b.line(x-18*z,y+49*z,x+17*z,y+49*z,navy[2],4);
   b.poly([[x-44*z,y-9*z],[x+32*z,y-34*z],[x+21*z,y-1*z],[x-14*z,y+20*z]],white[2]);
   b.line(x-43*z,y-11*z,x+31*z,y-36*z,white[5],2);
   b.line(x-5*z,y+1*z,x+2*z,y-30*z,teal[5],2);
  }
  for(let i=0,x=244;x<r.width;x+=179,i++){
    const y=r.floor-28-i%3*10;b.line(x,y,x+51,y,white[2],3);b.line(x+12,y+6,x+70,y+6,white[1],2);
  }
 },
};
export function buildStarwindLighthouse(id,w,h){
 const room=ROOMS[id],t=info[id],blockHeight=room.height??h,end=room.width+154;
 return bakeScene({seed:t.seed,view:[w,h],size:[end,blockHeight],layers,stages:[
  {name:'Starwind horizon, beacon mechanisms and physical platforms',paint({layers:L}){
   const sky=L.starwindSky.brush({z:.966,occ:0});
   for(let y=0;y<blockHeight;y+=9)sky.rect(0,y,end,9,y<blockHeight*.23?t.top:y<blockHeight*.61?t.middle:t.bottom);
   for(let i=0;i<108;i++){const x=rnd(i,t.seed)*end,y=rnd(i,22)*blockHeight*.60;sky.rect(x,y,i%8===0?2:1,1,i%5===0?white[5]:navy[3]);}
   const horizon=L.starwindHorizon.brush({z:.875,occ:0});
   for(let i=-1;i*228<end+390;i++){
    const x=i*228, y=(id==='skywatchLedge'?.46:.57)*blockHeight+rnd(i,t.seed)*65;
    horizon.poly([[x-149,blockHeight],[x-115,y+22],[x-49,y+13],[x+11,y-65],[x+61,y-8],[x+131,y+3],[x+195,blockHeight]],t.middle);
    horizon.line(x-49,y+13,x+11,y-65,white[2],2);horizon.line(x+11,y-65,x+61,y-8,white[3],2);
   }
   if(id==='starwindApron'||id==='skywatchLedge'){
    horizon.disc(end*.70,blockHeight*.18,40,white[3]);horizon.disc(end*.70+5,blockHeight*.18-3,37,t.middle);
   }
   const structure=L.starwindStructures.brush({z:.719,occ:0});
   for(let i=0;i*196<end+190;i++){
    const x=i*196-37,jitter=(i%3)*14;
    if(id==='starwindLantern'||id==='gustBellwell'){
     const step=id==='starwindLantern'?294:237;
     for(let y=93;y<room.floor-92;y+=step)arch(structure,x,y+jitter,151,step-6,t.cap);
    }else if(id!=='skywatchLedge'){
     arch(structure,x,91+jitter,160,room.floor-89-jitter,t.cap);
    }else{
     structure.line(x,room.floor-266-jitter,x+178,room.floor-253-jitter,white[2],2);
    }
   }
   const b=L.starwindMachines.brush({z:.56,occ:0});
   painters[id](b,room);
   for(const [x,y] of lamps[id]){
    b.rect(x-7,y-5,14,19,navy[1]);b.rect(x-3,y,6,10,t.glow[5]);b.rect(x-8,y+12,16,3,t.glow[3]);
   }
   const g=L.starwindSolids.brush({z:.456,occ:127});
   for(const [x,width] of room.floorSegments??[[0,room.width]])stone(g,x,room.floor,width,blockHeight-room.floor,t.cap);
   for(const [x,y,width,d] of room.platforms)stone(g,x,y,width,d,t.cap);
   for(const [x,y,width,d] of room.oneWayPlatforms??[])stone(g,x,y,width,d,t.cap);
  }},
 ]});
}
/** Also usable for the two entrance frames in Snowglass and the Greenhouse. */
export function starwindDoor(r,game,p,motion){
 const {x,y}=p.at,b=r.batch.style(dynamicGate),open=canUsePassage(game.progress,p),t=open?teal:gold;
 b.poly([[x-22,y],[x-22,y-33],[x,y-48],[x+22,y-33],[x+22,y]],navy[1]);
 b.line(x-20,y-1,x-20,y-32,4,t[3]);b.line(x+20,y-1,x+20,y-32,4,t[3]);
 b.line(x-20,y-32,x,y-45,3,t[5]);b.line(x+20,y-32,x,y-45,3,t[5]);
 if(open){
  const fx=r.fx.style({blend:'add',lit:false,z:.399});
  const level=motion?.55+Math.sin(game.tick*.057)*.10:.55;
  fx.band(x,y-37,x,y-1,5,12,t[5],level*.38);fx.star(x,y-36,4,t[6],level,1);
 }else{
  b.line(x-17,y-27,x+17,y-27,4,t[2]);b.line(x-17,y-15,x+17,y-15,4,t[2]);
  b.poly([[x,y-26],[x+7,y-20],[x,y-12],[x-7,y-20]],t[5]);
 }
}
export function drawStarwindLighthouse(r,game,w,motion){
 const {progress:{room:id},camera,cameraY,tick}=game,room=ROOMS[id],t=info[id];
 const visible=(x,y,pad=61)=>x>=camera-pad&&x<=camera+w+pad&&y>=cameraY-pad&&y<=cameraY+360+pad;
 for(const p of room.passages)if(visible(p.at.x,p.at.y))starwindDoor(r,game,p,motion);
 for(const lift of room.movingPlatforms??[]){
  const [x,y,wide,h]=movingPlatformAt(lift,tick);
  if(!visible(x+wide*.5,y,81))continue;
  const b=r.batch.style(dynamicDeck);
  b.rect(x,y,wide,h,navy[2]);b.rect(x,y,wide,3,t.cap[6]);
  for(let i=11;i<wide-7;i+=19)b.rect(x+i,y+6,8,3,t.cap[4]);
  b.line(x+7,y-1,x+7,y-15,2,t.cap[3]);b.line(x+wide-7,y-1,x+wide-7,y-15,2,t.cap[3]);
  b.line(x+7,y-15,x+wide-7,y-15,2,t.cap[4]);
 }
 const fx=r.fx.style({blend:'add',lit:false,z:.518});
 for(const [i,[x,y]] of lamps[id].entries()){
  if(!visible(x,y,107))continue;
  r.addLight({x,y:y+6,color:hexToLinear(t.glow[5]),intensity:.72,radius:123,kind:'point'});
  fx.band(x,y+8,x+(i%2?-28:25),y+86,6,41,t.glow[4],.12);
  if(motion)for(let j=0;j<5;j++)fx.rect(x+(j-2)*16,y+(tick*.34+i*9+j*17)%65,2,1,t.cap[6],.25);
 }
 if(id==='starwindLantern'&&visible(819,139,215)){
  const theta=(motion?Math.sin(tick*.019):.18), x=819+theta*259;
  fx.band(819,139,x,165+theta*28,10,72,gold[5],.25);
  fx.star(819,139,13,gold[6],motion?.70+Math.sin(tick*.051)*.19:.71,1);
 }
 if(id==='skywatchLedge'||id==='starwindApron')for(let i=0;i<16;i++){
  const x=(i*115+(motion?tick*.54:0))%room.width,y=cameraY+56+(i*39)%239;
  if(visible(x,y))fx.rect(x,y,6+i%4,1,white[5],i%3===0?.24:.11);
 }
}
