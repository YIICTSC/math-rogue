// The evening archive has two viewpoints: at eye level paper spines, from the precise balcony a registered landscape.
import {bakeScene,makeStyle,hexToLinear} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,movingPlatformAt,canUsePassage} from './world.ts';
import {DUSK_ROOMS,DUSK_GEOMETRY,duskPaintRegistration} from './duskShelfRooms.ts';
const ink=[0x181c2e,0x293044,0x3a4054,0x556074,0x7d8b99,0xb5bbc3,0xd9dcdb];
const oak=[0x31273a,0x4c3544,0x674a4c,0x8a6555,0xad8862,0xcdb287,0xf3d9a6];
const leaf=[0x45353c,0x655052,0x8a7064,0xaf9477,0xc9b698,0xe7d7b4,0xffeac8];
const plum=[0x2d283e,0x46374c,0x6c495e,0x926276,0xb88b97,0xd0acac,0xeecdc7];
const blue=[0x223443,0x334a59,0x4e686d,0x668c8c,0x91b4aa,0xb2d6bf,0xe4efcf];
export const duskRoomIds=[...DUSK_ROOMS],duskRamps=[ink,oak,leaf,plum,blue];
export const duskEnvironment={ambient:{near:[.49,.48,.46],far:[.38,.36,.39]},sun:{dir:[-.41,.76],color:[.96,.86,.74],intensity:.56},fog:{near:[.06,.065,.09],far:[.14,.12,.16],start:.67,strength:.2},bloom:{threshold:.84,intensity:.31,radius:6,halo:.075}};
const styles={duskBindery:[oak,leaf,109],marbledStacks:[plum,blue,113],foreEdgePanorama:[blue,leaf,127],bookliftWell:[oak,ink,131],vellumArcade:[leaf,blue,137],marginaliaStudy:[blue,oak,139],vesperIndex:[plum,leaf,149]};
export const duskThemeColors=Object.fromEntries(Object.entries(styles).map(([id,[a]])=>[id,a[4]]));
const layers=[{name:'duskSky',z:.965,parallax:.17,occ:0},{name:'paperCity',z:.87,parallax:.32,occ:0},{name:'dustWall',z:.77,parallax:.61,occ:0},{name:'bookwork',z:.58,parallax:1,occ:0},{name:'archiveFloor',z:.45,parallax:1,occ:115}];
const style=makeStyle({z:.401,occ:74,shade:'bevel'});
function binding(b,x,y,w,h,a){b.rect(x,y,w,h,ink[1]);b.rect(x+2,y+2,w-4,h-4,a[2]);b.line(x+4,y+6,x+w-5,y+6,a[4],2);b.line(x+3,y+h-8,x+w-4,y+h-8,a[4],2);b.rect(x+w*.32,y+h*.32,Math.max(3,w*.32),6,leaf[4]);}
function frame(b,x,y,w,h,a){b.rect(x,y,w,h,ink[1]);b.rect(x+3,y+3,w-6,h-6,a[2]);b.rect(x+9,y+8,w-18,h-17,ink[1]);}
function print(b,x,y,w,h,c){b.rect(x,y,w,h,leaf[3]);b.rect(x+4,y+4,w-8,h-8,leaf[5]);b.poly([[x+8,y+h*.75],[x+w*.26,y+h*.27],[x+w*.43,y+h*.52],[x+w*.69,y+h*.19],[x+w-7,y+h*.7]],c[3]);b.rect(x+8,y+h*.78,w*.64,2,oak[3]);}
function spoke(b,x,y,r,c){b.disc(x,y,r+3,ink[1]);b.disc(x,y,r,c[3]);b.disc(x,y,r-4,ink[1]);for(let i=0;i<6;i++){const t=i*Math.PI/3;b.line(x,y,x+Math.cos(t)*(r-4),y+Math.sin(t)*(r-4),c[3],3);}b.disc(x,y,4,c[5]);}
function rail(b,x,y,w){b.line(x,y,x+w,y,oak[2],7);b.line(x,y-2,x+w,y-2,leaf[4],2);for(let u=x+10;u<x+w;u+=54)b.line(u,y,u,y+32,oak[2],4);}
const art={
 duskBindery(b,r){for(let i=0;i<4;i++){const x=95+i*397,y=r.floor-123-i%2*34;
  b.rect(x,y,173,15,oak[4]);b.rect(x+10,y+12,10,102,oak[2]);b.rect(x+153,y+12,10,102,oak[2]);
  b.line(x+27,y,x+27,y-118,oak[2],9);b.line(x+142,y,x+142,y-118,oak[2],9);b.line(x+19,y-116,x+150,y-116,oak[4],10);b.line(x+85,y-112,x+85,y-23,ink[4],6);b.rect(x+45,y-25,88,11,oak[3]);spoke(b,x+85,y-125,21,oak);}},
 marbledStacks(b,r){for(let i=0;i<8;i++){const x=38+i*204,y=r.floor-265-i%3*31;frame(b,x,y,184,243,oak);
  for(let k=0;k<3;k++)for(let j=0;j<6;j++){const u=x+12+j*26,v=y+20+k*74;binding(b,u,v+7*(j%2),21,51-(j%2)*7,(i+j+k)%2?plum:blue);b.line(u+2,v+29,u+19,v+19,(i+j)%2?plum[4]:blue[4],2);}}},
 foreEdgePanorama(b,r){for(let i=0;i<12;i++){const x=66+i*172,y=251+(i%3)*11;frame(b,x,y,155,116,oak);b.rect(x+8,y+9,139,96,blue[2]);
  const k=(i*37)%97;b.poly([[x+9,y+98],[x+9,y+70],[x+40,y+24+k*.3],[x+78,y+59],[x+100,y+38],[x+146,y+77],[x+146,y+98]],blue[4]);for(let j=1;j<7;j++)b.line(x+j*20,y+9,x+j*20,y+104,ink[2],1);}rail(b,60,326,1960);},
 bookliftWell(b,r){for(const x of [560,654]){b.line(x,162,x,r.floor-4,ink[2],7);b.line(x+2,164,x+2,r.floor-4,oak[4],2);spoke(b,x,161,24,oak);}
  for(let i=0;i<4;i++){const x=712,y=171+i*152;frame(b,x,y,197,118,oak);for(let j=0;j<5;j++)binding(b,x+14+j*33,y+29,28,68,i%2?blue:plum);}
  for(let i=0;i<8;i++){const y=154+i*87;b.rect(466,y,33,53,ink[2]);b.line(469,y+5,494,y+47,oak[3],3);}},
 vellumArcade(b,r){for(let i=0;i<6;i++){const x=78+i*276,y=145+i%2*51;b.line(x,72,x,y,oak[2],2);b.line(x+140,70,x+140,y,oak[2],2);
  b.poly([[x,y],[x+146,y+8],[x+137,y+228],[x+7,y+239]],leaf[3]);b.poly([[x+7,y+8],[x+140,y+14],[x+129,y+221],[x+13,y+230]],leaf[4]);
  for(let j=0;j<4;j++){const v=y+37+j*43;b.line(x+18,v,x+62,v-17,blue[3],3);b.line(x+62,v-17,x+116,v+11,blue[3],3);}
  rail(b,x-10,y+254,173);}},
 marginaliaStudy(b,r){for(const [x,y] of [[178,397],[538,361],[906,313]]){frame(b,x,y,170,121,oak);b.rect(x+9,y+8,152,103,blue[1]);
  for(let i=0;i<3;i++){const u=x+21+i*43,v=y+85;b.line(u,v,u+33,v-51,blue[4],2);b.line(u+33,v-51,u+27,v-46,blue[4],2);}b.rect(x+12,y+116,147,7,oak[3]);}
  for(const x of [786,951]){b.rect(x,265,10,345,oak[2]);b.rect(x+2,264,2,345,leaf[3]);}},
 vesperIndex(b,r){for(let i=0;i<5;i++){const x=90+i*296,y=254+(i%2)*59;frame(b,x,y,214,178,oak);for(let j=0;j<3;j++)for(let k=0;k<4;k++){const u=x+12+k*47,v=y+14+j*47;b.rect(u,v,42,39,i%2?plum[2]:oak[2]);b.rect(u+12,v+13,18,9,leaf[4]);b.rect(u+16,v+25,10,3,ink[4]);}}
  rail(b,1004,367,572);for(let i=0;i<5;i++)print(b,1058+i*88,159,54,79,i%2?blue:plum);}
};
function step(b,x,y,w,h,c){b.rect(x,y,w,h,ink[1]);b.rect(x,y,w,3,c[5]);b.rect(x,y+3,w,4,c[3]);if(h>10)b.rect(x+2,y+8,Math.max(1,w-4),2,oak[2]);for(let u=x+16;u<x+w-10;u+=50)b.line(u,y+4,u+5,y+6,c[1],1);}
export function buildDuskShelves(id,w,h){const r=ROOMS[id]??DUSK_GEOMETRY[id],[a,c,seed]=styles[id],W=r.width+90,H=r.height;return bakeScene({seed,view:[w,h],size:[W,H],layers,stages:[{name:'Binding presses, contact surfaces, marginal marks and illustrated library depth',paint({layers:L}){
 const sky=L.duskSky.brush({z:.96,occ:0}),city=L.paperCity.brush({z:.866,occ:0}),wall=L.dustWall.brush({z:.765,occ:0}),works=L.bookwork.brush({z:.576,occ:0}),floor=L.archiveFloor.brush({z:.445,occ:115});
 sky.rect(0,0,W,H,plum[2]);sky.rect(0,H*.25,W,H*.34,plum[3]);sky.rect(0,H*.59,W,H*.41,leaf[3]);sky.disc(seed*2,113,28,leaf[4]);
 for(let i=-1;i<W/108+1;i++){const x=i*108,y=145+((i+4)*47+seed)%111;city.poly([[x-10,H],[x-10,y+53],[x+44,y+8],[x+73,y+44],[x+100,y+41],[x+100,H]],ink[2]);for(let j=0;j<3;j++)city.rect(x+13+j*24,y+77,7,16,plum[4]);}
 for(let i=0;i<W/231+1;i++){const x=i*231;frame(wall,x,72+i%2*35,194,192,oak);wall.rect(x+10,87+i%2*35,174,149,ink[2]);wall.line(x+97,89,x+97,233,oak[3],4);}
 art[id](works,r);
 for(const [x,v] of r.floorSegments??[[0,r.width]])step(floor,x,r.floor,v,H-r.floor,a);for(const [x,y,v,d] of [...r.platforms,...r.oneWayPlatforms??[]])step(floor,x,y,v,d,a);
 for(const [x,y,v,d] of r.climbWalls??[]){floor.rect(x,y,v,d,blue[2]);floor.rect(x,y,3,d,leaf[4]);floor.rect(x+v-3,y,3,d,leaf[4]);for(let j=0;j<d-14;j+=21)floor.line(x+5,y+9+j,x+v-5,y+4+j,blue[4],2);}
 }}]});}
export function drawDuskShelves(r,g,w,motion){const id=g.progress.room,room=ROOMS[id]??DUSK_GEOMETRY[id],[a,c]=styles[id],b=r.batch.style(style),fx=r.fx.style({blend:'add',lit:false,z:.429});
 const visible=(x,y)=>x>g.camera-85&&x<g.camera+w+85&&y>g.cameraY-100&&y<g.cameraY+444;
 for(const e of room.passages){const {x,y}=e.at;if(!visible(x,y))continue;const open=canUsePassage(g.progress,e);
  if(!open&&(e.requires==='duskCatch'||e.requires==='duskCastle')){b.rect(x-15,y-31,31,28,oak[2]);b.rect(x-9,y-21,18,3,ink[4]);b.rect(x+5,y-25,3,10,leaf[4]);continue;}
  b.poly([[x-20,y],[x-20,y-31],[x-11,y-43],[x+13,y-43],[x+20,y-31],[x+20,y]],ink[0]);b.rect(x-20,y-32,4,32,a[3]);b.rect(x+16,y-32,4,32,a[3]);b.line(x-18,y-31,x-9,y-42,3,leaf[5]);b.rect(x-10,y-43,23,3,leaf[4]);}
 for(const m of room.movingPlatforms??[]){const [x,y,v,d]=movingPlatformAt(m,g.tick);if(!visible(x+v/2,y))continue;b.rect(x,y,v,d,oak[2]);b.rect(x,y,v,3,leaf[5]);b.line(x+9,y-1,x+9,y-31,3,oak[4]);b.line(x+v-9,y-1,x+v-9,y-31,3,oak[4]);b.line(x+9,y-29,x+v-9,y-29,2,oak[3]);}
 if(id==='foreEdgePanorama'&&g.player){const n=duskPaintRegistration(g.player);if(n>0){for(let i=0;i<5;i++){const x=1030+i*32,y=304+Math.abs(i-2)*5;fx.band(x,y,x+28,y+(i<2?-6:6),1.5,1.5,leaf[5],n*.66);}}}
 if(visible(room.save.x,room.save.y))r.addLight({x:room.save.x,y:room.save.y-22,color:hexToLinear(leaf[5]),radius:84,intensity:.58,kind:'point'});
 if(motion)for(let i=0;i<7;i++){const x=g.camera+(i*97+g.tick*.14)%(w+6),y=g.cameraY+(i*59+g.tick*.1)%365;fx.rect(x,y,1,1,c[5],.21);}
}
