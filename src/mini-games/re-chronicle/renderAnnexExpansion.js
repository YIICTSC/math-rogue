// Authored PixelCore spaces for the second annex. The same world boxes are used to paint footing.
import {bakeScene,hexToLinear,makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,movingPlatformAt} from './world';
import {tideAnnexDoor,tideAnnexRamps} from './renderTideAnnex';
import {flumePassagesAt,flumeWaterSurface} from './flumeReachRooms';

export const annexExpansionRoomIds=['rainGaugeDock','countertideLock','spillwayCistern','bellmouthDrain','saltglassBasin',
  'assayRail','bellowsChasm','oreBalance','graftTerrace','canopyExchange'];
const ink=[0x0f1522,0x182531,0x293948,0x405469,0x617981,0x8d9d99,0xc7d1bb];
const blue=[0x172d45,0x234963,0x2b6c87,0x4391a3,0x6bbbc3,0xa8d9d8,0xd7fbec];
const yeast=[0x1e2932,0x3b4a43,0x586857,0x7c8667,0xabaa7a,0xd9ce93,0xf5e7b6];
const amber=[0x2b2430,0x4a3845,0x704752,0xa0684c,0xca945a,0xf7c887,0xffe7ae];
const verdure=[0x17373a,0x295148,0x3e6c51,0x58965a,0x8eb96d,0xc4dc8a,0xe9f7b6];
const amethyst=[0x262238,0x47324e,0x654668,0x845e88,0xa789a6,0xd7acd0,0xf6dcdf];
const zinc=[0x263246,0x3b4a62,0x576883,0x718aa0,0x9eb2bd,0xcad9d8,0xeff1dc];
export const annexExpansionRamps=[...tideAnnexRamps,ink,blue,yeast,amber,verdure,amethyst,zinc];
export const annexExpansionEnvironment={
  ambient:{near:[.43,.44,.46],far:[.33,.38,.45]},
  sun:{dir:[-.52,.85],color:[.91,.92,.95],intensity:.61},
  fog:{near:[.058,.065,.078],far:[.112,.139,.167],start:.59,strength:.20},
  bloom:{threshold:.80,intensity:.41,radius:6,halo:.08},
};
const themes={
  rainGaugeDock:{seed:111,stone:yeast,light:blue,sky:[0x122333,0x1b3548,0x364b5d],tall:false},
  countertideLock:{seed:123,stone:blue,light:yeast,sky:[0x142028,0x213342,0x334652],tall:true},
  spillwayCistern:{seed:137,stone:blue,light:blue,sky:[0x162832,0x28404e,0x486772],tall:false},
  bellmouthDrain:{seed:149,stone:zinc,light:blue,sky:[0x191b29,0x292f44,0x485064],tall:true},
  saltglassBasin:{seed:159,stone:verdure,light:blue,sky:[0x19262e,0x334a4c,0x58665f],tall:false},
  assayRail:{seed:164,stone:amber,light:amber,sky:[0x261e31,0x3c2c3d,0x574354],tall:false},
  bellowsChasm:{seed:171,stone:amber,light:amber,sky:[0x231b2c,0x392a38,0x5f4143],tall:true},
  oreBalance:{seed:188,stone:amethyst,light:zinc,sky:[0x1e2335,0x302d4a,0x484460],tall:true},
  graftTerrace:{seed:198,stone:verdure,light:amber,sky:[0x192b30,0x33493f,0x565f53],tall:false},
  canopyExchange:{seed:209,stone:yeast,light:verdure,sky:[0x182736,0x304b53,0x587472],tall:false},
};
export const annexExpansionThemeColors=Object.fromEntries(Object.entries(themes).map(([id,t])=>[id,t.stone[4]]));
const layers=[
  {name:'annexSky',z:.965,parallax:.15,occ:0},
  {name:'annexSilhouette',z:.875,parallax:.36,occ:0},
  {name:'annexWorks',z:.725,parallax:.68,occ:0},
  {name:'annexStage',z:.56,parallax:1,occ:0},
  {name:'annexSolids',z:.46,parallax:1,occ:118},
];
const deckStyle=makeStyle({z:.432,occ:78,shade:'bevel'});
const rng=(n,s)=>((Math.imul(n+27,1497113)^Math.imul(s+93,33919))>>>0)%1007/1007;
function cable(b,x,y,u,v,k,ramp){
  let a=x,c=y;
  for(let i=1;i<=12;i++){
    const t=i/12, nx=x+(u-x)*t,ny=y+(v-y)*t+Math.sin(t*Math.PI)*k;
    b.line(a,c,nx,ny,ramp[1],4);b.line(a,c-2,nx,ny-2,ramp[3],1);a=nx;c=ny;
  }
}
function beam(b,x,y,w,h,ramp){
  b.rect(x,y,w,h,ink[2]);
  b.rect(x,y,w,Math.min(h,3),ramp[5]);
  if(h>6)b.rect(x,y+4,w,2,ramp[3]);
  for(let u=x+6;u<x+w-4;u+=h<30?29:49){
    b.rect(u,y+6,Math.min(w+x-u,10),Math.min(h-6,3),ramp[2]);
  }
  if(h>34)for(let v=y+15,i=0;v<y+h-8;v+=19,i++){
    for(let u=x+10+(i%2)*21;u<x+w-7;u+=45)b.rect(u,v,Math.min(w+x-u-3,39),2,ink[3]);
  }
}
function wheel(b,x,y,r,ramp){
  b.disc(x,y,r+4,ink[1]);b.disc(x,y,r,ramp[2]);b.disc(x,y,r-4,ink[2]);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;b.line(x,y,x+Math.cos(a)*(r-2),y+Math.sin(a)*(r-2),ramp[3],3);}
  b.disc(x,y,7,ramp[3]);b.disc(x,y,3,ramp[5]);
}
function plumb(b,x,y,length,ramp){
  b.line(x,y,x,y+length,ramp[2],2);b.poly([[x-6,y+length-4],[x+6,y+length-4],[x,y+length+10]],ramp[4]);
}
function lantern(b,x,y,ramp){
  b.rect(x-8,y-5,16,6,ink[1]);b.rect(x-5,y+1,10,13,ink[1]);b.rect(x-3,y+3,6,8,ramp[5]);b.rect(x-7,y+13,14,3,ramp[2]);
}
function insetArch(b,x,y,w,h,ramp){
  const m=Math.min(w*.24,h*.27),shape=[[x,y+h],[x,y+m],[x+m,y],[x+w-m,y],[x+w,y+m],[x+w,y+h]];
  for(let i=1;i<shape.length;i++){
    const [[u,v],[q,z]]=shape.slice(i-1,i+1);b.line(u,v,q,z,ramp[1],11);b.line(u-1,v-3,q-1,z-3,ramp[3],2);
  }
}
function reed(b,x,y,s,ramp){
  b.line(x,y,x+11*s,y-38*s,ramp[2],2);
  for(let i=1;i<5;i++){
    const v=y-i*s*6,u=x+i*s*2,left=i%2===0?-1:1;
    b.poly([[u,v],[u+left*12*s,v-8*s],[u+left*10*s,v-3*s]],ramp[i%3+3]);
  }
}
function gem(b,x,y,s,ramp){
  b.poly([[x-s*7,y],[x-s*10,y-s*23],[x,y-s*42],[x+s*11,y-s*12],[x+s*7,y]],ramp[3]);
  b.poly([[x-s*7,y],[x-s*10,y-s*23],[x,y-s*42],[x,y-s*5]],ramp[4]);
  b.line(x-s*9,y-s*24,x,y-s*41,ramp[6],1);
}
function rail(b,x,y,u,v,ramp){
  b.line(x,y,u,v,ink[1],7);b.line(x,y-3,u,v-3,ramp[4],1);
  for(let i=0;i<=12;i++){
    const t=i/12,a=x+(u-x)*t,c=y+(v-y)*t;
    b.line(a,c+2,a+12,c+2,ramp[2],3);
  }
}
const guides={
  rainGaugeDock:[[235,-95],[592,-144],[1024,-107],[1286,-127]],
  countertideLock:[[214,-105],[543,-149],[779,-308],[961,-146]],
  spillwayCistern:[[151,-226],[420,-131],[775,-117],[1110,-181],[1373,-91]],
  bellmouthDrain:[[397,-698],[397,-558],[397,-410],[397,-260],[397,-107]],
  saltglassBasin:[[177,-105],[594,-128],[865,-143],[1128,-114],[1461,-93]],
  assayRail:[[196,-96],[518,-135],[1000,-194],[1357,-123],[1636,-113]],
  bellowsChasm:[[211,-108],[496,-176],[496,-369],[496,-541],[859,-552]],
  oreBalance:[[192,-101],[470,-242],[710,-489],[980,-270],[1228,-120]],
  graftTerrace:[[189,-98],[539,-147],[891,-193],[1283,-121],[1666,-104]],
  canopyExchange:[[167,-111],[531,-158],[887,-171],[1160,-117],[1436,-132]],
};
const designs={
  rainGaugeDock(b,room){
    const y=room.floor-33;
    for(const [x,w,r] of [[281,167,137],[687,206,183],[1076,143,117]]){
      b.poly([[x,y-9],[x+w,y-9],[x+w-25,y+13],[x+22,y+13]],blue[2]);b.rect(x-2,y-13,w+4,4,yeast[4]);
      b.line(x+w*.44,y-16,x+w*.44,y-r,ink[2],6);
      b.poly([[x+w*.44+5,y-r+7],[x+w*.44+5,y-28],[x+w*.86,y-28]],yeast[4]);
      cable(b,x+w*.44,y-r,x+w-13,y-15,15,blue);
    }
    for(const x of [465,890]){
      b.rect(x,144,16,y-138,ink[3]);b.rect(x,142,4,y-137,blue[3]);
      for(let v=168,i=0;v<y-24;v+=17,i++)b.rect(x+2,v,i%3===0?12:6,2,blue[4]);
    }
  },
  countertideLock(b,room){
    const y=room.floor;
    insetArch(b,140,245,391,y-229,blue);insetArch(b,646,175,260,y-164,zinc);
    for(const x of [676,857]){
      b.line(x,203,x,y+16,ink[2],14);b.line(x-2,207,x-2,y+16,zinc[4],2);
      for(let v=211;v<y;v+=20)b.rect(x-5,v,10,3,blue[3]);
    }
    wheel(b,773,254,42,yeast);
    for(let i=0;i<6;i++){const v=326+i*42;b.rect(891,v,25,2,yeast[i%2+2]);b.rect(892,v+2,2,9,blue[3]);}
  },
  spillwayCistern(b,room){
    for(const [x,y,r] of [[368,312,48],[751,281,71],[1130,340,52]]){
      insetArch(b,x-r-37,y-r-44,2*r+74,room.floor-y+r+42,blue);
      wheel(b,x,y,r,blue);
      b.line(x-r-52,y+14,x-r-52,room.floor,blue[2],11);
      b.line(x+r+52,y+14,x+r+52,room.floor,blue[2],11);
    }
    for(let x=49;x<room.width;x+=79)b.rect(x,room.floor-53,28,4,blue[3]);
  },
  bellmouthDrain(b,room){
    const y=room.floor;
    for(let i=0;i<4;i++){
      const v=207+i*174,x=291+(i%2)*81;
      b.line(x+78,v-133,x+78,v-7,zinc[2],8);
      b.poly([[x+57,v-24],[x+100,v-24],[x+107,v+14],[x+131,v+30],[x+26,v+30],[x+50,v+14]],zinc[2]);
      b.line(x+28,v+27,x+129,v+27,blue[4],3);
      b.disc(x+79,v+32,5,blue[4]);cable(b,x+26,v+25,52,v+53,21,zinc);
    }
    for(let i=0;i<7;i++)b.rect(115,y-32-i*85,34,2,blue[3]);
  },
  saltglassBasin(b,room){
    for(let i=0;i<32;i++){
      const x=380+i*26, y=room.floor+7-(i%3)*46;
      gem(b,x,y,.42+rng(i,85)*.65,i%3===0?blue:verdure);
      reed(b,x+15,y+4,.75+rng(i,12)*.61,verdure);
    }
    for(const x of [455,1255]){
      b.line(x,room.floor-192,x,room.floor+1,ink[3],12);b.line(x+2,room.floor-188,x+2,room.floor+1,verdure[3],3);
      wheel(b,x,room.floor-190,20,blue);
    }
    cable(b,455,room.floor-190,1255,room.floor-190,63,verdure);
  },
  assayRail(b,room){
    for(const [x,y,w] of [[236,277,251],[658,214,281],[1183,259,261]]){
      insetArch(b,x,y-68,w,204,amber);
      rail(b,x+14,y+51,x+w-14,y+40,amber);
      for(let k=0;k<6;k++){
        const a=x+27+k*(w-51)/5;
        b.rect(a-12,y-29,24,19,ink[2]);gem(b,a,y-10,.43,k%3===0?amethyst:amber);plumb(b,a,y-65,23,amber);
      }
    }
    for(let x=0;x+211<room.width;x+=269)rail(b,x,room.floor-11,x+239,room.floor-10,amber);
  },
  bellowsChasm(b,room){
    const base=room.floor-97;
    for(const x of [294,662]){
      b.rect(x-39,base-282,78,226,ink[2]);b.rect(x-36,base-280,5,207,amber[3]);
      for(let i=0;i<7;i++){
        const y=base-184+i*16;
        b.poly([[x-51,y],[x+51,y],[x+38,y+9],[x-38,y+9]],i%2===0?amber[2]:amber[3]);
      }
      b.rect(x-42,base-74,84,11,amber[4]);wheel(b,x+42,base-225,22,amber);
    }
    for(const p of room.movingPlatforms??[]){
      const x=p.from.x+p.width*.5;
      for(const u of [x-p.width*.40,x+p.width*.40]){
        b.line(u,p.to.y-91,u,p.from.y+16,ink[2],9);
        b.line(u-2,p.to.y-91,u-2,p.from.y+16,amber[3],1);
      }
      wheel(b,x,p.to.y-78,29,amber);
    }
  },
  oreBalance(b,room){
    const x=710,y=227;
    const arms=[[475,y+93],[984,y+45]];
    insetArch(b,362,127,683,room.floor-112,amethyst);
    b.rect(x-14,y-101,27,411,ink[2]);b.rect(x-13,y-101,4,415,zinc[3]);
    b.line(arms[0][0],arms[0][1],arms[1][0],arms[1][1],zinc[3],8);wheel(b,x,y+69,31,zinc);
    for(const [u,v] of arms){
      for(const d of [-1,1])b.line(u,v,u+d*65,v+150,zinc[3],2);
      b.poly([[u-71,v+149],[u+71,v+149],[u+49,v+170],[u-49,v+170]],amethyst[3]);
      b.line(u-69,v+148,u+69,v+148,zinc[4],4);
      for(let i=0;i<4;i++)gem(b,u-34+i*23,v+149,.40,amethyst);
    }
    for(const u of [252,558,876,1170])plumb(b,u,y-82,301+(u%73),zinc);
  },
  graftTerrace(b,room){
    for(let i=0;i<6;i++){
      const x=196+i*280,y=room.floor-44-i%3*63;
      insetArch(b,x-99,y-209,204,191,verdure);
      b.line(x,y,x-12,y-126,yeast[2],9);
      for(let j=0;j<4;j++){
        const t=j%2?-1:1,v=y-51-j*21,u=x+t*(49+j*8);
        b.line(x,v+11,u,v-29,yeast[3],5);
        b.poly([[u-22,v-37],[u+13,v-54],[u+30,v-24],[u+31,v-15],[u-23,v-12]],verdure[3+(i+j)%3]);
        b.line(x-12,v,x+10,v-7,amber[5],3);
      }
      for(let j=0;j<7;j++)reed(b,x-94+j*29,y+15,.58+rng(j,i)*.61,verdure);
    }
  },
  canopyExchange(b,room){
    for(const [u,v] of [[67,490],[541,1015],[1095,1572]]){
      const y=room.floor-199;
      for(const x of [u,v]){
        b.line(x,y-41,x,room.floor,ink[2],10);b.line(x+2,y-36,x+2,room.floor,yeast[4],2);wheel(b,x,y,21,yeast);
      }
      cable(b,u,y,v,y-20,33,verdure);
      const x=(u+v)*.5;b.line(x,y+18,x,y+68,yeast[3],3);
      b.poly([[x-58,y+63],[x+61,y+65],[x+36,y+93],[x,y+103],[x-41,y+91]],verdure[3]);
      b.line(x-55,y+64,x+55,y+64,verdure[5],3);
      gem(b,x,y+92,.39,blue);
    }
  },
};
export function buildAnnexExpansion(id,w,h){
  const room=ROOMS[id],theme=themes[id], height=room.height??h,end=room.width+120;
  return bakeScene({seed:theme.seed,view:[w,h],size:[end,height],layers,stages:[
    {name:'surveyed entrance contours, devices and actual footing',paint({layers:L}){
      const sky=L.annexSky.brush({z:.962,occ:0});
      for(let y=0;y<height;y+=8)sky.rect(0,y,end,8,theme.sky[Math.min(2,Math.floor(y/(height/3)))]);
      const rock=L.annexSilhouette.brush({z:.873,occ:0});
      for(let i=-1;i*113<end+118;i++){
        const x=i*113,v=82+rng(i,theme.seed)*147;
        rock.poly([[x-53,0],[x-43,v-33],[x-17,v+2],[x+16,v+35],[x+42,v-18],[x+76,0]],ink[0]);
        rock.line(x-42,v-28,x+16,v+35,theme.stone[1],2);
        rock.poly([[x-52,height],[x-42,height-145],[x-13,height-157],[x+25,height-213],[x+51,height-167],[x+72,height]],ink[2]);
      }
      const works=L.annexWorks.brush({z:.724,occ:0});
      const rows=theme.tall?2:1;
      for(let j=0;j<rows;j++)for(let i=0;i*206<end+206;i++){
        const top=(j*170)+112+(i%3)*30;
        const depth=theme.tall?367:room.floor-top+7;
        insetArch(works,i*206-31,top,172,depth,theme.stone);
      }
      const stage=L.annexStage.brush({z:.556,occ:0});
      designs[id](stage,room);
      for(const [x,y] of guides[id])lantern(stage,x,room.floor+y,theme.light);
      const solid=L.annexSolids.brush({z:.455,occ:118});
      for(const [x,width] of room.floorSegments??[[0,room.width]])beam(solid,x,room.floor,width,height-room.floor,theme.stone);
      for(const [x,y,width,deep] of room.platforms)beam(solid,x,y,width,deep,theme.stone);
      for(const [x,y,width,deep] of room.oneWayPlatforms??[])beam(solid,x,y,width,deep,theme.stone);
    }},
  ]});
}

/** Semantic and visual surfaces are sampled from the same simulation clock. */
export function drawAnnexExpansion(r,game,w,motion){
  const {progress,tick,camera,cameraY}=game,{room:id}=progress,room=ROOMS[id],theme=themes[id];
  const visible=(x,y,extra=75)=>x>=camera-extra&&x<=camera+w+extra&&y>=cameraY-extra&&y<cameraY+360+extra;
  const water=flumeWaterSurface(id,tick);
  if(water){
    const left=Math.max(water.left,camera-8),right=Math.min(water.right,camera+w+8);
    if(right>left&&water.y<cameraY+360){
      const fx=r.fx.style({blend:'alpha',lit:false,z:.395});
      const y=Math.max(cameraY-2,water.y),deep=Math.min(room.height??(y+360),cameraY+366)-y;
      if(deep>0){
        fx.rect(left,y,right-left,deep,blue[2],.24);
        fx.rect(left,y,right-left,Math.min(deep,14),blue[3],.11);
      }
      if(visible((left+right)/2,water.y)){
        fx.rect(left,water.y,right-left,1,blue[5],.64);
        const trace=r.fx.style({blend:'add',lit:false,z:.389});
        for(let i=0;i<29;i++){
          const x=water.left+((i*57+(motion?tick*.22:0))%(water.right-water.left)),v=water.y+6+(i*17)%67;
          if(x>=left&&x<right)trace.rect(x,v,Math.min(right-x,6+i%8),1,blue[i%3===0?5:4],i%4===0?.51:.25);
        }
      }
    }
  }
  for(const p of room.movingPlatforms??[]){
    const [x,y,width,height]=movingPlatformAt(p,tick);
    if(!visible(x+width/2,y,width/2+70))continue;
    const b=r.batch.style(deckStyle);
    b.rect(x,y,width,height,ink[2]);b.rect(x,y,width,3,theme.light[5]);
    for(let u=x+7;u<x+width-9;u+=19)b.rect(u,y+5,10,2,theme.stone[4]);
    if(id==='countertideLock'||id==='bellowsChasm'){
      b.line(x+8,y-2,x+8,y-16,2,theme.stone[4]);
      b.line(x+width-9,y-2,x+width-9,y-16,2,theme.stone[4]);
      b.line(x+8,y-16,x+width-9,y-16,2,theme.stone[3]);
    }
  }
  for(const p of flumePassagesAt(id,room.passages,tick))if(visible(p.at.x,p.at.y))tideAnnexDoor(r,game,p,motion);
  const fx=r.fx.style({blend:'add',lit:false,z:.517});
  for(const [i,[x,v]] of guides[id].entries()){
    const y=room.floor+v;
    if(!visible(x,y))continue;
    const intensity=.61+(motion?Math.sin(tick*.052+i)*.06:0);
    r.addLight({x,y:y+9,color:hexToLinear(theme.light[5]),intensity,radius:114,kind:'point'});
    fx.band(x,y+12,x+(i%2?-26:26),y+91,7,35,theme.light[4],.102);
    if(motion)for(let j=0;j<7;j++)fx.rect(x+(j-3)*13,y+37-(tick*.29+j*19+i*17)%58,1,1,theme.light[6],.28);
  }
}
