// Original atlas environments: geometry, paint and moving platforms all use the same room coordinates.
import { bakeScene, hexToLinear, makeStyle } from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS, canUsePassage, movingPlatformAt } from './world';

const ink=[0x0c1721,0x162632,0x25404a,0x38565b,0x577374,0x78918b,0xa0aaa0];
const salt=[0x142c35,0x21515a,0x30747a,0x419990,0x69bbae,0xa9e0c6,0xe3ffe7];
const zinc=[0x15293b,0x26465a,0x376275,0x528091,0x82a9b1,0xb9d7da,0xdff5ef];
const seam=[0x211d33,0x3a2c50,0x553d6a,0x754f8a,0x9e72ad,0xcfa3c8,0xffd8ec];
const copper=[0x302134,0x513747,0x764e50,0xa87550,0xc69458,0xf4c77a,0xffe3a9];
export const tideAnnexRamps=[ink,salt,zinc,seam,copper];
export const tideAnnexEnvironment={
  ambient:{near:[.38,.43,.44],far:[.31,.37,.42]},
  sun:{dir:[-.46,.90],color:[.85,.92,.90],intensity:.64},
  fog:{near:[.043,.059,.072],far:[.083,.132,.143],start:.55,strength:.24},
  bloom:{threshold:.79,intensity:.39,radius:6,halo:.075},
};
const colors={
  tideMarkFlume:{stone:salt,light:salt,seed:17},
  siltShaft:{stone:zinc,light:salt,seed:31},
  lanternMine:{stone:seam,light:copper,seed:61},
  oreWeir:{stone:copper,light:salt,seed:83},
};
const layers=[
  {name:'reservoirAir',z:.96,parallax:.15,occ:0},
  {name:'reservoirRock',z:.86,parallax:.34,occ:0},
  {name:'reservoirWorks',z:.69,parallax:.70,occ:0},
  {name:'reservoirGear',z:.55,parallax:1,occ:0},
  {name:'reservoirGround',z:.46,parallax:1,occ:132},
];
const groundFx=makeStyle({z:.437,occ:95,shade:'bevel'});
const doorFace=makeStyle({z:.418,occ:4,shade:'bevel'});
const lights={
  tideMarkFlume:[[224,372],[449,278],[817,302],[1188,178],[1517,368]],
  siltShaft:[[374,787],[374,642],[374,483],[374,331],[753,163]],
  lanternMine:[[174,233],[559,396],[1010,465],[1308,279],[1717,358]],
  oreWeir:[[199,483],[480,387],[661,382],[858,329],[1077,280]],
};
const rand=(i,j)=>((Math.imul(i+41,1103515245)^Math.imul(j+17,642437))>>>0)%997/997;

function span(b,x1,y1,x2,y2,color,weight){b.line(x1,y1,x2,y2,color,weight);}
function arch(b,x,y,w,h,ramp){
  const u=x+w, v=y+h, q=Math.round(w*.23);
  const edges=[[x,v],[x,y+q],[x+q,y],[u-q,y],[u,y+q],[u,v]];
  for(let k=1;k<edges.length;k++){
    const [[a,c],[d,e]]=edges.slice(k-1,k+1);
    span(b,a,c,d,e,ramp[1],12);span(b,a+1,c-4,d+1,e-4,ramp[3],2);
  }
  b.rect(x-10,y+q-3,20,5,ramp[2]);b.rect(u-10,y+q-3,20,5,ramp[2]);
}
function slab(b,x,y,w,h,ramp,catwalk=false){
  b.rect(x,y,w,h,ink[2]);
  b.rect(x,y,w,Math.min(h,3),ramp[5]);
  if(h>7)b.rect(x,y+4,w,2,ramp[3]);
  const pitch=catwalk?19:44;
  for(let u=x+5;u<x+w-5;u+=pitch){
    const max=Math.min(pitch-8,x+w-u-2);
    if(max>0)b.rect(u,y+6,max,Math.min(3,h-6),ramp[1]);
  }
  if(h>26)for(let dy=15,j=0;dy<h-4;dy+=16,j++)for(let u=x+4+((j%2)*21);u<x+w-4;u+=49){
    b.rect(u,y+dy,Math.min(44,x+w-u-3),3,j%3===0?ramp[1]:ink[3]);
  }
}
function crystal(b,x,y,scale,ramp){
  const a=[[0,0],[-8,-11],[-5,-34],[3,-42],[11,-24],[9,-4]];
  b.poly(a.map(([u,v])=>[x+u*scale,y+v*scale]),ramp[3]);
  b.poly(a.slice(0,4).map(([u,v])=>[x+u*scale,y+v*scale]),ramp[4]);
  span(b,x-4*scale,y-31*scale,x+3*scale,y-40*scale,ramp[6],2);
}
function lamp(b,x,y,color){
  b.rect(x-8,y-5,16,6,ink[1]);b.rect(x-5,y+1,10,14,ink[0]);
  b.rect(x-3,y+3,6,9,color[5]);b.rect(x-6,y+15,12,3,color[2]);
}
function pulley(b,x,y,r,ramp){
  b.disc(x,y,r+3,ink[0]);b.disc(x,y,r,ramp[2]);b.disc(x,y,r-4,ink[1]);
  for(let n=0;n<8;n++){
    const u=Math.cos(n*.7854),v=Math.sin(n*.7854);
    span(b,x+u*6,y+v*6,x+u*(r-2),y+v*(r-2),ramp[3],3);
    b.disc(x+u*r,y+v*r,2,ramp[4]);
  }
  b.disc(x,y,7,ramp[4]);b.disc(x,y,3,ramp[6]);
}
function flume(b,room){
  // Low water is decoration below the recovery ledges; crystal shelves remain physically dry.
  for(let y=559;y<(room.height??625);y+=5)b.rect(665,y,315,5,y<575?salt[2]:salt[1]);
  for(let i=0;i<17;i++){
    const x=665+rand(i,9)*275,y=559+rand(i,5)*52;
    span(b,x,y,x+8+rand(i,8)*32,y,i%4===0?salt[4]:salt[2],1);
  }
  for(const x of [299,903,1481]){
    b.rect(x-11,85,25,room.floor-86,ink[2]);
    b.rect(x-10,89,4,room.floor-89,salt[3]);
    for(let y=114,i=0;y<room.floor-14;y+=18,i++)b.rect(x,y,i%4===0?12:6,2,i%4===0?salt[5]:salt[3]);
  }
  span(b,563,437,1093,437,ink[1],7);span(b,563,436,1093,436,salt[3],1);
  for(const x of [563,1088]){b.rect(x-8,397,15,36,ink[2]);b.rect(x-4,396,8,3,salt[5]);}
  for(let i=0;i<16;i++)crystal(b,96+i*104,room.floor+7,i%4===0?.64:.32,salt);
}
function shaft(b,room){
  const {from,to,width}=room.movingPlatforms[0];
  const top=to.y,bottom=from.y,center=from.x+width/2;
  for(const u of [from.x+6,from.x+width-9]){
    span(b,u,top-133,u,bottom+9,ink[1],13);
    span(b,u-2,top-132,u-2,bottom+8,zinc[4],2);
    for(let y=top-119;y<bottom;y+=29)b.rect(u-4,y,8,3,zinc[3]);
  }
  pulley(b,center,top-109,36,zinc);
  for(let i=0;i<5;i++){
    const y=337+i*105;
    span(b,56,y,918,y,ink[2],6);
    b.rect(79,y-18,37,14,zinc[2]);
    for(let j=0;j<=i;j++)b.rect(83+j*6,y-14,3,6,salt[5]);
  }
  for(let j=0;j<11;j++){
    const x=43+rand(j,5)*903,y=147+rand(j,11)*534;
    b.rect(x,y,6,29,zinc[2]);b.rect(x,y,3,11,salt[3]);b.rect(x-3,y-4,12,4,ink[1]);
  }
}
function mine(b,room){
  const y=room.floor-10;
  for(let x=12,i=0;x<room.width;x+=112,i++){
    const top=[193,272,220][i%3];
    if(i%2===0){span(b,x,top,x,y,ink[1],10);span(b,x+3,top,x+3,y-5,copper[2],2);}
    if(i%3===0)span(b,x,top,x+70,top+44,copper[2],3);
    crystal(b,x+44,y,.48+rand(i,5)*.83,seam);
    if(i%4===1)crystal(b,x+69,y+4,.34,copper);
  }
  span(b,0,y-3,room.width,y-3,ink[2],8);span(b,0,y-3,room.width,y-3,copper[3],1);
  for(let x=11;x<room.width;x+=25)b.rect(x,y+1,13,4,copper[2]);
  for(const [x,wide] of [[475,63],[1165,46],[1657,74]]){
    b.poly([[x,y-25],[x+wide,y-25],[x+wide-9,y-7],[x+9,y-7]],copper[2]);
    b.rect(x,y-26,wide,4,copper[3]);b.disc(x+14,y-5,4,ink[1]);b.disc(x+wide-14,y-5,4,ink[1]);
    for(let j=0;j<3;j++)crystal(b,x+17+j*12,y-26,.26,seam);
  }
}
function weir(b,room){
  for(const [x,y,w,h] of [[121,219,167,250],[459,185,209,285],[813,147,222,319]]){
    b.rect(x-3,y,w+6,h,ink[1]);arch(b,x,y,w,h,copper);
    for(let u=x+19;u<x+w-12;u+=26)span(b,u,y+45,u,y+h-4,copper[2],4);
    span(b,x+8,y+h-50,x+w-8,y+h-50,copper[3],4);
    pulley(b,x+w/2,y+84,30,copper);
  }
  for(let i=0;i<8;i++){
    const y=room.floor+6+i*7;
    b.rect(0,y,room.width,7,i%2===0?salt[2]:salt[1]);
  }
}
export function buildTideAnnex(id,w,h){
  const room=ROOMS[id], {stone,light,seed}=colors[id];
  const height=room.height??h, end=room.width+150;
  return bakeScene({seed,view:[w,h],size:[end,height],layers,stages:[
    {name:'annex atmosphere, surveyed landmarks and geometry',paint({layers:L}){
      const air=L.reservoirAir.brush({z:.956,occ:0});
      for(let y=0;y<height;y+=10)air.rect(0,y,end,10,ink[Math.min(4, Math.floor(y/(height/5)))]);
      const rock=L.reservoirRock.brush({z:.854,occ:0});
      for(let i=-1;i*94<end+92;i++){
        const x=i*94,y=45+rand(i,seed)*190;
        rock.poly([[x-39,0],[x-28,y-18],[x-11,y+20],[x+11,y+50],[x+31,y+9],[x+49,0]],ink[0]);
        span(rock,x-30,y-17,x+10,y+44,stone[2],2);
        span(rock,x+10,y+44,x+40,y-14,ink[3],3);
        rock.poly([[x-70,height],[x-49,height-169],[x-20,height-164],[x+24,height-217],[x+42,height-169],[x+86,height]],ink[2]);
      }
      const works=L.reservoirWorks.brush({z:.697,occ:0});
      for(let i=0;i*191<end+200;i++){
        const x=i*191-40,y=(id==='siltShaft'?508:264)+(i%4)*18;
        if(id==='lanternMine'){
          span(works,x,y,x+187,y+16,ink[1],6);
          span(works,x,y,x+187,y+16,seam[2],2);
          for(let j=0;j<4;j++)span(works,x+j*58,y+14,x+33+j*58,y+86,ink[2],3);
        } else arch(works,x,y-112,141,room.floor-y+103,stone);
      }
      const gear=L.reservoirGear.brush({z:.553,occ:0});
      if(id==='tideMarkFlume')flume(gear,room);
      if(id==='siltShaft')shaft(gear,room);
      if(id==='lanternMine')mine(gear,room);
      if(id==='oreWeir')weir(gear,room);
      for(const [x,y] of lights[id])lamp(gear,x,y,light);
      const ground=L.reservoirGround.brush({z:.457,occ:132});
      for(const [x,width] of room.floorSegments??[[0,room.width]])slab(ground,x,room.floor,width,height-room.floor,stone);
      for(const [x,y,width,depth] of room.platforms)slab(ground,x,y,width,depth,stone);
      for(const [x,y,width,depth] of room.oneWayPlatforms??[])slab(ground,x,y,width,depth,stone,true);
    }},
  ]});
}
export function tideAnnexDoor(r,game,passage,motion){
  const {x,y}=passage.at, open=canUsePassage(game.progress,passage), b=r.batch.style(doorFace);
  const color=open?salt[5]:copper[4], dark=open?salt[2]:copper[2];
  b.poly([[x-21,y],[x-21,y-31],[x-11,y-45],[x+11,y-45],[x+21,y-31],[x+21,y]],ink[0]);
  b.line(x-19,y-1,x-19,y-31,4,dark);b.line(x+19,y-1,x+19,y-31,4,dark);
  b.line(x-19,y-31,x-10,y-42,3,color);b.line(x+19,y-31,x+10,y-42,3,color);
  b.rect(x-11,y-45,22,3,color);
  if(open){
    const fx=r.fx.style({blend:'add',lit:false,z:.402}), pulse=motion?.57+Math.sin(game.tick*.06)*.10:.57;
    fx.band(x,y-33,x,y-2,5,10,color,pulse*.35);fx.star(x,y-34,3,color,pulse,1);
  }else{
    b.rect(x-16,y-24,32,3,dark);b.rect(x-16,y-14,32,3,dark);
    b.poly([[x,y-27],[x+7,y-20],[x,y-12],[x-7,y-20]],color);
  }
}
export function drawTideAnnex(r,game,w,motion){
  const id=game.progress.room,room=ROOMS[id],color=colors[id].light;
  const {camera,cameraY,tick}=game;
  const on=(x,y)=>x>=camera-95&&x<=camera+w+95&&y>=cameraY-80&&y<cameraY+441;
  for(const p of room.passages)if((p.requires!=='walkwayCircuit'||canUsePassage(game.progress,p))&&on(p.at.x,p.at.y))tideAnnexDoor(r,game,p,motion);
  for(const platform of room.movingPlatforms??[]){
    const [x,y,width,height]=movingPlatformAt(platform,tick);
    if(!on(x+width*.5,y))continue;
    const b=r.batch.style(groundFx);
    b.rect(x,y,width,height,ink[2]);b.rect(x,y,width,3,color[5]);
    b.rect(x+5,y+5,width-10,2,color[2]);
    for(let i=12;i<width-5;i+=17)b.rect(x+i,y+6,4,3,color[4]);
    if(id==='siltShaft'){
      b.line(x+8,y-1,x+8,y-17,2,zinc[3]);b.line(x+width-8,y-1,x+width-8,y-17,2,zinc[3]);
      b.line(x+8,y-17,x+width-8,y-17,2,zinc[3]);
    }
  }
  const fx=r.fx.style({blend:'add',lit:false,z:.524});
  for(const [i,[x,y]] of lights[id].entries()){
    if(!on(x,y))continue;
    r.addLight({x,y:y+9,color:hexToLinear(color[5]),intensity:.66,radius:111,kind:'point'});
    fx.band(x,y+12,x+(i%2?-21:19),y+89,4,32,color[4],.106);
    if(motion)for(let j=0;j<5;j++)fx.rect(x+(j-2)*13,y+38-(tick*.21+j*17+i*11)%67,1,1,color[6],.36);
  }
  if(id==='tideMarkFlume'&&on(816,569)){
    for(let i=0;i<12;i++){
      const x=678+(23*i+(motion?tick*.23:0))%278,y=561+((i*17)%47);
      fx.rect(x,y,6+i%5,1,salt[5],.23);
    }
  }
}
