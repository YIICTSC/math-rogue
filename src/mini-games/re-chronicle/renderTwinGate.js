import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { END_ECHO, GATE_CORE, GATE_RAY_LIMIT, GATE_REFLECT_X, GATE_SWITCH, gateRayBand, gateRayHead } from './gateWarden';
import { ROOMS } from './world';

const dusk=[0x191932,0x332945,0x554060,0x856087,0xbe839f,0xffc2a5];
const rock=[0x29243c,0x41334e,0x624e69,0x89738a,0xb3a0ad];
const brass=[0x39293b,0x5e4350,0xa5715d,0xd49a69,0xffcd86,0xffe3a6];
const cold=[0x213e58,0x365c79,0x548a9b,0x82c7c4,0xb9efdd,0xe7ffef];
const blue=[0x151f3b,0x20385e,0x37547e,0x617da0,0x9ba9bf];
export const twinRamps=[dusk,rock,brass,cold,blue];
const blueLight=hexToLinear(0x85ecdb), warmLight=hexToLinear(0xffaf66);
const stone={ramp:rock,body:2,occ:165,pattern:patternOf('courses',{seed:156,cell:[31,12],relief:3})};
const metal={ramp:brass,body:2,occ:50,pattern:patternOf('streaks',{seed:43,cell:[17,6],relief:2}),light:{gloss:.59}};
const device=makeStyle({z:.405,occ:45,shade:'bevel'});
const guardian=makeStyle({z:.366,occ:51,shade:'bevel'});
const glow=makeStyle({z:.355,occ:0,shade:'flat',emis:145});
const layers=[
  {name:'sky',z:.97,parallax:.14,occ:0},{name:'silhouettes',z:.85,parallax:.33,occ:0},
  {name:'architecture',z:.68,parallax:.63,occ:0},{name:'props',z:.54,parallax:1,occ:0},
  {name:'floor',z:.45,parallax:1,occ:164},{name:'front',z:.25,parallax:1.10,occ:0},
];
const random=(i,j)=>((Math.imul(i+353,47129)^Math.imul(j+95,35147))>>>0)%997/997;
const arch=(x,y,w,h)=>[[x,y+h],[x,y+58],[x+w*.16,y+23],[x+w*.5,y],[x+w*.84,y+23],[x+w,y+58],[x+w,y+h]];

function shaped(layer,shape,material,z){
  paintSurface(layer,shape,formBevel(shape,{width:4}),material,{z});
}

export function buildTwinGate(w,h,id='twinGate'){
  const room=ROOMS[id], end=id==='memoryEnd';
  return bakeScene({seed:end?18531:18194,view:[w,h],size:[room.width+118,room.height],layers,stages:[
    {name:'distant shore and divided sky',paint({layers:L}){
      const sky=L.sky.brush({z:.965,occ:0});
      for(let j=0;j<25;j++)sky.rect(0,j*20,sky.w,20,end?blue[Math.min(2,j>>3)]:dusk[Math.min(4,j>>2)]);
      for(let i=0;i<130;i++){
        const x=random(i,6)*sky.w,y=random(i,61)*303+13;
        sky.rect(x,y,i%19?1:3,1,i%8?blue[3]:cold[4]);
      }
      const shapes=L.silhouettes.brush({z:.856,occ:0});
      for(let i=0;i<16;i++){
        const x=i*121-75,y=163+random(i,65)*152,w=127+random(i,77)*55;
        shapes.poly([[x,y+51],[x+36,y+13],[x+87,y],[x+w,y+68],[x+w-26,435],[x,room.height]],end?blue[i%3+1]:dusk[i%3+1]);
        if(!end){
          shapes.rect(x+37,y-45,49,90,rock[i%3]);
          shapes.poly([[x+29,y-40],[x+58,y-77],[x+91,y-40]],dusk[1]);
          for(let j=0;j<3;j++)shapes.rect(x+46+j*12,y-24,4,17,j%2?brass[3]:cold[2]);
        }
      }
      const a=L.architecture.brush({z:.677,occ:0});
      if(end){
        for(let i=0;i<15;i++){
          const x=i*128-30, y=105+random(i,31)*145, sway=22+random(i,83)*51;
          a.line(x-41,12,x+4,y*.48,dusk[1],12);
          a.line(x+4,y*.48,x+sway,y,dusk[2],7);
          a.line(x+sway,y,x+sway+13,y+42,dusk[2],3);
          a.line(x+7,y*.55,x-4,y*.74,dusk[3],3);
        }
        for(const [i,x] of [216,514,891,1173].entries()){
          const y=173+(i%3)*36, outline=arch(x,y,79,115);
          for(let j=1;j<outline.length;j++)a.line(...outline[j-1],...outline[j],dusk[3],4);
          a.line(x-20,y+115,x+93,y+115,cold[2],2);
        }
        // One recognizable room survives under the roots.
        const x=665,y=156;
        a.poly([[x,y+9],[x+125,y-17],[x+180,y+3],[x+173,y+85],[x+25,y+105]],blue[1]);
        a.poly([[x+12,y+17],[x+128,y-8],[x+164,y+7],[x+158,y+73],[x+29,y+91]],dusk[2]);
        a.poly([[x+31,y+25],[x+119,y+6],[x+118,y+34],[x+34,y+46]],dusk[0]);
        a.line(x+32,y+45,x+120,y+37,brass[2],2);
        for(let i=0;i<3;i++){
          const xx=x+44+i*35,yy=y+63-i*7;
          a.poly([[xx-10,yy],[xx+13,yy-5],[xx+25,yy+2],[xx+2,yy+7]],brass[2]);
          a.line(xx-6,yy,xx-6,yy+15,dusk[0],2);
          a.line(xx+16,yy,xx+16,yy+12,dusk[0],2);
        }
        a.line(x+27,y+89,x+168,y+70,dusk[4],3);
        a.line(x+131,y+1,x+159,y+68,brass[2],3);
        const lake=L.silhouettes.brush({z:.849,occ:0});
        for(let i=0;i<29;i++){
          const xx=random(i,14)*lake.w, yy=347+random(i,27)*86;
          lake.rect(xx,yy,14+random(i,50)*72,1,i%6===0?dusk[3]:blue[2]);
        }
      }else{
        for(const [i,x] of [69,319,565,817,1067,1318].entries()){
          const y=79+i%3*16, outline=arch(x,y,184,283);
          a.poly(outline,i%2?blue[2]:dusk[4]);
          for(let j=0;j<8;j++){
            const sy=y+78+j*17;
            a.rect(x+12,sy,160,15,i%2?blue[j%3+1]:dusk[j%3+2]);
          }
          for(let j=0;j<11;j++){
            const xx=x+14+j*15, yy=y+177+Math.floor(random(i,j)*61);
            a.rect(xx,yy,10,88,i%2?blue[1]:dusk[2]);
            a.rect(xx+3,yy+9,3,9,i%2?cold[2]:brass[4]);
          }
          for(let j=1;j<outline.length;j++)a.line(...outline[j-1],...outline[j],rock[1],9);
          a.rect(x+92,y+8,3,265,rock[1]);a.rect(x+2,y+146,179,3,rock[1]);
        }
      }
    }},
    {name:'machinery and walkable shelves',paint({layers:L}){
      const p=L.props.brush({z:.539,occ:0});
      if(!end){
        const {x,y}=GATE_CORE;
        const ring=shapeEllipse(x-129,y-222,258,233);
        paintSurface(L.props,ring,formRound({of:'sphere',box:[x-129,y-222,258,233],bands:5,depth:0}),{...metal,occ:0},{z:.553});
        p.disc(x,y-119,91,dusk[0]);p.disc(x,y-119,83,rock[2]);p.disc(x,y-119,78,dusk[1]);
        p.rect(GATE_REFLECT_X-8,250,16,130,brass[1]);
        p.rect(GATE_REFLECT_X-10,252,20,3,brass[3]);
      }else{
        for(const [x,y,w] of room.platforms){
          p.poly([[x+2,y+10],[x+w-7,y+10],[x+w*.79,y+33],[x+w*.29,y+49],[x+w*.12,y+27]],blue[1]);
          p.line(x+13,y+14,x+w*.29,y+43,blue[2],2);
        }
        for(const [i,x] of [176,446,701,1023,1268].entries()){
          const y=342-i%2*89;
          p.line(x,y,x+54,y-28,brass[1],2);
          p.rect(x-4,y-12,8,24,rock[1]);p.disc(x,y-13,6,cold[2]);
        }
      }
      for(const {at:{x,y}} of room.passages){
        const contour=arch(x-22,y-65,44,65);
        p.poly(contour,dusk[0]);
        for(let i=1;i<contour.length;i++)p.line(...contour[i-1],...contour[i],brass[3],4);
      }
      const foot=L.floor.brush({z:.443,occ:167});
      for(const [x,y,w,h] of [[0,room.floor,room.width,room.height-room.floor],...room.platforms]){
        shaped(L.floor,shapeRect(x,y,w,h),stone,.455);
        foot.rect(x,y,w,3,end?cold[3]:brass[3]);
        for(let i=x+9;i<x+w-4;i+=21)foot.rect(i,y+2,7,2,end?blue[4]:rock[4]);
      }
      const foreground=L.front.brush({z:.254,occ:0});
      for(let i=0;i<9;i++){
        const x=i*196+22,y=room.floor+23;
        foreground.line(x,y,x+77,y+21,dusk[0],7);
        foreground.rect(x-3,y-9,7,room.height-y+9,dusk[0]);
      }
    }},
  ]});
}

function mirrorY(height){
  const [top,bottom]=gateRayBand({wave:height});
  return (top+bottom)/2;
}
function drawWing(b,x,y,endX,endY,side,color){
  const cx=(x+endX)/2+side*33, cy=Math.min(y,endY)-61;
  let lastX=x,lastY=y;
  for(let i=1;i<=13;i++){
    const t=i/13,q=1-t;
    const px=Math.round(q*q*x+2*t*q*cx+t*t*endX);
    const py=Math.round(q*q*y+2*t*q*cy+t*t*endY);
    b.line(lastX,lastY,px,py,20,rock[1]);
    b.line(lastX,lastY,px,py,13,brass[2]);
    b.line(lastX,lastY,px,py,9,color);
    b.line(lastX,lastY-5,px,py-5,2,brass[4]);
    if(i%3===0){
      const dx=px-lastX, dy=py-lastY, scale=8/Math.max(1,Math.hypot(dx,dy));
      b.line(px-dy*scale,py+dx*scale,px+dy*scale,py-dx*scale,2,brass[2]);
    }
    lastX=px;lastY=py;
  }
  b.circle(endX,endY,8,brass[2]);
  b.circle(x,y,16,brass[2]);b.circle(x,y,10,dusk[0]);b.circle(x,y,7,color);
}

export function drawTwinGate(r,game,viewWidth,motion){
  const {gateWarden:gate,progress,camera,tick}=game;
  const visible=(x,pad=125)=>x>=camera-pad&&x<=camera+viewWidth+pad;
  const fx=r.fx.style({blend:'add',lit:false,z:.422});
  for(const height of ['floor','catwalk']){
    if(!visible(GATE_REFLECT_X))break;
    const y=mirrorY(height), selected=gate?.mirrors===height, b=r.batch.style(device);
    b.circle(GATE_REFLECT_X,y,17,brass[2]);b.circle(GATE_REFLECT_X,y,14,dusk[0]);
    b.line(GATE_REFLECT_X-9,y+(selected?9:-9),GATE_REFLECT_X+9,y+(selected?-9:9),4,selected?cold[4]:brass[2]);
    if(selected)r.addLight({x:GATE_REFLECT_X,y,color:blueLight,intensity:.78,radius:91,kind:'point'});
  }
  if(visible(GATE_SWITCH.x)){
    const {x,y}=GATE_SWITCH,b=r.batch.style(device);
    b.rect(x-7,y-35,14,35,brass[1]);b.circle(x,y-28,12,brass[3]);b.circle(x,y-28,9,dusk[1]);
    b.line(x-6,y-25,x+6,y-32,3,gate?.mirrors==='floor'?brass[5]:cold[3]);
  }
  if(!gate||progress.gateWardenDefeated&&gate.age>49)return;
  const {x,y}=GATE_CORE, raised=gate.wave==='catwalk';
  const color=raised?cold[3]:brass[4], open=gate.mode==='open', reflecting=gate.mode==='reflect';
  if(visible(x,199)){
    const b=r.batch.style(guardian), cy=y-53;
    b.circle(x,cy,57,dusk[0]);b.circle(x,cy,53,rock[2]);b.circle(x,cy,45,brass[2]);
    b.circle(x,cy,41,dusk[1]);
    const lean=motion?Math.sin(tick/14)*3:0, spread=open?29:0;
    drawWing(b,x-34,cy+10,x-103-spread,raised?cy-50+lean:y+12+lean,-1,color);
    drawWing(b,x+34,cy+10,x+104+spread,raised?y+11-lean:cy-42-lean,1,raised?brass[3]:cold[2]);
    for(const side of [-1,1]){
      b.rect(x+side*43-15,y+7,30,25,rock[1]);b.rect(x+side*43-16,y+23,32,3,brass[3]);
    }
    b.circle(x,y,25,dusk[0]);b.circle(x,y,21,brass[2]);
    if(open)b.style(glow).circle(x,y,13,gate.hit?brass[5]:cold[4]);
    else{
      b.circle(x,y,17,rock[1]);
      for(let i=-2;i<=2;i++)b.rect(x+i*5-1,y-8,3,16,gate.mode==='cleared'?rock[2]:color);
    }
    if(gate.mode!=='cleared')r.addLight({x,y,color:open||raised?blueLight:warmLight,intensity:open?1.16:.74,radius:142,kind:'point'});
  }
  const [top,bottom]=gateRayBand(gate), rayY=(top+bottom)/2;
  if(gate.mode==='charge'&&gate.timer<=51){
    fx.rect(GATE_RAY_LIMIT,top,x-GATE_RAY_LIMIT,bottom-top,color,.11);
    for(let xx=GATE_RAY_LIMIT;xx<x;xx+=22)fx.line(xx,rayY,xx+10,rayY,1,color,.66);
  }else if(gate.mode==='ray'){
    const head=gateRayHead(gate);
    fx.band(x,rayY,head,rayY,8,13,color,.59);
    fx.line(x,rayY,head,rayY,2,brass[5],.89);
  }else if(reflecting){
    const u=gate.age/24,xx=GATE_REFLECT_X+(x-GATE_REFLECT_X)*u, yy=rayY+(y-rayY)*u;
    fx.band(GATE_REFLECT_X,rayY,xx,yy,7,13,cold[3],.87);
    fx.star(xx,yy,12,cold[5],.83,1);
  }
}

export function drawMemoryEnd(r,game,viewWidth,motion){
  const {camera,tick,progress}=game;
  const fx=r.fx.style({blend:'add',lit:false,z:.427});
  for(const [i,x] of [184,406,644,889,1193].entries()){
    if(x<camera-108||x>camera+viewWidth+108)continue;
    const y=336-i%3*31;
    r.addLight({x,y,color:i%2?warmLight:blueLight,intensity:.55,radius:112,kind:'point'});
    fx.band(x-9,y+11,x+38,y-84,5,19,i%2?brass[3]:cold[2],.18);
    if(motion)for(let j=0;j<9;j++){
      const lift=(tick*(.38+j*.027)+j*13)%91;
      fx.rect(x+(j-4)*11+lift*.23,y-lift,j%4===0?3:1,1,i%2?brass[4]:cold[3],.49);
    }
  }
  const {x,y}=END_ECHO;
  if(!progress.endEcho&&x>camera-73&&x<camera+viewWidth+73){
    const yy=y-27+(motion?Math.floor(Math.sin(tick/14)*3):0);
    const b=r.batch.style(device);
    b.line(x-19,y-5,x+19,y-5,5,rock[2]);b.rect(x-4,y-5,8,5,brass[2]);
    b.tri(x-12,yy-9,x,yy-4,x,yy+11,cold[3]);
    b.tri(x,yy-4,x+12,yy-9,x+10,yy+7,cold[4]);
    b.line(x-8,yy,x+9,yy,1,dusk[1]);
    fx.star(x+13,yy-9,7,cold[5],.8,1);
    r.addLight({x,y:yy,color:blueLight,intensity:.85,radius:73,kind:'point'});
  }
}
