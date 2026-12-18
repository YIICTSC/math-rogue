// Painted proscenium and back-of-house spaces. The optional observation seam is visible without sound or motion.
import {bakeScene,makeStyle,hexToLinear} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {ROOMS,movingPlatformAt,canUsePassage} from './world.ts';
import {THEATRE_ROOMS,THEATRE_GEOMETRY,THEATRE_SEAMS,theatreSpotlightAt,theatreSeamAt} from './mirrorTheatreRooms.ts';
const dark=[0x11101e,0x231c2e,0x373045,0x4d495f,0x736c86,0xa49dae,0xdad1cb];
const satin=[0x301928,0x4c2331,0x70303c,0x934453,0xbb6264,0xdf9091,0xffba9d];
const gilt=[0x3e3037,0x614543,0x865f49,0xac8559,0xd6a970,0xf1d287,0xffefbe];
const pane=[0x1b2942,0x2b3d51,0x3a556b,0x527a8e,0x79a4ac,0xb5ceca,0xe5e7d7];
export const theatreRoomIds=[...THEATRE_ROOMS];
export const theatreRamps=[dark,satin,gilt,pane];
export const theatreEnvironment={ambient:{near:[.48,.44,.45],far:[.34,.32,.40]},sun:{dir:[-.52,.75],color:[.94,.82,.73],intensity:.50},fog:{near:[.075,.052,.085],far:[.13,.105,.15],start:.67,strength:.19},bloom:{threshold:.82,intensity:.37,radius:6,halo:.075}};
const themes={
 mirrorFoyer:[gilt,pane,43],velvetWings:[satin,dark,47],trapdoorCellar:[dark,gilt,53],
 goboBridge:[pane,gilt,59],flyLoft:[gilt,satin,61],whisperBox:[satin,pane,67],afterimageStage:[satin,gilt,71]};
export const theatreThemeColors=Object.fromEntries(Object.entries(themes).map(([id,[a]])=>[id,a[4]]));
const planes=[{name:'flywall',z:.97,parallax:.20,occ:0},{name:'flats',z:.87,parallax:.43,occ:0},{name:'drapery',z:.74,parallax:.71,occ:0},{name:'scenery',z:.57,parallax:1,occ:0},{name:'treads',z:.46,parallax:1,occ:102}];
const face=makeStyle({z:.397,occ:66,shade:'bevel'});
function ring(b,x,y,r,c){b.disc(x,y,r+3,dark[1]);b.disc(x,y,r,c[3]);b.disc(x,y,r-4,dark[1]);for(let i=0;i<6;i++){let t=i*Math.PI/3;b.line(x,y,x+Math.cos(t)*(r-4),y+Math.sin(t)*(r-4),c[2],2);}b.disc(x,y,3,c[5]);}
function curtain(b,x,y,w,h,c,side){
 const a=side<0?-1:1;
 const points=[[x,y],[x+a*w,y],[x+a*w*.78,y+h*.37],[x+a*w*.32,y+h*.56],[x+a*w*.51,y+h],[x,y+h+7]];
 b.poly(points,c[2]);for(let i=1;i<=5;i++){const t=i/6;b.line(x+a*w*t,y,x+a*w*.30*t,y+h*.56,c[i%3+2],5);b.line(x+a*w*.30*t,y+h*.56,x+a*w*.49*t,y+h,c[i%3+1],3);}
 b.line(x,y+h*.56,x+a*w*.37,y+h*.54,gilt[4],4);
}
function mirror(b,x,y,w,h){const shape=[[x,y+h],[x,y+15],[x+14,y],[x+w-14,y],[x+w,y+15],[x+w,y+h]];b.poly(shape,gilt[3]);
 b.poly([[x+5,y+h-7],[x+5,y+17],[x+17,y+6],[x+w-17,y+6],[x+w-6,y+18],[x+w-6,y+h-7]],pane[2]);
 b.line(x+9,y+h*.69,x+w*.65,y+12,pane[4],4);b.line(x+w*.42,y+h-10,x+w-10,y+h*.39,pane[3],2);}
function truss(b,x,y,w,c){b.line(x,y,x+w,y,c[3],5);b.line(x,y+17,x+w,y+17,c[2],4);
 for(let n=0;n<w-32;n+=37)b.line(x+n,y+17,x+n+36,y,c[2],3);}
function booklet(b,x,y,w,h){b.rect(x,y,w,h,gilt[3]);b.rect(x+3,y+3,w-6,h-6,satin[1]);
 b.poly([[x+w*.16,y+h*.48],[x+w*.37,y+h*.23],[x+w*.64,y+h*.23],[x+w*.83,y+h*.48],[x+w*.64,y+h*.62],[x+w*.34,y+h*.62]],gilt[4]);b.rect(x+w*.19,y+h*.78,w*.62,3,pane[4]);}
function profile(b,x,y,k,c){b.poly([[x,y],[x+8*k,y-32*k],[x+29*k,y-38*k],[x+38*k,y-13*k],[x+26*k,y-12*k],[x+28*k,y-2*k],[x+8*k,y+5*k]],c[3]);b.line(x+7*k,y-28*k,x+28*k,y-35*k,c[5],3);}
const motifs={
 mirrorFoyer(b,r){for(let i=0;i<5;i++){const x=126+i*317;mirror(b,x,r.floor-238,137,211);booklet(b,x+149,r.floor-159,65,86);}for(const x of [349,796,1260]){b.line(x,29,x,100,gilt[3],2);b.disc(x,107,8,gilt[5]);}},
 velvetWings(b,r){for(let i=0;i<7;i++){const x=48+i*294,y=102+i%3*35;curtain(b,x,y,143,r.floor-y-15,satin,1);
  b.line(x+150,55,x+150,r.floor-14,gilt[2],2);b.rect(x+142,r.floor-61,17,47,gilt[3]);}},
 trapdoorCellar(b,r){for(const x of [172,560,862,1197]){b.line(x,204,x,718,dark[2],14);ring(b,x,249,31,gilt);for(const u of [x-21,x+21])b.line(u,255,u,683,gilt[2],2);}
  truss(b,611,235,165,gilt);for(let i=0;i<8;i++){const x=57+i*192,y=681-i%2*29;b.rect(x,y,82,38,gilt[1]);b.line(x,y,x+82,y+38,gilt[3],3);}},
 goboBridge(b,r){truss(b,28,155,r.width-85,pane);for(let i=0;i<7;i++){const x=100+i*250;b.line(x,168,x,207,dark[3],5);profile(b,x-15,223,1.1,pane);ring(b,x-33,219,13,gilt);}
  for(let i=0;i<5;i++){const x=204+i*330;ring(b,x,478,29,pane);}},
 flyLoft(b,r){for(let i=0;i<6;i++){const x=96+i*186,y=151+(i%3)*96;b.line(x,0,x,y,gilt[3],2);b.line(x+129,0,x+129,y,gilt[3],2);b.rect(x,y,131,279,dark[2]);b.rect(x+5,y+4,121,265,pane[2]);
  b.poly([[x+5,y+227],[x+43,y+106],[x+68,y+161],[x+93,y+94],[x+126,y+229]],(i%2?gilt:satin)[3]);}truss(b,63,74,935,gilt);},
 whisperBox(b,r){for(let i=0;i<5;i++){const x=96+i*306,y=149+i%2*65;curtain(b,x,y,80,211,satin,1);curtain(b,x+216,y,80,211,satin,-1);b.rect(x+79,y+53,61,113,dark[1]);mirror(b,x+91,y+67,36,71);}
  for(let i=0;i<8;i++){const x=101+i*192;b.rect(x,485,71,31,satin[2]);b.line(x+4,510,x,542,gilt[2],5);}},
 afterimageStage(b,r){for(const x of [145,775,1433]){b.line(x,99,x,569,gilt[2],11);b.line(x+5,104,x+5,568,gilt[4],2);}
  curtain(b,42,69,207,426,satin,1);curtain(b,1693,69,207,426,satin,-1);
  for(let i=0;i<3;i++){const x=532+i*263;mirror(b,x,175-i%2*32,153,236);profile(b,x+43,341-i%2*36,2+i*.17,pane);}
 }
};
const step=(b,x,y,w,h,a)=>{b.rect(x,y,w,h,dark[1]);b.rect(x,y,w,3,a[5]);b.rect(x,y+3,w,4,a[3]);for(let u=x+15;u<x+w-7;u+=39)b.line(u,y+3,u+4,y+6,a[1],1);};
export function buildMirrorTheatre(id,w,h){const r=ROOMS[id]??THEATRE_GEOMETRY[id],[a,c,seed]=themes[id],W=r.width+96,H=r.height;
 return bakeScene({seed,view:[w,h],size:[W,H],layers:planes,stages:[{name:'Reflecting theatre scenery and walkable planks',paint({layers:L}){
 const wall=L.flywall.brush({z:.96,occ:0}),flats=L.flats.brush({z:.866,occ:0}),drape=L.drapery.brush({z:.737,occ:0}),art=L.scenery.brush({z:.566,occ:0}),solids=L.treads.brush({z:.455,occ:102});
 wall.rect(0,0,W,H,dark[1]);for(let i=0;i<=W/97;i++){const x=i*97;wall.rect(x,0,6,H,c[1]);wall.rect(x+4,0,1,H,dark[3]);}
 for(let i=0;i<W/213+1;i++){const x=i*213-32,y=H*.36+(i%3)*22;flats.poly([[x,H],[x,y+78],[x+83,y-41],[x+113,y+26],[x+189,y+5],[x+224,H]],c[1]);flats.line(x+3,y+78,x+83,y-40,c[2],3);}
 for(let i=0;i<W/283+1;i++){const x=i*283;drape.poly([[x,0],[x+270,0],[x+203,48+i%2*11],[x+117,68],[x+41,40]],a[1]);drape.line(x+45,39,x+118,66,a[3],2);}
 motifs[id](art,r);
 for(const [x,v] of r.floorSegments??[[0,r.width]])step(solids,x,r.floor,v,H-r.floor,gilt);for(const [x,y,v,d] of [...r.platforms,...r.oneWayPlatforms??[]])step(solids,x,y,v,d,a);
 }}]});}
export function drawMirrorTheatre(r,g,w,motion){const id=g.progress.room,room=ROOMS[id]??THEATRE_GEOMETRY[id],[a,c]=themes[id],b=r.batch.style(face),fx=r.fx.style({blend:'add',lit:false,z:.525});
 const visible=(x,y)=>x>g.camera-85&&x<g.camera+w+85&&y>g.cameraY-100&&y<g.cameraY+444;
 const q=theatreSpotlightAt(id,g.tick,motion);if(visible(q.x,q.y)){fx.band(q.x-57,q.y-161,q.x,q.y,7,q.width,c[5],.13);fx.rect(q.x-q.width*.4,q.y-1,q.width*.8,2,c[5],.24);}
 for(const d of room.passages){const {x,y}=d.at;if(!visible(x,y))continue;
 const open=canUsePassage(g.progress,d);
 if(d.requires==='theatreCurtain'&&!open&&id==='boundaryCastle')continue;
 const seam=THEATRE_SEAMS[id];const nearby=seam?.gate!==d.link||g.progress.discovered?.includes(d.link)||(g.player&&Math.abs(g.player.x-x)<40&&Math.abs(g.player.y-y)<48)||theatreSeamAt(id,g.player??{x:-999,y:-999},false);
 if(!nearby){b.line(x-7,y-25,x-7,y-7,2,a[3]);b.rect(x-6,y-14,6,2,c[4]);continue;}
 b.poly([[x-20,y],[x-20,y-33],[x-11,y-46],[x+11,y-46],[x+20,y-33],[x+20,y]],dark[0]);b.line(x-20,y-34,x-9,y-45,3,(open?gilt:dark)[4]);b.line(x+9,y-45,x+20,y-34,3,(open?gilt:dark)[4]);b.rect(x-20,y-32,3,32,a[3]);b.rect(x+17,y-32,3,32,a[3]);b.rect(x-9,y-45,18,3,(open?gilt:dark)[5]);}
 for(const m of room.movingPlatforms??[]){const [x,y,v,d]=movingPlatformAt(m,g.tick);if(!visible(x+v/2,y))continue;b.rect(x,y,v,d,gilt[2]);b.rect(x,y,v,3,gilt[5]);for(let u=x+6;u<x+v-4;u+=23)b.line(u,y+4,u+9,y+10,2,dark[1]);}
 if(visible(room.save.x,room.save.y))r.addLight({x:room.save.x,y:room.save.y-22,color:hexToLinear(gilt[5]),radius:78,intensity:.65,kind:'point'});
}
