// Original mail-route landmarks. Every visible foreground ledge uses the collision coordinates.
import {bakeScene,makeStyle,hexToLinear} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {SNOWGLASS_ROOMS,SNOWGLASS_GEOMETRY,snowglassTraction} from './snowglassRooms.ts';
import {ROOMS,movingPlatformAt,canUsePassage} from './world.ts';
const ink=[0x111a31,0x24304a,0x39415b,0x4d6381,0x7996ad,0xb0c9cf,0xe6eeed];
const ice=[0x153548,0x21495b,0x266980,0x3c8da2,0x67b6ce,0xb5e7e7,0xe3faf3];
const snow=[0x383850,0x4c536c,0x6e8295,0x90aaba,0xafc8d1,0xd4e1dc,0xfff4db];
const mail=[0x42303d,0x65424c,0x895852,0xaa7154,0xcd9761,0xf1bf75,0xffe8ac];
const flags=[0x392a45,0x623449,0x904353,0xb55661,0xd87870,0xef9e86,0xffce9a];
export const snowglassRoomIds=[...SNOWGLASS_ROOMS];
export const snowglassRamps=[ink,ice,snow,mail,flags];
export const snowglassEnvironment={ambient:{near:[.51,.51,.54],far:[.37,.40,.48]},sun:{dir:[-.46,.83],color:[.95,.89,.82],intensity:.58},fog:{near:[.078,.091,.14],far:[.17,.22,.28],start:.64,strength:.19},bloom:{threshold:.83,intensity:.32,radius:6,halo:.07}};
const configs={
 snowglassPost:{sky:[0x273b61,0x456782,0xa5bcc4],accent:mail,seed:71},
 rimeRibbon:{sky:[0x253958,0x496c8d,0x95bdca],accent:ice,seed:73},
 driftHollow:{sky:[0x192c4a,0x36576a,0x678896],accent:ice,seed:77},
 crystalSwitchback:{sky:[0x343651,0x67567b,0xceaa9e],accent:snow,seed:79},
 kiteViaduct:{sky:[0x263c63,0x547b95,0xa7c9d0],accent:flags,seed:83},
 thawMarket:{sky:[0x47374e,0x8a6877,0xd6b29b],accent:flags,seed:89},
 summitRelay:{sky:[0x293856,0x586981,0xe1bca2],accent:mail,seed:97}};
export const snowglassThemeColors=Object.fromEntries(Object.entries(configs).map(([id,c])=>[id,c.accent[4]]));
const layers=[{name:'winterSky',z:.97,parallax:.13,occ:0},{name:'divide',z:.88,parallax:.32,occ:0},{name:'valley',z:.76,parallax:.63,occ:0},{name:'postRoad',z:.59,parallax:1,occ:0},{name:'footing',z:.46,parallax:1,occ:112}];
const style=makeStyle({z:.41,occ:55,shade:'bevel'});
const poly=(b,points,c)=>b.poly(points,c);
const roof=(b,x,y,w,h,c)=>{b.rect(x,y,w,h,ink[2]);b.rect(x+5,y+4,w-10,h-4,c[2]);for(let i=12;i<w-6;i+=41){b.rect(x+i,y+17,20,24,ink[1]);b.rect(x+i+2,y+19,7,19,mail[4]);}
 poly(b,[[x-14,y+5],[x+w*.33,y-51],[x+w+18,y+3]],c[3]);poly(b,[[x-15,y],[x+w*.33,y-55],[x+w+20,y-2],[x+w*.33,y-45]],snow[5]);};
const cable=(b,x,y,u,v,d)=>{let px=x,py=y;for(let i=1;i<=12;i++){const t=i/12,n=x+(u-x)*t,m=y+(v-y)*t+4*t*(1-t)*d;b.line(px,py,n,m,ink[2],3);px=n;py=m;}};
const flag=(b,x,y,c)=>{b.line(x,y,x,y-57,ink[2],5);poly(b,[[x,y-57],[x+35,y-52],[x+25,y-44],[x+2,y-45]],c[4]);};
const stone=(b,x,y,s)=>{poly(b,[[x-s,y],[x-s*.72,y-s*.62],[x+s*.42,y-s*.84],[x+s,y]],ink[3]);b.line(x-s*.72,y-s*.62,x+s*.42,y-s*.84,snow[5],4);};
const slat=(b,x,y,w,h,grit)=>{const a=grit?snow:ice;b.rect(x,y,w,h,ink[2]);b.rect(x,y,w,Math.min(h,4),a[5]);b.rect(x+1,y+4,w-2,Math.min(h-4,4),a[3]);for(let i=x+12;i<x+w-12;i+=grit?39:63){b.line(i,y+3,i+(grit?4:11),y+5,a[1],1);if(!grit)b.line(i+14,y+2,i+27,y+2,a[6],1);}};
const dish=(b,x,y,size)=>{b.line(x,y,x,y-size,ink[2],9);b.line(x-3,y-1,x-3,y-size,mail[3],2);poly(b,[[x-size*.74,y-size*1.4],[x+size*.71,y-size*.88],[x+size*.28,y-size*.73],[x-size*.43,y-size*.91]],ice[4]);b.line(x-size*.74,y-size*1.4,x+size*.71,y-size*.88,snow[6],4);};
const landmarks={
 snowglassPost(b,r){for(const [x,y,w,h] of [[91,398,191,115],[410,342,216,175],[782,299,209,219],[1126,392,228,126]])roof(b,x,y,w,h,mail);
  for(let i=0;i<5;i++){const x=272+i*273;cable(b,x,306,x+271,280,31);flag(b,x,345,flags);}},
 rimeRibbon(b,r){for(let i=0;i<9;i++){const x=280+i*171,y=603-i*36;stone(b,x,y,39+(i%3)*10);if(!(i%2))flag(b,x+50,y,ice);
  b.line(x+8,y+15,x+182,y-19,ice[3],5);b.line(x+18,y+21,x+184,y-10,snow[3],2);}},
 driftHollow(b,r){for(let i=0;i<3;i++){const x=352+i*258;poly(b,[[x,r.floor+118],[x+25,r.floor-53],[x+77,r.floor-105],[x+161,r.floor-118],[x+203,r.floor-53],[x+238,r.floor+127]],ice[2]);poly(b,[[x+40,r.floor+134],[x+77,r.floor-40],[x+128,r.floor-78],[x+180,r.floor-27],[x+204,r.floor+134]],ink[1]);b.line(x+79,r.floor-100,x+163,r.floor-114,snow[4],5);}flag(b,935,473,mail);},
 crystalSwitchback(b,r){for(let i=0;i<9;i++){const u=151+i*104,v=493+((i*91)%191);stone(b,u,v,42+i%3*9);stone(b,u+3,v-28,25);stone(b,u,v-47,15);}
  for(const [x,y,left] of [[756,573,true],[239,385,false],[879,198,false]]){b.line(x,y,x,y-60,mail[2],6);const d=left?-1:1;poly(b,[[x-13*d,y-64],[x+18*d,y-64],[x+30*d,y-56],[x+17*d,y-46],[x-13*d,y-46]],flags[4]);}},
 kiteViaduct(b,r){for(const x of [431,1436]){b.line(x-51,584,x,204,ink[2],9);b.line(x+48,584,x,204,mail[1],8);b.line(x-29,431,x+26,395,mail[3],5);flag(b,x,208,flags);}
  cable(b,431,226,1436,226,0);cable(b,431,245,1436,245,12);
  for(let i=0;i<8;i++){const x=150+i*237;b.line(x,587,x+93,499,ink[3],7);b.line(x+93,499,x+216,587,ink[3],7);}},
 thawMarket(b,r){for(let i=0;i<6;i++){const x=76+i*268,y=r.floor-88-i%3*13;roof(b,x,y,176,85+i%3*13,i%2?mail:flags);
  for(let j=0;j<8;j++){poly(b,[[x+j*22,y-1],[x+j*22+21,y-1],[x+j*22+11,y+14]],j%2?snow[4]:flags[3]);}
  b.rect(x+27,y+61,120,9,mail[3]);for(let j=0;j<5;j++)b.disc(x+39+j*21,y+55,8,i%2?ice[4]:mail[5]);}},
 summitRelay(b,r){for(const [x,y,h] of [[218,635,115],[504,512,133],[749,469,160],[1117,217,89],[1422,217,93]])dish(b,x,y,h);
  for(let i=0;i<5;i++){const x=373+i*252;b.line(x,659,x+58,590,ink[3],4);b.line(x+58,590,x+113,659,ink[3],4);}}
};
export function buildSnowglass(id,w,h){
 const r=ROOMS[id]??SNOWGLASS_GEOMETRY[id], c=configs[id],width=r.width+96,height=r.height;
 return bakeScene({seed:c.seed,view:[w,h],size:[width,height],layers,stages:[{name:'Winter postal road, scale and landmarks',paint({layers:L}){
  const sky=L.winterSky.brush({z:.964,occ:0}), peaks=L.divide.brush({z:.879,occ:0}), valley=L.valley.brush({z:.759,occ:0}), works=L.postRoad.brush({z:.582,occ:0}), surface=L.footing.brush({z:.454,occ:112});
  for(let y=0;y<height;y+=4){const t=y/height;sky.rect(0,y,width,4,c.sky[t<.21?0:t<.59?1:2]);}
  sky.disc(194+c.seed,103,28,snow[4]);
  for(let i=-1;i<width/178+1;i++){const x=i*178,y=116+((i+2)*53+c.seed)%108;poly(peaks,[[x-112,height],[x-62,y+87],[x,y],[x+97,y+104],[x+172,height]],ink[3]);poly(peaks,[[x-52,y+75],[x,y],[x+54,y+61],[x+15,y+43],[x-1,y+57],[x-17,y+48]],snow[4]);}
  for(let i=-1;i<width/109+1;i++){const x=i*109,y=height*.62+((i+3)*37+c.seed)%55;poly(valley,[[x-50,height],[x-16,y+19],[x+63,y-42],[x+143,height]],ice[1]);
   for(let j=0;j<4;j++){const a=x+j*24,b=y+j%2*14;poly(valley,[[a-8,b+34],[a,b-7-j*4],[a+9,b+35]],ink[2]);}}
  landmarks[id](works,r);
  for(const [x,v] of r.floorSegments??[[0,r.width]])slat(surface,x,r.floor,v,height-r.floor,true);
  for(const [x,y,v,d] of [...r.platforms,...r.oneWayPlatforms??[]])slat(surface,x,y,v,d,!snowglassTraction(id,{x:x+v*.5,y},true,false));
 }}]});
}
export function drawSnowglass(r,g,w,motion){
 const id=g.progress.room,room=ROOMS[id]??SNOWGLASS_GEOMETRY[id],b=r.batch.style(style),fx=r.fx.style({blend:'add',lit:false,z:.399});
 const visible=(x,y)=>x>g.camera-78&&x<g.camera+w+78&&y>g.cameraY-95&&y<g.cameraY+445;
 for(const d of room.passages){if(d.requires==='starwindSummit'&&!canUsePassage(g.progress,d))continue;const {x,y}=d.at;if(!visible(x,y))continue;
  const c=canUsePassage(g.progress,d)?mail:ink;
  b.poly([[x-20,y],[x-20,y-33],[x,y-49],[x+20,y-33],[x+20,y]],ink[0]);b.line(x-19,y-33,x,y-49,3,c[5]);b.line(x,y-49,x+19,y-33,3,c[5]);b.rect(x-19,y-33,3,32,c[3]);b.rect(x+16,y-33,3,32,c[3]);b.rect(x-6,y-36,12,7,c[4]);}
 for(const m of room.movingPlatforms??[]){const [x,y,v,d]=movingPlatformAt(m,g.tick);if(!visible(x+v/2,y))continue;
  b.rect(x,y,v,d,ink[2]);b.rect(x,y,v,3,mail[5]);const cx=x+v/2;b.line(x+6,y,cx,y-53,2,mail[3]);b.line(x+v-6,y,cx,y-53,2,mail[3]);
  b.poly([[cx-21,y-64],[cx,y-85],[cx+23,y-62],[cx,y-50]],flags[4]);b.line(cx,y-85,cx,y-50,2,snow[5]);}
 const anchor=room.save;if(visible(anchor.x,anchor.y))r.addLight({x:anchor.x,y:anchor.y-27,color:hexToLinear(mail[5]),intensity:.62,radius:79,kind:'point'});
 if(motion)for(let i=0;i<18;i++){const x=g.camera+((i*67+g.tick*.3)%(w+14))-7,y=g.cameraY+((i*41+g.tick*.23)%368);fx.rect(x,y,1+i%2,1,snow[5],.24);}
}
