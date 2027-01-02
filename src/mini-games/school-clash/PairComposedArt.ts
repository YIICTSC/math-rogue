import {assetUrl} from '../../utils/assetPaths';
import {HERO_SLUGS,ROSTER,portraitPath,portraitColumns} from './roster';
import {SPECIALS} from './engine';
import {VFX_RECTS} from './VfxAtlas.generated';
import type {PairProfile} from './pairAssist';
type Artwork={sheet:HTMLImageElement;cutin:HTMLImageElement};
const source=(path:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Missing crossover source '+path));const url=assetUrl(path),resolved=new URL(url,location.href);if((resolved.protocol==='http:'||resolved.protocol==='https:')&&resolved.origin!==location.origin)im.crossOrigin='anonymous';im.src=url;});
const asImage=(canvas:HTMLCanvasElement)=>new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Unable to compose crossover art'));img.src=canvas.toDataURL('image/png');});
type ActorArt={body:HTMLImageElement;vfx:HTMLImageElement;portrait:HTMLImageElement;hero:number};
function imageCell(c:CanvasRenderingContext2D,art:HTMLImageElement,frame:number,x:number,y:number,size:number){
 c.drawImage(art,(frame%4)*256,Math.floor(frame/4)*256,256,256,x-size/2,y-size*248/256,size,size);
}
function visualEffect(c:CanvasRenderingContext2D,a:ActorArt,frame:number,x:number,y:number,w:number,alpha:number){
 const r=VFX_RECTS[SPECIALS[a.hero].style][Math.max(0,Math.min(8,frame))],h=w*r[3]/r[2];
 c.save();c.globalAlpha=alpha;c.drawImage(a.vfx,r[0],r[1],r[2],r[3],x-w/2,y-h/2,w,h);c.restore();
}
const actorPos=(style:PairProfile['style'],frame:number,side:number,seed:number)=>{
 // Pair-specific choreography: each of eight frames keeps both real fighters
 // readable, alternating forward attack leads and distributing their own VFX.
 const offset=(seed%5-2)*6;
 const table=style==='combo'?[[145,355],[165,344],[253,359],[190,320],[246,380],[205,334],[190,350],[142,356]]:
  style==='wave'?[[145,355],[150,345],[173,344],[175,340],[194,324],[190,338],[180,347],[145,356]]:
  style==='launcher'?[[148,350],[164,338],[218,353],[170,333],[186,363],[215,332],[190,344],[146,357]]:
  [[146,354],[165,337],[219,360],[159,311],[235,354],[190,333],[170,350],[146,354]];
 const x=table[frame][side]+offset;
 const up=style==='launcher'?(side===1?[0,0,25,68,76,28,10,0][frame]:[0,0,0,16,6,0,0,0][frame]):style==='spiral'?(side===1?[0,0,10,29,18,4,0,0][frame]:[0,0,17,6,22,0,0,0][frame]):0;
 const frames=side===0?[28,29,40,42,43,45,46,31]:[28,29,41,42,44,45,47,31];
 return{x,y:344-up,frame:frames[frame]};
};
function buildSheet(p:PairProfile,actors:readonly ActorArt[]){
 const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=768;const c=sheet.getContext('2d')!;
 const seed=p.members[0]*17+p.members[1]*7;
 for(let frame=0;frame<8;frame++){
  c.save();c.translate((frame%4)*512,Math.floor(frame/4)*384);
  c.beginPath();c.rect(4,4,504,376);c.clip();
  const positions=actors.map((_,i)=>actorPos(p.style,frame,i,seed));
  if(frame>=1&&frame<=6){
   const fx=frame===1?1:frame===6?7:Math.max(2,Math.min(6,frame)),alpha=frame===1?.52:frame===6?.68:.87;
   // The actual dedicated VFX atlases contribute different visual motifs to each half.
   for(let i=0;i<2;i++){const pos=positions[i];visualEffect(c,actors[i],fx,pos.x+35,pos.y-110,frame>=4?184:135,alpha*.58);}
   if(p.style==='wave'||p.style==='spiral'){
    const grad=c.createLinearGradient(180,220,471,170);grad.addColorStop(0,p.colors[0]+'00');grad.addColorStop(.43,p.colors[0]+'99');grad.addColorStop(.75,p.colors[1]);grad.addColorStop(1,'#fff7d9');
    c.strokeStyle=grad;c.lineWidth=frame===5?14:7;c.globalAlpha=.66;c.beginPath();c.moveTo(190,236);c.quadraticCurveTo(338,110+frame*4,475,176);c.stroke();c.globalAlpha=1;
   }
  }
  // Sort the two cel draws by their floor depth. Both actors remain visible.
  [0,1].sort((a,b)=>positions[a].y-positions[b].y).forEach(i=>{const q=positions[i];imageCell(c,actors[i].body,q.frame,q.x,q.y,210);});
  if(frame>=2&&frame<=6){const active=frame%2;const q=positions[active];visualEffect(c,actors[active],Math.min(8,frame+1),q.x+60,q.y-121,frame===5?220:138,.62);}
  c.restore();
 }
 return sheet;
}
function buildCutin(p:PairProfile,actors:readonly ActorArt[]){
 const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=648;const c=canvas.getContext('2d')!;
 const bg=c.createLinearGradient(0,0,1152,648);bg.addColorStop(0,'#101830');bg.addColorStop(.48,p.colors[0]);bg.addColorStop(.52,p.colors[1]);bg.addColorStop(1,'#101830');c.fillStyle=bg;c.fillRect(0,0,1152,648);
 // Draw both genuine animated attack cels at the same scale, with a small
 // face focus in a matched circular frame. Old portrait sheets have an opaque
 // background; clipping them avoids a conspicuous square beside new art.
 actors.forEach((a,i)=>{
  const cx=i?865:290,edge=i?1040:112,tint=p.colors[i],slant=i?1:-1;
  c.save();c.beginPath();if(i===0){c.moveTo(0,0);c.lineTo(701,0);c.lineTo(493,648);c.lineTo(0,648);}else{c.moveTo(701,0);c.lineTo(1152,0);c.lineTo(1152,648);c.lineTo(493,648);}c.closePath();c.clip();
  const g=c.createRadialGradient(cx,290,48,cx,290,480);g.addColorStop(0,tint+'ff');g.addColorStop(.55,tint+'9a');g.addColorStop(1,'#0b132a');c.fillStyle=g;c.fillRect(0,0,1152,648);
  c.save();c.strokeStyle=tint+'4d';c.lineWidth=5;for(let n=-4;n<9;n++){c.beginPath();c.moveTo(cx+n*81-190,650);c.lineTo(cx+n*81+160,-30);c.stroke();}c.restore();
  visualEffect(c,a,5,cx+slant*40,300,560,.72);visualEffect(c,a,3,cx+slant*140,490,280,.45);
  // Profile badge: crop the occupied upper part of a full transparent portrait,
  // or use the source frame from the original expression strip unchanged.
  const cols=portraitColumns(ROSTER[a.hero]),sw=a.portrait.naturalWidth/cols,sh=a.portrait.naturalHeight;
  let cropX=0,cropY=0,cropW=sw,cropH=Math.min(sh,sw);
  if(cols===1){
   const sample=document.createElement('canvas');sample.width=sw;sample.height=sh;
   const q=sample.getContext('2d')!;q.drawImage(a.portrait,0,0);const alpha=q.getImageData(0,0,sw,sh).data;
   let minX=sw,maxX=0,top=sh,bottom=0;for(let y=0;y<sh;y+=3)for(let x=0;x<sw;x+=3)if(alpha[(y*sw+x)*4+3]>50){minX=Math.min(minX,x);maxX=Math.max(maxX,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
   const side=Math.max(1,Math.min(sw,(bottom-top)*.48));cropW=cropH=side;cropX=Math.max(0,Math.min(sw-side,(minX+maxX-side)/2));cropY=Math.max(0,Math.min(sh-side,top-6));
  }else if(sh<sw)cropX=(sw-sh)/2,cropW=cropH=sh;
  c.save();c.beginPath();c.arc(edge,112,82,0,Math.PI*2);c.clip();c.fillStyle='#142039';c.fillRect(edge-83,29,166,166);c.drawImage(a.portrait,cropX,cropY,cropW,cropH,edge-83,29,166,166);c.restore();
  c.strokeStyle='#fff8df';c.lineWidth=3;c.beginPath();c.arc(edge,112,83,0,Math.PI*2);c.stroke();c.strokeStyle=tint;c.lineWidth=9;c.beginPath();c.arc(edge,112,91,0,Math.PI*2);c.stroke();
  const pose=p.style==='launcher'?(i?45:42):p.style==='wave'?(i?45:44):p.style==='spiral'?(i?46:43):(i?44:45);
  c.save();c.shadowColor='#fff5c888';c.shadowBlur=12;imageCell(c,a.body,pose,cx,585,438);c.restore();
  c.restore();
 });
 c.strokeStyle='#fff5b9';c.lineWidth=7;c.beginPath();c.moveTo(701,0);c.lineTo(493,648);c.stroke();
 c.strokeStyle='#ffffff88';c.lineWidth=2;c.beginPath();c.moveTo(722,0);c.lineTo(514,648);c.stroke();
 return canvas;
}
async function compose(p:PairProfile):Promise<Artwork>{
 const actors:ActorArt[]=await Promise.all(p.members.map(async hero=>{const [body,vfx,portrait]=await Promise.all([
  source('sprites/school-clash/'+HERO_SLUGS[hero]+'.webp'),source('sprites/school-clash/vfx/'+SPECIALS[hero].style+'.webp'),source(portraitPath(ROSTER[hero]))]);
  if(body.naturalWidth!==1024||body.naturalHeight!==3072||vfx.naturalWidth!==960||vfx.naturalHeight!==960||!portrait.naturalWidth)throw Error('Malformed crossover image '+HERO_SLUGS[hero]);
  return {body,vfx,portrait,hero};
 }));
 const [sheet,cutin]=await Promise.all([asImage(buildSheet(p,actors)),asImage(buildCutin(p,actors))]);return{sheet,cutin};
}
const cache=new Map<string,Promise<Artwork>>();
export function getComposedPairArt(p:PairProfile){
 let value=cache.get(p.id);if(value){cache.delete(p.id);cache.set(p.id,value);return value;}
 value=compose(p).catch(e=>{cache.delete(p.id);throw e;});cache.set(p.id,value);
 while(cache.size>5)cache.delete(cache.keys().next().value!);return value;
}
