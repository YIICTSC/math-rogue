// Original workshop scenery; moving art is drawn from the same collision geometry as the player.
import {bakeScene,hexToLinear,makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,canUsePassage,movingPlatformAt} from './world';
import {CRAFT_ROOMS,CRAFT_STATIONS} from './reverseCraftRooms';

export const reverseCraftRenderIds=CRAFT_ROOMS;
const smoke=[0x191923,0x29273b,0x3d3b50,0x55556a,0x747383,0x9a969f,0xcac3b5];
const russet=[0x382231,0x583544,0x825050,0xa6755a,0xc49a70,0xe1bb88,0xffdfa5];
const paper=[0x312b47,0x4e4266,0x6c587e,0x947da0,0xbba5b5,0xdac5c3,0xf5e4cf];
const brass=[0x352e39,0x554750,0x79614e,0xa38255,0xc2a168,0xeccc87,0xffe8b2];
const ink=[0x1b2737,0x2e3e59,0x455b78,0x5e7e99,0x85a2b8,0xb3ced5,0xe5eff0];
const jade=[0x21333a,0x325257,0x487778,0x679a92,0x8db8a1,0xbae0b6,0xeaf5cf];
export const reverseCraftRamps=[smoke,russet,paper,brass,ink,jade];
export const reverseCraftEnvironment={
 ambient:{near:[.42,.38,.43],far:[.38,.34,.42]},
 sun:{dir:[-.59,.81],color:[.99,.89,.78],intensity:.65},
 fog:{near:[.056,.046,.086],far:[.115,.090,.148],start:.60,strength:.24},
 bloom:{threshold:.80,intensity:.39,radius:6,halo:.07},
};
const themes={
 backstageFoundry:{seed:311,frame:russet,light:brass,rack:189},
 papercutRun:{seed:319,frame:paper,light:brass,rack:183},
 weftShaft:{seed:323,frame:ink,light:jade,rack:202},
 diePressHall:{seed:331,frame:russet,light:brass,rack:225},
 enamelArchive:{seed:337,frame:paper,light:jade,rack:193},
 shadowKiln:{seed:349,frame:russet,light:brass,rack:209},
};
const layers=[
 {name:'reverseCraftBackdrop',z:.965,parallax:.16,occ:0},
 {name:'reverseCraftMachinesFar',z:.87,parallax:.33,occ:0},
 {name:'reverseCraftFrames',z:.723,parallax:.69,occ:0},
 {name:'reverseCraftTools',z:.556,parallax:1,occ:0},
 {name:'reverseCraftSolid',z:.458,parallax:1,occ:121},
];
const deck=makeStyle({z:.432,occ:87,shade:'bevel'});
const frame=makeStyle({z:.409,occ:9,shade:'bevel'});
const rand=(i,j)=>((Math.imul(i+29,1900511)^Math.imul(j+19,373457))>>>0)%1021/1021;
const lamps={
 backstageFoundry:[[223,396],[566,368],[863,315],[1211,372],[1411,392]],
 papercutRun:[[169,354],[542,330],[829,265],[1237,222],[1619,245],[2018,205]],
 weftShaft:[[375,776],[375,657],[375,521],[375,405],[375,288],[759,163]],
 diePressHall:[[239,413],[521,420],[1163,406],[1489,339],[1719,288]],
 enamelArchive:[[177,240],[512,321],[827,449],[1146,400],[1507,320]],
 shadowKiln:[[236,393],[576,378],[855,337],[1138,383],[1437,300]],
};
function slab(b,x,y,w,h,c){
 b.rect(x,y,w,h,smoke[2]);b.rect(x,y,w,Math.min(h,3),c[5]);
 if(h>6)b.rect(x,y+4,w,2,c[3]);
 for(let u=x+9;u<x+w-4;u+=32)b.rect(u,y+6,Math.min(14,x+w-u-3),3,c[2]);
 if(h>29)for(let i=0,v=y+17;v<y+h-6;i++,v+=21)for(let u=x+7+(i%2)*21;u<x+w-6;u+=49)
  b.rect(u,v,Math.min(40,x+w-u-3),2,i%3===0?c[1]:smoke[3]);
}
function arch(b,x,y,w,h,c){
 const v=Math.min(w*.26,h*.22),p=[[x,y+h],[x,y+v],[x+v,y],[x+w-v,y],[x+w,y+v],[x+w,y+h]];
 for(let i=1;i<p.length;i++){const [[a,z],[u,q]]=p.slice(i-1,i+1);b.line(a,z,u,q,c[1],10);b.line(a+1,z-3,u+1,q-3,c[3],2);}
}
function gear(b,x,y,r,c){
 b.disc(x,y,r+4,smoke[1]);b.disc(x,y,r,c[2]);b.disc(x,y,r-4,smoke[1]);
 for(let i=0;i<10;i++){
  const n=i*Math.PI/5,u=Math.cos(n),v=Math.sin(n);
  b.line(x+u*r*.25,y+v*r*.25,x+u*r,y+v*r,c[3],3);b.disc(x+u*r,y+v*r,2,c[3]);
 }
 b.disc(x,y,r*.22,c[4]);
}
function motif(b,x,y,r,c,shape){
 if(shape%3===0){b.poly([[x,y-r],[x+r*.91,y],[x,y+r],[x-r*.91,y]],c);return;}
 if(shape%3===1){b.poly([[x-r,y+r*.64],[x+r,y+r*.64],[x,y-r]],c);return;}
 for(let j=0;j<4;j++){const a=Math.PI*j*.5;b.disc(x+Math.cos(a)*r*.61,y+Math.sin(a)*r*.61,r*.37,c);}
}
function spool(b,x,y,r,c){
 b.rect(x-r*.9,y-r*.65,r*1.8,r*1.3,c[3]);b.rect(x-r,y-r*.65,r*.24,r*1.3,c[5]);b.rect(x+r*.76,y-r*.65,r*.24,r*1.3,c[5]);
 for(let i=0;i<7;i++)b.line(x-r*.64+i*r*.18,y-r*.53,x-r*.73+i*r*.22,y+r*.53,c[4],1);
}
const scenes={
 backstageFoundry(b,r){
  for(let i=0;i<7;i++){
   const x=151+i*221,y=r.floor-112-(i%3)*31;
   b.rect(x-61,y,129,14,russet[3]);b.rect(x-58,y+16,8,r.floor-y-15,smoke[1]);b.rect(x+53,y+16,8,r.floor-y-15,smoke[1]);
   b.line(x-49,y+44,x+57,y+44,russet[2],4);
   for(let j=0;j<5;j++)b.rect(x-48+j*22,y-5,14,3,paper[j%3+2]);
   b.line(x,82,x,y-28,smoke[2],3);
   b.poly([[x-30,y-103],[x+29,y-92],[x+23,y-42],[x-18,y-44]],paper[3]);
   motif(b,x,y-72,17,paper[5],i);
  }
 },
 papercutRun(b,r){
  for(let i=0;i<12;i++){
   const x=151+i*170,y=159+(i%4)*27;
   b.line(x,69,x,y-10,smoke[2],3);
   b.poly([[x-39,y-15],[x+35,y-15],[x+42,y+61],[x+9,y+82],[x-42,y+64]],i%2?paper[3]:paper[2]);
   for(let j=0;j<3;j++)motif(b,x-22+j*22,y+27+j%2*16,10+j*2,i%2?paper[5]:brass[4],i+j);
   b.line(x-35,y+58,x+32,y+61,paper[4],2);
  }
  for(let x=54;x<r.width;x+=63)b.line(x,r.floor-12,x+38,r.floor-12,russet[2],3);
 },
 weftShaft(b,r){
  const p=r.movingPlatforms[0];
  for(const x of [p.from.x+9,p.from.x+p.width-11]){
   b.line(x,p.to.y-116,x,p.from.y+4,smoke[1],12);b.line(x-1,p.to.y-116,x-1,p.from.y+4,ink[4],2);
   for(let y=p.to.y-108;y<p.from.y;y+=23)b.rect(x-4,y,8,3,ink[3]);
  }
  gear(b,375,176,49,ink);
  for(let i=0;i<6;i++){
   const x=125+(i%2)*506,y=208+i*106;
   spool(b,x,y,28,i%2?jade:paper);
   for(let j=0;j<7;j++)b.line(x-21+j*6,y+15,x-9+j*6,y+93-j%3*9,i%2?jade[3]:paper[3],1);
  }
 },
 diePressHall(b,r){
  const p=r.movingPlatforms[0],y=r.floor;
  b.line(p.from.x-39,y+11,p.to.x+p.width+47,y+11,smoke[1],10);
  b.line(p.from.x-39,y+8,p.to.x+p.width+47,y+8,russet[4],2);
  for(const [x,v] of [[520,291],[847,238],[1190,291]]){
   b.rect(x-30,v-72,60,141,ink[2]);b.rect(x-30,v-72,4,141,ink[3]);
   b.rect(x-49,v+56,98,15,russet[2]);b.rect(x-43,v+71,86,4,brass[4]);
   gear(b,x,v-17,31,brass);
   b.line(x,v+79,x,y-26,smoke[2],6);b.line(x+1,v+79,x+1,y-27,ink[3],2);
  }
 },
 enamelArchive(b,r){
  for(let i=0;i<9;i++){
   const x=182+i*163,y=212+(i%3)*49;
   arch(b,x-54,y-32,111,160,paper);
   for(let j=0;j<3;j++){
    const v=y+34+j*32;
    b.line(x-41,v,x+41,v,paper[3],4);
    for(let k=0;k<4;k++){
     const u=x-31+k*20,c=(k+j+i)%2?jade:paper;
     b.poly([[u-5,v],[u-7,v-13],[u-3,v-19],[u+3,v-19],[u+7,v-13],[u+5,v]],c[3]);
     b.rect(u-5,v-18,10,2,c[4]);b.rect(u-3,v-10,6,4,c[5]);
    }
   }
  }
 },
 shadowKiln(b,r){
  for(const [x,y,w] of [[315,344,113],[719,299,135],[1080,334,121],[1330,262,139]]){
   arch(b,x-w*.5,y-89,w,152,russet);
   b.rect(x-18,y-162,36,74,smoke[1]);b.rect(x-15,y-141,5,51,russet[3]);
   b.disc(x,y+3,49,smoke[1]);b.disc(x,y+3,43,russet[3]);b.disc(x,y+3,34,russet[1]);
   for(let j=-2;j<=2;j++)b.line(x+j*10,y-27,x+j*10,y+29,russet[3],3);
   b.line(x-36,y+28,x+36,y+28,brass[5],2);
  }
 },
};
export function buildReverseCraft(id,w,h){
 const room=ROOMS[id],t=themes[id],height=room.height??h,end=room.width+132;
 return bakeScene({seed:t.seed,view:[w,h],size:[end,height],layers,stages:[
  {name:'craft silhouettes, tools and load-bearing frames',paint({layers:L}){
   const sky=L.reverseCraftBackdrop.brush({z:.963,occ:0});
   for(let y=0;y<height;y+=9)sky.rect(0,y,end,9,y<height*.21?smoke[0]:y<height*.62?t.frame[1]:t.frame[2]);
   for(let i=0;i<83;i++)sky.rect(rand(i,t.seed)*end,40+rand(i,29)*(height-97),i%9===0?2:1,1,i%7===0?t.light[4]:t.frame[2]);
   const far=L.reverseCraftMachinesFar.brush({z:.868,occ:0});
   for(let i=0;i*t.rack<end+t.rack;i++){
    const x=i*t.rack,y=115+rand(i,t.seed)*109;
    far.poly([[x-40,height],[x-31,y],[x+10,y-39],[x+33,y-10],[x+65,y+6],[x+67,height]],smoke[2]);
    for(let j=0;j<3;j++)far.rect(x-18+j*15,y+20,8,39,t.frame[2]);
   }
   const support=L.reverseCraftFrames.brush({z:.725,occ:0});
   for(let i=0;i*t.rack<end+t.rack;i++){
    const x=i*t.rack-20,y=84+(i%3)*17;
    if(id==='weftShaft')for(let v=91;v<room.floor-83;v+=215)arch(support,x,v+y-52,t.rack-29,203,t.frame);
    else arch(support,x,y,t.rack-29,room.floor-y+18,t.frame);
   }
   const tools=L.reverseCraftTools.brush({z:.556,occ:0});
   scenes[id](tools,room);
   for(const [x,y] of lamps[id]){
    tools.rect(x-7,y-6,14,20,smoke[1]);tools.rect(x-4,y+1,8,9,t.light[5]);tools.rect(x-6,y+12,12,3,t.light[3]);
   }
   const sample=CRAFT_STATIONS[id];
   tools.rect(sample.x-14,sample.y-27,28,19,smoke[1]);motif(tools,sample.x,sample.y-17,6,t.light[5],t.seed);
   const terrain=L.reverseCraftSolid.brush({z:.457,occ:121});
   for(const [x,width] of room.floorSegments??[[0,room.width]])slab(terrain,x,room.floor,width,height-room.floor,t.frame);
   for(const [x,y,width,d] of room.platforms)slab(terrain,x,y,width,d,t.frame);
   for(const [x,y,width,d] of room.oneWayPlatforms??[])slab(terrain,x,y,width,d,t.frame);
  }},
 ]});
}
export function reverseCraftDoor(r,game,p,motion){
 const {x,y}=p.at,b=r.batch.style(frame),open=canUsePassage(game.progress,p),c=open?jade:brass;
 b.poly([[x-20,y],[x-20,y-37],[x-11,y-44],[x+11,y-44],[x+20,y-37],[x+20,y]],smoke[1]);
 b.line(x-18,y-1,x-18,y-35,3,c[3]);b.line(x+18,y-1,x+18,y-35,3,c[3]);b.rect(x-11,y-43,22,3,c[5]);
 b.line(x-18,y-35,x-11,y-42,3,c[4]);b.line(x+18,y-35,x+11,y-42,3,c[4]);
 if(open){
  const fx=r.fx.style({blend:'add',lit:false,z:.397}),s=motion?.55+Math.sin(game.tick*.062)*.13:.58;
  fx.band(x,y-36,x,y-1,6,10,c[5],s*.37);fx.star(x,y-35,4,c[6],s,1);
 }else{
  b.rect(x-16,y-20,32,4,c[2]);b.poly([[x,y-26],[x+7,y-19],[x,y-12],[x-7,y-19]],c[5]);
 }
}
export function drawReverseCraft(r,game,w,motion){
 const {progress:{room:id},camera,cameraY,tick}=game,room=ROOMS[id],t=themes[id];
 const seen=(x,y,pad=77)=>x>=camera-pad&&x<=camera+w+pad&&y>=cameraY-pad&&y<=cameraY+360+pad;
 for(const p of room.passages)if(seen(p.at.x,p.at.y))reverseCraftDoor(r,game,p,motion);
 for(const p of room.movingPlatforms??[]){
  const [x,y,width,h]=movingPlatformAt(p,tick);
  if(!seen(x+width*.5,y,111))continue;
  const b=r.batch.style(deck);
  b.rect(x,y,width,h,smoke[2]);b.rect(x,y,width,3,t.light[5]);
  for(let i=9;i<width-6;i+=19)b.rect(x+i,y+5,5,3,t.frame[4]);
  b.line(x+8,y-1,x+8,y-18,2,t.frame[4]);b.line(x+width-8,y-1,x+width-8,y-18,2,t.frame[4]);
  b.line(x+8,y-18,x+width-8,y-18,2,t.frame[3]);
 }
 const fx=r.fx.style({blend:'add',lit:false,z:.524});
 for(const [i,[x,y]] of lamps[id].entries()){
  if(!seen(x,y,106))continue;
  r.addLight({x,y:y+7,color:hexToLinear(t.light[5]),intensity:.64,radius:119,kind:'point'});
  fx.band(x,y+7,x+(i%2?-20:22),y+87,6,29,t.light[4],.12);
  if(motion)for(let j=0;j<6;j++)fx.rect(x+(j-2)*15,y+47-(tick*.23+i*11+j*19)%61,1,1,t.light[6],.26);
 }
 const stamp=CRAFT_STATIONS[id];
 if(seen(stamp.x,stamp.y)){
  const distance=Math.abs(game.player.x-stamp.x),vertical=Math.abs(game.player.y-stamp.y);
  if(distance<134&&vertical<62)fx.star(stamp.x,stamp.y-18,6,t.light[6],.30+(motion?.09*Math.sin(tick*.075):0),1);
 }
}
