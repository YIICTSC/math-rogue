// Original Lost Starport environments; no imported illustrations or other games' assets.
import {bakeScene,hexToLinear,makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,canUsePassage,movingPlatformAt} from './world.ts';
import {STARPORT_ROOMS} from './lostStarportRooms.ts';

export const starportRenderIds=STARPORT_ROOMS;
const dark=[0x10192f,0x222941,0x384562,0x515e7c,0x6e809a,0x9eafbd,0xd4d9db];
const blue=[0x18314b,0x294762,0x426581,0x6089a4,0x8db5cd,0xbbe0e9,0xe6fbfa];
const ocher=[0x342e42,0x544456,0x7a605e,0xa58066,0xcca272,0xf0c988,0xffefd0];
const pearl=[0x262940,0x474b68,0x687089,0x8b91a2,0xb1b7c1,0xdad9d1,0xf5f2e5];
const cyan=[0x1b3548,0x285667,0x3a7c84,0x569fa1,0x7cc4bd,0xafe5d0,0xe2ffec];
const velvet=[0x281e38,0x493450,0x694663,0x8e6686,0xb7879e,0xd6abc0,0xf6dbe2];
export const lostStarportRamps=[dark,blue,ocher,pearl,cyan,velvet];
export const lostStarportEnvironment={
 ambient:{near:[.41,.47,.56],far:[.30,.39,.53]},
 sun:{dir:[-.61,.78],color:[.76,.85,1],intensity:.62},
 fog:{near:[.044,.066,.118],far:[.107,.155,.241],start:.60,strength:.23},
 bloom:{threshold:.79,intensity:.44,radius:7,halo:.087},
};
const style={
 mooringArrival:{seed:511,trim:cyan,sign:ocher,bay:200},
 compassQuay:{seed:521,trim:blue,sign:ocher,bay:217},
 halyardSpire:{seed:529,trim:pearl,sign:cyan,bay:188},
 ballastHold:{seed:537,trim:velvet,sign:ocher,bay:183},
 chartCabin:{seed:541,trim:blue,sign:cyan,bay:195},
 severedDrydock:{seed:551,trim:ocher,sign:ocher,bay:213},
 starwakeExchange:{seed:563,trim:pearl,sign:cyan,bay:206},
};
const layers=[
 {name:'lostStarportSky',z:.972,parallax:.14,occ:0},
 {name:'lostStarportHorizon',z:.875,parallax:.37,occ:0},
 {name:'lostStarportRibs',z:.722,parallax:.72,occ:0},
 {name:'lostStarportLandmarks',z:.56,parallax:1,occ:0},
 {name:'lostStarportDecks',z:.46,parallax:1,occ:127},
];
const doorStyle=makeStyle({z:.413,occ:7,shade:'bevel'});
const movingStyle=makeStyle({z:.437,occ:88,shade:'bevel'});
const pick=(i,j)=>((Math.imul(i+29,1971967)^Math.imul(j+17,572663))>>>0)%1021/1021;
const lights={
 mooringArrival:[[197,397],[478,367],[814,289],[1193,321],[1537,387]],
 compassQuay:[[246,444],[574,420],[914,313],[1334,317],[1695,305],[2021,449]],
 halyardSpire:[[372,1085],[372,945],[372,798],[372,651],[372,505],[372,361],[372,224],[871,149]],
 ballastHold:[[216,533],[511,462],[768,413],[1118,374]],
 chartCabin:[[186,173],[468,254],[757,315],[1088,266],[1283,164]],
 severedDrydock:[[240,502],[567,507],[1047,437],[1356,460],[1691,393],[1938,494]],
 starwakeExchange:[[185,434],[570,340],[881,271],[1251,365],[1570,392]],
};
function deck(b,x,y,w,h,c){
 b.rect(x,y,w,h,dark[2]);b.rect(x,y,w,Math.min(h,3),c[5]);
 if(h>5)b.rect(x,y+4,w,2,c[3]);
 for(let u=x+7;u<x+w-4;u+=31)b.rect(u,y+6,Math.min(10,x+w-u-3),3,c[2]);
 if(h>29)for(let i=0,v=y+18;v<y+h-7;i++,v+=20){
  for(let u=x+9+(i%2)*22;u<x+w-6;u+=48)b.rect(u,v,Math.min(39,x+w-u-3),2,i%2?c[1]:dark[3]);
 }
}
function sag(b,x,y,u,v,g,c){
 let a=x,f=y;
 for(let n=1;n<=14;n++){
  const t=n/14,q=x+(u-x)*t,k=y+(v-y)*t+Math.sin(t*Math.PI)*g;
  b.line(a,f,q,k,c[1],4);b.line(a,f-2,q,k-2,c[3],1);a=q;f=k;
 }
}
function clock(b,x,y,r,c){
 b.disc(x,y,r+5,dark[1]);b.disc(x,y,r,c[2]);b.disc(x,y,r-4,dark[2]);
 for(let i=0;i<12;i++){
  const t=Math.PI*i/6,p=Math.cos(t),q=Math.sin(t);
  b.line(x+p*r*.8,y+q*r*.8,x+p*r*.96,y+q*r*.96,c[i%3?3:5],i%3?1:2);
 }
 b.poly([[x,y-r*.8],[x+11,y+3],[x,y+r*.66],[x-10,y-1]],c[4]);b.disc(x,y,4,c[6]);
}
function ship(b,x,y,w,h,c){
 b.poly([[x-w*.54,y-8],[x+w*.54,y-8],[x+w*.32,y+h*.25],[x-w*.30,y+h*.25]],c[1]);
 b.line(x-w*.54,y-8,x+w*.54,y-8,c[3],3);
 const mast=x-w*.06;
 b.line(mast,y-h-13,mast,y-9,dark[2],6);
 b.poly([[mast+5,y-h],[mast+5,y-23],[x+w*.43,y-24],[x+w*.35,y-h*.68]],c[3]);
 b.line(mast+5,y-h,mast+5,y-22,c[5],2);sag(b,mast,y-h-13,x-w*.47,y-12,12,c);
}
function arch(b,x,y,w,h,r){
 const s=Math.min(w*.26,h*.25),p=[[x,y+h],[x+w*.06,y+s],[x+w*.30,y],[x+w*.7,y],[x+w*.94,y+s],[x+w,y+h]];
 for(let i=1;i<p.length;i++){const [[a,c],[u,z]]=p.slice(i-1,i+1);b.line(a,c,u,z,r[1],12);b.line(a-1,c-3,u-1,z-3,r[3],2);}
}
function crystal(b,x,y,r,c){
 b.poly([[x,y-r*1.4],[x+r*.73,y-r*.47],[x+r*.49,y+r*.92],[x-r*.41,y+r*.92],[x-r*.74,y-r*.34]],c[3]);
 b.poly([[x,y-r*1.4],[x,y-r*.08],[x-r*.41,y+r*.92],[x-r*.74,y-r*.34]],c[4]);
 b.line(x,y-r*1.4,x-r*.74,y-r*.34,c[6],1);
}
const scenery={
 mooringArrival(b,r){
  for(const [x,w,h] of [[330,202,145],[753,303,196],[1242,251,178]])ship(b,x,r.floor-45,w,h,cyan);
  for(let i=0,x=178;x<r.width;x+=184,i++){
   b.line(x,r.floor-148,x,r.floor+4,dark[2],11);
   b.line(x+2,r.floor-143,x+2,r.floor+4,cyan[4],2);
   if(i>0)sag(b,x-184,r.floor-114,x,r.floor-143,30,cyan);
  }
 },
 compassQuay(b,r){
  for(const [x,y,k] of [[459,338,52],[945,240,63],[1570,303,59]])clock(b,x,y,k,ocher);
  for(const x of [497,1237]){
   b.line(x,266,x,r.floor,dark[2],12);b.line(x+3,266,x+3,r.floor,blue[4],2);b.rect(x-10,266,20,4,ocher[4]);
  }
  sag(b,497,277,1237,277,56,blue);
  for(let i=0;i<24;i++){
   const x=610+pick(i,30)*600,y=602+pick(i,52)*27;
   b.line(x,y,Math.min(1222,x+12+pick(i,61)*46),y,i%3?blue[2]:blue[4],1);
  }
 },
 halyardSpire(b,r){
  const top=235;
  for(const x of [318,416]){
   b.line(x,top-142,x,r.floor+7,dark[2],13);b.line(x-2,top-142,x-2,r.floor+7,pearl[4],2);
   for(let y=top-136;y<r.floor;y+=27)b.rect(x-5,y,10,3,pearl[3]);
  }
  clock(b,369,123,43,pearl);
  for(let i=0;i<7;i++){
   const x=i%2?681:585,y=202+i*119;
   segSail(b,x,y,135+(i%3)*25,95,pearl);
  }
 },
 ballastHold(b,r){
  for(let i=0,x=208;x<r.width-75;x+=183,i++){
   const y=r.floor-40-(i%3)*36;
   b.rect(x-51,y-21,102,32,dark[2]);b.rect(x-50,y-22,100,4,velvet[3]);
   for(let j=0;j<4;j++)crystal(b,x-35+j*24,y-28,13+(j%2)*9,i%2?cyan:velvet);
   sag(b,x-66,y-89,x+66,y-89,22,velvet);
  }
 },
 chartCabin(b,r){
  for(const [x,y,k] of [[313,198,58],[761,240,102],[1119,208,57]]){
   b.disc(x,y,k+8,dark[1]);b.disc(x,y,k,blue[2]);b.disc(x,y,k-4,blue[1]);b.disc(x,y,k-13,dark[2]);
   for(let j=0;j<8;j++){
    const a=pick(j,x)*Math.PI*2,u=x+Math.cos(a)*(k*.62),v=y+Math.sin(a)*(k*.62);
    b.disc(u,v,2,cyan[5]);if(j%2===0)b.line(x,y,u,v,blue[3],1);
   }b.disc(x,y,4,cyan[6]);
  }
  for(let x=122;x<r.width;x+=288)b.rect(x,r.floor-83,142,4,pearl[4]);
 },
 severedDrydock(b,r){
  for(const [x,w,h] of [[610,287,216],[1152,322,241],[1663,256,193]]){
   const y=r.floor-68;
   b.line(x-w*.45,y-h,x+w*.43,y-h,ocher[2],9);
   b.line(x-w*.45,y-h,x-w*.34,y,dark[2],12);
   b.line(x+w*.42,y-h,x+w*.42,y,dark[2],12);
   sag(b,x-w*.38,y-h,x+w*.38,y-h,24,ocher);
   b.poly([[x-w*.52,y-8],[x+w*.49,y-19],[x+w*.34,y+56],[x-w*.23,y+55]],ocher[2]);
   b.line(x-w*.49,y-8,x+w*.46,y-19,ocher[4],3);
   for(let i=0;i<4;i++)b.line(x-w*.37+i*w*.18,y-9,x-w*.21+i*w*.13,y+52,ocher[3],3);
  }
 },
 starwakeExchange(b,r){
  for(const [x,y,w] of [[375,303,190],[744,270,224],[1130,253,209],[1440,281,174]]){
   segSail(b,x,y,w,119,cyan);
   b.line(x,y+12,x,r.floor,pearl[2],8);
   clock(b,x+18,y+37,18,cyan);
  }
  sag(b,150,r.floor-299,r.width-46,r.floor-294,61,pearl);
 },
};
function segSail(b,x,y,w,h,c){
 b.poly([[x-w*.51,y],[x+w*.56,y-13],[x+w*.46,y+h*.78],[x+w*.22,y+h],[x-w*.54,y+h*.79]],c[3]);
 b.poly([[x-w*.51,y],[x+w*.56,y-13],[x-w*.04,y+h*.53],[x-w*.54,y+h*.79]],c[4]);
 b.line(x-w*.51,y,x+w*.56,y-13,c[5],2);b.line(x-w*.54,y+h*.79,x+w*.22,y+h,c[2],2);
}
export function buildLostStarport(id,w,h){
 const room=ROOMS[id],t=style[id],height=room.height??h,end=room.width+140;
 return bakeScene({seed:t.seed,view:[w,h],size:[end,height],layers,stages:[
  {name:'lost harbor lights, ropes, ramps and exact berth geometry',paint({layers:L}){
   const sky=L.lostStarportSky.brush({z:.967,occ:0});
   for(let y=0;y<height;y+=9)sky.rect(0,y,end,9,y<height*.2?dark[0]:y<height*.62?t.trim[1]:t.trim[2]);
   for(let i=0;i<128;i++){const x=pick(i,t.seed)*end,y=pick(i,31)*height*.67;sky.rect(x,y,i%9===0?2:1,1,i%7===0?pearl[5]:blue[3]);}
   const far=L.lostStarportHorizon.brush({z:.874,occ:0});
   for(let i=-1;i*239<end+270;i++){
    const x=i*239,y=height*.61+pick(i,t.seed)*80;
    far.poly([[x-133,height],[x-104,y+31],[x-59,y+19],[x+20,y-44],[x+85,y+17],[x+174,height]],dark[2]);
    if(id==='mooringArrival'||id==='compassQuay'||id==='starwakeExchange')ship(far,x+60,y+22,149,88,t.trim);
   }
   if(id==='halyardSpire')for(let i=0;i<6;i++){
    const x=137+i*167,y=189+(i%3)*73;
    far.line(x,y,x,Math.min(height,y+729),blue[2],4);
    far.line(x,y+28,x+85,y+206,pearl[2],2);
    far.rect(x-5,y+15,10,3,cyan[4]);
   }
   const rib=L.lostStarportRibs.brush({z:.724,occ:0});
   for(let i=0;i*t.bay<end+t.bay;i++){
    const x=i*t.bay-37, y=79+(i%3)*22;
    if(id==='halyardSpire')for(let v=100;v<room.floor-110;v+=247)arch(rib,x,v+y-40,t.bay-32,237,t.trim);
    else arch(rib,x,y,t.bay-30,room.floor-y+10,t.trim);
   }
   const art=L.lostStarportLandmarks.brush({z:.557,occ:0});
   scenery[id](art,room);
   for(const [x,y] of lights[id]){
    art.rect(x-7,y-5,14,19,dark[1]);art.rect(x-3,y+1,6,10,t.sign[5]);art.rect(x-7,y+12,14,3,t.sign[3]);
   }
   const solids=L.lostStarportDecks.brush({z:.457,occ:127});
   for(const [x,width] of room.floorSegments??[[0,room.width]])deck(solids,x,room.floor,width,height-room.floor,t.trim);
   for(const [x,y,width,d] of room.platforms)deck(solids,x,y,width,d,t.trim);
   for(const [x,y,width,d] of room.oneWayPlatforms??[])deck(solids,x,y,width,d,t.trim);
  }},
 ]});
}
export function lostStarportDoor(r,game,p,motion){
 if(p.requires==='starportTideSeal'&&!canUsePassage(game.progress,p))return;
 const {x,y}=p.at,b=r.batch.style(doorStyle),open=canUsePassage(game.progress,p),c=open?cyan:ocher;
 b.poly([[x-23,y],[x-23,y-30],[x-11,y-45],[x+11,y-45],[x+23,y-30],[x+23,y]],dark[1]);
 b.line(x-20,y-1,x-20,y-30,4,c[3]);b.line(x+20,y-1,x+20,y-30,4,c[3]);b.rect(x-11,y-44,22,3,c[5]);
 b.line(x-20,y-30,x-11,y-42,3,c[5]);b.line(x+20,y-30,x+11,y-42,3,c[5]);
 if(open){
  const s=motion?.57+Math.sin(game.tick*.062)*.12:.60,fx=r.fx.style({blend:'add',lit:false,z:.399});
  fx.band(x,y-34,x,y-1,6,11,c[5],s*.36);fx.star(x,y-34,4,c[6],s,1);
 }else{
  b.line(x-17,y-25,x+17,y-25,4,c[2]);b.line(x-17,y-15,x+17,y-15,4,c[2]);
  b.poly([[x,y-25],[x+7,y-20],[x,y-12],[x-7,y-20]],c[5]);
 }
}
export function drawLostStarport(r,game,w,motion){
 const {progress:{room:id},camera,cameraY,tick}=game,room=ROOMS[id],t=style[id];
 const seen=(x,y,pad=77)=>x>=camera-pad&&x<=camera+w+pad&&y>=cameraY-pad&&y<=cameraY+360+pad;
 for(const p of room.passages)if(seen(p.at.x,p.at.y))lostStarportDoor(r,game,p,motion);
 for(const p of room.movingPlatforms??[]){
  const [x,y,width,h]=movingPlatformAt(p,tick);
  if(!seen(x+width*.5,y,105))continue;
  const b=r.batch.style(movingStyle);
  b.rect(x,y,width,h,dark[2]);b.rect(x,y,width,3,t.sign[5]);
  if(id==='halyardSpire'){
   b.line(x+8,y-1,x+8,y-19,2,t.trim[3]);b.line(x+width-8,y-1,x+width-8,y-19,2,t.trim[3]);
   b.line(x+8,y-19,x+width-8,y-19,2,t.trim[4]);
  }else{
   b.poly([[x+5,y+h],[x+width-6,y+h],[x+width-23,y+h+15],[x+23,y+h+15]],t.trim[3]);
   b.line(x+23,y+h+15,x+width-23,y+h+15,3,t.trim[2]);
  }
  for(let u=x+8;u<x+width-9;u+=17)b.rect(u,y+5,7,3,t.trim[4]);
 }
 const fx=r.fx.style({blend:'add',lit:false,z:.518});
 for(const [i,[x,y]] of lights[id].entries()){
  if(!seen(x,y,104))continue;
  r.addLight({x,y:y+8,color:hexToLinear(t.sign[5]),intensity:.67,radius:117,kind:'point'});
  fx.band(x,y+10,x+(i%2?-23:24),y+82,7,35,t.sign[4],.109);
  if(motion)for(let j=0;j<6;j++)fx.rect(x+(j-3)*14,y+42-(tick*.28+i*11+j*19)%54,1,1,t.sign[6],.29);
 }
 if(id==='mooringArrival'||id==='starwakeExchange')for(let i=0;i<20;i++){
  const x=(i*117+(motion?tick*.51:0))%room.width,y=cameraY+47+(i*37)%264;
  if(seen(x,y,8))fx.rect(x,y,3+i%5,1,t.trim[5],i%4===0?.32:.16);
 }
}
