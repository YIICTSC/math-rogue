// The bells and gantries are baked only when entering. The telegraph and its
// clapper use simulation coordinates, not screen coordinates or decorative art.
import { bakeScene, hexToLinear, makeStyle } from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { CANTOR_CORE, CANTOR_FORK, CANTOR_LEFT, CANTOR_RIGHT, cantorBand } from './echoCantor';
import { ROOMS } from './world';

const night=[0x141a39,0x252b50,0x393d66,0x585375,0x796882,0xa27f8d,0xca9c99];
const slate=[0x172436,0x243b4c,0x365364,0x53717a,0x78979b,0xb5c9b9];
const brass=[0x362336,0x5b3944,0x855448,0xb37b51,0xdda866,0xffda91,0xfff2bc];
const chime=[0x234a58,0x387180,0x68a4aa,0x98d7cc,0xd8ffdf];
export const belfryRamps=[night,slate,brass,chime];
const layers=[
  {name:'dusk',z:.98,parallax:.16,occ:0},{name:'spires',z:.86,parallax:.36,occ:0},
  {name:'arches',z:.73,parallax:.67,occ:0},{name:'castings',z:.57,parallax:1,occ:0},
  {name:'paving',z:.46,parallax:1,occ:150},
];
const metal=makeStyle({z:.401,occ:22,shade:'bevel'});
const enamel=makeStyle({z:.394,occ:0,emis:107,shade:'flat'});
const amber=hexToLinear(brass[5]), mint=hexToLinear(chime[3]);
const rand=(i,j)=>((Math.imul(i+71,48187)^Math.imul(j+11,95369))>>>0)%997/997;

function casting(b,x,y,w,h){
  // Cast crown, flared sound bow and lighter lip. Six sizes share a shape;
  // the skyline is subordinate to the guardian in the playable strip.
  const p=(dx,dy)=>[x+dx*w,y+dy*h];
  b.poly([p(-.12,0),p(.12,0),p(.29,.23),p(.34,.61),p(.49,.83),p(.5,.94),p(-.5,.94),p(-.49,.83),p(-.34,.61),p(-.29,.23)],brass[1]);
  b.poly([p(-.12,.03),p(.07,.03),p(.2,.29),p(.25,.66),p(.38,.84),p(-.43,.84),p(-.3,.65),p(-.26,.26)],brass[3]);
  b.poly([p(-.16,.16),p(-.07,.09),p(-.13,.61),p(-.25,.76)],brass[4]);
  b.rect(x-w*.48,y+h*.85,w*.96,Math.max(2,h*.055),brass[5]);
  b.rect(x-w*.12,y+h*.93,w*.24,Math.max(2,h*.07),brass[2]);
}
export function buildEchoBelfry(w,h){
  const room=ROOMS.echoBelfry, end=room.width+188, floor=room.floor, height=room.height??h;
  return bakeScene({seed:81937,view:[w,h],size:[end,height],layers,stages:[
    {name:'blue hour above the town',paint({layers:L}){
      const b=L.dusk.brush({z:.977,occ:0});
      for(let y=0;y<height;y+=14)b.rect(0,y,b.w,14,night[Math.min(6,Math.floor(y/47))]);
      for(let i=0;i<105;i++)b.rect(rand(i,91)*b.w,11+rand(i,21)*156,i%7===0?2:1,1,i%7===0?brass[5]:night[5]);
      b.disc(237,89,27,night[5]);b.disc(234,86,24,brass[5]);b.disc(226,80,21,night[2]);
      const far=L.spires.brush({z:.863,occ:0});
      for(let i=-1;i<18;i++){
        const x=i*111, y=210-rand(i,31)*42, cap=10+i%3*3, wide=22+rand(i,10)*23;
        far.rect(x-wide,y,wide*2,130,night[2]);
        far.poly([[x-wide-5,y+3],[x-6,y-cap],[x,y-cap-22],[x+5,y-cap],[x+wide+5,y+3]],night[2]);
        for(let j=-1;j<=1;j++)far.rect(x+j*9-1,y+17,3,10,j===0?night[5]:night[3]);
        far.poly([[x+wide,y+42],[x+73,y+24],[x+121,y+47],[x+121,330],[x+wide,330]],night[3]);
      }
    }},
    {name:'open bell arcade and roof trusses',paint({layers:L}){
      const b=L.arches.brush({z:.728,occ:0});
      for(let i=-1;i<13;i++){
        const x=i*174, arch=[[x+8,174],[x+8,132],[x+20,100],[x+49,73],[x+87,60],[x+125,73],[x+154,100],[x+166,132],[x+166,174]];
        for(let k=1;k<arch.length;k++){
          const [a,c]=arch[k-1],[d,e]=arch[k];
          b.line(a,c,d,e,slate[1],17);b.line(a,c-6,d,e-6,slate[3],4);
        }
        b.rect(x-6,166,20,136,slate[1]);b.rect(x-5,166,3,135,slate[3]);
        b.rect(x-9,161,27,8,slate[2]);b.rect(x-9,170,27,2,brass[3]);
        for(let j=0;j<4;j++)b.rect(x-5,189+j*29,17,2,slate[0]);
        b.line(x,49,x+87,14,slate[1],8);b.line(x+87,14,x+174,49,slate[1],8);
        b.rect(x,47,174,6,slate[2]);b.line(x+87,16,x+87,48,slate[2],5);
      }
      const c=L.castings.brush({z:.574,occ:0});
      for(const [x,y,wide,tall] of [[230,89,68,58],[405,108,48,41],[655,88,62,55],[840,54,94,76],[1026,90,62,54],[1194,106,45,39]]){
        c.line(x,0,x,y+4,slate[1],4);c.line(x-12,y-12,x+12,y-12,brass[3],5);
        casting(c,x,y,wide,tall);
      }
      // The tuning fork has two bright prongs at the actual interaction point.
      const {x,y}=CANTOR_FORK;
      c.rect(x-13,y-5,26,5,slate[2]);c.rect(x-3,y-28,6,24,brass[3]);
      c.line(x-8,y-49,x-8,y-31,brass[5],4);c.line(x+8,y-49,x+8,y-31,brass[5],4);
      c.line(x-8,y-31,x,y-23,brass[4],4);c.line(x+8,y-31,x,y-23,brass[4],4);
      const d=room.passages[0]?.at;
      if(d){
        c.rect(d.x-15,d.y-48,30,48,slate[0]);
        c.poly([[d.x-15,d.y-47],[d.x-12,d.y-57],[d.x,d.y-64],[d.x+12,d.y-57],[d.x+15,d.y-47]],slate[0]);
        c.line(d.x-16,d.y,d.x-16,d.y-50,slate[3],4);c.line(d.x+16,d.y,d.x+16,d.y-50,slate[3],4);
        c.line(d.x-16,d.y-50,d.x,d.y-66,slate[3],4);c.line(d.x,d.y-66,d.x+16,d.y-50,slate[3],4);
      }
      const p=L.paving.brush({z:.453,occ:150});
      p.rect(0,floor,end,height-floor,slate[1]);
      for(let row=0;row<4;row++)for(let i=-1;i<=end/54;i++){
        const x=i*54+(row%2)*27,y=floor+5+row*16,shade=rand(i,row+8)>.6?slate[2]:slate[1];
        p.rect(x,y,52,14,shade);p.rect(x+2,y+1,45,1,slate[3]);
      }
      p.rect(0,floor,end,3,slate[4]);p.rect(0,floor+3,end,2,brass[2]);
      for(let x=CANTOR_LEFT;x<=CANTOR_RIGHT;x+=22)p.rect(x,floor+1,7,2,brass[4]);
    }},
  ]});
}

function sonar(r,x,y,bright){
  const b=r.batch.style(enamel), hue=bright?brass[5]:chime[2];
  b.poly([[x,y-10],[x+8,y],[x,y+9],[x-8,y]],bright?brass[2]:slate[1]);
  b.poly([[x,y-7],[x+5,y],[x,y+6],[x-5,y]],hue);b.rect(x-1,y-4,2,7,chime[4]);
}
export function drawEchoBelfry(r,game,viewWidth,motion){
  const {camera,tick,progress,cantor}=game, phase=motion?tick/60:0, {x,y}=CANTOR_CORE;
  const visible=(a,pad=70)=>a>camera-pad&&a<camera+viewWidth+pad;
  const fx=r.fx.style({blend:'add',lit:false,z:.405});
  if(visible(CANTOR_FORK.x)){
    r.addLight({x:CANTOR_FORK.x,y:CANTOR_FORK.y-34,color:progress.belfryMemory?mint:amber,intensity:.75,radius:54,kind:'point'});
    if(!cantor&&!progress.belfryMemory)fx.ring(CANTOR_FORK.x,CANTOR_FORK.y-41,15,1,chime[3],.50);
  }
  if(!cantor){
    if(visible(x)&&progress.belfryMemory){
      // A permanent constellation replaces the sentinel when the echoes settle.
      const pts=[[-27,-21],[-14,-36],[0,-32],[13,-49],[27,-41]];
      for(let i=0;i<pts.length;i++){
        const [dx,dy]=pts[i];if(i){const [a,b]=pts[i-1];fx.line(x+a,y+b,x+dx,y+dy,1,chime[3],.55);}
        fx.star(x+dx,y+dy,3,chime[4],.8,1);
      }
      r.addLight({x,y:y-37,color:mint,intensity:.67,radius:62,kind:'point'});
    }
    return;
  }
  const low=cantor.tone==='low',open=cantor.mode==='open',live=cantor.mode==='sweep';
  const hue=low?brass[5]:chime[3];
  if(!open){
    const a=Math.max(CANTOR_LEFT,Math.floor(camera)-5),b=Math.min(CANTOR_RIGHT,Math.ceil(camera+viewWidth)+5);
    // Preview and danger use the same boundaries as the body collision band.
    // Dashes (future) become a solid ribbon (active); never rely on color.
    if(a<b){
      const [top,bottom]=cantorBand(cantor.tone),mid=(top+bottom)/2;
      if(live){fx.rect(a,top,b-a,bottom-top,hue,.22);fx.line(a,top,b,top,2,hue,.82);fx.line(a,bottom-1,b,bottom-1,2,hue,.82);}
      for(let u=CANTOR_LEFT+Math.max(0,Math.floor((a-CANTOR_LEFT)/24))*24;u<b;u+=24){
        const start=Math.max(a,u),end=Math.min(b,u+12);
        if(start<end)fx.line(start,mid,end,mid,live?3:1,hue,live?.7:.58);
        if(u>=a&&u+11<b){
          const sign=low?-1:1;fx.line(u+2,mid-sign*2,u+6,mid+sign*3,1,hue,.69);fx.line(u+6,mid+sign*3,u+10,mid-sign*2,1,hue,.69);
        }
      }
    }
  }
  if(!visible(x,100))return;
  const b=r.batch.style(metal);
  // Slotted bell mask, three brass pipes per side and an exposed clapper.
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const u=x+side*(25+j*8),v=y-46-j*7+(motion?Math.round(Math.sin(phase*2+j)*2):0);
      b.line(x+side*9,y-40,u,v,4,slate[3]);b.line(u,v-8,u,v+9-j,5,brass[3]);b.line(u-side,v-7,u-side,v+4-j,1,brass[5]);
    }
  }
  b.poly([[x-17,y-44],[x-13,y-57],[x-4,y-64],[x+5,y-64],[x+15,y-55],[x+18,y-41],[x+25,y-28],[x-25,y-28]],brass[1]);
  b.poly([[x-15,y-43],[x-10,y-55],[x-3,y-59],[x+7,y-55],[x+11,y-40],[x+18,y-32],[x-19,y-32]],brass[3]);
  b.rect(x-15,y-48,30,6,slate[0]);b.rect(x-10,y-46,7,2,hue);b.rect(x+4,y-46,7,2,hue);
  b.line(x-24,y-29,x+24,y-29,3,brass[5]);b.line(x,y-28,x,y-5,3,brass[2]);
  sonar(r,x,y,open);
  if(open){fx.ring(x,y,15,2,brass[5],.85);fx.star(x,y,7,brass[6],.62,1);}
  if(cantor.hit>0)fx.ring(x,y,20,2,chime[4],.78);
  r.addLight({x,y,color:open?amber:mint,intensity:open?1.03:.56,radius:open?69:48,kind:'point'});
}
