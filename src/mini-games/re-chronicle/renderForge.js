import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { CANAL_HANDLE, CANAL_VALVE, KILN_HANDLE, KILN_VALVE, forgeHazards, heatState } from './forge';
import {
  FURNACE_WAVE_REACH, WARDEN_CORE, WARDEN_HAND, WARDEN_REMOTE, WARDEN_STAR, WARDEN_WHEEL,
  wardenWaveBand, wardenWaveFront,
} from './forgeWarden';
import { ROOMS } from './world';

const basalt=[0x221d32,0x342738,0x523447,0x755165,0xa07076];
const brick=[0x382331,0x543142,0x744351,0xa55b54,0xd08c6e];
const copper=[0x223746,0x34575e,0x507f7a,0x88afa0,0xbdd9ad];
const heat=[0x612a3a,0xa84642,0xe06747,0xfa9a51,0xffd08a,0xffecb5];
const cool=[0x223a53,0x355878,0x4d859c,0x8fc9cc,0xc9f3dd];
export const forgeRamps=[basalt,brick,copper,heat,cool];
const lavaLight=hexToLinear(0xff8252), valveLight=hexToLinear(0x93dfcd);
const metal={ramp:copper,body:2,pattern:patternOf('courses',{seed:191,cell:[17,7],relief:2}),light:{gloss:.53}};
const wall={ramp:basalt,body:2,pattern:patternOf('courses',{seed:262,cell:[31,12],relief:3}),light:{gloss:.25}};
const tile={ramp:brick,body:2,pattern:patternOf('courses',{seed:924,cell:[20,10],relief:3}),light:{gloss:.36}};
const lava={ramp:heat,body:2,pattern:patternOf('streaks',{seed:211,cell:[6,23],relief:3}),light:{gloss:.61}};
const apparatus=makeStyle({z:.411,occ:45,shade:'bevel'});
const rollerStyle=makeStyle({z:.370,occ:75,shade:'bevel'});
const flywheelStyle=makeStyle({z:.516,occ:12,shade:'bevel'});
const ventsLight=makeStyle({z:.348,occ:0,shade:'flat',emis:117});
const forgeLayers=[
  {name:'stone',z:.94,parallax:.20,occ:0},{name:'roofs',z:.81,parallax:.39,occ:0},
  {name:'arches',z:.69,parallax:.67,occ:0},{name:'pipes',z:.54,parallax:1,occ:0},
  {name:'walkway',z:.45,parallax:1,occ:190},{name:'near',z:.25,parallax:1.11,occ:0},
];
const rand=(a,b)=>((Math.imul(a+143,41263)^Math.imul(b+193,28387))>>>0)%997/997;

function pane(layer,x,y,w,h,material,z){
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:3}),material,{z});
}
function arch(x,y,w,h){
  return [[x,y+h],[x,y+33],[x+w*.11,y+14],[x+w*.36,y],[x+w*.64,y],
    [x+w*.88,y+15],[x+w,y+31],[x+w,y+h]];
}

export function buildForge(id,w,h){
  const room=ROOMS[id], workshop=id==='kiln', arena=id==='furnaceWarden';
  return bakeScene({seed:arena?8146:workshop?7812:7314,view:[w,h],size:[room.width+92,room.height],layers:forgeLayers,stages:[
    {name:'underground shelves and furnace houses',paint({layers:L}){
      const bg=L.stone.brush({z:.951,occ:0});
      bg.rect(0,0,bg.w,room.height,basalt[1]);
      for(let i=0;i<21;i++){
        const x=i*88-24,y=24+rand(i,71)*87, w=54+rand(i,96)*53;
        const shape=shapePoly([[x,0],[x+w,0],[x+w*.82,y*.56],[x+w*.49,y],[x+w*.23,y*.64],[x+w*.10,y*.79]]);
        paintSurface(L.stone,shape,formBevel(shape,{width:5}),{...wall,body:i%3,occ:0},{z:.949});
      }
      for(let i=0;i<17;i++){
        const x=i*106-20, y=76+rand(i,64)*104;
        bg.poly([[x,y+133],[x+28,y+65],[x+65,y+rand(i,18)*41],[x+115,y+33],[x+154,y+186],[x+154,room.height],[x,room.height]],basalt[i%3+1]);
      }
      const backs=L.roofs.brush({z:.815,occ:0});
      for(let i=0;i<14;i++){
        const x=i*128,y=122+rand(i,32)*103;
        backs.poly([[x,y+31],[x+10,y+9],[x+52,y],[x+105,y+9],[x+119,y+32],[x+119,335],[x,335]],brick[1]);
        backs.rect(x+20,y-37,14,55,basalt[1]);backs.rect(x+19,y-36,17,4,brick[2]);
        backs.rect(x,y+42,119,4,brick[3]);
        for(let n=0;n<5;n++)backs.rect(x+11+n*21,y+54,7,13,n%3===0?heat[3]:brick[2]);
      }
      const front=L.arches.brush({z:.688,occ:0});
      for(let x=-44;x<room.width+100;x+=172){
        const yy=workshop?144:179;
        const contour=arch(x,yy,138,151);
        front.poly(contour,basalt[0]);
        for(let j=1;j<contour.length;j++) front.line(...contour[j-1],...contour[j],brick[2],8);
        front.rect(x-5,yy+19,9,room.height-yy-18,brick[1]);
        for(let i=0;i<12;i++)front.rect(x-6,yy+23+i*12,12,2,brick[3]);
      }
      if(!workshop&&!arena){
        const x=627,y=117;
        for(const i of [0,1,2]){
          const xx=x+i*130, yy=y+i*38;
          const shape=shapePoly([[xx,yy],[xx+56,yy],[xx+76,yy+51],[xx+61,yy+87],[xx+15,yy+87],[xx+9,yy+47]]);
          paintSurface(L.arches,shape,formBevel(shape,{width:5}),{...lava,occ:0},{z:.682});
          front.brush({z:.677,occ:0});
          front.rect(xx+8,yy,44,3,heat[4]);
          for(let j=0;j<7;j++)front.line(xx+10+j*6,yy+8,xx+25+j*6,yy+61+(j%3)*4,heat[j%3+1],2);
          front.rect(xx+19,yy+83,47,4,heat[2]);
        }
      }
    }},
    {name:'intake pipes, roof tile and ground',paint({layers:L}){
      const p=L.pipes.brush({z:.532,occ:0});
      if(arena){
        const {x}=WARDEN_CORE;
        const furnace=shapeEllipse(x-147,95,294,244);
        paintSurface(L.pipes,furnace,formRound({of:'sphere',box:[x-147,95,294,244],bands:5,depth:0}),{...metal,occ:0},{z:.536});
        p.disc(x,214,95,basalt[1]);
        p.disc(x,214,82,brick[2]);
        p.disc(x,214,74,basalt[0]);
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8;
          p.disc(x+108*Math.cos(a),214+102*Math.sin(a),5,copper[3]);
        }
        for(const side of [-1,1]){
          pane(L.pipes,x+side*152-19,190,38,152,wall,.524);
          p.rect(x+side*152-18,209,36,4,copper[3]);
          p.rect(x+side*152-18,301,36,7,copper[2]);
        }
        for(const route of [
          [[WARDEN_HAND.x,WARDEN_HAND.y-15],[WARDEN_HAND.x,316],[x-111,316],[x-111,255]],
          [[WARDEN_STAR.x,WARDEN_STAR.y],[WARDEN_STAR.x,174],[x-62,174],[x-62,227]],
        ]){
          for(let i=1;i<route.length;i++){
            p.line(...route[i-1],...route[i],basalt[0],16);
            p.line(...route[i-1],...route[i],copper[2],10);
          }
          for(const [px,py] of route)p.disc(px,py,8,copper[2]);
        }
      }else{
        const handle=workshop?KILN_HANDLE:CANAL_HANDLE;
        pane(L.pipes,handle.x-27,handle.y-72,54,67,{...metal,occ:0},.536);
        p.rect(handle.x-8,handle.y-93,16,36,copper[1]);
        p.rect(handle.x-11,handle.y-93,22,4,copper[3]);
        p.rect(handle.x-91,handle.y-18,67,10,copper[2]);
        p.rect(handle.x+23,handle.y-19,48,11,copper[2]);
      }
      for(const {at:{x,y}} of room.passages){
        p.poly(arch(x-28,y-74,56,74),basalt[0]);
        p.rect(x-28,y-40,4,36,copper[2]);p.rect(x+24,y-40,4,36,brick[3]);
        p.rect(x-24,y-48,48,3,copper[3]);
      }
      const walk=L.walkway.brush({z:.443,occ:191});
      for(const [x,y,w,h] of [[0,room.floor,room.width,60],...room.platforms]){
        pane(L.walkway,x,y,w,h,y===room.floor?wall:tile,.455);
        walk.rect(x,y,w,3,brick[4]);walk.rect(x,y+5,w,3,basalt[1]);
        for(let i=x+10;i<x+w-6;i+=19)walk.rect(i,y+1,4,2,copper[3]);
      }
      for(const {area:[x,y,w,h]} of forgeHazards(id)){
        if(!workshop)continue;
        p.rect(x-4,y+h-5,w+8,12,metal.ramp[1]);
        for(let j=x+4;j<x+w-2;j+=7)p.rect(j,y+h-5,3,6,basalt[0]);
      }
      const near=L.near.brush({z:.252,occ:0});
      for(const x of [0,395,785,1153,1500]){
        near.poly([[x-12,0],[x+32,0],[x+29,32],[x+10,61],[x+1,86],[x-9,31]],basalt[0]);
        near.line(x+13,25,x+4,76,brick[1],2);
      }
    }},
  ]});
}

function drawValve(r,x,y,active){
  const b=r.batch.style(apparatus);
  b.circle(x,y-4,16,copper[1]);b.circle(x,y-4,13,cool[3]);b.circle(x,y-4,9,basalt[1]);
  const shift=active?Math.PI/3:0;
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2+shift;
    b.line(x,y-4,x+Math.cos(angle)*14,y-4+Math.sin(angle)*14,3,active?copper[4]:cool[4]);
  }
  b.circle(x,y-4,4,active?cool[4]:heat[5]);
  r.addLight({x,y:y-4,color:valveLight,intensity:active?.99:.70,radius:80,kind:'point'});
}

export function drawForge(r,game,viewWidth,motion){
  const {progress,tick,camera}=game;
  const workshop=progress.room==='kiln';
  const visible=(x,pad=98)=>x>camera-pad&&x<camera+viewWidth+pad;
  const fx=r.fx.style({blend:'add',lit:false,z:.43});
  for(const hazard of forgeHazards(progress.room)){
    const [x,y,w,h]=hazard.area, below=y+h;
    if(!visible(x+w/2,w/2+115))continue;
    const state=heatState(hazard,tick,progress.forgeValves);
    const cooled=state==='cold';
    const center=x+w/2;
    if(!workshop){
      const b=r.batch.style(apparatus);
      b.rect(x,y,w,h,cooled?basalt[0]:heat[1]);
      b.rect(x,y,w,3,cooled?copper[2]:heat[3]);
      for(let i=0;i<11;i++){
        const span=w-18, glide=motion?Math.floor(tick*.68)%span:0;
        const xx=x+3+(i*33+(cooled?-glide:glide)+span)%span;
        b.rect(xx,y+3+i%3*6,9+i%5,2,cooled?copper[i%2+1]:heat[i%3+2]);
      }
      if(!cooled)fx.band(x,below-9,x+w,below-9,5,10,heat[3],.34);
    }else if(state==='warning'){
      fx.rect(x,y,w,h,heat[1],.10);
      fx.line(x+3,y,x+3,below,2,heat[3],.55);
      fx.line(x+w-3,y,x+w-3,below,2,heat[3],.55);
      fx.star(center,below-10,8,heat[4],.82,1);
    }else if(state==='hot'){
      fx.rect(x,y,w,h,heat[2],.23);
      fx.band(center,below,center,y,w*.38,w*.27,heat[4],.68);
      fx.line(x,y,x+w,y,2,heat[5],.75);
    }else{
      fx.line(x,below-3,x+w,below-3,2,cooled?cool[3]:heat[3],.48);
    }
    if(cooled||state==='hot')r.addLight({x:center,y:below-9,color:cooled?valveLight:lavaLight,intensity:cooled?.69:1.05,radius:102,kind:'point'});
    if(motion&&(cooled||state==='hot')){
      for(let i=0;i<6;i++){
        const phase=(i*19+tick*(cooled?.61:1.7))%46;
        fx.rect(center+(i-3)*w/8+(cooled?phase*.18:-phase*.22),below-6-phase,3+i%3,2,cooled?cool[3]:heat[3],.26+(1-phase/46)*.45);
      }
    }
  }
  const handle=workshop?KILN_HANDLE:CANAL_HANDLE;
  if(visible(handle.x))drawValve(r,handle.x,handle.y,!!(progress.forgeValves&(workshop?KILN_VALVE:CANAL_VALVE)));
}

export function drawKilnRoller(r,enemy,tick,motion){
  const {x,y,face,hit,phase}=enemy, cy=y-22;
  const b=r.batch.style(rollerStyle);
  const hot=phase==='charge'||phase==='lunge', open=phase==='rest';
  for(const side of [-1,1])b.rect(x+side*15-6,y-7,13,7,basalt[0]);
  b.circle(x,cy,24,basalt[1]);b.circle(x,cy,22,hit>0?brick[4]:brick[2]);
  b.rect(x-face*15-5,cy-25,12,8,copper[1]);b.rect(x-face*15-6,cy-26,14,2,copper[3]);
  const rotation=phase==='lunge'&&motion?Math.floor(tick/2)*.32*face:0;
  for(let i=0;i<7;i++){
    const a=rotation+i*Math.PI*2/7;
    const px=x+Math.cos(a)*19, py=cy+Math.sin(a)*19;
    b.line(px,py,x+Math.cos(a)*13,cy+Math.sin(a)*13,3,copper[i%2+1]);
  }
  b.circle(x,cy,open?13:11,basalt[0]);
  if(!open&&phase!=='lunge'){
    for(const i of [-1,0,1]){
      b.rect(x+i*6-1,cy-4,2,7,hot?heat[4]:heat[2]);
    }
  }
  if(open||phase==='lunge')b.style(ventsLight).circle(x,cy,open?7:4,open?0xffe59d:heat[2]);
  b.style(ventsLight);
  b.rect(x+face*14-2,cy-5,5,3,hot?heat[5]:cool[3]);
  const fx=r.fx.style({blend:'add',lit:false,z:.329});
  if(hot)fx.band(x+face*23,y-9,x+face*103,y-9,4,12,heat[3],phase==='charge'?.31:.66);
  if(open)r.addLight({x,y:cy,color:lavaLight,intensity:.72,radius:67,kind:'point'});
}

export function drawFurnaceWarden(r,game,viewWidth,motion){
  const {warden,tick,camera,progress}=game;
  const {x,y}=WARDEN_CORE;
  const valves=warden?.valves??(progress.forgeWardenDefeated?WARDEN_WHEEL|WARDEN_REMOTE:0);
  const fx=r.fx.style({blend:'add',lit:false,z:.324});
  if(camera+viewWidth>WARDEN_HAND.x-50&&camera<WARDEN_STAR.x+50){
    drawValve(r,WARDEN_HAND.x,WARDEN_HAND.y-14,!!(valves&WARDEN_WHEEL));
    drawValve(r,WARDEN_STAR.x,WARDEN_STAR.y+4,!!(valves&WARDEN_REMOTE));
    if(valves&WARDEN_WHEEL){
      fx.line(WARDEN_HAND.x,316,x-111,316,3,cool[3],.65);
      fx.line(x-111,316,x-111,255,3,cool[3],.65);
    }
    if(valves&WARDEN_REMOTE){
      fx.line(WARDEN_STAR.x,174,WARDEN_STAR.x,WARDEN_STAR.y,3,cool[3],.65);
      fx.line(WARDEN_STAR.x,174,x-62,174,3,cool[3],.65);
    }
  }
  if(!warden||camera>x+540||camera+viewWidth<x-540)return;
  const {mode,age,phase,heat:temperature}=warden;
  const open=mode==='open', cold=open||mode==='venting', defeated=mode==='cleared';
  if(camera<x+145&&camera+viewWidth>x-145){
    const wheel=r.batch.style(flywheelStyle);
    const spin=motion&&!defeated?(tick*(cold?.010:.026)+phase*.25):0;
    const axisY=214;
    wheel.circle(x,axisY,71,cold?cool[1]:basalt[1]);
    wheel.circle(x,axisY,65,basalt[0]);
    for(let i=0;i<8;i++){
      const a=spin+i*Math.PI/4;
      const dx=Math.round(Math.cos(a)*62), dy=Math.round(Math.sin(a)*62);
      wheel.line(x,axisY,x+dx,axisY+dy,7,brick[1]);
      wheel.line(x,axisY-2,x+dx,axisY+dy-2,2,cold?copper[3]:brick[3]);
      wheel.circle(x+dx,axisY+dy,4,cold?cool[3]:brick[3]);
    }
    wheel.circle(x,axisY,19,basalt[0]);
    wheel.circle(x,axisY,14,cold?copper[3]:brick[3]);
    wheel.circle(x,axisY,6,cold?cool[4]:heat[3]);
    const b=r.batch.style(rollerStyle), pulse=motion?Math.floor(Math.sin(tick/12)*2):0;
    const spread=open?26:mode==='venting'?Math.floor(age*.50):0;
    const resting=defeated?Math.min(16,age>>2):0;
    for(const side of [-1,1]){
      const sx=x+side*(51+spread), sy=y-76+resting+pulse;
      b.line(x+side*103,209,sx,sy,16,basalt[0]);
      b.line(x+side*103,209,sx,sy,10,copper[2]);
      b.circle(sx,sy,36,basalt[0]);
      b.circle(sx,sy,33,warden.hit?brick[4]:brick[2]);
      for(let j=0;j<4;j++){
        b.line(sx-20+j*13,sy-19,sx-24+j*13,sy+17,3,brick[j===3?3:1]);
      }
      b.line(sx,sy+28,x+side*(33+spread),y+13,22,basalt[0]);
      b.line(sx,sy+28,x+side*(33+spread),y+13,13,brick[3]);
      b.rect(x+side*(40+spread)-14,y+14,28,11,copper[1]);
      b.rect(sx-19,sy-6,38,4,defeated?basalt[1]:cold?cool[3]:heat[3]);
    }
    b.circle(x,y,28,basalt[0]);b.circle(x,y,24,brick[2]);b.circle(x,y,19,copper[2]);
    if(open){
      b.style(ventsLight).circle(x,y,13,warden.hit?heat[5]:cool[3]);
      fx.star(x,y,18+pulse,cool[4],.85,1);
    }else{
      b.circle(x,y,17,basalt[1]);
      for(let i=-2;i<=2;i++)b.rect(x+i*6-1,y-9,3,18,defeated?copper[2]:cold?cool[3]:heat[3]);
    }
    if(phase===2&&!defeated){
      b.line(x+42,y-81,x+55,y-68,2,heat[3]);
      b.line(x+55,y-68,x+51,y-45,2,heat[3]);
      b.line(x-43,y-84,x-55,y-75,2,heat[3]);
    }
    if(!defeated){
      r.addLight({x,y:y-8,color:cold?valveLight:lavaLight,radius:cold?141:183,intensity:cold?.88:.49+temperature/100,kind:'point'});
      if(motion)for(let i=0;i<13;i++){
        const drift=(tick*(cold?.8:1.4)+i*13)%72;
        fx.rect(x+(i-6)*9+drift*.27,y-11-drift,3,2,cold?cool[3]:heat[4],(1-drift/72)*.65);
      }
    }
  }
  const [top,bottom]=wardenWaveBand(warden);
  if(mode==='heat'&&warden.timer<59){
    const strength=.08+(1-warden.timer/59)*.22;
    fx.rect(x-FURNACE_WAVE_REACH,top,FURNACE_WAVE_REACH*2,bottom-top,heat[2],strength);
    for(let p=x-FURNACE_WAVE_REACH;p<x+FURNACE_WAVE_REACH;p+=27)
      fx.line(p,top,p+11,top,2,heat[4],strength+.22);
  }else if(mode==='sweep'){
    const front=wardenWaveFront(warden);
    for(const side of [-1,1]){
      const at=x+side*front;
      fx.band(at,top,at,bottom,11,19,heat[3],.81);
      fx.line(at,top,at,bottom,3,heat[5],.92);
      r.addLight({x:at,y:(top+bottom)/2,color:lavaLight,intensity:.81,radius:83,kind:'point'});
    }
  }
}
