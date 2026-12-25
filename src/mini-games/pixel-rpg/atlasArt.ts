import type { Climate,LocationType } from './campaign';
import { SITE_SHAPES,type SiteShape } from './atlasDesign';

export type MapPalette={grass:string; vegetation:string; shade:string; highlight:string; water:string; foam:string; path:string; stone:string; wall:string; roof:string; sky:string};
type C=CanvasRenderingContext2D;
const INK='#222739',GOLD='#f4ce82';
const mix=(a:string,b:string,t:number)=>'#'+[1,3,5].map(n=>Math.round(parseInt(a.slice(n,n+2),16)*(1-t)+parseInt(b.slice(n,n+2),16)*t).toString(16).padStart(2,'0')).join('');
const box=(c:C,col:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
function poly(c:C,col:string,v:number[]){
  const yy=v.filter((_,i)=>i%2),lo=Math.min(...yy),hi=Math.max(...yy);
  for(let y=Math.floor(lo);y<hi;y++){
    const edges:number[]=[];
    for(let i=0;i<v.length;i+=2){const j=(i+2)%v.length,a=v[i+1],b=v[j+1];if((a>y+.5)!==(b>y+.5))edges.push(v[i]+(y+.5-a)*(v[j]-v[i])/(b-a));}
    edges.sort((a,b)=>a-b);
    for(let i=0;i<edges.length-1;i+=2)box(c,col,Math.floor(edges[i]),y,Math.max(1,Math.ceil(edges[i+1])-Math.floor(edges[i])),1);
  }
}
function oval(c:C,col:string,x:number,y:number,rx:number,ry:number){
  for(let dy=-ry;dy<=ry;dy++){const dx=Math.round(Math.sqrt(Math.max(0,1-(dy/ry)**2))*rx);box(c,col,x-dx,y+dy,dx*2+1,1);}
}
function crystal(c:C,x:number,y:number,h:number,col:string,dark:string,light:string){
  poly(c,INK,[x-5,y,x-4,y-h+5,x+1,y-h-2,x+5,y-h+5,x+5,y]);poly(c,col,[x-4,y-1,x-3,y-h+5,x+1,y-h,x+4,y-h+5,x+4,y-1]);
  poly(c,dark,[x+1,y-h,x+4,y-h+5,x+4,y-1,x+1,y-1]);box(c,light,x-2,y-h+7,1,Math.max(2,h-9));
}
function cottage(c:C,p:MapPalette,x:number,y:number,w=18,h=16,roof=p.roof){
  box(c,INK,x-w/2,y-h,w,h);box(c,mix(p.path,'#f7deaf',.37),x-w/2+1,y-h+2,w-2,h-3);
  poly(c,INK,[x-w/2-3,y-h+3,x,y-h-8,x+w/2+3,y-h+3,x+w/2+1,y-h+5,x-w/2-1,y-h+5]);
  poly(c,roof,[x-w/2-1,y-h+3,x,y-h-6,x+w/2+1,y-h+3]);box(c,mix(roof,p.highlight,.39),x-w/2+2,y-h+1,w-4,1);
  box(c,INK,x-2,y-7,5,7);box(c,GOLD,x+1,y-4,1,1);
  for(const dx of [-w/3,w/3]){box(c,p.wall,x+dx-1,y-h+7,3,4);box(c,GOLD,x+dx,y-h+8,1,2);}
}
function tower(c:C,p:MapPalette,x:number,y:number,w:number,h:number,roof=p.roof,point=false){
  box(c,INK,x-w/2,y-h,w,h);box(c,mix(p.stone,p.path,.32),x-w/2+1,y-h+1,w-2,h-2);
  box(c,p.wall,x+w/2-3,y-h+2,2,h-3);
  if(point)poly(c,roof,[x-w/2-2,y-h+1,x,y-h-11,x+w/2+2,y-h+1]);
  else{box(c,INK,x-w/2-2,y-h-4,w+4,6);box(c,roof,x-w/2-1,y-h-3,w+2,3);}
  box(c,INK,x-2,y-6,4,6);box(c,GOLD,x-1,y-h+7,2,3);
}
function column(c:C,p:MapPalette,x:number,y:number,h:number){
  box(c,INK,x-3,y-h,6,h);box(c,p.stone,x-2,y-h+1,4,h-2);box(c,p.highlight,x-2,y-h+2,1,h-4);
  box(c,p.wall,x-4,y-h,8,2);box(c,p.stone,x-4,y-2,8,2);
}
function arch(c:C,p:MapPalette,x:number,y:number,w=20,h=19,col=p.stone){
  poly(c,INK,[x-w/2-2,y,x-w/2-2,y-h+7,x-w/4,y-h,x+w/4,y-h,x+w/2+2,y-h+7,x+w/2+2,y]);
  poly(c,col,[x-w/2,y-1,x-w/2,y-h+8,x-w/4,y-h+2,x+w/4,y-h+2,x+w/2,y-h+8,x+w/2,y-1]);
  poly(c,INK,[x-w/4,y,x-w/4,y-h+9,x,y-h+5,x+w/4,y-h+9,x+w/4,y]);
  box(c,mix(col,'#f4e8b6',.5),x-w/4+1,y-h+3,w/2-2,1);box(c,GOLD,x-1,y-h+5,2,1);
}
function crown(c:C,p:MapPalette,x:number,y:number,r=8){
  box(c,p.wall,x-1,y-14,3,15);oval(c,INK,x,y-14,r+1,r-1);oval(c,p.vegetation,x,y-15,r,r-2);
  oval(c,p.highlight,x-2,y-18,Math.max(2,r-3),2);box(c,mix(p.shade,p.grass,.35),x+1,y-12,r-2,2);
}
function gear(c:C,x:number,y:number,r:number,col:string){
  oval(c,INK,x,y,r+1,r+1);for(const [dx,dy] of [[-r,0],[r,0],[0,-r],[0,r],[-r+1,-r+1],[r-1,r-1]])box(c,col,x+dx-1,y+dy-1,3,3);
  oval(c,col,x,y,r,r);oval(c,INK,x,y,Math.max(1,r-3),Math.max(1,r-3));box(c,GOLD,x-1,y-1,2,2);
}
function book(c:C,x:number,y:number,s=6,col='#ead4a1'){
  poly(c,INK,[x-s-1,y-3,x-2,y-5,x,y-2,x+2,y-5,x+s+1,y-3,x+s+1,y+4,x,y+6,x-s-1,y+4]);
  poly(c,col,[x-s,y-3,x-2,y-4,x,y,x+2,y-4,x+s,y-3,x+s,y+3,x,y+4,x-s,y+3]);box(c,'#715951',x,y,1,4);
  box(c,'#96806d',x-s+2,y,3,1);box(c,'#96806d',x+2,y,3,1);
}
function flag(c:C,x:number,y:number,col:string){box(c,INK,x,y,1,13);poly(c,col,[x+1,y,x+8,y+3,x+1,y+7]);}
function star(c:C,x:number,y:number,col=GOLD){box(c,col,x,y-3,1,7);box(c,col,x-3,y,7,1);box(c,col,x-1,y-1,3,3);}
function palm(c:C,p:MapPalette,x:number,y:number){poly(c,p.wall,[x-2,y,x+1,y-17,x+3,y-17,x+1,y]);for(const d of [-1,1]){poly(c,p.vegetation,[x+2,y-17,x+2+d*9,y-18,x+2+d*12,y-13,x+2+d*5,y-14]);poly(c,p.highlight,[x+2,y-17,x+2+d*8,y-22,x+2+d*10,y-19]);}}
function cloud(c:C,p:MapPalette,x:number,y:number,rx=11){oval(c,mix(p.foam,p.sky,.55),x,y,rx,3);oval(c,p.foam,x-rx/3,y-2,rx/2|0,3);oval(c,p.foam,x+rx/3,y-1,rx/2|0,2);}
function hull(c:C,p:MapPalette,x:number,y:number,tilt=false){
  poly(c,INK,[x-13,y-7,x+13,y-7,x+10,y+1,x-9,y+2]);poly(c,mix(p.path,p.roof,.36),[x-12,y-6,x+12,y-6,x+9,y,x-8,y+1]);
  for(let k=-8;k<=8;k+=4)box(c,p.wall,x+k,y-4,2,2);
  if(tilt){poly(c,p.wall,[x-2,y-5,x+3,y-24,x+5,y-24,x,y-5]);poly(c,mix(p.foam,p.path,.5),[x+4,y-23,x+14,y-12,x+1,y-13]);}
  else{box(c,p.wall,x,y-20,2,14);poly(c,p.foam,[x+2,y-20,x+10,y-8,x+2,y-8]);}
}
function lamp(c:C,p:MapPalette,x:number,y:number){box(c,p.wall,x,y-12,2,12);box(c,INK,x-3,y-17,8,6);box(c,GOLD,x-2,y-16,6,4);box(c,'#fff3c4',x,y-16,2,3);}
function wheel(c:C,p:MapPalette,x:number,y:number){
  box(c,p.wall,x-1,y-20,2,20);for(const [dx,dy] of [[-8,-8],[5,-8],[-8,5],[5,5]])poly(c,p.foam,[x,y-20,x+dx,y-20+dy,x+dx+3,y-20+dy+3]);
  oval(c,p.highlight,x,y-20,2,2);
}
function ring(c:C,p:MapPalette,x:number,y:number,col=p.highlight){oval(c,INK,x,y-10,11,13);oval(c,col,x,y-10,9,11);oval(c,mix(p.wall,p.water,.35),x,y-10,6,8);star(c,x,y-11,p.foam);}
function canopy(c:C,p:MapPalette,x:number,y:number){crown(c,p,x-9,y,7);crown(c,p,x+10,y,8);poly(c,p.highlight,[x-12,y-13,x,y-22,x+12,y-13,x+10,y-11,x,y-19,x-10,y-11]);}
function reef(c:C,p:MapPalette,x:number,y:number){for(const [dx,h] of [[-7,7],[-2,12],[4,9],[8,5]]){box(c,p.roof,x+dx,y-h,2,h);box(c,p.highlight,x+dx-2,y-h+1,4,1);box(c,p.foam,x+dx-1,y-h,2,1);}}
function plaza(c:C,p:MapPalette,x:number,y:number){oval(c,p.wall,x,y,15,4);oval(c,p.stone,x,y-1,13,3);box(c,p.highlight,x-7,y-3,14,1);}
function ruin(c:C,p:MapPalette,x:number,y:number){column(c,p,x-9,y,15);column(c,p,x+9,y,11);poly(c,p.stone,[x-13,y-16,x-4,y-18,x+2,y-13,x-5,y-12]);box(c,p.wall,x-3,y-5,7,5);}
function drawShape(c:C,p:MapPalette,shape:SiteShape){
  const stone=mix(p.stone,p.foam,.22),light=mix(p.roof,GOLD,.33);
  switch(shape){
    case 'lamproot':cottage(c,p,-8,0,15,13);cottage(c,p,10,0,17,17);lamp(c,p,-1,0);break;
    case 'lesson-grove':crown(c,p,-10,0,6);crown(c,p,10,0,6);poly(c,p.highlight,[-13,-11,0,-20,13,-11,11,-8,0,-16,-11,-8]);for(const x of [-10,-5,5,10]){box(c,GOLD,x,-9,2,2);box(c,p.foam,x,0,2,1);}book(c,0,-7,4);break;
    case 'sunleaf':crown(c,p,-6,-3,10);cottage(c,p,8,0,16,12,p.vegetation);lamp(c,p,-9,0);break;
    case 'thread-shrine':arch(c,p,0,0,23,20);column(c,p,-13,0,15);column(c,p,13,0,15);poly(c,light,[-6,-15,0,-19,6,-15,0,-11]);box(c,GOLD,-3,-15,6,1);break;
    case 'forgotten-cave':poly(c,INK,[-15,0,-13,-11,-6,-24,4,-21,12,-13,15,0]);poly(c,p.stone,[-13,-1,-11,-11,-5,-22,4,-19,11,-12,13,-1]);poly(c,p.wall,[3,-19,11,-12,13,-1,2,-1,1,-12]);arch(c,p,0,0,12,11,p.wall);lamp(c,p,10,-1);break;
    case 'cogcourt':cottage(c,p,-9,0,15,15);tower(c,p,11,0,11,24);box(c,p.wall,-12,-23,4,10);box(c,p.stone,-13,-23,6,2);gear(c,0,-10,5,light);break;
    case 'library':column(c,p,-12,0,17);column(c,p,12,0,17);box(c,p.stone,-16,-20,32,5);poly(c,p.roof,[-17,-21,0,-28,17,-21]);arch(c,p,0,0,16,17);book(c,0,-19,6);break;
    case 'canal':column(c,p,-12,0,19);column(c,p,12,0,19);box(c,p.stone,-15,-20,30,4);gear(c,0,-17,5,light);box(c,p.water,-9,-10,18,12);for(let y=-10;y<2;y+=4){box(c,p.wall,-8,y,16,2);box(c,p.foam,-6,y+2,12,1);}break;
    case 'clocktower':tower(c,p,0,0,15,28,p.roof,true);oval(c,INK,0,-21,6,6);oval(c,p.foam,0,-21,5,5);box(c,p.wall,0,-25,1,5);box(c,p.wall,0,-21,4,1);gear(c,10,-8,4,p.highlight);break;
    case 'engine-ruin':ruin(c,p,0,0);gear(c,0,-9,9,p.stone);gear(c,10,-2,4,light);arch(c,p,0,0,12,10);break;
    case 'academy':cottage(c,p,0,0,22,18);tower(c,p,-12,0,8,19,p.roof,true);tower(c,p,12,0,8,19,p.roof,true);crystal(c,0,-20,12,p.highlight,p.shade,p.foam);break;
    case 'spirit-grove':canopy(c,p,0,0);crystal(c,0,-3,16,p.foam,p.roof,GOLD);star(c,-5,-11,p.highlight);break;
    case 'quartz-cave':crystal(c,-12,0,23,p.highlight,p.roof,p.foam);crystal(c,11,0,27,p.foam,p.shade,'#fff2c9');arch(c,p,0,0,17,17,stone);break;
    case 'spell-city':tower(c,p,-12,0,10,19,p.roof,true);tower(c,p,0,0,13,30,p.roof,true);tower(c,p,12,0,10,18,p.highlight,true);for(const [x,y,k] of [[-12,-18,'#e4a5ba'],[0,-29,'#badcc8'],[12,-17,'#f3d093']] as const)star(c,x,y,k);break;
    case 'prism-tower':tower(c,p,0,0,14,28,p.roof,true);for(const [i,k] of ['#eb9c9c','#e7b77e','#e6d98c','#b5c993','#86cfd6','#b5afd9','#c9a1ca'].entries())box(c,k,-5+i%2*6,-29+i*3,5,2);crystal(c,0,-31,9,p.foam,p.highlight,GOLD);break;
    case 'harbor':hull(c,p,-7,-1);tower(c,p,12,0,9,21,'#d8a778');box(c,p.foam,9,-17,6,3);lamp(c,p,11,-12);box(c,p.path,-16,0,30,3);break;
    case 'pirate-refuge':poly(c,p.wall,[-15,0,-13,-18,-5,-24,10,-19,15,0]);arch(c,p,-3,0,17,15,p.stone);hull(c,p,9,0,true);flag(c,-13,-21,p.highlight);break;
    case 'wreck':hull(c,p,0,0,true);box(c,p.water,-15,-1,30,4);for(const x of [-13,0,9])box(c,p.foam,x,1,5,1);reef(c,p,10,0);break;
    case 'coral-island':oval(c,p.path,0,1,17,5);palm(c,p,-9,0);palm(c,p,7,1);reef(c,p,3,1);flag(c,11,-12,GOLD);break;
    case 'sunken-shrine':oval(c,p.water,0,1,18,5);oval(c,p.foam,0,1,15,2);column(c,p,-12,-1,15);column(c,p,12,-1,17);arch(c,p,0,0,20,20,stone);oval(c,p.highlight,0,-12,4,5);box(c,p.wall,-2,-8,4,2);for(const x of [-15,11])box(c,p.foam,x,-5,1,1);break;
    case 'sky-city':cloud(c,p,0,2,17);tower(c,p,-9,-1,12,18,p.roof,true);tower(c,p,10,-1,11,24,p.roof,true);box(c,p.stone,-10,-4,20,2);flag(c,13,-30,p.highlight);break;
    case 'cloud-isles':cloud(c,p,0,1,16);oval(c,p.path,0,-2,12,3);canopy(c,p,0,-2);flag(c,10,-19,GOLD);break;
    case 'hanging-garden':cloud(c,p,0,2,16);column(c,p,-12,-1,20);column(c,p,12,-1,20);box(c,p.stone,-14,-22,28,3);for(const x of [-10,-3,5,11]){box(c,p.wall,x,-19,1,9);oval(c,p.vegetation,x,-10,4,4);box(c,GOLD,x-1,-13,2,2);}arch(c,p,0,0,13,11);break;
    case 'aerodrome':cloud(c,p,0,3,16);box(c,p.stone,-15,-2,30,4);tower(c,p,-10,-2,9,17,p.roof,true);wheel(c,p,-10,-1);hull(c,p,7,-2);flag(c,14,-18,GOLD);break;
    case 'cloud-ruin':cloud(c,p,0,2,17);ruin(c,p,0,-2);ring(c,p,0,-1,stone);break;
    case 'marginal-city':ruin(c,p,-4,0);tower(c,p,10,0,11,18,p.wall);lamp(c,p,-14,0);break;
    case 'interval-maze':plaza(c,p,0,1);ring(c,p,0,0,stone);gear(c,-11,-4,4,p.highlight);gear(c,11,-4,4,p.highlight);break;
    case 'memory-gallery':for(const x of [-13,-6,6,13])column(c,p,x,0,19-(x===13?4:0));box(c,p.stone,-16,-21,27,3);arch(c,p,0,0,15,16);book(c,0,-20,5);break;
    case 'meridian':plaza(c,p,0,1);column(c,p,0,0,27);crystal(c,0,-22,13,p.highlight,p.roof,p.foam);for(const x of [-12,12])column(c,p,x,0,12);break;
    case 'archive':ruin(c,p,0,0);box(c,p.wall,-13,-22,26,5);for(const x of [-10,-7,-4,3,6,9])box(c,p.highlight,x,-20,1,3);arch(c,p,0,0,17,16);book(c,0,-19,6,p.foam);break;
    case 'bookmark-haven':cottage(c,p,-8,0,15,13,p.roof);cottage(c,p,9,0,16,15,p.roof);flag(c,0,-24,GOLD);star(c,12,-17,p.foam);break;
    case 'star-cape':oval(c,p.path,0,1,16,4);column(c,p,0,0,13);poly(c,p.foam,[-8,-15,-3,-20,8,-12,4,-7]);box(c,p.wall,-3,-12,7,2);star(c,-11,-17,GOLD);star(c,11,-24,p.highlight);break;
    case 'lost-shrine':arch(c,p,0,0,19,18);crystal(c,-11,0,16,p.foam,p.roof,GOLD);crystal(c,11,0,13,p.highlight,p.roof,p.foam);star(c,0,-17);break;
    case 'last-palace':cottage(c,p,0,0,26,19,p.roof);tower(c,p,-12,0,8,23,p.roof,true);tower(c,p,12,0,8,23,p.roof,true);oval(c,INK,0,-14,7,7);oval(c,p.foam,0,-14,5,5);box(c,p.wall,-1,-19,2,10);box(c,p.wall,-5,-15,10,2);star(c,0,-30,GOLD);break;
    case 'oblivion-garden':canopy(c,p,0,0);ring(c,p,0,0,p.highlight);for(const x of [-12,12])star(c,x,-11,GOLD);break;
  }
}
export function drawWorldSite(c:C,p:MapPalette,region:number,site:number,x:number,y:number,objective:boolean,locked:boolean,visited:boolean,now:number,reduced=false){
  const shape=SITE_SHAPES[region]?.[site];if(!shape)return;
  c.save();c.translate(Math.round(x),Math.round(y+3));
  oval(c,mix(p.wall,p.shade,.3),0,2,18,4);
  drawShape(c,p,shape);
  // Every marker ends on exactly the original interaction tile. A clear threshold
  // remains visible regardless of the size or shape of the building above it.
  poly(c,INK,[-6,1,0,-2,6,1,0,6]);poly(c,locked?'#797481':objective?GOLD:visited?p.foam:p.highlight,[-4,1,0,-1,4,1,0,4]);
  if(objective&&!locked){const sway=reduced?0:Math.floor(Math.sin(now/190)*1.6);poly(c,INK,[-5,-37+sway,5,-37+sway,0,-30+sway]);poly(c,GOLD,[-4,-36+sway,4,-36+sway,0,-32+sway]);}
  if(locked){box(c,INK,7,-4,7,7);box(c,'#9892a0',8,-3,5,5);box(c,INK,9,-7,3,4);}
  c.restore();
}
export function drawVista(c:C,p:MapPalette,region:number,x:number,y:number,visited:boolean){
  c.save();c.translate(Math.round(x),Math.round(y+2));plaza(c,p,0,1);
  if(region===0){cottage(c,p,0,0,10,10,p.vegetation);wheel(c,p,0,-2);}
  else if(region===1){gear(c,-7,-6,6,p.stone);gear(c,5,-9,7,p.highlight);leafTuft(c,p,0,0);}
  else if(region===2){crystal(c,0,0,22,p.highlight,p.roof,p.foam);crystal(c,-8,0,11,p.foam,p.shade,GOLD);}
  else if(region===3){oval(c,p.stone,0,-3,9,5);poly(c,p.wall,[-2,-2,0,-13,6,-3]);box(c,GOLD,1,-4,5,1);}
  else if(region===4){column(c,p,0,0,15);flag(c,1,-23,p.foam);cloud(c,p,0,2,9);}
  else if(region===5){column(c,p,0,0,18);box(c,p.wall,-5,-15,10,12);box(c,p.stone,-4,-14,8,10);}
  else{column(c,p,0,0,13);poly(c,p.foam,[-7,-13,-2,-20,7,-16,3,-10]);star(c,10,-19,GOLD);}
  poly(c,INK,[-3,2,0,-1,3,2,0,5]);poly(c,visited?p.foam:GOLD,[-2,2,0,0,2,2,0,4]);c.restore();
}
function leafTuft(c:C,p:MapPalette,x:number,y:number){poly(c,p.vegetation,[x,y,x-5,y-4,x-4,y-7,x,y-3,x+4,y-6,x+6,y-4]);box(c,p.highlight,x,y-5,1,4);}
export function drawBiomePlant(c:C,p:MapPalette,climate:Climate,x:number,y:number,variant:number,wind:number){
  c.save();c.translate(Math.round(x+wind),Math.round(y));
  if(climate==='meadow'){crown(c,p,0,0,8+variant%3);for(const d of [-5,3])box(c,variant%2?'#e7b5a5':GOLD,d,-13+variant%3,2,1);}
  else if(climate==='machine'){box(c,p.wall,-2,-17,4,17);poly(c,p.vegetation,[-11,-7,-8,-16,0,-25,9,-16,11,-7]);for(const d of [-7,0,7])box(c,p.highlight,d,-12,2,2);box(c,p.stone,5,-3,5,2);}
  else if(climate==='crystal'){crown(c,p,-2,0,7);crystal(c,6,0,17,p.highlight,p.roof,p.foam);star(c,-6,-15,p.foam);}
  else if(climate==='tide'){palm(c,p,0,0);leafTuft(c,p,-5,-1);}
  else if(climate==='sky'){box(c,p.shade,-2,-15,3,15);cloud(c,p,0,-16,10);cloud(c,p,-4,-9,6);leafTuft(c,p,5,0);}
  else if(climate==='ruin'){poly(c,p.wall,[-4,0,-1,-22,2,-23,2,-14,8,-18,9,-15,2,-10,4,0]);box(c,p.highlight,-1,-18,1,14);leafTuft(c,p,6,0);}
  else{box(c,p.shade,-1,-14,3,14);oval(c,p.vegetation,0,-15,9,7);oval(c,p.roof,-2,-16,6,4);for(const d of [-5,0,5])star(c,d,-15+(d%2),p.foam);}
  c.restore();
}
export function drawBiomeRock(c:C,p:MapPalette,climate:Climate,x:number,y:number,small:boolean,variant:number){
  c.save();c.translate(Math.round(x),Math.round(y));
  if(!small){oval(c,mix(p.grass,p.shade,.3),0,0,7,2);box(c,mix(p.grass,p.highlight,.4),-6,-1,12,1);box(c,p.shade,-3,1,7,1);c.restore();return;}
  if(climate==='crystal'||climate==='night'||climate==='sky'){crystal(c,-4,0,10+variant%4,p.highlight,p.roof,p.foam);crystal(c,4,0,8+variant%3,p.stone,p.wall,p.foam);}
  else if(climate==='machine'){gear(c,0,-5,6,p.stone);box(c,p.wall,-7,0,14,2);}
  else if(climate==='tide'){reef(c,p,0,0);oval(c,p.stone,0,1,7,2);}
  else if(climate==='ruin'){column(c,p,-3,0,11);box(c,p.stone,3,-3,6,3);}
  else{poly(c,INK,[-8,1,-5,-7,0,-12,6,-7,9,1]);poly(c,p.stone,[-7,0,-4,-7,0,-10,5,-6,7,0]);box(c,p.highlight,-4,-5,3,1);}
  c.restore();
}
export function drawGroundDetail(c:C,p:MapPalette,climate:Climate,x:number,y:number,variant:number){
  c.save();c.translate(Math.round(x),Math.round(y));
  const light=mix(p.vegetation,p.highlight,.55);
  if(climate==='meadow'){for(const d of [-4,2]){box(c,p.vegetation,d,0,1,3);box(c,variant%2?GOLD:'#e5b6a1',d-1,-1,3,2);}}
  else if(climate==='machine'){oval(c,p.stone,0,0,4,3);box(c,p.wall,-2,-1,4,2);box(c,light,-2,-2,4,1);}
  else if(climate==='crystal'){poly(c,p.highlight,[-5,1,-2,-4,1,1,3,-3,6,1]);box(c,p.foam,-2,-2,1,2);}
  else if(climate==='tide'){oval(c,p.path,0,1,4,2);box(c,p.foam,-2,-1,5,1);box(c,p.roof,-1,0,1,1);}
  else if(climate==='sky'){oval(c,mix(p.grass,p.foam,.35),0,1,6,2);box(c,p.foam,-4,-1,7,1);}
  else if(climate==='ruin'){box(c,p.stone,-5,-1,5,3);box(c,p.wall,1,1,4,1);box(c,p.highlight,-5,-1,4,1);}
  else{star(c,-3,0,p.highlight);box(c,p.foam,4,-1,1,1);}
  c.restore();
}
export function drawTownTrim(c:C,p:MapPalette,climate:Climate,x:number,y:number,variant=0){
  c.save();c.translate(Math.round(x),Math.round(y));
  if(climate==='meadow')lamp(c,p,-25,-4);
  else if(climate==='machine'){box(c,p.wall,-22,-49,5,11);box(c,p.stone,-24,-50,9,3);gear(c,20,-35,5,p.highlight);}
  else if(climate==='crystal'){crystal(c,-22,-38,12,p.highlight,p.roof,p.foam);star(c,22,-37,p.foam);}
  else if(climate==='tide')flag(c,-21,-55,variant%2?p.foam:p.highlight);
  else if(climate==='sky'){wheel(c,p,-25,-36);cloud(c,p,23,-42,6);}
  else if(climate==='ruin'){box(c,p.wall,-25,-38,10,3);box(c,p.stone,19,-43,6,5);}
  else{star(c,-23,-39,p.foam);flag(c,23,-53,GOLD);}
  c.restore();
}
// Shape-coded chart glyphs: color conveys state but is never the only distinction.
export function drawSiteGlyph(c:C,type:LocationType,x:number,y:number,r:number,fill:string,stroke:string){
  c.save();c.translate(Math.round(x),Math.round(y));const k=Math.max(4,Math.round(r));
  if(type==='town'){poly(c,stroke,[-k,0,0,-k-1,k,0,k,k,-k,k]);poly(c,fill,[-k+1,0,0,-k+1,k-1,0,k-1,k-1,-k+1,k-1]);box(c,stroke,-1,2,2,k-1);}
  else if(type==='wild'){poly(c,stroke,[0,-k-1,k+1,0,0,k+1,-k-1,0]);poly(c,fill,[0,-k,k,0,0,k,-k,0]);box(c,stroke,0,-k+2,1,k+1);}
  else if(type==='sanctuary'){box(c,stroke,-k,-k,k*2+1,k*2+1);box(c,fill,-k+1,-k+1,k*2-1,k*2-1);box(c,stroke,-1,-1,3,k);box(c,stroke,-k+2,-k+2,k*2-3,2);}
  else{poly(c,stroke,[-k,k,k,k,k-1,-2,0,-k-1,-k+1,-2]);poly(c,fill,[-k+1,k-1,k-1,k-1,k-2,-2,0,-k+1,-k+2,-2]);box(c,stroke,-1,0,3,k);}
  c.restore();
}
