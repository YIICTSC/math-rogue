import { bakeScene, hexToLinear, makeStyle } from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS, canUsePassage, movingPlatformAt } from './world';

const sky=[0x101b35,0x182947,0x263553,0x3d5065,0x526e76,0x73918d,0x97ac9b];
const stone=[0x1a2436,0x29394d,0x3b5061,0x526a75,0x7d8a8c,0xb6b8a2];
const bronze=[0x3b2b36,0x634754,0x947052,0xc38e58,0xe0b977,0xffd88e];
const jade=[0x17393b,0x255458,0x438278,0x70b19e,0x9de1bf,0xe2ffe8];
const steel=[0x19293f,0x304360,0x495f80,0x6784a1,0x9ac6dc,0xc9f6f8];
export const resonanceRamps=[sky,stone,bronze,jade,steel];
export const resonanceEnvironment={
  ambient:{near:[.35,.42,.44],far:[.31,.35,.45]},
  sun:{dir:[-.43,.87],color:[.94,.88,.73],intensity:.72},
  fog:{near:[.033,.061,.079],far:[.089,.139,.157],start:.56,strength:.22},
  bloom:{threshold:.81,intensity:.41,radius:6,halo:.07},
};
const layouts={
  resonanceWalk:{tint:bronze,spacing:158,roof:170},
  resonanceShaft:{tint:steel,spacing:137,roof:226},
  resonanceCistern:{tint:jade,spacing:185,roof:188},
  resonanceGallery:{tint:bronze,spacing:174,roof:199},
};
const layers=[
  {name:'resonanceAir',z:.955,parallax:.15,occ:0},
  {name:'resonanceFar',z:.85,parallax:.40,occ:0},
  {name:'resonanceArcades',z:.72,parallax:.70,occ:0},
  {name:'resonanceFurnishings',z:.56,parallax:1,occ:0},
  {name:'resonanceSolid',z:.46,parallax:1,occ:128},
];
const rand=(i,j)=>((Math.imul(i+51,29429)^Math.imul(j+7,97177))>>>0)%997/997;
const moving=makeStyle({z:.446,occ:82,shade:'bevel'});
const frame=makeStyle({z:.41,occ:9,shade:'bevel'});
const crests=[[0,-5],[6,1],[0,7],[-6,1]];

function roundedArch(b,x,y,w,h,tint){
  const corner=Math.min(20,w*.31,h*.29);
  const lip=[[x-w/2,y],[x-w/2,y-h+corner],[x-w/2+corner,y-h],[x+w/2-corner,y-h],[x+w/2,y-h+corner],[x+w/2,y]];
  for(let n=1;n<lip.length;n++){
    const [u,v]=lip[n-1],[a,c]=lip[n];
    b.line(u,v,a,c,stone[1],9);
    b.line(u-1,v-2,a-1,c-2,tint[2],2);
  }
  b.rect(x-w/2-7,y-3,13,3,tint[3]);b.rect(x+w/2-6,y-3,13,3,tint[3]);
}
function face(b,x,y,w,h,tint,lattice=false){
  if(w<1||h<1)return;
  b.rect(x,y,w,h,stone[1]);b.rect(x,y,w,Math.min(h,3),tint[3]);
  if(h>4)b.rect(x,y+Math.min(h-1,4),w,2,stone[3]);
  for(let row=0;row<h/14-1;row++)for(let i=0;i<w/37;i++){
    const u=x+i*37+(row%2)*13+3;
    if(u>=x+w-4)continue;
    b.rect(u,y+9+row*14,Math.min(w+x-u-2,31),3,lattice?tint[1]:stone[2]);
  }
}
export function buildResonance(roomId,w,h){
  const room=ROOMS[roomId], {tint,spacing,roof}=layouts[roomId];
  const height=room.height??h, end=room.width+170, floor=room.floor;
  return bakeScene({seed:46290+spacing,view:[w,h],size:[end,height],layers,stages:[
    {name:'horizon and resonance architecture',paint({layers:L}){
      const a=L.resonanceAir.brush({z:.956,occ:0});
      for(let y=0;y<height;y+=15)a.rect(0,y,a.w,15,sky[Math.min(6,Math.floor(y/(height/7)))]);
      for(let n=0;n<120;n++)a.rect(rand(n,3)*a.w,35+rand(n,4)*(height-85),n%11===0?2:1,1,n%11===0?tint[5]:sky[4]);
      const d=L.resonanceFar.brush({z:.853,occ:0});
      for(let i=-1;i<end/spacing+2;i++){
        const x=i*spacing,y=Math.round(roof*.7+rand(i,spacing)*121);
        d.poly([[x-37,floor+8],[x-31,y],[x-16,y-17],[x,y-42],[x+15,y-17],[x+27,y],[x+35,floor+8]],sky[2]);
        d.rect(x-18,y+25,6,16,sky[4]);d.rect(x+12,y+25,6,16,sky[3]);
        d.line(x+34,y+25,x+spacing-31,y+25,sky[3],3);
      }
      const m=L.resonanceArcades.brush({z:.717,occ:0});
      for(let i=-1;i<end/spacing+2;i++){
        const u=i*spacing+32;
        roundedArch(m,u,floor+1,spacing-21,roof+25,tint);
        m.rect(u+spacing/2-10,floor-roof*.64,6,roof*.65,stone[0]);
        m.line(u-spacing*.5+4,floor-roof*.6,u+spacing*.5-4,floor-roof*.6,stone[2],3);
        for(let j=0;j<4;j++)m.line(u-57+j*28,floor-roof*.59,u-57+j*28,floor-roof*.42,tint[1],2);
      }
      const b=L.resonanceFurnishings.brush({z:.562,occ:0});
      switch(roomId){
        case 'resonanceWalk':
          for(let i=0;112+i*188<room.width;i++){
            const x=112+i*188,y=119+(i%3-1)*17;
            b.line(x,y-123,x,y,tint[1],3);
            b.poly([[x,y-15],[x+15,y],[x,y+22],[x-15,y]],tint[2]);
            b.poly([[x,y-10],[x+9,y],[x,y+15],[x-9,y]],tint[5]);
            b.rect(x-2,y-4,4,13,jade[3]);
          }

          // Distinct landmarks along the long route, readable over the lower/upper passages.
          for(const [u,v,r] of [[1070,145,26],[1480,122,48],[2040,194,31]]){
            b.disc(u,v,r+4,stone[1]);b.disc(u,v,r,tint[3]);b.disc(u,v,r-5,stone[0]);
            for(let j=-2;j<=2;j++)b.line(u+j*8,v-r+9,u+j*8,v+r-10,tint[3],2);
            b.disc(u,v,5,jade[4]);
          }
          break;
        case 'resonanceShaft':
          for(const p of room.movingPlatforms??[]){
            const x=p.from.x,y=Math.min(p.from.y,p.to.y),bottom=Math.max(p.from.y,p.to.y);
            b.rect(x+p.width*.5-9,y-8,18,bottom-y+25,stone[0]);
            b.line(x+p.width*.5,y-8,x+p.width*.5,bottom+8,tint[2],4);
            for(let u=y+5;u<bottom;u+=15)b.rect(x+p.width*.5-2,u,4,3,tint[4]);
          }
          // Landing bands are altitude cues, not collidable platforms.
          for(let y=225,n=1;y<floor-35;y+=172,n++){
            b.line(30,y,room.width-22,y,steel[1],4);b.line(39,y+5,room.width-37,y+5,stone[2],2);
            for(let j=0;j<n;j++){const x=70+j*12;b.poly([[x,y-16],[x+4,y-10],[x,y-4],[x-4,y-10]],jade[3]);}
          }
          for(let i=0;i<5;i++){
            const x=485+i*56,y=69+(i%2)*58;
            b.line(x,y,x,floor-24,stone[2],12);b.line(x-3,y+4,x-3,floor-34,tint[3],2);
            b.rect(x-9,y-5,18,8,tint[3]);
          }
          break;
        case 'resonanceCistern':
          for(let y=floor+9;y<height;y+=8)b.rect(0,y,end,8,tint[Math.max(0,2-Math.floor((y-floor)/19))]);
          for(let i=0;i<51;i++){
            const x=rand(i,5)*end,y=floor+15+rand(i,16)*(height-floor-15);
            b.line(x,y,x+7+rand(i,19)*28,y,i%3===0?tint[4]:tint[2],1);
          }
          for(let i=0;i<8;i++){
            const x=99+i*157,y=98+(i%3)*38;
            b.line(x,y,x,floor+20,stone[1],13);b.line(x-4,y+3,x-4,floor+20,tint[2],3);
            b.rect(x-8,y,16,5,tint[3]);
          }
          break;
        default:
          for(const [x,y,size] of [[248,142,33],[562,146,58],[866,131,41]]){
            b.disc(x,y,size,stone[0]);b.disc(x,y,size-3,tint[2]);b.disc(x,y,size-7,steel[1]);
            for(let j=0;j<8;j++){
              const theta=Math.PI*.25*j,cos=Math.cos(theta),sin=Math.sin(theta),u=cos*(size-9),v=sin*(size-9);
              b.line(x,y,x+u,y+v,tint[2],2);b.disc(x+u,y+v,3,jade[3]);
            }
            b.disc(x,y,7,tint[4]);b.disc(x,y,4,jade[4]);
            b.line(x-size,y+size+8,x+size,y+size+8,stone[2],4);
          }
      }
      const p=L.resonanceSolid.brush({z:.454,occ:128});
      for(const [x,wide] of room.floorSegments??[[0,room.width]])face(p,x,floor,wide,height-floor,tint);
      for(const [x,y,wide,tall] of room.platforms)face(p,x,y,wide,tall,tint,true);
      for(const [x,y,wide,tall] of room.oneWayPlatforms??[])face(p,x,y,wide,tall,tint,true);
    }},
  ]});
}

export function resonanceDoor(r,game,passage,motion){
  const {x,y}=passage.at, open=canUsePassage(game.progress,passage), b=r.batch.style(frame);
  const color=open?jade[4]:bronze[2], dark=open?jade[1]:stone[1];
  b.poly([[x-18,y],[x-18,y-34],[x-10,y-44],[x+10,y-44],[x+18,y-34],[x+18,y]],stone[0]);
  b.line(x-17,y,x-17,y-35,3,dark);b.line(x+17,y,x+17,y-35,3,dark);
  b.line(x-17,y-35,x-9,y-44,3,color);b.line(x+17,y-35,x+9,y-44,3,color);
  b.rect(x-9,y-45,18,3,color);
  const effect=r.fx.style({blend:'add',lit:false,z:.395});
  if(open){
    const phase=motion?.52+Math.sin(game.tick*.07)*.12:.59;
    effect.band(x,y-30,x,y-5,7,10,color,phase*.33);
    effect.star(x,y-32,4,color,phase,1);
  }else{
    b.rect(x-13,y-24,26,4,bronze[1]);
    b.poly(crests.map(([dx,dy])=>[x+dx,y-24+dy]),bronze[3]);
  }
}
export function drawResonance(r,game,viewWidth,motion){
  const room=ROOMS[game.progress.room],kind=layouts[game.progress.room], {camera,tick}=game;
  const v=x=>x>camera-90&&x<camera+viewWidth+90;
  for(const passage of room.passages)if(v(passage.at.x))resonanceDoor(r,game,passage,motion);
  for(const p of room.movingPlatforms??[]){
    const [x,y,w,h]=movingPlatformAt(p,tick);
    if(!v(x+w*.5))continue;
    const b=r.batch.style(moving);
    b.rect(x,y,w,h,stone[2]);b.rect(x,y,w,3,kind.tint[4]);
    for(let u=x+12;u<x+w-6;u+=16)b.rect(u,y+4,5,2,kind.tint[3]);
  }
  const fx=r.fx.style({blend:'add',lit:false,z:.55});
  for(let i=1,x=119;x<room.width;x+=kind.spacing,i++){
    if(!v(x))continue;
    const tone=kind.tint, y=room.floor-95-(i%3)*13;
    r.addLight({x,y,color:hexToLinear(tone[4]),intensity:.57,radius:124,kind:'point'});
    fx.band(x,y-38,x+(i%2?-37:37),room.floor-3,7,38,tone[4],.10);
    if(motion)for(let j=0;j<5;j++)fx.rect(x+(j-2)*17,room.floor-12-(tick*.23+j*19+i*11)%145,2,1,tone[5],.35);
  }
}
