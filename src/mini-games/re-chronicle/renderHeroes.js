import slashes from './art/slashes.webp';
import spells from './art/spells.webp';
import {CHRONICLE_TECHNIQUES,meleeReach} from './chronicleCombat.ts';
import ronin from './art/ronin.webp';
import akari from './art/akari.webp';
import star from './art/star.webp';
import {dungeons2Profile,isDungeons2Hero} from './dungeons2Guests';
import ren from './art/ren.webp';
import { hexToLinear } from '../../../.agents/skills/pixelcore/assets/engine/pixelcore.js';

// Each cell is drawn at four samples per world unit. All poses share a
// sole/hip pivot at (128,184), even when the cape or slash extends far out.
const W=288,H=192,scale=4;
const gold=hexToLinear(0xffbf69),ice=hexToLinear(0x76cdff);
const guestUrls=import.meta.glob('./art/dungeons2-*.webp',{eager:true,import:'default'});
// ImageGen sheets, four phases per row. Feather cell edges to suppress stray glow.
function prepareSheet(image){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const ctx=sheet.getContext('2d');
  ctx.drawImage(image,0,0,1024,1024);
  const pixels=ctx.getImageData(0,0,1024,1024);
  for(let i=3;i<pixels.data.length;i+=4){
    const x=(i>>2)&255,y=(i>>12)&255;
    pixels.data[i]*=Math.min(1,x/18,y/18,(255-x)/18,(255-y)/18,pixels.data[i]/180);
  }
  ctx.putImageData(pixels,0,0);
  return sheet;
}
export async function loadHeroSprites(){
  const urls={ronin,akari,star,ren,slashes,spells};
  for(const [path,url] of Object.entries(guestUrls)){
    urls[path.slice('./art/'.length,-'.webp'.length)]=url;
  }
  return Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([id,url])=>{
    const image=new Image();
    image.src=url;
    await image.decode();
    return [id,id==="slashes"||id==="spells"?prepareSheet(image):image];
  })));
}

// Animation uses simulation ticks, so pausing or hit stop freezes every pose.
export function heroFrame(p,magic,release=magic?21:15){
  if(p.hurt)return 16;
  if(p.dash)return p.dash>=8||p.dash<3?1:15;
  if(p.attack>release)return 19;
  if(p.attack>=(magic?release-10:10))return 3;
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
  const design=isDungeons2Hero(hero)?dungeons2Profile(hero).design:null;
  const sheet=art[hero??(magic?'akari':'ronin')];
  // Match projectile release to the same recovery tick as the simulation.
  const i=heroFrame(p,magic||!!design?.ranged,design?.ranged?design.recovery-8:undefined);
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
    ctx.drawImage(sheet,i%4*W,Math.floor(i/4)*H,W,H,x-32,-46,W/scale,H/scale);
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
  function effect(row,frame,x,y,face,gravity,w,h){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(face,gravity);
    ctx.drawImage(row<4?art.slashes:art.spells,frame*256,(row%4)*256,256,256,-w/2,-h/2,w,h);
    ctx.restore();
    dirty.push([x-w/2-1,y-h/2-1,w+2,h+2]);
  }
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
      if(p.attack>=6&&p.attack<=19){
        const reach=meleeReach(hero);
        if(!reach)return;
        const frame=p.attack>17?0:p.attack>15?1:p.attack>=10?2:3;
        const row=hero==='ren'||hero==='dungeons2-aurene'?3:hero==='dungeons2-ignis'?1:hero==='dungeons2-orion'?2:hero==='dungeons2-leon'?6:0;
        const gravity=p.gravity??1;
        effect(row,frame,p.x+p.face*reach*[.24,.41,.55,.6][frame],p.y-16*gravity,p.face,gravity,reach,row===3?34:52);
      }
    },
    technique({cast,finisher}){
      if(!cast)return;
      const {kind,life,range}=CHRONICLE_TECHNIQUES[cast.id];
      const frame=Math.min(3,Math.floor(cast.age*4/life));
      const {x,y,face,gravity}=cast;
      const ultimate=finisher===cast.id;
      if(kind==='cut'){
        effect(ultimate?1:2,frame,cast.fromX+face*range*.55,cast.fromY,face,gravity,range,58);
      }else if(kind==='guard'||kind==='bloom'){
        const size=kind==='guard'?64:range*2;
        effect(ultimate?7:4,frame,x,y,face,gravity,size,size);
      }else{
        effect(ultimate?3:kind==='arc'?4:6,frame,x,y,face,gravity,ultimate?60:34,32);
      }
    },
    bolt(p,hero){
      const arrow=isDungeons2Hero(hero)&&dungeons2Profile(hero).design.style==='bow';
      const frame=p.life<=3?3:Math.min(2,Math.floor((p.age??0)/3));
      effect(arrow?5:4,frame,p.x,p.y,Math.sign(p.vx),1,arrow?37:24,22);
      if(p.guestColor)return;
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
