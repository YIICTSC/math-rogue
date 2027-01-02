import type {MutableRefObject} from 'react';
import {PerspectiveCamera,Vector3} from 'three';
import {assetUrl} from '../../utils/assetPaths';
import {ROSTER,SPECIALS,type Match,type Fighter} from './engine';
import {SpriteRig,SPRITE_IDS,spriteFrame} from './SpriteRig';
import {SuperEffects} from './SuperEffects';
import {pairProfile,pairFrame,pairReach} from './pairAssist';
import {loadPairAssets} from './PairAssistVisual';

type Point={x:number;y:number};
type Project=(x:number,y:number,z:number)=>Point;
type Art={base:HTMLImageElement;combo:HTMLImageElement;motion:HTMLImageElement;walk:HTMLImageElement;pair:HTMLImageElement|null;extent:{left:number;right:number}|null};
const image=(name:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(name));im.src=assetUrl('sprites/school-clash/'+name+'.webp');});
async function loadArt(f:Fighter,solo:boolean):Promise<Art>{
 const id=SPRITE_IDS[f.hero],pair=!solo&&pairProfile(f.hero,f.ally);
 const [base,combo,motion,walk,sheet]=await Promise.all([image(id),image(id+'-combo'),image(id+'-dash-throw'),image(id+'-walk'),pair?loadPairAssets(f.hero,f.ally).then(a=>a.sheet):Promise.resolve(null)]);
 // New composed pairs and old authored sheets share the same transparent
 // 4x2 atlas contract. Fit actual nonempty extent, as in the WebGL renderer.
 let extent:Art['extent']=null;if(sheet){extent={left:-2.2,right:2.2};try{const mask=document.createElement('canvas');mask.width=512;mask.height=192;const mc=mask.getContext('2d')!;mc.drawImage(sheet,0,0,512,192);const alpha=mc.getImageData(0,0,512,192).data;let min=128,max=-1;for(let y=0;y<192;y++)for(let x=0;x<512;x++)if(alpha[(y*512+x)*4+3]>40){const local=x%128;min=Math.min(min,local);max=Math.max(max,local);}if(max>=min){extent.left=(min/128-.5)*4.4-.10;extent.right=((max+1)/128-.5)*4.4+.10;}}catch{/* Conservative full quad when pixel reads are denied. */}}
 return {base,combo,motion,walk,pair:sheet,extent};
}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
/** Canvas counterpart to the existing two procedural courts. The Three camera
 * here performs only coordinate mathematics, with no WebGL context. */
function court(c:CanvasRenderingContext2D,w:number,h:number,night:boolean,viewX:number,project:Project,solo:boolean){
 const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,night?'#263a65':'#edb6a0');grad.addColorStop(.55,night?'#8592ae':'#f5d2aa');grad.addColorStop(1,night?'#293b57':'#a68c7e');c.fillStyle=grad;c.fillRect(0,0,w,h);
 const horizon=h*.42,parallax=viewX*w*.025;
 function poly(points:Point[],color:string){c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();}
 function rect(x:number,y:number,width:number,height:number,color:string){c.fillStyle=color;c.fillRect(x,y,width,height);}
 if(night){
  for(let i=0;i<26;i++){c.fillStyle='#d9ecff';c.globalAlpha=.62+(i%3)*.12;c.beginPath();c.arc(((i*137+36)%997)/997*w,h*(.046+(i*7%19)*.0105),1+(i%3)*.3,0,Math.PI*2);c.fill();}c.globalAlpha=1;
  for(let i=-2;i<12;i++){const bw=w*.107,bh=h*(.095+((i*i+17)%6)*.033),x=i*bw-parallax*.48,y=horizon-bh;rect(x,y,bw*.84,bh,i%2?'#35466b':'#43577b');for(let row=0;row<Math.floor(bh/15);row++)for(let col=0;col<3;col++)if((row+col+i)%3)rect(x+bw*(.12+col*.21),y+7+row*15,bw*.08,5,(row+i)%2?'#edcb86':'#a1d4ec');}
  rect(0,horizon-8,w,14,'#6d87a6');rect(0,horizon-38,w,3,'#d0eaf1');for(let i=-1;i<32;i++)rect(i*w/28-parallax*.2,horizon-38,3,38,'#91b3ca');
  for(const x of [w*.07,w*.93]){rect(x-2,h*.16,4,horizon-h*.16,'#829fb9');rect(x-w*.035,h*.16,w*.07,9,'#a0c2d7');c.save();c.shadowColor='#9ce7ff';c.shadowBlur=20;rect(x-w*.028,h*.17,w*.056,5,'#e2fbff');c.restore();}
 }else{
  const y=h*.075,facadeH=horizon-y;rect(0,y,w,facadeH,'#e2c5aa');rect(0,y,w,h*.025,'#986a67');rect(0,y+facadeH*.49,w,5,'#aa8379');rect(0,horizon-12,w,13,'#b58776');
  for(let i=-2;i<11;i++){const x=i*w*.12-parallax*.6,bw=w*.086;for(const by of [y+facadeH*.14,y+facadeH*.57]){rect(x+3,by+3,bw,facadeH*.24,'#a88e82');rect(x,by,bw,facadeH*.24,'#7595ae');rect(x+bw*.48,by,2,facadeH*.24,'#f6e5cc');rect(x,by+facadeH*.12,bw,2,'#f6e5cc');}}
  for(const x of [w*.03,w*.97]){rect(x-4,horizon-55,8,55,'#79614f');c.fillStyle='#608366';c.beginPath();c.ellipse(x,horizon-63,w*.052,h*.087,0,0,Math.PI*2);c.fill();}
  const py=h*.25;c.strokeStyle='#f1d5a6';c.lineWidth=1.5;c.beginPath();c.moveTo(0,py);c.quadraticCurveTo(w*.5,py+h*.08,w,py);c.stroke();for(let i=0;i<17;i++){const x=w*i/16,yy=py+h*.04*Math.sin(i/16*Math.PI),sz=w*.016;poly([{x:x-sz,y:yy},{x:x+sz,y:yy},{x,y:yy+h*.035}],['#ba5950','#596e9b','#d9a74f'][i%3]);}
 }
 const floor=c.createLinearGradient(0,horizon,0,h);floor.addColorStop(0,night?'#47618b':'#ad8062');floor.addColorStop(1,night?'#1e304d':'#6e4d48');c.fillStyle=floor;c.fillRect(0,horizon,w,h-horizon);
 const corners=[project(-6.5,0,-2.2),project(6.5,0,-2.2),project(6.5,0,2.2),project(-6.5,0,2.2)];poly(corners,night?'#6683ac':'#c58c64');c.strokeStyle=night?'#9fd7ff':'#ffe5b8';c.lineWidth=2;
 function line(a:Point,b:Point){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}
 for(let x=-6;x<=6;x++){c.globalAlpha=x===0?.9:.25;line(project(x,0,-2.2),project(x,0,2.2));}c.globalAlpha=.92;for(let i=0;i<4;i++)line(corners[i],corners[(i+1)%4]);c.globalAlpha=1;
 const center=project(0,0,0),edge=project(1,0,0),depth=project(0,0,1);c.beginPath();c.ellipse(center.x,center.y,Math.max(4,Math.abs(edge.x-center.x)),Math.max(3,Math.abs(depth.y-center.y)),0,0,Math.PI*2);c.stroke();
 const plaqueW=Math.min(w*.54,330),plaqueH=clamp(h*.105,34,64),px=w/2-plaqueW/2-parallax*.15,py=horizon-plaqueH-h*.025;c.fillStyle=night?'#25364f':'#984447';c.fillRect(px,py,plaqueW,plaqueH);c.strokeStyle='#f2d9ae';c.strokeRect(px+2,py+2,plaqueW-4,plaqueH-4);c.textAlign='center';c.fillStyle=night?'#cbf2ff':'#fff1c8';c.font=`italic 900 ${Math.min(19,plaqueW*.061)}px system-ui`;c.fillText(night?'STARLIGHT COURT':'AFTER SCHOOL CLASH',px+plaqueW/2,py+plaqueH*.45,plaqueW-8);c.font=`700 ${Math.min(9,plaqueW*.035)}px system-ui`;c.fillText(night?'NIGHT LEAGUE / SCHOOL FESTIVAL':solo?'BATTLE FESTIVAL / ONE ON ONE':'BATTLE FESTIVAL / TEAM TOURNAMENT',px+plaqueW/2,py+plaqueH*.77,plaqueW-8);
}
export function mountCanvasDuel(host:HTMLElement,state:MutableRefObject<Match>,arena:number,language:number,onReady:(ready:boolean,status?:'unsupported'|'lost'|'assets')=>void){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx){onReady(false,'unsupported');return()=>{};}
 canvas.dataset.modelRevision=SpriteRig.revision;canvas.dataset.duelRenderer='canvas2d';canvas.dataset.fighterRoster=state.current.fighters.map(f=>f.hero+':'+f.ally).join(',');canvas.dataset.fighterRosterCount=String(ROSTER.length);host.appendChild(canvas);
 const superFx=new SuperEffects(host,language,state.current.fighters.map(f=>f.hero)),camera=new PerspectiveCamera(34,1,.1,100);
 let disposed=false,frame=0,w=1,h=1,ratio=1,viewX=0,shake=0,zoom=0,lastEvent=-1,eventAt=0,arts:Art[]=[];
 const resize=()=>{w=Math.max(1,host.clientWidth);h=Math.max(1,host.clientHeight);ratio=Math.min(devicePixelRatio||1,w<=900?1.2:1.5);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);camera.aspect=w/h;camera.updateProjectionMatrix();superFx.resize(w,h);};
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const project:Project=(x,y,z)=>{const v=new Vector3(x,y,z).project(camera);return{x:(v.x+1)*w/2,y:(1-v.y)*h/2};};
 const unit=(x:number,y:number,z:number)=>Math.max(1,Math.abs(project(x,y+1,z).y-project(x,y,z).y));
 function ellipse(x:number,y:number,rx:number,ry:number,color:string,fill=true){ctx.beginPath();ctx.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2);if(fill){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle=color;ctx.stroke();}}
 function stamp(im:HTMLImageElement,sx:number,sy:number,sw:number,sh:number,x:number,y:number,width:number,height:number,anchor:number,face:number,angle=0){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(face,1);ctx.drawImage(im,sx,sy,sw,sh,-width/2,-height*anchor,width,height);ctx.restore();}
 function loop(t:number){
  if(disposed)return;const s=state.current;
  if(s.event.id!==lastEvent){lastEvent=s.event.id;eventAt=t;shake=s.event.kind==='ko'||s.event.kind==='skill'?.20:s.event.kind==='assist'?.15:s.event.kind==='hit'||s.event.kind==='launch'?.10:.045;if(['skill','assist','throw'].includes(s.event.kind))zoom=.62;}
  shake*=.86;zoom*=.91;const dist=Math.abs(s.fighters[0].x-s.fighters[1].x),portrait=camera.aspect<.86;
  const duoActive=!s.solo&&s.fighters.some(f=>f.move==='assist'&&f.hp>0&&!!pairProfile(f.hero,f.ally));
  const bounds=s.fighters.map((f,i)=>{const e=arts[i]?.extent,face=f.pairFace??f.face;if(!duoActive||f.move!=='assist'||!e)return [f.x-.83,f.x+.83];return face===1?[f.x+e.left,f.x+e.right]:[f.x-e.right,f.x-e.left];});
  const left=Math.min(...bounds.map(b=>b[0])),right=Math.max(...bounds.map(b=>b[1])),center=duoActive?(left+right)/2:(s.fighters[0].x+s.fighters[1].x)/2;
  viewX+=(center-viewX)*(duoActive?.25:.12);
  const visibleWidth=duoActive?right-left+(portrait?.25:.65):dist+(portrait?1.43:1.90);
  const z=Math.max(portrait?5.5:7.4,visibleWidth/(2*Math.tan(camera.fov*Math.PI/360)*camera.aspect));
  camera.position.set(viewX+Math.sin(t/37)*shake,2.12+Math.min(.65,dist*.085)+Math.cos(t/28)*shake,z-zoom*(duoActive&&portrait?.1:1));camera.lookAt(viewX,portrait?1.12:1.17,0);camera.updateMatrixWorld();
  canvas.dataset.pairCameraFit=duoActive?'1':'0';
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);court(ctx,w,h,arena===1,viewX,project,!!s.solo);
  const frames:number[]=[],faces:number[]=[],pairs:string[]=[],pairFrames:number[]=[],waves:number[]=[];
  for(const [i,f] of s.fighters.entries()){
   const foot=project(f.x,0,f.z),u=unit(f.x,0,f.z);ellipse(foot.x,foot.y,u*.46*Math.max(.6,1-f.y*.24),u*.11,'#19162a44');ctx.lineWidth=Math.max(1,u*.04);ellipse(foot.x,foot.y,u*.39,u*.10,i?'#54d8fa':'#ffb24d',false);
  }
  // Match the WebGL pair sprite's slight foreground offset. This keeps both
  // allied figures readable against an opponent in the same lane; ordinary
  // fighters still use actual depth and telemetry follows fighter order.
  const visualDepth=(i:number)=>{const f=s.fighters[i];return f.z+(!s.solo&&arts[i]?.pair&&f.move==='assist'&&f.hp>0&&s.phase==='fight'?.13:0);};
  for(const i of [0,1].sort((a,b)=>visualDepth(a)-visualDepth(b))){
   const f=s.fighters[i],art=arts[i],n=spriteFrame(f,s.ticks),face=(n>=68||n>=60&&n<=63)?f.walkFace??f.face:f.face,p=pairProfile(f.hero,f.ally);frames[i]=n;faces[i]=face;pairs[i]='none';pairFrames[i]=-1;waves[i]=0;
   const aerial=f.move==='skill'&&SPECIALS[f.hero].style==='skyline'&&f.age>=15&&f.age<57?Math.max(0,Math.sin((f.age-15)/42*Math.PI)*.85):f.move==='skill'&&f.hero===0&&f.age>=43&&f.age<55?Math.max(0,Math.sin((f.age-43)/12*Math.PI)*.45):0;
   const depth=visualDepth(i),pt=project(f.x,f.y+(f.hp<=0?.12:aerial),depth),u=unit(f.x,f.y,depth);
   if(!s.solo&&art.pair&&p&&f.move==='assist'&&f.hp>0&&s.phase==='fight'){
    const k=pairFrame(f.age,p),dir=f.pairFace??f.face;stamp(art.pair,k%4*512,Math.floor(k/4)*384,512,384,pt.x,pt.y,u*4.4,u*3.3,344/384,dir);pairs[i]=p.id;pairFrames[i]=k;
    const st=p.strikes.find(v=>v.travel&&f.age>=v.at&&f.age<v.at+v.window);if(st){const reach=pairReach(st,f.age),from=project(f.x,f.y+1.12,f.z+.28),to=project(f.x+dir*reach*.86,f.y+1.12,f.z+.25),length=Math.max(1,Math.hypot(to.x-from.x,to.y-from.y)),g=ctx.createLinearGradient(from.x,from.y,to.x,to.y);g.addColorStop(0,p.colors[0]+'18');g.addColorStop(.75,p.colors[1]+'cc');g.addColorStop(1,'#fffbe7');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse((from.x+to.x)/2,(from.y+to.y)/2,length*.56,u*(.23+reach*.055),Math.atan2(to.y-from.y,to.x-from.x),0,Math.PI*2);ctx.fill();ctx.lineWidth=Math.max(2,u*.055);ellipse(to.x,to.y,u*(.17+reach*.04),u*(.43+reach*.079),p.colors[1],false);waves[i]=1;}
   }else{const walk=n>=68,motion=n>=60&&!walk,combo=n>=48&&!motion&&!walk,k=n-(walk?68:motion?60:combo?48:0),im=walk?art.walk:motion?art.motion:combo?art.combo:art.base;stamp(im,k%4*256,Math.floor(k/4)*256,256,256,pt.x,pt.y,u*2.52,u*2.52,248/256,face,f.hp<=0&&f.hero<6?face*1.25:0);}
  }
  const age=(t-eventAt)/1000;if(age<.38&&['hit','launch','throw','ko','block','parry','assist'].includes(s.event.kind)){const pt=project(s.event.x,s.event.y,.34),u=unit(s.event.x,s.event.y,.34),color=s.event.kind==='block'||s.event.kind==='parry'?'#86dbff':'#ffdc91';ctx.save();ctx.globalAlpha=1-age/.38;ctx.lineWidth=Math.max(2,u*.035);ellipse(pt.x,pt.y,u*(.19+age*1.8),u*(.19+age*1.8),color,false);for(let i=0;i<14;i++){const a=i*Math.PI/7;ctx.strokeStyle=i%3?color:'#fff';ctx.beginPath();ctx.moveTo(pt.x+Math.cos(a)*u*(.2+age),pt.y+Math.sin(a)*u*(.2+age));ctx.lineTo(pt.x+Math.cos(a)*u*(.42+age*2),pt.y+Math.sin(a)*u*(.42+age*2));ctx.stroke();}ctx.restore();}
  canvas.dataset.spriteFrames=frames.join(',');canvas.dataset.spriteFacing=faces.join(',');canvas.dataset.spriteUv=faces.map(f=>f/4).join(',');canvas.dataset.pairRendered=pairs.join(',');canvas.dataset.pairFrame=pairFrames.join(',');canvas.dataset.pairWave=s.solo?'':waves.join(',');canvas.dataset.duelDrawn='2';
  superFx.draw(s,project);frame=requestAnimationFrame(loop);
 }
 Promise.all([Promise.all(state.current.fighters.map(f=>loadArt(f,!!state.current.solo))),superFx.loaded]).then(([loaded])=>{if(!disposed){arts=loaded;loop(performance.now());onReady(true);}}).catch(()=>{if(!disposed)onReady(false,'assets');});
 return()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();superFx.dispose();canvas.remove();arts=[];};
}
