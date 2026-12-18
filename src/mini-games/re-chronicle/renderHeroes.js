import ronin from './art/ronin.webp';
import akari from './art/akari.webp';
import star from './art/star.webp';
import {dungeons2Profile,isDungeons2Hero} from './dungeons2Guests';
import { assetUrl } from '../../utils/assetPaths';
import { hexToLinear } from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';

// Each cell is drawn at four samples per world unit. All poses share a
// sole/hip pivot at (128,184), even when the cape or slash extends far out.
const W=288,H=192,scale=4;
const gold=hexToLinear(0xffbf69),ice=hexToLinear(0x76cdff);
const guestSprites=new Map();
const loadImage=src=>{const image=new Image();image.src=src;return image;};
function guestImages(hero){
  if(!guestSprites.has(hero)){
    const {design,idle,sheet,color}=dungeons2Profile(hero);
    guestSprites.set(hero,{idle:loadImage(assetUrl(idle)),sheet:loadImage(assetUrl(sheet)),design,color});
  }
  return guestSprites.get(hero);
}
export function preloadGuestSprite(hero){if(isDungeons2Hero(hero))guestImages(hero);}
export async function loadHeroSprites(){
  const [student,witch,bolt,windGuardian]=await Promise.all([ronin,akari,star,assetUrl('sprites/dungeons1/actions/magic-ren-transformed.webp')].map(async url=>{
    const image=new Image();
    image.src=url;
    await image.decode();
    return image;
  }));
  return {ronin:student,akari:witch,star:bolt,ren:windGuardian};
}

// Animation uses simulation ticks, so pausing or hit stop freezes every pose.
export function heroFrame(p,magic){
  if(p.hurt)return 16;
  if(p.dash)return p.dash>=8||p.dash<3?1:15;
  const release=magic?21:15;
  if(p.attack>release)return 19;
  if(p.attack>=(magic?11:10))return 3;
  if(p.attack>5)return 19;
  if(p.swimming)return 18;
  if(!p.grounded){
    if(p.wallGrace>=5&&p.wallSide===p.face)return 17;
    const v=p.vy*p.gravity;
    return v< -6?13:v>3?14:2;
  }
  if(p.landing>=5)return 12;
  if(Math.abs(p.vx)>.35)return 4+Math.floor(p.stride*8)%8;
  return 0;
}

export function paintHero(ctx,art,p,t,motion,magic,hero){
  const guest=isDungeons2Hero(hero)?guestImages(hero):null;
  const ren=hero==='ren'&&art.ren;
  if(ren)magic=false;
  const i=heroFrame(p,magic);
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(p.face,p.gravity??1);
  if(i===0&&motion)ctx.scale(1,1+.012*Math.sin(t*3.6));
  if(i===18){
    ctx.translate(0,-7);
    ctx.rotate(Math.max(-.3,Math.min(.3,p.vy*.05))+(motion?.065*Math.sin(t*7):0));
  }
  if(i===17)ctx.translate(-5,0);
  if(i===19)ctx.translate(p.attack>10?-1.6:1,0);
  if(i===3)ctx.translate(magic?0:2,0);
  if(i===16)ctx.rotate(-.08*Math.sin(p.hurt*Math.PI/16));
  if(p.invulnerable&&!p.dash&&!p.hurt)ctx.globalAlpha=motion?.84+.14*Math.sin(t*22):.86;
  const stamp=x=>{
    if(guest){
      // Dungeons 2 has native side-facing poses in both directions and a fixed sole pivot.
      const facing=p.face>0?2:3, moving=i>=4&&i<12;
      const ranged=!!guest.design.ranged, ready=p.attack>guest.design.recovery-8;
      const row=p.attack>0?(ranged?14:guest.design.style==='blade'?8:4)+Number(!ready):moving?(i-4)%4:!p.grounded?1:-1;
      // ctx is already mirrored by the legacy actor path; undo x mirroring for native directional sprites.
      ctx.save();ctx.scale(p.face,1);
      if(row>=0&&guest.sheet.complete&&guest.sheet.naturalWidth>=384)ctx.drawImage(guest.sheet,facing*96,row*96,96,96,x*p.face-32,-58,64,64);
      else if(guest.idle.complete&&guest.idle.naturalWidth>0){
        const w=guest.idle.naturalWidth/4,h=guest.idle.naturalHeight/2;
        ctx.drawImage(guest.idle,facing*w,0,w,h,x*p.face-32,-60,64,64);
      }
      ctx.restore();
    }else if(ren){
      // The approved painted Dungeons action sheet is 8×8, with a true
      // right-facing side pose in column 2. Retain the same foot pivot.
      const row=p.attack>0?2:(i>=4&&i<12?Math.floor(i/2)%2:0);
      ctx.drawImage(art.ren,192,row*96,96,96,x-32,-52,64,64);
    }else ctx.drawImage(magic?art.akari:art.ronin,i%4*W,Math.floor(i/4)*H,W,H,x-32,-46,W/scale,H/scale);
  };
  if(p.dash&&motion){
    ctx.globalAlpha=.12;stamp(-15);
    ctx.globalAlpha=.25;stamp(-7);
    ctx.globalAlpha=1;
  }
  stamp(0);
  ctx.restore();
  return i;
}

function lighting(r,p,magic){
  const x=Math.round(p.x),y=Math.round(p.y);
  if(p.grounded&&!p.swimming){
    r.fx.style({blend:'alpha',lit:false,z:.355}).ellipse(x,y,12,2,0x140d22,.54);
  }
  if(p.hurt||p.dash||p.attack>(magic?10:9)){
    const impact=p.attack<=(magic?21:15)&&p.attack>0;
    r.addLight({x:x+p.face*(impact?23:2),y:y-19,color:p.hurt||magic?gold:ice,
      intensity:impact?.95:.51,radius:impact?62:46,kind:'point'});
  }
}

export function heroLayer(canvas,art,width,height){
  // Keep the original illustrations out of the low-resolution palette pass.
  const layer=document.createElement('canvas');
  layer.width=width*scale;
  layer.height=height*scale;
  layer.className='rc-illustrations';
  layer.setAttribute('aria-hidden','true');
  const ctx=layer.getContext('2d');
  if(!ctx)throw Error('Illustration canvas unavailable');
  canvas.after(layer);
  const dirty=[];
  return {
    begin(x,y){
      for(const [left,top,w,h] of dirty)ctx.clearRect(left,top,w,h);
      dirty.length=0;
      ctx.setTransform(scale,0,0,scale,-x*scale,-y*scale);
    },
    actor(r,p,t,motion,magic,hero){
      lighting(r,p,magic);
      paintHero(ctx,art,p,t,motion,magic,hero);
      dirty.push([Math.floor(p.x)-60,Math.floor(p.y)-65,120,130]);
    },
    bolt(p){
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.scale(Math.sign(p.vx),1);
      ctx.drawImage(art.star,-14,-5,19,10);
      ctx.restore();
      dirty.push([Math.floor(p.x)-16,Math.floor(p.y)-6,32,12]);
    },
    capture(renderer,zoom){
      renderer.settle();
      const frame=renderer.capture('final');
      const base=document.createElement('canvas');
      base.width=width;base.height=height;
      base.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(frame.data.buffer),width,height),0,0);
      const output=document.createElement('canvas');
      output.width=width*zoom;output.height=height*zoom;
      const target=output.getContext('2d');
      target.imageSmoothingEnabled=false;
      target.drawImage(base,0,0,output.width,output.height);
      target.imageSmoothingEnabled=true;
      target.drawImage(layer,0,0,output.width,output.height);
      return output.toDataURL();
    },
    dispose(){layer.remove();layer.width=layer.height=0;},
  };
}
