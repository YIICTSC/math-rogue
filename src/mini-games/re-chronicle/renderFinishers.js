// Procedural world-space ultimate FX, layered above the actors in PixelCore.
export const FINISHER_FX_MS = 1080;
const TAU = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const sq = (x) => x*x;
const colors = {
 ronin:[0xff426c,0xffeadc], akari:[0xffae55,0xfff3ab], ren:[0x72d7ff,0xeffcff],
 'dungeons2-lyria':[0xe77bff,0xffe1ff], 'dungeons2-celis':[0x71def9,0xe2fbff],
 'dungeons2-flora':[0x6fea98,0xf5ffad], 'dungeons2-noctia':[0x836aff,0xe1d1ff],
 'dungeons2-aurene':[0xffd476,0xfff3c8], 'dungeons2-ignis':[0xff683d,0xffe476],
 'dungeons2-leon':[0xffad6d,0xfff0b3], 'dungeons2-orion':[0x64a1ff,0xffffff],
 'dungeons2-leif':[0x50e9c2,0xc8ffff],
};
export function drawFinisherFx(renderer,{heroId,x,y,dir,elapsedMs,reducedMotion=false}){
 if(!Object.hasOwn(colors,heroId)||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(elapsedMs)||elapsedMs<0||elapsedMs>=FINISHER_FX_MS)return;
 const [ink,light]=colors[heroId], t=elapsedMs/FINISHER_FX_MS, p=reducedMotion?.63:1-sq(1-t), d=dir<0?-1:1;
 const f=clamp(t*11)*clamp((1-t)*3)*(reducedMotion?.68:1);
 const fx=renderer.fx.style({blend:'add',lit:false,z:.435});
 const line=(a,b,c,e,w=2,alpha=.85,color=ink)=>{if(alpha>0)fx.band(x+d*a,y+b,x+d*c,y+e,w,Math.max(.5,w*.4),color,alpha*f);};
 const dot=(a,b,r=2,alpha=.9,color=light)=>fx.rect(x+d*a-r,y+b-r,r*2,r*2,color,alpha*f);
 const poly=(pts,w=2,alpha=.85,color=ink)=>{for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],w,alpha,color);};
 const arc=(cx,cy,rx,ry,start,sweep,n,w,alpha=.85,color=ink)=>{
  let a=start, u=cx+Math.cos(a)*rx,v=cy+Math.sin(a)*ry;
  for(let i=1;i<=n;i++){a=start+sweep*i/n;const U=cx+Math.cos(a)*rx,V=cy+Math.sin(a)*ry;line(u,v,U,V,w,alpha,color);u=U;v=V;}
 };
 const diamond=(cx,cy,r,h=r)=>poly([[cx-r,cy],[cx,cy-h],[cx+r,cy],[cx,cy+h],[cx-r,cy]],2,.9,light);
 switch(heroId){
 case 'ronin':
  for(let i=0;i<3;i++){const k=reducedMotion?1:clamp((t-i*.12)*4);if(!k)continue;
   const r=18+82*k,s=i%2?1:-1;
   poly([[-19,-s*30],[r*.26,-s*15],[r*.61,s*12],[r,s*47]],5-i,.85,ink);
   line(-6,-s*24,r*.63,s*15,1.3,.95,light);}
  break;
 case 'akari':
  for(let i=0;i<9;i++){const a=i*TAU/9,r=32+57*p,h=19+26*p;line(14,-9,14+Math.cos(a)*r,-9+Math.sin(a)*h,2,.72);dot(14+Math.cos(a)*r,-9+Math.sin(a)*h);}
  arc(14,-9,22+50*p,12+25*p,0,TAU,18,3);diamond(14,-9,11);
  break;
 case 'ren':
  for(let i=0;i<4;i++){const q=23+i*(13+14*p),h=13+i*6;poly([[q-12,-h],[q+7,-h*.48],[q+14,0],[q+7,h*.48],[q-12,h]],2.4,.9,i%2?light:ink);}
  line(6,0,91+30*p,3,.52,light);
  break;
 case 'dungeons2-lyria':
  for(let i=0;i<5;i++){const cx=8+i*21,cy=Math.sin(i*1.4+p*3)*21-9;line(cx-3,cy-15,cx-3,cy+6,2,.9,light);line(cx-3,cy-15,cx+6,cy-11,2);diamond(cx-6,cy+7,4,3);}
  arc(44,-7,68,14+16*p,.3,Math.PI*1.36,16,1.5);
  break;
 case 'dungeons2-celis':
  for(let i=0;i<7;i++){const cx=-23+i*20,h=9+(i%3)*10+p*19;poly([[cx-8,20],[cx-2,20-h*.52],[cx+3,20-h],[cx+9,20],[cx-8,20]],2,.84);line(cx-2,20-h*.52,cx+9,20,1,.9,light);}
  break;
 case 'dungeons2-flora':
  for(const s of [-1,1]){const pts=[];for(let i=0;i<=12;i++)pts.push([i*(6+3*p),s*Math.sin(i*.52)*18-5]);poly(pts,2.8);for(let i=2;i<=12;i+=3){const [u,v]=pts[i];poly([[u,v],[u+5,v+s*12],[u+14,v+s*9],[u,v]],1.5,.9,light);}}
  break;
 case 'dungeons2-noctia':
  for(let i=0;i<3;i++){const cx=19+i*31,cy=10-i*12,rx=21+i*3;arc(cx,cy,rx,19,.8+i*.4,3.85,13,4-i*.66);arc(cx+6,cy-4,rx*.72,13,.8+i*.4,3.1,10,1.1,.78,light);}
  break;
 case 'dungeons2-aurene':
  for(let i=0;i<6;i++){const cx=-15+i*23,h=19+26*p+(i%2)*12;line(cx,18,cx,-h,3,.78);diamond(cx,-h,5,8);line(cx-6,18,cx+6,18,1,.72);}
  arc(41,19,67,13,0,TAU,16,2);
  break;
 case 'dungeons2-ignis':
  for(let i=0;i<6;i++){const u=i*21+7,h=(44-i*3)*(p+.22);poly([[u-8,20],[u-9,-h*.15],[u+2,-h],[u+12,-h*.22],[u+8,20]],3,.82);line(u-3,12,u+2,-h*.55,1.4,.9,light);}
  break;
 case 'dungeons2-leon':
  for(let i=0;i<3;i++){const u=29+i*25+19*p;poly([[u-23,-40],[u-10,-30],[u-2,-9],[u-5,10],[u-22,32]],5-i,.78);line(u-12,-26,u-2,-9,1.2,.95,light);}
  break;
 case 'dungeons2-orion':{
  const pts=[[7,11],[30,-18],[51,-5],[72,-32],[101,-21]].map(([a,b])=>[a*(.7+.37*p),b]);poly(pts,1.5,.86);
  for(const[a,b]of pts){diamond(a,b,5,8);dot(a,b,1.8);}
  arc(49,-9,65,29,Math.PI,Math.PI,18,1,.65);break;}
 case 'dungeons2-leif':
  for(let i=0;i<3;i++){const u=19+i*29,v=7-i*11;arc(u,v,19+13*p,8+i*4,2.7+i*.3,4.55,14,2.3,.86);arc(u+9,v-4,12+9*p,6+i*4,3.6,3.8,10,1.1,.85,light);}
  break;
 }
 if(!reducedMotion)for(let i=0;i<12;i++){
  const a=i*2.39996,r=(18+(i*13)%48)*(p+.3);
  dot(24+Math.cos(a)*r,Math.sin(a)*r*.65-4,(i%3===0?1.7:1),.57*(1-t));
 }
}
