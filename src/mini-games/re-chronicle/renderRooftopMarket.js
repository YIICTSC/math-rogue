// Original morning skyline. The stall landmarks live behind contact profiles so silhouettes do not suggest false footholds.
import { bakeScene, makeStyle, hexToLinear } from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS, canUsePassage, movingPlatformAt } from './world.ts';
import { ROOFTOP_MARKET_GEOMETRY, ROOFTOP_MARKET_STALLS, isRooftopMarketRoom } from './rooftopMarketRooms.ts';

const dusk=[0x262536,0x3d3b58,0x575771,0x76738a,0x9696a4,0xadb0bc,0xcbd1d5];
const copper=[0x372937,0x614248,0x8a5253,0xb76d62,0xd29373,0xf1b69a,0xffd8b4];
const mint=[0x263745,0x385158,0x4d6d6c,0x5e9290,0x86b9a6,0xb9cfaf,0xe6e1b4];
const canvas=[0x49404d,0x6d5761,0x8f7274,0xb29083,0xd6b396,0xe8cf9b,0xffe6b0];
const blue=[0x1c3242,0x2d5366,0x427485,0x5c98a2,0x8ebac0,0xb9d5cd,0xe7e6ce];
export const rooftopMarketRamps=[dusk,copper,mint,canvas,blue];
export const rooftopMarketEnvironment={ambient:{near:[.55,.51,.46],far:[.56,.50,.49]},sun:{dir:[-.52,.78],color:[1,.86,.69],intensity:.62},fog:{near:[.1,.085,.11],far:[.73,.49,.38],start:.58,strength:.28},bloom:{threshold:.94,intensity:.21,radius:5,halo:.06}};
const themes={mistMarketApproach:[copper,blue,177],awningCrossing:[canvas,mint,179],rainCistern:[blue,copper,181],clothSailRoof:[mint,canvas,191],teaLanternCourt:[copper,mint,193],rooftopMarketExchange:[dusk,copper,197]};
export const rooftopMarketThemeColors=Object.fromEntries(Object.entries(themes).map(([id,[r]])=>[id,r[4]]));
const layers=[{name:'morningSky',z:.967,parallax:.16,occ:0},{name:'farRoof',z:.87,parallax:.33,occ:0},{name:'marketAir',z:.77,parallax:.62,occ:0},
 {name:'marketArt',z:.57,parallax:1,occ:0},{name:'contactDeck',z:.45,parallax:1,occ:115}];
const style=makeStyle({z:.407,occ:80,shade:'bevel'});

function beam(b,x,y,w,h,r){b.rect(x,y,w,h,r[1]);b.rect(x,y,w,3,r[5]);b.rect(x,y+3,w,3,r[3]);for(let u=x+11;u<x+w-8;u+=49)b.line(u,y+5,u+7,y+8,r[2],2);}
function balcony(b,x,y,w){
 b.line(x,y-30,x+w,y-30,canvas[2],4);b.line(x,y-31,x+w,y-31,canvas[4],1);
 for(let u=x+7;u<x+w;u+=46){b.rect(u,y-32,4,31,copper[2]);b.disc(u+2,y-32,3,canvas[4]);}
}
function roof(b,x,y,w,h,c){
 b.poly([[x-w*.09,y+h],[x+w*.19,y],[x+w*.84,y+8],[x+w*1.09,y+h]],c[2]);
 b.line(x+w*.19,y,x+w*.84,y+8,c[4],5);
 for(let j=0;j<5;j++)b.line(x+j*w*.20,y+h,x+w*.22+j*w*.13,y+9,c[3],2);
}
function pane(b,x,y,w,h,c){
 b.rect(x,y,w,h,dusk[1]);b.rect(x+4,y+4,w-8,h-8,c[3]);
 b.line(x+w/2,y+4,x+w/2,y+h-4,c[1],3);b.line(x+4,y+h/2,x+w-4,y+h/2,c[1],3);
}
function board(b,x,y,w,c){b.rect(x,y,w,100,c[1]);b.rect(x+8,y+7,w-16,86,c[2]);b.rect(x+9,y+8,w-18,2,c[4]);for(let u=x+16;u<x+w-17;u+=21){b.rect(u,y+18,1,63,c[1]);b.rect(u+5,y+23+(u%5)*8,8,13,canvas[3]);}}
function pennants(b,x,y,w,c){
 b.line(x,y,x+w,y+14,c[1],2);for(let u=0;u<w-20;u+=32){const v=y+14*u/w;b.poly([[x+u,v],[x+u+22,v+1],[x+u+13,v+19]],Math.floor(u/32)%2?c[3]:canvas[4]);}
}
function cloth(b,x,y,w,h,c){
 b.poly([[x,y],[x+w*.66,y-17],[x+w,y+7],[x+w+10,y+h],[x+w*.38,y+h+7],[x-9,y+h-6]],c[2]);
 for(let k=0;k<8;k++){const u=x+k*w/8;b.poly([[u,y-5*k%12],[u+w/14,y-8],[u+w/14+1,y+h],[u-3,y+h+3]],k%2?c[4]:c[3]);}
 b.line(x-9,y+h-6,x+w*.38,y+h+7,c[0],2);b.line(x+w*.38,y+h+7,x+w+10,y+h,c[0],2);
}
function stall(b,x,y,c){
 b.rect(x-68,y-109,136,105,c[1]);b.rect(x-58,y-92,116,71,dusk[1]);
 b.rect(x-72,y-44,144,10,c[4]);for(const u of [-52,-16,29]){b.rect(x+u,y-43,22,35,c[2]);b.rect(x+u+2,y-41,17,2,c[3]);}
 cloth(b,x-74,y-119,142,25,c);b.rect(x-46,y-81,16,19,canvas[3]);b.rect(x+31,y-78,13,17,mint[3]);
}
function jar(b,x,y,s,c){b.poly([[x-20*s,y-72*s],[x+21*s,y-72*s],[x+45*s,y-45*s],[x+30*s,y-5],[x-34*s,y-5],[x-47*s,y-40*s]],c[1]);b.line(x-23*s,y-70*s,x+25*s,y-70*s,c[4],3*s);
 b.line(x-37*s,y-32*s,x+37*s,y-32*s,c[3],2*s);b.line(x-33*s,y-19*s,x+34*s,y-19*s,c[3],3*s);}
const art={
 mistMarketApproach(b,r){
  for(const [x,y,h] of [[82,424,136],[340,530,229],[677,509,185],[1020,526,299],[1294,520,328]]){
   b.rect(x,y-h,150,h,copper[1]);roof(b,x-14,y-h-34,179,38,copper);
   for(let j=0;j<3;j++)pane(b,x+22+j*42,y-h+41,21,34,canvas);b.rect(x+4,y-13,142,11,copper[2]);
  }
  pennants(b,48,351,470,blue);pennants(b,1041,233,393,mint);board(b,498,450,103,blue);
 },
 awningCrossing(b,r){
  for(let k=0;k<5;k++){
   const x=38+k*346,y=[330,289,269,279,294][k],c=[copper,mint,canvas,blue,copper][k];
   b.line(x+15,y-78,x+15,r.floor-20,dusk[2],4);b.line(x+252,y-77,x+252,r.floor-20,dusk[2],4);cloth(b,x,y,256,66,c);
  }
  stall(b,971,350,mint);pennants(b,930,444,414,blue);
 },
 rainCistern(b,r){
  b.rect(31,89,r.width-62,r.floor-102,dusk[1]);b.rect(65,112,r.width-130,r.floor-131,blue[1]);
  for(let k=0;k<7;k++){const x=88+k*151;b.line(x,114,x,r.floor-12,blue[2],11);b.line(x+3,188,x+66,272,blue[2],7);}
  b.line(59,211,610,211,mint[2],14);b.line(609,211,609,499,mint[2],14);b.line(609,500,931,500,mint[2],14);
  for(let k=0;k<8;k++)jar(b,127+k*133,r.floor,1+(k%3)*.32,k%2?blue:copper);
  b.disc(296,286,98,mint[2]);b.disc(296,286,91,blue[2]);pane(b,250,239,93,94,blue);board(b,736,692,94,copper);
 },
 clothSailRoof(b,r){
  for(const x of [382,1490]){
   b.line(x,102,x,571,dusk[2],11);b.line(x+7,119,x+7,568,canvas[3],4);b.line(x-166,172,x+240,172,dusk[2],8);
   b.poly([[x-122,190],[x+58,169],[x+154,210],[x+93,302],[x-109,277]],mint[3]);
   for(let j=0;j<4;j++)b.line(x-97+j*53,197,x-91+j*50,271,mint[4],3);
  }
  b.line(459,303,1411,303,mint[2],4);for(let x=462;x<=1405;x+=91)b.line(x,306,x,362,mint[2],2);
  balcony(b,567,711,850);stall(b,398,370,mint);
 },
 teaLanternCourt(b,r){
  for(let j=0;j<4;j++){
   const x=55+j*349;roof(b,x-11,243+j%2*25,294,74,copper);b.rect(x,316,r.width*.177,r.floor-327,copper[1]);
   for(let k=0;k<4;k++)pane(b,x+21+k*55,365,38,63,k%2?canvas:mint);
  }
  stall(b,737,560,copper);b.disc(1092,385,45,mint[2]);b.disc(1092,385,39,mint[3]);b.line(1056,386,1129,386,mint[1],3);b.line(1092,350,1092,422,mint[1],3);
  pennants(b,396,245,558,copper);
 },
 rooftopMarketExchange(b,r){
  b.rect(39,219,r.width-80,235,dusk[2]);for(let j=0;j<7;j++){const x=66+j*235;roof(b,x-13,181+(j%2)*24,201,43,copper);pane(b,x+16,272,145,110,canvas);}
  balcony(b,32,482,1745);pennants(b,1033,316,717,mint);board(b,1264,382,118,copper);
  for(let k=0;k<8;k++){const x=89+k*228;b.rect(x,r.floor-64,99,59,dusk[2]);b.rect(x+9,r.floor-60,81,3,canvas[3]);for(let j=0;j<3;j++)b.rect(x+19+j*25,r.floor-44,8,19,copper[3]);}
 },
};
export function buildRooftopMarket(id,w,h){
 const r=ROOMS[id]??ROOFTOP_MARKET_GEOMETRY[id],[a,c,seed]=themes[id],W=r.width+100,H=r.height;
 return bakeScene({seed,view:[w,h],size:[W,H],layers,stages:[{name:'Mist sunrise, awnings, rooftop architecture and actual walking surfaces',paint({layers:L}){
  const sky=L.morningSky.brush({z:.963,occ:0}),far=L.farRoof.brush({z:.864,occ:0}),air=L.marketAir.brush({z:.763,occ:0}),near=L.marketArt.brush({z:.566,occ:0}),solid=L.contactDeck.brush({z:.441,occ:115});
  sky.rect(0,0,W,H,dusk[3]);sky.rect(0,H*.25,W,H*.2,copper[4]);sky.rect(0,H*.45,W,H*.25,copper[5]);sky.rect(0,H*.70,W,H*.30,canvas[4]);
  if(id!=='rainCistern'){sky.disc(seed*2.25,143,58,canvas[5]);sky.disc(seed*2.25,143,47,canvas[6]);}
  for(let k=-1;k<W/111+1;k++){const x=k*111,y=H*.38+((k+4)*73+seed)%137;const rw=54+(k+6)%3*16;far.rect(x,y,rw,H-y,dusk[3]);roof(far,x-6,y-28,rw+10,29,dusk);
   far.rect(x+10,y+19,10,24,canvas[3]);far.rect(x+36,y+21,9,15,canvas[4]);}
  for(let j=0;j<7;j++){const y=H*.49+j*H*.063;air.poly([[0,y],[W*.26,y-16-j*3],[W*.58,y+2],[W,y-22],[W,y-7],[W*.60,y+18],[W*.17,y+4],[0,y+14]],j%2?c[3]:canvas[4]);}
  art[id](near,r);
  for(const [x,w] of r.floorSegments??[[0,r.width]])beam(solid,x,r.floor,w,H-r.floor,a);
  for(const [x,y,w,h] of [...r.platforms,...r.oneWayPlatforms??[]])beam(solid,x,y,w,h,a);
 }}]});
}

export function drawRooftopMarket(renderer,g,w,motion){
 const id=g.progress.room;if(!isRooftopMarketRoom(id))return;
 const room=ROOMS[id]??ROOFTOP_MARKET_GEOMETRY[id],[a,c]=themes[id],b=renderer.batch.style(style),fx=renderer.fx.style({blend:'add',lit:false,z:.429});
 const visible=(x,y)=>x>g.camera-135&&x<g.camera+w+135&&y>g.cameraY-108&&y<g.cameraY+525;
 for(const e of room.passages){
  const {x,y}=e.at;if(!visible(x,y))continue;const open=canUsePassage(g.progress,e);
  b.poly([[x-21,y],[x-21,y-29],[x-13,y-40],[x+12,y-40],[x+21,y-29],[x+21,y]],dusk[0]);
  b.line(x-20,y,x-20,y-31,5,open?a[4]:dusk[2]);b.line(x+20,y,x+20,y-31,5,open?a[4]:dusk[2]);
  b.line(x-19,y-31,x-11,y-39,3,open?canvas[5]:dusk[4]);b.rect(x-11,y-41,23,4,open?canvas[5]:dusk[3]);
  if(e.link==='marketStarportGate')b.poly([[x-8,y-55],[x+14,y-60],[x+3,y-47]],mint[5]);
  if(e.link==='marketWalkwayGate')b.poly([[x-9,y-55],[x+15,y-55],[x+6,y-44]],copper[5]);
 }
 for(const m of room.movingPlatforms??[]){
  const [x,y,pw,h]=movingPlatformAt(m,g.tick);if(!visible(x+pw/2,y))continue;
  b.rect(x,y,pw,h,mint[2]);b.rect(x,y,pw,3,canvas[5]);b.line(x+13,y-1,x+13,y-27,4,canvas[4]);b.line(x+pw-12,y-1,x+pw-12,y-29,4,canvas[4]);
  b.poly([[x+12,y-28],[x+pw*.55,y-50],[x+pw-13,y-28],[x+pw*.52,y-31]],mint[3]);
 }
 for(const s of ROOFTOP_MARKET_STALLS[id]){
  if(!visible(s.x,s.y))continue;
  b.line(s.x,s.y-27,s.x,s.y-52,3,a[2]);b.rect(s.x-8,s.y-53,16,10,canvas[3]);b.rect(s.x-5,s.y-50,10,2,canvas[5]);
  renderer.addLight({x:s.x,y:s.y-46,color:hexToLinear(canvas[5]),radius:id==='rainCistern'?67:55,intensity:.34,kind:'point'});
 }
 if(visible(room.save.x,room.save.y))renderer.addLight({x:room.save.x,y:room.save.y-22,color:hexToLinear(mint[5]),radius:76,intensity:.46,kind:'point'});
 if(motion){
  for(let k=0;k<11;k++){const x=g.camera+(k*107+g.tick*.19)%(w+10),y=g.cameraY+((k*41-g.tick*.11)%372+372)%372;fx.rect(x,y,1,1,c[6],.18);}
  if(id==='teaLanternCourt'&&visible(737,527))for(let k=0;k<5;k++){const f=((g.tick+k*18)%90)/90;fx.rect(738+Math.sin(f*4+k)*8,522-f*50,2,3,mint[6],.26*(1-f));}
 }
}
