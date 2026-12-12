import { BELL_CORE, LAST_STAGE, bellColumns } from './lastBell';
import {
  bakeOcclusion, bakeScene, formBevel, hexToLinear, keyLight, makeStyle, paintSurface, patternOf, shapePoly,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { CLASSROOM_DESKS, CLASSROOM_EAST_VEIL, CLASSROOM_NOTEBOOK, CLASSROOM_SWITCHES,
  CLASSROOM_WEST_VEIL, CLASSROOM_WRECKAGE } from './classroomMemory';
import { ROOMS } from './world';

const sky=[0x17172e,0x252346,0x34335b,0x4d4b75,0x67628b,0x807ea5];
const plaster=[0x302333,0x493544,0x64505b,0x8e7072,0xb79282,0xdabb96];
const wood=[0x332333,0x563946,0x835344,0xb47c56,0xd99a62,0xffcf91,0xffebc6];
const stone=[0x20283d,0x303a55,0x485567,0x697987,0x9fafba,0xc5d7d8];
const glass=[0x364a67,0x587a92,0x7caaa9,0xa9ded6,0xe3fff0];
const clothColors=[0x584153,0x8c717d,0xb79aa0,0xe0c2b4,0xf6dfc0];
export const classroomRamps=[sky,plaster,wood,stone,glass,clothColors];
const honeyLight=hexToLinear(0xffb371), tideLight=hexToLinear(0x8ce8ef);
export const classroomEnvironment={
  ...keyLight({azimuth:135,elevation:32,color:[1,.73,.62],intensity:.69,length:115}),
  ambient:{near:[.35,.34,.48],far:[.31,.32,.49]},
  fog:{near:[.052,.041,.086],far:[.11,.094,.169],start:.6,strength:.19},
};
const timber={ramp:wood,body:2,occ:79,pattern:patternOf('streaks',{seed:52,cell:[21,3],relief:2}),light:{gloss:.43}};
const brick={ramp:plaster,body:2,occ:0,pattern:patternOf('courses',{seed:19,cell:[39,22],relief:1})};
const rock={ramp:stone,body:2,occ:152,pattern:patternOf('grain',{seed:103,scale:9,contrast:2})};
const linen={ramp:clothColors,body:2,occ:0,light:{transl:.39}};
const layers=[
  {name:'sky',z:.97,parallax:.16,occ:0},{name:'school',z:.86,parallax:.31,occ:0},
  {name:'walls',z:.72,parallax:.64,occ:0},{name:'furniture',z:.55,parallax:1,occ:0},
  {name:'islands',z:.45,parallax:1,occ:160},{name:'roots',z:.23,parallax:1.11,occ:0},
];
const device=makeStyle({z:.398,occ:20,shade:'bevel'});
const platform=makeStyle({z:.445,occ:122,shade:'bevel'});
const bright=makeStyle({z:.432,occ:0,emis:120,shade:'flat'});
const rand=(i,j)=>((Math.imul(i+111,22871)^Math.imul(j+19,99109))>>>0)%997/997;
const windows=[[124,116,190],[373,134,137],[644,107,175],[1016,124,149],[1304,102,170]];
const room=ROOMS.rememberedClassroom;

function paintShape(layer,outline,material,z){
  const shape=shapePoly(outline);
  paintSurface(layer,shape,formBevel(shape,{width:5}),material,{z});
}

export function buildClassroom(w,h){
  return bakeScene({seed:22717,view:[w,h],size:[room.width+188,room.height],layers,stages:[
    {name:'distant school and broken plaster',paint({layers:L}){
      const air=L.sky.brush({z:.975,occ:0});
      for(let j=0;j<7;j++)air.rect(0,j*67,air.w,67,sky[j<3?0:j-2]);
      for(let i=0;i<175;i++){
        const x=33+rand(i,9)*(air.w-66),y=15+rand(i,37)*380;
        air.rect(x,y,i%11===0?3:2,i%11===0?2:1,i%11===0?sky[5]:sky[4]);
      }
      const b=L.school.brush({z:.866,occ:0});
      for(let i=0;i<12;i++){
        const x=i*156-47,y=265+rand(i,13)*53,w=115+rand(i,21)*58;
        b.poly([[x,y+21],[x+w*.55,y],[x+w,y+18],[x+w-13,y+57],[x+w*.75,y+81],[x+9,y+47]],sky[i%2+1]);
        for(let j=0;j<6;j++)b.rect(x+12+j*16,y+24,7,4,i%3===0?wood[2]:sky[3]);
        if(i%3===2){
          b.rect(x+w*.4,y-54,32,65,sky[2]);
          b.poly([[x+w*.4-7,y-47],[x+w*.4+16,y-73],[x+w*.4+38,y-47]],sky[2]);
          b.disc(x+w*.4+16,y-35,6,sky[4]);
        }
      }
      const wall=L.walls.brush({z:.719,occ:0});
      for(const [i,[x,y,wide]] of windows.entries()){
        paintShape(L.walls,[[x-35,y+145],[x-27,y-13],[x-8,y-31],[x+wide-14,y-38],[x+wide+15,y-6],
          [x+wide+41,y+42],[x+wide+19,y+87],[x+wide+42,y+148],[x+wide-32,y+172],[x+19,y+170]],brick,.734);
        wall.poly([[x,y],[x+wide,y-12],[x+wide,y+115],[x,y+131]],wood[0]);
        for(let bar=0;bar<4;bar++){
          const u=x+6+bar*(wide-12)/4, next=u+(wide-12)/4-4;
          const tint=i%2===0?wood[3]:glass[1];
          wall.poly([[u,y+6-bar*3],[next,y+4-bar*3],[next,y+112-bar*3],[u,y+119-bar*3]],tint);
          wall.line(u,y+67-bar*3,next,y+65-bar*3,wood[1],4);
          wall.line(u+3,y+26-bar*3,next-4,y+13-bar*3,i%2===0?wood[5]:glass[2],2);
        }
        wall.line(x-13,y+135,x+wide+13,y+117,plaster[3],9);
        wall.line(x+wide-19,y+126,x+wide-7,y+146,plaster[0],3);
        if(i!==2){
          const curtain=x+(i%2===0?10:wide-38), side=i%2===0?1:-1;
          const hem=y+105+(i%3)*13;
          const cloth=[[curtain-9,y-8],[curtain+18,y-9],[curtain+22+side*12,y+33],[curtain+13+side*29,y+62],
            [curtain+26+side*27,hem-17],[curtain+5+side*42,hem],[curtain-10+side*31,hem-12],
            [curtain-13+side*13,y+69],[curtain-8,y+35]];
          paintShape(L.walls,cloth,linen,.713);
          wall.line(curtain+7,y-4,curtain+2+side*20,y+66,plaster[4],2);
          wall.line(curtain+2+side*20,y+66,curtain+6+side*31,hem-12,plaster[4],2);
          wall.line(curtain-11,y-8,curtain+26,y-11,wood[1],3);
        }
      }
    }},
    {name:'chalkboard, floor sections and exposed roots',paint({layers:L}){
      const f=L.furniture.brush({z:.553,occ:0});
      for(const [i,x] of [83,600,1172].entries()){
        const y=253-i%2*18;
        paintShape(L.furniture,[[x,y+4],[x+155,y],[x+157,y+79],[x-4,y+83]],timber,.565);
        f.poly([[x+5,y+10],[x+147,y+7],[x+147,y+71],[x+4,y+76]],i===1?stone[1]:glass[0]);
        f.line(x+20,y+42,x+61,y+40,stone[3],2);
        f.line(x+27,y+47,x+50,y+47,stone[2],2);
        f.line(x+8,y+78,x+151,y+73,wood[3],4);
        f.line(x+138,y+9,x+111,y+33,stone[2],2);
      }
      for(const [i,x] of [42,275,579,735,1143,1329,1510].entries()){
        const y=room.floor-22, slant=i%2===0?-1:1;
        f.line(x+slant*9,y+3,x+slant*13,y+18,stone[1],2);
        f.line(x-slant*9,y+3,x-slant*12,y+17,stone[1],2);
        f.line(x+slant*8,y,x+slant*13,y-24,stone[2],2);
        f.poly([[x+slant*5,y-17],[x+slant*22,y-19],[x+slant*25,y-12],[x+slant*8,y-10]],wood[2]);
        f.line(x-11,y,x+11,y,wood[3],4);
      }
      for(const {at:{x,y}} of room.passages){
        f.poly([[x-24,y],[x-24,y-55],[x-15,y-69],[x+17,y-69],[x+25,y-56],[x+25,y]],sky[0]);
        f.line(x-24,y-57,x-24,y,wood[3],5);
        f.line(x-21,y-58,x-16,y-68,wood[4],5);
        f.line(x-16,y-68,x+17,y-68,wood[4],5);
        f.line(x+22,y-51,x+22,y,wood[2],5);
      }
      const rim=L.islands.brush({z:.442,occ:155});
      for(const [x,w] of room.floorSegments){
        const y=room.floor;
        paintShape(L.islands,[[x,y],[x+w,y],[x+w-19,y+24],[x+w*.72,y+57],[x+w*.45,y+66],[x+w*.17,y+37],[x+7,y+21]],rock,.456);
        rim.rect(x,y,w,3,wood[4]);
        for(let c=x+7;c<x+w-7;c+=26)rim.line(c,y+6,c+15,y+6,wood[2],3);
      }
      bakeOcclusion(L.islands,{reach:4,gap:3,crevice:65});
      const roots=L.roots.brush({z:.23,occ:0});
      for(const [i,x] of [20,288,569,1150,1350].entries()){
        const y=room.floor+14+i%2*10;
        roots.line(x,y,x+39,y+18,sky[0],8);
        roots.line(x+39,y+18,x+84,y+56,sky[1],5);
        roots.line(x+42,y+20,x+22,y+59,sky[1],3);
        roots.line(x+21,y+15,x-3,y+45,sky[2],2);
      }
    }},
  ]});
}

function drawShelf(r,[x,y,w,h],warm){
  const b=r.batch.style(platform);
  if(warm){
    b.rect(x,y,w,6,wood[4]);b.rect(x+1,y+6,w-2,h-6,wood[2]);
    b.line(x+10,y+h,x+17,y+h+19,3,wood[1]);
    b.line(x+w-13,y+h,x+w-19,y+h+23,3,wood[1]);
    b.line(x+17,y+h+16,x+w-17,y+h+13,2,wood[3]);
    b.rect(x+8,y+2,w-17,2,wood[5]);
  }else{
    b.tri(x,y+4,x+w,y+6,x+w*.29,y+h+21,stone[2]);
    b.poly([[x,y],[x+w,y],[x+w-6,y+h],[x+14,y+h]],stone[3]);
    b.line(x+8,y+5,x+w*.27,y+12,2,stone[1]);
    b.line(x+w*.74,y+2,x+w*.67,y+13,2,stone[2]);
    r.batch.style(bright).rect(x,y,w,3,glass[2]);
  }
}

export function drawClassroom(r,game,viewWidth,motion){
  const {camera,tick,progress}=game;
  const complete=progress.classroomMemory, dusk=game.classroomPhase==='dusk';
  const warm=complete||dusk,cold=complete||!dusk;
  const visible=(x,margin=106)=>x>camera-margin&&x<camera+viewWidth+margin;
  const fx=r.fx.style({blend:'add',lit:false,z:.50});
  for(const [i,[x,y,w]] of windows.entries()){
    if(!visible(x+w*.45,154))continue;
    const glow=complete?i%2===0:dusk;
    r.addLight({x:x+w*.42,y:y+103,color:glow?honeyLight:tideLight,intensity:glow?.96:.46,radius:146,kind:'point'});
    if(glow){
      fx.band(x+w*.48,y+27,x+w*.14-119,room.floor,22,69,wood[5],.07);
      fx.band(x+w*.65,y+33,x+w*.46-119,room.floor,8,29,wood[6],.095);
      fx.band(x+w*.34,y+27,x+w*.14-134,room.floor-12,4,18,wood[5],.08);
    }
    if(motion)for(let j=0;j<8;j++){
      const drift=(tick*.55+j*13)%104;
      fx.rect(x+(j-3)*13+Math.floor(drift*.27),y+195-Math.floor(drift),j%3===0?3:2,1,glow?wood[5]:glass[2],.38);
    }
  }
  if(warm)for(const shelf of CLASSROOM_DESKS)if(visible(shelf[0]))drawShelf(r,shelf,true);
  if(cold)for(const shelf of CLASSROOM_WRECKAGE)if(visible(shelf[0]))drawShelf(r,shelf,false);
  const [veilX, , veilWidth]=dusk?CLASSROOM_EAST_VEIL:CLASSROOM_WEST_VEIL;
  if(!complete&&visible(veilX)){
    const color=dusk?wood[4]:glass[2], span=veilX+veilWidth;
    fx.band(veilX+veilWidth*.5,0,veilX+veilWidth*.5,room.floor+38,9,9,color,.18);
    for(let i=0;i<8;i++){
      const y=34+i*48;
      fx.rect(veilX,y,3,28,color,.62);
      fx.rect(span-3,y+13,3,28,color,.62);
      fx.line(veilX+3,y+24,span-3,y+14,2,color,.38);
    }
  }
  for(const {x,y} of CLASSROOM_SWITCHES){
    if(!visible(x))continue;
    const b=r.batch.style(device);
    b.rect(x-10,y-9,20,9,wood[1]);b.rect(x-4,y-39,8,32,stone[2]);
    b.tri(x-9,y-32,x,y-48,x+9,y-32,wood[3]);
    r.batch.style(bright).rect(x-5,y-43,10,13,dusk&&!complete?wood[5]:glass[3]);
    r.addLight({x,y:y-34,color:dusk&&!complete?honeyLight:tideLight,intensity:.73,radius:75,kind:'point'});
  }
  if(game.lastBell){drawLastBell(r,game.lastBell,tick,motion);return;}
  const {x,y}=CLASSROOM_NOTEBOOK;
  if(visible(x)){
    const b=r.batch.style(device);
    b.rect(x-21,y-18,42,4,wood[3]);b.rect(x-17,y-14,4,14,wood[1]);b.rect(x+12,y-14,4,14,wood[1]);
    b.tri(x-12,y-27,x,y-24,x,y-17,wood[6]);b.tri(x,y-24,x+12,y-27,x,y-17,wood[5]);
    if(!complete)fx.star(x+13,y-29,7,wood[6],.84,1);
  }
}

// Notebook leaves unfold around a stopped watch. The pendulum is fixed to
// the vulnerable crystal, while the clock and each row of paper move freely.
function drawLastBell(r,bell,tick,motion){
  const {x,y:core}=BELL_CORE, floor=room.floor;
  const fx=r.fx.style({blend:'add',lit:false,z:.33});
  const time=motion?tick/60:0;
  if(bell.mode==='cleared'){
    for(let i=0;i<42;i++){
      const a=i*2.4,age=86-bell.time;
      fx.star(x+Math.cos(a)*age*1.9,core-age*(1.6+Math.sin(a)),i%4+1,wood[6],bell.time/86,1);
    }
    fx.ring(x,core,4+(86-bell.time)*2,2,glass[3],bell.time/100);
    return;
  }
  const open=bell.mode==='open',live=bell.mode==='pulse';
  const hue=bell.phase===1?0x74edff:0xffc560;
  const y=core-85+Math.round(Math.sin(time*2)*3);
  const b=r.batch.style(device);
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const dx=side*(118-i*6),lift=44-i*9+Math.sin(time*3-i*.26)*11;
      const u=x+side*22,v=y+i*2-9;
      b.tri(u,v,x+dx,y-lift,x+dx-side*19,y-lift+22,stone[1]);
      b.tri(u,v,x+dx,y-lift,x+dx-side*20,y-lift+18,i%2?wood[6]:clothColors[3]);
      b.line(u,v,x+dx-side*8,y-lift+8,1,wood[3]);
    }
    for(let i=0;i<6;i++){
      const q=(tick+i*41)%194;
      if(motion)fx.rect(x+side*(47+i*18+Math.sin(q*.04)*9),floor-q,2,4,wood[6],.56);
    }
  }
  const brass=r.batch.style(device);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,c=a+Math.PI/16;
    for(const [radius,color] of [[42,wood[1]],[39,wood[4]],[35,sky[1]],[31,sky[3]]]){
      brass.tri(x,y,x+Math.cos(a)*radius,y+Math.sin(a)*radius,x+Math.cos(c)*radius,y+Math.sin(c)*radius,color);
    }
  }
  fx.ring(x,y,49,1,wood[5],.66);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    brass.line(x+Math.cos(a)*26,y+Math.sin(a)*26,x+Math.cos(a)*32,y+Math.sin(a)*32,2,wood[6]);
    if(i%3===0)fx.star(x+Math.cos(a)*49,y+Math.sin(a)*49,5,wood[6],.95,1);
  }
  const a=-Math.PI/2+(8-bell.hp)*Math.PI/4;
  brass.line(x,y,x+Math.cos(a)*24,y+Math.sin(a)*24,3,wood[5]);
  brass.line(x,y,x,y+16,3,wood[6]);
  brass.line(x,y+42,x,core-14,3,wood[4]);
  for(const side of [-1,1]){
    brass.tri(x,core-19,x+side*14,core,x,core+19,side===1?wood[6]:stone[2]);
    brass.tri(x,core-15,x+side*11,core,x,core+15,side===1?hue:sky[2]);
  }
  fx.star(x,core,bell.hit?13:6,hue,.95,1);
  fx.ring(x,core,open?21:26,open?1:4,open?hue:0xed7290,.85);
  r.addLight({x,y:core,color:bell.phase===1?tideLight:honeyLight,intensity:open?1.14:.5,radius:82,kind:'point'});
  if(open)return;
  const color=live?0xffe5a3:0xff705a;
  const stripe=(u,v,w,h)=>{
    fx.rect(u,v,w,h,color,live?.87:.18);
    for(let i=0;i<2;i++){
      if(w>h)fx.rect(u,v+i*(h-2),w,2,color,.95);
      else fx.rect(u+i*(w-2),v,2,h,color,.95);
    }
  };
  if(bell.wave==='ground')stripe(LAST_STAGE[0]-12,floor-19,LAST_STAGE[1]-LAST_STAGE[0]+24,19);
  else for(const at of bellColumns(bell))stripe(at-17,0,34,floor);
  if(!live)fx.ring(x,y,6+bell.time*.33,2,color,.9);
}
