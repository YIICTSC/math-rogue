import {assetUrl} from '../../utils/assetPaths';
import {ROSTER,SPECIALS,type Match,type Fighter} from './engine';
type Point={x:number;y:number};type Project=(x:number,y:number,z:number)=>Point;
const kana=['あさやけの せんこう','りゅうせいステップ','こうりん はんのう','ひしょうの きせき','すいふうの わ','きょうそうの なみ'];
const palette=[['#fff1a5','#ff914d'],['#d1dcff','#8375ff'],['#d0fcff','#63ccff'],['#fff4b2','#ff943b'],['#e3ffd0','#67e391'],['#fbe3ff','#e985df']];
const ease=(v:number)=>Math.max(0,Math.min(1,v));
export class SuperEffects{
 readonly canvas=document.createElement('canvas');private readonly ctx=this.canvas.getContext('2d')!;private readonly portrait:HTMLImageElement[]=[];private w=1;private h=1;private ratio=1;
 private reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 constructor(host:HTMLElement,private lang:number){this.canvas.className='clash-super-fx';this.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';host.appendChild(this.canvas);for(const h of ROSTER){const im=new Image();im.src=assetUrl(`sprites/after-school-poker/portraits/${h.id}.webp`);this.portrait.push(im);}}
 resize(w:number,h:number){this.w=w;this.h=h;this.ratio=Math.min(1.5,devicePixelRatio||1);this.canvas.width=Math.round(w*this.ratio);this.canvas.height=Math.round(h*this.ratio);}
 private arc(p:Point,r:number,a:number,b:number,color:string,width:number,alpha:number){const c=this.ctx;c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.arc(p.x,p.y,r,a,b);c.stroke();}
 private glow(p:Point,r:number,color:string,alpha:number){if(r<=0)return;const c=this.ctx,g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.24,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(p.x-r,p.y-r,r*2,r*2);}
 private beam(from:Point,to:Point,r:number,core:string,color:string,alpha:number){const c=this.ctx;const dy=to.y-from.y,dx=to.x-from.x,len=Math.max(1,Math.hypot(dx,dy));c.save();c.translate(from.x,from.y);c.rotate(Math.atan2(dy,dx));const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,'transparent');g.addColorStop(.24,color);g.addColorStop(.49,core);g.addColorStop(.51,'#ffffff');g.addColorStop(.76,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.globalAlpha=alpha;c.beginPath();c.moveTo(0,-r*.16);c.quadraticCurveTo(len*.45,-r,len,-r*.56);c.quadraticCurveTo(len+r*.7,0,len,r*.56);c.quadraticCurveTo(len*.45,r,0,r*.16);c.fill();c.restore();this.glow(to,r*.85,color,alpha*.95);}
 private cutin(f:Fighter,age:number){if(age>12)return;const c=this.ctx,w=this.w,h=this.h,[core,color]=palette[f.hero];const a=age<8?.92:(12-age)/4*.92;const bar=Math.min(h*.28,136),top=h*.17;const dir=f.face>0?1:-1;const x=dir>0?0:w;const img=this.portrait[f.hero];c.save();c.globalAlpha=a;const grad=c.createLinearGradient(0,top,w,top+bar);grad.addColorStop(0,'#081019');grad.addColorStop(.5,'#172238');grad.addColorStop(1,color);c.fillStyle=grad;c.beginPath();c.moveTo(0,top+bar*.22);c.lineTo(w,top);c.lineTo(w,top+bar*.78);c.lineTo(0,top+bar);c.closePath();c.fill();c.clip();if(img.complete&&img.naturalWidth){const size=Math.min(w*.38,bar*1.22);c.drawImage(img,0,0,img.naturalWidth/6,img.naturalHeight,dir>0?0:w-size,top-4,size,bar*1.08);}c.fillStyle=core;c.textAlign=dir>0?'left':'right';const tx=dir>0?Math.min(w*.41,bar*1.34):w-Math.min(w*.41,bar*1.34);c.font=`900 italic ${Math.max(12,Math.min(22,w*.04))}px system-ui`;c.fillText('SUPER SPECIAL',tx,top+bar*.33);c.fillStyle='white';c.strokeStyle='#0a1329';c.lineWidth=3;c.font=`1000 ${Math.max(17,Math.min(36,w*.052))}px system-ui`;const title=this.lang===1?ROSTER[f.hero].techEn:this.lang===2?kana[f.hero]:ROSTER[f.hero].tech;c.strokeText(title,tx,top+bar*.72,w*.56);c.fillText(title,tx,top+bar*.72,w*.56);c.restore();}
 draw(s:Match,project:Project){const c=this.ctx;c.setTransform(this.ratio,0,0,this.ratio,0,0);c.clearRect(0,0,this.w,this.h);let style='none';for(const f of s.fighters){if(f.move!=='skill'||f.hp<=0)continue;const p=SPECIALS[f.hero],age=f.age,face=f.face,[core,color]=palette[f.hero];style=p.style;const origin=project(f.x+face*.42,f.y+1.12,f.z),foot=project(f.x,.03,f.z),unit=Math.max(18,Math.abs(project(f.x,1,f.z).y-foot.y));const pulse=ease(age/p.wind);c.save();c.globalCompositeOperation='lighter';
  if(age<p.wind){this.glow(origin,unit*(.34+.7*pulse),color,.28+.38*pulse);for(let k=0;k<3;k++)this.arc(origin,unit*(.28+(.10*k)+pulse*.12),age*.08+k*2,age*.08+k*2+2.1,core,1.7+k*.6,.35+pulse*.2);}
  if(age>=p.wind){
   if(p.style==='prism'||p.style==='resonance'){
    for(const strike of p.strikes){const t=age-strike.at;if(t<0||t>=strike.window+7)continue;const dist=Math.min(strike.reach,.8+t*(strike.travel??.2));const target=project(f.x+face*dist,f.y+1.18,f.z);const a=1-ease((t-strike.window)/7);
     if(p.style==='prism'){this.beam(origin,target,unit*.68,core,color,.85*a);for(let k=0;k<6;k++){const q=(k+1)/7;const mid={x:origin.x+(target.x-origin.x)*q,y:origin.y+(target.y-origin.y)*q};this.arc(mid,unit*(.33+.27*q),-.9+q,2.1+q,core,1.8,.45*a);}}
     else {for(let k=0;k<4;k++){const q=ease((t-k*2)/strike.window);if(q===0)continue;const mid={x:origin.x+(target.x-origin.x)*q,y:origin.y+(target.y-origin.y)*q};this.arc(mid,unit*(.24+.45*q),-1.25,1.25,core,Math.max(1,4*(1-q)),a*.9);this.arc(mid,unit*(.30+.5*q),1.9,4.38,color,2,a*.52);this.glow(mid,unit*.35,color,.32*a);}}
    }
   }else if(p.style==='gale'){
    const center=project(f.x+face*1.0,f.y+.9,f.z);for(let k=0;k<6;k++){const t=age*.14+k*1.02,rad=unit*(.46+k*.12);this.arc(center,rad,t,t+1.55,k%2?color:core,2+k*.55,.64*(1-ease((age-63)/20)));const q={x:center.x+Math.cos(t)*rad,y:center.y+Math.sin(t)*rad*.63};this.glow(q,unit*.10,color,.62);}
   }else {
    for(const strike of p.strikes){const dt=age-strike.at;if(dt<-3||dt>12)continue;const a=1-ease(Math.max(0,dt)/12),pt=project(f.x+face*Math.min(1.0,strike.reach*.62),f.y+(p.style==='skyline'?1.15+Math.sin(age*.13)*.45:1.12),f.z);this.glow(pt,unit*(.35+.33*a),color,.75*a);const arcStart=p.style==='skyline'?-.9-dt*.10:face>0?-1.2+dt*.10:1.9-dt*.10;this.arc(pt,unit*(.55+.12*Math.max(0,dt)),arcStart,arcStart+2.5,color,Math.max(1.5,8*a),a*.8);this.arc(pt,unit*.48,arcStart,arcStart+2.2,core,Math.max(1,3*a),a);if(!this.reduced){for(let k=0;k<6;k++){const z=(k-2.5)*unit*.11;c.globalAlpha=a*.45;c.strokeStyle=core;c.lineWidth=1.6;c.beginPath();c.moveTo(pt.x-face*unit*(1.5+k*.11),pt.y+z);c.lineTo(pt.x-face*unit*.24,pt.y+z*.62);c.stroke();}}}
   }
  }
  c.restore();this.cutin(f,age);
 }
 this.canvas.dataset.specialStyle=style;
 }
 dispose(){this.canvas.remove();}
}
