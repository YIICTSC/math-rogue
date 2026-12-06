import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS, TEMPLE_POCKETS, TEMPLE_WATER, TIDE_MEMORY, templeCurrent } from './world';

const sea=[0x101c38,0x172c48,0x20516a,0x37758a,0x70b3be,0xb6e9df];
const limestone=[0x1e2c3b,0x293e49,0x3c5d65,0x57817c,0x8caba1,0xc4c3ac];
const coral=[0x322b4b,0x523958,0x805568,0xb27881,0xe5a8a1];
const gold=[0x453b44,0x6e5a50,0x997857,0xc5a478,0xf4d7a7];
const emerald=[0x214256,0x306977,0x66afa7,0x96e0be,0xe4fff0];
const indigo=[0x211d39,0x373259,0x574b81,0x806eac,0xb4a8d7];
export const templeRamps=[sea,limestone,coral,gold,emerald,indigo];
const layers=[
  {name:'sea',z:.97,parallax:.18,occ:0},{name:'aqueduct',z:.86,parallax:.33,occ:0},
  {name:'pilasters',z:.75,parallax:.59,occ:0},{name:'chapel',z:.63,parallax:.77,occ:0},
  {name:'props',z:.54,parallax:1,occ:0},{name:'walk',z:.45,parallax:1,occ:188},
  {name:'fronds',z:.26,parallax:1.06,occ:0},
];
const rock={ramp:limestone,body:2,pattern:patternOf('courses',{seed:727,cell:[22,13],relief:3}),light:{gloss:.47}};
const wet={ramp:sea,body:2,pattern:patternOf('streaks',{seed:572,cell:[27,9]}),light:{gloss:.55,receive:.54}};
const shell={ramp:gold,body:2,pattern:patternOf('grain',{seed:15,scale:6}),light:{gloss:.65}};
const lamp=hexToLinear(0xa4f9d4), air=hexToLinear(0xffdfae), threat=hexToLinear(0xfda07f);
const emitters=[{x:238,y:450},{x:342,y:421},{x:486,y:308},{x:620,y:294},{x:742,y:357},{x:897,y:385},
  {x:1007,y:429},{x:1123,y:454},{x:1309,y:361},{x:1417,y:307},{x:1561,y:455}];
const eye=makeStyle({z:.348,occ:0,emis:105,shade:'flat'});
const animal=makeStyle({z:.37,occ:55,shade:'bevel'});
const glaze=makeStyle({z:.531,occ:0,emis:59,shade:'flat'});
const hash=(a,b)=>((Math.imul(a+83,38461)^Math.imul(b+1321,54673))>>>0)%997/997;

function surface(layer,x,y,w,h,material,z){
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:3}),material,{z});
}

function arch(b,x,y,w,h,color,width){
  const p=[[x,y+h],[x,y+Math.min(42,h*.48)],[x+w*.11,y+14],[x+w*.31,y+1],
    [x+w*.69,y+1],[x+w*.89,y+14],[x+w,y+Math.min(42,h*.48)],[x+w,y+h]];
  for(let i=1;i<p.length;i++){
    const [a,c]=p[i-1], [d,e]=p[i];
    b.line(a,c,d,e,color,width);
  }
}

export function buildTemple(viewWidth,viewHeight){
  const room=ROOMS.temple;
  return bakeScene({seed:9318,view:[viewWidth,viewHeight],size:[room.width+92,room.height],layers,stages:[
    {name:'water column and distant ruins',paint({layers:L}){
      const b=L.sea.brush({z:.965,occ:0});
      b.rect(0,0,b.w,room.height,sea[2]);
      for(const [y,color] of [[80,sea[3]],[165,sea[2]],[261,sea[1]],[423,sea[0]]]){
        b.rect(0,y,b.w,room.height-y,color);
        for(let n=0;n<24;n++){
          const x=n*79+hash(n,y)*38,w=23+hash(y,n)*126;
          b.poly([[x,y+1],[x+w*.16,y-4],[x+w*.7,y-3],[x+w,y+1],[x+w*.78,y+3]],color);
        }
      }
      surface(L.sea,0,423,b.w,room.height-423,{...wet,body:0,occ:0},.961);
      const old=L.aqueduct.brush({z:.851,occ:0});
      for(let n=0;n<12;n++){
        const x=n*148,y=133+(n%3)*11;
        arch(old,x,y,132,211,sea[1],11);
        for(let j=0;j<10;j++)old.rect(x+j*15,y-24,6,(j+n)%3===0?32:19,sea[1]);
        old.rect(x,y-11,147,11,sea[1]);
        old.rect(x,y+43,147,2,sea[2]);
      }
      const near=L.pilasters.brush({z:.743,occ:0});
      for(let n=0;n<11;n++){
        const x=n*163+26,y=182+hash(n,21)*79, w=24+hash(n,35)*34;
        surface(L.pilasters,x,y,w,room.height-y,{...rock,body:1,occ:0},.75);
        near.rect(x-4,y+3,w+8,6,limestone[2]);near.rect(x+2,y+12,4,room.height-y-14,limestone[2]);
      }
    }},
    {name:'chapel stones and air pockets',paint({layers:L}){
      const arches=L.chapel.brush({z:.623,occ:0});
      for(let n=0;n<10;n++){
        const x=n*174-16,y=Math.round(255+hash(n,46)*77);
        arch(arches,x,y,144,249,limestone[1],15);
        arch(arches,x+4,y+1,136,248,limestone[2],3);
        for(let j=0;j<12;j++){
          const yy=y+61+j*13;
          arches.line(x-7,yy,x+6,yy-1,sea[0],2);
          arches.line(x+138,yy,x+150,yy-1,sea[0],2);
        }
      }
      const props=L.props.brush({z:.534,occ:0});
      for(const [x,y,w,h] of TEMPLE_POCKETS){
        props.rect(x,y,w,h,sea[1]);
        arch(props,x-7,y-15,w+14,h+15,limestone[3],11);
        arch(props,x-3,y-12,w+6,h+10,limestone[4],3);
        props.line(x+1,y+h,x+w-1,y+h,emerald[2],2);
        for(let n=1;n<=5;n++)props.rect(x+Math.floor(w*n/6),y+19,3,h-26,sea[2]);
      }
      for(const {at:{x,y}} of room.passages){
        arch(props,x-32,y-76,64,76,gold[1],8);
        arch(props,x-29,y-71,58,70,limestone[3],3);
        props.rect(x-24,y-49,48,48,sea[0]);
        props.line(x-22,y-45,x+21,y-45,gold[2],3);
      }
      const bowl=shapeEllipse(TIDE_MEMORY.x,TIDE_MEMORY.y+12,23,16);
      paintSurface(L.props,bowl,formRound({of:'sphere',box:[TIDE_MEMORY.x-23,TIDE_MEMORY.y-4,46,32],bands:4}),
        shell,{z:.526});
      for(const {x,y} of emitters){
        const warm=x===238||x===620||x===1417||x===1561;
        props.rect(x-3,y-20,6,25,warm?gold[1]:limestone[1]);
        props.line(x-8,y-12,x,y-3,warm?gold[3]:limestone[3],3);
        props.poly([[x-8,y+5],[x-5,y-4],[x+5,y-4],[x+8,y+5],[x+2,y+9],[x-3,y+9]],warm?gold[2]:emerald[1]);
        props.rect(x-3,y+7,6,4,warm?gold[3]:limestone[3]);
      }
      const tiles=L.walk.brush({z:.443,occ:188});
      for(const [x,y,w,h] of [[0,room.floor,room.width,40],...room.platforms]){
        surface(L.walk,x,y,w,h,rock,.451);
        tiles.rect(x,y,w,3,limestone[4]);
        tiles.rect(x,y+5,w,2,limestone[1]);
        for(let i=x+7;i<x+w-6;i+=21){
          tiles.rect(i,y+1,Math.round(5+hash(i,y)*9),3,emerald[2]);
          if(h>20)tiles.rect(i+8,y+14,2,Math.min(13,h-14),limestone[2]);
        }
      }
      for(const [x,y,w,h] of room.platforms){
        if(w<60)continue;
        for(let i=0;i<Math.floor(w/13);i++){
          const at=x+7+i*13, wave=5+Math.floor(hash(at,y)*12);
          tiles.line(at,y+1,at+2,y-wave,coral[(i%3)+1],2);
          if(i%3===0)tiles.line(at+2,y-wave+3,at+8,y-wave-1,coral[2],2);
        }
      }
      const front=L.fronds.brush({z:.26,occ:0});
      for(const x of [67,389,720,980,1189,1595]){
        for(let n=0;n<8;n++){
          const xx=x+n*7,y=478+hash(x,n)*50;
          front.poly([[xx-5,540],[xx,y+18],[xx+15,y],[xx+13,y+25],[xx+6,540]],sea[0]);
          front.line(xx+1,y+23,xx+14,y+1,emerald[0],2);
        }
      }
    }},
  ]});
}

export function drawTemple(r,game,viewWidth,viewHeight,motion){
  const {camera,cameraY,tick,player}=game;
  const inFrame=(x,y,pad=66)=>x>camera-pad&&x<camera+viewWidth+pad&&y>cameraY-pad&&y<cameraY+viewHeight+pad;
  const fx=r.fx.style({blend:'add',lit:false,z:.55});
  for(const {x,y} of emitters){
    if(!inFrame(x,y))continue;
    const warm=x===238||x===620||x===1417||x===1561;
    const pulse=motion?.82+Math.sin(tick*.035+x)*.14:.87;
    r.batch.style(glaze).rect(x-2,y-2,5,5,warm?gold[4]:emerald[3]);
    r.addLight({x,y,color:warm?air:lamp,intensity:pulse,radius:99,kind:'point'});
    fx.glow(x,y,18,warm?gold[4]:emerald[3],.29);
  }
  const [waterX,waterY,waterWidth]=TEMPLE_WATER;
  if(inFrame(camera+viewWidth/2,waterY)){
    const left=Math.max(waterX,camera-1), right=Math.min(waterX+waterWidth,camera+viewWidth);
    if(right>left)fx.line(left,waterY,right,waterY,2,emerald[3],.37);
  }
  for(const x of [375,709,996,1257,1448]){
    if(!inFrame(x,waterY+97,145))continue;
    const drift=motion?Math.floor(Math.sin(tick*.018+x)*4):0;
    fx.band(x,waterY,x-92+drift,waterY+211,12,43,sea[4],.09);
    fx.band(x+26,waterY,x-32+drift,waterY+182,4,15,emerald[3],.052);
  }
  for(const [x,y,w,h] of TEMPLE_POCKETS){
    if(!inFrame(x+w/2,y+h))continue;
    fx.band(x+4,y+h,x+w-4,y+h,3,2,emerald[3],.47);
    for(let i=0;i<7;i++){
      const dx=x+10+i*(w-20)/7, dy=y+h+35-(motion?Math.floor((tick*2+i*11)%32):i*4);
      fx.ring(dx,dy,2+i%3,1,emerald[3],.41);
    }
  }
  if(motion){
    for(let i=0;i<28;i++){
      const y=163+((i*113-Math.floor(tick*.42))%310+310)%310;
      const base=i*143%1200, flow=templeCurrent({x:base+300,y});
      const x=300+(base+Math.floor(tick*flow*.7)%1200+1200)%1200;
      if(!inFrame(x,y,2))continue;
      fx.style({z:i%3===0?.74:.43}).rect(x,y,2+i%2,1,emerald[i%2+2],.32);
    }
    const shoal=665+Math.floor(tick/3)%490;
    if(inFrame(shoal,201,145)){
      for(let i=0;i<11;i++){
        const x=shoal-i*14,y=195+Math.floor(Math.sin(i*.87+tick*.026)*14);
        fx.style({z:.82}).tri(x,y,x-7,y-2,x-7,y+3,sea[4],.34);
      }
    }
  }
  if(player.swimming){
    const p=r.fx.style({blend:'add',lit:false,z:.33});
    p.ring(player.x-player.face*10,player.y-29,3,1,emerald[3],.61);
    if(motion)p.ring(player.x-player.face*18,player.y-37+Math.floor(tick/5)%7,2,1,emerald[2],.45);
  }
}

export function drawReefEel(r,enemy,tick,motion){
  const {x,y,face,phase,hit,timer}=enemy, mid=y-12;
  const body=r.batch.style(animal);
  const swish=motion?tick*.105:0;
  let lastX=x+face*11,lastY=mid;
  for(let i=1;i<=7;i++){
    const tailX=x-face*(i*8), tailY=mid+Math.round(Math.sin(swish+i*.75)*Math.min(15,i*3));
    body.line(lastX,lastY,tailX,tailY,Math.max(3,16-i*2),hit>0?indigo[4]:indigo[2-i%2]);
    body.line(lastX,lastY-4,tailX,tailY-4,Math.max(1,5-Math.floor(i/2)),indigo[3]);
    if(i<6){
      body.tri(tailX,tailY-4,tailX-face*6,tailY-12+(i%2)*3,tailX-face*10,tailY-4,indigo[3]);
      if(i%2===1){
        body.line(tailX,tailY-4,tailX-face*4,tailY-16,3,coral[3]);
        body.line(tailX-face*2,tailY-10,tailX+face*4,tailY-14,2,coral[4]);
      }
    }
    lastX=tailX;lastY=tailY;
  }
  body.poly([[x-face*12,mid-8],[x+face*6,mid-9],[x+face*21,mid-2],
    [x+face*17,mid+5],[x-face*5,mid+8],[x-face*12,mid+4]],hit>0?indigo[4]:indigo[2]);
  body.line(x+face*6,mid+1,x+face*19,mid+1,2,indigo[0]);
  body.style(eye).rect(x+face*10-1,mid-5,4,3,phase==='charge'?gold[4]:emerald[3]);
  const fx=r.fx.style({blend:'add',lit:false,z:.344});
  if(phase==='charge'){
    const aim=Math.max(1123,Math.min(1485,x+face*111));
    fx.band(x+face*20,mid,aim,mid,4,13,0xf49b78,.24+(30-timer)*.015);
    fx.line(x+face*19,mid,aim,mid,1,0xffbd8e,.85);
    r.addLight({x:x+face*17,y:mid,color:threat,intensity:.94,radius:70,kind:'point'});
  }
}
