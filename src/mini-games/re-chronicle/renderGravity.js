import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { DIAL_RAY_DURATION, DIAL_RAY_HEIGHT, DIAL_RAY_SPEED, GRAVITY_CEILING, GRAVITY_SEAL, ROOMS } from './world';

const dusk=[0x1a1933,0x2a2945,0x403954,0x5d4960,0x856675];
const masonry=[0x262238,0x3d3249,0x5a4857,0x7f6467,0xb2877c];
const brass=[0x342932,0x5d4148,0x8f6454,0xbf9164,0xeecc8d,0xffe3a8];
const frost=[0x233b55,0x396078,0x6daabe,0x9bdfdd,0xe1ffef];
const ray=[0x725154,0xad6457,0xfcab6c,0xffd9a0,0xffefd0];
export const gravityRamps=[dusk,masonry,brass,frost,ray];
const amber=hexToLinear(0xffb977), teal=hexToLinear(0x80efef);
const surfaceStone={ramp:masonry,body:2,occ:146,pattern:patternOf('courses',{seed:17,cell:[24,11],relief:3})};
const castBrass={ramp:brass,body:2,occ:40,pattern:patternOf('streaks',{seed:73,cell:[10,7],relief:2}),light:{gloss:.60}};
const shelves=makeStyle({z:.413,occ:16,shade:'bevel'});
const stamps=makeStyle({z:.351,occ:0,shade:'flat',emis:119});
const geometry=[
  {name:'sky',z:.96,parallax:.14,occ:0},{name:'substructure',z:.86,parallax:.31,occ:0},
  {name:'windows',z:.69,parallax:.59,occ:0},{name:'instruments',z:.55,parallax:1,occ:0},
  {name:'walkways',z:.46,parallax:1,occ:166},{name:'rails',z:.26,parallax:1.11,occ:0},
];
const markers=[
  {x:413,y:380,sign:1},{x:694,y:84,sign:-1},{x:932,y:380,sign:1},{x:1160,y:84,sign:-1},
];
const fixtures=[223,427,710,978,1182,1382];
const random=(i,j)=>((Math.imul(i+577,34981)^Math.imul(j+64,31847))>>>0)%997/997;
function paintBlock(layer,shape,material,z){
  paintSurface(layer,shape,formBevel(shape,{width:5}),material,{z});
}

export function buildGravityGallery(w,h){
  const room=ROOMS.gravityGallery;
  return bakeScene({seed:15101,view:[w,h],size:[room.width+114,room.height],layers:geometry,stages:[
    {name:'open vault, snow and leaded windows',paint({layers:L}){
      const bg=L.sky.brush({z:.962,occ:0});
      for(let i=0;i<23;i++)bg.rect(0,i*20,bg.w,20,dusk[Math.min(3,Math.floor(i/6))]);
      for(let i=0;i<158;i++)bg.rect(random(i,15)*bg.w,64+random(i,35)*282,i%19===0?2:1,1,i%17===0?frost[3]:dusk[3]);
      const hills=L.substructure.brush({z:.858,occ:0});
      for(let i=0;i<15;i++){
        const x=i*130-105,elevation=179+random(i,34)*124;
        hills.poly([[x,404],[x+58,elevation+62],[x+93,elevation],[x+151,elevation+37],[x+206,410],[x+206,446],[x,446]],dusk[i%2+1]);
        hills.poly([[x+64,elevation+51],[x+93,elevation],[x+131,elevation+24],[x+115,elevation+35],[x+88,elevation+38]],frost[i%2]);
      }
      const mullions=L.windows.brush({z:.691,occ:0});
      for(let i=0;i<9;i++){
        const x=i*187-42, slope=i%2===0?14:0;
        for(const y of [106,354]){
          const sign=y===106?1:-1;
          const arch=[[x,y+95*sign],[x+7,y+31*sign],[x+33,y+9*sign],[x+76,y],[x+135,y+(10+slope)*sign],[x+172,y+39*sign],[x+176,y+99*sign]];
          for(let j=1;j<arch.length;j++){
            mullions.line(...arch[j-1],...arch[j],dusk[0],10);
            mullions.line(arch[j-1][0]+3,arch[j-1][1],arch[j][0]+3,arch[j][1],masonry[2],2);
          }
          mullions.rect(x+33,Math.min(y,y+104*sign),3,104,masonry[1]);
          mullions.rect(x+136,Math.min(y,y+104*sign),3,104,masonry[1]);
        }
        mullions.rect(x+74,113,5,228,masonry[1]);
        mullions.line(x+4,229,x+173,229,masonry[2],3);
      }
    }},
    {name:'balanced instruments, paired footings and shutters',paint({layers:L}){
      const wall=L.instruments.brush({z:.546,occ:0});
      for(const [i,x] of [469,735,1005,1201].entries()){
        const y=211+(i%2)*44, sign=i%2?1:-1;
        const shaft=shapePoly([[x-123,y-10],[x+30,y-10],[x+37,y-3],[x+30,y+11],[x-123,y+11]]);
        paintBlock(L.instruments,shaft,castBrass,.552);
        wall.disc(x-105,y,21,masonry[0]);wall.disc(x-105,y,17,brass[2]);wall.disc(x-105,y,10,dusk[1]);
        const counter=shapeEllipse(x-40,y-51,79,102);
        paintSurface(L.instruments,counter,formRound({of:'sphere',box:[x-40,y-51,79,102],bands:5,depth:0}),castBrass,{z:.553});
        for(let j=-3;j<=3;j++)wall.line(x+j*6,y-44+Math.abs(j)*4,x+j*6,y+44-Math.abs(j)*4,brass[j%2?3:2],1);
        wall.line(x+14,y+sign*42,x+14,y+sign*87,brass[2],3);
        wall.disc(x+14,y+sign*88,7,frost[1]);
      }
      for(const x of fixtures)for(const sign of [-1,1]){
        const root=sign<0?GRAVITY_CEILING:room.floor, bulb=root-31*sign;
        wall.rect(x-2,Math.min(root,bulb),4,Math.abs(root-bulb),brass[1]);
        wall.poly([[x-8,bulb-7],[x+8,bulb-7],[x+6,bulb+7],[x-6,bulb+7]],brass[2]);
        wall.rect(x-10,bulb-8,20,2,masonry[0]);wall.rect(x-8,bulb+6,16,3,masonry[0]);
      }
      const floor=L.walkways.brush({z:.439,occ:167});
      for(const [x,y,w,h] of [[0,room.floor,room.width,room.height-room.floor],...room.platforms]){
        paintBlock(L.walkways,shapeRect(x,y,w,h),surfaceStone,.457);
        if(y===0||y===room.floor){
          const tread=y===0?y+h-2:y;
          floor.rect(x,tread,w,3,y===0?frost[3]:brass[4]);
          for(let i=x+9;i<x+w-5;i+=22)floor.rect(i,tread,7,2,y===0?frost[4]:masonry[4]);
        }else{
          floor.rect(x,y,3,h,masonry[4]);
          floor.rect(x+w-3,y,3,h,masonry[4]);
          for(let j=y+7;j<y+h-5;j+=17)floor.rect(x+6,j,w-12,2,brass[2]);
        }
      }
      const rail=L.rails.brush({z:.26,occ:0});
      for(let i=0;i<8;i++){
        const x=i*217+42;
        rail.rect(x,412,6,34,dusk[0]);rail.line(x,417,x+80,434,dusk[0],6);
        rail.rect(x+91,0,5,43,dusk[0]);rail.line(x+15,26,x+91,35,dusk[0],5);
      }
    }},
  ]});
}

export function drawGravityGallery(r,game,w,motion){
  const {player,progress,camera,tick}=game, upside=player.gravity<0;
  const visible=x=>x>camera-108&&x<camera+w+108;
  const fx=r.fx.style({blend:'add',lit:false,z:.42});
  for(const x of fixtures){
    if(!visible(x))continue;
    for(const sign of [-1,1]){
      const y=sign<0?GRAVITY_CEILING+31:ROOMS.gravityGallery.floor-31;
      const active=player.gravity===sign, color=sign<0?frost[4]:brass[5];
      r.batch.style(stamps).rect(x-4,y-5,8,10,active?color:brass[2]);
      if(active){
        r.addLight({x,y,color:upside?teal:amber,intensity:.66,radius:93,kind:'point'});
        fx.band(x,y,x-25,y-67*sign,7,27,color,.12);
      }
    }
    if(motion)for(let j=0;j<5;j++){
      const offset=(tick*(.30+j*.07)+j*51)%257;
      const y=upside?350-offset:95+offset;
      fx.rect(x+(j-2)*13,y,2,j%2+1,upside?frost[3]:brass[4],.33+(j%3)*.13);
    }
  }
  for(const {x,y,sign} of markers){
    if(!visible(x))continue;
    const active=sign===player.gravity, b=r.batch.style(shelves);
    b.rect(x-21,sign>0?y-4:y,42,4,active?frost[3]:brass[2]);
    const tip=y-sign*17;
    fx.line(x-7,tip-sign*7,x,tip,2,frost[3],active?.78:.38);
    fx.line(x,tip,x+7,tip-sign*7,2,frost[3],active?.78:.38);
  }
  if(!progress.gravitySeal&&visible(GRAVITY_SEAL.x)){
    const {x,y}=GRAVITY_SEAL, b=r.batch.style(shelves);
    const cy=y-22+(motion?Math.round(Math.sin(tick/15)*3):0);
    b.circle(x,cy,12,brass[1]);b.circle(x,cy,10,brass[4]);b.circle(x,cy,7,dusk[1]);
    b.style(stamps).line(x,cy-5,x,cy+5,2,frost[4]);
    fx.star(x+8,cy-10,7,frost[4],.81,1);
    r.addLight({x,y:cy,color:teal,intensity:.83,radius:68,kind:'point'});
  }
}

export function drawBalanceDial(r,enemy,tick,motion){
  const x=enemy.x,y=enemy.y-42,b=r.batch.style(shelves), exposed=enemy.phase==='rest';
  const warning=enemy.phase==='charge', hostile=warning||enemy.phase==='lunge';
  b.line(x-14,y+22,x-23,y+40,8,brass[1]);b.line(x+14,y+22,x+23,y+40,8,brass[1]);
  b.circle(x,y,36,dusk[0]);b.circle(x,y,33,brass[2]);b.circle(x,y,27,dusk[0]);
  const turn=motion?tick*(hostile?.035:.014):0;
  for(let i=0;i<8;i++){
    const a=turn+i*Math.PI/4, dx=Math.cos(a), dy=Math.sin(a);
    b.line(x+dx*25,y+dy*25,x+dx*(exposed?34:12),y+dy*(exposed?34:12),4,brass[i%2+2]);
  }
  const coreY=enemy.y-24;
  b.circle(x,coreY,13,dusk[0]);
  b.circle(x,coreY,11,brass[3]);
  b.style(stamps).circle(x,coreY,exposed?8:4,enemy.hit?ray[4]:exposed?frost[3]:hostile?ray[3]:brass[3]);
  for(let i=0;i<enemy.hp;i++)b.rect(x-22+i*9,y-46,6,2,brass[4]);
  const fx=r.fx.style({blend:'add',lit:false,z:.368});
  if(warning){
    const yy=enemy.y-DIAL_RAY_HEIGHT;
    const start=x+enemy.face*19, end=start+enemy.face*DIAL_RAY_SPEED*DIAL_RAY_DURATION;
    fx.band(start,yy,end,yy,4,4,ray[2],.44);
    for(let i=0;i<9;i++){
      const a=start+enemy.face*i*16;
      fx.line(a,yy,a+enemy.face*8,yy,2,ray[4],.83);
    }
  }
  if(hostile||exposed)r.addLight({x,y:coreY,color:exposed?teal:amber,intensity:exposed?.65:.88,radius:98,kind:'point'});
}

// Reflect the actor's local drawing calls about its feet. The room, lighting and camera stay in world space.
export function upsideDownCharacterView(r){
  let axis=0;
  const y=value=>axis-value;
  const batch={
    style(value){r.batch.style(value);return batch;},
    rect(x,top,w,h,...rest){r.batch.rect(x,y(top)-h,w,h,...rest);return batch;},
    line(x1,y1,x2,y2,...rest){r.batch.line(x1,y(y1),x2,y(y2),...rest);return batch;},
    tri(x1,y1,x2,y2,x3,y3,...rest){r.batch.tri(x1,y(y1),x2,y(y2),x3,y(y3),...rest);return batch;},
  };
  const fx={
    style(value){r.fx.style(value);return fx;},
    ellipse(x,cy,...rest){r.fx.ellipse(x,y(cy),...rest);return fx;},
    band(x1,y1,x2,y2,...rest){r.fx.band(x1,y(y1),x2,y(y2),...rest);return fx;},
    ring(x,cy,...rest){r.fx.ring(x,y(cy),...rest);return fx;},
    star(x,cy,...rest){r.fx.star(x,y(cy),...rest);return fx;},
  };
  const view={batch,fx,addLight(light){r.addLight({...light,y:y(light.y)});}};
  return feet=>{axis=Math.round(feet)*2;return view;};
}
