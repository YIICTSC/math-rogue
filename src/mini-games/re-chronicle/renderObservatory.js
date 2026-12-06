import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS } from './world';
import { ORRERY_CONSOLES, STAR_CHART, STAR_TIDE_COLUMNS } from './starTide';

const sky=[0x111630,0x1b2651,0x2c4068,0x455e7e,0x64819b];
const frost=[0x283853,0x3c5571,0x698ba8,0xa4c3d9,0xdeedf7];
const stone=[0x1b2037,0x2f344c,0x4a4e64,0x6d7588,0xa6adba];
const bronze=[0x322a38,0x524048,0x86604e,0xaf8461,0xe6b778,0xffdca1];
const star=[0x24435e,0x396781,0x609fac,0x9bdedb,0xd9fbef,0xf6fff3];
export const observatoryRamps=[sky,frost,stone,bronze,star];
const heavens=hexToLinear(0x8ee5df), warmLamp=hexToLinear(0xffbd79);
const block={ramp:stone,body:2,occ:144,pattern:patternOf('courses',{seed:148,cell:[34,13],relief:2})};
const brass={ramp:bronze,body:2,occ:32,pattern:patternOf('grain',{seed:713,scale:13,contrast:2}),light:{gloss:.65}};
const orbitBody=makeStyle({z:.511,occ:0,shade:'bevel'});
const consoleBody=makeStyle({z:.411,occ:35,shade:'bevel'});
const pointGlow=makeStyle({z:.403,occ:0,shade:'flat',emis:129});
const layers=[
  {name:'heavens',z:.97,parallax:.14,occ:0},{name:'mountains',z:.84,parallax:.31,occ:0},
  {name:'windows',z:.69,parallax:.64,occ:0},{name:'instrument',z:.55,parallax:1,occ:0},
  {name:'catwalks',z:.46,parallax:1,occ:144},{name:'foreground',z:.26,parallax:1.11,occ:0},
];
const orrery={x:778,y:196};
const stars=[[336,109],[361,85],[395,95],[417,62],[458,58],[493,27],[637,114],[671,80],[698,94],[734,64],[757,37]];
const random=(i,j)=>((Math.imul(i+677,43963)^Math.imul(j+194,29573))>>>0)%997/997;

function surface(layer,shape,material,z){
  paintSurface(layer,shape,formBevel(shape,{width:4}),material,{z});
}

export function buildObservatory(w,h){
  const room=ROOMS.observatory;
  return bakeScene({seed:14211,view:[w,h],size:[room.width+102,room.height],layers,stages:[
    {name:'winter night and window tracery',paint({layers:L}){
      const bg=L.heavens.brush({z:.965,occ:0});
      for(let j=0;j<20;j++)bg.rect(0,j*23,bg.w,23,sky[Math.min(3,Math.floor(j/4))]);
      for(let i=0;i<155;i++){
        const x=random(i,71)*bg.w, y=random(i,43)*240;
        bg.rect(x,y,i%16===0?2:1,1,i%17===0?star[3]:frost[i%3+1]);
      }
      for(let i=0;i<stars.length;i++){
        const [x,y]=stars[i];
        if(i&&i!==6)bg.line(...stars[i-1],x,y,sky[4],1);
        bg.disc(x,y,2,star[4]);
      }
      const peaks=L.mountains.brush({z:.841,occ:0});
      for(let i=0;i<21;i++){
        const x=i*82-80, y=163+random(i,87)*130;
        peaks.poly([[x,390],[x+73,y+70],[x+119,y],[x+151,y+65],[x+210,383],[x+232,450],[x,450]],sky[i%3+1]);
        peaks.poly([[x+79,y+62],[x+119,y],[x+151,y+65],[x+134,y+56],[x+117,y+72],[x+102,y+39]],frost[i%3+1]);
      }
      const wall=L.windows.brush({z:.698,occ:0});
      for(let i=0;i<9;i++){
        const x=i*174-22, y=42+(i%3)*19;
        const ribs=[[x,room.floor],[x,y+85],[x+25,y+33],[x+62,y+4],[x+100,y],[x+142,y+38],[x+166,y+90],[x+166,room.floor]];
        for(let j=1;j<ribs.length;j++){
          wall.line(...ribs[j-1],...ribs[j],stone[1],10);
          wall.line(ribs[j-1][0]+3,ribs[j-1][1],ribs[j][0]+3,ribs[j][1],stone[3],2);
        }
        wall.rect(x+75,y+20,4,room.floor-y-20,stone[2]);
        for(let j=0;j<4;j++)wall.rect(x+11,y+112+j*48,144,2,stone[2]);
      }
    }},
    {name:'clockwork mount, walkable balconies and fore rail',paint({layers:L}){
      const m=L.instrument.brush({z:.548,occ:0});
      const {x,y}=orrery;
      for(const side of [-1,1]){
        const mount=shapePoly([[x+side*71-21,276],[x+side*71+22,276],[x+side*57+28,379],[x+side*57-32,379]]);
        surface(L.instrument,mount,{...brass,occ:0},.553);
        m.line(x+side*71,269,x+side*57,378,bronze[3],4);
      }
      paintSurface(L.instrument,shapeEllipse(x-118,y-89,236,178),
        formRound({of:'sphere',box:[x-118,y-89,236,178],bands:4,depth:0}),{...brass,body:1,occ:0},{z:.554});
      m.disc(x,y,92,sky[0]);m.disc(x,y,86,sky[1]);m.disc(x,y,80,sky[0]);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        m.disc(x+Math.cos(a)*90,y+Math.sin(a)*88,i%6?2:4,bronze[3]);
      }
      for(const {x:lx,y:ly} of ORRERY_CONSOLES){
        surface(L.instrument,shapeRect(lx-14,ly-49,28,48),{...brass,occ:0},.553);
        m.rect(lx-17,ly-50,34,6,bronze[3]);
      }
      const b=L.catwalks.brush({z:.437,occ:149});
      for(const [x,y,w,h] of [[0,room.floor,room.width,65],...room.platforms]){
        surface(L.catwalks,shapeRect(x,y,w,h),block,.455);
        b.rect(x,y,w,3,frost[2]);b.rect(x,y+5,w,2,bronze[2]);
        for(let i=x+11;i<x+w-5;i+=24)b.rect(i,y+1,8,2,bronze[3]);
      }
      const near=L.foreground.brush({z:.259,occ:0});
      for(let x=34;x<room.width;x+=279){
        near.rect(x,402,8,room.height-402,stone[0]);
        near.line(x+5,404,x+92,420,stone[0],6);
        near.line(x+5,403,x+93,418,stone[2],2);
      }
    }},
  ]});
}

function drawOrrery(r,open,t,motion){
  const {x,y}=orrery, b=r.batch.style(orbitBody);
  b.circle(x,y,31,bronze[0]);b.circle(x,y,26,bronze[3]);b.circle(x,y,22,bronze[2]);
  const tilt=open===2?-.53:.53;
  // Three projecting rings share an axle. Orbital plane and joint remain fixed as the planets turn.
  for(let ring=0;ring<3;ring++){
    const ry=ring===0?80:23+ring*6, rx=91+ring*9, slope=ring===0?0:ring===1?tilt:-tilt;
    const point=a=>[Math.round(x+Math.cos(a)*rx),Math.round(y+Math.sin(a)*ry+slope*Math.cos(a)*rx)];
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24;
      b.line(...point(a),...point(a+Math.PI/24),ring===0?3:4,bronze[1+ring]);
    }
    const a=ring*2+(open&&motion?t*(.39+ring*.17):.42);
    const [px,py]=point(a);
    b.circle(px,py,ring===0?9:6,ring===0?frost[2]:bronze[4]);
    b.circle(px-1,py-2,ring===0?4:2,star[4]);
  }
  r.batch.style(pointGlow).circle(x,y,12,open?star[4]:bronze[4]);
  r.addLight({x,y,color:open?heavens:warmLamp,intensity:.86,radius:144,kind:'point'});
}

export function drawObservatory(r,game,viewWidth,motion){
  const {tick,camera,starTide,progress}=game;
  const visible=(x,pad=100)=>x>camera-pad&&x<camera+viewWidth+pad;
  if(visible(orrery.x,165))drawOrrery(r,starTide,tick/60,motion);
  const fx=r.fx.style({blend:'add',lit:false,z:.417});
  for(const [i,{x,width,top,bottom}] of STAR_TIDE_COLUMNS.entries()){
    const center=x+width/2;
    if(!visible(center,180))continue;
    const active=starTide===i+1;
    fx.line(x,bottom,x+width,bottom,2,active?star[4]:stone[3],.55);
    if(!active)continue;
    fx.rect(x,top,width,bottom-top,star[2],.085);
    fx.band(center,bottom,center,top,width*.54,width*.31,star[2],.24);
    for(const edge of [x,x+width-1]){
      for(let y=bottom-10;y>top;y-=20)fx.line(edge,y,edge,Math.max(top,y-9),1,star[3],.59);
    }
    for(let y=bottom-12;y>top;y-=37){
      fx.line(center-9,y,center,y-7,2,star[3],.65);
      fx.line(center,y-7,center+9,y,2,star[3],.65);
    }
    if(motion)for(let j=0;j<19;j++){
      const y=bottom-(tick*(.8+j%4*.21)+j*23)%(bottom-top);
      const xx=x+12+(j*29)%Math.floor(width-24);
      fx.line(xx,y,xx,y-4-j%5,1,star[4],.31+(j%5)*.11);
    }
    r.addLight({x:center,y:(top+bottom)/2,color:heavens,intensity:.62,radius:143,kind:'point'});
  }
  for(const [i,{x,y}] of ORRERY_CONSOLES.entries()){
    if(!visible(x))continue;
    const b=r.batch.style(consoleBody);
    b.circle(x,y-40,13,bronze[1]);b.circle(x,y-40,10,bronze[4]);b.circle(x,y-40,7,sky[0]);
    b.line(x-3,y-35,x+3,y-46,2,star[3]);
    b.style(pointGlow).circle(x,y-40,3,starTide===i+1?star[4]:bronze[3]);
    r.addLight({x,y:y-44,color:warmLamp,intensity:.55,radius:78,kind:'point'});
  }
  if(!progress.starChart&&visible(STAR_CHART.x)){
    const {x,y}=STAR_CHART;
    const b=r.batch.style(consoleBody);
    b.rect(x-13,y-11,26,11,bronze[2]);
    b.rect(x-11,y-34,21,16,sky[1]);b.rect(x-9,y-32,17,12,star[2]);
    for(let i=0;i<4;i++)b.style(pointGlow).rect(x-7+i*4,y-29+i%3*3,2,2,star[5]);
    fx.star(x+11,y-34,7,star[4],.77,1);
    r.addLight({x,y:y-27,color:heavens,intensity:.91,radius:66,kind:'point'});
  }
}
