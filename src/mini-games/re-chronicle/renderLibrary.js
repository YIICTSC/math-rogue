import {isSpineRoute} from './backstageSpineRegistry';
import {
  bakeScene, formBevel, hexToLinear, makeStyle, paintSurface, patternOf, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { LIBRARY_ARCHIVE, ROOMS, WALL_KICK_MEMORY } from './world';

const indigo=[0x111225,0x1d1e39,0x2a2b4e,0x42406b,0x625a82,0x89809b];
const oak=[0x291d2b,0x422b38,0x593645,0x87594f,0xb57a5c,0xdda37b];
const bronze=[0x352939,0x63434b,0xa16a57,0xda9d63,0xffcd81,0xffebac];
const glass=[0x214052,0x306472,0x479197,0x76c2ba,0xadf0d2];
const paper=[0x654e5b,0xa47c70,0xe5bb95,0xffe4ae];
export const libraryRamps=[indigo,oak,bronze,glass,paper];
const layers=[
  {name:'sky',z:.91,parallax:.19,occ:0},{name:'vault',z:.79,parallax:.49,occ:0},
  {name:'stacks',z:.66,parallax:.75,occ:0},{name:'props',z:.55,parallax:1,occ:0},
  {name:'walk',z:.45,parallax:1,occ:200},{name:'near',z:.24,parallax:1.10,occ:0},
];
const plank={ramp:oak,body:3,occ:195,pattern:patternOf('boards',{seed:753,cell:[22,10],relief:3}),light:{gloss:.25}};
const bricks={ramp:indigo,body:3,occ:205,pattern:patternOf('courses',{seed:419,cell:[18,11],relief:3}),light:{gloss:.23}};
const rail={ramp:bronze,body:2,occ:80,light:{gloss:.56}};
const greenLight=hexToLinear(0x7af2cc), goldLight=hexToLinear(0xffba6a);
const lightStyle=makeStyle({z:.47,occ:0,emis:78,shade:'bevel'});
const wallStyle=makeStyle({z:.435,occ:0,emis:40,shade:'flat'});
const lamps=[{x:173,y:549},{x:414,y:545},{x:542,y:509},{x:744,y:414},{x:803,y:292},{x:981,y:175},{x:1139,y:173}];
const variation=(x,y)=>((Math.imul(x+617,29123)^Math.imul(y+43,75619))>>>0)%997/997;

function surface(layer,x,y,w,h,material,z) {
  const shape=shapeRect(x,y,w,h);
  paintSurface(layer,shape,formBevel(shape,{width:3}),material,{z});
}

function bookcase(layer,x,y,w,h,seed,depth) {
  surface(layer,x,y,w,h,{...plank,occ:0,body:1},depth);
  const b=layer.brush({z:depth-.005,occ:0});
  b.rect(x+5,y+7,w-10,h-13,indigo[1]);
  for(let row=y+23;row<y+h-3;row+=17){
    let spine=x+7;
    for(let n=0;spine<x+w-11;n++){
      const width=2+Math.floor(variation(seed+n,row)*4);
      const height=5+Math.floor(variation(seed-n,row+12)*10);
      const tint=n%5===0?glass[1]:n%4===0?bronze[2]:oak[2+n%2];
      b.rect(spine,row-height-1,width,height,tint);
      if(n%3===0)b.rect(spine,row-height-1,width,1,paper[1]);
      if(n%4===0)b.rect(spine,row-4,width-1,1,bronze[1]);
      spine+=width+1;
    }
    b.rect(x+3,row,w-6,3,oak[3]);
  }
  b.rect(x+1,y,w-2,4,oak[4]);
  b.rect(x+3,y+4,2,h-9,oak[3]);
  b.rect(x+w-5,y+5,2,h-8,oak[3]);
}

function arch(layer,x,y,w,h,base,rim) {
  layer.poly([[x,y+h],[x,y+43],[x+8,y+22],[x+22,y+5],[x+w/2,y],[x+w-22,y+5],
    [x+w-8,y+22],[x+w,y+43],[x+w,y+h]],base);
  layer.line(x,y+43,x+8,y+22,rim,3);
  layer.line(x+8,y+22,x+22,y+5,rim,3);
  layer.line(x+22,y+5,x+w/2,y,rim,3);
  layer.line(x+w/2,y,x+w-22,y+5,rim,3);
  layer.line(x+w-22,y+5,x+w-8,y+22,rim,3);
  layer.line(x+w-8,y+22,x+w,y+43,rim,3);
}

export function buildLibrary(viewWidth,viewHeight){
  const room=ROOMS.library, height=room.height, width=room.width;
  return bakeScene({seed:4537,view:[viewWidth,viewHeight],size:[width+95,height],
    layers,stages:[
      {name:'window galleries',paint({layers:L}){
        const sky=L.sky.brush({z:.93,occ:0});
        for(let y=0;y<height;y++)sky.rect(0,y,sky.w,1,indigo[Math.min(3,Math.floor(y/135))]);
        const v=L.vault.brush({z:.793,occ:0});
        for(let row=93;row<height-30;row+=138){
          for(let x=-38;x<v.w;x+=151){
            arch(v,x,row,139,112,indigo[1],indigo[3]);
            v.rect(x+8,row+46,122,63,indigo[2]);
            for(let j=0;j<7;j++)v.rect(x+13+j*17,row+42,3,65,indigo[1]);
            v.rect(x+7,row+68,125,2,indigo[4]);
            v.rect(x+7,row+110,126,5,oak[2]);
          }
        }
        for(const [x,y] of [[434,119],[904,94]]){
          v.disc(x,y,43,indigo[1]);v.disc(x,y,39,indigo[4]);
          v.disc(x+5,y-2,31,indigo[3]);v.disc(x+10,y-7,25,indigo[2]);
          v.disc(x-12,y+8,21,bronze[3]);v.disc(x-5,y-1,20,indigo[3]);
          for(let j=0;j<8;j++){
            const angle=j*Math.PI/4;
            v.line(x,y,x+Math.cos(angle)*38,y+Math.sin(angle)*38,indigo[2],1);
          }
        }
      }},
      {name:'shelving and lift frame',paint({layers:L}){
        const racks=L.stacks;
        for(let tier=0;tier<4;tier++){
          const y=122+tier*122;
          for(const [i,x] of [42,165,292,449,580,918,1070,1178].entries()){
            bookcase(racks,x,y+(i+tier)%3*6,73+(i%3)*9,82+(i+tier)%3*6,i+tier*6,.66);
          }
        }
        const props=L.props.brush({z:.55,occ:0});
        for(const [x,y] of [[173,551],[414,552],[542,511],[981,178],[1139,176]]){
          const desk=y+29;
          surface(props,x-22,desk,44,8,plank,.54);
          props.brush({z:.534,occ:0}).rect(x-16,desk+8,4,18,oak[2]);
          props.rect(x+15,desk+8,4,18,oak[4]);
          props.rect(x-2,y+3,4,26,bronze[2]);
          props.rect(x-7,desk-4,14,4,bronze[3]);
          props.poly([[x-12,y+7],[x-9,y+1],[x-4,y-3],[x+5,y-3],[x+10,y+2],[x+12,y+7]],glass[2]);
          props.rect(x-9,y+6,18,2,glass[3]);
        }
        for(const x of [741,809]){
          props.brush({z:.54,occ:0}).rect(x,122,3,475,bronze[1]);
          for(let y=127;y<595;y+=11){
            props.rect(x-1,y,5,4,bronze[2]);props.rect(x,y+1,2,2,indigo[1]);
          }
        }
        props.rect(747,581,58,11,bronze[1]);props.rect(747,581,58,2,bronze[3]);
        props.rect(755,566,42,12,oak[0]);props.line(751,582,761,567,oak[3],3);
        for(const {at:{x,y}} of room.passages.filter(p=>!isSpineRoute(p.link))){
          props.brush({z:.53,occ:0});
          arch(props,x-31,y-81,62,80,indigo[1],bronze[3]);
          props.line(x-30,y-41,x-30,y-3,bronze[2],3);
          props.line(x+31,y-41,x+31,y-3,bronze[2],3);
          props.rect(x-35,y-4,70,4,bronze[4]);
        }
      }},
      {name:'load-bearing walls and archive bridge',paint({layers:L}){
        const f=L.walk;
        for(const [x,y,w,h] of [[0,room.floor,width,height-room.floor],...room.platforms]){
          surface(f,x,y,w,h,plank,.453);
          f.brush({z:.445,occ:185}).rect(x,y,w,2,bronze[3]);
          f.rect(x,y+3,w,2,oak[2]);
          for(let j=x+14;j<x+w-8;j+=22)f.line(j,y+5,j+2,y+Math.min(15,h-2),oak[2],2);
        }
        for(const [x,y,w,h] of room.climbWalls){
          surface(f,x,y,w,h,bricks,.45);
          f.brush({z:.443,occ:195});
          for(let z=y+13;z<y+h-4;z+=16){
            f.rect(x+5,z,w-11,2,indigo[4]);
            f.line(x+7,z+2,x+9,z+9,indigo[1],1);
          }
        }
        const fg=L.near.brush({z:.24,occ:0});
        for(const x of [37,432,682,925,1196]){
          for(let j=0;j<8;j++){
            const y=572+variation(j,x)*67, px=x-14+j*7;
            fg.poly([[px-7,height],[px,y+5],[px+5,y],[px+10,y+8],[px+17,height]],indigo[0]);
            fg.line(px,y+5,px+5,y,oak[2],2);
          }
        }
      }},
    ],
  });
}

export function drawClimbWalls(r,roomId,learned) {
  const b=r.batch.style(wallStyle);
  const walls=ROOMS[roomId].climbWalls ?? [];
  for(const [i,[x,y,w,h]] of walls.entries()){
    const edge=i===0?x+w-2:x+1;
    b.rect(edge,y,2,h,learned?bronze[3]:oak[3]);
    for(let row=y+8;row<y+h-4;row+=22){
      b.rect(edge-1,row,4,8,learned?bronze[4]:oak[4]);
      b.rect(edge,row-2,2,2,learned?bronze[5]:oak[4]);
    }
  }
}

export function drawLibrary(r,game,viewWidth,viewHeight,motion){
  const {camera, cameraY, tick, progress}=game, time=tick/60;
  const inside=(x,y)=>x>=camera-105&&x<=camera+viewWidth+105&&y>=cameraY-75&&y<=cameraY+viewHeight+75;
  const fx=r.fx.style({blend:'add',lit:false,z:.57});
  for(const {x,y} of lamps){
    if(!inside(x,y))continue;
    r.addLight({x,y:y+9,color:x%2===0?greenLight:goldLight,intensity:.94,radius:108,kind:'point'});
    fx.glow(x,y+7,20,x%2===0?0x93e2cc:0xffca89,.22);
  }
  r.batch.style(lightStyle).rect(WALL_KICK_MEMORY.x-16,WALL_KICK_MEMORY.y-10,32,3,bronze[3]);
  r.batch.rect(LIBRARY_ARCHIVE.x-19,LIBRARY_ARCHIVE.y-10,38,3,bronze[3]);
  if(!progress.archiveMemory){
    fx.style({z:.57}).star(LIBRARY_ARCHIVE.x,LIBRARY_ARCHIVE.y-25,9,0xffdb96,.60,2);
  }
  if(motion){
    for(let n=0;n<22;n++){
      const x=(n*239+time*(5+n%3))%ROOMS.library.width;
      const y=(n*121+time*(4+n%4))%ROOMS.library.height;
      if(!inside(x,y))continue;
      const f=Math.sin(time*3+n);
      fx.style({z:.392}).tri(x,y,x+4,y+1+f*2,x+1,y+3,paper[n%2+2],.48);
    }
  }
}
