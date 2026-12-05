import {
  bakeScene, formBevel, formPlane, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { LANTERN_HEIGHT, LANTERN_SHOT, LANTERN_SWEEP, ROOMS, lanternBeamEnd } from './world';

const sky=[0x322746,0x57415e,0x8b6077,0xb97c82,0xda9386,0xf9be93];
const roofs=[0x163a42,0x205359,0x307176,0x52928b,0x94bd99,0xc2d2a2];
const stone=[0x24223b,0x3c3650,0x5c536a,0x837586,0xa49aa0,0xc7b6ac];
const brass=[0x3b2a37,0x6f5246,0x9f714d,0xc69858,0xf3c275,0xffdfa1];
const glass=[0x262e40,0x4d655e,0x92a369,0xc2d585,0xf4f0af];
export const elcionRamps=[sky,roofs,stone,brass,glass];
const layers=[
  {name:'sky',z:.96,parallax:.14,occ:0},
  {name:'spires',z:.86,parallax:.29,occ:0},
  {name:'banks',z:.74,parallax:.52,occ:0},
  {name:'arcade',z:.62,parallax:.77,occ:0},
  {name:'surface',z:.55,parallax:.89,occ:0},
  {name:'walk',z:.46,parallax:1,occ:194},
  {name:'near',z:.26,parallax:1.12,occ:0},
];

const oxidized={ramp:roofs,body:3,pattern:patternOf('courses',{cell:[10,6],seed:78,relief:2}),light:{gloss:.42}};
const masonry={ramp:stone,body:3,pattern:patternOf('courses',{cell:[24,9],seed:342,relief:3}),light:{gloss:.17}};
const metal={ramp:brass,body:2,pattern:patternOf('boards',{cell:[12,4],seed:53,relief:2}),light:{gloss:.53}};
const canal={ramp:roofs,body:1,pattern:patternOf('streaks',{cell:[21,5],seed:143}),light:{gloss:.70,reflect:.29,receive:.42}};
const lampLight=hexToLinear(0xe7fb9b);
const torches=[{x:75,y:250},{x:280,y:237},{x:527,y:171},{x:645,y:103},{x:830,y:153},
  {x:928,y:245},{x:1149,y:221},{x:1368,y:190},{x:1568,y:127},{x:1663,y:242}];
const pathGlow=makeStyle({z:.429,occ:0,emis:68,shade:'flat'});
const enemyBody=makeStyle({z:.364,occ:65,emis:0,shade:'bevel'});
const eye=makeStyle({z:.347,occ:0,emis:116,shade:'bevel'});
const rand=(i,j)=>((Math.imul(i+131,69133)^Math.imul(j+1037,48817))>>>0)%997/997;

function rect(layer,x,y,w,h,material,z){
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:3}),material,{z});
}
function roof(layer,x,y,w,h,z){
  const shape=shapePoly([[x,y+h],[x+10,y+h-9],[x+w*.29,y+h*.30],[x+w*.45,y+6],[x+w*.49,y],
    [x+w*.55,y+8],[x+w*.72,y+h*.34],[x+w-8,y+h-7],[x+w,y+h]]);
  paintSurface(layer,shape,formRound({of:'dome',box:[x,y,w,h],bands:5}),oxidized,{z});
  layer.brush({z:z-.005,occ:0}).line(x+1,y+h,x+w-1,y+h,roofs[4],2);
}
function windowRow(b,x,y,count,space,lit){
  for(let i=0;i<count;i++){
    const xx=x+i*space;
    b.poly([[xx,y+15],[xx,y+6],[xx+4,y],[xx+9,y+6],[xx+9,y+15]],lit&&i%3!==1?glass[2]:stone[0]);
    b.rect(xx+4,y+4,1,11,lit?glass[1]:stone[2]);
  }
}

export function buildElcion(viewWidth,viewHeight){
  const room=ROOMS.elcion;
  return bakeScene({seed:5428,view:[viewWidth,viewHeight],size:[room.width+110,viewHeight],
    layers,stages:[
      {name:'sunset and distant spires',paint({layers:L}){
        const b=L.sky.brush({z:.957,occ:0});
        for(const [i,y] of [0,51,91,119,150,181].entries())b.rect(0,y,b.w,viewHeight-y,sky[i]);
        b.disc(281,132,46,sky[5]);
        b.rect(220,141,124,3,sky[4]);b.rect(223,154,116,3,sky[4]);
        for(let i=0;i<17;i++){
          const x=i*83+rand(i,8)*22-40,y=25+rand(i,4)*156,w=34+rand(i,5)*116;
          b.poly([[x,y+4],[x+w*.24,y],[x+w*.81,y],[x+w,y+4],[x+w*.66,y+8],[x+w*.16,y+9]],sky[y>115?4:2]);
        }
        const skyline=L.spires.brush({z:.859,occ:0});
        for(let i=0;i<40;i++){
          const x=i*48+rand(i,2)*10, y=115+rand(i,3)*100, w=23+rand(i,4)*42;
          const color=i%3===1?sky[2]:sky[1];
          skyline.poly([[x,304],[x,y+15],[x+4,y+9],[x+w*.40,y+5],[x+w*.49,y-18-rand(i,5)*18],
            [x+w*.60,y+4],[x+w-4,y+10],[x+w,y+18],[x+w,306]],color);
          skyline.rect(x+4,y+33,w-8,3,sky[2]);
          if(i%3===1) skyline.rect(x+w*.5,y+22,3,11,sky[3]);
        }
      }},
      {name:'copper roofs and canal bank',paint({layers:L}){
        const bank=L.banks.brush({z:.735,occ:0});
        for(let i=0;i<29;i++){
          const x=i*72-29, y=164+rand(i,13)*84, w=57+rand(i,14)*30, dome=20+rand(i,17)*37;
          rect(L.banks,x+5,y,w-8,312-y,{...masonry,body:2,occ:0},.749);
          roof(L.banks,x,y-dome,w,dome,.744);
          bank.rect(x+9,y+6,w-16,3,stone[3]);windowRow(bank,x+11,y+19,Math.floor((w-18)/15),15,i%5===2);
          bank.rect(x+w*.42,y-11,5,13,brass[2]);
        }
        const observatory=L.banks.brush({z:.732,occ:0});
        for(const [x,y,w] of [[324,125,137],[1314,96,128]]){
          rect(L.banks,x+18,y,w-36,312-y,{...masonry,body:2,occ:0},.734);
          roof(L.banks,x,y-42,w,42,.733);
          observatory.rect(x+13,y+2,w-25,4,brass[3]);
          observatory.poly([[x+w*.29,y+51],[x+w*.29,y+27],[x+w*.39,y+14],[x+w*.5,y+8],
            [x+w*.61,y+14],[x+w*.71,y+27],[x+w*.71,y+51]],roofs[2]);
          observatory.line(x+w*.5,y+9,x+w*.5,y+49,brass[3],2);
          observatory.line(x+w*.29,y+30,x+w*.71,y+30,brass[2],2);
        }
        const water=shapeRect(0,306,room.width+110,54);
        paintSurface(L.surface,water,formPlane({origin:[0,360],horizon:273,pitch:42}),canal,{z:.55});
        const b=L.surface.brush({z:.543,occ:0});
        for(let i=0;i<95;i++){
          const x=i*21+rand(i,55)*19,y=309+rand(i,33)*49;
          b.rect(x,y,7+rand(i,91)*27,2,y<326?roofs[2]:roofs[1]);
        }
      }},
      {name:'raised boulevard',paint({layers:L}){
        const arches=L.arcade.brush({z:.618,occ:0});
        for(let x=-44;x<room.width+70;x+=188){
          rect(L.arcade,x+12,184,122,15,{...masonry,body:2,occ:0},.621);
          for(const offset of [19,128]){
            rect(L.arcade,x+offset,179,11,130,{...masonry,body:2,occ:0},.620);
            arches.rect(x+offset-3,174,17,6,stone[3]);
          }
          const verts=[[x+27,249],[x+40,216],[x+57,199],[x+78,197],[x+100,211],[x+130,249]];
          for(let i=1;i<verts.length;i++){
            const [x1,y1]=verts[i-1],[x2,y2]=verts[i];
            arches.line(x1,y1,x2,y2,roofs[2],7);
            arches.line(x1,y1-3,x2,y2-3,roofs[3],2);
          }
          arches.line(x+30,187,x+120,187,stone[4],2);
        }
        const f=L.walk.brush({z:.446,occ:195});
        for(const [x,y,w,h] of [[0,room.floor,room.width,25],...room.platforms]){
          rect(L.walk,x,y,w,h,y===room.floor?masonry:metal,.455);
          f.rect(x,y,w,2,y===room.floor?stone[5]:brass[4]);
          f.rect(x,y+4,w,2,y===room.floor?stone[2]:brass[1]);
          for(let j=x+9;j<x+w-5;j+=18)f.line(j,y+6,j-4,y+Math.min(18,h-2),brass[1],2);
        }
        for(const [x,y,w,h] of room.climbWalls){
          rect(L.walk,x,y,w,h,masonry,.457);
          f.rect(x+3,y,w-6,5,brass[4]);f.rect(x+w-7,y+5,3,h-6,stone[2]);
          for(let j=y+12;j<y+h-4;j+=24)f.rect(x+7,j,w-14,3,stone[4]);
        }
        for(const {x,y} of torches){
          const p=L.walk.brush({z:.492,occ:0});
          p.line(x,y+4,x,y+31,brass[2],2);
          p.poly([[x-10,y+7],[x-8,y+1],[x-4,y-5],[x+4,y-5],[x+8,y+1],[x+10,y+7]],roofs[4]);
          p.rect(x-11,y+5,22,3,brass[3]);
        }
        for(const {at:{x,y}} of room.passages){
          rect(L.walk,x-32,y-81,65,81,{...metal,occ:0},.499);
          const door=L.walk.brush({z:.496,occ:0});
          door.poly([[x-24,y],[x-24,y-48],[x-15,y-66],[x,y-74],[x+16,y-66],[x+24,y-48],[x+24,y]],stone[0]);
          door.rect(x-18,y-47,36,3,glass[2]);
          door.rect(x-3,y-44,6,36,roofs[1]);
        }
        const close=L.near.brush({z:.261,occ:0});
        for(let x=-6;x<room.width+110;x+=67){
          close.poly([[x-6,360],[x,332],[x+4,329],[x+8,332],[x+14,360]],stone[1]);
          close.line(x+8,344,x+68,344,stone[2],3);
        }
      }},
    ]});
}

export function drawElcion(r,game,viewWidth,motion){
  const { camera,tick }=game;
  const visible=x=>x>camera-105&&x<camera+viewWidth+105;
  const effects=r.fx.style({blend:'add',lit:false,z:.5});
  const p=r.batch.style(pathGlow);
  for(const {x,y} of torches){
    if(!visible(x))continue;
    p.rect(x-4,y-1,8,5,glass[3]);
    r.addLight({x,y:y+9,color:lampLight,intensity:.86,radius:91,kind:'point'});
    effects.glow(x,y+1,27,glass[3],.23);
  }
  for(const [x,y,w,h] of ROOMS.elcion.climbWalls)for(const side of [x+1,x+w-3]){
    if(!visible(side))continue;
    p.rect(side,y+4,2,h-7,brass[2]);
    for(let mark=y+9;mark<y+h-8;mark+=17)p.rect(side-1,mark,4,5,brass[4]);
  }
  if(!motion)return;
  for(let n=0;n<24;n++){
    const x=(n*117+Math.floor(tick/4)*(1+n%2))%ROOMS.elcion.width;
    if(!visible(x))continue;
    const y=n%3===0?328+n%7*3:103+(n*73)%142;
    if(n%3===0)effects.style({z:.52}).line(x,y,x+10+n%9,y,1,glass[2],.17);
    else effects.style({z:.38}).tri(x,y,x+4,y+1,x+1,y+3,brass[4],.52);
  }
}

export function drawClockworkLantern(r,enemy,tick,motion){
  const {x,y,face,phase,timer,strike,hit}=enemy;
  const sway=motion&&phase==='watch'?Math.floor(tick/9)%4-1:0;
  const outer=hit>0?stone[4]:roofs[3];
  const ix=x+face*10, iy=y-LANTERN_HEIGHT+sway;
  const port=r.batch.style(enemyBody);
  port.circle(x,y-6,17,stone[1]);
  port.rect(x-18,y-7,15,7,brass[2]);port.rect(x+4,y-7,15,7,brass[2]);
  port.line(x-12,y-7,x-8,y-23,6,roofs[2]);port.line(x+12,y-7,x+7,y-22,6,roofs[2]);
  port.poly([[x-22,y-34],[x-16,y-49],[x+15,y-48],[x+22,y-37],[x+14,y-21],[x-7,y-16]],outer);
  port.circle(x+face*5,y-31,9,brass[3]);port.circle(x+face*5,y-31,5,stone[1]);
  port.poly([[ix-16,iy],[ix-10,iy-10],[ix+7,iy-10],[ix+16,iy-4],[ix+13,iy+6],[ix-10,iy+8]],brass[2]);
  port.line(ix-8,iy-8,ix+8,iy-8,2,brass[4]);
  port.line(x-face*4,y-49,x-face*14,y-61,3,roofs[2]);
  port.circle(x-face*14,y-61,3,brass[4]);
  port.rect(ix-face*6-3,iy-16,7,8,roofs[3]);
  port.line(ix-face*6-6,iy-16,ix-face*6+6,iy-16,2,brass[4]);
  const shoulder=x-face*11;
  port.poly([[shoulder-face*10,y-36],[shoulder,y-42],[shoulder+face*11,y-34],
    [shoulder+face*4,y-24],[shoulder-face*6,y-25]],stone[4]);
  port.line(shoulder-face*9,y-35,shoulder,y-40,2,brass[4]);
  port.line(shoulder-face*7,y-27,shoulder-face*12,y-13,5,brass[2]);
  const striking=phase==='lunge' && strike==='sweep';
  const armX=striking?x+face*(31+(9-timer)*4):x-face*23;
  const armY=striking?y-10:y-12;
  port.line(shoulder-face*12,y-13,armX,armY,4,roofs[4]);
  port.poly([[armX-face*3,armY+4],[armX+face*5,armY-8],[armX+face*11,armY-8],
    [armX+face*9,armY-5],[armX+face*4,armY+5]],brass[4]);
  const glassColor=phase==='charge'?0xffbf75:glass[3];
  port.style(eye).rect(ix-6,iy-2,13,4,glassColor);
  const fx=r.fx.style({blend:'add',lit:false,z:.32});
  if(phase==='charge'){
    const sweep=strike==='sweep';
    if(sweep){
      const edge=x+face*LANTERN_SWEEP;
      fx.band(x,y-3,edge,y-3,4,1,0xee7650,.69);
      fx.line(edge,y-12,edge,y,2,0xffba74,.76);
    }else{
      const height=y-LANTERN_HEIGHT;
      const edge=lanternBeamEnd(x,face);
      fx.line(x+face*LANTERN_SHOT.offset,height,edge,height,1,0xe98470,.66);
      fx.star(ix,height,7+Math.floor((40-timer)/6),0xffd998,.89,1);
    }
    r.addLight({x:ix,y:iy,color:hexToLinear(0xff905e),intensity:.79,radius:64,kind:'point'});
  }
  if(phase==='lunge'&&strike==='sweep'){
    const edge=x+face*LANTERN_SWEEP;
    fx.band(x,y-21,edge,y-7,9,1,0xff9a65,.91);
    fx.band(x,y-12,edge,y-8,13,1,0xffd795,.75);
  }
}
