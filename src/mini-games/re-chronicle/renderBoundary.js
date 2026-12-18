import {isSpineRoute} from './backstageSpineRegistry';
import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS } from './world';
import {
  BOUNDARY_MARK, CASTLE_CONTROLS, CASTLE_MIRRORS, CASTLE_RECEIVERS, CASTLE_SHUTTER, CASTLE_SOURCE,
  EAST_BRIDGE, WEST_BRIDGE, boundaryLightAt,
} from './boundaryLight';

const cloud=[0x25223e,0x3f3255,0x615170,0x8a7187,0xb8909b,0xeeb6ac];
const stone=[0x222037,0x362b48,0x554565,0x786182,0xb095aa];
const brass=[0x352b3c,0x614550,0x935f56,0xc88c65,0xf2bb7a,0xffdf9c];
const beam=[0x23465a,0x376678,0x64a89e,0x9fe4cb,0xd8fae5,0xf4fff0];
const snow=[0x3a4164,0x555c81,0x7b89aa,0xafbed4,0xd9eced];
export const boundaryRamps=[cloud,stone,brass,beam,snow];

const rock={ramp:stone,body:2,occ:168,pattern:patternOf('courses',{seed:996,cell:[28,12],relief:3})};
const metal={ramp:brass,body:2,occ:60,pattern:patternOf('grain',{seed:221,scale:12,contrast:2}),light:{gloss:.52}};
const beamLight=hexToLinear(0x86ebd5), sunLight=hexToLinear(0xffae82);
const mechanism=makeStyle({z:.407,occ:52,shade:'bevel'});
const emit=makeStyle({z:.398,occ:0,shade:'flat',emis:147});
const layers=[
  {name:'sunset',z:.96,parallax:.13,occ:0},{name:'cliffs',z:.85,parallax:.31,occ:0},
  {name:'towers',z:.76,parallax:.53,occ:0},{name:'arcades',z:.66,parallax:.71,occ:0},
  {name:'fixtures',z:.55,parallax:1,occ:0},{name:'paths',z:.45,parallax:1,occ:162},
  {name:'rails',z:.26,parallax:1.10,occ:0},
];
const random=(i,j)=>((Math.imul(i+815,42589)^Math.imul(j+37,97331))>>>0)%997/997;

function stonework(layer,shape,z){
  paintSurface(layer,shape,formBevel(shape,{width:4}),rock,{z});
}
function arch(x,y,w,h){
  return [[x,y+h],[x,y+42],[x+w*.13,y+24],[x+w*.33,y+10],[x+w*.5,y],[x+w*.67,y+10],[x+w*.87,y+24],[x+w,y+42],[x+w,y+h]];
}

export function buildBoundaryCastle(w,h){
  const room=ROOMS.boundaryCastle;
  return bakeScene({seed:16031,view:[w,h],size:[room.width+104,room.height],layers,stages:[
    {name:'two valleys and the outer castle',paint({layers:L}){
      const sky=L.sunset.brush({z:.963,occ:0});
      for(let y=0;y<room.height;y+=19)sky.rect(0,y,sky.w,19,cloud[Math.min(5,y>>6)]);
      sky.disc(224,160,51,cloud[5]);
      for(let i=0;i<57;i++){
        const x=random(i,4)*sky.w,y=94+random(i,38)*180;
        sky.rect(x,y,17+random(i,76)*76,1+i%3,cloud[i%3+2]);
      }
      const cliffs=L.cliffs.brush({z:.855,occ:0});
      for(let i=0;i<16;i++){
        const x=i*113-26,y=200+random(i,23)*95;
        cliffs.poly([[x,y+61],[x+31,y+14],[x+89,y],[x+151,y+44],[x+180,395],[x+139,468],[x,468]],stone[i%3+1]);
        cliffs.poly([[x+12,y+56],[x+89,y],[x+112,y+29],[x+96,y+43],[x+59,y+34]],snow[i%3]);
        cliffs.line(x+75,y+23,x+101,431,stone[i%2+1],2);
      }
      const tower=L.towers.brush({z:.759,occ:0});
      for(let i=0;i<13;i++){
        const x=i*132-18,y=110+random(i,71)*120;
        tower.rect(x,y+28,72,260,stone[i%3+1]);
        tower.poly([[x-9,y+30],[x+13,y+4],[x+33,y-23],[x+72,y+27]],stone[1]);
        tower.rect(x-5,y+55,82,4,stone[3]);
        for(let j=0;j<5;j++)tower.rect(x+11+j*11,y+84,4,16,j%2?brass[3]:snow[2]);
      }
      const arcade=L.arcades.brush({z:.665,occ:0});
      for(const [i,x] of [14,226,439,659,900,1115,1347].entries()){
        const y=113+(i%3)*19, outline=arch(x,y,155,272);
        arcade.poly(outline,i%2?cloud[2]:stone[0]);
        for(let j=1;j<outline.length;j++){
          arcade.line(...outline[j-1],...outline[j],stone[2],9);
          arcade.line(outline[j-1][0]+3,outline[j-1][1]-2,outline[j][0]+3,outline[j][1]-2,stone[3],2);
        }
        for(let j=0;j<8;j++)arcade.rect(x-4,y+54+j*25,12,2,stone[4]);
      }
    }},
    {name:'prism portal, stone bridge and footings',paint({layers:L}){
      const props=L.fixtures.brush({z:.549,occ:0});
      const backing=shapeEllipse(1034,100,271,258);
      paintSurface(L.fixtures,backing,formRound({of:'sphere',box:[1034,100,271,258],bands:6,depth:0}),{...metal,occ:0},{z:.556});
      for(const [i,x] of [1041,1175].entries()){
        const outline=arch(x,151,120,204);
        props.poly(outline,i? snow[1]:cloud[4]);
        props.rect(x+12,291,96,73,i?snow[3]:cloud[3]);
        for(let j=0;j<8;j++){
          const bx=x+j*13+6, yy=243+(j%4)*13;
          props.rect(bx,yy,8,78,i?stone[2]:cloud[2]);
          props.rect(bx+2,yy+7,2,8,i?snow[4]:brass[4]);
        }
        for(let j=1;j<outline.length;j++)props.line(...outline[j-1],...outline[j],brass[2],6);
      }
      for(const {x,y} of CASTLE_MIRRORS){
        props.rect(x-2,68,4,y-68,brass[1]);
        for(let n=78;n<y;n+=7)props.rect(x-3,n,6,2,brass[3]);
      }
      for(const {x,y} of CASTLE_RECEIVERS)stonework(L.fixtures,shapeRect(x-13,y-26,26,50),.555);
      for(const {at:{x,y}} of room.passages.filter(p=>!isSpineRoute(p.link))){
        const contour=arch(x-20,y-59,40,59);
        props.poly(contour,stone[0]);
        for(let i=1;i<contour.length;i++)props.line(...contour[i-1],...contour[i],brass[3],4);
      }
      const path=L.paths.brush({z:.439,occ:164});
      for(const [x,y,w,h] of [[0,room.floor,room.width,room.height-room.floor],...room.platforms]){
        stonework(L.paths,shapeRect(x,y,w,h),.456);
        path.rect(x,y,w,3,y===room.floor?brass[4]:snow[3]);
        if(w<200)path.rect(x+4,y+5,w-8,2,stone[3]);
      }
      const front=L.rails.brush({z:.258,occ:0});
      for(let x=4;x<room.width;x+=224){
        front.rect(x,413,7,55,stone[0]);
        front.line(x+4,415,x+117,425,stone[1],5);
        front.line(x+5,414,x+114,423,brass[2],1);
      }
    }},
  ]});
}

function drawBridge(r,block,enabled){
  const [x,y,w,h]=block,b=r.batch.style(mechanism);
  for(const edge of [x+5,x+w-6]){
    b.style(mechanism).rect(edge-5,y+3,11,14,stone[1]);
    b.rect(edge-4,y+13,9,10,brass[2]);
    b.style(emit).rect(edge-2,y+11,5,7,enabled?beam[4]:brass[2]);
  }
  if(!enabled)return;
  b.style(mechanism).rect(x,y,w,h,stone[3]);
  b.rect(x,y+3,w,3,stone[1]);
  b.style(emit).rect(x,y,w,2,beam[3]);
  for(let dx=8;dx<w-3;dx+=18)b.rect(x+dx,y+8,7,2,beam[1]);
  b.style(mechanism);
  for(let dx=24;dx<w-13;dx+=32){
    b.line(x+dx-8,y+12,x+dx,y+21,2,stone[2]);
    b.line(x+dx,y+21,x+dx+8,y+12,2,stone[2]);
  }
}

export function drawBoundaryCastle(r,game,viewWidth,motion){
  const {camera,tick,progress}=game;
  const {segments,receiver}=boundaryLightAt(progress.boundaryMirrors);
  const visible=(x,pad=86)=>x>camera-pad&&x<camera+viewWidth+pad;
  const fx=r.fx.style({blend:'add',lit:false,z:.434});
  for(const [from,to] of segments){
    if(Math.max(from.x,to.x)<camera-30||Math.min(from.x,to.x)>camera+viewWidth+30)continue;
    fx.band(from.x,from.y,to.x,to.y,5,5,beam[3],.54);
    fx.line(from.x,from.y,to.x,to.y,1,beam[5],.86);
    if(motion){
      const length=Math.hypot(to.x-from.x,to.y-from.y), u=((tick*1.9)%length)/length;
      fx.star(from.x+(to.x-from.x)*u,from.y+(to.y-from.y)*u,4,beam[5],.57,1);
    }
  }
  const b=r.batch.style(mechanism);
  if(visible(CASTLE_SOURCE.x)){
    const {x,y}=CASTLE_SOURCE;
    b.line(x-34,y+65,x-11,y+7,13,brass[1]);
    b.circle(x,y,16,brass[2]);b.circle(x,y,12,beam[1]);
    b.style(emit).circle(x,y,7,beam[4]);
    r.addLight({x,y,color:beamLight,intensity:.77,radius:105,kind:'point'});
  }
  for(const {x,y,bit} of CASTLE_MIRRORS){
    if(!visible(x))continue;
    const tilt=progress.boundaryMirrors&bit?-1:1;
    b.style(mechanism).circle(x,y,21,brass[2]);
    b.circle(x,y,17,stone[0]);b.circle(x,y,12,beam[1]);
    b.line(x-15,y-15*tilt,x+15,y+15*tilt,4,brass[4]);
    b.style(emit).line(x-12,y-12*tilt,x+12,y+12*tilt,2,beam[4]);
  }
  for(const {x,y,side} of CASTLE_RECEIVERS){
    if(!visible(x))continue;
    const active=side===receiver;
    b.style(mechanism).circle(x,y,13,brass[3]);
    b.circle(x,y,10,stone[0]);
    b.style(emit).circle(x,y,5,active?beam[4]:brass[1]);
    if(active)r.addLight({x,y,color:beamLight,intensity:.68,radius:104,kind:'point'});
  }
  for(const {x,y,bit} of CASTLE_CONTROLS){
    if(!visible(x))continue;
    b.style(mechanism).rect(x-9,y-31,18,31,brass[1]);
    b.circle(x,y-24,10,brass[4]);b.circle(x,y-24,7,stone[1]);
    b.line(x-6,y-26,x+5,y-21,2,progress.boundaryMirrors&bit?beam[3]:brass[3]);
    r.addLight({x,y:y-23,color:sunLight,intensity:.55,radius:78,kind:'point'});
  }
  drawBridge(r,WEST_BRIDGE,receiver==='west'||progress.boundaryMark);
  drawBridge(r,EAST_BRIDGE,receiver==='east'||progress.boundaryMark);
  if(!progress.boundaryMark&&receiver!=='east'){
    const [x,y,w,h]=CASTLE_SHUTTER;
    b.style(mechanism).rect(x,y,w,h,stone[1]);
    for(let dx=3;dx<w;dx+=7)b.rect(x+dx,y,3,h,brass[2]);
    for(let dy=8;dy<h;dy+=21)b.rect(x,y+dy,w,3,brass[3]);
  }
  if(!progress.boundaryMark&&visible(BOUNDARY_MARK.x)){
    const {x,y}=BOUNDARY_MARK;
    b.style(mechanism).rect(x-9,y-28,18,28,stone[2]);
    b.rect(x-10,y-34,20,13,brass[3]);
    b.style(emit).rect(x-7,y-31,14,3,beam[4]);
    fx.star(x+9,y-38,8,beam[4],.82,1);
    r.addLight({x,y:y-31,color:beamLight,intensity:.75,radius:67,kind:'point'});
  }
}
