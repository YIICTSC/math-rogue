import {
  bakeScene, formBevel, formRound, hexToLinear, makeStyle, paintSurface, patternOf, shapeEllipse, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS, VAULT_HIGH_WATER, VAULT_LOW_WATER, VAULT_WATER_LEFT, VAULT_WATER_RIGHT } from './world';
import { BELL_WAVE_REACH, BELL_X, bellCoreY, bellWaveBand, bellWaveFront } from './tidalBoss';

const deep=[0x151c37,0x20283f,0x243f56,0x345d6a,0x4d8a98,0xa2d9d7];
const copper=[0x302d3d,0x3e4d53,0x537371,0x76a086,0xa9b58f,0xd0d0a2];
const stone=[0x262c45,0x454654,0x606065,0x848779,0xa8ac96,0xd6cdb2];
const brass=[0x3f303a,0x725951,0x9c775e,0xcd9d6c,0xffca82];
const jade=[0x19475b,0x296878,0x52a7a7,0x87d9cf,0xe6fff0];
export const vaultRamps=[deep,copper,stone,brass,jade];
const rib={ramp:stone,body:3,pattern:patternOf('courses',{cell:[32,16],seed:177,relief:3}),light:{gloss:.25}};
const slate={ramp:copper,body:2,pattern:patternOf('courses',{cell:[20,11],seed:199,relief:3}),light:{gloss:.47}};
const bellMaterial={ramp:copper,body:2,pattern:patternOf('grain',{seed:643,scale:6}),light:{gloss:.61}};
const vaultLayers=[
  {name:'fog',z:.95,parallax:.16,occ:0},{name:'recess',z:.86,parallax:.38,occ:0},
  {name:'masonry',z:.72,parallax:.74,occ:0},{name:'fixtures',z:.56,parallax:1,occ:0},
  {name:'walkway',z:.45,parallax:1,occ:192},{name:'foreground',z:.23,parallax:1.10,occ:0},
];
const waterLight=hexToLinear(0x77d6cb), dryLight=hexToLinear(0xffc17e), coreLight=hexToLinear(0xe0ffcb);
const shell=makeStyle({z:.375,occ:96,shade:'bevel'});
const rim=makeStyle({z:.363,occ:0,shade:'bevel'});
const coreStyle=makeStyle({z:.354,occ:0,shade:'bevel',emis:108});
const hatchLights=[[141,412],[285,416],[472,363],[698,260],[778,361],[1083,355],[1210,257],[1362,407]];

function plane(layer,x,y,w,h,material,z){
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:4}),material,{z});
}
function profile(x,y,w,h){
  return [[x,y+h],[x,y+55],[x+w*.08,y+29],[x+w*.23,y+9],[x+w*.48,y],
    [x+w*.70,y+8],[x+w*.91,y+28],[x+w,y+54],[x+w,y+h]];
}

export function buildTidalVault(w,h){
  const room=ROOMS.tidalVault;
  return bakeScene({seed:6681,view:[w,h],size:[room.width+105,room.height],layers:vaultLayers,stages:[
    {name:'high vault and old tide marks',paint({layers:L}){
      const sky=L.fog.brush({z:.954,occ:0});
      sky.rect(0,0,sky.w,room.height,deep[2]);
      for(let j=0;j<6;j++)sky.rect(0,111+j*44,sky.w,room.height-111-j*44,deep[j>3?0:1]);
      const walls=L.recess.brush({z:.848,occ:0});
      for(let x=-2;x<walls.w;x+=200){
        walls.poly(profile(x,82+(x%3)*21,170,339),deep[1]);
        walls.rect(x+24,227,18,221,deep[2]);walls.rect(x+138,227,18,221,deep[2]);
        walls.rect(x-2,447,199,11,deep[3]);
      }
      const stones=L.masonry.brush({z:.726,occ:0});
      for(const [x,w] of [[91,95],[334,62],[573,94],[836,72],[1091,68],[1298,100]]){
        plane(L.masonry,x,122,w,385,{...rib,body:2,occ:0},.739);
        stones.rect(x-6,137,w+12,6,stone[4]);
        [[160,1],[299,2],[383,3],[450,1]].forEach(([y,i])=>stones.rect(x+3,y,w-6,3,copper[i]));
      }
      for(const [x,y,w] of [[180,172,155],[418,143,153],[691,138,150],[962,136,132],[1178,160,165]]){
        stones.poly(profile(x,y,w,251),deep[0]);
        const contour=profile(x,y,w,251);
        for(let i=1;i<contour.length;i++)stones.line(...contour[i-1],...contour[i],stone[3],8);
        for(let j=1;j<7;j++)stones.line(x+6+j*w/8,y+52,x+6+j*w/8,y+226,deep[2],2);
        stones.rect(x+2,y+232,w-4,6,stone[2]);
      }
    }},
    {name:'bell supports, lantern niches and collision surfaces',paint({layers:L}){
      const fixtures=L.fixtures.brush({z:.551,occ:0});
      const ring=shapeEllipse(BELL_X,206,103,97);
      paintSurface(L.fixtures,ring,formRound({of:'sphere',box:[BELL_X-103,109,206,194],bands:5,depth:0}),bellMaterial,{z:.554});
      const well=L.fixtures.brush({z:.540,occ:0});
      well.disc(BELL_X,206,84,deep[0]);
      well.disc(BELL_X,206,76,deep[1]);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        const x=BELL_X+Math.cos(a)*91,y=206+Math.sin(a)*88;
        well.disc(x,y,3,i%2?copper[1]:brass[2]);
      }
      for(const x of [BELL_X-19,BELL_X+26])well.rect(x,135,4,143,copper[1]);
      fixtures.brush({z:.531,occ:0});
      fixtures.rect(BELL_X-126,109,252,13,brass[1]);
      fixtures.rect(BELL_X-115,115,230,4,brass[3]);
      for(const x of [BELL_X-59,BELL_X+59]){
        fixtures.rect(x,103,5,216,brass[0]);
        for(let y=105;y<318;y+=10)fixtures.rect(x-1,y,7,4,brass[2]);
      }
      for(const [x,y] of hatchLights){
        fixtures.poly(profile(x-15,y-26,30,35),deep[0]);
        fixtures.rect(x-9,y+5,18,5,brass[2]);
        fixtures.rect(x-3,y-8,6,17,brass[3]);
      }
      // The annex return is drawn dynamically only after discovery; do not bake its silhouette.
      for(const {at:{x,y}} of room.passages.filter(p=>p.link!=='oreWeirReturn')){
        fixtures.poly(profile(x-31,y-79,62,78),deep[0]);
        fixtures.line(x-29,y-25,x-29,y,stone[4],5);
        fixtures.line(x+29,y-25,x+29,y,stone[3],5);
        fixtures.line(x-26,y-45,x+26,y-45,brass[3],2);
      }
      const f=L.walkway.brush({z:.444,occ:187});
      for(const [x,y,w,h] of [[0,room.floor,room.width,60],...room.platforms]){
        plane(L.walkway,x,y,w,h,y===room.floor?rib:slate,.453);
        f.rect(x,y,w,3,stone[5]);f.rect(x,y+5,w,3,copper[1]);
        for(let j=x+9;j<x+w-4;j+=14)f.rect(j,y+1,4,2,copper[3]);
      }
      const front=L.foreground.brush({z:.232,occ:0});
      for(const [x,y] of [[23,417],[557,498],[807,510],[1164,507],[1394,454]]){
        front.poly([[x-18,540],[x-5,y+29],[x+6,y],[x+23,y+12],[x+27,540]],deep[0]);
        front.line(x-5,y+30,x+8,y+1,deep[3],3);
      }
    }},
  ]});
}

function drawBell(r,bell,tick,motion){
  if(bell.mode==='cleared'&&bell.age>30)return;
  const x=BELL_X, y=bellCoreY(bell), exposed=bell.mode==='open', cracked=bell.phase===2;
  const spread=exposed?19:0;
  const b=r.batch.style(shell);
  for(const side of [-1,1]){
    const sx=x+side*spread;
    b.line(sx+side*23,y-58,sx+side*44,y-91,9,copper[1]);
    b.line(sx+side*44,y-91,sx+side*73,y-76,8,copper[3]);
    b.poly([[sx+side*18,y-33],[sx+side*43,y-62],[sx+side*74,y-69],[sx+side*104,y-53],
      [sx+side*119,y-29],[sx+side*108,y-9],[sx+side*66,y-15],[sx+side*26,y-6]],cracked?stone[2]:stone[4]);
    for(let i=0;i<5;i++){
      b.line(sx+side*(34+i*12),y-29,sx+side*(61+i*8),y-61+i*4,2,copper[i%2+1]);
    }
    b.line(sx+side*86,y-18,sx+side*105,y+18,11,copper[2]);
    b.line(sx+side*105,y+18,sx+side*92,y+33,7,stone[3]);
  }
  b.poly([[x-40,y-49],[x+41,y-49],[x+45,y-23],[x+62,y+26],[x+72,y+50],[x-72,y+50],[x-60,y+25],[x-44,y-22]],copper[cracked?2:3]);
  b.rect(x-55,y+21,110,4,brass[2]);b.rect(x-66,y+43,132,6,brass[3]);
  for(let i=0;i<6;i++)b.line(x-44+i*15,y-15,x-58+i*21,y+39,2,copper[1]);
  b.style(rim).circle(x,y,29,brass[1]);b.circle(x,y,25,brass[3]);b.circle(x,y,20,deep[0]);
  if(cracked)b.line(x+11,y-43,x+20,y-25,3,deep[0]);
  const fx=r.fx.style({blend:'add',lit:false,z:.328});
  if(exposed||bell.mode==='cleared'){
    b.style(coreStyle).circle(x,y,12,bell.hit>0?0xfff2c7:jade[4]);
    fx.ring(x,y,16,2,jade[4],.67);
    fx.glow(x,y,47,jade[4],.44);
    r.addLight({x,y,color:coreLight,intensity:1.29,radius:125,kind:'point'});
  }else{
    b.style(rim).rect(x-18,y-7,36,14,copper[2]);
    b.line(x-17,y-5,x+17,y-5,2,brass[3]);
    if(bell.mode==='charge'){
      const strength=motion?.42+Math.sin(tick*.15)*.10:.47;
      fx.glow(x,y,31,brass[4],strength);
    }
  }
}

function drawBellWave(r,bell){
  if(bell.mode!=='charge'&&bell.mode!=='wave')return;
  const [top,bottom]=bellWaveBand(bell);
  const fx=r.fx.style({blend:'add',lit:false,z:.331});
  const height=bottom-top, cy=(top+bottom)/2;
  if(bell.mode==='charge'){
    fx.rect(BELL_X-BELL_WAVE_REACH,top,BELL_WAVE_REACH*2,height,0xf28e65,.10);
    fx.line(BELL_X-BELL_WAVE_REACH,cy,BELL_X+BELL_WAVE_REACH,cy,2,0xffbc85,.55);
    return;
  }
  const front=bellWaveFront(bell);
  for(const side of [-1,1]){
    const x=BELL_X+front*side;
    fx.band(x-side*39,cy,x,cy,height*.29,height,0xf58c71,.86);
    fx.line(x,top+3,x, bottom-3,2,0xffd6a2,1);
    fx.star(x,cy,8,0xffc491,.72,1);
  }
}

export function drawTidalVault(r,game,viewWidth,viewHeight,motion){
  const {bell,camera,cameraY,tick}=game;
  const water=bell?.water??VAULT_LOW_WATER;
  const flooded=(VAULT_LOW_WATER-water)/(VAULT_LOW_WATER-VAULT_HIGH_WATER);
  const within=(x,y,range=82)=>x>camera-range&&x<camera+viewWidth+range&&y>cameraY-range&&y<cameraY+viewHeight+range;
  const fx=r.fx.style({blend:'add',lit:false,z:.54});
  for(const [x,y] of hatchLights){
    if(!within(x,y))continue;
    const submerged=y>=water&&x>VAULT_WATER_LEFT&&x<VAULT_WATER_RIGHT;
    r.addLight({x,y:y+6,color:submerged?waterLight:dryLight,intensity:submerged?.94:.73,radius:108,kind:'point'});
    fx.glow(x,y,23,submerged?jade[3]:brass[4],.26);
  }
  const left=Math.max(camera-1,VAULT_WATER_LEFT), right=Math.min(camera+viewWidth+1,VAULT_WATER_RIGHT);
  if(right>left&&cameraY+viewHeight>water){
    const y=Math.max(cameraY,water);
    const sheet=r.fx.style({blend:'add',lit:false,z:.317});
    sheet.rect(left,y,right-left,Math.min(cameraY+viewHeight,480)-y,jade[1],.16+flooded*.19);
    if(water>cameraY-6)sheet.line(left,water,right,water,2,jade[3],.75);
    if(motion)for(let n=0;n<17;n++){
      const at=VAULT_WATER_LEFT+(n*73+Math.floor(tick/3)*2)%(VAULT_WATER_RIGHT-VAULT_WATER_LEFT);
      if(at>=left&&at<=right)sheet.rect(at,water+Math.floor(Math.sin(n*.5+tick*.11)*3),7+n%4,1,jade[4],.52);
    }
  }
  if(bell){
    if(within(BELL_X,bellCoreY(bell),152))drawBell(r,bell,tick,motion);
    drawBellWave(r,bell);
  }
}
