import {isSpineRoute} from './backstageSpineRegistry';
import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { CLOCK_SHUTTER, PHASE_GRATE, ROOMS, clockShutterAt, movingPlatformAt } from './world';

const slate=[0x171625,0x28263c,0x403a50,0x5d5366,0x807587];
const brass=[0x33242e,0x5a4242,0x8a5946,0xbb8353,0xe9b075,0xffdfa3];
const patina=[0x163539,0x255359,0x3d7371,0x62978a,0xa3c7a1];
const glass=[0x2a344f,0x425474,0x637d95,0x98bbc9,0xdbf6e8];
const honey=[0x6b454f,0x96605e,0xd48c72,0xf8bd85,0xffe3aa];
export const clocktowerRamps=[slate,brass,patina,glass,honey];
const layers=[
  {name:'sky',z:.94,parallax:.20,occ:0},
  {name:'masonry',z:.81,parallax:.54,occ:0},
  {name:'bell',z:.69,parallax:.75,occ:0},
  {name:'gears',z:.58,parallax:1,occ:0},
  {name:'walk',z:.45,parallax:1,occ:185},
  {name:'near',z:.24,parallax:1.08,occ:0},
];
const stone={ramp:slate,body:2,pattern:patternOf('courses',{seed:132,cell:[24,14],relief:3}),light:{gloss:.21}};
const plate={ramp:brass,body:2,pattern:patternOf('boards',{seed:48,cell:[19,8],relief:3}),light:{gloss:.54}};
const steel={ramp:patina,body:2,pattern:patternOf('courses',{seed:28,cell:[16,9],relief:2}),light:{gloss:.57}};
const lampColor=hexToLinear(0xffc97a), phaseColor=hexToLinear(0x9ddfea);
const fixedGears=[
  {x:339,y:198,r:60,n:15,s:1}, {x:462,y:173,r:57,n:14,s:-1},
  {x:818,y:351,r:78,n:18,s:-1}, {x:961,y:312,r:49,n:13,s:1},
  {x:1148,y:112,r:68,n:15,s:1}, {x:1309,y:127,r:77,n:18,s:-1},
];
const fixtures=[[82,439],[214,449],[389,326],[511,218],[697,333],[984,353],[1102,220],[1245,208],[1547,201]];
const shapeStyle=makeStyle({z:.575,occ:0,shade:'bevel'});
const platformStyle=makeStyle({z:.439,occ:148,shade:'bevel'});
const gateStyle=makeStyle({z:.421,occ:75,shade:'bevel'});

function rect(layer,x,y,w,h,material,z){
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:3}),material,{z});
}

function dial(layer,x,y,r){
  const b=layer.brush({z:.688,occ:0});
  b.disc(x,y,r+9,slate[1]);
  b.disc(x,y,r+5,brass[1]);
  b.disc(x,y,r,brass[3]);
  const shape=shapeEllipse(x,y,r-5,r-5);
  paintSurface(layer,shape,formRound({of:'sphere',box:[x-r,y-r,2*r,2*r],bands:4}),
    {ramp:honey,body:3,occ:0,light:{gloss:.21}}, {z:.681});
  b.brush({z:.678,occ:0});
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const mark=i%3===0?12:6;
    b.line(x+Math.cos(angle)*(r-mark),y+Math.sin(angle)*(r-mark),
      x+Math.cos(angle)*(r-6),y+Math.sin(angle)*(r-6),brass[1],i%3===0?4:2);
  }
  b.line(x-r+8,y+11,x+r-8,y+11,brass[1],3);
  b.line(x,y-r+8,x,y+r-8,brass[1],3);
  b.disc(x,y,6,slate[0]);
  b.line(x,y,x+r*.32,y-r*.59,slate[0],3);
  b.line(x,y,x-r*.35,y-r*.16,brass[0],4);
}

export function buildClocktower(viewWidth,viewHeight){
  const room=ROOMS.clocktower;
  return bakeScene({seed:3478,view:[viewWidth,viewHeight],size:[room.width+100,room.height],layers,stages:[
    {name:'open sunset and masonry chambers',paint({layers:L}){
      const sky=L.sky.brush({z:.95,occ:0});
      for(let i=0;i<5;i++)sky.rect(0,i*74,sky.w,room.height-i*74,honey[Math.min(i,3)]);
      const wall=L.masonry.brush({z:.814,occ:0});
      for(let x=-35;x<room.width+60;x+=216){
        rect(L.masonry,x,0,38,room.height,{...stone,occ:0},.814);
        wall.brush({z:.805,occ:0});
        wall.rect(x+8,2,6,room.height,slate[3]);
        for(let y=33;y<room.height;y+=124){
          wall.poly([[x+25,y+20],[x+52,y],[x+161,y],[x+205,y+18],[x+216,y+49],
            [x+185,y+49],[x+175,y+28],[x+154,y+14],[x+64,y+14],[x+45,y+47],[x+29,y+48]],slate[2]);
          wall.rect(x+22,y+51,196,4,slate[1]);
        }
      }
      for(const [x,y,r] of [[277,193,84],[713,239,102],[1173,158,87]])dial(L.bell,x,y,r);
      const beams=L.bell.brush({z:.675,occ:0});
      for(let y=87;y<room.height;y+=102){
        beams.rect(-12,y,room.width+108,9,slate[1]);
        beams.rect(0,y,room.width+108,2,brass[1]);
      }
      for(let x=42;x<room.width+100;x+=238){
        beams.line(x,29,x+154,246,brass[0],7);
        beams.line(x+154,246,x,434,slate[1],8);
      }
    }},
    {name:'maintenance rails and safe edges',paint({layers:L}){
      const rail=L.gears.brush({z:.575,occ:0});
      for(const x of [310,433]){
        rail.rect(x,198,5,289,patina[1]);
        for(let y=201;y<488;y+=12)rail.rect(x-3,y,11,3,brass[2]);
      }
      for(const y of [252,287]){
        rail.rect(640,y,410,4,patina[1]);
        for(let x=640;x<1056;x+=18)rail.rect(x,y-1,3,7,brass[2]);
      }
      const b=L.walk.brush({z:.442,occ:189});
      for(const [x,y,w,h] of [[0,room.floor,room.width,room.height-room.floor],...room.platforms]){
        rect(L.walk,x,y,w,h,y===room.floor?stone:plate,.456);
        b.rect(x,y,w,2,brass[4]);
        b.rect(x,y+5,w,2,patina[1]);
        for(let xx=x+9;xx<x+w-6;xx+=20){
          b.rect(xx,y+8,5,2,brass[1]);
          if(y!==room.floor)b.rect(xx,y+14,9,4,brass[2]);
        }
      }
      const props=L.gears.brush({z:.548,occ:0});
      for(const [x,y] of fixtures){
        props.rect(x-3,y-17,6,22,brass[2]);
        props.poly([[x-9,y-1],[x-5,y-9],[x+5,y-9],[x+9,y-1],[x+7,y+9],[x-7,y+9]],brass[3]);
        props.rect(x-4,y-2,8,10,honey[3]);
      }
      for(const {at:{x,y}} of room.passages.filter(p=>!isSpineRoute(p.link))){
        rect(L.gears,x-29,y-75,58,75,{...steel,occ:0},.547);
        props.rect(x-20,y-61,40,61,slate[0]);
        props.rect(x-19,y-51,38,3,glass[2]);
        props.line(x-24,y-68,x+24,y-68,brass[3],3);
      }
      const fg=L.near.brush({z:.248,occ:0});
      for(const [x,y,w] of [[17,277,20],[580,508,18],[991,495,22],[1405,531,21],[1623,390,15]]){
        fg.poly([[x,room.height],[x-3,y+63],[x+5,y],[x+w,y+42],[x+w+4,room.height]],slate[0]);
        fg.line(x+6,y+8,x+w-1,y+42,brass[1],3);
      }
    }},
  ]});
}

function gear(r,{x,y,r:radius,n,s},tick,motion){
  const body=r.batch.style(shapeStyle);
  const rotation=motion ? Math.floor(tick/4)*.016*s : .27*s;
  const angleStep=2*Math.PI/n;
  body.circle(x,y,radius,brass[1]);
  for(let i=0;i<n;i++){
    const a=rotation+i*angleStep, half=angleStep*.25;
    const point=(angle,offset)=>[x+Math.cos(angle)*(radius+offset),y+Math.sin(angle)*(radius+offset)];
    body.poly([point(a-half,-4),point(a-half*.71,7),point(a+half*.71,7),point(a+half,-4)],brass[3]);
  }
  body.circle(x,y,radius-7,brass[2]);body.circle(x,y,radius-11,slate[2]);
  body.circle(x,y,radius-15,slate[1]);
  for(let i=0;i<5;i++){
    const a=rotation+i*Math.PI*.4;
    body.line(x,y,x+Math.cos(a)*(radius-12),y+Math.sin(a)*(radius-12),7,patina[2]);
  }
  body.circle(x,y,10,brass[3]);body.circle(x,y,5,slate[0]);
}

function drawShutter(r,game){
  const [x,y,w,h]=CLOCK_SHUTTER, mode=clockShutterAt(game.tick,game.player);
  const b=r.batch.style(gateStyle);
  const fx=r.fx.style({blend:'add',lit:false,z:.407});
  b.rect(x-7,y-8,w+14,13,brass[3]);
  for(let i=0;i<3;i++){
    const sx=x+i*8, drop=mode==='closed'?h:mode==='warning'?27:19;
    b.poly([[sx,y],[sx+7,y],[sx+7,y+drop-9],[sx+3,y+drop],[sx,y+drop-7]],i===1?brass[4]:brass[3]);
  }
  const indicator=mode==='closed'?0xf29a7f:mode==='warning'?0xffb56c:0xade0b2;
  fx.glow(x+w/2,y-8,17,indicator,.54);
  b.rect(x+w/2-2,y-11,6,5,indicator);
  if(mode==='warning')fx.line(x+2,y+27,x+2,y+h,2,indicator,.30);
}

function drawGrate(r,game,viewHeight){
  const [x,y,w,h]=PHASE_GRATE;
  const top=Math.max(y,Math.round(game.cameraY)-12);
  const bottom=Math.min(y+h,Math.round(game.cameraY)+viewHeight+12);
  if(top>=bottom)return;
  const b=r.batch.style(gateStyle);
  b.rect(x,top,4,bottom-top,patina[3]);
  b.rect(x+w-4,top,4,bottom-top,patina[3]);
  for(let row=Math.ceil(top/13)*13;row<bottom;row+=13){
    b.line(x+3,row,x+w-3,row+7,2,glass[2]);
    b.line(x+4,row+6,x+w-4,row+1,1,patina[4]);
  }
  const fy=Math.min(bottom-3,game.player.y-31);
  if(fy>top)r.addLight({x:x+w/2,y:fy,color:phaseColor,intensity:.79,radius:78,kind:'point'});
}

export function drawClocktower(r,game,viewWidth,viewHeight,motion){
  const {camera,cameraY,tick}=game;
  const visible=(x,y,range=75)=>x>camera-range&&x<camera+viewWidth+range&&y>cameraY-range&&y<cameraY+viewHeight+range;
  for(const item of fixedGears){
    if(visible(item.x,item.y,item.r+11))gear(r,item,tick,motion);
  }
  const fx=r.fx.style({blend:'add',lit:false,z:.57});
  for(const [x,y] of fixtures){
    if(!visible(x,y))continue;
    r.addLight({x,y:y+7,color:lampColor,intensity:.95,radius:112,kind:'point'});
    fx.glow(x,y+3,22,brass[4],.22);
  }
  if(visible(1100,206,180)){
    fx.band(1211,94,1023,318,21,58,honey[2],.105);
    fx.band(1220,96,1032,318,8,27,honey[3],.09);
  }
  if(visible(1169,211,104))drawShutter(r,game);
  if(camera<1440&&camera+viewWidth>1384)drawGrate(r,game,viewHeight);
  for(const path of ROOMS.clocktower.movingPlatforms){
    const [x,y,w,h]=movingPlatformAt(path,tick);
    if(!visible(x+w/2,y))continue;
    const b=r.batch.style(platformStyle);
    if(path.from.x===path.to.x){
      for(const side of [x+16,x+w-16]){
        b.rect(side,226,3,y-228,brass[1]);
        for(let yy=228;yy<y-3;yy+=11)b.rect(side-1,yy,5,3,brass[3]);
        b.rect(side-3,y-5,9,5,patina[3]);
      }
    }else{
      for(const side of [x+18,x+w-18]){
        b.circle(side,y+12,6,slate[1]);b.circle(side,y+12,3,patina[3]);
      }
    }
    b.rect(x,y,w,h,brass[2]);b.rect(x,y,w,3,brass[5]);
    b.rect(x+11,y+5,w-22,3,patina[3]);
    for(const side of [x+5,x+w-8]){
      b.rect(side,y-13,4,13,patina[3]);b.rect(side,y-14,5,4,brass[4]);
      fx.glow(side,y-13,13,brass[4],.32);
      r.addLight({x:side,y:y-12,color:lampColor,intensity:.6,radius:53,kind:'point'});
    }
  }
  if(!motion)return;
  for(let i=0;i<20;i++){
    const x=(i*234+Math.floor(tick/4)*2)%1680,y=(i*73+Math.floor(tick/6))%580;
    if(visible(x,y,0))fx.rect(x,y,2,1,honey[i%2+2],.34);
  }
}
