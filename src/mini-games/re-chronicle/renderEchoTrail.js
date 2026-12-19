import {bakeScene,makeStyle,hexToLinear} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ECHO_TRAIL_CONNECTIONS,ECHO_TRAIL_GEOMETRY,ECHO_TRAIL_MIRRORS,ECHO_TRAIL_SEAL,echoTrailDecks,isEchoRoom,isEchoRoute} from './echoTrail.ts';
import {ROOMS,canUsePassage} from './world.ts';

const dark=[0x171d2f,0x263449,0x384c5c,0x506a78,0x75939c,0xa4bdc1];
const gold=[0x312538,0x63434e,0x976154,0xd69061,0xf5bb7a,0xffe5a1];
const glass=[0x16343d,0x285563,0x38828b,0x64aaab,0x99decf,0xd6fbea];
const wax=[0x40263d,0x653249,0x99595f,0xcf7d77,0xefaea0,0xffd7bd];
export const echoTrailRamps=[dark,gold,glass,wax];
export const echoTrailEnvironment={ambient:{near:[.48,.42,.46],far:[.37,.36,.45]},sun:{dir:[-.43,.79],color:[.83,.87,1],intensity:.48},fog:{near:[.06,.064,.1],far:[.12,.14,.2],start:.65,strength:.27},bloom:{threshold:.91,intensity:.27,radius:6,halo:.07}};
const layers=[{name:'sky',z:.95,parallax:.16,occ:0},{name:'archive',z:.87,parallax:.31,occ:0},
 {name:'relief',z:.75,parallax:.63,occ:0},{name:'landmarks',z:.56,parallax:1,occ:0},{name:'stone',z:.47,parallax:1,occ:94}];
const grip=makeStyle({z:.42,occ:56,shade:'bevel'});
const motif={echoTypeRain:[gold,glass,237],echoGaugeWell:[glass,dark,251],echoWaxRidge:[wax,gold,263]};
function deck(b,x,y,w,h,c){b.rect(x,y,w,h,dark[1]);b.rect(x,y,w,3,c[4]);b.rect(x+2,y+3,w-4,4,c[2]);}
function arch(b,x,y,w,h,c){b.poly([[x,y+h],[x,y+34],[x+w*.19,y+10],[x+w*.5,y],[x+w*.81,y+10],[x+w,y+34],[x+w,y+h]],c[2]);b.poly([[x+7,y+h],[x+7,y+37],[x+w*.5,y+8],[x+w-7,y+37],[x+w-7,y+h]],dark[1]);}
export function buildEchoTrail(id,w,h){
 const room=ECHO_TRAIL_GEOMETRY[id],[a,c,seed]=motif[id],W=room.width+70,H=room.height;
 return bakeScene({seed,view:[w,h],size:[W,H],layers,stages:[{name:'Ink rain, measured counterweights, and wax ridgeline',paint({layers:L}){
  const sky=L.sky.brush({z:.94,occ:0}),far=L.archive.brush({z:.86,occ:0}),relief=L.relief.brush({z:.74,occ:0}),b=L.landmarks.brush({z:.56,occ:0}),s=L.stone.brush({z:.47,occ:94});
  sky.rect(0,0,W,H,dark[1]);sky.rect(0,H*.44,W,H*.56,a[1]);sky.disc(seed*2,H*.23,62,c[3]);
  for(let j=-1;j<W/113;j++){const x=j*113,y=H*.31+((j+4)*47+seed)%157;far.rect(x,y,84,H-y,dark[2]);far.poly([[x-7,y],[x+36,y-29],[x+94,y]],dark[3]);}
  for(let i=0;i<W/237;i++){const x=i*237;arch(relief,x+12,92+i%2*22,192,H-187,a);relief.line(x+25,143,x+25,H-61,a[3],3);}
  if(id==='echoTypeRain'){
   for(let i=0;i<9;i++){const x=95+i*160,y=198+(i%3)*39;b.line(x,62,x,y,glass[2],3);b.rect(x-25,y,54,58,gold[1]);
    b.rect(x-20,y+6,43,45,gold[2]);b.line(x-12,y+19,x+14,y+19,gold[4],3);b.line(x+2,y+18,x+2,y+38,gold[4],3);}
  }else if(id==='echoGaugeWell'){
   b.line(602,90,602,785,glass[1],18);
   for(let k=0;k<14;k++){const y=136+k*44;b.line(573,y,630,y,glass[k%3?3:4],k%3?2:5);}
   for(const [x,y] of [[225,329],[478,498],[783,354],[1020,260]]){b.line(x,80,x,y,glass[2],5);b.poly([[x-27,y],[x+27,y],[x+36,y+40],[x,y+60],[x-36,y+40]],glass[3]);b.disc(x,y+26,11,gold[4]);}
  }else{
   for(let j=0;j<7;j++){const x=72+j*252,y=313-j%4*35;b.poly([[x,y+143],[x+60,y],[x+153,y-20],[x+246,y+143]],wax[1]);b.line(x+61,y,x+152,y-18,wax[3],4);b.line(x+38,y+88,x+200,y+60,wax[2],9);}
   b.disc(1196,185,71,wax[2]);b.disc(1196,185,60,wax[3]);b.disc(1196,185,45,wax[2]);b.line(1165,185,1227,185,gold[4],6);b.line(1196,155,1196,215,gold[4],6);
  }
  deck(s,0,room.floor,room.width,H-room.floor,a);
  for(const p of room.oneWayPlatforms??[])deck(s,...p,a);
 }}]});
}
export function drawEchoTrail(r,g,width,motion){
 const id=g.progress.room,inside=isEchoRoom(id),outside=Object.hasOwn(ECHO_TRAIL_CONNECTIONS,id);
 if(!inside&&!outside)return;
 const room=ROOMS[id],active=inside&&g.progress.echoTrail?.turned.includes(id);
 const brush=r.batch.style(grip),fx=r.fx.style({blend:'add',lit:false,z:.419});
 const inView=(x,y)=>x>g.camera-140&&x<g.camera+width+140&&y>g.cameraY-90&&y<g.cameraY+450;
 for(const d of room.passages){
  if(!isEchoRoute(d.link)||!canUsePassage(g.progress,d)||!inView(d.at.x,d.at.y))continue;
  const {x,y}=d.at;
  brush.poly([[x-21,y],[x-21,y-34],[x,y-51],[x+21,y-34],[x+21,y]],dark[0]);
  brush.line(x-19,y,x-19,y-34,4,glass[3]);brush.line(x+19,y,x+19,y-34,4,glass[3]);brush.line(x-18,y-35,x,y-49,3,gold[4]);brush.line(x,y-49,x+18,y-35,3,gold[4]);
  fx.rect(x-7,y-40,14,3,glass[4],.8);
 }
 if(!inside)return;
 for(const [x,y,w,h] of echoTrailDecks(g.progress)){
  if(!inView(x+w/2,y))continue;
  brush.rect(x,y,w,h,active?glass[1]:gold[1]);brush.rect(x,y,w,3,active?glass[4]:gold[4]);
  for(let u=x+11;u<x+w-8;u+=23)brush.rect(u,y+4,4,4,active?glass[3]:gold[3]);
 }
 const {x,y}=ECHO_TRAIL_MIRRORS[id];if(inView(x,y)){
  brush.line(x,y-11,x,y,7,gold[2]);brush.circle(x,y-33,22,gold[2]);brush.circle(x,y-33,18,active?glass[3]:wax[2]);
  brush.line(x-12,y-44,x+9,y-23,3,active?glass[5]:gold[4]);
  r.addLight({x,y:y-32,color:hexToLinear(active?glass[4]:gold[4]),radius:85,intensity:.55,kind:'point'});
 }
 if(id==='echoWaxRidge'&&active&&!g.progress.echoTrail?.seal&&inView(ECHO_TRAIL_SEAL.x,ECHO_TRAIL_SEAL.y)){
  const q=ECHO_TRAIL_SEAL;brush.circle(q.x,q.y-32,15,wax[3]);brush.rect(q.x-2,q.y-46,5,29,gold[4]);brush.rect(q.x-11,q.y-34,22,5,gold[4]);
 }
 if(motion&&active)for(let j=0;j<8;j++){
  const u=g.camera+(j*73+g.tick*.11)%(width+20),v=g.cameraY+((j*43-g.tick*.12)%345+345)%345;
  fx.rect(u,v,1,2,glass[5],.21);
 }
}
