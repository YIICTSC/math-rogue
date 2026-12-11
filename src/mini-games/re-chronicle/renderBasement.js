import {
  bakeReflection, bakeScene, formBevel, formPlane, hexToLinear, makeStyle, mixHex,
  paintSurface, patternOf, shapePoly, shapeRect,
} from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ALL_RELAYS } from './save';
import { BASEMENT_GATE, ROOMS, STAR_RELAYS } from './world';

const basalt = [0x080c1b,0x121b31,0x1d2f49,0x2f4861,0x43687c,0x638893,0x8db4ad];
const roots = [0x101521,0x191c2b,0x30283c,0x4d3447,0x72504f,0x96735a];
const metal = [0x172c35,0x24434a,0x39615e,0x578878,0x80a695,0xb2c4a4];
const water = [0x0c2237,0x102f45,0x164650,0x236269,0x347f7e,0x69bbb1];
const gold = [0x503545,0x915242,0xbe7650,0xf5b964,0xffe7ac];
export const basementRamps = [basalt,roots,metal,water,gold];

const crystalLight = hexToLinear(0x5be6d1);
const lanternLight = hexToLinear(0xffcb76);
const damp = { ramp: basalt, body: 2, pattern: patternOf('grain', { seed: 912, step: -1 }),
  light: { receive: .88, gloss: .36 } };
const hewn = { ...damp, body: 3, occ: 200 };
const oxidized = { ramp: metal, body: 2, light: { receive: 1, gloss: .48 } };
const flood = { ramp: water, body: 2, pattern: patternOf('streaks',{cell:[17,5],seed:23}),
  light: { reflect: .44, receive: .45, gloss: .62 } };
const wetLine = 326;
const seams = [
  { x: 137, y: 189 }, { x: 316, y: 137 }, { x: 514, y: 252 }, { x: 670, y: 112 },
  { x: 860, y: 208 }, { x: 1020, y: 176 }, { x: 1156, y: 270 }, { x: 1302, y: 113 },
];
const gateStyle = makeStyle({ z: .415, occ: 160, shade: 'bevel', emis: 0 });
const runeStyle = makeStyle({ z: .396, occ: 0, shade: 'flat', emis: 125 });
const socketStyle = makeStyle({ z: .46, occ: 42, shade: 'bevel', emis: 0 });
const tangleDepths = [
  { name:'depth',z:.88,parallax:.28,occ:0 }, { name:'cavern',z:.76,parallax:.52,occ:0 },
  { name:'vault',z:.66,parallax:.83,occ:0 }, { name:'pipes',z:.54,parallax:1,occ:0 },
  { name:'path',z:.46,parallax:1,occ:150 }, { name:'water',z:.30,parallax:1.03,occ:0 },
  { name:'foreground',z:.24,parallax:1.14,occ:0 },
];
const variation = (i, n) => ((Math.imul(i+217, 70309) ^ Math.imul(n+11, 98981)) >>> 0) % 509 / 509;

function bevel(layer,x,y,w,h,material,z=.46) {
  const s=shapeRect(x,y,w,h);
  paintSurface(layer,s,formBevel(s,{width:3}),material,{z});
}

function facet(layer,x,y,height,width,flip) {
  const left=x-width/2, right=x+width/2, tip=x+flip*width*.30, top=y-height;
  layer.poly([[left,y],[left+3,top+11],[tip,top],[right,top+height*.53],[right-2,y]],metal[3]);
  layer.tri(left,y,tip,top,x+3,y,water[4]);
  layer.tri(tip,top,right,top+height*.53,x+3,y,metal[2]);
  layer.line(tip,top,left+3,top+11,water[5]);
}

function softenCorners(points) {
  const samples=[points[0]];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1], [nx,ny]=points[i];
    samples.push([x*.78+nx*.22,y*.78+ny*.22],[x*.22+nx*.78,y*.22+ny*.78]);
  }
  return [...samples,points.at(-1)];
}

function tendril(layer, points, width) {
  const curved=softenCorners(points);
  layer.strip(curved, t=>Math.max(2,width*(1-t*.91)+Math.sin(t*17)*2),roots[1]);
  layer.strip(curved.map(([x,y])=>[x-2,y-3]), t=>Math.max(1,width*.48*(1-t)+.5),roots[3]);
  for(let strand=0;strand<4;strand++){
    const fibers=curved.map(([x,y],i)=>{
      const offset=(strand-1.5)*width*.18*(1-i/curved.length)+Math.sin(i*1.9+strand)*2;
      return [x+offset*.65,y+offset];
    });
    layer.strip(fibers,t=>Math.max(1,(1-t)*(2+strand*.35)),strand%2?roots[2]:roots[4]);
  }
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i];
    const branch=softenCorners([[x-3,y],[x-19+i*1.7,y+10],[x-24+i*2,y+28+i*4],[x-29+i*3,y+36+i*7]]);
    layer.strip(branch,t=>Math.max(1,width*.15*(1-t)),roots[2]);
    layer.line(x+2,y-2,x+15,y-11-i*3,roots[2],2);
  }
}

const courses = {...damp,body:2,pattern:patternOf('courses',{seed:72,cell:[34,15],step:-1,relief:2})};
function vaultedArch(wall, x, spring, radius, height) {
  const left=x-radius-12,right=x+radius+12;
  for(const side of [left-4,right-17]){
    bevel(wall,side,spring,22,301-spring,courses,.663);
    wall.brush({z:.654,occ:0}).rect(side-4,spring-5,29,5,basalt[3]);
    wall.rect(side-2,284,25,13,basalt[2]);
    wall.line(side+1,spring+11,side+1,280,basalt[4]);
    for(let y=spring+19;y<280;y+=18)wall.line(side+2,y,side+20,y+1,basalt[1]);
  }
  const arc=(a,r,h)=>[x+Math.cos(a)*r,spring-Math.sin(a)*h];
  wall.brush({z:.665,occ:0});
  wall.strip(Array.from({length:20},(_,i)=>arc(i*Math.PI/19,radius+10,height+10)),23,basalt[1]);
  for(let i=0;i<13;i++){
    const a=i*Math.PI/13+.012,b=(i+1)*Math.PI/13-.016;
    const tone=i%4===0?4:i%3===1?3:2;
    const outerA=arc(a,radius+20,height+15),outerB=arc(b,radius+20,height+15);
    const innerA=arc(a,radius,height),innerB=arc(b,radius,height);
    wall.poly([outerA,outerB,innerB,innerA],basalt[tone]);
    wall.line(...outerA,...outerB,basalt[tone+1],1);
    wall.line(...innerA,...innerB,basalt[1],2);
  }
  const crownX=x-7,crownY=spring-height-23;
  bevel(wall,crownX,crownY,15,24,{...courses,body:3},.65);
}

export function buildBasement(viewWidth, viewHeight) {
  const map=ROOMS.basement, w=map.width;
  return bakeScene({ seed:1089,view:[viewWidth,viewHeight],size:[w+100,viewHeight],layers:tangleDepths,stages:[
    { name:'drowned depth',paint({layers}){
      const back=layers.depth.brush({z:.93,occ:0});
      for(let y=0;y<viewHeight;y++){
        const depth=Math.min(3,Math.max(0,Math.floor((y-42)/65)));
        back.rect(0,y,back.w,1,basalt[depth]);
      }
      const col=layers.cavern.brush({z:.76,occ:0});
      for(let i=0;i<25;i++){
        const x=i*72, tip=93+Math.round(variation(i,3)*95), half=22+Math.round(variation(i,9)*28);
        col.poly([[x-half,0],[x+half+11,0],[x+half,76],[x+12,tip],[x-10,tip-12],[x-half-9,70]],basalt[i%4?1:2]);
        col.line(x-half+2,45,x-5,tip-17,basalt[2],2);
        for(let j=0;j<5;j++){
          const ry=95+Math.round(variation(i,j+20)*80),rx=x-30+Math.round(variation(i,j+12)*56);
          col.line(rx,ry,rx+5+j*2,ry-4-j%3,basalt[j%3?1:2],2);
        }
        col.poly([[x-28,293],[x-22,235],[x+1,201+variation(i,6)*35],[x+20,242],[x+43,306]],basalt[1]);
      }
      for (let i=0;i<8;i++) {
        const x=82+i*167,y=181+(i%3)*13;
        col.line(x,y,x+7,y-12,water[2],3);
        col.line(x+28,y+9,x+44,y+5,metal[2],2);
      }
    }},
    { name:'brick vault and root canopy',paint({layers}){
      const wall=layers.vault.brush({z:.66,occ:0});
      wall.rect(0,0,wall.w,30,basalt[1]);
      for(let x=18;x<w+90;x+=185){
        const rise=63+Math.round(variation(x,2)*28),spring=161+Math.round(variation(x,8)*23);
        const shoulder=shapePoly([[x-86,0],[x+84,0],[x+79,spring-32],[x+62,spring-67],
          [x+26,spring-rise-13],[x-8,spring-rise-20],[x-42,spring-rise+5],[x-73,spring-35]]);
        paintSurface(wall,shoulder,formBevel(shoulder,{width:4}),courses,{z:.67});
        vaultedArch(wall,x,spring,49+Math.round(variation(x,4)*11),rise);
        for(let j=0;j<7;j++){
          const px=x-54+Math.round(variation(x,j+11)*108), py=12+Math.round(variation(x,j+35)*37);
          wall.brush({z:.655,occ:0}).line(px,py,px+8+j%4*2,py+Math.round(variation(j,x)*4),basalt[3],2);
        }
      }
      const rootLayer=layers.pipes.brush({z:.55,occ:0});
      tendril(rootLayer,[[170,-7],[162,43],[131,74],[122,158],[75,224],[89,280],[58,300]],39);
      tendril(rootLayer,[[-20,36],[94,42],[166,91],[247,103],[351,76],[423,118],[495,153]],34);
      tendril(rootLayer,[[441,0],[515,39],[619,73],[708,70],[766,118],[840,124],[930,201]],52);
      tendril(rootLayer,[[1180,-18],[1153,37],[1122,90],[1044,123],[1001,176],[963,231]],43);
      tendril(rootLayer,[[1280,3],[1294,66],[1245,118],[1272,208],[1204,269]],29);
    }},
    { name:'copper plumbing and ladders',paint({layers}){
      const pipe=layers.pipes;
      for(const [x,y,len] of [[32,186,182],[212,158,238],[449,186,91],[756,153,107],[862,114,210],[1114,227,187]]){
        bevel(pipe,x,y,len,13,oxidized,.52);
        pipe.brush({z:.51,occ:0}).rect(x+3,y+2,len-6,2,metal[3]);
        for(let pos=x+27;pos<x+len-9;pos+=56){
          bevel(pipe,pos,y-3,7,19,oxidized,.509);
          pipe.rect(pos,y-3,7,2,metal[4]);
          pipe.rect(pos+2,y+11,2,2,roots[4]);
        }
      }
      for(const { at:{x,y} } of map.passages){
        pipe.brush({z:.53,occ:0}).poly([[x-28,y],[x-28,y-49],[x-17,y-66],[x+17,y-66],[x+28,y-52],[x+28,y]],metal[1]);
        bevel(pipe,x-21,y-54,42,49,{...damp,body:0},.52);
        for(const pos of [x-14,x+14])bevel(pipe,pos,y-59,4,55,oxidized,.51);
        for(let i=1;i<=5;i++)pipe.rect(x-12,y-i*9,27,2,metal[4]);
      }
      for(const {x,y} of seams){
        const c=pipe.brush({z:.52,occ:0});
        facet(c,x,y,24,13,1);
        facet(c,x-9,y+1,13,7,-1);
        facet(c,x+8,y+1,14,7,1);
      }
      for(const [x,y] of [[map.save.x,map.floor],[288,map.floor]]){
        bevel(pipe,x-21,y-12,42,10,oxidized,.51);
        pipe.rect(x-15,y-16,30,3,metal[3]);
      }
    }},
    { name:'traction and submerged supports',paint({layers}){
      const path=layers.path;
      for(const [x,y,width,h] of [[0,map.floor,w,25],...map.platforms]){
        bevel(path,x,y,width,h,hewn);
        path.brush({z:.436,occ:190}).rect(x,y,width,2,metal[4]);
        path.rect(x,y+2,width,2,basalt[4]);
        for(let j=x+15;j<x+width-6;j+=25){
          path.line(j,y+4,j+2,y+h-3,basalt[2],2);
          path.rect(j+3,y+5,5,1,metal[2]);
          if(h>15){
            const notch=3+Math.round(variation(j,y)*6);
            path.line(j+9,y+6,j+9+notch,y+9,basalt[4],2);
            path.line(j+11,y+15,j+17,y+16,basalt[1],1);
          }
        }
      }
      const pool=layers.water;
      paintSurface(pool,shapeRect(0,wetLine,pool.w,viewHeight-wetLine),
        formPlane({origin:[0,viewHeight],horizon:wetLine-12,pitch:42}),flood,{z:.301});
      for(let x=38;x<w;x+=147){
        bevel(pool,x,303,21,wetLine-303,oxidized,.299);
        pool.brush({z:.297,occ:0}).rect(x+2,320,17,4,metal[4]);
      }
      bakeReflection(pool,pool,{axis:'y',line:wetLine,onMat:true,jitter:1,gap:.16,tone:(c,under,r)=>mixHex(under,c,r)});
      pool.brush({z:.297,occ:0}).rect(0,wetLine,pool.w,1,water[4]);
    }},
    { name:'foreground roots',paint({layers}){
      const fg=layers.foreground.brush({z:.24,occ:0});
      for(const [x,y,width] of [[12,333,57],[185,345,40],[388,348,52],[699,343,48],[911,341,78],[1200,330,61]]){
        fg.poly([[x-30,360],[x,y+7],[x+width*.56,y],[x+width,y+8],[x+width+27,360]],basalt[0]);
        fg.line(x,y+7,x+width*.56,y,basalt[3],2);
        for(let j=0;j<4;j++)fg.line(x+10+j*5,359,x+j*8,y-6-variation(x,j)*10,roots[j?2:3],2);
      }
    }},
  ]});
}

export function drawBasement(r, game, viewWidth, motion) {
  const { camera, tick, progress }=game, time=tick/60;
  const inView=x=>x>camera-115 && x<camera+viewWidth+115;
  const fx=r.fx.style({ blend:'add',lit:false,z:.295 });
  for(const {x,y} of seams){
    if(!inView(x))continue;
    r.addLight({x,y:y-12,color:crystalLight,intensity:.90,radius:99,kind:'point'});
    fx.glow(x,y-11,15,0x65e2d7,.21);
    if(motion){
      for(let i=0;i<6;i++){
        const dx=(i-2.5)*4, ypx=wetLine+4+i*3;
        const pulse=(1+Math.sin(time*3+x+i*.8))/2;
        fx.rect(x*.971+dx,ypx,4+Math.round(pulse*8),1,water[5],.09+.20*pulse);
      }
    }
  }
  const sluiceOpen=progress.relays===ALL_RELAYS;
  const [x,y,width,height]=BASEMENT_GATE;
  const b=r.batch;
  b.style(socketStyle).rect(x-6,92,width+12,22,metal[2]);
  b.rect(x-7,107,5,185,metal[3]);
  b.rect(x+width+2,107,5,185,metal[1]);
  if(!sluiceOpen){
    b.style(gateStyle).rect(x,y,width,height,metal[2]);
    for(let ry=y+8;ry<y+height;ry+=19){
      b.rect(x+2,ry,width-4,3,metal[4]);
      b.rect(x+7,ry+3,3,8,metal[0]);
    }
  }
  b.style(runeStyle).rect(x+width/2-2,103,4,5,sluiceOpen?gold[3]:roots[4]);
  for(const { x, y, bit } of STAR_RELAYS){
    if(!inView(x))continue;
    const lit=!!(progress.relays & bit);
    b.style(socketStyle).circle(x,y,12,metal[2]);
    b.rect(x-4,y+12,8,4,metal[3]);
    b.line(x-10,y+9,x-3,y+14,2,metal[3]);
    b.line(x+10,y+9,x+3,y+14,2,metal[3]);
    fx.style({blend:'add',lit:false,z:.39});
    fx.ring(x,y,8,2,lit?gold[3]:water[5],lit?.93:.55);
    fx.star(x,y,lit?10:5,lit?gold[4]:metal[4],lit?.92:.75,2);
    if(lit)r.addLight({x,y,color:lanternLight,intensity:1.4,radius:104,kind:'point'});
  }
  if(sluiceOpen && inView(x))r.addLight({x:x+width/2,y:169,color:lanternLight,intensity:.80,radius:120,kind:'point'});
  if(motion){
    for(const fall of [425,1138]){
      if(!inView(fall))continue;
      fx.style({blend:'add',lit:false,z:.50}).band(fall,172,fall+4,wetLine,2,6,0x619eaa,.25);
      for(let i=0;i<7;i++){
        const rise=(time*85+i*21)%150;
        fx.rect(fall+Math.round(rise*.023),172+rise,1,6,water[5],.24);
      }
      const phase=(time*.7+fall*.081)%1;
      fx.style({z:.292}).ring(fall+4,wetLine+2,6+phase*21,1,water[5],(1-phase)*.55,.2);
    }
  }
}
