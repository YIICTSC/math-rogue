import {assetUrl} from '../../utils/assetPaths';
import {ROSTER,SPECIALS,type Match,type Fighter,type SpecialStyle} from './engine';
import {portraitPath,portraitColumns,HERO_TECH_KANA} from './roster';
import {VFX_RECTS} from './VfxAtlas.generated';
type Point={x:number;y:number};type Project=(x:number,y:number,z:number)=>Point;
const kana=HERO_TECH_KANA;
const palette=[['#fff1a5','#ff914d'],['#d1dcff','#8375ff'],['#d0fcff','#63ccff'],['#fff4b2','#ff943b'],['#e3ffd0','#67e391'],['#fbe3ff','#e985df'],['#fff5b0','#f25555'],['#ffe6f4','#ee87bb'],['#e0f8ff','#54bbec'],['#effbff','#92bffb'],['#f4e8ff','#a69cff'],['#fff2c8','#e9b84d']];
const ease=(v:number)=>Math.max(0,Math.min(1,v));
export class SuperEffects{
 readonly canvas=document.createElement('canvas');private readonly ctx=this.canvas.getContext('2d')!;private readonly portrait:HTMLImageElement[]=[];private readonly art=new Map<SpecialStyle,HTMLImageElement>();readonly loaded:Promise<void>;private drawnFrames:number[]=[];private drawnFaces:number[]=[];private drawnStyle='none';private w=1;private h=1;private ratio=1;
 private reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 constructor(host:HTMLElement,private lang:number,heroes:readonly number[]=ROSTER.map((_,i)=>i)){this.canvas.className='clash-super-fx';this.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';host.appendChild(this.canvas);const pending:Promise<void>[]=[];for(const style of new Set(heroes.map(h=>SPECIALS[h].style))){const im=new Image();this.art.set(style,im);pending.push(new Promise<void>((resolve,reject)=>{im.onload=()=>resolve();im.onerror=()=>reject(new Error('Missing generated VFX '+style));im.src=assetUrl(`sprites/school-clash/vfx/${style}.webp`);}));}this.loaded=Promise.all(pending).then(()=>{});for(const hero of new Set(heroes)){const im=new Image();im.src=assetUrl(portraitPath(ROSTER[hero]));this.portrait[hero]=im;}}
 resize(w:number,h:number){this.w=w;this.h=h;this.ratio=Math.min(1.5,devicePixelRatio||1);this.canvas.width=Math.round(w*this.ratio);this.canvas.height=Math.round(h*this.ratio);}
 private stamp(style:SpecialStyle,frame:number,point:Point,width:number,face:number,alpha:number,angle=0,height?:number){
  const art=this.art.get(style);if(!art?.complete||!art.naturalWidth||alpha<=0)return;const n=Math.max(0,Math.min(8,Math.floor(frame)));const [x,y,w,h]=VFX_RECTS[style][n],c=this.ctx;const hh=height??width*h/w;
  c.save();c.translate(point.x,point.y);c.rotate(angle);c.scale(face,1);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';c.drawImage(art,x,y,w,h,-width/2,-hh/2,width,hh);c.globalCompositeOperation='lighter';c.globalAlpha=alpha*.17;c.drawImage(art,x,y,w,h,-width/2,-hh/2,width,hh);c.restore();this.drawnFrames.push(n);this.drawnFaces.push(face);this.drawnStyle=style;
 }
 private wave(style:SpecialStyle,frame:number,from:Point,to:Point,unit:number,alpha:number){
  const dx=to.x-from.x,dy=to.y-from.y,length=Math.max(1,Math.hypot(dx,dy)),width=Math.max(unit*.55,length+unit*.45),mid={x:(from.x+to.x)/2,y:(from.y+to.y)/2};
  const flip=dx<0?-1:1;this.stamp(style,frame,mid,width,flip,alpha,Math.atan2(dy*flip,dx*flip),Math.max(unit*.62,Math.min(unit*1.72,width*.61)));
 }
 private cutin(f:Fighter,age:number){if(age>12)return;const c=this.ctx,w=this.w,h=this.h,[core,color]=palette[f.hero];const a=age<8?.92:(12-age)/4*.92;const bar=Math.min(h*.28,136),top=h*.17;const dir=f.face>0?1:-1;const x=dir>0?0:w;const img=this.portrait[f.hero];c.save();c.globalAlpha=a;const grad=c.createLinearGradient(0,top,w,top+bar);grad.addColorStop(0,'#081019');grad.addColorStop(.5,'#172238');grad.addColorStop(1,color);c.fillStyle=grad;c.beginPath();c.moveTo(0,top+bar*.22);c.lineTo(w,top);c.lineTo(w,top+bar*.78);c.lineTo(0,top+bar);c.closePath();c.fill();c.clip();if(img?.complete&&img.naturalWidth){const size=Math.min(w*.38,bar*1.22);const cols=portraitColumns(ROSTER[f.hero]);if(cols===6)c.drawImage(img,0,0,img.naturalWidth/cols,img.naturalHeight,dir>0?0:w-size,top-4,size,bar*1.08);else{const sw=img.naturalWidth,sh=Math.min(img.naturalHeight,sw*1.12);c.drawImage(img,0,0,sw,sh,dir>0?0:w-size,top-4,size,bar*1.08);}}c.fillStyle=core;c.textAlign=dir>0?'left':'right';const tx=dir>0?Math.min(w*.41,bar*1.34):w-Math.min(w*.41,bar*1.34);c.font=`900 italic ${Math.max(12,Math.min(22,w*.04))}px system-ui`;c.fillText('SUPER SPECIAL',tx,top+bar*.33);c.fillStyle='white';c.strokeStyle='#0a1329';c.lineWidth=3;c.font=`1000 ${Math.max(17,Math.min(36,w*.052))}px system-ui`;const title=this.lang===1?ROSTER[f.hero].techEn:this.lang===2?kana[f.hero]:ROSTER[f.hero].tech;c.strokeText(title,tx,top+bar*.72,w*.56);c.fillText(title,tx,top+bar*.72,w*.56);c.restore();}
 draw(s:Match,project:Project){const c=this.ctx;c.setTransform(this.ratio,0,0,this.ratio,0,0);c.clearRect(0,0,this.w,this.h);this.drawnFrames=[];this.drawnFaces=[];this.drawnStyle='none';let style='none';for(const f of s.fighters){
  if(f.move!=='skill'||f.hp<=0)continue;const p=SPECIALS[f.hero],age=f.age,face=f.face;style=p.style;const origin=project(f.x+face*.47,f.y+1.12,f.z),foot=project(f.x,.03,f.z),unit=Math.max(18,Math.abs(project(f.x,1,f.z).y-foot.y));
  if(age<p.wind){const progress=ease(age/p.wind);this.stamp(p.style,Math.min(2,Math.floor(progress*3)),origin,unit*(.36+.65*progress),face,.9);}
  if(age>=p.wind){
   if(['prism','resonance','star-crown','bloom','frost-order','astral-cross','dawn-hymn'].includes(p.style)){
    for(const strike of p.strikes){const t=age-strike.at;if(t<0||t>=strike.window+8)continue;const dist=Math.min(strike.reach,.8+t*(strike.travel??.25)),target=project(f.x+face*dist,f.y+1.12,f.z),progress=ease(t/strike.window),a=1-ease((t-strike.window)/8),frame=t>=strike.window?(t<strike.window+4?7:8):3+Math.min(3,Math.floor(progress*4));
     if(p.style==='prism'||p.style==='frost-order'||p.style==='astral-cross'||p.style==='dawn-hymn')this.wave(p.style,frame,origin,target,unit,a*.98);
     else this.stamp(p.style,frame,target,unit*((p.style==='bloom'?1.2:.78)+progress*.9),face,a*.92);
    }
   }else if(p.style==='gale'){
    const center=project(f.x+face*Math.min(1.25,.4+(age-p.wind)*.023),f.y+.9,f.z);const progress=ease((age-p.wind)/(p.duration-p.wind));const frame=3+Math.min(5,Math.floor(progress*6));this.stamp(p.style,frame,center,unit*(1.28+progress*1.1),face,.91*(1-ease((age-70)/13)),this.reduced?0:face*age*.026);
   }else {
    for(let i=0;i<p.strikes.length;i++){const strike=p.strikes[i],t=age-strike.at;if(t<-4||t>16)continue;const a=1-ease((t-6)/10),pt=project(f.x+face*Math.min(1.2,strike.reach*.65),f.y+(p.style==='skyline'?1.05+Math.sin(age*.13)*.42:1.12),f.z);let frame=t<0?2:t<4?3+i%3:t<8?(i===p.strikes.length-1?6:4+i%3):t<12?7:8;if(p.style==='skyline'&&i===p.strikes.length-1){frame=t<3?5:t<9?6:t<13?7:8;}
     this.stamp(p.style,frame,pt,unit*(p.style==='skyline'?2.15:p.style==='meteor'?1.72:1.85)*(i===p.strikes.length-1?1.26:1),face,a*.95,this.reduced?0:face*(t*-.025));
    }
   }
  }
  this.cutin(f,age);
 }
 this.canvas.dataset.specialStyle=style;this.canvas.dataset.generatedVfxStyle=this.drawnStyle;this.canvas.dataset.generatedVfxFrames=this.drawnFrames.join(',');this.canvas.dataset.generatedVfxFaces=this.drawnFaces.join(',');
 }
 dispose(){this.canvas.remove();}
}
