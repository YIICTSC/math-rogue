import {isEchoRoute} from './echoTrail.ts';
/** Physical courtyard map for the seven chambers of the final walkway. */
import {bakeScene,hexToLinear,makeStyle} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,movingPlatformAt,canUsePassage} from './world.ts';
import {FINAL_WALKWAY_ROOMS} from './finalWalkwayRooms.ts';
export const finalWalkwayRoomIds=FINAL_WALKWAY_ROOMS;
const stone=[0x211f35,0x322941,0x49364f,0x63455e,0x826174,0xb28a91,0xe6c4a8],
  clock=[0x25263c,0x403149,0x65465a,0x92655f,0xb78973,0xeab88f,0xffdfba],
  water=[0x132b3c,0x1c4356,0x286074,0x38879a,0x63b4b6,0x9ad5c9,0xccf0d6],
  banner=[0x25243f,0x352d53,0x543c62,0x735488,0xb1759b,0xd8a0b9,0xf4ceca],
  brass=[0x2d2230,0x4b3542,0x714845,0x9c6852,0xc48b63,0xf0bd82,0xffe6aa],
  paper=[0x242032,0x302837,0x523b49,0x79554d,0xb18865,0xd9b384,0xf7dcae],
  dawn=[0x382a42,0x674054,0x93505e,0xc2776d,0xea9c79,0xffce9d,0xffedb6];
export const finalWalkwayRamps=[stone,clock,water,banner,brass,paper,dawn];
const themes={
 atriumCrossing:{seed:612,c:stone,bg:[0x231e36,0x3b2c44,0x614659],key:[285,691,1135]},
 arcMinute:{seed:622,c:clock,bg:[0x271e39,0x443353,0x735466],key:[413,927,1495]},
 lampwaterChannel:{seed:632,c:water,bg:[0x11283b,0x22465a,0x3d6874],key:[300,703,1198]},
 canopyPennants:{seed:642,c:banner,bg:[0x252541,0x44375c,0x6d557e],key:[324,803,1311]},
 turntableLoft:{seed:652,c:brass,bg:[0x262235,0x3d3344,0x604b52],key:[354,771,987]},
 crossingArchive:{seed:662,c:paper,bg:[0x292034,0x423145,0x624b55],key:[311,795,1460]},
 bellHomeLanding:{seed:672,c:dawn,bg:[0x2b223d,0x573949,0x82605b],key:[337,778,1034]},
};
export const finalWalkwayEnvironment={
  ambient:{near:[.48,.42,.48],far:[.35,.34,.42]},sun:{dir:[.49,.79],color:[1,.80,.68],intensity:.57},
  fog:{near:[.068,.053,.078],far:[.164,.112,.132],start:.60,strength:.22},bloom:{threshold:.78,intensity:.37,radius:6,halo:.07},
};
const layers=[{name:'sky',z:.964,parallax:.17,occ:0},{name:'roofline',z:.876,parallax:.37,occ:0},
 {name:'beams',z:.72,parallax:.69,occ:0},{name:'objects',z:.555,parallax:1,occ:0},{name:'floors',z:.453,parallax:1,occ:118}];
const gateFace=makeStyle({z:.401,occ:0,shade:'bevel'});
export function drawFinalWalkwayGate(r,g,edge,motion){
  // Reflection doors have their own protected drawing/visibility path.
  if(isEchoRoute(edge.link)||!canUsePassage(g.progress,edge))return;
  const {x,y}=edge.at,b=r.batch.style(gateFace),fx=r.fx.style({blend:'add',lit:false,z:.392});
  const c=themes[g.progress.room]?.c??dawn;
  b.poly([[x-21,y],[x-21,y-34],[x-13,y-47],[x+13,y-47],[x+21,y-34],[x+21,y]],stone[0]);
  b.line(x-18,y-1,x-18,y-32,3,c[4]);b.line(x+18,y-1,x+18,y-32,3,c[4]);
  b.line(x-18,y-31,x-12,y-44,3,c[5]);b.line(x+18,y-31,x+12,y-44,3,c[5]);
  b.rect(x-13,y-47,26,3,c[5]);fx.band(x,y-34,x,y-3,3,11,c[4],.25);
  fx.star(x,y-35,3,c[6],motion?.70+Math.sin(g.tick*.07)*.09:.70,1);
}
const device=makeStyle({z:.429,occ:74,shade:'bevel'});
function tile(b,x,y,w,h,c){
  b.rect(x,y,w,h,c[1]);b.rect(x,y,w,Math.min(3,h),c[5]);
  if(h>=8)for(let u=x+9;u<x+w-8;u+=25)b.rect(u,y+5,11,2,c[3]);
  for(let j=12;j<h-8;j+=18)for(let i=x+5+(j%7);i<x+w-24;i+=48)b.rect(i,y+j,Math.min(40,x+w-i-3),2,c[2]);
}
function rose(b,x,y,r,c){
  b.disc(x,y,r,c[1]);b.disc(x,y,r-5,c[3]);b.disc(x,y,r-9,c[2]);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;
    b.line(x,y,x+Math.cos(a)*(r-7),y+Math.sin(a)*(r-7),c[i%3+3],i%3===0?3:1);}
  b.disc(x,y,5,c[5]);
}
function lightColumn(b,x,y,c){
  b.line(x,y-49,x,y,c[2],2);
  b.poly([[x-7,y],[x,y-7],[x+7,y],[x+5,y+12],[x-5,y+12]],c[2]);
  b.rect(x-2,y+1,4,7,c[6]);
}
function themeLandmarks(id,b,r,c){
  const y=r.floor;
  if(id==='atriumCrossing'){
    for(let x=236;x<r.width;x+=378){
      b.rect(x-38,y-82,76,59,c[1]);b.rect(x-35,y-79,70,5,c[4]);
      for(let u=-25;u<30;u+=18)b.line(x+u,y-67,x+u+12,y-40,c[3],3);
    }
  }else if(id==='arcMinute'){
    rose(b,942,220,79,c);
    b.line(942,220,941,157,c[6],2);b.line(942,220,979,235,c[5],3);
    for(let x=282;x<r.width;x+=222)b.line(x,257+x%112,x+110,465,c[3],2);
  }else if(id==='lampwaterChannel'){
    for(let x=87;x<r.width;x+=135){
      b.line(x,y-50,x+46,y-108,c[2],6);b.rect(x-28,y+8,41,3,c[3]);b.rect(x-13,y+17,72,2,c[2]);
      lightColumn(b,x+45,y-102,c);
    }
  }else if(id==='canopyPennants'){
    for(let x=144,i=0;x<r.width-40;x+=154,i++){
      const a=148+(i%4)*31;
      b.line(x-36,a,x+120,a+21,c[5],2);b.poly([[x,a+6],[x+85,a+14],[x+72,a+46],[x+36,a+36],[x+4,a+48]],c[i%2+3]);
      b.line(x+4,a+10,x+67,a+23,c[5],1);
    }
  }else if(id==='turntableLoft'){
    for(let j=237;j<r.floor;j+=89){
      b.line(380,j,535,j,c[3],3);b.line(380,j,535,j+83,c[3],2);b.line(535,j,380,j+83,c[2],2);
      lightColumn(b,359,j+40,c);
    }
    for(const y of [186,348,514,678])lightColumn(b,851,y,c);
    b.line(381,199,381,946,c[4],2);b.line(521,199,521,946,c[4],2);rose(b,447,172,42,c);
  }else if(id==='crossingArchive'){
    for(let x=184;x<r.width;x+=251)for(let j=0;j<3;j++){
      const a=y-150+j*43;
      b.rect(x,a,153,31,c[1]);b.rect(x,a+31,154,4,c[4]);
      for(let i=7;i<139;i+=13)b.rect(x+i,a+6+(i%4),7,20-i%5,c[2+(i%3)]);
    }
  }else{
    rose(b,783,180,100,c);
    // Silhouette of the remembered classroom: roof, gable, school bell and rows of windows.
    b.poly([[349,y-140],[461,y-241],[577,y-140],[1034,y-140],[1086,y-102],[316,y-102]],c[1]);
    b.rect(344,y-104,733,106,c[2]);
    for(let x=387;x<1048;x+=92){b.rect(x,y-91,58,36,c[3]);b.line(x+29,y-92,x+29,y-55,c[5],2);b.line(x,y-74,x+56,y-74,c[5],1);}
    b.poly([[460,y-210],[475,y-208],[482,y-181],[452,y-181]],c[5]);b.disc(467,y-176,4,c[6]);
  }
}
export function buildFinalWalkway(id,w,h){
  const r=ROOMS[id],t=themes[id],full=r.height??h,end=r.width+126;
  const {c}=t;
  return bakeScene({seed:t.seed,view:[w,h],size:[end,full],layers,stages:[{name:'old school roofs, belfry light and walkable contour',paint({layers:L}){
    const sky=L.sky.brush({z:.963,occ:0});
    for(let y=0;y<full;y+=8)sky.rect(0,y,end,8,t.bg[Math.min(2,Math.floor(y/(full/3)))]);
    const silhouette=L.roofline.brush({z:.875,occ:0}), roofY=r.floor>800?126:Math.max(94,r.floor-270);
    for(let x=-20,i=0;x<end;x+=159,i++){
      const y=roofY+Math.abs((i*47+t.seed)%112),v=81+(i%4)*9;
      silhouette.poly([[x,y+50],[x+v/2,y],[x+v,y+50],[x+v,y+172],[x,y+172]],c[1]);
      for(let u=x+9;u<x+v-11;u+=14)silhouette.rect(u,y+62,7,23,c[2]);
    }
    const beams=L.beams.brush({z:.722,occ:0});
    for(let x=41,i=0;x<end;x+=168,i++){
      const y=r.floor-183-(i%4)*20;
      beams.line(x,y,x,r.floor+12,c[2],4);beams.line(x,y,x+164,y+16,c[2],5);
      beams.line(x,y+1,x+101,y+87,c[3],2);
    }
    const objects=L.objects.brush({z:.552,occ:0});
    themeLandmarks(id,objects,r,c);
    for(const x of t.key)lightColumn(objects,x,r.floor-95,c);
    const floors=L.floors.brush({z:.455,occ:118});
    for(const [x,w] of r.floorSegments??[[0,r.width]])tile(floors,x,r.floor,w,full-r.floor,c);
    for(const [x,y,w,h] of [...r.platforms,...r.oneWayPlatforms??[]])tile(floors,x,y,w,h,c);
  }}]});
}
export function drawFinalWalkway(r,g,w,motion){
  const room=ROOMS[g.progress.room],t=themes[g.progress.room],{camera,cameraY,tick}=g;
  const visible=(x,y,rolling=80)=>x>=camera-rolling&&x<=camera+w+rolling&&y>=cameraY-120&&y<=cameraY+459;
  const fx=r.fx.style({blend:'add',lit:false,z:.391});
  for(const edge of room.passages)if(visible(edge.at.x,edge.at.y))drawFinalWalkwayGate(r,g,edge,motion);
  for(const platform of room.movingPlatforms??[]){
    const [x,y,width,depth]=movingPlatformAt(platform,tick);
    if(!visible(x+width/2,y,width/2+60))continue;
    tile(r.batch.style(device),x,y,width,depth,t.c);
    fx.band(x,y+1,x+width,y+1,4,3,t.c[5],.58);
  }
  for(const x of t.key)if(visible(x,room.floor-95)){
    r.addLight({x,y:room.floor-91,kind:'point',color:hexToLinear(t.c[5]),intensity:.55,radius:105});
    if(motion)for(let i=0;i<5;i++)fx.rect(x-28+(i*17+tick*.24)%57,room.floor-46-(tick*.3+i*11)%85,1,1,t.c[6],.37);
  }
  if(g.progress.room==='turntableLoft')for(const y of [186,348,514,678])if(visible(851,y))
    r.addLight({x:851,y:y+8,kind:'point',color:hexToLinear(t.c[5]),intensity:.68,radius:108});
  if(g.progress.room==='bellHomeLanding'){
    fx.band(791,209,955,room.floor+14,20,90,t.c[5],.105);
  }
}
