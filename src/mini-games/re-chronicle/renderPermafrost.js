import {
  bakeScene, formBevel, hexToLinear, makeStyle, paintSurface, patternOf, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { FROST_STEP_MEMORY, ROOMS, frostSurfaces } from './world';

const night=[0x111c35,0x172b45,0x233e58,0x32526c,0x4e6687];
const slate=[0x222a43,0x35445e,0x516884,0x7a92a9,0xb4c2d6];
const snow=[0x4f698b,0x7997b5,0xa7c4d9,0xd6e5ee,0xf1f4f3];
const ice=[0x194565,0x276f8b,0x559ab0,0x85cedc,0xc6f5f1];
const aurora=[0x24465b,0x30626f,0x458680,0x66af99,0x9bd5ac];
export const frostRamps=[night,slate,snow,ice,aurora];
const frostLight=hexToLinear(0x8cece9), lampLight=hexToLinear(0xffc894);
const rough=patternOf('grain',{seed:217,scale:8,contrast:3});
const courses=patternOf('courses',{seed:449,cell:[38,17],relief:3});
const frozen=patternOf('streaks',{seed:291,cell:[22,6],relief:1});
const stone={ramp:slate,pattern:courses,body:1,occ:110};
const pack={ramp:snow,pattern:rough,body:2,occ:114};
const glaze={ramp:ice,pattern:frozen,body:2,occ:113,light:{gloss:.69}};
const sanctuaryLamps=[220,518,945,1247].map(x=>({x,y:390}));
const ridgeLamps=[{x:189,y:421},{x:474,y:318},{x:794,y:208},{x:1204,y:112}];
const lampsFor=id=>id==='frostSpire'?ridgeLamps:sanctuaryLamps;
const frostLayers=[
  {name:'sky',z:.97,parallax:.13,occ:0},{name:'peaks',z:.83,parallax:.34,occ:0},
  {name:'shrine',z:.72,parallax:.61,occ:0},{name:'posts',z:.55,parallax:1,occ:0},
  {name:'floor',z:.45,parallax:1,occ:120},{name:'drifts',z:.26,parallax:1.13,occ:0},
];
const random=(i,j)=>((Math.imul(i+73,41953)^Math.imul(j+51,25939))>>>0)%997/997;

function shaped(layer,shape,material,z){
  paintSurface(layer,shape,formBevel(shape,{width:4}),material,{z});
}

export function buildPermafrost(w,h,id='permafrost'){
  const {width,height,floor,platforms}=ROOMS[id], ridge=id==='frostSpire';
  return bakeScene({seed:ridge?9347:9281,view:[w,h],size:[width+110,height],layers:frostLayers,stages:[
    {name:'sky, mountains and observatory',paint({layers:L}){
      const sky=L.sky.brush({z:.966,occ:0});
      sky.rect(0,0,sky.w,height,night[0]);
      for(let j=0;j<18;j++)sky.rect(0,j*18,sky.w,18,night[Math.min(3,j>>2)]);
      for(let i=0;i<127;i++){
        const x=random(i,71)*sky.w, y=random(i,81)*218;
        sky.rect(x,y,i%23===0?2:1,1,i%23===0?snow[3]:slate[i%3+1]);
      }
      for(let i=0;i<sky.w;i+=3){
        const y=94+Math.sin(i/139)*26+Math.sin(i/55)*6;
        const fade=.34+Math.sin(i/94)*.23+Math.sin(i/37)*.15;
        for(let j=0;j<8;j++){
          if(random(i,j)>.44+fade)continue;
          const length=2+Math.floor(random(i,j+24)*6);
          sky.rect(i,y+j*3-length,2,length,aurora[j===3||j===4?2:j<3||j>5?0:1]);
        }
        if(fade>.46)sky.line(i,y+10,i+3,y+10,aurora[2],1);
      }
      const peaks=L.peaks.brush({z:.828,occ:0});
      for(let i=0;i<15;i++){
        const x=i*114-87, y=124+random(i,27)*132;
        peaks.poly([[x,358],[x+59,y+64],[x+107,y],[x+141,y+37],[x+238,358],[x+238,height],[x,height]],night[i%3+1]);
        peaks.poly([[x+66,y+53],[x+107,y],[x+141,y+37],[x+159,y+60],[x+121,y+42],[x+102,y+56],[x+91,y+37]],slate[i%3+1]);
        peaks.poly([[x+106,y+8],[x+112,y+71],[x+148,y+128],[x+125,y+158],[x+73,y+131]],night[(i+1)%3+1]);
      }
      const temple=L.shrine.brush({z:.721,occ:0});
      for(let i=0;i<9;i++){
        const x=i*184-62, y=ridge?365-i*34:195+(i%3)*16;
        const arch=[[x,y+198],[x,y+40],[x+14,y+18],[x+38,y],[x+74,y],[x+100,y+19],[x+118,y+42],[x+118,y+198]];
        temple.poly(arch,night[0]);
        for(let k=1;k<arch.length;k++){
          temple.line(...arch[k-1],...arch[k],slate[2],7);
          const [sx,sy]=arch[k-1], [ex,ey]=arch[k];
          if(k>1&&k<arch.length-1)temple.line(sx,sy-3,ex,ey-3,snow[0],2);
        }
        for(const edge of [x-17,x+124]){
          temple.rect(edge,y+48,13,168,slate[1]);
          temple.rect(edge,y+45,13,4,snow[0]);
          for(let j=0;j<10;j++)temple.rect(edge,y+57+j*15,13,1,night[1]);
        }
        for(const side of [-1,1])temple.line(x+58,y+26,x+58+side*27,y+98,slate[1],3);
      }
    }},
    {name:'frozen railings, ice and snow surface',paint({layers:L}){
      const posts=L.posts.brush({z:.545,occ:0}), bottom=L.floor.brush({z:.441,occ:121});
      for(const {x,y} of lampsFor(id)){
        posts.rect(x-6,y-87,12,87,slate[1]);
        posts.rect(x-11,y-91,22,6,slate[3]);posts.rect(x-8,y-79,16,19,slate[0]);
        posts.rect(x-6,y-78,12,14,snow[0]);
        posts.rect(x-16,y-13,32,13,slate[1]);posts.rect(x-15,y-13,30,4,snow[2]);
      }
      if(ridge)for(const [x,y,w] of platforms){
        const pillar=shapePoly([[x+10,y+10],[x+w-12,y+10],[x+w*.72,y+74],[x+w*.40,y+125],[x+w*.22,y+89]]);
        shaped(L.posts,pillar,{...stone,occ:0},.552);
        posts.line(x+w*.42,y+13,x+w*.40,y+114,ice[0],3);
        for(let i=0;i<8;i++){
          const spot=x+w*.70+i*3, drop=6+Math.round(random(i,x)*28);
          posts.poly([[spot,y+9],[spot+4,y+9],[spot+2,y+9+drop]],ice[i%3+1]);
          posts.rect(spot,y+10,1,Math.max(2,drop-4),ice[3]);
        }
      }
      shaped(L.floor,shapeRect(0,floor,width,height-floor),stone,.454);
      for(const [x,y,length,depth] of [[0,floor,width,11],...platforms]){
        shaped(L.floor,shapeRect(x,y,length,depth),pack,.450);
        for(let i=x;i<x+length;i+=13)bottom.rect(i,y,Math.min(10,x+length-i),2+(i%3),snow[3]);
      }
      for(const [x,y,length,depth] of frostSurfaces(id)){
        shaped(L.floor,shapeRect(x,y,length,depth),glaze,.437);
        const polish=L.floor.brush({z:.433,occ:35});
        polish.rect(x,y,length,2,ice[4]);
        for(let i=x+8;i<x+length-14;i+=26){
          polish.line(i,y+6,i+13,y+2,ice[3],1);
          polish.line(i+2,y+9,i+12,y+6,ice[1],1);
        }
      }
      const drifts=L.drifts.brush({z:.253,occ:0});
      for(let i=0;i<19;i++){
        const x=i*79-16,y=floor+26+(i%3)*4;
        shaped(L.drifts,shapePoly([[x-20,height],[x,y+14],[x+36,y],[x+60,y+12],[x+100,height]]),pack,.257);
        drifts.line(x+1,y+14,x+36,y,snow[2],2);
      }
    }},
  ]});
}

const boots=makeStyle({z:.392,occ:16,shade:'bevel'});
const glow=makeStyle({z:.53,occ:0,emis:135,shade:'flat'});
export function drawPermafrost(r,game,viewWidth,motion){
  const {camera,tick,progress}=game, id=progress.room;
  for(const {x,y} of lampsFor(id)){
    if(x<camera-110||x>camera+viewWidth+110)continue;
    r.batch.style(glow).rect(x-5,y-77,10,11,0xffcc8e);
    r.addLight({x,y:y-72,color:lampLight,intensity:.6,radius:102,kind:'point'});
  }
  const fx=r.fx.style({blend:'add',lit:false,z:.405});
  const reward=FROST_STEP_MEMORY;
  if(id==='permafrost'&&!progress.frostStep&&reward.x>camera-42&&reward.x<camera+viewWidth+42){
    const y=reward.y-24+(motion?Math.round(Math.sin(tick/21)*3):0);
    const b=r.batch.style(boots);
    for(const offset of [4,-7]){
      const x=reward.x+offset, top=y+(offset>0?-3:0);
      b.rect(x,top,9,12,night[0]);b.rect(x-3,top+8,12,5,night[0]);
      b.rect(x+1,top+1,7,8,ice[2]);b.rect(x-2,top+8,10,3,ice[3]);
      b.rect(x+1,top+1,7,2,snow[4]);b.rect(x-2,top+11,10,1,ice[4]);
    }
    fx.star(reward.x+12,y-4,6,ice[4],.69,1);
    r.addLight({x:reward.x,y,color:frostLight,intensity:.66,radius:61,kind:'point'});
  }
  for(const [x,y,w] of frostSurfaces(id)){
    if(x+w<camera-55||x>camera+viewWidth+55)continue;
    const shift=motion?Math.floor(tick/3)%56-28:0;
    for(let j=0;j<3;j++){
      const start=Math.max(x,x+8+j*w/3+shift);
      fx.line(start,y+1,Math.min(x+w,start+19),y+1,1,ice[4],.54);
    }
    r.addLight({x:x+w/2,y:y-6,color:frostLight,intensity:.49,radius:82,kind:'point'});
  }
  if(motion)for(let i=0;i<48;i++){
    const x=((418+i*137-tick*(.29+(i%4)*.14))%1340+1340)%1340;
    if(x<camera||x>camera+viewWidth)continue;
    const y=(i*93+tick*(.22+(i%3)*.17))%420;
    fx.rect(x,y,i%7===0?3:1,i%7===0?2:1,snow[4],.29+(i%5)*.10);
  }
}
