import {
  bakeScene, formBevel, formPlane, hexToLinear, makeStyle, paintSurface, patternOf, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { PRISM_WAVE_REACH, PRISM_WAVE_ZONES, PRISM_X, waveDistance } from './boss';
import { PRISM_GATE, ROOMS, canUsePassage } from './world';

const shale=[0x0a1127,0x141d38,0x222d51,0x35476f,0x566888,0x8399ad];
const crystal=[0x142d4d,0x235474,0x398597,0x69bfcb,0xa6f4eb,0xe4feee];
const amethyst=[0x211b3c,0x3b2e5b,0x674d89,0x9a78b0,0xcfa9dd,0xeed0e4];
const bark=[0x241a2b,0x382539,0x614155,0x865b61,0xb58270,0xe3b58f];
const leaf=[0x172c35,0x29434b,0x406664,0x629280,0xa1bc92];
export const deepRamps=[shale,crystal,amethyst,bark,leaf];
const stone={ramp:shale,body:3,occ:205,pattern:patternOf('courses',{cell:[19,9],seed:47,relief:3}),light:{gloss:.38}};
const cliff={ramp:shale,body:2,occ:0,pattern:patternOf('grain',{seed:735,step:-1}),light:{gloss:.18}};
const wood={ramp:bark,body:3,occ:195,pattern:patternOf('boards',{cell:[22,8],seed:19}),light:{gloss:.24}};
const pool={ramp:crystal,body:1,pattern:patternOf('streaks',{cell:[23,4],seed:76}),light:{receive:.35,gloss:.65,reflect:.25}};
const layers=[
  {name:'depth',z:.92,parallax:.24,occ:0},{name:'arches',z:.80,parallax:.45,occ:0},
  {name:'walls',z:.68,parallax:.72,occ:0},{name:'fixtures',z:.54,parallax:1,occ:0},
  {name:'play',z:.45,parallax:1,occ:195},{name:'pool',z:.30,parallax:1.04,occ:0},
  {name:'near',z:.25,parallax:1.10,occ:0},
];
const crystalLights=[176,346,563,734,985,1180,1405];
const treeLights=[94,302,505,683,907];
const cool=hexToLinear(0x73e5ef), warm=hexToLinear(0xffcc90), violet=hexToLinear(0xbf8bde);
const sample=(x,y)=>((Math.imul(x+519,25913)^Math.imul(y+103,42767))>>>0)%823/823;

function solid(layer,x,y,w,h,material,z=.45) {
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:3}),material,{z});
}

function shard(layer,x,y,w,h,colors,tilt) {
  const left=x-w/2, right=x+w/2, peak=x+tilt*w*.28, top=y-h;
  layer.poly([[left,y],[left+2,top+12],[peak,top],[right,top+Math.min(h/2,16)],[right,y]],colors[2]);
  layer.tri(left,y,peak,top,x+2,y,colors[3]);
  layer.tri(peak,top,right,top+Math.min(h/2,16),x+2,y,colors[1]);
  layer.line(left+1,top+12,peak,top,colors[4],1);
  layer.line(peak,top+3,x+1,y-6,colors[4],1);
}
function grove(layer,x,y,h,w) {
  const trunk=[[x-w*.35,340],[x-8,y+65],[x+w*.16,y+11],[x+w*.50,y-h]];
  layer.strip(trunk,t=>w*(.84-t*.38),bark[1]);
  for(let bit=0;bit<7;bit++){
    const d=(bit-3)*w*.12;
    layer.strip(trunk.map(([cx,cy],i)=>[cx+d+Math.sin(i+bit)*6,cy+2]),t=>3+t*3,bark[bit%3+2]);
  }
  for(const direction of [-1,1]){
    const start=[x+w*.11,y+24];
    const limbs=[start,[x+direction*64,y-5],[x+direction*106,y-40],[x+direction*154,y-57]];
    layer.strip(limbs,t=>w*(1-t*.91)*.25,bark[1]);
    layer.strip(limbs.map(([cx,cy])=>[cx,cy-4]),t=>3*(1-t)+1,bark[3]);
    for(let j=0;j<6;j++){
      const lx=x+direction*(103+j*12),ly=y-55+j%3*9;
      layer.ellipse(lx,ly,24+j%3*6,8,leaf[j%3]);
      layer.ellipse(lx-7,ly-3,14,4,amethyst[(j+1)%3+1]);
    }
  }
}

export function buildDeepWorld(id, viewWidth, height) {
  const room=ROOMS[id], tree=id==='tree', width=room.width, lights=tree?treeLights:crystalLights;
  return bakeScene({ seed:tree?3377:5628,view:[viewWidth,height],size:[width+82,height],layers,stages:[
    {name:'distant galleries',paint({layers:L}){
      const sky=L.depth.brush({z:.94,occ:0});
      for(let y=0;y<height;y++)sky.rect(0,y,sky.w,1,(tree?amethyst:shale)[Math.min(3,Math.floor(y/88))]);
      const far=L.arches.brush({z:.80,occ:0});
      for(let j=0;j<18;j++){
        const x=j*116, shoulder=97+Math.round(sample(j,4)*61);
        far.rect(x-9,shoulder,19,143,(tree?bark:shale)[1]);
        for(let i=0;i<9;i++){
          const a=(i/8)*Math.PI,b=(i+1)/8*Math.PI;
          far.line(x+53+Math.cos(a)*55,shoulder-Math.sin(a)*41,x+53+Math.cos(b)*55,shoulder-Math.sin(b)*41,(tree?bark:shale)[2],10);
        }
        far.rect(x-9,shoulder+31,19,2,(tree?bark:shale)[3]);
      }
    }},
    {name:tree?'ribbed trunks and vaulted roots':'broken basalt and mineral veins',paint({layers:L}){
      const rocks=L.walls.brush({z:.69,occ:0});
      if(tree){
        grove(rocks,253,110,186,96);
        grove(rocks,727,97,156,135);
        grove(rocks,1130,113,171,90);
        for(let x=46;x<rocks.w;x+=44){
          const y=243+sample(x,2)*36;
          rocks.line(x,y,x+39,y+4,bark[2],5);
          rocks.line(x+9,y+5,x+1,y+34,leaf[2],2);
        }
      }else{
        for(let j=0;j<26;j++){
          const x=j*66, tip=90+sample(j,3)*92, stop=172+sample(j,6)*89;
          const face=shapePoly([[x-27,0],[x+37,0],[x+52,38],[x+23,tip],[x+7,tip+11],[x-13,tip-27]]);
          paintSurface(rocks,face,formBevel(face,{width:7}),{...cliff,body:j%3?2:3},{z:.69});
          rocks.tri(x+37,0,x+23,tip,x+47,35,shale[j%4?2:3]);
          for(let n=0;n<5;n++){
            const start=30+n*19, ridge=x+26+n%3*3;
            if(start<tip-8){
              rocks.line(ridge,start,x+10,start+13+n%3,shale[n%2?3:4],1);
              rocks.line(x+10,start+16,x-2+n*2,start+10,shale[1],2);
            }
          }
          rocks.poly([[x-22,309],[x-14,stop+8],[x+3,stop],[x+18,stop+28],[x+32,315]],shale[1]);
          for(let n=0;n<5;n++){
            const sy=48+sample(j,n+20)*176,sx=x+sample(j,n+11)*35-21;
            rocks.line(sx,sy,sx+6+n*3,sy+4,shale[n%2+2],1+n%2);
          }
        }
      }
      const props=L.fixtures.brush({z:.52,occ:0});
      for(const x of lights){
        const y=288-(Math.floor(x/69)%3)*28, tint=tree?amethyst:x%3?crystal:amethyst;
        shard(props,x,y,18,32,tint,1);
        shard(props,x-13,y+2,12,20,tint,-1);
        shard(props,x+12,y+3,10,15,tint,1);
        props.line(x-16,y+3,x+16,y+3,shale[3],2);
      }
      for(const { at:{x,y} } of room.passages){
        props.poly([[x-32,y],[x-32,y-62],[x-20,y-76],[x+22,y-76],[x+32,y-62],[x+32,y]],tree?bark[3]:shale[4]);
        props.poly([[x-23,y],[x-23,y-57],[x-16,y-67],[x+15,y-67],[x+23,y-57],[x+23,y]],tree?bark[0]:shale[0]);
        for(let row=0;row<4;row++)props.rect(x-31,y-17-row*12,7,2,tree?bark[4]:shale[5]);
      }
    }},
    {name:'traversal edges and lake',paint({layers:L}){
      const play=L.play;
      for(const [x,y,w,h] of [[0,room.floor,width,24],...room.platforms,...(room.oneWayPlatforms??[])]){
        solid(play,x,y,w,h,tree?wood:stone);
        play.brush({z:.437,occ:185}).rect(x,y,w,2,tree?bark[5]:shale[5]);
        play.rect(x,y+2,w,2,tree?bark[3]:shale[3]);
        for(let i=x+13;i<x+w-8;i+=17){
          play.line(i,y+4,i+3,Math.min(y+h-2,y+18),tree?bark[1]:shale[2],1+i%2);
          play.rect(i+3,y+4,5,1,tree?leaf[2]:shale[4]);
        }
      }
      if(tree)for(const [x,y,w,h] of room.climbWalls??[]){
        solid(play,x,y,w,h,wood,.449);
        play.brush({z:.441,occ:190}).line(x+6,y+5,x+10,y+h-2,bark[4],2);
        play.line(x+w-7,y+4,x+w-10,y+h-8,bark[2],2);
      }
      const water=L.pool;
      paintSurface(water,shapeRect(0,326,water.w,height-326),
        formPlane({origin:[0,height],horizon:311,pitch:48}),pool,{z:.304});
      water.brush({z:.301,occ:0}).rect(0,325,water.w,1,crystal[2]);
      const near=L.near.brush({z:.25,occ:0});
      for(let i=0;i<16;i++){
        const x=i*91,y=334+sample(i,4)*21;
        near.poly([[x-21,height],[x+2,y+7],[x+18,y],[x+46,y+10],[x+56,height]],tree?bark[0]:shale[0]);
        near.line(x+2,y+7,x+18,y,(tree?bark:shale)[3],2);
      }
    }},
  ]});
}

const gobo=makeStyle({z:.425,occ:160,emis:0,shade:'bevel'});
const prismSolid=makeStyle({z:.365,occ:83,emis:5,shade:'bevel'});
const prismCore=makeStyle({z:.341,occ:0,emis:145,shade:'bevel'});
function drawPrism(r, p, time, motion) {
  const x=PRISM_X;
  const open=p.mode==='open', active=p.mode!=='dormant', damage=p.hit>3;
  const centerY=257+(motion?Math.round(Math.sin(time*5)*4):0);
  const shell=p.phase===2?amethyst:crystal;
  const b=r.batch.style(prismSolid);
  for(const side of [-1,1]){
    const spread=motion?Math.round(Math.cos(time*5)*5):0;
    const wing=x+side*(p.phase===2 ? 84+spread:72+spread);
    b.tri(x+side*17,235,x+side*36,centerY-63,wing,centerY-47,shell[3]);
    b.tri(wing,centerY-47,x+side*38,centerY-16,x+side*15,centerY-15,shell[2]);
    b.line(x+side*18,centerY-24,wing,centerY-47,2,shell[4]);
    b.line(x+side*24,centerY-38,x+side*39,centerY-16,2,bark[3]);
    b.tri(wing-side*4,centerY-41,wing-side*31,centerY-34,wing-side*13,centerY-22,shell[0]);
    b.tri(wing-side*3,centerY-48,wing+side*9,centerY-56,wing-side*1,centerY-43,shell[3]);
    b.tri(wing-side*22,centerY-40,wing-side*12,centerY-31,wing-side*22,centerY-24,shell[4]);
    b.line(x+side*35,centerY-56,x+side*28,centerY-34,2,shell[1]);
    b.line(x+side*27,centerY-44,x+side*55,centerY-44,1,shell[4]);
  }
  b.tri(x-39,centerY-17,x,centerY-73,x+39,centerY-17,shell[2]);
  b.tri(x-34,centerY-13,x+36,centerY-13,x,centerY+27,shell[1]);
  b.tri(x-37,centerY-17,x,centerY-69,x-7,centerY-18,shell[3]);
  b.tri(x+2,centerY-65,x+28,centerY-26,x+8,centerY-31,shell[4]);
  b.line(x+1,centerY-53,x-9,centerY-24,1,shell[4]);
  b.line(x-34,centerY-13,x,centerY-68,5,bark[3]);
  b.line(x+34,centerY-13,x,centerY-68,5,bark[2]);
  b.line(x-27,centerY-18,x+25,centerY-18,3,bark[4]);
  const c=open?0xfff1a1:p.phase===2?0xf5a1b2:0x94e6fa;
  b.style(prismCore).tri(x-15,centerY-1,x,centerY-13,x+15,centerY-1,damage?0xfff9e9:c);
  b.tri(x-15,centerY-1,x,centerY+12,x+15,centerY-1,damage?0xf0d3a9:c);
  r.addLight({x,y:centerY-12,color:open?warm:p.phase===2?violet:cool,intensity:open?1.7:1.05,radius:128,kind:'point'});
  if(!active)return;
  const fx=r.fx.style({blend:'add',lit:false,z:.33});
  if(open)fx.star(x,centerY-1,13,0xffe49b,.85,2);
  else if(p.mode==='charge'){
    const [top,bottom]=PRISM_WAVE_ZONES[p.wave];
    const alpha=motion?.32+(1+Math.sin(time*17))*.15:.60;
    const y=p.wave==='high'?bottom-2:top+1;
    const tint=p.wave==='high'?0xf197d4:0xff797a;
    for(let sx=x-PRISM_WAVE_REACH;sx<x+PRISM_WAVE_REACH;sx+=21)fx.rect(sx,y,12,2,tint,alpha);
    fx.rect(x-PRISM_WAVE_REACH,top,PRISM_WAVE_REACH*2,bottom-top,tint,alpha*.09);
    fx.ring(x,centerY-6,33,2,0xf87ea3,alpha,.86);
  }else if(p.mode==='sweep'){
    const [top,bottom]=PRISM_WAVE_ZONES[p.wave], reach=waveDistance(p);
    const y=p.wave==='high'?bottom-11:bottom-7;
    for(const dir of [-1,1]){
      const px=x+reach*dir;
      fx.tri(px-dir*25,bottom,px+dir*10,y,px-dir*6,top,0xff648d,.71);
      fx.line(px-dir*6,top,px+dir*8,y,2,0xffd6a5,.61);
    }
  }else if(p.mode==='fracture'){
    fx.ring(x,centerY-11,37+p.age,3,0xffa7bd,.63,.8);
    if(motion)for(let j=0;j<13;j++){
      const a=j*2.53, dist=30+p.age*(.7+sample(j,8)*1.1);
      fx.star(x+Math.cos(a)*dist,centerY-18+Math.sin(a)*dist,3,shell[4],.62,1);
    }
  }
}

export function drawDeepWorld(r,game,w,motion){
  const {progress,tick,camera,prism}=game, tree=progress.room==='tree', t=tick/60;
  const lights=tree?treeLights:crystalLights;
  const fx=r.fx.style({blend:'add',lit:false,z:.51});
  for(const x of lights){
    if(x<camera-110||x>camera+w+110)continue;
    const y=288-(Math.floor(x/69)%3)*28;
    r.addLight({x,y:y-24,color:tree?warm:cool,intensity:tree?.76:.93,radius:118,kind:'point'});
    fx.glow(x,y-21,24,tree?0xffc783:0x6edcf5,.19);
    if(motion)for(let i=0;i<7;i++){
      const shade=.08+(1+Math.sin(i+x+t*3))*.065;
      fx.style({z:.29}).rect(x+(i%3-1)*3,328+i*4,4+i%3*4,1,tree?0xffc789:0x87e9ef,shade);
    }
  }
  const [gx,gy,gw,gh]=PRISM_GATE;
  if(!tree){
    const b=r.batch.style(gobo);
    b.rect(gx-5,gy-2,gw+10,11,shale[3]);
    if(!progress.prismDefeated){
      b.rect(gx,gy,gw,gh,shale[2]);
      for(let n=0;n<gh/18-1;n++)b.line(gx+4,gy+n*18+6,gx+gw-4,gy+n*18+13,2,amethyst[3]);
    }
    if(prism&&PRISM_X>camera-138&&PRISM_X<camera+w+138)drawPrism(r,prism,t,motion);
  }
  for(const p of ROOMS[progress.room].passages){
    if(!canUsePassage(progress,p))continue;
    fx.style({z:.49}).glow(p.at.x,p.at.y-37,28,tree?0xffd1a0:0x9de5df,.27);
  }
  if(tree && motion){
    fx.style({z:.50}).band(630,5,800,278,24,71,0xffd7a3,.13);
    fx.band(733,38,587,288,12,41,0xffc991,.10);
  }
}
